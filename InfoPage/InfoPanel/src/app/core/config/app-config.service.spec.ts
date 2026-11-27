import { TestBed } from '@angular/core/testing';
import {
  DEFAULT_APP_CONFIG,
  DEFAULT_HISTORY_MINUTES_FALLBACK,
  DEFAULT_HISTORY_MINUTES_PRIMARY,
  MAX_HISTORY_WINDOW_HOURS,
  MAX_REFRESH_INTERVAL_MS,
  MAX_REQUEST_TIMEOUT_MS,
  MAX_SERIES_POINTS,
  MIN_HISTORY_WINDOW_HOURS,
  MIN_REFRESH_INTERVAL_MS,
  MIN_REQUEST_TIMEOUT_MS,
  MIN_SERIES_POINTS,
} from './app-config';
import { AppConfigService, parseAppConfig } from './app-config.service';

const API_URL = 'https://localhost:7109';

describe('parseAppConfig', () => {
  it('reads the API address and all API settings', () => {
    const config = parseAppConfig({
      apiBaseUrl: `${API_URL}/`,
      refreshIntervalMs: 30_000,
      requestTimeoutMs: 20_000,
      historyWindowHours: 8,
      historyMinutesPrimary: 'PT8H',
      historyMinutesFallback: '08:00:00',
      maxSeriesPoints: 240,
    });

    expect(config).toEqual({
      apiBaseUrl: API_URL,
      refreshIntervalMs: 30_000,
      requestTimeoutMs: 20_000,
      historyWindowHours: 8,
      historyMinutesPrimary: 'PT8H',
      historyMinutesFallback: '08:00:00',
      maxSeriesPoints: 240,
    });
  });

  it('uses defaults for omitted fields', () => {
    expect(parseAppConfig({ apiBaseUrl: API_URL })).toEqual(DEFAULT_APP_CONFIG);
  });

  it('clamps numeric fields to their allowed ranges', () => {
    expect(
      parseAppConfig({
        apiBaseUrl: API_URL,
        refreshIntervalMs: 1,
        requestTimeoutMs: 1,
        historyWindowHours: 0,
        maxSeriesPoints: 0,
      }),
    ).toMatchObject({
      refreshIntervalMs: MIN_REFRESH_INTERVAL_MS,
      requestTimeoutMs: MIN_REQUEST_TIMEOUT_MS,
      historyWindowHours: MIN_HISTORY_WINDOW_HOURS,
      maxSeriesPoints: MIN_SERIES_POINTS,
    });

    expect(
      parseAppConfig({
        apiBaseUrl: API_URL,
        refreshIntervalMs: 10_000_000,
        requestTimeoutMs: 10_000_000,
        historyWindowHours: 100,
        maxSeriesPoints: 10_000,
      }),
    ).toMatchObject({
      refreshIntervalMs: MAX_REFRESH_INTERVAL_MS,
      requestTimeoutMs: MAX_REQUEST_TIMEOUT_MS,
      historyWindowHours: MAX_HISTORY_WINDOW_HOURS,
      maxSeriesPoints: MAX_SERIES_POINTS,
    });
  });

  it('trims history formats and falls back for blank ones', () => {
    expect(
      parseAppConfig({
        apiBaseUrl: API_URL,
        historyMinutesPrimary: ' PT4H ',
        historyMinutesFallback: ' 04:00:00 ',
      }),
    ).toMatchObject({
      historyMinutesPrimary: 'PT4H',
      historyMinutesFallback: '04:00:00',
    });

    expect(
      parseAppConfig({
        apiBaseUrl: API_URL,
        historyMinutesPrimary: '   ',
        historyMinutesFallback: '',
      }),
    ).toMatchObject({
      historyMinutesPrimary: DEFAULT_HISTORY_MINUTES_PRIMARY,
      historyMinutesFallback: DEFAULT_HISTORY_MINUTES_FALLBACK,
    });
  });

  it('rejects a missing or malformed address', () => {
    expect(() => parseAppConfig({})).toThrow();
    expect(() => parseAppConfig({ apiBaseUrl: 'ftp://localhost' })).toThrow();
    expect(() => parseAppConfig({ apiBaseUrl: '   ' })).toThrow();
    expect(() => parseAppConfig(null)).toThrow();
  });

  it('allows a root-relative address', () => {
    expect(parseAppConfig({ apiBaseUrl: '/api/' }).apiBaseUrl).toBe('/api');
  });
});

describe('AppConfigService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads config.json without caching', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        apiBaseUrl: API_URL,
        refreshIntervalMs: 20_000,
        requestTimeoutMs: 5_000,
        historyWindowHours: 8,
        historyMinutesPrimary: 'PT8H',
        historyMinutesFallback: '08:00:00',
        maxSeriesPoints: 240,
      }),
    });

    const service = TestBed.inject(AppConfigService);
    await expect(service.load()).resolves.toBe(true);

    expect(service.status()).toBe('ready');
    expect(service.config()).toEqual({
      apiBaseUrl: API_URL,
      refreshIntervalMs: 20_000,
      requestTimeoutMs: 5_000,
      historyWindowHours: 8,
      historyMinutesPrimary: 'PT8H',
      historyMinutesFallback: '08:00:00',
      maxSeriesPoints: 240,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('config.json'),
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('reports an error when the file cannot be loaded', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 });

    const service = TestBed.inject(AppConfigService);
    await expect(service.load()).resolves.toBe(false);

    expect(service.status()).toBe('error');
    expect(service.error()).toContain('config.json');
  });

  it('reports an error for an invalid payload', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ refreshIntervalMs: 10_000 }) });

    const service = TestBed.inject(AppConfigService);
    await expect(service.load()).resolves.toBe(false);

    expect(service.status()).toBe('error');
  });
});
