import { TranslocoPipe } from '@jsverse/transloco';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div class="card-box">
        <div class="header-area">
          <div class="mail-icon">✉️</div>
          <h1 class="title">{{ 'verifyEmail' | transloco }}</h1>
          <p class="subtitle">
            {{ 'verificationSent' | transloco }}<br>
            <strong class="email-display">{{ email || ('yourEmail' | transloco) }}</strong>
          </p>
        </div>

        <form (ngSubmit)="onVerify()" class="verify-form">
          <div class="field-group">
            <label for="otpToken">{{ 'verificationCode' | transloco }} <span class="req">*</span></label>
            <input 
              id="otpToken" 
              type="text" 
              [ngModel]="token"
              (ngModelChange)="onCodeChange($event)"
              (paste)="onCodePaste($event)"
              name="otpToken"
              [placeholder]="'codeExample' | transloco" 
              autocomplete="one-time-code"
              inputmode="numeric"
              maxlength="10"
              class="token-input"
              [class.invalid]="hasError">
          </div>

          <div *ngIf="errorMessage" class="alert-box alert-error">
            {{ errorMessage }}
          </div>

          <div *ngIf="successMessage" class="alert-box alert-success">
            {{ successMessage }}
          </div>

          <button 
            type="submit" 
            class="btn-submit" 
            [disabled]="!token.trim() || isSubmitting">
            <span *ngIf="!isSubmitting">{{ 'verifyContinue' | transloco }}</span>
            <span *ngIf="isSubmitting">{{ 'verifying' | transloco }}</span>
          </button>

          <div class="resend-section">
            <span *ngIf="countdown > 0" class="timer-text">
              {{ 'countdown' | transloco: { seconds: countdown } }}
            </span>
            <button 
              *ngIf="countdown === 0" 
              type="button" 
              class="btn-resend" 
              [disabled]="isResending" 
              (click)="onResend()">
              <span *ngIf="!isResending">{{ 'resendCode' | transloco }}</span>
              <span *ngIf="isResending">{{ 'sendingCode' | transloco }}</span>
            </button>
          </div>

          <div class="footer-note">
            <span>{{ 'wrongEmail' | transloco }}</span>
            <button type="button" class="link-btn" (click)="goToRegister()">{{ 'registerAgain' | transloco }}</button>
          </div>
        </form>
      </div>
    </main>
  `,
  styles: [`
    .page-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px 16px;
      box-sizing: border-box;
      font-family: inherit;
    }
    .card-box {
      max-width: 480px;
      width: 100%;
      background: #ffffff;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
      padding: 36px 32px;
      box-sizing: border-box;
      text-align: center;
    }
    .mail-icon {
      font-size: 40px;
      margin-bottom: 12px;
    }
    .title {
      font-size: 22px;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 8px;
    }
    .subtitle {
      font-size: 14px;
      color: #64748b;
      line-height: 1.5;
      margin: 0 0 24px;
    }
    .email-display {
      color: #4F46E5;
      word-break: break-all;
    }
    .verify-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      text-align: left;
    }
    .field-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    label {
      font-size: 13px;
      font-weight: 600;
      color: #334155;
    }
    .req { color: #ef4444; }
    .token-input {
      width: 100%;
      padding: 12px 16px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      font-size: 18px;
      text-align: center;
      letter-spacing: 4px;
      font-weight: 700;
      color: #1e293b;
      box-sizing: border-box;
    }
    .token-input:focus {
      outline: none;
      border-color: #4F46E5;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }
    .token-input.invalid {
      border-color: #ef4444;
      background: #fef2f2;
    }
    .alert-box {
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 13px;
      text-align: center;
    }
    .alert-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
    }
    .alert-success {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      color: #15803d;
    }
    .btn-submit {
      width: 100%;
      padding: 12px;
      border-radius: 8px;
      background: #4F46E5;
      color: #ffffff;
      font-size: 15px;
      font-weight: 600;
      border: none;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .btn-submit:hover:not(:disabled) {
      background: #4338CA;
    }
    .btn-submit:disabled {
      background: #a5b4fc;
      cursor: not-allowed;
    }
    .resend-section {
      text-align: center;
      margin-top: 8px;
    }
    .timer-text {
      font-size: 13px;
      color: #64748b;
    }
    .btn-resend {
      background: none;
      border: none;
      color: #7C3AED;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: underline;
    }
    .footer-note {
      text-align: center;
      font-size: 13px;
      color: #64748b;
      margin-top: 12px;
    }
    .link-btn {
      background: none;
      border: none;
      color: #4F46E5;
      font-weight: 600;
      cursor: pointer;
      text-decoration: underline;
      margin-left: 4px;
    }
  `]
})
export class VerifyEmailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly sessionService = inject(SessionService);

  email = '';
  token = '';
  countdown = 60;
  isSubmitting = false;
  isResending = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  hasError = false;

  private timerInterval: any;

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['email']) {
        this.email = params['email'];
      } else if (!this.email) {
        this.email = this.authService.getPendingRegistrationEmail() ?? '';
      }
    });
    if (!this.email) {
      this.email = this.authService.getPendingRegistrationEmail() ?? '';
    }
    this.startCountdown();
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  startCountdown(): void {
    this.countdown = 60;
    this.clearTimer();
    this.timerInterval = setInterval(() => {
      if (this.countdown > 0) {
        this.countdown--;
      } else {
        this.clearTimer();
      }
    }, 1000);
  }

  clearTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  onCodeChange(value: string): void {
    this.token = (value || '').replace(/\D/g, '').slice(0, 6);
    if (this.hasError) {
      this.hasError = false;
      this.errorMessage = null;
    }
  }

  onCodePaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text') ?? '';
    const digits = pasted.replace(/\D/g, '').slice(0, 6);
    if (digits) {
      event.preventDefault();
      this.onCodeChange(digits);
    }
  }

  onVerify(): void {
    this.successMessage = null;
    const code = this.token.trim();
    if (!code) {
      this.hasError = true;
      this.errorMessage = 'Please enter the verification code.';
      return;
    }

    if (!/^[0-9]{6}$/.test(code)) {
      this.hasError = true;
      this.errorMessage = 'Verification code must be a 6-digit number.';
      return;
    }

    if (!this.email) {
      this.errorMessage = 'Missing email context. Please register again.';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;
    this.hasError = false;

    this.authService.verifyContact({
      email: this.email.trim(),
      code
    }).subscribe({
      next: () => {
        const pending = this.authService.consumePendingRegistration(this.email);
        this.successMessage = 'Email verified! Opening your dashboard...';

        if (pending) {
          this.authService.completeStudentRegistrationSession(pending).subscribe({
            next: () => this.enterStudentDashboard(pending.email),
            error: () => this.enterStudentDashboard(pending.email)
          });
          return;
        }

        this.enterStudentDashboard(this.email);
      },
      error: (err) => {
        const pending = this.authService.getPendingRegistration(this.email);
        if (err?.status === 401 && pending) {
          // If the email was already verified in a prior attempt, backend verify-contact returns 401;
          // attempt login with the just-submitted password and open the dashboard only if credentials match.
          this.authService.login({
            email: pending.email,
            password: pending.password
          }).subscribe({
            next: () => {
              this.authService.consumePendingRegistration(this.email);
              this.authService.getMe().subscribe({
                next: () => this.enterStudentDashboard(pending.email),
                error: () => this.enterStudentDashboard(pending.email)
              });
            },
            error: () => {
              this.isSubmitting = false;
              this.hasError = true;
              this.errorMessage = err.error?.error || err.error?.message || 'Invalid or expired verification token.';
            }
          });
          return;
        }

        this.isSubmitting = false;
        this.hasError = true;
        this.errorMessage = err.error?.error || err.error?.message || 'Invalid or expired verification token.';
      }
    });
  }

  private enterStudentDashboard(email: string): void {
    if (!this.sessionService.hasRole(['student'])) {
      this.authService.establishVerifiedEmailSession(email);
    }
    this.isSubmitting = false;
    void this.router.navigateByUrl('/student/dashboard', { replaceUrl: true });
  }

  onResend(): void {
    if (!this.email) return;

    this.isResending = true;
    this.errorMessage = null;
    this.successMessage = null;

    this.authService.resendVerification(this.email.trim()).subscribe({
      next: () => {
        this.isResending = false;
        this.successMessage = 'A new verification code has been sent!';
        this.startCountdown();
      },
      error: (err) => {
        this.isResending = false;
        this.errorMessage = err.error?.error || err.error?.message || 'Failed to resend code. Please try again later.';
      }
    });
  }

  goToRegister(): void {
    this.router.navigate(['/student/register']);
  }
}
