import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <form class="card login" (ngSubmit)="submit()">
      <h1>ByMap moderation</h1>
      <p class="muted">Sign in with your staff account.</p>
      <label for="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autocomplete="username"
        required
        [(ngModel)]="email"
      />
      <label for="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autocomplete="current-password"
        required
        [(ngModel)]="password"
      />
      @if (error()) {
        <p class="notice error" role="alert">{{ error() }}</p>
      }
      <button class="button primary" [disabled]="pending()">
        {{ pending() ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Page to open after signing in, from the URL. */
  readonly returnUrl = input<string>();

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly pending = signal(false);
  protected readonly error = signal('');

  protected submit() {
    if (!this.email().trim() || !this.password()) {
      this.error.set('Enter your email and password.');
      return;
    }
    this.pending.set(true);
    this.error.set('');
    this.auth.signIn(this.email().trim(), this.password()).subscribe({
      next: () => void this.router.navigateByUrl(this.returnUrl() ?? '/queue'),
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.pending.set(false);
      },
    });
  }
}
