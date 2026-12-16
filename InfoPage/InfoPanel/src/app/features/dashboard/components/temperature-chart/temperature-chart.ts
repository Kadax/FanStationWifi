import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { SensorSeries } from '../../../../core/models/climate.model';
import { formatRelativeTime, formatTemperature } from '../../../../shared/format';
import { seriesColor } from '../../../../shared/palette';

interface PlotPoint {
  readonly x: number;
  readonly y: number;
}

interface ChartSeries {
  readonly id: number;
  readonly label: string;
  readonly color: string;
  readonly path: string;
  readonly last: PlotPoint | null;
  readonly lastValue: number | null;
}

interface GridLine {
  readonly y: number;
  readonly label: string;
}

interface XTick {
  readonly x: number;
  readonly label: string;
}

interface TableRow {
  readonly time: string;
  readonly values: readonly string[];
}

const DEFAULT_WIDTH = 760;
const DEFAULT_HEIGHT = 280;
const MAX_TABLE_ROWS = 6;
const COMPACT_HEIGHT = 160;
const FULL_PLOT = { top: 16, right: 14, bottom: 28, left: 48 } as const;
const COMPACT_PLOT = { top: 8, right: 6, bottom: 14, left: 30 } as const;

@Component({
  selector: 'app-temperature-chart',
  templateUrl: './temperature-chart.html',
  styleUrl: './temperature-chart.scss',
})
export class TemperatureChart {
  readonly series = input.required<readonly SensorSeries[]>();
  readonly target = input<number | null>(null);
  /** Подпись для `aria-label` и таблицы, чтобы различать несколько графиков. */
  readonly title = input('График температуры');
  /** Сдвиг в палитре, чтобы цвет ряда совпадал с цветом его карточки. */
  readonly colorStart = input(0);

  private readonly destroyRef = inject(DestroyRef);
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');

  /** Реальные размеры области графика в CSS-пикселях; на сервере — значения по умолчанию. */
  protected readonly width = signal(DEFAULT_WIDTH);
  protected readonly height = signal(DEFAULT_HEIGHT);

  /** Плотный режим включается, когда график реально стал низким. */
  protected readonly compact = computed(() => this.height() < COMPACT_HEIGHT);
  protected readonly plot = computed(() => (this.compact() ? COMPACT_PLOT : FULL_PLOT));

  protected readonly plotWidth = computed(() =>
    Math.max(this.compact() ? 100 : 140, this.width() - this.plot().left - this.plot().right),
  );
  protected readonly plotHeight = computed(() =>
    Math.max(40, this.height() - this.plot().top - this.plot().bottom),
  );
  protected readonly plotRight = computed(() => this.plot().left + this.plotWidth());
  protected readonly plotBottom = computed(() => this.plot().top + this.plotHeight());
  protected readonly plotCenterX = computed(() => this.plot().left + this.plotWidth() / 2);

  private readonly timeRange = computed(() => {
    const timestamps = this.series().flatMap((item) => item.points.map((point) => point.timestamp));

    if (timestamps.length === 0) {
      return null;
    }

    return { from: Math.min(...timestamps), to: Math.max(...timestamps) };
  });

