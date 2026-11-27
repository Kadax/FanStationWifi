import { Service, signal } from '@angular/core';
import {
  AppConfig,
  AppConfigStatus,
  DEFAULT_APP_CONFIG,
  DEFAULT_HISTORY_MINUTES_FALLBACK,
  DEFAULT_HISTORY_MINUTES_PRIMARY,
  DEFAULT_HISTORY_WINDOW_HOURS,
  DEFAULT_REFRESH_INTERVAL_MS,
  DEFAULT_REQUEST_TIMEOUT_MS,
  DEFAULT_SERIES_POINTS,
  MAX_HISTORY_WINDOW_HOURS,
  MAX_REFRESH_INTERVAL_MS,
  MAX_REQUEST_TIMEOUT_MS,
  MAX_SERIES_POINTS,
  MIN_HISTORY_WINDOW_HOURS,
  MIN_REFRESH_INTERVAL_MS,
  MIN_REQUEST_TIMEOUT_MS,
  MIN_SERIES_POINTS,
} from './app-config';

/**
 * Загружает `config.json` при открытии сайта. Файл лежит в `public/`,
 * поэтому его можно менять на стенде без пересборки приложения.
 */
@Service()
export class AppConfigService {
  private readonly configState = signal<AppConfig>(DEFAULT_APP_CONFIG);
  private readonly statusState = signal<AppConfigStatus>('loading');
  private readonly errorState = signal<string | null>(null);

  readonly config = this.configState.asReadonly();
  readonly status = this.statusState.asReadonly();
  readonly error = this.errorState.asReadonly();

  async load(force = false): Promise<boolean> {
    if (!force && this.statusState() === 'ready') {
      return true;
    }

    this.statusState.set('loading');
    this.errorState.set(null);

    try {
      const base = typeof document === 'undefined' ? 'http://localhost/' : document.baseURI;
      const url = new URL('config.json', base).toString();
      const response = await fetch(url, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const raw: unknown = await response.json();
      this.configState.set(parseAppConfig(raw));
      this.statusState.set('ready');
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'неизвестная ошибка';
      this.errorState.set(`Не удалось загрузить config.json: ${detail}.`);
      this.statusState.set('error');
      return false;
    }
  }
}

export function parseAppConfig(value: unknown): AppConfig {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('ожидался JSON-объект');
  }

  const record = value as Record<string, unknown>;
  const apiBaseUrl = normalizeBaseUrl(record['apiBaseUrl']);

  if (!apiBaseUrl) {
    throw new Error('поле apiBaseUrl не задано или имеет неверный формат');
  }

  return {
    apiBaseUrl,
    refreshIntervalMs: normalizeNumberInRange(
      record['refreshIntervalMs'],
      DEFAULT_REFRESH_INTERVAL_MS,
      MIN_REFRESH_INTERVAL_MS,
      MAX_REFRESH_INTERVAL_MS,
    ),
    requestTimeoutMs: normalizeNumberInRange(
      record['requestTimeoutMs'],
      DEFAULT_REQUEST_TIMEOUT_MS,
      MIN_REQUEST_TIMEOUT_MS,
      MAX_REQUEST_TIMEOUT_MS,
    ),
    historyWindowHours: normalizeNumberInRange(
      record['historyWindowHours'],
      DEFAULT_HISTORY_WINDOW_HOURS,
      MIN_HISTORY_WINDOW_HOURS,
      MAX_HISTORY_WINDOW_HOURS,
    ),
    historyMinutesPrimary: normalizeString(
      record['historyMinutesPrimary'],
      DEFAULT_HISTORY_MINUTES_PRIMARY,
    ),
    historyMinutesFallback: normalizeString(
      record['historyMinutesFallback'],
      DEFAULT_HISTORY_MINUTES_FALLBACK,
    ),
    maxSeriesPoints: normalizeNumberInRange(
      record['maxSeriesPoints'],
      DEFAULT_SERIES_POINTS,
      MIN_SERIES_POINTS,
      MAX_SERIES_POINTS,
    ),
  };
}

function normalizeBaseUrl(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    return url.protocol === 'http:' || url.protocol === 'https:' ? trimmed : null;
  } catch {
    return null;
  }
}

function normalizeNumberInRange(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

function normalizeString(value: unknown, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : fallback;
}
