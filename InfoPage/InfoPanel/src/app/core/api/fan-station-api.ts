import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import {
  Observable,
  TimeoutError,
  catchError,
  forkJoin,
  map,
  of,
  switchMap,
  throwError,
  timeout,
} from 'rxjs';
import { DEFAULT_REQUEST_TIMEOUT_MS } from '../config/app-config';
import { AppConfigService } from '../config/app-config.service';
import { ClimateSnapshot, VentilationState } from '../models/climate.model';
import { ClimateApi } from './climate-api';
import {
  ProfileDto,
  SensorDto,
  SensorHistoryDto,
  SettingsDto,
  StationStateDto,
  buildSeries,
  buildSnapshot,
  mapVentilation,
  parseHistory,
  selectProfile,
  selectSensors,
  toSettingsWrite,
} from './fan-station-dto';

/**
 * Источник данных — REST API FanStation (`swagger.json`).
 *
 * Снимок собирается из нескольких запросов:
 * `GET /api/Profiles`, `GET /api/Sensors`, `GET /api/Settings/{profileId}`
 * и по одному `GET /api/History/{sensorId}/history/recent` на датчик.
 */
@Service()
export class FanStationApi implements ClimateApi {
  private readonly http = inject(HttpClient);
  private readonly appConfig = inject(AppConfigService);

  /**
   * Рабочий формат параметра `minutes`. Сервер может отвечать 400 на ISO 8601,
   * поэтому после первого успешного фолбэка формат запоминается.
   */
  private historyMinutes: string | null = null;

  snapshot(): Observable<ClimateSnapshot> {
    return forkJoin({
      profiles: this.getProfiles(),
      sensors: this.getSensors(),
    }).pipe(
      switchMap(({ profiles, sensors }) => {
        const profile = selectProfile(profiles);
        const activeSensors = selectSensors(sensors);

        if (!profile) {
          return throwError(() => new Error('На сервере не найден активный профиль настроек.'));
        }

        return forkJoin({
          settings: this.getSettings(profile.id),
          stationState: this.getStationState(),
          histories: this.getHistories(activeSensors),
        }).pipe(
          map(({ settings, stationState, histories }) => {
            const series = activeSensors.map((sensor, index) =>
              buildSeries(sensor, histories[index] ?? []),
            );
            return buildSnapshot(settings, stationState, series, activeSensors);
          }),
        );
      }),
    );
  }

  setAutoMode(autoMode: boolean): Observable<VentilationState> {
    return this.getProfiles().pipe(
      switchMap((profiles) => {
        const profile = selectProfile(profiles);

        if (!profile) {
          return throwError(() => new Error('На сервере не найден активный профиль настроек.'));
        }

        return this.getSettings(profile.id);
      }),
      switchMap((settings) =>
        this.request(
          this.http.put<SettingsDto>(
            this.settingsUrl(settings.profileId),
            toSettingsWrite(settings, autoMode),
          ),
        ).pipe(
          switchMap((updated) =>
            this.getStationState().pipe(map((state) => mapVentilation(updated, state))),
          ),
        ),
      ),
    );
  }

  private getProfiles(): Observable<readonly ProfileDto[]> {
    return this.request(this.http.get<ProfileDto[]>(`${this.baseUrl()}/api/Profiles`));
  }

  private getSensors(): Observable<readonly SensorDto[]> {
    return this.request(this.http.get<SensorDto[]>(`${this.baseUrl()}/api/Sensors`));
  }

  private getSettings(profileId: number): Observable<SettingsDto> {
    return this.request(this.http.get<SettingsDto>(this.settingsUrl(profileId)));
  }

  /** Последнее состояние станции; его отсутствие не должно ломать снимок. */
  private getStationState(): Observable<StationStateDto | null> {
    return this.request(
      this.http.get<StationStateDto>(`${this.baseUrl()}/api/StationStates/latest`),
    ).pipe(catchError((error: unknown) => optionalStationState(error)));
  }

  private settingsUrl(profileId: number): string {
    return `${this.baseUrl()}/api/Settings/${profileId}`;
  }

  private getHistories(sensors: readonly SensorDto[]): Observable<readonly TemperaturePointList[]> {
    if (sensors.length === 0) {
      return of<readonly TemperaturePointList[]>([]);
    }

    return forkJoin(sensors.map((sensor) => this.getHistory(sensor.id)));
  }

  private getHistory(sensorId: number): Observable<TemperaturePointList> {
    const config = this.appConfig.config();
    const fallback = config.historyMinutesFallback;
    const requestedFormat = this.historyMinutes ?? config.historyMinutesPrimary;

    return this.requestHistory(sensorId, requestedFormat).pipe(
      catchError((error: unknown) => {
        const canRetry =
          error instanceof HttpErrorResponse &&
          error.status === 400 &&
          requestedFormat !== fallback;

        if (canRetry) {
          this.historyMinutes = fallback;
          return this.requestHistory(sensorId, fallback).pipe(
            catchError((retryError: unknown) => optionalHistory(retryError)),
          );
        }

        return optionalHistory(error);
      }),
    );
  }

  private requestHistory(sensorId: number, minutes: string): Observable<TemperaturePointList> {
    const params = new HttpParams().set('minutes', minutes);

    return this.request(
      this.http.get<SensorHistoryDto[]>(
        `${this.baseUrl()}/api/History/${sensorId}/history/recent`,
        { params },
      ),
    ).pipe(map((raw) => parseHistory(raw, this.appConfig.config().maxSeriesPoints)));
  }

  private request<T>(source: Observable<T>): Observable<T> {
    return source.pipe(timeout(this.appConfig.config().requestTimeoutMs));
  }

  private baseUrl(): string {
    return this.appConfig.config().apiBaseUrl;
  }
}

type TemperaturePointList = ReturnType<typeof parseHistory>;

/**
 * Отсутствие истории у отдельного датчика не должно ломать весь снимок:
 * показываем прочерк. Сетевые ошибки и таймауты пробрасываются, потому что
 * означают потерю связи со всем контроллером.
 */
function optionalHistory(error: unknown): Observable<TemperaturePointList> {
  if (error instanceof TimeoutError || (error instanceof HttpErrorResponse && error.status === 0)) {
    return throwError(() => error);
  }

  return of<TemperaturePointList>([]);
}

/**
 * Нет сохранённого состояния — показываем прочерки. Потеря связи и таймаут
 * пробрасываются, как и для остальных запросов.
 */
function optionalStationState(error: unknown): Observable<null> {
  if (error instanceof TimeoutError || (error instanceof HttpErrorResponse && error.status === 0)) {
    return throwError(() => error);
  }

  return of<null>(null);
}

/** Понятное пользователю описание ошибки API. */
export function describeApiError(
  error: unknown,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
): string {
  if (error instanceof TimeoutError) {
    return `Сервер не ответил за ${timeoutMs / 1000} секунд. Проверьте связь с контроллером.`;
  }

  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 0:
        return 'Нет связи с сервером. Проверьте, что он запущен, сертификат принят, а CORS разрешает запросы с этого адреса.';
      case 400:
        return 'Сервер отклонил параметры запроса (HTTP 400).';
      case 401:
      case 403:
        return 'Сервер отклонил запрос: нет доступа (HTTP 401/403).';
      case 404:
        return 'Запрошенный ресурс не найден на сервере (HTTP 404).';
      default:
        return `Ошибка API: HTTP ${error.status}.`;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Неизвестная ошибка при обращении к API.';
}
