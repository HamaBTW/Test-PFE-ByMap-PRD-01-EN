import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  type ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { DecisionAction, DecisionResult, ReportDetail } from '../../core/api.types';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http';
import { plural } from '../../core/labels';

interface Option {
  action: DecisionAction;
  label: string;
  /** Why the action is not available, if it is not. */
  unavailable: string | null;
}

@Component({
  selector: 'app-decision-form',
  imports: [FormsModule],
  templateUrl: './decision-form.html',
})
export class DecisionForm {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly reasonField = viewChild.required<ElementRef<HTMLTextAreaElement>>('reasonField');

  readonly report = input.required<ReportDetail>();
  readonly decided = output<DecisionResult>();
  /** The decision was refused because something changed; carries the explanation. */
  readonly outdated = output<string>();

  protected readonly action = signal<DecisionAction | null>(null);
  protected readonly reason = signal('');
  protected readonly error = signal('');
  protected readonly pending = signal(false);

  protected readonly options = computed<Option[]>(() => {
    const { post, author } = this.report();
    const options: Option[] = [
      { action: 'dismiss', label: 'Dismiss', unavailable: null },
      {
        action: 'remove_post',
        label: 'Remove post',
        unavailable: post.status === 'removed' ? 'Already removed' : null,
      },
      { action: 'warn_author', label: 'Warn author', unavailable: null },
    ];
    if (this.auth.isAdmin()) {
      options.push({
        action: 'suspend_author',
        label: 'Suspend author',
        unavailable: author?.status === 'suspended' ? 'Already suspended' : null,
      });
    }
    return options;
  });

  protected readonly confirmLabel = computed(() => {
    const option = this.options().find((o) => o.action === this.action());
    const reports = plural(this.report().openReportsOnPost, 'report');
    return option ? `${option.label} and close ${reports}` : 'Confirm';
  });

  protected choose(action: DecisionAction) {
    this.action.set(action);
    this.error.set('');
    // The next thing to do is always to write the reason.
    this.reasonField().nativeElement.focus();
  }

  protected submit() {
    const action = this.action();
    const reason = this.reason().trim();
    if (this.pending()) return;
    if (!action) {
      this.error.set('Choose a decision first.');
      return;
    }
    if (!reason) {
      this.error.set('Write the reason for your decision.');
      this.reasonField().nativeElement.focus();
      return;
    }

    this.pending.set(true);
    this.error.set('');
    this.http
      .post<DecisionResult>(`/api/reports/${this.report().id}/decision`, { action, reason })
      .subscribe({
        next: (result) => this.decided.emit(result),
        error: (error: unknown) => {
          this.pending.set(false);
          this.error.set(errorMessage(error));
          // Someone else changed this report, its post or its author in the meantime.
          if (error instanceof HttpErrorResponse && error.status === 409) {
            this.outdated.emit(errorMessage(error));
          }
        },
      });
  }
}
