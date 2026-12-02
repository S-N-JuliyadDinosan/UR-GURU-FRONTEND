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
        <section class="left-panel" aria-hidden="true">
          <svg class="left-stars" viewBox="0 0 200 120" fill="none">
            <path d="M120 20l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10Z" fill="#FACC15"/>
            <path d="M155 48l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5 2.5-6Z" fill="#FDE047"/>
            <path d="M95 85l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" fill="#FACC15"/>
          </svg>

          <img src="assets/signin/student-signin-design.png.jpeg" alt="Student Sign In Illustration" class="left-illustration">

          <svg class="curved-divider" viewBox="0 0 80 560" preserveAspectRatio="none">
            <path d="M80 0H36C-4 140 62 280 28 420C10 490 20 530 32 560H80V0Z" fill="#FFFFFF"/>
          </svg>
        </section>

        <!-- Right White Form Panel -->
        <section class="right-panel">
          <div class="form-shell">
            <div class="header-area">
              <img src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" class="brand-logo">
              <h1 class="title">{{ 'signInTitle' | transloco }}</h1>
              <p class="subtitle">Access your classes, schedules, and learning materials</p>
            </div>

            <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="form-grid">
              <div class="field-group">
                <label for="email">Email Address <span class="req">*</span></label>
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
                    placeholder="student@example.com">
                </div>
                <div *ngIf="isInvalid('email')" class="error-msg">
                  Please enter a valid email address.
                </div>
              </div>

              <div class="field-group">
                <div class="label-row">
                  <label for="password">Password <span class="req">*</span></label>
                  <button type="button" class="forgot-link" (click)="goToRecovery()">Forgot password?</button>
                </div>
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
                    placeholder="••••••••••••">
                  <button type="button" class="toggle-pwd" (click)="showPassword = !showPassword" [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  </button>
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
    :host { display: block; min-height: 100vh; }
    :host {
      display: block;
      width: 100%;
      min-height: 100dvh;
    }
    .signin-page {
      min-height: 100dvh;
      width: 100%;
      display: flex;
      padding: 0;
      margin: 0;
      background: #FFFFFF;
      box-sizing: border-box;
    }
    .signin-card {
      width: 100%;
      min-height: 100dvh;
      background: #FFFFFF;
      border: none;
      border-radius: 0;
      box-shadow: none;
      display: grid;
      grid-template-columns: 50% 50%;
      overflow: hidden;
    }
    .left-panel {
      position: relative;
      background: linear-gradient(155deg, #0D47FF 0%, #0733D8 58%, #04229E 100%);
      padding: 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    .left-logo-box {
      width: 68px;
      height: 68px;
      background: #FFFFFF;
      border-radius: 16px;
      padding: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
      z-index: 2;
    }
    .left-logo-box img { width: 100%; height: 100%; object-fit: contain; }
    .left-stars {
      position: absolute;
      top: 90px;
      right: 60px;
      width: 160px;
      height: auto;
      z-index: 1;
    }
    .left-illustration {
      position: absolute;
      inset: 0;
      z-index: 1;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center bottom;
    }
    .curved-divider {
      position: absolute;
      top: 0;
      right: -1px;
      width: 64px;
      height: 100%;
      z-index: 3;
      pointer-events: none;
    }
    .right-panel {
      background: #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 48px 40px;
    }
    .form-shell { width: 100%; max-width: 440px; }
    .header-area { text-align: center; margin-bottom: 28px; }
    .brand-logo {
      width: 72px;
      height: 72px;
      object-fit: contain;
      margin: 0 auto 10px;
      display: block;
    }
    .title { font-size: 32px; font-weight: 800; color: #0F172A; margin: 0 0 8px; }
    .subtitle { font-size: 15.5px; color: #64748B; margin: 0; line-height: 1.5; }
    .form-grid { display: flex; flex-direction: column; gap: 20px; }
    .field-group { display: flex; flex-direction: column; gap: 8px; }
    .label-row { display: flex; justify-content: space-between; align-items: center; }
    label { font-size: 15.5px; font-weight: 600; color: #1E293B; }
    .req { color: #EF4444; }
    .forgot-link {
      background: none;
      border: none;
      color: #0D47FF;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      padding: 0;
      text-decoration: underline;
    }
    .input-box {
      display: flex;
      align-items: center;
      gap: 12px;
      background: #F1F6FC;
      border: 1.5px solid #DCE7F7;
      border-radius: 12px;
      padding: 0 16px;
      min-height: 52px;
      transition: border-color 0.15s ease;
    }
    .input-box:focus-within { border-color: #0D47FF; background: #FFFFFF; }
    .input-box.invalid { border-color: #EF4444; background: #FEF2F2; }
    .lead-icon { width: 20px; height: 20px; color: #64748B; flex-shrink: 0; }
    .input-box input {
      width: 100%;
      border: none;
      background: transparent;
      outline: none;
      font-size: 16px;
      color: #0F172A;
    }
    .toggle-pwd {
      background: none;
      border: none;
      color: #64748B;
      cursor: pointer;
      display: flex;
      align-items: center;
      padding: 4px;
    }
    .error-msg { font-size: 12px; color: #DC2626; }
    .alert-box { padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .alert-error { background: #FEF2F2; border: 1px solid #FECACA; color: #B91C1C; }
    .btn-submit {
      width: 100%;
      height: 52px;
      border-radius: 10px;
      background: #0D47FF;
      color: #FFFFFF;
      font-size: 17px;
      font-weight: 700;
      border: none;
      cursor: pointer;
      margin-top: 4px;
      transition: background 0.15s ease;
    }
    .btn-submit:hover:not(:disabled) { background: #0733D8; }
    .btn-submit:disabled { background: #93C5FD; cursor: not-allowed; }
    .footer-note { text-align: center; font-size: 14px; color: #64748B; margin-top: 6px; }
    .link-btn {
      background: none;
      border: none;
      color: #0D47FF;
      font-weight: 600;
      cursor: pointer;
      text-decoration: underline;
      margin-left: 4px;
    }
    @media (max-width: 767px) {
      .signin-card { grid-template-columns: 1fr; max-width: 440px; min-height: auto; }
      .left-panel { display: none; }
      .right-panel { padding: 32px 20px; }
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
        if (!this.sessionService.hasRole(['student'])) {
          this.authService.establishVerifiedEmailSession(trimmedEmail);
        }
        this.isSubmitting = false;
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
