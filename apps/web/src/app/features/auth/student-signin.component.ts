import { TranslocoPipe } from '@jsverse/transloco';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '@ur/core/auth/auth.service';

@Component({
  selector: 'app-student-signin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div class="card-box">
        <div class="header-area">
          <img src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" class="brand-logo">
          <h1 class="title">{{ 'signInTitle' | transloco }}</h1>
          <p class="subtitle">{{ 'signInHint' | transloco }}</p>
        </div>

        <div *ngIf="justVerified" class="alert-box alert-success" style="margin-bottom: 16px;">
          {{ 'emailVerified' | transloco }}
        </div>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="form-grid">
          <!-- Email Field -->
          <div class="field-group">
            <label for="email">{{ 'email' | transloco }} <span class="req">*</span></label>
            <input 
              id="email" 
              type="email" 
              formControlName="email" 
              [placeholder]="'emailPlaceholder' | transloco"
              [class.invalid]="isInvalid('email')">
            <div *ngIf="isInvalid('email')" class="error-msg">
              {{ 'registeredEmailRequired' | transloco }}
            </div>
          </div>

          <!-- Password Field -->
          <div class="field-group">
            <div class="label-row">
              <label for="password">{{ 'password' | transloco }} <span class="req">*</span></label>
              <button type="button" class="forgot-link" (click)="goToForgotPassword()">{{ 'forgot' | transloco }}</button>
            </div>
            <div class="password-wrapper">
              <input 
                id="password" 
                [type]="showPassword ? 'text' : 'password'" 
                formControlName="password" 
                [placeholder]="'enterPassword' | transloco"
                [class.invalid]="isInvalid('password')">
              <button type="button" class="toggle-pwd" (click)="showPassword = !showPassword">
                {{ (showPassword ? 'hide' : 'show') | transloco }}
              </button>
            </div>
            <div *ngIf="isInvalid('password')" class="error-msg">
              {{ 'passwordRequired' | transloco }}
            </div>
          </div>

          <!-- Server Error Alert -->
          <div *ngIf="serverError" class="alert-box alert-error">
            {{ serverError }}
          </div>

          <!-- Submit Button -->
          <div class="submit-action">
            <button 
              type="submit" 
              class="btn-submit" 
              [disabled]="loginForm.invalid || isSubmitting">
              <span *ngIf="!isSubmitting">{{ 'signInContinue' | transloco }}</span>
              <span *ngIf="isSubmitting">{{ 'signingIn' | transloco }}</span>
            </button>
          </div>

          <div class="footer-note">
            <span>{{ 'noAccount' | transloco }}</span>
            <button type="button" class="link-btn" (click)="goToRegister()">{{ 'registerHere' | transloco }}</button>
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
      max-width: 440px;
      width: 100%;
      background: #ffffff;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
      padding: 36px 32px;
      box-sizing: border-box;
    }
    .header-area {
      text-align: center;
      margin-bottom: 24px;
    }
    .brand-logo {
      width: 80px;
      height: 80px;
      object-fit: contain;
      margin-bottom: 8px;
    }
    .title {
      font-size: 22px;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 6px;
    }
    .subtitle {
      font-size: 13px;
      color: #64748b;
      margin: 0;
    }
    .form-grid {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .field-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    label {
      font-size: 13px;
      font-weight: 600;
      color: #334155;
    }
    .req { color: #ef4444; }
    .forgot-link {
      background: none;
      border: none;
      color: #4F46E5;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: underline;
    }
    input[type="email"], input[type="password"], input[type="text"] {
      width: 100%;
      padding: 10px 14px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      font-size: 14px;
      box-sizing: border-box;
      background: #ffffff;
      transition: border-color 0.15s ease;
      color: #1e293b;
    }
    input:focus {
      outline: none;
      border-color: #4F46E5;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }
    input.invalid {
      border-color: #ef4444;
      background: #fef2f2;
    }
    .password-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }
    .toggle-pwd {
      position: absolute;
      right: 12px;
      background: none;
      border: none;
      color: #4F46E5;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
    }
    .error-msg {
      font-size: 12px;
      color: #dc2626;
      margin-top: 2px;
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
    .submit-action {
      margin-top: 8px;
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
    .footer-note {
      text-align: center;
      font-size: 13px;
      color: #64748b;
      margin-top: 10px;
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
export class StudentSignInComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  showPassword = false;
  isSubmitting = false;
  serverError: string | null = null;
  justVerified = false;

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['email']) {
        this.loginForm.patchValue({ email: params['email'] });
      }
      if (params['verified'] === 'true') {
        this.justVerified = true;
      }
    });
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
    this.authService.login({
      email: val.email.trim(),
      password: val.password
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/student/dashboard']);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.serverError = err.error?.error || err.error?.message || 'Invalid credentials or unverified account.';
      }
    });
  }

  goToForgotPassword(): void {
    this.router.navigate(['/auth/recovery']);
  }

  goToRegister(): void {
    this.router.navigate(['/student/register']);
  }
}
