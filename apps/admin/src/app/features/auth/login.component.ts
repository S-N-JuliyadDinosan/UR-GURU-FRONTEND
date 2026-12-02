import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { PortalRole } from '@ur/models/session';

@Component({
  selector: 'ur-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslocoPipe],
  template: `
    <main class="login-shell">
      <section class="login-hero">
        <div class="hero-brand">
          <img src="assets/ur-guru-logo-clean.png" alt="UR GURU" width="48" height="48" />
          <div>
            <span class="eyebrow">UR GURU · Administration</span>
            <h1>{{ 'welcome' | transloco }}</h1>
          </div>
        </div>
        <p class="hero-copy">
          Secure staff portal for teacher identity verification, class &amp; demo moderation, manual refund &amp; payout operations, and user oversight.
        </p>
      </section>

      <section class="adm-card login-card">
        <h2>Staff Sign In</h2>
        <form class="auth-form" (ngSubmit)="signIn()">
          <label>
            <span>Email</span>
            <input class="adm-input" type="email" [(ngModel)]="email" name="email" required autocomplete="email" placeholder="admin@urguru.lk" />
          </label>
          <label>
            <span>Password</span>
            <input class="adm-input" type="password" [(ngModel)]="password" name="password" required autocomplete="current-password" />
          </label>

          @if (errorMessage()) {
            <div class="err-box" role="alert">{{ errorMessage() }}</div>
          }

          <button type="submit" class="adm-btn primary" [disabled]="loading()">
            {{ loading() ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>

        <p class="recovery-note">
          <a routerLink="/forgot-password">Forgot password?</a> · Locked or disabled accounts require server-side operator recovery.
        </p>

        @if (settings.previewEnabled && !settings.production) {
          <div class="preview-zone">
            <div class="preview-title">Development preview (no backend token — read-only UI inspection)</div>
            <div class="preview-actions">
              <button type="button" class="adm-btn" (click)="preview('admin')">Admin preview</button>
              <button type="button" class="adm-btn" (click)="preview('operations')">Operations preview</button>
              <button type="button" class="adm-btn" (click)="preview('academic-reviewer')">Academic preview</button>
              <button type="button" class="adm-btn" (click)="preview('finance-reviewer')">Finance preview</button>
            </div>
          </div>
        }
      </section>
    </main>
  `,
  styles: [`
    .login-shell { min-height: 100vh; display: grid; align-content: center; justify-items: center; gap: 20px; padding: 24px 16px; background: linear-gradient(180deg, #0b1a3d 0%, #102a63 38%, #f4f7fb 38%); }
    .login-hero { width: min(520px, 100%); color: #fff; display: grid; gap: 10px; }
    .hero-brand { display: flex; align-items: center; gap: 14px; }
    .hero-brand img { border-radius: 12px; background: #fff; padding: 4px; object-fit: contain; }
    .eyebrow { display: block; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #67e8f9; }
    h1 { margin: 2px 0 0; font-size: clamp(22px, 4vw, 28px); font-weight: 800; color: #fff; }
    .hero-copy { margin: 0; font-size: 14px; color: #cbd5e1; line-height: 1.5; }
    .login-card { width: min(520px, 100%); display: grid; gap: 16px; }
    .login-card h2 { margin: 0; font-size: 18px; color: #0f172a; }
    .auth-form { display: grid; gap: 12px; }
    .auth-form label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; }
    .err-box { padding: 10px 12px; border-radius: 10px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; font-size: 13px; }
    .recovery-note { margin: 0; font-size: 12px; color: #64748b; }
    .preview-zone { border-top: 1px solid #e2e8f0; padding-top: 14px; display: grid; gap: 10px; }
    .preview-title { font-size: 12px; font-weight: 600; color: #64748b; }
    .preview-actions { display: flex; flex-wrap: wrap; gap: 8px; }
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
        const role = this.session.current()?.role;
        this.loading.set(false);
        if (role !== 'admin' && role !== 'operations' && role !== 'academic-reviewer' && role !== 'finance-reviewer') {
          this.session.clear();
          this.errorMessage.set('This account does not have Admin portal permissions.');
          return;
        }
        void this.router.navigate(['/admin/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 401) {
          this.errorMessage.set('Invalid credentials, or account is suspended/unverified.');
        } else if (err?.status === 403) {
          this.errorMessage.set('Access denied for this staff portal.');
        } else {
          this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Unable to sign in right now.');
        }
      },
    });
  }

  preview(role: PortalRole): void {
    if (this.settings.production || !this.settings.previewEnabled) return;
    this.session.enterPreview(role);
    void this.router.navigate(['/admin/dashboard']);
  }
}
