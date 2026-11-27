/** Направление воздушного потока из `StationStateDTO.direction`. */
export type AirflowDirection = 'supply' | 'exhaust' | 'reversible';

/** Положение заслонки из `StationStateDTO.servoPosition`. */
export type DamperPosition = 'top' | 'bottom';

/** Показание одного датчика для карточки. */
export interface SensorReading {
  /** Числовой идентификатор датчика в API. */
  readonly id: number;
  /** Подпись из API, например «Комната 1». */
  readonly label: string;
  /** Последнее значение, °C. `null`, если истории нет. */
  readonly value: number | null;
  /** Изменение относительно предыдущего замера, °C. `null`, если точек меньше двух. */
  readonly trend: number | null;
  /** Время последнего замера, Unix-мс. */
  readonly updatedAt: number | null;
}

/** Точка временного ряда одного датчика. */
export interface TemperaturePoint {
  readonly timestamp: number;
  readonly value: number;
}

/** Тип датчика, определяющий график: значение `SensorDto.type.name`. */
export type SensorKind = 'external' | 'internal' | 'unknown';

/** Ряд температуры для графика. */
export interface SensorSeries {
  readonly id: number;
  readonly label: string;
  /** Внешний, внутренний или неопознанный датчик. */
  readonly kind: SensorKind;
  readonly points: readonly TemperaturePoint[];
}

export interface VentilationState {
  /** Направление из `StationStateDTO.direction`. */
  readonly direction: AirflowDirection | null;
  /** Текущая скорость из `StationStateDTO.speed`. */
  readonly speed: number | null;
  /** Положение заслонки из `StationStateDTO.servoPosition`. */
  readonly damper: DamperPosition | null;
  /** Питание станции: `StationStateDTO.power === 1`. */
  readonly power: boolean | null;
  /** Время последнего состояния станции, Unix-мс. */
  readonly stateUpdatedAt: number | null;
  /** Заданная температура из настроек профиля, °C. */
  readonly targetTemperature: number | null;
  /** Автоматический режим работы (`Settings.isAuto`). */
  readonly autoMode: boolean;
}

/** Полный снимок состояния климатической системы. */
export interface ClimateSnapshot {
  /** Время самого свежего замера, Unix-мс. */
  readonly updatedAt: number;
  readonly sensors: readonly SensorReading[];
  readonly series: readonly SensorSeries[];
  readonly ventilation: VentilationState;
  /** Есть ли связь с контроллером. */
  readonly online: boolean;
}
