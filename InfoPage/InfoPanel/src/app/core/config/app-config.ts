/** Параметры сайта, загружаемые из статического config.json при старте. */
export interface AppConfig {
  /** Базовый адрес API без завершающего слэша, например `https://localhost:7109`. */
  readonly apiBaseUrl: string;
  /** Период автоматического обновления данных, мс. */
  readonly refreshIntervalMs: number;
  /** Ограничение ожидания ответа контроллера, мс. */
  readonly requestTimeoutMs: number;
  /** Окно истории, отображаемое в подписях графиков, часы. */
  readonly historyWindowHours: number;
  /** Формат `minutes`, который запрашивается первым. */
  readonly historyMinutesPrimary: string;
  /** Рабочий формат `minutes`, используемый при ответе 400. */
  readonly historyMinutesFallback: string;
  /** Максимальное количество точек в одном ряду. */
  readonly maxSeriesPoints: number;
}

export type AppConfigStatus = 'loading' | 'ready' | 'error';

export const DEFAULT_REFRESH_INTERVAL_MS = 15_000;
export const MIN_REFRESH_INTERVAL_MS = 2_000;
export const MAX_REFRESH_INTERVAL_MS = 300_000;

export const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
export const MIN_REQUEST_TIMEOUT_MS = 1_000;
export const MAX_REQUEST_TIMEOUT_MS = 120_000;

export const DEFAULT_HISTORY_WINDOW_HOURS = 6;
export const MIN_HISTORY_WINDOW_HOURS = 1;
export const MAX_HISTORY_WINDOW_HOURS = 12;

export const DEFAULT_HISTORY_MINUTES_PRIMARY = 'PT6H';
export const DEFAULT_HISTORY_MINUTES_FALLBACK = '06:00:00';

export const DEFAULT_SERIES_POINTS = 180;
export const MIN_SERIES_POINTS = 1;
export const MAX_SERIES_POINTS = 2_000;

export const DEFAULT_APP_CONFIG: AppConfig = {
  apiBaseUrl: 'https://localhost:7109',
  refreshIntervalMs: DEFAULT_REFRESH_INTERVAL_MS,
  requestTimeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
  historyWindowHours: DEFAULT_HISTORY_WINDOW_HOURS,
  historyMinutesPrimary: DEFAULT_HISTORY_MINUTES_PRIMARY,
  historyMinutesFallback: DEFAULT_HISTORY_MINUTES_FALLBACK,
  maxSeriesPoints: DEFAULT_SERIES_POINTS,
};
