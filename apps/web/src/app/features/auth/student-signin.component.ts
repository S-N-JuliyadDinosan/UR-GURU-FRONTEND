import { AfterViewInit, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { catchError, of, switchMap } from 'rxjs';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'app-student-signin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslocoPipe],
  template: `
    <main class="signin-page">
      <div class="signin-card">
        <!-- Left Deep-Blue Panel -->
        <section class="left-panel">
          <div class="left-tonal-shape" aria-hidden="true"></div>

          <div class="left-copy">
            <p class="left-eyebrow">Your learning journey, made simpler</p>
            <h2 class="left-headline">
              Learn with
              <span class="gold">confidence</span>
            </h2>

            <ul class="feature-badges" aria-label="Platform highlights">
              <li class="feature-badge">
                <svg class="badge-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 3l7 3v5c0 4.5-3 8.3-7 9.8C8 19.3 5 15.5 5 11V6l7-3Z" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
                  <path d="M9 12.2l2.1 2.1 4-4.2" stroke="#F5CB5C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span class="badge-divider" aria-hidden="true"></span>
                <span>Verified educators</span>
              </li>
              <li class="feature-badge">
                <svg class="badge-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M2 9.5L12 5l10 4.5-10 4.5L2 9.5Z" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
                  <path d="M6.5 11.8v4.7c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.7" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M20 10.5v5.5" stroke="#F5CB5C" stroke-width="1.8" stroke-linecap="round"/>
                  <circle cx="20" cy="17.2" r="1.4" fill="#F5CB5C"/>
                </svg>
                <span class="badge-divider" aria-hidden="true"></span>
                <span>A/L classes</span>
              </li>
              <li class="feature-badge">
                <svg class="badge-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 6.5c0-.8.7-1.5 1.5-1.5H11c.6 0 1 .4 1 1v10.5c-.8-.6-2-1-3.5-1H4V6.5Z" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
                  <path d="M20 6.5c0-.8-.7-1.5-1.5-1.5H13c-.6 0-1 .4-1 1v10.5c.8-.6 2-1 3.5-1H20V6.5Z" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
                  <path d="M4 18.2c2.4-.8 5.2-.4 8 1.1 2.8-1.5 5.6-1.9 8-1.1" stroke="#F5CB5C" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
                <span class="badge-divider" aria-hidden="true"></span>
                <span>Learning resources</span>
              </li>
            </ul>
          </div>

          <div class="left-art-wrap" aria-hidden="true">
            <img
              src="assets/signin/student-signin-study.png"
              alt=""
              class="left-illustration">
          </div>
        </section>

        <!-- Right White Form Panel -->
        <section class="right-panel">
          <header class="top-bar">
            <div class="brand-lockup">
              <img src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" class="brand-logo">
              <span class="brand-name">UR GURU</span>
            </div>
          </header>

          <div class="form-shell">
            <div class="header-area">
              <h1 class="title">{{ 'signInTitle' | transloco }}</h1>
              <p class="subtitle">{{ 'signInHint' | transloco }}</p>
            </div>

            <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="form-grid">
              <div class="field-group">
                <label for="email">Email address</label>
                <div class="input-box" [class.invalid]="isInvalid('email')">
                  <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2"/>
                    <path d="m3 7 9 6 9-6"/>
                  </svg>
                  <input
                    id="email"
                    type="email"
                    [attr.autocomplete]="hasRememberedCredentials ? 'off' : 'username'"
                    formControlName="email"
                    placeholder="Email address">
                </div>
                <div *ngIf="isInvalid('email')" class="error-msg">
                  Please enter a valid email address.
                </div>
              </div>

              <div class="field-group">
                <label for="password">Password</label>
                <div class="input-box" [class.invalid]="isInvalid('password')">
                  <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <rect x="5" y="11" width="14" height="10" rx="2"/>
                    <path d="M8 11V7a4 4 0 1 1 8 0v4"/>
                  </svg>
                  <input
                    id="password"
                    [type]="showPassword ? 'text' : 'password'"
                    [attr.autocomplete]="hasRememberedCredentials ? 'new-password' : 'current-password'"
                    formControlName="password"
                    placeholder="Password">
                  <button type="button" class="toggle-pwd" (click)="showPassword = !showPassword" [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'">
                    <svg *ngIf="!showPassword" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                    <svg *ngIf="showPassword" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  </button>
                </div>
                <div class="forgot-row">
                  <button type="button" class="forgot-link" (click)="goToRecovery()">Forgot password?</button>
                </div>
                <div *ngIf="isInvalid('password')" class="error-msg">
                  Password is required.
                </div>
              </div>

              <div *ngIf="serverError" class="alert-box alert-error" role="alert">
                {{ serverError }}
              </div>

              <button
                type="submit"
                class="btn-submit"
                [disabled]="loginForm.invalid || isSubmitting">
                <span *ngIf="!isSubmitting">{{ 'signInContinue' | transloco }}</span>
                <span *ngIf="isSubmitting">Signing In...</span>
              </button>

              <div class="footer-note">
                <span>Don't have an account?</span>
                <button type="button" class="link-btn" (click)="goToRegister()">Register here</button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      min-height: 100dvh;
    }

    .signin-page {
      position: relative;
      height: 100dvh;
      width: 100%;
      display: flex;
      align-items: stretch;
      padding: 0;
      margin: 0;
      background: linear-gradient(135deg, #0b4bd6 0%, #0943c6 52%, #06319e 100%);
      box-sizing: border-box;
      overflow: hidden;
      font-family: Inter, system-ui, -apple-system, sans-serif;
    }

    .signin-card {
      position: relative;
      width: 100%;
      height: 100dvh;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      padding: clamp(16px, 3dvh, 36px) clamp(24px, 5vw, 96px) 0 clamp(28px, 5vw, 76px);
      gap: clamp(16px, 2vw, 32px);
      box-sizing: border-box;
      overflow: hidden;
    }

    /* Left Panel (full-bleed blue background + copy + lower illustration) */
    .left-panel {
      position: relative;
      align-self: stretch;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      color: #ffffff;
      min-width: 0;
    }

    .left-tonal-shape {
      position: fixed;
      inset: 0;
      background:
        radial-gradient(circle at 68% 42%, rgba(37, 117, 252, 0.34) 0%, transparent 46%),
        radial-gradient(circle at 18% 18%, rgba(59, 130, 246, 0.2) 0%, transparent 40%);
      pointer-events: none;
      z-index: 0;
    }

    .left-copy {
      position: relative;
      z-index: 2;
      padding-top: clamp(24px, 4.5dvh, 52px);
    }

    .left-eyebrow {
      margin: 0 0 12px;
      font-size: clamp(14px, 1.15vw, 18px);
      font-weight: 500;
      color: rgba(255, 255, 255, 0.94);
    }

    .left-headline {
      margin: 0;
      font-size: clamp(2.9rem, 4.5vw, 4.4rem);
      font-weight: 800;
      line-height: 1.04;
      letter-spacing: -0.025em;
      color: #ffffff;
    }

    .left-headline .gold {
      display: block;
      color: #f5cb5c;
    }

    .feature-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
      list-style: none;
      margin: clamp(20px, 3.2dvh, 32px) 0 0;
      padding: 0;
    }

    .feature-badge {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      padding: 13px 20px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.28);
      backdrop-filter: blur(6px);
      color: #ffffff;
      font-size: 15px;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
    }

    .badge-icon {
      width: 26px;
      height: 26px;
      flex-shrink: 0;
    }

    .badge-divider {
      width: 1px;
      height: 24px;
      background: rgba(255, 255, 255, 0.28);
      flex-shrink: 0;
    }

    .left-art-wrap {
      position: relative;
      z-index: 1;
      margin-top: auto;
      margin-left: calc(-1 * clamp(28px, 5vw, 76px));
      width: calc(100% + clamp(28px, 5vw, 76px));
      max-width: 1120px;
      line-height: 0;
    }

    .left-illustration {
      display: block;
      width: 100%;
      height: auto;
      max-height: clamp(320px, 60dvh, 620px);
      object-fit: contain;
      object-position: left bottom;
    }

    /* Right Floating White Card */
    .right-panel {
      position: relative;
      z-index: 2;
      width: clamp(430px, 32vw, 530px);
      min-height: clamp(500px, 76dvh, 700px);
      max-height: calc(100dvh - clamp(32px, 6dvh, 72px));
      background: #ffffff;
      border-radius: 26px;
      box-shadow: 0 26px 64px rgba(4, 24, 88, 0.28), 0 8px 20px rgba(4, 24, 88, 0.14);
      display: flex;
      flex-direction: column;
      padding: clamp(24px, 3.5dvh, 38px) clamp(28px, 3.6vw, 48px) clamp(28px, 4dvh, 44px);
      margin-bottom: clamp(16px, 3dvh, 36px);
      box-sizing: border-box;
      overflow-y: auto;
      min-width: 0;
    }

    .top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: clamp(16px, 3dvh, 28px);
    }

    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }

    .brand-logo {
      width: 36px;
      height: 36px;
      object-fit: contain;
      display: block;
    }

    .brand-name {
      font-size: 18px;
      font-weight: 850;
      letter-spacing: 0.02em;
      color: #0b46c4;
    }

    .create-account-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: none;
      border: none;
      padding: 6px 4px;
      color: #1e3a8a;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .create-account-btn:hover {
      color: #0844c8;
      text-decoration: underline;
    }

    .form-shell {
      width: 100%;
      max-width: 500px;
      margin: auto;
    }

    .header-area {
      text-align: left;
      margin-bottom: 26px;
    }

    .title {
      font-size: clamp(1.75rem, 2.3vw, 2.15rem);
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 8px;
      letter-spacing: -0.02em;
    }

    .subtitle {
      font-size: 14.5px;
      color: #526480;
      margin: 0;
      line-height: 1.45;
    }

    .form-grid {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    label {
      font-size: 13.5px;
      font-weight: 700;
      color: #1e293b;
    }

    .input-box {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #eaf1fb;
      border: 1.5px solid #c7d9f3;
      border-radius: 10px;
      padding: 0 14px;
      min-height: 50px;
      transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
    }

    .input-box:focus-within {
      border-color: #0844c8;
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(8, 68, 200, 0.12);
    }

    .input-box.invalid {
      border-color: #ef4444;
      background: #fef2f2;
    }

    .lead-icon {
      width: 18px;
      height: 18px;
      color: #64748b;
      flex-shrink: 0;
    }

    .input-box input {
      width: 100%;
      min-width: 0;
      border: none;
      background: transparent;
      outline: none;
      font-size: 14px;
      color: #0f172a;
      font-family: inherit;
    }

    .input-box input::placeholder {
      color: #64748b;
    }

    .toggle-pwd {
      background: none;
      border: none;
      color: #64748b;
      cursor: pointer;
      display: flex;
      align-items: center;
      padding: 4px;
    }

    .toggle-pwd:hover {
      color: #1e293b;
    }

    .forgot-row {
      display: flex;
      justify-content: flex-end;
      margin-top: 2px;
    }

    .forgot-link {
      background: none;
      border: none;
      color: #0844c8;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      padding: 2px 0;
      text-decoration: underline;
    }

    .error-msg {
      font-size: 12px;
      color: #dc2626;
    }

    .alert-box {
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 13px;
    }

    .alert-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
    }

    .btn-submit {
      width: 100%;
      height: 52px;
      border-radius: 10px;
      background: #0844c8;
      color: #ffffff;
      font-size: 15.5px;
      font-weight: 700;
      border: none;
      cursor: pointer;
      margin-top: 2px;
      transition: background-color 0.15s ease, opacity 0.15s ease;
    }

    .btn-submit:hover:not(:disabled) {
      background: #0635a3;
    }

    .btn-submit:disabled {
      background: #5b89e6;
      color: #ffffff;
      opacity: 0.72;
      cursor: not-allowed;
    }

    .footer-note {
      text-align: center;
      font-size: 13.5px;
      color: #526480;
      margin-top: 4px;
    }

    .link-btn {
      background: none;
      border: none;
      color: #0844c8;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: underline;
      margin-left: 4px;
      padding: 0;
    }

    .curriculum-caption {
      margin: 18px 0 0;
      text-align: center;
      font-size: 12px;
      color: #526480;
    }

    /* Tablet & Mobile Responsive */
    @media (max-width: 960px) {
      .signin-page {
        height: auto;
        min-height: 100dvh;
        overflow-x: hidden;
        overflow-y: auto;
      }

      .signin-card {
        height: auto;
        min-height: 100dvh;
        grid-template-columns: minmax(0, 1fr);
        padding: 24px 20px 32px;
        gap: 24px;
        align-content: start;
      }

      .left-copy {
        padding-top: 8px;
      }

      .left-art-wrap {
        display: none;
      }

      .right-panel {
        width: 100%;
        max-width: 520px;
        min-height: auto;
        max-height: none;
        overflow-y: visible;
        margin: 0 auto;
        border-radius: 22px;
        padding: 24px 22px 28px;
      }
    }

    @media (max-width: 640px) {
      .signin-card {
        padding: 18px 14px 28px;
        gap: 18px;
      }

      .left-headline {
        font-size: 2rem;
      }

      .right-panel {
        border-radius: 18px;
        padding: 20px 18px 24px;
      }

      .top-bar {
        margin-bottom: 18px;
      }
    }
  `]
})
export class StudentSignInComponent implements OnInit, AfterViewInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);

  showPassword = false;
  isSubmitting = false;
  serverError: string | null = null;
  hasRememberedCredentials = false;

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  ngOnInit(): void {
    this.applyRememberedCredentials();
  }

  ngAfterViewInit(): void {
    if (this.hasRememberedCredentials) {
      queueMicrotask(() => this.applyRememberedCredentials());
    }
  }

  private applyRememberedCredentials(): void {
    const remembered = this.authService.getLastStudentSignInCredentials();
    if (!remembered) return;
    this.hasRememberedCredentials = !!(remembered.email && remembered.password);
    this.loginForm.patchValue({
      email: remembered.email,
      password: remembered.password
    });
    this.loginForm.updateValueAndValidity();
  }

  isInvalid(controlName: string): boolean {
    const control = this.loginForm.get(controlName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.serverError = null;

    const val = this.loginForm.value;
    const trimmedEmail = val.email.trim();
    this.authService.login({
      email: trimmedEmail,
      password: val.password
    }).pipe(
      switchMap(() => this.authService.getMe().pipe(catchError(() => of(null))))
    ).subscribe({
      next: () => {
        this.isSubmitting = false;
        if (!this.sessionService.hasRole(['student'])) {
          this.sessionService.clear();
          this.serverError = 'This account does not have Student portal access.';
          return;
        }
        void this.router.navigateByUrl('/student/dashboard', { replaceUrl: true });
      },
      error: (err) => {
        this.isSubmitting = false;
        this.serverError = err.error?.error || err.error?.message || 'Invalid email or password. Please try again.';
      }
    });
  }

  goToRecovery(): void {
    this.router.navigate(['/auth/recovery']);
  }

  goToRegister(): void {
    this.router.navigate(['/student/register']);
  }
}
