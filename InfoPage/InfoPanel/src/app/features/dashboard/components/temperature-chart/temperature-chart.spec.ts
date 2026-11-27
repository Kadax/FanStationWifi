import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SensorSeries } from '../../../../core/models/climate.model';
import { SERIES_COLORS } from '../../../../shared/palette';
import { TemperatureChart } from './temperature-chart';

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

function renderChart(
  series: readonly SensorSeries[],
  target: number | null = null,
  options: { title?: string; colorStart?: number } = {},
): ComponentFixture<TemperatureChart> {
  const fixture = TestBed.createComponent(TemperatureChart);
  fixture.componentRef.setInput('series', series);
  fixture.componentRef.setInput('target', target);

  if (options.title !== undefined) {
    fixture.componentRef.setInput('title', options.title);
  }
  if (options.colorStart !== undefined) {
    fixture.componentRef.setInput('colorStart', options.colorStart);
  }

  fixture.detectChanges();
  return fixture;
}

describe('TemperatureChart', () => {
  beforeAll(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it('draws one line per series with several points', () => {
    const fixture = renderChart(
      [
        {
          id: 1,
          label: 'Улица',
          kind: 'external',
          points: [
            { timestamp: 1_000, value: -10 },
            { timestamp: 2_000, value: -11 },
            { timestamp: 3_000, value: -12 },
          ],
        },
        {
          id: 2,
          label: 'Комната 1',
          kind: 'internal',
          points: [
            { timestamp: 1_000, value: 22 },
            { timestamp: 2_000, value: 23 },
            { timestamp: 3_000, value: 24 },
          ],
        },
      ],
      25.5,
    );
    const compiled = fixture.nativeElement as HTMLElement;
    const paths = compiled.querySelectorAll('.chart__line');

    expect(paths).toHaveLength(2);
    expect(compiled.querySelectorAll('.chart__point')).toHaveLength(2);
    expect(compiled.querySelectorAll('.legend')).toHaveLength(3);
    expect(compiled.querySelector('svg')?.getAttribute('aria-label')).toContain(
      'График температуры за последние',
    );
    expect(paths[0].getAttribute('d')?.split('L')).toHaveLength(3);
  });

  it('renders a single point without a line', () => {
    const fixture = renderChart([
      {
        id: 1,
        label: 'Улица',
        kind: 'external',
        points: [{ timestamp: 1_000, value: -11.2 }],
      },
    ]);
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelectorAll('.chart__line')).toHaveLength(0);
    expect(compiled.querySelectorAll('.chart__point')).toHaveLength(1);
    expect(compiled.querySelector('svg')?.getAttribute('aria-label')).toContain(
      'последние показания',
    );
  });

  it('uses a custom title and palette offset for a grouped chart', () => {
    const fixture = renderChart(
      [
        {
          id: 2,
          label: 'Комната 1',
          kind: 'internal',
          points: [
            { timestamp: 1_000, value: 22 },
            { timestamp: 2_000, value: 23 },
          ],
        },
      ],
      null,
      { title: 'График температуры в помещениях', colorStart: 1 },
    );
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('svg')?.getAttribute('aria-label')).toContain(
      'График температуры в помещениях',
    );
    expect(compiled.querySelector('.chart__line')?.getAttribute('stroke')).toBe(SERIES_COLORS[1]);
  });

  it('shows an empty state when there is no history', () => {
    const fixture = renderChart([{ id: 1, label: 'Улица', kind: 'external', points: [] }]);
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.chart__empty')?.textContent).toContain(
      'Нет данных для отображения',
    );
    expect(compiled.querySelector('svg')).toBeNull();
    expect(compiled.querySelector('.legend')).toBeNull();
  });
});
