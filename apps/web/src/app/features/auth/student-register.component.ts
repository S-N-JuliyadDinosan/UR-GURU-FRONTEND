import { TranslocoPipe } from '@jsverse/transloco';
import { Component, HostListener, inject } from '@angular/core';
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
    <main class="register-page">
      <div class="register-viewport">
        <!-- Left Panel: White Registration Form (approx 62%) -->
        <section class="form-panel" [style.transform]="cardTransform" [style.minHeight.px]="cardMinHeight" [style.maxHeight.px]="cardMaxHeight">
          <div class="form-shell">
            <div class="header-area">
              <img src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" class="brand-logo">
              <h1 class="title">{{ 'registerTitle' | transloco }}</h1>
              <p class="subtitle">{{ 'registerHint' | transloco }}</p>
            </div>

            <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="form-content">
              <!-- Section 1: Personal Details -->
              <div class="section-bar">
                <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>Personal Details</span>
              </div>

              <!-- Full Name and Email Address in one row -->
              <div class="two-col-grid">
                <!-- Full Name -->
                <div class="field-group">
                  <label for="fullName">{{ 'fullName' | transloco }} <span class="req">*</span></label>
                  <div class="input-box" [class.invalid]="isInvalid('fullName')">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    <input 
                      id="fullName" 
                      type="text" 
                      formControlName="fullName" 
                      [placeholder]="'fullNamePlaceholder' | transloco">
                  </div>
                  <div *ngIf="isInvalid('fullName')" class="error-msg">
                    {{ 'nameRequired' | transloco }}
                  </div>
                </div>

                <!-- Email -->
                <div class="field-group">
                  <label for="email">{{ 'email' | transloco }} <span class="req">*</span></label>
                  <div class="input-box" [class.invalid]="isInvalid('email')">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                      <polyline points="22,6 12,13 2,6"></polyline>
                    </svg>
                    <input 
                      id="email" 
                      type="email" 
                      formControlName="email" 
                      [placeholder]="'emailPlaceholder' | transloco">
                  </div>
                  <div *ngIf="isInvalid('email')" class="error-msg">
                    {{ 'emailInvalid' | transloco }}
                  </div>
                </div>
              </div>

              <!-- Password -->
              <div class="field-group half-width">
                <label for="password">{{ 'password' | transloco }} <span class="req">*</span></label>
                <div class="input-box" [class.invalid]="isInvalid('password')">
                  <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                  <input 
                    id="password" 
                    [type]="showPassword ? 'text' : 'password'" 
                    formControlName="password" 
                    [placeholder]="'passwordRule' | transloco">
                  <button type="button" class="toggle-pwd" (click)="showPassword = !showPassword" [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'">
                    <svg *ngIf="!showPassword" class="eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                    <svg *ngIf="showPassword" class="eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  </button>
                </div>
                <div *ngIf="isInvalid('password')" class="error-msg">
                  {{ 'passwordInvalid' | transloco }}
                </div>
              </div>

              <!-- Section 2: Academic Details -->
              <div class="section-bar">
                <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
                  <path d="M6 12v5c3 3 9 3 12 0v-5"></path>
                </svg>
                <span>Academic Details</span>
              </div>

              <!-- Grade, Medium, Stream in 3-column row -->
              <div class="three-col-grid">
                <!-- Grade -->
                <div class="field-group">
                  <label for="grade">{{ 'gradeAL' | transloco }} <span class="req">*</span></label>
                  <div class="input-box select-box" [class.invalid]="isInvalid('grade')">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
                      <path d="M6 12v5c3 3 9 3 12 0v-5"></path>
                    </svg>
                    <select id="grade" formControlName="grade">
                      <option [ngValue]="null">Select your grade</option>
                      <option [ngValue]="12">{{ 'grade12' | transloco }}</option>
                      <option [ngValue]="13">{{ 'grade13' | transloco }}</option>
                    </select>
                  </div>
                  <div *ngIf="isInvalid('grade')" class="error-msg">
                    {{ 'gradeInvalid' | transloco }}
                  </div>
                </div>

                <!-- Medium -->
                <div class="field-group">
                  <label for="medium">{{ 'instructionMedium' | transloco }} <span class="req">*</span></label>
                  <div class="input-box select-box" [class.invalid]="isInvalid('medium')">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
                      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
                    </svg>
                    <select id="medium" formControlName="medium">
                      <option value="">Select your medium</option>
                      <option value="Tamil">{{ 'tamil' | transloco }}</option>
                      <option value="Sinhala">{{ 'sinhala' | transloco }}</option>
                      <option value="English">{{ 'english' | transloco }}</option>
                    </select>
                  </div>
                  <div *ngIf="isInvalid('medium')" class="error-msg">
                    {{ 'mediumInvalid' | transloco }}
                  </div>
                </div>

                <!-- Stream Selection -->
                <div class="field-group">
                  <label for="streamId">{{ 'studyStream' | transloco }} <span class="req">*</span></label>
                  <div class="input-box select-box" [class.invalid]="isInvalid('streamId')">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                      <polyline points="2 17 12 22 22 17"></polyline>
                      <polyline points="2 12 12 17 22 12"></polyline>
                    </svg>
                    <select id="streamId" formControlName="streamId">
                      <option value="">Select your stream</option>
                      <option [value]="bioStreamId">{{ 'biologyStream' | transloco }}</option>
                      <option [value]="mathsStreamId">{{ 'mathsStream' | transloco }}</option>
                    </select>
                  </div>
                  <div *ngIf="isInvalid('streamId')" class="error-msg">
                    {{ 'streamInvalid' | transloco }}
                  </div>
                </div>
              </div>

              <!-- School (Optional) and District (Optional) -->
              <div class="two-col-grid">
                <div class="field-group">
                  <label for="school">{{ 'school' | transloco }} <span class="opt">(optional)</span></label>
                  <div class="input-box">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M3 21h18"></path>
                      <path d="M5 21V7l8-4v18"></path>
                      <path d="M19 21V11l-6-4"></path>
                      <path d="M9 9h1"></path>
                      <path d="M9 13h1"></path>
                      <path d="M9 17h1"></path>
                    </svg>
                    <input id="school" type="text" formControlName="school" [placeholder]="'schoolExample' | transloco">
                  </div>
                </div>

                <div class="field-group">
                  <label for="district">{{ 'district' | transloco }} <span class="opt">(optional)</span></label>
                  <div class="input-box select-box">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                      <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                    <select id="district" formControlName="district">
                      <option value="">Select your district</option>
                      <option *ngFor="let d of districts" [value]="d">{{ d }}</option>
                    </select>
                  </div>
                </div>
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

              <!-- Create Account Full-Width Blue Gradient Button -->
              <div class="submit-action">
                <button 
                  type="submit" 
                  class="btn-submit" 
                  [disabled]="registerForm.invalid || isSubmitting">
                  <span *ngIf="!isSubmitting">Create Account</span>
                  <span *ngIf="isSubmitting">{{ 'creatingAccount' | transloco }}</span>
                </button>
              </div>

              <!-- Already have an account? Sign In -->
              <div class="footer-note">
                <span>Already have an account?</span>
                <button type="button" class="link-btn" (click)="goToLogin()">Sign In</button>
              </div>
            </form>
          </div>
        </section>

        <!-- Right Panel: Blue Illustration Panel with Curved Gold Divider -->
        <section class="illustration-panel" aria-hidden="true">
          <!-- Artwork Image Container (clean artwork with cap, books, pen, leaves, stars) -->
          <div class="artwork-wrapper">
            <img 
              src="assets/registration/student-registration-artwork.png" 
              alt="Student registration illustration with graduation cap and books" 
              class="registration-artwork">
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

    /* Full-screen artwork background; the real form card sits centered on top */
    .register-page {
      width: 100%;
      height: 100dvh;
      margin: 0;
      padding: 0;
      background: #e6f0ff;
      box-sizing: border-box;
      overflow: hidden;
    }

    .register-viewport {
      position: relative;
      width: 100%;
      height: 100dvh;
      overflow: hidden;
    }

    /* Real form card: fixed design size, scaled to match the artwork's card area on a single screen */
    .form-panel {
      position: absolute;
      left: 49.8%;
      top: 50%;
      width: 664px;
      min-height: 724px;
      transform: translate(-50%, -50%);
      transform-origin: center center;
      background: #ffffff;
      border-radius: 28px;
      box-shadow: 0 18px 50px rgba(30, 64, 175, 0.18);
      padding: 16px 32px 14px;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      overflow-y: auto;
      overflow-x: hidden;
      scrollbar-width: thin;
      z-index: 3;
    }

    .form-shell {
      width: 100%;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .header-area {
      text-align: center;
      margin-bottom: 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .brand-logo {
      height: 54px;
      width: auto;
      object-fit: contain;
      margin-bottom: 3px;
      display: block;
    }

    .title {
      font-size: 25px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 2px;
      letter-spacing: -0.4px;
      line-height: 1.15;
    }

    .subtitle {
      font-size: 13.5px;
      color: #64748b;
      margin: 0;
    }

    .form-content {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
    }

    /* Full-width pale-blue section bar with subtle gold accent */
    .section-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      box-sizing: border-box;
      padding: 6px 14px;
      background: #eff6ff;
      border: 1px solid #dbeafe;
      border-left: 4px solid #f59e0b;
      border-radius: 10px;
      color: #1d4ed8;
      font-size: 15px;
      font-weight: 700;
      margin-top: 2px;
    }

    .section-icon {
      width: 18px;
      height: 18px;
      stroke: #2563eb;
      flex-shrink: 0;
    }

    /* Multi-column grid rows */
    .two-col-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }

    .one-col-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 12px;
    }

    .half-width {
      width: calc(50% - 7px);
    }

    .three-col-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 12px;
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    label {
      font-size: 13.5px;
      font-weight: 600;
      color: #1e293b;
      line-height: 1.25;
    }

    .three-col-grid label {
      font-size: 13px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .req { color: #ef4444; }
    .opt { color: #94a3b8; font-weight: 400; font-size: 13px; }

    /* Pale-blue rounded inputs with leading icons */
    .input-box {
      position: relative;
      display: flex;
      align-items: center;
      background: #f0f6ff;
      border: 1.5px solid #dbe7f6;
      border-radius: 10px;
      transition: all 0.2s ease;
      overflow: hidden;
    }

    .input-box:focus-within {
      background: #ffffff;
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
    }

    .input-box.invalid {
      border-color: #ef4444;
      background: #fef2f2;
    }

    .lead-icon {
      width: 19px;
      height: 19px;
      color: #64748b;
      margin-left: 14px;
      flex-shrink: 0;
      pointer-events: none;
    }

    .input-box input,
    .input-box select {
      flex: 1;
      border: none;
      background: transparent;
      padding: 9px 10px 9px 8px;
      font-size: 14px;
      color: #0f172a;
      box-sizing: border-box;
      outline: none;
      width: 100%;
      font-family: inherit;
    }

    .input-box input::placeholder {
      color: #94a3b8;
      font-size: 13.5px;
    }

    .select-box select {
      appearance: none;
      -webkit-appearance: none;
      cursor: pointer;
      padding-right: 32px;
    }

    .select-box::after {
      content: '';
      position: absolute;
      right: 14px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-left: 5px solid transparent;
      border-right: 5px solid transparent;
      border-top: 6px solid #64748b;
      pointer-events: none;
    }

    .toggle-pwd {
      background: transparent;
      border: none;
      padding: 0 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: #64748b;
    }

    .toggle-pwd:hover {
      color: #1e293b;
    }

    .eye-icon {
      width: 19px;
      height: 19px;
    }

    .error-msg {
      font-size: 11.5px;
      color: #dc2626;
      line-height: 1.2;
      margin-top: 1px;
    }

    .consent-group {
      margin-top: 1px;
    }

    .checkbox-label {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 12.5px;
      color: #475569;
      cursor: pointer;
      line-height: 1.35;
    }

    .checkbox-label input {
      margin-top: 2px;
      cursor: pointer;
      width: 15px;
      height: 15px;
    }

    .alert-box {
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 13px;
    }

    .alert-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
    }

    .submit-action {
      margin-top: 2px;
    }

    /* Full-width blue gradient Create Account button */
    .btn-submit {
      width: 100%;
      padding: 11px;
      border-radius: 10px;
      background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #1e40af 100%);
      color: #ffffff;
      font-size: 15.5px;
      font-weight: 700;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(29, 78, 216, 0.28);
      transition: all 0.2s ease;
      letter-spacing: 0.2px;
    }

    .btn-submit:hover:not(:disabled) {
      background: linear-gradient(135deg, #1e40af 0%, #1d4ed8 50%, #172554 100%);
      box-shadow: 0 6px 20px rgba(29, 78, 216, 0.38);
      transform: translateY(-1px);
    }

    .btn-submit:disabled {
      background: #93c5fd;
      cursor: not-allowed;
      box-shadow: none;
      transform: none;
    }

    .footer-note {
      text-align: center;
      font-size: 13.5px;
      color: #475569;
      margin-top: 2px;
    }

    .link-btn {
      background: none;
      border: none;
      color: #1d4ed8;
      font-weight: 700;
      cursor: pointer;
      text-decoration: underline;
      margin-left: 5px;
      font-size: 13.5px;
    }

    /* Full-screen background artwork */
    .illustration-panel {
      position: absolute;
      inset: 0;
      width: 100%;
      background: #cfdcf2;
      overflow: hidden;
      z-index: 0;
    }

    .artwork-wrapper {
      width: 100%;
      height: 100%;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      box-sizing: border-box;
      overflow: hidden;
    }

    .artwork-wrapper::after {
      content: '';
      position: absolute;
      inset: 0;
      background: rgba(15, 35, 75, 0.08);
      pointer-events: none;
    }

    .registration-artwork {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center center;
      display: block;
      filter: brightness(0.88) contrast(1.02);
    }

    /* Responsiveness */
    @media (max-width: 860px) {
      .register-page,
      .register-viewport {
        height: auto;
        min-height: 100dvh;
        overflow: visible;
      }
      .illustration-panel {
        display: none;
      }
      .register-page {
        background: #ffffff;
      }
      .form-panel {
        position: static;
        transform: none !important;
        width: 100%;
        min-height: 100dvh !important;
        max-height: none !important;
        border-radius: 0;
        box-shadow: none;
        padding: 28px 20px;
        overflow: visible;
      }
    }

    @media (max-width: 640px) {
      .two-col-grid,
      .three-col-grid {
        grid-template-columns: 1fr;
        gap: 12px;
      }
      .half-width {
        width: 100%;
      }
      .title {
        font-size: 28px;
      }
      .subtitle {
        font-size: 15px;
      }
      .section-bar {
        font-size: 17px;
        padding: 8px 14px;
      }
      label {
        font-size: 14.5px;
      }
      .input-box input,
      .input-box select {
        font-size: 15px;
      }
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

  // Scales the fixed-size form card so it always covers the card area of the background artwork and fits in one screen.
  cardTransform = 'translate(-50%, -50%) scale(1)';
  cardMinHeight = 724;
  cardMaxHeight = 760;

  constructor() {
    this.updateCardScale();
  }

  @HostListener('window:resize')
  updateCardScale(): void {
    if (typeof window === 'undefined') return;
    const unit = Math.max(window.innerWidth / 100, window.innerHeight / 56.25);
    const scale = unit / 16;
    const availUnscaledHeight = Math.max(580, Math.floor((window.innerHeight - 20) / scale));
    this.cardMinHeight = Math.min(724, availUnscaledHeight);
    this.cardMaxHeight = availUnscaledHeight;
    this.cardTransform = `translate(-50%, -50%) scale(${scale.toFixed(4)})`;
  }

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