  constructor() {
    afterNextRender(() => {
      const element = this.canvas().nativeElement;
      const measure = (width: number, height: number) => {
        if (width >= 160 && height >= 60) {
          this.width.set(Math.round(width));
          this.height.set(Math.round(height));
        }
      };

      const initial = element.getBoundingClientRect();
      measure(initial.width, initial.height);

      const observer = new ResizeObserver(([entry]) => {
        if (entry) {
          measure(entry.contentRect.width, entry.contentRect.height);
        }
      });
      observer.observe(element);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected readonly bounds = computed(() => {
    const values = this.series().flatMap((item) => item.points.map((point) => point.value));
    const target = this.target();

    if (target !== null) {
      values.push(target);
    }

    const rawMin = values.length > 0 ? Math.min(...values) : 0;
    const rawMax = values.length > 0 ? Math.max(...values) : 30;
    const step = 5;
    const min = Math.floor(rawMin / step) * step;
    let max = Math.ceil(rawMax / step) * step;

    if (max - min < 2 * step) {
      max = min + 2 * step;
    }

    return { min, max };
  });

  private readonly yFor = (value: number): number => {
    const { min, max } = this.bounds();
    const ratio = (value - min) / (max - min);
    return this.plot().top + (1 - ratio) * this.plotHeight();
  };

  private readonly xFor = (timestamp: number): number => {
    const range = this.timeRange();

    if (!range || range.from === range.to) {
      return this.plotCenterX();
    }

    return this.plot().left + ((timestamp - range.from) / (range.to - range.from)) * this.plotWidth();
  };

  protected readonly seriesViews = computed<readonly ChartSeries[]>(() =>
    this.series().map((item, index) => {
      const points = item.points.map((point) => ({
        x: this.xFor(point.timestamp),
        y: this.yFor(point.value),
      }));
      const lastPoint = item.points.at(-1);
      const path =
        points.length < 2
          ? ''
          : points
              .map(
                (point, pointIndex) =>
                  `${pointIndex === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`,
              )
              .join(' ');

      return {
        id: item.id,
        label: item.label,
        color: seriesColor(this.colorStart() + index),
        path,
        last: points.at(-1) ?? null,
        lastValue: lastPoint?.value ?? null,
      };
    }),
  );

  protected readonly gridLines = computed<readonly GridLine[]>(() => {
    const { min, max } = this.bounds();
    const intervals = this.compact() ? 2 : 5;
    const step = (max - min) / intervals;
    return Array.from({ length: intervals + 1 }, (_, index) => {
      const value = max - index * step;
      return {
        y: this.yFor(value),
        label: `${Math.round(value)}°`,
      };
    });
  });

  protected readonly xTicks = computed<readonly XTick[]>(() => {
    const range = this.timeRange();
    if (!range) {
      return [];
    }

    if (range.from === range.to) {
      return [{ x: this.plotCenterX(), label: '0' }];
    }

    const count = this.compact() ? 3 : 5;
    const seen = new Set<string>();
    const ticks: XTick[] = [];

    for (let index = 0; index < count; index += 1) {
      const timestamp = range.from + ((range.to - range.from) * index) / (count - 1);
      const label = formatRelativeTime(range.to - timestamp);
      if (!seen.has(label)) {
        seen.add(label);
        ticks.push({ x: this.xFor(timestamp), label });
      }
    }

    return ticks;
  });

  protected readonly comfortBand = computed<{ y: number; height: number } | null>(() => {
    const target = this.target();
    if (target === null) {
      return null;
    }

    const { min, max } = this.bounds();
    const top = Math.min(max, target + 2);
    const bottom = Math.max(min, target - 2);
    if (top <= bottom) {
      return null;
    }

    const y = this.yFor(top);
    return { y, height: this.yFor(bottom) - y };
  });

  protected readonly targetY = computed<number | null>(() => {
    const target = this.target();
    if (target === null) {
      return null;
    }
    const { min, max } = this.bounds();
    return target >= min && target <= max ? this.yFor(target) : null;
  });

  protected readonly chartLabel = computed(() => {
    const range = this.timeRange();
    const readings = this.seriesViews()
      .filter((item) => item.lastValue !== null)
      .map((item) => `${item.label} ${formatTemperature(item.lastValue ?? 0)}`)
      .join(', ');

    if (!range) {
      return `${this.title()}: нет данных.`;
    }

    if (range.to === range.from) {
      const suffix = readings ? ` ${readings}.` : '';
      return `${this.title()}: последние показания.${suffix}`;
    }

    const minutes = Math.round((range.to - range.from) / 60_000);
    const suffix = readings ? ` ${readings}.` : '';
    return `${this.title()} за последние ${minutes} минут.${suffix}`;
  });

  protected readonly targetLabel = computed(() => {
    const target = this.target();
    return target === null ? '' : formatTemperature(target);
  });

  protected readonly tableRows = computed<readonly TableRow[]>(() => {
    const series = this.series();
    const timestamps = [
      ...new Set(series.flatMap((item) => item.points.map((point) => point.timestamp))),
    ].sort((left, right) => left - right);

    if (timestamps.length === 0) {
      return [];
    }

    const step = Math.max(1, Math.ceil(timestamps.length / MAX_TABLE_ROWS));
    const selected = timestamps
      .filter((_, index) => index % step === 0 || index === timestamps.length - 1)
      .slice(-MAX_TABLE_ROWS);
    const newest = timestamps[timestamps.length - 1];

    return selected.map((timestamp) => ({
      time: formatRelativeTime(newest - timestamp),
      values: series.map((item) => {
        const point = item.points.find((candidate) => candidate.timestamp === timestamp);
        return point ? formatTemperature(point.value) : '—';
      }),
    }));
  });

  protected readonly hasData = computed(() => this.series().some((item) => item.points.length > 0));
}
