import { Component, computed, input } from '@angular/core';
import {
  AirflowDirection,
  DamperPosition,
  VentilationState,
} from '../../../../core/models/climate.model';
import { formatClock, formatTemperature } from '../../../../shared/format';

interface DirectionInfo {
  readonly label: string;
  readonly arrow: string;
}

const DIRECTIONS: Record<AirflowDirection, DirectionInfo> = {
  supply: { label: 'Приток', arrow: '↓' },
  exhaust: { label: 'Вытяжка', arrow: '↑' },
  reversible: { label: 'Реверс', arrow: '⇅' },
};

const DAMPERS: Record<DamperPosition, DirectionInfo> = {
  top: { label: 'Верхнее', arrow: '↑' },
  bottom: { label: 'Нижнее', arrow: '↓' },
};

const NO_DATA = '—';

@Component({
  selector: 'app-ventilation-status',
  template: `
    <dl class="vent">
      <div class="vent__item">
        <dt class="vent__label">Направление</dt>
        <dd class="vent__body">
          <span class="vent__value">
            {{ direction()?.label ?? NO_DATA }}
            @if (direction(); as item) {
              <span class="vent__arrow" aria-hidden="true">{{ item.arrow }}</span>
            }
          </span>
          <span class="vent__meta">{{ updatedAt() }}</span>
        </dd>
      </div>

      <div class="vent__item">
        <dt class="vent__label">Скорость</dt>
        <dd class="vent__body">
          <span class="vent__value">{{ speed() }}</span>
          <span class="vent__meta">текущая скорость</span>
        </dd>
      </div>

      <div class="vent__item">
        <dt class="vent__label">Заслонки</dt>
        <dd class="vent__body">
          <span class="vent__value">
            {{ damper()?.label ?? NO_DATA }}
            @if (damper(); as item) {
              <span class="vent__arrow" aria-hidden="true">{{ item.arrow }}</span>
            }
          </span>
          <span class="vent__meta">позиция заслонки</span>
        </dd>
      </div>

      <div class="vent__item">
        <dt class="vent__label">Уставка</dt>
        <dd class="vent__body">
          <span class="vent__value vent__value--accent">{{ target() }}</span>
          <span class="vent__meta">заданная температура</span>
        </dd>
      </div>
    </dl>
  `,
  styles: `
    :host {
      display: block;
    }

    .vent {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1px;
      margin: 0;
      background: var(--line);
      border: 1px solid var(--line);
    }

    .vent__item {
      display: flex;
      flex-direction: column;
      gap: 7px;
      min-width: 0;
      padding: 14px 14px 12px;
      background: var(--bg-deep);
    }

    .vent__body {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 7px;
      min-width: 0;
      margin: 0;
    }

    .vent__label {
      color: var(--muted);
      font-size: 10px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }

    .vent__value {
      display: flex;
      align-items: baseline;
      gap: 6px;
      margin: 0;
      color: var(--text);
      font-size: clamp(20px, 1.9vw, 26px);
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.01em;
      line-height: 1;
    }

    .vent__value--accent {
      color: var(--accent);
    }

    .vent__arrow {
      color: var(--accent);
      font-size: 18px;
    }

    .vent__meta {
      margin-top: auto;
      color: var(--dim);
      font-size: 10px;
      letter-spacing: 0.06em;
    }

    @media (max-width: 900px) {
      .vent {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 900px) and (max-height: 560px) {
      .vent {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }

      .vent__item {
        gap: 2px;
        padding: 4px 6px;
      }

      .vent__label {
        font-size: 8px;
        letter-spacing: 0.04em;
        line-height: 1;
      }

      .vent__value {
        gap: 3px;
        font-size: 15px;
      }

      .vent__arrow {
        font-size: 13px;
      }

      .vent__meta {
        font-size: 8px;
        letter-spacing: 0;
        line-height: 1;
      }
    }
  `,
})
export class VentilationStatus {
  readonly state = input.required<VentilationState>();

  protected readonly NO_DATA = NO_DATA;

  protected readonly direction = computed(() => {
    const direction = this.state().direction;
    return direction === null ? null : DIRECTIONS[direction];
  });
  protected readonly speed = computed(() => {
    const speed = this.state().speed;
    return speed === null ? NO_DATA : String(speed);
  });
  protected readonly damper = computed(() => {
    const damper = this.state().damper;
    return damper === null ? null : DAMPERS[damper];
  });
  protected readonly updatedAt = computed(() => {
    const timestamp = this.state().stateUpdatedAt;
    return timestamp === null
      ? 'нет данных в API'
      : `обновлено ${formatClock(new Date(timestamp))}`;
  });
  protected readonly target = computed(() => {
    const target = this.state().targetTemperature;
    return target === null ? NO_DATA : formatTemperature(target);
  });
}
