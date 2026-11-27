import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';
import { CLIMATE_API, ClimateApi } from '../../core/api/climate-api';
import { DEFAULT_APP_CONFIG } from '../../core/config/app-config';
import { AppConfigService } from '../../core/config/app-config.service';
import { ClimateSnapshot, VentilationState } from '../../core/models/climate.model';
import { Dashboard, groupSeriesByKind } from './dashboard';

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

const VENTILATION: VentilationState = {
  direction: 'exhaust',
  speed: 5,
  damper: 'top',
  power: true,
  stateUpdatedAt: Date.parse('2026-11-22T22:30:01'),
  targetTemperature: 25.5,
  autoMode: true,
};

const SERIES = [1, 2, 3, 4].map((id) => ({
  id,
  label: id === 1 ? 'Улица' : `Комната ${id - 1}`,
  kind: id === 1 ? ('external' as const) : ('internal' as const),
  points: [
    { timestamp: 1_000, value: 20 + id },
    { timestamp: 2_000, value: 21 + id },
  ],
}));

const SNAPSHOT: ClimateSnapshot = {
  updatedAt: 2_000,
  online: true,
  ventilation: VENTILATION,
  series: SERIES,
  sensors: SERIES.map((item) => ({
    id: item.id,
    label: item.label,
    value: item.points[1].value,
    trend: 1,
    updatedAt: 2_000,
  })),
};

class FakeClimateApi implements ClimateApi {
  snapshotCalls = 0;
  lastAutoMode: boolean | null = null;
  snapshotData: ClimateSnapshot = SNAPSHOT;

  snapshot(): Observable<ClimateSnapshot> {
    this.snapshotCalls += 1;
    return of(this.snapshotData);
  }

  setAutoMode(autoMode: boolean): Observable<VentilationState> {
    this.lastAutoMode = autoMode;
    return of({ ...VENTILATION, autoMode });
  }
}

function createConfig(
  overrides: { status?: string; error?: string | null; historyWindowHours?: number } = {},
) {
  return {
    config: signal({
      ...DEFAULT_APP_CONFIG,
      apiBaseUrl: 'https://api.test',
      historyWindowHours: overrides.historyWindowHours ?? DEFAULT_APP_CONFIG.historyWindowHours,
    }),
    status: signal(overrides.status ?? 'ready'),
    error: signal(overrides.error ?? null),
    load: async () => overrides.status !== 'error',
  };
}

async function renderDashboard(): Promise<ComponentFixture<Dashboard>> {
  const fixture = TestBed.createComponent(Dashboard);
  fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
  return fixture;
}

describe('groupSeriesByKind', () => {
  it('splits series by type while preserving order', () => {
    const groups = groupSeriesByKind(SERIES);

    expect(groups.external.map((item) => item.id)).toEqual([1]);
    expect(groups.internal.map((item) => item.id)).toEqual([2, 3, 4]);
    expect(groups.other).toEqual([]);
  });
});

describe('Dashboard', () => {
  let api: FakeClimateApi;

  beforeAll(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(async () => {
    api = new FakeClimateApi();

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        { provide: CLIMATE_API, useValue: api },
        { provide: AppConfigService, useValue: createConfig() },
      ],
    }).compileComponents();
  });

  it('renders all four sensors and the ventilation block', async () => {
    const fixture = await renderDashboard();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('Информационная панель');
    expect(compiled.querySelectorAll('app-sensor-card')).toHaveLength(4);
    expect(compiled.textContent).toContain('текущая скорость');
    expect(compiled.textContent).toContain('Вытяжка');
    expect(compiled.textContent).toContain('Верхнее');
    expect(compiled.textContent).toContain('питание вкл');
    expect(compiled.textContent).toContain('Автоматический режим');
  });

  it('renders separate external and internal charts with their own counts', async () => {
    const fixture = await renderDashboard();
    const compiled = fixture.nativeElement as HTMLElement;
    const charts = compiled.querySelectorAll('app-temperature-chart');

    expect(charts).toHaveLength(2);
    expect(compiled.textContent).toContain('Температура · улица');
    expect(compiled.textContent).toContain('Температура · помещения');
    expect(compiled.textContent).toContain('1 датчик · 6 ч');
    expect(compiled.textContent).toContain('3 датчика · 6 ч');
    expect(compiled.querySelectorAll('.legend--target')).toHaveLength(1);
  });

  it('uses the configured history window in chart captions', async () => {
    TestBed.overrideProvider(AppConfigService, {
      useValue: createConfig({ historyWindowHours: 8 }),
    });

    const fixture = await renderDashboard();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('1 датчик · 8 ч');
    expect(compiled.textContent).toContain('3 датчика · 8 ч');
  });

  it('adds a third chart for sensors with an unknown type', async () => {
    const unknown = {
      ...SERIES[0],
      id: 5,
      label: 'Гараж',
      kind: 'unknown' as const,
    };
    const snapshot = {
      ...SNAPSHOT,
      series: [...SNAPSHOT.series, unknown],
      sensors: [...SNAPSHOT.sensors, { ...unknown, value: 18, trend: null, updatedAt: 2_000 }],
    };
    TestBed.overrideProvider(CLIMATE_API, {
      useValue: Object.assign(api, { snapshotData: snapshot }),
    });

    const fixture = await renderDashboard();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelectorAll('app-temperature-chart')).toHaveLength(3);
    expect(compiled.textContent).toContain('Температура · прочие датчики');
    expect(compiled.querySelector('.charts')?.classList).toContain('charts--many');
  });

  it('polls the API once after start', async () => {
    await renderDashboard();

    expect(api.snapshotCalls).toBe(1);
  });

  it('sends the flipped auto mode when the switch is used', async () => {
    const fixture = await renderDashboard();
    const compiled = fixture.nativeElement as HTMLElement;
    const toggle = compiled.querySelector<HTMLInputElement>('.switch__input');

    expect(toggle?.checked).toBe(true);
    toggle?.click();
    fixture.detectChanges();

    expect(api.lastAutoMode).toBe(false);
    expect(compiled.querySelector('.power__state')?.textContent).toContain('ВЫКЛ');
  });

  it('shows a configuration error with a retry action', async () => {
    TestBed.overrideProvider(AppConfigService, {
      useValue: createConfig({
        status: 'error',
        error: 'Не удалось загрузить config.json: HTTP 404.',
      }),
    });

    const fixture = await renderDashboard();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.state__code')?.textContent).toContain('ERR_CONFIG');
    expect(compiled.textContent).toContain('Не удалось загрузить config.json');
    expect(compiled.querySelector('.state__action')).not.toBeNull();
  });
});
