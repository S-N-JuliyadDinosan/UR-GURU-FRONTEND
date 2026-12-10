import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '@ur/core/auth/auth.service';

@Component({
  selector: 'ur-admin-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="login-shell">
      <section class="login-hero">
        <div class="hero-brand">
          <img src="assets/ur-guru-logo-clean.png" alt="UR GURU" width="48" height="48" />
          <div>
            <span class="eyebrow">UR GURU · Administration</span>
            <h1>Account Recovery</h1>
          </div>
        </div>
        <p class="hero-copy">
          Reset your staff password using a verified email reset token, or follow operator recovery guidance if email delivery is disabled.
        </p>
      </section>

      <section class="adm-card login-card">
        @if (step() === 'request') {
          <h2>Request Password Reset</h2>
          <form class="auth-form" (ngSubmit)="requestReset()">
            <label>
              <span>Staff Email</span>
              <input class="adm-input" type="email" [(ngModel)]="email" name="email" required autocomplete="email" placeholder="staff@urguru.lk" />
            </label>
            <p class="hint">
              Requires email delivery (SMTP or development mailbox) to be enabled on the backend. For security, we do not disclose whether an email belongs to an Admin account.
            </p>
            @if (errorMessage()) {
              <div class="err-box" role="alert">{{ errorMessage() }}</div>
            }
            <button type="submit" class="adm-btn primary" [disabled]="busy()">
              {{ busy() ? 'Sending...' : 'Send reset instructions' }}
            </button>
          </form>
        } @else if (step() === 'reset') {
          <h2>Enter Reset Token</h2>
          <div class="info-box" role="status">
            If an active, email-confirmed account exists for <strong>{{ email.trim() }}</strong>, reset instructions have been sent.
          </div>
          <form class="auth-form" (ngSubmit)="submitReset()">
            <label>
              <span>Reset Token</span>
              <input class="adm-input" type="text" [(ngModel)]="token" name="token" required placeholder="Paste reset token from email" />
            </label>
            <label>
              <span>New Password</span>
              <input class="adm-input" type="password" [(ngModel)]="newPassword" name="newPassword" required minlength="8" autocomplete="new-password" />
            </label>
            @if (errorMessage()) {
              <div class="err-box" role="alert">{{ errorMessage() }}</div>
            }
            <button type="submit" class="adm-btn primary" [disabled]="busy()">
              {{ busy() ? 'Updating...' : 'Reset password' }}
            </button>
          </form>
        } @else {
          <h2>Password Updated</h2>
          <div class="ok-box" role="status">
            Your password has been updated and prior active sessions have been revoked. Sign in with your new password.
          </div>
          <a class="adm-btn primary" routerLink="/login">Back to Staff Sign In</a>
        }

        <div class="back-row">
          <a routerLink="/login">← Return to Staff Sign In</a>
        </div>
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
    .hint { margin: 0; font-size: 12px; color: #64748b; line-height: 1.45; }
    .err-box { padding: 10px 12px; border-radius: 10px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; font-size: 13px; }
    .info-box { padding: 10px 12px; border-radius: 10px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; font-size: 13px; }
    .ok-box { padding: 10px 12px; border-radius: 10px; background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-size: 13px; }
    .back-row { border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 13px; }
    .back-row a { color: #1d4ed8; font-weight: 600; text-decoration: none; }
  `],
})
export class ForgotPasswordComponent {
  private readonly auth = inject(AuthService);

  email = '';
  token = '';
  newPassword = '';
  readonly step = signal<'request' | 'reset' | 'done'>('request');
  readonly busy = signal(false);
  readonly errorMessage = signal('');

  requestReset(): void {
    const addr = this.email.trim();
    if (!addr || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(addr)) {
      this.errorMessage.set('Please enter a valid email address.');
      return;
    }
    this.busy.set(true);
    this.errorMessage.set('');
    this.auth.forgotPassword(addr).subscribe({
      next: () => {
        this.busy.set(false);
        this.step.set('reset');
      },
      error: (err) => {
        this.busy.set(false);
        if (err?.status === 503) {
          this.errorMessage.set(
            'Email delivery is currently unavailable on this server. If you cannot receive reset emails, ask a server operator to run the documented server-side CLI repair command.',
          );
        } else {
          this.errorMessage.set(err?.error?.error || err?.error?.detail || 'Unable to process password reset request.');
        }
      },
    });
  }

  submitReset(): void {
    if (!this.token.trim() || this.newPassword.length < 8) {
      this.errorMessage.set('Enter the reset token and a new password of at least 8 characters.');
      return;
    }
    this.busy.set(true);
    this.errorMessage.set('');
    this.auth.resetPassword({
      email: this.email.trim(),
      token: this.token.trim(),
      newPassword: this.newPassword,
    }).subscribe({
      next: () => {
        this.busy.set(false);
        this.step.set('done');
      },
      error: (err) => {
        this.busy.set(false);
        this.errorMessage.set(err?.error?.error || err?.error?.detail || 'Invalid reset request or password.');
      },
    });
  }
}
