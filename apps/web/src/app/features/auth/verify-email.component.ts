import { TranslocoPipe } from '@jsverse/transloco';
import { Component, ElementRef, NgZone, OnDestroy, OnInit, QueryList, ViewChildren, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslocoPipe],
  template: `
    <main class="verify-page">
      <svg class="clip-defs" width="0" height="0" aria-hidden="true">
        <defs>
          <clipPath id="verifySCurve" clipPathUnits="objectBoundingBox">
            <path d="M0 0H0.93C0.81 0.23 1 0.49 0.90 0.75C0.85 0.87 0.81 0.94 0.77 1H0V0Z"/>
          </clipPath>
        </defs>
      </svg>

      <!-- Left Cobalt-Blue Artwork Panel -->
      <section class="art-panel">
        <div class="brand-lockup">
          <img src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" class="brand-logo">
          <span class="brand-name">UR GURU</span>
        </div>

        <img
          src="assets/verify-email-student.jpg"
          alt="Sri Lankan student checking email on laptop"
          class="student-art">
      </section>

      <!-- Right Pale-Blue Panel with Centered White Card -->
      <section class="form-panel">
        <div class="card-box">
          <div class="header-area">
            <div class="envelope-badge" aria-hidden="true">
              <svg viewBox="0 0 58 46" fill="none">
                <rect x="3" y="10" width="42" height="30" rx="5" fill="#CFE4FF"/>
                <path d="M4 12.5C4 11.1 5.1 10 6.5 10H41.5C42.9 10 44 11.1 44 12.5L24 27.5L4 12.5Z" fill="#0B4ED6"/>
                <path d="M40 6l4-4M47 11h7M45 17l4 3" stroke="#F5B818" stroke-width="2.5" stroke-linecap="round"/>
              </svg>
            </div>

            <div class="title-row">
              <h1 class="title">{{ 'verifyEmail' | transloco }}</h1>
            </div>

            <p class="subtitle">
              {{ 'verificationSent' | transloco }}<br>
              <strong class="email-display">{{ email || ('yourEmail' | transloco) }}</strong>
            </p>
          </div>

          <form (ngSubmit)="onVerify()" class="verify-form" novalidate>
            <div class="otp-group" role="group" [attr.aria-label]="'verificationCode' | transloco">
              <input
                *ngFor="let digit of digits; let i = index; trackBy: trackByIndex"
                #otpInput
                type="text"
                inputmode="numeric"
                pattern="[0-9]*"
                maxlength="1"
                [attr.autocomplete]="i === 0 ? 'one-time-code' : 'off'"
                [attr.aria-label]="'Verification digit ' + (i + 1) + ' of 6'"
                [value]="digits[i]"
                (input)="onDigitInput($event, i)"
                (keydown)="onDigitKeyDown($event, i)"
                (paste)="onPaste($event)"
                (focus)="onDigitFocus($event)"
                placeholder="–"
                class="otp-box"
                [class.filled]="!!digits[i]"
                [class.invalid]="hasError">
            </div>

            <div *ngIf="errorMessage" class="alert-box alert-error" role="alert">
              {{ errorMessage }}
            </div>

            <div *ngIf="successMessage" class="alert-box alert-success" role="status">
              {{ successMessage }}
            </div>

            <button
              type="submit"
              class="btn-submit"
              [disabled]="!isCodeComplete || isSubmitting">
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
      </section>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      min-height: 100dvh;
    }

    .verify-page {
      height: 100dvh;
      width: 100%;
      display: grid;
      grid-template-columns: 42% 58%;
      background: linear-gradient(135deg, #d7ebff 0%, #c9e3ff 55%, #bfe0ff 100%);
      box-sizing: border-box;
      overflow: hidden;
      font-family: Inter, system-ui, -apple-system, sans-serif;
    }

    .clip-defs {
      position: absolute;
      width: 0;
      height: 0;
      pointer-events: none;
    }

    /* Left Cobalt-Blue Panel */
    .art-panel {
      position: relative;
      display: flex;
      background: #074ad4;
      overflow: hidden;
      clip-path: url(#verifySCurve);
      min-width: 0;
    }

    .brand-lockup {
      position: absolute;
      top: clamp(22px, 3.8dvh, 40px);
      left: clamp(22px, 3vw, 42px);
      z-index: 3;
      display: inline-flex;
      align-items: center;
      gap: 12px;
    }

    .brand-logo {
      width: 44px;
      height: 44px;
      object-fit: contain;
      border-radius: 10px;
      background: #ffffff;
      padding: 4px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
      display: block;
    }

    .brand-name {
      font-size: 22px;
      font-weight: 850;
      letter-spacing: 0.03em;
      color: #ffffff;
    }

    .student-art {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center bottom;
    }

    /* Right Pale-Blue Area + White Card */
    .form-panel {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(20px, 3.5dvh, 44px) clamp(24px, 4vw, 56px);
      box-sizing: border-box;
      height: 100dvh;
      overflow: hidden;
      min-width: 0;
    }

    .card-box {
      width: min(100%, 580px);
      max-height: calc(100dvh - 40px);
      overflow-y: auto;
      background: #ffffff;
      border-radius: 28px;
      box-shadow: 0 24px 60px rgba(10, 45, 120, 0.12), 0 6px 18px rgba(10, 45, 120, 0.06);
      padding: clamp(32px, 5dvh, 54px) clamp(26px, 3.8vw, 52px);
      box-sizing: border-box;
      text-align: center;
    }

    .header-area {
      margin-bottom: 28px;
    }

    .envelope-badge {
      display: flex;
      justify-content: center;
      margin-bottom: 14px;
    }

    .envelope-badge svg {
      width: 56px;
      height: 46px;
      display: block;
    }

    .title-row {
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 10px;
    }

    .title {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      font-size: clamp(1.55rem, 2.2vw, 2rem);
      font-weight: 800;
      color: #0b1940;
      margin: 0;
      letter-spacing: -0.02em;
    }

    .title::before,
    .title::after {
      content: '';
      width: clamp(22px, 3vw, 40px);
      height: 2px;
      background: #f5b818;
      border-radius: 2px;
      flex-shrink: 0;
    }

    .subtitle {
      font-size: 15px;
      color: #526480;
      line-height: 1.55;
      margin: 0;
    }

    .email-display {
      color: #0844c8;
      font-weight: 700;
      word-break: break-all;
    }

    .verify-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .otp-group {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: clamp(8px, 1.2vw, 14px);
      max-width: 460px;
      width: 100%;
      margin: 4px auto;
    }

    .otp-box {
      width: 100%;
      aspect-ratio: 1 / 1.05;
      min-height: 52px;
      max-height: 68px;
      border: 1.5px solid #cbd9ec;
      border-radius: 12px;
      background: #ffffff;
      text-align: center;
      font-size: clamp(1.25rem, 2vw, 1.5rem);
      font-weight: 700;
      color: #0b1940;
      box-sizing: border-box;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
      font-family: inherit;
    }

    .otp-box::placeholder {
      color: #94a3b8;
      font-weight: 500;
    }

    .otp-box:focus {
      outline: none;
      border-color: #0844c8;
      background: #f8fbff;
      box-shadow: 0 0 0 3px rgba(8, 68, 200, 0.14);
    }

    .otp-box.filled {
      border-color: #93b4eb;
    }

    .otp-box.invalid {
      border-color: #ef4444;
      background: #fef2f2;
    }

    .alert-box {
      padding: 10px 14px;
      border-radius: 10px;
      font-size: 13.5px;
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
      max-width: 460px;
      margin: 2px auto 0;
      height: 52px;
      padding: 12px 20px;
      border-radius: 12px;
      background: #0844c8;
      color: #ffffff;
      font-size: 16px;
      font-weight: 700;
      border: none;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(8, 68, 200, 0.22);
      transition: background-color 0.15s ease, opacity 0.15s ease;
    }

    .btn-submit:hover:not(:disabled) {
      background: #0635a3;
    }

    .btn-submit:disabled {
      background: #7aa3f0;
      box-shadow: none;
      cursor: not-allowed;
    }

    .resend-section {
      text-align: center;
      margin-top: 2px;
    }

    .timer-text {
      font-size: 14px;
      color: #526480;
    }

    .btn-resend {
      background: none;
      border: none;
      color: #0844c8;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: underline;
    }

    .footer-note {
      text-align: center;
      font-size: 14px;
      color: #526480;
      margin-top: 2px;
    }

    .link-btn {
      background: none;
      border: none;
      color: #0844c8;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: underline;
      margin-left: 4px;
      padding: 0;
    }

    /* Tablet */
    @media (max-width: 1024px) {
      .verify-page {
        grid-template-columns: 38% 62%;
      }

      .card-box {
        padding: 32px 28px;
      }
    }

    /* Mobile Single-Column */
    @media (max-width: 767px) {
      .verify-page {
        height: auto;
        min-height: 100dvh;
        overflow-x: hidden;
        overflow-y: auto;
        grid-template-columns: minmax(0, 1fr);
      }

      .art-panel {
        display: none;
      }

      .form-panel {
        height: auto;
        overflow: visible;
        padding: 24px 16px 36px;
        align-items: flex-start;
      }

      .card-box {
        max-height: none;
        overflow-y: visible;
        border-radius: 20px;
        padding: 28px 18px;
      }

      .otp-group {
        gap: 8px;
      }

      .otp-box {
        min-height: 48px;
        border-radius: 10px;
      }
    }
  `]
})
export class VerifyEmailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly sessionService = inject(SessionService);
  private readonly ngZone = inject(NgZone);

  @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef<HTMLInputElement>>;

  email = '';
  token = '';
  digits: string[] = ['', '', '', '', '', ''];
  countdown = 60;
  isSubmitting = false;
  isResending = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  hasError = false;

  private timerInterval: any;

  get isCodeComplete(): boolean {
    return /^[0-9]{6}$/.test(this.token.trim());
  }

  trackByIndex(index: number): number {
    return index;
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const paramEmail = typeof params['email'] === 'string' ? params['email'].trim() : '';
      if (paramEmail) {
        this.email = paramEmail;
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

  onDigitFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    input.select();
  }

  onDigitInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const raw = input.value.replace(/\D/g, '');

    if (raw.length > 1) {
      this.fillFromString(raw, index);
      return;
    }

    this.digits[index] = raw;
    input.value = raw;
    this.syncToken();
    this.hasError = false;
    this.errorMessage = null;

    if (raw && index < 5) {
      this.focusIndex(index + 1);
    }
  }

  onDigitKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace') {
      if (this.digits[index]) {
        this.digits[index] = '';
        this.syncToken();
      } else if (index > 0) {
        this.digits[index - 1] = '';
        this.syncToken();
        this.focusIndex(index - 1);
      }
      event.preventDefault();
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this.focusIndex(index - 1);
      return;
    }

    if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      this.focusIndex(index + 1);
    }
  }

  onPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text') ?? '';
    const cleaned = pasted.replace(/\D/g, '');
    if (!cleaned) return;
    event.preventDefault();
    this.fillFromString(cleaned, 0);
  }

  private fillFromString(value: string, startIndex: number): void {
    const chars = value.slice(0, 6 - startIndex).split('');
    chars.forEach((ch, offset) => {
      this.digits[startIndex + offset] = ch;
    });
    this.syncToken();
    this.hasError = false;
    this.errorMessage = null;

    const inputs = this.otpInputs?.toArray() ?? [];
    inputs.forEach((ref, idx) => {
      ref.nativeElement.value = this.digits[idx];
    });

    const nextIdx = Math.min(startIndex + chars.length, 5);
    this.focusIndex(nextIdx);
  }

  private focusIndex(index: number): void {
    const target = this.otpInputs?.get(index)?.nativeElement;
    if (target) {
      target.focus();
      target.select();
    }
  }

  private syncToken(): void {
    this.token = this.digits.join('');
  }

  startCountdown(): void {
    this.countdown = 60;
    this.clearTimer();
    this.ngZone.runOutsideAngular(() => {
      this.timerInterval = setInterval(() => {
        this.ngZone.run(() => {
          if (this.countdown > 0) {
            this.countdown--;
          } else {
            this.clearTimer();
          }
        });
      }, 1000);
    });
  }

  clearTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  onCodeChange(value: string): void {
    const cleaned = (value || '').replace(/\D/g, '').slice(0, 6);
    this.digits = ['', '', '', '', '', ''];
    for (let i = 0; i < cleaned.length; i++) {
      this.digits[i] = cleaned[i];
    }
    this.syncToken();
    this.hasError = false;
    this.errorMessage = null;
    const inputs = this.otpInputs?.toArray() ?? [];
    inputs.forEach((ref, idx) => {
      ref.nativeElement.value = this.digits[idx];
    });
  }

  onVerify(): void {
    if (this.isSubmitting || this.isResending) {
      return;
    }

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

    if (!this.email.trim()) {
      this.hasError = true;
      this.errorMessage = 'Missing email context. Please register again.';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;
    this.hasError = false;

    this.authService.verifyStudentEmail({
      email: this.email.trim(),
      code
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        if (this.sessionService.hasRole(['student']) && this.sessionService.current()?.accessToken) {
          this.successMessage = 'Email verified! Opening your dashboard...';
          void this.router.navigateByUrl('/student/dashboard', { replaceUrl: true });
          return;
        }
        this.successMessage = 'Email verified! Please sign in to continue.';
        void this.router.navigate(['/student/login'], {
          queryParams: { email: this.email.trim(), verified: '1' },
          replaceUrl: true
        });
      },
      error: (err: unknown) => {
        this.isSubmitting = false;
        this.hasError = true;
        this.errorMessage = this.resolveVerificationError(err);
      }
    });
  }

  onResend(): void {
    if (!this.email.trim() || this.isResending || this.isSubmitting || this.countdown > 0) return;

    this.isResending = true;
    this.errorMessage = null;
    this.successMessage = null;
    this.hasError = false;

    this.authService.resendVerification(this.email.trim()).subscribe({
      next: () => {
        this.isResending = false;
        this.digits = ['', '', '', '', '', ''];
        this.syncToken();
        const inputs = this.otpInputs?.toArray() ?? [];
        inputs.forEach((ref) => {
          ref.nativeElement.value = '';
        });
        this.focusIndex(0);
        this.successMessage = 'A new verification code has been sent!';
        this.startCountdown();
      },
      error: (err: unknown) => {
        this.isResending = false;
        this.errorMessage = this.resolveResendError(err);
      }
    });
  }

  private resolveVerificationError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 400) {
        return err.error?.error || err.error?.message || 'Verification code must be a 6-digit number.';
      }
      if (err.status === 401) {
        return err.error?.error || err.error?.message || 'Invalid or expired verification code. Please check the code or request a new one.';
      }
      if (err.status === 429) {
        return 'Too many verification attempts. Please wait a moment and try again.';
      }
      if (err.status === 0 || err.status >= 500) {
        return 'Verification service is temporarily unavailable. Please try again.';
      }
      return err.error?.error || err.error?.message || 'Invalid or expired verification code.';
    }
    return 'Invalid or expired verification code.';
  }

  private resolveResendError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 429) {
        return 'Too many requests. Please wait a moment before requesting another code.';
      }
      if (err.status === 503 || err.status === 0) {
        return 'Email delivery is temporarily unavailable. Please try again shortly.';
      }
      return err.error?.error || err.error?.message || 'Failed to resend code. Please try again later.';
    }
    return 'Failed to resend code. Please try again later.';
  }

  goToRegister(): void {
    this.router.navigate(['/student/register']);
  }
}