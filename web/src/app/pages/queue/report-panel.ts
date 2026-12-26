import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, input, linkedSignal, output } from '@angular/core';
import type { DecisionResult, ReportDetail } from '../../core/api.types';
import { keepPrevious } from '../../core/http';
import { ACTION_LABELS, REASON_LABELS, STATUS_LABELS, plural } from '../../core/labels';
import { LoadError } from '../../shared/load-error';
import { DecisionForm } from './decision-form';

/** One report with its post and author, and the decision form while it is open. */
@Component({
  selector: 'app-report-panel',
  imports: [DatePipe, DecisionForm, LoadError],
  templateUrl: './report-panel.html',
})
export class ReportPanel {
  readonly reportId = input.required<string>();
  readonly decided = output<DecisionResult>();
  /** The report changed since the list was loaded. */
  readonly outdated = output<void>();

  protected readonly resource = httpResource<ReportDetail>(() => `/api/reports/${this.reportId()}`);
  protected readonly detail = keepPrevious(this.resource);

  /** Shown after a refused decision, until another report is opened. */
  protected readonly warning = linkedSignal({ source: this.reportId, computation: () => '' });

  protected readonly actionLabels = ACTION_LABELS;
  protected readonly reasonLabels = REASON_LABELS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly plural = plural;

  protected refresh(message: string) {
    this.warning.set(`${message} Your decision was not saved.`);
    this.resource.reload();
    this.outdated.emit();
  }
}
