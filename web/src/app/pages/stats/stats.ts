import { httpResource } from '@angular/common/http';
import { Component, computed, signal } from '@angular/core';
import type { City, StatsData } from '../../core/api.types';
import { keepPrevious } from '../../core/http';
import { LoadError } from '../../shared/load-error';
import { DailyChart } from './daily-chart';
import { formatDuration, tunisDayAgo } from './format';

@Component({
  selector: 'app-stats',
  imports: [DailyChart, LoadError],
  templateUrl: './stats.html',
})
export class Stats {
  protected readonly periods = [7, 30, 90];
  protected readonly days = signal(30);
  protected readonly cityId = signal('');

  protected readonly cities = httpResource<{ items: City[] }>(() => '/api/cities');
  protected readonly resource = httpResource<StatsData>(() => ({
    url: '/api/stats',
    params: {
      from: tunisDayAgo(this.days() - 1),
      to: tunisDayAgo(0),
      ...(this.cityId() && { cityId: this.cityId() }),
    },
  }));
  protected readonly stats = keepPrevious(this.resource);
  protected readonly averageTime = computed(() => formatDuration(this.stats()?.averageHandlingMs));
  protected readonly cityMax = computed(() =>
    Math.max(1, ...(this.stats()?.cities ?? []).flatMap((c) => [c.received, c.handled])),
  );

  protected setDays(event: Event) {
    this.days.set(Number((event.target as HTMLSelectElement).value));
  }

  protected setCity(event: Event) {
    this.cityId.set((event.target as HTMLSelectElement).value);
  }
}
