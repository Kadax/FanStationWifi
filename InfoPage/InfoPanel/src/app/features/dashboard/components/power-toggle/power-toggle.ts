import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-power-toggle',
  template: `
    <form class="power" aria-label="Управление автоматическим режимом" (submit)="onSubmit($event)">
      <div class="power__row">
        <div class="power__copy">
          <span class="power__title" id="power-title">Автоматический режим</span>
          <span class="power__state" [class.power__state--on]="autoMode()">
            {{ autoMode() ? 'ВКЛ' : 'ВЫКЛ' }}
          </span>
        </div>

        <label class="switch">
          <input
            class="switch__input"
            type="checkbox"
            role="switch"
            [checked]="autoMode()"
            [disabled]="pending()"
            [attr.aria-checked]="autoMode()"
            aria-labelledby="power-title"
            (click)="onToggle($event)"
          />
          <span class="switch__track" aria-hidden="true">
            <span class="switch__thumb"></span>
          </span>
        </label>
      </div>

      <p class="power__hint">{{ hint() }}</p>

      @if (error()) {
        <p class="power__error" role="alert">{{ error() }}</p>
      }
    </form>
  `,
  styles: `
    :host {
      display: block;
    }

    .power {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin: 0;
    }

    .power__row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .power__copy {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .power__title {
      color: var(--text);
      font-size: 13px;
      letter-spacing: 0.04em;
    }

    .power__state {
      align-self: flex-start;
      padding: 2px 6px;
      border: 1px solid var(--line-strong);
      color: var(--dim);
      font-size: 10px;
      letter-spacing: 0.16em;
    }

    .power__state--on {
      border-color: color-mix(in srgb, var(--accent) 45%, transparent);
      background: color-mix(in srgb, var(--accent) 10%, transparent);
      color: var(--accent);
    }

    .power__hint {
      margin: 0;
      color: var(--dim);
      font-size: 11px;
      letter-spacing: 0.04em;
      line-height: 1.5;
    }

    .power__error {
      margin: 0;
      padding: 7px 9px;
      border-left: 2px solid var(--danger);
      background: color-mix(in srgb, var(--danger) 10%, transparent);
      color: var(--text);
      font-size: 11px;
      line-height: 1.45;
    }

    .switch {
      position: relative;
      display: inline-flex;
      flex: none;
      cursor: pointer;
    }

    .switch__input {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .switch__track {
      display: flex;
      align-items: center;
      width: 54px;
      height: 28px;
      padding: 3px;
      border: 1px solid var(--line-strong);
      background: var(--bg-deep);
      transition:
        border-color 0.18s ease,
        background 0.18s ease;
    }

    .switch__thumb {
      width: 20px;
      height: 20px;
      background: var(--dim);
      transition:
        transform 0.18s ease,
        background 0.18s ease,
        box-shadow 0.18s ease;
    }

    .switch__input:checked + .switch__track {
      border-color: color-mix(in srgb, var(--accent) 60%, transparent);
      background: color-mix(in srgb, var(--accent) 12%, transparent);
    }

    .switch__input:checked + .switch__track .switch__thumb {
      background: var(--accent);
      box-shadow: 0 0 12px color-mix(in srgb, var(--accent) 55%, transparent);
      transform: translateX(26px);
    }

    .switch__input:focus-visible + .switch__track {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .switch__input:disabled + .switch__track {
      cursor: progress;
      opacity: 0.55;
    }

    @media (max-width: 900px) and (max-height: 560px) {
      .power {
        gap: 4px;
      }

      .power__title {
        font-size: 11px;
      }

      .power__state {
        padding: 1px 4px;
        font-size: 9px;
      }

      .power__hint {
        font-size: 9px;
        line-height: 1.2;
      }

      .power__error {
        padding: 4px 6px;
        font-size: 9px;
      }

      .switch__track {
        width: 44px;
        height: 22px;
        padding: 2px;
      }

      .switch__thumb {
        width: 16px;
        height: 16px;
      }

      .switch__input:checked + .switch__track .switch__thumb {
        transform: translateX(22px);
      }
    }
  `,
})
export class PowerToggle {
  readonly autoMode = input.required<boolean>();
  readonly pending = input(false);
  readonly error = input<string | null>(null);

  readonly autoModeChange = output<boolean>();

  protected readonly hint = computed(() => {
    if (this.pending()) {
      return 'Отправка команды контроллеру…';
    }
    return this.autoMode()
      ? 'Система работает по настройкам профиля.'
      : 'Автоматика отключена, управление ручное.';
  });

  protected onToggle(event: MouseEvent): void {
    event.preventDefault();
    if (this.pending()) {
      return;
    }
    this.autoModeChange.emit(!this.autoMode());
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
  }
}
