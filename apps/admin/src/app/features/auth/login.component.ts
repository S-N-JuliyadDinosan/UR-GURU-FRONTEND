import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { PortalRole } from '@ur/models/session';

@Component({
  selector: 'ur-login',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslocoPipe],
  template: `
    <main class="login">
      <p class="eyebrow">UR GURU · Administration</p>
      <h1>{{ 'welcome' | transloco }}</h1>
      <p>Sign in with your staff or administrator account to access live backend workflows.</p>

      <section class="panel">
        <h2>Staff Sign In</h2>
        <form class="auth-form" (ngSubmit)="signIn()">
          <label>
            <span>Email</span>
            <input type="email" [(ngModel)]="email" name="email" required autocomplete="email" placeholder="admin@urguru.lk" />
          </label>
          <label>
            <span>Password</span>
            <input type="password" [(ngModel)]="password" name="password" required autocomplete="current-password" />
          </label>
          @if (errorMessage()) {
            <p class="error-msg" role="alert">{{ errorMessage() }}</p>
          }
          <button type="submit" class="btn primary" [disabled]="loading()">
            {{ loading() ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>

        @if (settings.previewEnabled && !settings.production) {
          <div class="divider">Development preview (no backend token)</div>
          <div class="actions">
            <button type="button" class="btn" (click)="preview('admin')">Admin preview</button>
            <button type="button" class="btn" (click)="preview('academic-reviewer')">Academic Reviewer preview</button>
            <button type="button" class="btn" (click)="preview('finance-reviewer')">Finance Reviewer preview</button>
            <button type="button" class="btn" (click)="preview('operations')">Operations preview</button>
          </div>
        }
      </section>
    </main>
  `,
  styles: [`
    .login { max-width: 520px; margin: 48px auto; padding: 24px; display: grid; gap: 12px; }
    .eyebrow { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #0d47ff; margin: 0; }
    h1 { margin: 0; font-size: 26px; color: #0f172a; }
    .panel { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; display: grid; gap: 14px; }
    .panel h2 { margin: 0; font-size: 16px; color: #0f172a; }
    .auth-form { display: grid; gap: 10px; }
    .auth-form label { display: grid; gap: 4px; font-size: 13px; font-weight: 600; color: #334155; }
    .auth-form input { padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; }
    .btn { padding: 9px 14px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-weight: 600; cursor: pointer; }
    .btn.primary { background: #0d47ff; border-color: #0d47ff; color: #fff; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .error-msg { margin: 0; color: #b91c1c; font-size: 13px; }
    .divider { font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  `],
})
export class LoginComponent {
  readonly settings = inject(APP_SETTINGS);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  signIn(): void {
    if (!this.email.trim() || !this.password) return;
    this.loading.set(true);
    this.errorMessage.set('');
    this.auth.login({ email: this.email.trim(), password: this.password }).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/admin']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.message || 'Invalid credentials or unauthorized role.');
      },
    });
  }

  preview(role: PortalRole): void {
    if (this.settings.production || !this.settings.previewEnabled) return;
    this.session.enterPreview(role);
    void this.router.navigate(['/admin']);
  }
}
