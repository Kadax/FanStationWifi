import { signal, WritableSignal } from '@angular/core';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TimeoutError } from 'rxjs';
import { AppConfig, DEFAULT_APP_CONFIG } from '../config/app-config';
import { AppConfigService } from '../config/app-config.service';
import { ClimateSnapshot } from '../models/climate.model';
import { describeApiError, FanStationApi } from './fan-station-api';
import {
  ProfileDto,
  SensorDto,
  SettingsDto,
  SettingsWriteDto,
  StationStateDto,
} from './fan-station-dto';

const BASE = 'https://api.test';

const profile: ProfileDto = { id: 7, name: 'Обычный', isActive: true, order: 1 };

const sensors: SensorDto[] = [
  { id: 1, name: 'Улица', isActive: true, order: null, type: null, typeId: 2 },
  { id: 2, name: 'Комната 1', isActive: true, order: null, type: null, typeId: 1 },
  { id: 3, name: 'Отключён', isActive: false, order: null, type: null, typeId: 1 },
];

const settings: SettingsDto = {
  profileId: 7,
  id: 1,
  name: 'Стандартные',
  givenTemperature: 25.5,
  maxSpeed: 14,
  periodUpdete: 60,
  isAuto: true,
  minDelta: 0,
  maxDelta: 3,
  maxDeltaExternal: 5,
  minExternal: 5,
  topDelteRoom: 3,
  minRoom: -1,
};

const stationState: StationStateDto = {
  id: 3,
  power: 1,
  direction: 1,
  speed: 5,
  servoPosition: 0,
  date: '2026-11-22T22:30:01.020709',
};

function expectHistory(
  http: HttpTestingController,
  sensorId: number,
  minutes: string,
): TestRequest {
  return http.expectOne(
    (request) =>
      request.url === `${BASE}/api/History/${sensorId}/history/recent` &&
      request.params.get('minutes') === minutes,
  );
}

