import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { ReportDetail } from '../../core/api.types';
import { ReportPanel } from './report-panel';

const report = (id: string, placeName: string): ReportDetail => ({
  id,
  reason: 'spam',
  status: 'dismissed',
  createdAt: '2026-01-02T10:00:00Z',
  closedAt: '2026-01-03T10:00:00Z',
  reporter: 'Reporter',
  decision: { action: 'dismiss', reason: 'Checked', by: 'admin@bymap.example' },
  post: {
    id: 'p1',
    placeName,
    content: 'Buy now',
    status: 'published',
    createdAt: '2026-01-01T10:00:00Z',
    city: 'Sfax',
    zone: 'Médina',
  },
  author: null,
  otherReports: [],
  openReportsOnPost: 0,
});

describe('ReportPanel', () => {
  it('moves the focus to each report that is opened', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ReportPanel);
    document.body.append(fixture.nativeElement);

    for (const [id, place] of [
      ['r1', 'Café'],
      ['r2', 'Bakery'],
    ]) {
      fixture.componentRef.setInput('reportId', id);
      fixture.detectChanges();
      http.expectOne(`/api/reports/${id}`).flush(report(id, place));
      await fixture.whenStable();
      expect(document.activeElement?.textContent).toBe(place);
    }
  });
});
