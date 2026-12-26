import { DatePipe, JsonPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import type { AuditEntry, Page } from '../../core/api.types';
import { keepPrevious } from '../../core/http';
import { ACTION_LABELS, ROLE_LABELS } from '../../core/labels';
import { LoadError } from '../../shared/load-error';
import { Pager } from '../../shared/pager';
import { describeChanges } from './describe-changes';

@Component({
  selector: 'app-audit-log',
  imports: [DatePipe, JsonPipe, LoadError, Pager],
  templateUrl: './audit-log.html',
})
export class AuditLog {
  private readonly router = inject(Router);

  readonly page = input<string>();

  protected readonly resource = httpResource<Page<AuditEntry>>(() => ({
    url: '/api/audit-logs',
    params: { page: Number(this.page() ?? 1), limit: 20 },
  }));
  protected readonly data = keepPrevious(this.resource);
  protected readonly rows = computed(() =>
    this.data()?.items.map((entry) => ({ entry, changes: describeChanges(entry) })),
  );

  protected readonly actionLabels = ACTION_LABELS;
  protected readonly roleLabels = ROLE_LABELS;

  protected goToPage(page: number) {
    void this.router.navigate([], { queryParams: { page: page > 1 ? page : null } });
  }
}
