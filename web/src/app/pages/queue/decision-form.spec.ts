import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ReportDetail } from '../../core/api.types';
import { AuthService } from '../../core/auth.service';
import { DecisionForm } from './decision-form';

const report: ReportDetail = {
  id: 'r1',
  reason: 'spam',
  status: 'open',
  createdAt: '2026-01-02T10:00:00Z',
  closedAt: null,
  reporter: 'Reporter',
  decision: null,
  post: {
    id: 'p1',
    placeName: 'Café',
    content: 'Buy now',
    status: 'published',
    createdAt: '2026-01-01T10:00:00Z',
    city: 'Sfax',
    zone: 'Médina',
  },
  author: { id: 'u1', displayName: 'Author', status: 'active', warningCount: 0 },
  otherReports: [],
  openReportsOnPost: 3,
};

async function setup(isAdmin: boolean) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: { isAdmin: signal(isAdmin) } },
    ],
  });
  const fixture = TestBed.createComponent(DecisionForm);
  fixture.componentRef.setInput('report', report);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  const button = (text: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent?.includes(text));
  return { fixture, element, button, http: TestBed.inject(HttpTestingController) };
}

describe('DecisionForm', () => {
  it('offers suspension to admins only', async () => {
    expect((await setup(true)).button('Suspend author')).toBeDefined();
    TestBed.resetTestingModule();
    expect((await setup(false)).button('Suspend author')).toBeUndefined();
  });

  it('asks for a decision first', async () => {
    const { fixture, element, button, http } = await setup(false);
    button('Confirm')!.click();
    await fixture.whenStable();

    expect(element.textContent).toContain('Choose a decision first');
    http.expectNone('/api/reports/r1/decision');
  });

  it('asks for a reason before sending anything', async () => {
    const { fixture, element, button, http } = await setup(false);
    button('Remove post')!.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(element.querySelector('textarea'));

    button('Remove post and close 3 reports')!.click();
    await fixture.whenStable();

    expect(element.textContent).toContain('Write the reason');
    http.expectNone('/api/reports/r1/decision');
  });

  it('sends the decision in two clicks once the report is open', async () => {
    const { fixture, element, button, http } = await setup(false);
    button('Remove post')!.click();
    const field = element.querySelector('textarea')!;
    field.value = '  Spam  ';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    button('and close 3 reports')!.click();

    const { request } = http.expectOne('/api/reports/r1/decision');
    expect(request.body).toEqual({ action: 'remove_post', reason: 'Spam' });
  });
});
