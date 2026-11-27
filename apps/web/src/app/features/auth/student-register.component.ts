import { TranslocoPipe } from '@jsverse/transloco';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, RegisterStudentPayload } from '@ur/core/auth/auth.service';

function passwordComplexityValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value || '';
  if (!value) return null;
  const hasUpper = /[A-Z]/.test(value);
  const hasLower = /[a-z]/.test(value);
  const hasDigit = /[0-9]/.test(value);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(value);
  const isMinLength = value.length >= 8;

  const valid = hasUpper && hasLower && hasDigit && hasSpecial && isMinLength;
  return valid ? null : { passwordComplexity: true };
}

@Component({
  selector: 'app-student-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div class="card-box">
        <div class="header-area">
          <img src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" class="brand-logo">
          <h1 class="title">{{ 'registerTitle' | transloco }}</h1>
          <p class="subtitle">{{ 'registerHint' | transloco }}</p>
        </div>

        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="form-grid">
          <!-- Full Name -->
          <div class="field-group">
            <label for="fullName">{{ 'fullName' | transloco }} <span class="req">*</span></label>
            <input 
              id="fullName" 
              type="text" 
              formControlName="fullName" 
              [placeholder]="'fullNamePlaceholder' | transloco"
              [class.invalid]="isInvalid('fullName')">
            <div *ngIf="isInvalid('fullName')" class="error-msg">
              {{ 'nameRequired' | transloco }}
            </div>
          </div>

          <!-- Email -->
          <div class="field-group">
            <label for="email">{{ 'email' | transloco }} <span class="req">*</span></label>
            <input 
              id="email" 
              type="email" 
              formControlName="email" 
              [placeholder]="'emailPlaceholder' | transloco"
              [class.invalid]="isInvalid('email')">
            <div *ngIf="isInvalid('email')" class="error-msg">
              {{ 'emailInvalid' | transloco }}
            </div>
          </div>

          <!-- Password -->
          <div class="field-group">
            <label for="password">{{ 'password' | transloco }} <span class="req">*</span></label>
            <div class="password-wrapper">
              <input 
                id="password" 
                [type]="showPassword ? 'text' : 'password'" 
                formControlName="password" 
                [placeholder]="'passwordRule' | transloco"
                [class.invalid]="isInvalid('password')">
              <button type="button" class="toggle-pwd" (click)="showPassword = !showPassword">
                {{ (showPassword ? 'hide' : 'show') | transloco }}
              </button>
            </div>
            <div *ngIf="isInvalid('password')" class="error-msg">
              {{ 'passwordInvalid' | transloco }}
            </div>
          </div>

          <!-- Grade -->
          <div class="field-group">
            <label for="grade">{{ 'gradeAL' | transloco }} <span class="req">*</span></label>
            <select id="grade" formControlName="grade" [class.invalid]="isInvalid('grade')">
              <option [ngValue]="null">{{ 'selectGrade' | transloco }}</option>
              <option [ngValue]="12">{{ 'grade12' | transloco }}</option>
              <option [ngValue]="13">{{ 'grade13' | transloco }}</option>
            </select>
            <div *ngIf="isInvalid('grade')" class="error-msg">
              {{ 'gradeInvalid' | transloco }}
            </div>
          </div>

          <!-- Medium -->
          <div class="field-group">
            <label for="medium">{{ 'instructionMedium' | transloco }} <span class="req">*</span></label>
            <select id="medium" formControlName="medium" [class.invalid]="isInvalid('medium')">
              <option value="">{{ 'selectMedium' | transloco }}</option>
              <option value="Tamil">{{ 'tamil' | transloco }}</option>
              <option value="Sinhala">{{ 'sinhala' | transloco }}</option>
              <option value="English">{{ 'english' | transloco }}</option>
            </select>
            <div *ngIf="isInvalid('medium')" class="error-msg">
              {{ 'mediumInvalid' | transloco }}
            </div>
          </div>

          <!-- Stream Selection -->
          <div class="field-group">
            <label for="streamId">{{ 'studyStream' | transloco }} <span class="req">*</span></label>
            <select id="streamId" formControlName="streamId" [class.invalid]="isInvalid('streamId')">
              <option value="">{{ 'selectStream' | transloco }}</option>
              <option [value]="bioStreamId">{{ 'biologyStream' | transloco }}</option>
              <option [value]="mathsStreamId">{{ 'mathsStream' | transloco }}</option>
            </select>
            <div *ngIf="isInvalid('streamId')" class="error-msg">
              {{ 'streamInvalid' | transloco }}
            </div>
          </div>

          <!-- School (Optional) -->
          <div class="field-group">
            <label for="school">{{ 'school' | transloco }} <span class="opt">{{ 'optional' | transloco }}</span></label>
            <input id="school" type="text" formControlName="school" [placeholder]="'schoolExample' | transloco">
          </div>

          <!-- District (Optional) -->
          <div class="field-group">
            <label for="district">{{ 'district' | transloco }} <span class="opt">{{ 'optional' | transloco }}</span></label>
            <select id="district" formControlName="district">
              <option value="">{{ 'selectDistrict' | transloco }}</option>
              <option *ngFor="let d of districts" [value]="d">{{ d }}</option>
            </select>
          </div>

          <!-- Terms Consent Checkbox -->
          <div class="consent-group">
            <label class="checkbox-label">
              <input type="checkbox" formControlName="termsConsent">
              <span>{{ 'terms' | transloco }}</span>
            </label>
            <div *ngIf="isInvalid('termsConsent')" class="error-msg">
              {{ 'termsRequired' | transloco }}
            </div>
          </div>

          <!-- Submission Feedback Alert -->
          <div *ngIf="serverError" class="alert-box alert-error">
            {{ serverError }}
          </div>

          <div class="submit-action">
            <button 
              type="submit" 
              class="btn-submit" 
              [disabled]="registerForm.invalid || isSubmitting">
              <span *ngIf="!isSubmitting">{{ 'completeRegistration' | transloco }}</span>
              <span *ngIf="isSubmitting">{{ 'creatingAccount' | transloco }}</span>
            </button>
          </div>

          <div class="footer-note">
            <span>{{ 'alreadyRegistered' | transloco }}</span>
            <button type="button" class="link-btn" (click)="goToLogin()">{{ 'signIn' | transloco }}</button>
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
      max-width: 640px;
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
      margin-bottom: 28px;
    }
    .brand-logo {
      width: 80px;
      height: 80px;
      object-fit: contain;
      margin-bottom: 8px;
    }
    .title {
      font-size: 24px;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 6px;
    }
    .subtitle {
      font-size: 14px;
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
    label {
      font-size: 13px;
      font-weight: 600;
      color: #334155;
    }
    .req { color: #ef4444; }
    .opt { color: #94a3b8; font-weight: 400; font-size: 12px; }
    input[type="text"], input[type="email"], input[type="password"], select {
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
    input:focus, select:focus {
      outline: none;
      border-color: #4F46E5;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }
    input.invalid, select.invalid {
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
    .consent-group {
      margin-top: 4px;
    }
    .checkbox-label {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 13px;
      color: #475569;
      cursor: pointer;
      line-height: 1.4;
    }
    .checkbox-label input {
      margin-top: 2px;
    }
    .alert-box {
      padding: 12px 14px;
      border-radius: 8px;
      font-size: 13px;
    }
    .alert-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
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
export class StudentRegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly bioStreamId = '44444444-4444-4444-4444-444444444444';
  readonly mathsStreamId = '55555555-5555-5555-5555-555555555555';

  readonly districts = [
    'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha',
    'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala',
    'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa',
    'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya'
  ];

  showPassword = false;
  isSubmitting = false;
  serverError: string | null = null;

  registerForm: FormGroup = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, passwordComplexityValidator]],
    grade: [null, [Validators.required]],
    medium: ['', [Validators.required]],
    streamId: ['', [Validators.required]],
    school: [''],
    district: [''],
    termsConsent: [false, [Validators.requiredTrue]]
  });

  isInvalid(controlName: string): boolean {
    const control = this.registerForm.get(controlName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.serverError = null;

    const val = this.registerForm.value;
    const payload: RegisterStudentPayload = {
      fullName: val.fullName.trim(),
      email: val.email.trim(),
      password: val.password,
      grade: Number(val.grade),
      medium: val.medium,
      streamId: val.streamId,
      school: val.school?.trim() || undefined,
      district: val.district || undefined
    };

    this.authService.registerStudent(payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/student/verify-email'], {
          queryParams: { email: payload.email }
        });
      },
      error: (err) => {
        this.isSubmitting = false;
        this.serverError = err.error?.error || err.error?.message || 'Registration failed. Please check inputs and try again.';
      }
    });
  }

  goToLogin(): void {
    this.router.navigate(['/student/login']);
  }
}
