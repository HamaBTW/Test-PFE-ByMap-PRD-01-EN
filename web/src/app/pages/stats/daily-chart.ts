import { DatePipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import type { DayCount } from '../../core/api.types';

const WIDTH = 960;
const HEIGHT = 240;
const LEFT = 32;
const BOTTOM = 24;
const TOP = 8;
const PLOT_HEIGHT = HEIGHT - BOTTOM - TOP;

/** Two bars per day, drawn in SVG: a chart library would be large for one simple chart. */
@Component({
  selector: 'app-daily-chart',
  imports: [DatePipe],
  templateUrl: './daily-chart.html',
})
export class DailyChart {
  readonly days = input.required<DayCount[]>();

  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly size = {
    width: WIDTH,
    left: LEFT,
    top: TOP,
    plotHeight: PLOT_HEIGHT,
    height: HEIGHT,
  };
  protected readonly hovered = signal<number | null>(null);

  /** Top of the axis: a multiple of 4, so that the four grid lines are whole numbers. */
  private readonly max = computed(
    () => Math.ceil(Math.max(4, ...this.days().flatMap((d) => [d.received, d.handled])) / 4) * 4,
  );

  protected readonly grid = computed(() =>
    [0, 1, 2, 3, 4].map((step) => ({
      value: (this.max() * step) / 4,
      y: TOP + PLOT_HEIGHT * (1 - step / 4),
    })),
  );

  protected readonly slots = computed(() => {
    const days = this.days();
    const width = (WIDTH - LEFT) / days.length;
    const bar = Math.min(18, (width - 4) / 2);
    const labelEvery = Math.ceil(days.length / 10);
    const height = (count: number) => (count / this.max()) * PLOT_HEIGHT;
    return days.map((day, i) => {
      const x = LEFT + i * width;
      const middle = x + width / 2;
      return {
        date: noonInTunis(day.date),
        x,
        width,
        middle,
        label: i % labelEvery === 0,
        received: {
          count: day.received,
          path: barPath(middle - bar - 1, bar, height(day.received)),
        },
        handled: { count: day.handled, path: barPath(middle + 1, bar, height(day.handled)) },
      };
    });
  });

  protected readonly rows = computed(() =>
    this.days().map((day) => ({ ...day, date: noonInTunis(day.date) })),
  );

  protected readonly tooltip = computed(() => {
    const index = this.hovered();
    const slot = index === null ? undefined : this.slots()[index];
    return slot && { ...slot, left: Math.min(88, Math.max(8, (slot.middle / WIDTH) * 100)) };
  });
}

/** Noon in Tunis: the day then reads the same whatever the time zone of the browser. */
const noonInTunis = (day: string) => `${day}T12:00:00+01:00`;

/** A bar standing on the baseline, with a rounded top. */
function barPath(x: number, width: number, height: number): string {
  if (height <= 0) return '';
  const base = TOP + PLOT_HEIGHT;
  const radius = Math.min(3, width / 2, height);
  return (
    `M${x},${base}v${-(height - radius)}q0,${-radius} ${radius},${-radius}` +
    `h${width - 2 * radius}q${radius},0 ${radius},${radius}v${height - radius}z`
  );
}
