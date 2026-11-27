import {
  AirflowDirection,
  ClimateSnapshot,
  DamperPosition,
  SensorKind,
  SensorReading,
  SensorSeries,
  TemperaturePoint,
  VentilationState,
} from '../models/climate.model';
import { DEFAULT_SERIES_POINTS } from '../config/app-config';

/* ---------- DTO ответов FanStation (см. swagger.json) ---------- */

export interface SensorTypeDto {
  readonly id: number;
  readonly name: string | null;
  readonly description?: string | null;
}

export interface SensorDto {
  readonly id: number;
  readonly name: string | null;
  readonly isActive: boolean;
  readonly order: number | null;
  readonly type: SensorTypeDto | null;
  readonly typeId: number;
}

export interface ProfileDto {
  readonly id: number;
  readonly name: string | null;
  readonly isActive: boolean;
  readonly order: number | null;
}

export interface SettingsDto {
  readonly id: number;
  readonly profileId: number;
  readonly name: string | null;
  readonly givenTemperature: number;
  readonly maxSpeed: number;
  readonly periodUpdete: number;
  readonly isAuto: boolean;
  readonly minDelta: number | null;
  readonly maxDelta: number | null;
  readonly maxDeltaExternal: number | null;
  readonly minExternal: number | null;
  readonly topDelteRoom: number | null;
  readonly minRoom: number | null;
}

export interface SensorHistoryDto {
  readonly id: number;
  readonly sensorId: number;
  readonly date: string;
  readonly value: number;
}

/** `GET /api/StationStates/latest` (см. swagger.json). */
export interface StationStateDto {
  readonly id: number;
  /** `1` — питание включено, `0` — выключено. */
  readonly power: number;
  /** `0` — приток, `1` — вытяжка, `2` — реверс. */
  readonly direction: number;
  readonly speed: number;
  /** `0` — верхнее положение, `1` — нижнее. */
  readonly servoPosition: number;
  readonly date: string;
}

/** Тело `PUT /api/Settings/{profileId}`. */
export interface SettingsWriteDto {
  readonly name: string;
  readonly givenTemperature: number;
  readonly maxSpeed: number;
  readonly periodUpdete: number;
  readonly isAuto: boolean;
  readonly minDelta: number | null;
  readonly maxDelta: number | null;
  readonly maxDeltaExternal: number | null;
  readonly minExternal: number | null;
  readonly topDelteRoom: number | null;
  readonly minRoom: number | null;
  readonly profileId: number;
}

/* ---------- Маппинг ---------- */

export function selectProfile(profiles: readonly ProfileDto[]): ProfileDto | null {
  return profiles.find((profile) => profile.isActive) ?? profiles[0] ?? null;
}

/**
 * Оставляет активные датчики в стабильном порядке: сначала `order`, затем `id`.
 * У тестового стенда `order` пустой, поэтому порядок задаёт `id`.
 */
export function selectSensors(sensors: readonly SensorDto[]): readonly SensorDto[] {
  return sensors
    .filter((sensor) => sensor.isActive)
    .slice()
    .sort((left, right) => {
      const leftOrder = left.order ?? Number.MAX_SAFE_INTEGER;
      const rightOrder = right.order ?? Number.MAX_SAFE_INTEGER;
      return leftOrder === rightOrder ? left.id - right.id : leftOrder - rightOrder;
    });
}

export function sensorLabel(sensor: SensorDto): string {
  const name = sensor.name?.trim();
  return name ? name : `Датчик ${sensor.id}`;
}

/**
 * Приводит `type.name` к одному из известных типов графика.
 * Неизвестное или пустое значение попадает в отдельную группу `unknown`.
 */
export function sensorKind(sensor: SensorDto): SensorKind {
  const name = sensor.type?.name?.trim().toLowerCase();
  return name === 'external' || name === 'internal' ? name : 'unknown';
}

/**
 * Приводит историю к возрастающему ряду: отбрасывает битые записи,
 * убирает дубли по времени и ограничивает длину.
 */
