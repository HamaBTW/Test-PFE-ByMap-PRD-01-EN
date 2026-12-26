import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pager',
  template: `
    <nav class="pager" aria-label="Pages">
      <button
        type="button"
        class="button small"
        [disabled]="page() <= 1"
        (click)="pageChange.emit(page() - 1)"
      >
        Previous
      </button>
      <span>Page {{ page() }} of {{ pageCount() }}</span>
      <button
        type="button"
        class="button small"
        [disabled]="page() >= pageCount()"
        (click)="pageChange.emit(page() + 1)"
      >
        Next
      </button>
    </nav>
  `,
})
export class Pager {
  readonly page = input.required<number>();
  readonly limit = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.limit())),
  );
}
