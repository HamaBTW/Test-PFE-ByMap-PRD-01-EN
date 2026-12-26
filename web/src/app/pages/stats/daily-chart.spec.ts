import { DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { DailyChart } from './daily-chart';

describe('DailyChart', () => {
  it('draws one bar per non-zero figure and lists the same days in the table', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: '+0100' } }],
    });
    const fixture = TestBed.createComponent(DailyChart);
    fixture.componentRef.setInput('days', [
      { date: '2026-03-09', received: 3, handled: 0 },
      { date: '2026-03-10', received: 0, handled: 2 },
    ]);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('path:not([d=""])')).toHaveLength(2);
    const rows = [...element.querySelectorAll('tbody tr')].map((row) =>
      [...row.children].map((cell) => cell.textContent.trim()),
    );
    expect(rows).toEqual([
      ['9 Mar 2026', '3', '0'],
      ['10 Mar 2026', '0', '2'],
    ]);
  });
});
