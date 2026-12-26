import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import type { CampaignDetail, CampaignSummary, City } from '../../core/api.types';
import { errorMessage, keepPrevious } from '../../core/http';
import { PLAN_LABELS, plural } from '../../core/labels';
import { LoadError } from '../../shared/load-error';

@Component({
  selector: 'app-campaigns',
  imports: [DatePipe, FormsModule, LoadError],
  templateUrl: './campaigns.html',
})
export class Campaigns {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  /** Campaign shown on the right, from the URL. */
  readonly campaign = input<string>();

  protected readonly cities = httpResource<{ items: City[] }>(() => '/api/cities');
  protected readonly campaigns = httpResource<{ items: CampaignSummary[] }>(() => '/api/campaigns');
  protected readonly detailResource = httpResource<CampaignDetail>(() =>
    this.campaign() ? `/api/campaigns/${this.campaign()}` : undefined,
  );
  protected readonly detail = keepPrevious(this.detailResource);

  protected readonly title = signal('');
  protected readonly message = signal('');
  /** "city:<id>" or "zone:<id>". */
  protected readonly target = signal('');
  protected readonly scheduledAt = signal('');
  protected readonly error = signal('');
  protected readonly pending = signal(false);

  protected readonly planLabels = PLAN_LABELS;
  protected readonly plural = plural;

  protected open(id: string) {
    void this.router.navigate([], { queryParams: { campaign: id } });
  }

  protected submit() {
    const [type, id] = this.target().split(':');
    if (!this.title().trim() || !this.message().trim() || !id || !this.scheduledAt()) {
      this.error.set('Fill in every field.');
      return;
    }
    this.pending.set(true);
    this.error.set('');
    this.http
      .post<CampaignDetail>('/api/campaigns', {
        title: this.title(),
        message: this.message(),
        target: { type, id },
        // The field has no time zone: what is typed is Tunis time.
        scheduledAt: `${this.scheduledAt()}:00+01:00`,
      })
      .subscribe({
        next: (campaign) => {
          this.pending.set(false);
          this.title.set('');
          this.message.set('');
          this.campaigns.reload();
          this.open(campaign.id);
        },
        error: (error: unknown) => {
          this.pending.set(false);
          this.error.set(errorMessage(error));
        },
      });
  }
}
