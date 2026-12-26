import { Component, computed, input, output } from '@angular/core';
import { errorMessage } from '../core/http';

@Component({
  selector: 'app-load-error',
  template: `
    <div class="notice error" role="alert">
      <span>{{ message() }}</span>
      <button type="button" class="button small" (click)="retry.emit()">Try again</button>
    </div>
  `,
})
export class LoadError {
  readonly error = input.required<unknown>();
  readonly retry = output<void>();
  protected readonly message = computed(() => errorMessage(this.error()));
}