export function parseHistory(
  raw: readonly SensorHistoryDto[],
  maxPoints = DEFAULT_SERIES_POINTS,
): readonly TemperaturePoint[] {
  const byTimestamp = new Map<number, number>();

  for (const entry of raw) {
    const timestamp = Date.parse(entry.date);
    if (!Number.isFinite(timestamp) || !Number.isFinite(entry.value)) {
      continue;
    }
    byTimestamp.set(timestamp, entry.value);
  }

  const points = [...byTimestamp.entries()]
    .map(([timestamp, value]) => ({ timestamp, value }))
    .sort((left, right) => left.timestamp - right.timestamp);

  return points.length > maxPoints ? points.slice(-maxPoints) : points;
}

export function buildSeries(sensor: SensorDto, points: readonly TemperaturePoint[]): SensorSeries {
  return { id: sensor.id, label: sensorLabel(sensor), kind: sensorKind(sensor), points };
}

export function buildReading(
  sensor: SensorDto,
  points: readonly TemperaturePoint[],
): SensorReading {
  const last = points.at(-1);
  const previous = points.length > 1 ? points.at(-2) : undefined;
  const trend = last && previous ? Math.round((last.value - previous.value) * 100) / 100 : null;

  return {
    id: sensor.id,
    label: sensorLabel(sensor),
    value: last?.value ?? null,
    trend,
    updatedAt: last?.timestamp ?? null,
  };
}

export function mapDirection(value: number): AirflowDirection | null {
  switch (value) {
    case 0:
      return 'supply';
    case 1:
      return 'exhaust';
    case 2:
      return 'reversible';
    default:
      return null;
  }
}

export function mapDamper(value: number): DamperPosition | null {
  if (value === 0) {
    return 'top';
  }
  if (value === 1) {
    return 'bottom';
  }
  return null;
}

type StationStateView = Pick<
  VentilationState,
  'direction' | 'speed' | 'damper' | 'power' | 'stateUpdatedAt'
>;

/** Состояние станции необязательно: при 404 показываем прочерки. */
export function mapStationState(state: StationStateDto | null): StationStateView {
  if (!state) {
    return {
      direction: null,
      speed: null,
      damper: null,
      power: null,
      stateUpdatedAt: null,
    };
  }

  const timestamp = Date.parse(state.date);

  return {
    direction: mapDirection(state.direction),
    speed: Number.isFinite(state.speed) ? state.speed : null,
    damper: mapDamper(state.servoPosition),
    power: state.power === 1 ? true : state.power === 0 ? false : null,
    stateUpdatedAt: Number.isFinite(timestamp) ? timestamp : null,
  };
}

export function mapVentilation(
  settings: SettingsDto | null,
  stationState: StationStateDto | null = null,
): VentilationState {
  return {
    ...mapStationState(stationState),
    autoMode: settings?.isAuto ?? false,
    targetTemperature:
      settings && Number.isFinite(settings.givenTemperature) ? settings.givenTemperature : null,
  };
}

export function buildSnapshot(
  settings: SettingsDto | null,
  stationState: StationStateDto | null,
  series: readonly SensorSeries[],
  sensors: readonly SensorDto[],
): ClimateSnapshot {
  const readings = sensors.map((sensor) => {
    const points = series.find((item) => item.id === sensor.id)?.points ?? [];
    return buildReading(sensor, points);
  });

  const timestamps = series.flatMap((item) =>
    item.points.length > 0 ? [item.points[item.points.length - 1].timestamp] : [],
  );

  return {
    updatedAt: timestamps.length > 0 ? Math.max(...timestamps) : 0,
    sensors: readings,
    series,
    ventilation: mapVentilation(settings, stationState),
    online: true,
  };
}

/** Полное тело PUT: сохраняем текущие настройки и меняем только `isAuto`. */
export function toSettingsWrite(settings: SettingsDto, autoMode: boolean): SettingsWriteDto {
  return {
    name: settings.name ?? '',
    givenTemperature: settings.givenTemperature,
    maxSpeed: settings.maxSpeed,
    periodUpdete: settings.periodUpdete,
    isAuto: autoMode,
    minDelta: settings.minDelta ?? null,
    maxDelta: settings.maxDelta ?? null,
    maxDeltaExternal: settings.maxDeltaExternal ?? null,
    minExternal: settings.minExternal ?? null,
    topDelteRoom: settings.topDelteRoom ?? null,
    minRoom: settings.minRoom ?? null,
    profileId: settings.profileId,
  };
}
