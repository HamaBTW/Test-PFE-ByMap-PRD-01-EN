import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import {
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import type { City, DecisionResult, Page, ReportSummary } from '../../core/api.types';
import { keepPrevious } from '../../core/http';
import { ACTION_LABELS, REASON_LABELS, STATUS_LABELS, plural } from '../../core/labels';
import { LoadError } from '../../shared/load-error';
import { Pager } from '../../shared/pager';
import { ReportPanel } from './report-panel';

const PAGE_SIZE = 15;

/** Moderation queue. The filters, page and open report live in the URL. */
@Component({
  selector: 'app-queue',
  imports: [DatePipe, LoadError, Pager, ReportPanel],
  templateUrl: './queue.html',
})
export class Queue {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly confirmationBox = viewChild.required<ElementRef<HTMLElement>>('confirmationBox');

  // Filled from the query parameters by the router.
  readonly status = input<string>();
  readonly reason = input<string>();
  readonly cityId = input<string>();
  readonly page = input<string>();
  readonly report = input<string>();

  /** The queue shows open reports unless another status, or "all", is chosen. */
  protected readonly currentStatus = computed(() => this.status() ?? 'open');
  protected readonly currentPage = computed(() => Number(this.page() ?? 1));

  protected readonly cities = httpResource<{ items: City[] }>(() => '/api/cities');
  protected readonly reports = httpResource<Page<ReportSummary>>(() => {
    const status = this.currentStatus();
    return {
      url: '/api/reports',
      params: {
        ...(status !== 'all' && { status }),
        ...(this.reason() && { reason: this.reason()! }),
        ...(this.cityId() && { cityId: this.cityId()! }),
        page: this.currentPage(),
        limit: PAGE_SIZE,
      },
    };
  });
  protected readonly list = keepPrevious(this.reports);
  protected readonly confirmation = signal('');

  protected readonly statuses = Object.entries(STATUS_LABELS);
  protected readonly reasons = Object.entries(REASON_LABELS);
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly reasonLabels = REASON_LABELS;
  protected readonly plural = plural;

  constructor() {
    // After the last report of the last page is handled, that page no longer exists.
    effect(() => {
      if (!this.reports.hasValue()) return;
      const { items, total, limit, page } = this.reports.value();
      if (!items.length && page > 1) this.goToPage(Math.max(1, Math.ceil(total / limit)));
    });
  }

  protected setFilter(name: 'status' | 'reason' | 'cityId', event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.confirmation.set('');
    this.updateUrl({ [name]: value || null, page: null, report: null });
  }

  protected goToPage(page: number) {
    this.updateUrl({ page: page > 1 ? page : null, report: null });
  }

  protected openReport(id: string | null) {
    this.confirmation.set('');
    this.updateUrl({ report: id });
  }

  protected onDecided({ action, closedReports }: DecisionResult) {
    this.updateUrl({ report: null });
    this.confirmation.set(`${ACTION_LABELS[action]}. ${plural(closedReports, 'report')} closed.`);
    this.reports.reload();
    // The form that had the focus is gone.
    afterNextRender(() => this.confirmationBox().nativeElement.focus(), {
      injector: this.injector,
    });
  }

  private updateUrl(queryParams: Record<string, string | number | null>) {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }
}
