import { Component, computed, input } from '@angular/core';
import { SensorReading } from '../../../../core/models/climate.model';
import { formatDelta } from '../../../../shared/format';
import { seriesColor } from '../../../../shared/palette';

@Component({
  selector: 'app-sensor-card',
  template: `
    <article class="sensor" [style.--sensor-accent]="accent()">
      <header class="sensor__head">
        <span class="sensor__index">T{{ index() + 1 }}</span>
        <span class="sensor__label">{{ sensor().label }}</span>
        <span
          class="sensor__trend"
          [class.sensor__trend--up]="trendDirection() === 'up'"
          [class.sensor__trend--down]="trendDirection() === 'down'"
        >
          @if (sensor().trend !== null) {
            <span aria-hidden="true">{{ trendIcon() }}</span>
          }
          {{ delta() }}
          <span class="sr-only">, {{ trendLabel() }}</span>
        </span>
      </header>

      <p class="sensor__value">
        <span class="sensor__number">{{ value() }}</span>
        @if (sensor().value !== null) {
          <span class="sensor__unit">°C</span>
        }
      </p>

      <div class="sensor__scale" aria-hidden="true">
        <span class="sensor__scale-fill" [style.width.%]="position()"></span>
        <span class="sensor__scale-mark" [style.left.%]="position()"></span>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }

    .sensor {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 10px;
      height: 100%;
      padding: 14px 16px;
      border: 1px solid var(--line);
      border-left: 2px solid var(--sensor-accent);
      background: var(--panel);
      overflow: hidden;
    }

    .sensor__head {
      display: flex;
      align-items: baseline;
      gap: 9px;
      font-size: 11px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .sensor__index {
      color: var(--sensor-accent);
      font-weight: 600;
    }

    .sensor__label {
      color: var(--muted);
    }

    .sensor__trend {
      margin-left: auto;
      color: var(--dim);
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.04em;
    }

    .sensor__trend--up {
      color: var(--amber);
    }

    .sensor__trend--down {
      color: var(--blue);
    }

    .sensor__value {
      display: flex;
      align-items: baseline;
      gap: 5px;
      margin: 0;
      line-height: 1;
    }

    .sensor__number {
      color: var(--text);
      font-size: clamp(26px, 2.4vw, 34px);
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
    }

    .sensor__unit {
      color: var(--dim);
      font-size: 12px;
    }

    .sensor__scale {
      position: relative;
      margin-top: auto;
      height: 2px;
      background: var(--line);
    }

    .sensor__scale-fill {
      position: absolute;
      inset-block: 0;
      left: 0;
      background: var(--sensor-accent);
      opacity: 0.55;
    }

    .sensor__scale-mark {
      position: absolute;
      top: -2px;
      width: 2px;
      height: 6px;
      background: var(--sensor-accent);
      transform: translateX(-1px);
    }

    @media (max-width: 900px) and (max-height: 560px) {
      .sensor {
        gap: 4px;
        padding: 6px 8px;
      }

      .sensor__head {
        gap: 5px;
        font-size: 9px;
        letter-spacing: 0.06em;
      }

      .sensor__trend {
        font-size: 9px;
      }

      .sensor__value {
        gap: 3px;
      }

      .sensor__number {
        font-size: 20px;
      }

      .sensor__unit {
        font-size: 9px;
      }

      .sensor__scale {
        height: 1px;
      }

      .sensor__scale-mark {
        top: -2px;
        height: 5px;
      }
    }
  `,
})
export class SensorCard {
  readonly sensor = input.required<SensorReading>();
  /** Порядковый номер датчика с нуля; задаёт цвет ряда. */
  readonly index = input.required<number>();

  protected readonly accent = computed(() => seriesColor(this.index()));
  protected readonly value = computed(() => {
    const value = this.sensor().value;
    return value === null ? '—' : value.toFixed(1).replace('.', ',');
  });
  protected readonly delta = computed(() => {
    const trend = this.sensor().trend;
    return trend === null ? '—' : formatDelta(trend);
  });
  protected readonly trendDirection = computed(() => {
    const trend = this.sensor().trend;
    if (trend === null) {
      return 'none';
    }
    if (trend > 0.05) {
      return 'up';
    }
    if (trend < -0.05) {
      return 'down';
    }
    return 'flat';
  });
  protected readonly trendIcon = computed(() => {
    switch (this.trendDirection()) {
      case 'up':
        return '▲';
      case 'down':
        return '▼';
      case 'flat':
        return '·';
      default:
        return '—';
    }
  });
  protected readonly trendLabel = computed(() => {
    switch (this.trendDirection()) {
      case 'up':
        return 'Температура растёт';
      case 'down':
        return 'Температура снижается';
      case 'flat':
        return 'Температура стабильна';
      default:
        return 'Нет данных о динамике';
    }
  });
  protected readonly position = computed(() => {
    const value = this.sensor().value;
    if (value === null) {
      return 0;
    }
    const clamped = Math.min(40, Math.max(0, value));
    return (clamped / 40) * 100;
  });
}
