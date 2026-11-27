import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, Subscription, catchError, exhaustMap, map, merge, timer } from 'rxjs';
import { CLIMATE_API } from '../../core/api/climate-api';
import { describeApiError } from '../../core/api/fan-station-api';
import { AppConfigService } from '../../core/config/app-config.service';
import { ClimateSnapshot, SensorSeries } from '../../core/models/climate.model';
import { formatClock } from '../../shared/format';
import { PowerToggle } from './components/power-toggle/power-toggle';
import { SensorCard } from './components/sensor-card/sensor-card';
import { TemperatureChart } from './components/temperature-chart/temperature-chart';
import { VentilationStatus } from './components/ventilation-status/ventilation-status';

type StatusTone = 'on' | 'off' | 'pending' | 'error';

interface StatusView {
  readonly label: string;
  readonly tone: StatusTone;
}

interface SeriesGroups {
  readonly external: readonly SensorSeries[];
  readonly internal: readonly SensorSeries[];
  readonly other: readonly SensorSeries[];
}

@Component({
  selector: 'app-dashboard',
  imports: [TemperatureChart, SensorCard, VentilationStatus, PowerToggle],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly api = inject(CLIMATE_API);
  private readonly appConfig = inject(AppConfigService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refreshTrigger = new Subject<void>();
  private polling: Subscription | null = null;

  protected readonly appConfigError = this.appConfig.error;
  protected readonly snapshot = signal<ClimateSnapshot | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly powerPending = signal(false);
  protected readonly powerError = signal<string | null>(null);
  protected readonly now = signal('--:--:--');

  protected readonly status = computed<StatusView>(() => {
    if (this.appConfigError()) {
      return { label: 'ОШИБКА КОНФИГУРАЦИИ', tone: 'error' };
    }
    if (this.loading()) {
      return { label: 'ПОДКЛЮЧЕНИЕ', tone: 'pending' };
    }

    const snapshot = this.snapshot();
    if (this.error() || !snapshot?.online) {
      return { label: 'НЕТ СВЯЗИ', tone: 'error' };
    }

    return snapshot.ventilation.autoMode
      ? { label: 'АВТОРЕЖИМ', tone: 'on' }
      : { label: 'РУЧНОЙ РЕЖИМ', tone: 'off' };
  });

  private readonly groups = computed<SeriesGroups>(() =>
    groupSeriesByKind(this.snapshot()?.series ?? []),
  );

  protected readonly externalSeries = computed(() => this.groups().external);
  protected readonly internalSeries = computed(() => this.groups().internal);
  protected readonly otherSeries = computed(() => this.groups().other);

  private readonly historyWindowHours = computed(() => this.appConfig.config().historyWindowHours);

  protected readonly externalMeta = computed(() =>
    chartMeta(this.externalSeries(), this.historyWindowHours()),
  );
  protected readonly internalMeta = computed(() =>
    chartMeta(this.internalSeries(), this.historyWindowHours()),
  );
  protected readonly otherMeta = computed(() =>
    chartMeta(this.otherSeries(), this.historyWindowHours()),
  );

  protected readonly ventMeta = computed(() => {
    const ventilation = this.snapshot()?.ventilation;
    if (!ventilation) {
      return '';
    }

    const power =
      ventilation.power === null
        ? 'питание —'
        : ventilation.power
          ? 'питание вкл'
          : 'питание выкл';
    return `${power} · ${ventilation.autoMode ? 'авто' : 'ручной'}`;
  });

  constructor() {
    if (this.appConfig.status() === 'ready') {
      this.startPolling();
    } else {
      this.loading.set(false);
    }

    afterNextRender(() => {
      const tick = () => this.now.set(formatClock(new Date()));
      tick();
      const timer = setInterval(tick, 1000);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  protected loadSnapshot(): void {
    this.loading.set(this.snapshot() === null);
    this.refreshTrigger.next();
  }

  protected async retryConfig(): Promise<void> {
    this.loading.set(true);
    const ok = await this.appConfig.load(true);

    if (ok) {
      this.startPolling();
    } else {
      this.loading.set(false);
    }
  }

  protected setAutoMode(autoMode: boolean): void {
    if (this.powerPending()) {
      return;
    }

    this.powerPending.set(true);
    this.powerError.set(null);

    this.api
      .setAutoMode(autoMode)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ventilation) => {
          this.snapshot.update((current) => (current ? { ...current, ventilation } : current));
          this.powerPending.set(false);
        },
        error: (error: unknown) => {
          this.powerError.set(describeApiError(error, this.appConfig.config().requestTimeoutMs));
          this.powerPending.set(false);
        },
      });
  }

  private startPolling(): void {
    this.polling?.unsubscribe();

    const interval = this.appConfig.config().refreshIntervalMs;
    const requests = merge(
      timer(0, interval).pipe(map(() => undefined)),
      this.refreshTrigger.pipe(map(() => undefined)),
    );

    this.polling = requests
      .pipe(
        exhaustMap(() =>
          this.api.snapshot().pipe(
            catchError((error: unknown) => {
              this.handleSnapshotError(error);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((snapshot) => this.applySnapshot(snapshot));
  }

  private applySnapshot(snapshot: ClimateSnapshot): void {
    this.snapshot.set(snapshot);
    this.error.set(null);
    this.loading.set(false);
  }

  private handleSnapshotError(error: unknown): void {
    this.error.set(describeApiError(error, this.appConfig.config().requestTimeoutMs));
    this.loading.set(false);
  }
}

/** Разделяет ряды по типу сенсора, сохраняя порядок из API. */
export function groupSeriesByKind(series: readonly SensorSeries[]): SeriesGroups {
  return {
    external: series.filter((item) => item.kind === 'external'),
    internal: series.filter((item) => item.kind === 'internal'),
    other: series.filter((item) => item.kind === 'unknown'),
  };
}

function chartMeta(series: readonly SensorSeries[], historyWindowHours: number): string {
  return `${sensorCountLabel(series.length)} · ${historyWindowHours} ч`;
}

function sensorCountLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return `${count} датчик`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} датчика`;
  }
  return `${count} датчиков`;
}