describe('FanStationApi', () => {
  let api: FanStationApi;
  let http: HttpTestingController;
  let config: WritableSignal<AppConfig>;

  beforeEach(() => {
    config = signal({ ...DEFAULT_APP_CONFIG, apiBaseUrl: BASE });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AppConfigService,
          useValue: { config },
        },
      ],
    });

    api = TestBed.inject(FanStationApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify({ ignoreCancelled: true });
  });

  it('builds a snapshot and falls back to the TimeSpan format for history', () => {
    let result: ClimateSnapshot | undefined;
    api.snapshot().subscribe((snapshot) => (result = snapshot));

    http.expectOne(`${BASE}/api/Profiles`).flush([profile]);
    http.expectOne(`${BASE}/api/Sensors`).flush(sensors);
    http.expectOne(`${BASE}/api/Settings/7`).flush(settings);
    http.expectOne(`${BASE}/api/StationStates/latest`).flush(stationState);

    expectHistory(http, 1, 'PT6H').flush('bad format', {
      status: 400,
      statusText: 'Bad Request',
    });
    expectHistory(http, 2, 'PT6H').flush('bad format', {
      status: 400,
      statusText: 'Bad Request',
    });

    expectHistory(http, 1, '06:00:00').flush([
      { id: 3, sensorId: 1, date: '2026-11-01T12:00:00', value: -8 },
      { id: 2, sensorId: 1, date: '2026-11-01T11:00:00', value: -9 },
    ]);
    expectHistory(http, 2, '06:00:00').flush([
      { id: 4, sensorId: 2, date: '2026-11-01T12:00:00', value: 23 },
    ]);

    expect(result).toBeDefined();
    expect(result?.sensors).toHaveLength(2);
    expect(result?.sensors[0].value).toBe(-8);
    expect(result?.sensors[0].trend).toBe(1);
    expect(result?.sensors[1].value).toBe(23);
    expect(result?.series[0].points.map((point) => point.value)).toEqual([-9, -8]);
    expect(result?.ventilation).toEqual({
      autoMode: true,
      speed: 5,
      targetTemperature: 25.5,
      direction: 'exhaust',
      damper: 'top',
      power: true,
      stateUpdatedAt: Date.parse(stationState.date),
    });
  });

  it('shows dashes when the controller has no state yet', () => {
    let result: ClimateSnapshot | undefined;
    api.snapshot().subscribe((snapshot) => (result = snapshot));

    http.expectOne(`${BASE}/api/Profiles`).flush([profile]);
    http.expectOne(`${BASE}/api/Sensors`).flush([sensors[0]]);
    http.expectOne(`${BASE}/api/Settings/7`).flush(settings);
    http.expectOne(`${BASE}/api/StationStates/latest`).flush('not found', {
      status: 404,
      statusText: 'Not Found',
    });
    expectHistory(http, 1, 'PT6H').flush([]);

    expect(result?.ventilation).toMatchObject({
      direction: null,
      speed: null,
      damper: null,
      power: null,
      stateUpdatedAt: null,
    });
    expect(result?.ventilation.targetTemperature).toBe(25.5);
  });

  it('keeps the TimeSpan format for subsequent requests', () => {
    api.snapshot().subscribe();
    http.expectOne(`${BASE}/api/Profiles`).flush([profile]);
    http.expectOne(`${BASE}/api/Sensors`).flush(sensors);
    http.expectOne(`${BASE}/api/Settings/7`).flush(settings);
    http.expectOne(`${BASE}/api/StationStates/latest`).flush(stationState);

    expectHistory(http, 1, 'PT6H').flush('bad', { status: 400, statusText: 'Bad Request' });
    expectHistory(http, 2, 'PT6H').flush('bad', { status: 400, statusText: 'Bad Request' });
    expectHistory(http, 1, '06:00:00').flush([]);
    expectHistory(http, 2, '06:00:00').flush([]);

    api.snapshot().subscribe();
    http.expectOne(`${BASE}/api/Profiles`).flush([profile]);
    http.expectOne(`${BASE}/api/Sensors`).flush(sensors);
    http.expectOne(`${BASE}/api/Settings/7`).flush(settings);
    http.expectOne(`${BASE}/api/StationStates/latest`).flush(stationState);
    expectHistory(http, 1, '06:00:00').flush([]);
    expectHistory(http, 2, '06:00:00').flush([]);
  });

  it('shows a missing sensor history as an empty series', () => {
    let result: ClimateSnapshot | undefined;
    api.snapshot().subscribe((snapshot) => (result = snapshot));

    http.expectOne(`${BASE}/api/Profiles`).flush([profile]);
    http.expectOne(`${BASE}/api/Sensors`).flush(sensors);
    http.expectOne(`${BASE}/api/Settings/7`).flush(settings);
    http.expectOne(`${BASE}/api/StationStates/latest`).flush(stationState);

    expectHistory(http, 1, 'PT6H').flush('not found', {
      status: 404,
      statusText: 'Not Found',
    });
    expectHistory(http, 2, 'PT6H').flush([
      { id: 4, sensorId: 2, date: '2026-11-01T12:00:00', value: 23 },
    ]);

    expect(result?.series[0].points).toEqual([]);
    expect(result?.sensors[0].value).toBeNull();
    expect(result?.series[1].points).toHaveLength(1);
  });

  it('uses the configured history formats and point limit', () => {
    config.update((current) => ({
      ...current,
      historyMinutesPrimary: 'PT4H',
      historyMinutesFallback: '04:00:00',
      maxSeriesPoints: 2,
    }));

    let result: ClimateSnapshot | undefined;
    api.snapshot().subscribe((snapshot) => (result = snapshot));

    http.expectOne(`${BASE}/api/Profiles`).flush([profile]);
    http.expectOne(`${BASE}/api/Sensors`).flush([sensors[0]]);
    http.expectOne(`${BASE}/api/Settings/7`).flush(settings);
    http.expectOne(`${BASE}/api/StationStates/latest`).flush(stationState);

    expectHistory(http, 1, 'PT4H').flush('bad format', {
      status: 400,
      statusText: 'Bad Request',
    });
    expectHistory(http, 1, '04:00:00').flush([
      { id: 1, sensorId: 1, date: '2026-11-01T12:00:00', value: -8 },
      { id: 2, sensorId: 1, date: '2026-11-01T10:00:00', value: -10 },
      { id: 3, sensorId: 1, date: '2026-11-01T11:00:00', value: -9 },
    ]);

    expect(result?.series[0].points.map((point) => point.value)).toEqual([-9, -8]);
  });

  it('uses the configured timeout for requests', async () => {
    config.update((current) => ({ ...current, requestTimeoutMs: 2_500 }));
    vi.useFakeTimers();

    try {
      let error: unknown;
      api.snapshot().subscribe({ error: (reason: unknown) => (error = reason) });
      const request = http.expectOne(`${BASE}/api/Profiles`);

      await vi.advanceTimersByTimeAsync(2_499);
      expect(error).toBeUndefined();

      await vi.advanceTimersByTimeAsync(1);
      expect(error).toBeInstanceOf(TimeoutError);
      expect(request.cancelled).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('propagates a network error instead of hiding it', () => {
    let error: unknown;
    api.snapshot().subscribe({ error: (reason: unknown) => (error = reason) });

    http.expectOne(`${BASE}/api/Profiles`).flush([profile]);
    http.expectOne(`${BASE}/api/Sensors`).flush([sensors[0]]);
    http.expectOne(`${BASE}/api/Settings/7`).flush(settings);
    http.expectOne(`${BASE}/api/StationStates/latest`).flush(stationState);

    expectHistory(http, 1, 'PT6H').error(new ProgressEvent('error'));

    expect(error).toBeTruthy();
  });

  it('re-reads settings and sends the full payload when toggling auto mode', () => {
    let autoMode: boolean | undefined;
    let speed: number | null | undefined;
    api.setAutoMode(false).subscribe((state) => {
      autoMode = state.autoMode;
      speed = state.speed;
    });

    http.expectOne(`${BASE}/api/Profiles`).flush([profile]);
    http.expectOne(`${BASE}/api/Settings/7`).flush(settings);

    const put = http.expectOne({ method: 'PUT', url: `${BASE}/api/Settings/7` });
    const body = put.request.body as SettingsWriteDto;

    expect(body).toEqual({
      name: 'Стандартные',
      givenTemperature: 25.5,
      maxSpeed: 14,
      periodUpdete: 60,
      isAuto: false,
      minDelta: 0,
      maxDelta: 3,
      maxDeltaExternal: 5,
      minExternal: 5,
      topDelteRoom: 3,
      minRoom: -1,
      profileId: 7,
    });

    put.flush({ ...settings, isAuto: false });
    http.expectOne(`${BASE}/api/StationStates/latest`).flush(stationState);

    expect(autoMode).toBe(false);
    expect(speed).toBe(5);
  });
});

describe('describeApiError', () => {
  it('explains timeout and HTTP failures', () => {
    expect(describeApiError(new TimeoutError())).toContain('10 секунд');
    expect(describeApiError(new TimeoutError(), 2_500)).toContain('2.5 секунд');
    expect(describeApiError(new HttpErrorResponse({ status: 0 }))).toContain('Нет связи');
    expect(describeApiError(new HttpErrorResponse({ status: 400 }))).toContain('400');
    expect(describeApiError(new HttpErrorResponse({ status: 404 }))).toContain('404');
  });
});
