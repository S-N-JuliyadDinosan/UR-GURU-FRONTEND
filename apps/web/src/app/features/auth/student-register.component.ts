import { TranslocoPipe } from '@jsverse/transloco';
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, RegisterStudentPayload } from '@ur/core/auth/auth.service';
import { StudentRegistrationControlMeta, StudentRegistrationDraftService } from './student-registration-draft.service';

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
      <div class="register-layout">
        <!-- Left Panel: UR GURU Brand & Student Illustration (~38%) -->
        <aside class="brand-panel">
          <div class="brand-copy">
            <p class="brand-kicker">LEARN WITH CONFIDENCE</p>
            <h2 class="brand-heading">Your learning<br>journey starts here.</h2>
            <p class="brand-subtext">Find the right teachers, build your skills, and reach your A/L goals.</p>
          </div>

          <div class="brand-visual">
            <img
              src="assets/student-register-hero.png"
              alt="Sri Lankan A/L student holding books and a graduation cap"
              class="student-cutout">
          </div>

          <p class="brand-footer">Built for the Sri Lankan curriculum</p>
        </aside>

        <!-- Right Panel: White Registration Form (~62%) -->
        <section class="form-panel">
          <div class="top-bar">
            <span class="top-prompt">Already have an account?</span>
            <button type="button" class="top-signin" (click)="goToLogin()">Sign in</button>
          </div>

          <div class="form-shell">
            <div class="header-area">
              <h1 class="title">Student registration</h1>
            </div>

            <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="form-content">
              <!-- Section 1: Your details -->
              <div class="section-bar">
                <span class="section-num">01</span>
                <span>Your details</span>
              </div>

              <!-- Full Name and Email Address in one row -->
              <div class="two-col-grid">
                <!-- Full Name -->
                <div class="field-group">
                  <label for="fullName">Full name</label>
                  <div class="input-box" [class.invalid]="isInvalid('fullName')">
                    <input
                      id="fullName"
                      type="text"
                      formControlName="fullName"
                      placeholder="Your full name">
                  </div>
                  <div *ngIf="isInvalid('fullName')" class="error-msg">
                    {{ 'nameRequired' | transloco }}
                  </div>
                </div>

                <!-- Email -->
                <div class="field-group">
                  <label for="email">Email address</label>
                  <div class="input-box" [class.invalid]="isInvalid('email')">
                    <input
                      id="email"
                      type="email"
                      formControlName="email"
                      placeholder="Your email">
                  </div>
                  <div *ngIf="isInvalid('email')" class="error-msg">
                    {{ 'emailInvalid' | transloco }}
                  </div>
                </div>
              </div>

              <!-- Password -->
              <div class="field-group half-width">
                <label for="password">Password</label>
                <div class="input-box" [class.invalid]="isInvalid('password')">
                  <input
                    id="password"
                    [type]="showPassword ? 'text' : 'password'"
                    formControlName="password"
                    placeholder="Create a password">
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

              <!-- Section 2: Learning preferences -->
              <div class="section-bar">
                <span class="section-num">02</span>
                <span>Learning preferences</span>
              </div>

              <!-- Level (Default GCE A/L), Medium, Stream in 3-column row -->
              <div class="three-col-grid">
                <!-- Default Level: GCE A/L (Static Non-Clickable Display) -->
                <div class="field-group">
                  <span id="academicLevelLabel" class="static-field-label">Academic level</span>
                  <div class="input-box readonly-box" role="textbox" aria-labelledby="academicLevelLabel" aria-readonly="true">
                    <span class="static-level-value">GCE A/L</span>
                  </div>
                </div>

                <!-- Medium -->
                <div class="field-group">
                  <label for="medium">Medium</label>
                  <div class="input-box select-box" [class.invalid]="isInvalid('medium')">
                    <select id="medium" formControlName="medium">
                      <option value="">Medium</option>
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
                  <label for="streamId">Study stream</label>
                  <div class="input-box select-box" [class.invalid]="isInvalid('streamId')">
                    <select id="streamId" formControlName="streamId">
                      <option value="">Stream</option>
                      <option [value]="bioStreamId">{{ 'biologyStream' | transloco }}</option>
                      <option [value]="mathsStreamId">{{ 'mathsStream' | transloco }}</option>
                    </select>
                  </div>
                  <div *ngIf="isInvalid('streamId')" class="error-msg">
                    {{ 'streamInvalid' | transloco }}
                  </div>
                </div>
              </div>

              <!-- School and District (Required) -->
              <div class="two-col-grid">
                <div class="field-group">
                  <label for="school">School</label>
                  <div class="input-box" [class.invalid]="isInvalid('school')">
                    <input id="school" type="text" formControlName="school" placeholder="Your school">
                  </div>
                  <div *ngIf="isInvalid('school')" class="error-msg">
                    School is required.
                  </div>
                </div>

                <div class="field-group">
                  <label for="district">District</label>
                  <div class="input-box select-box" [class.invalid]="isInvalid('district')">
                    <select id="district" formControlName="district">
                      <option value="">District</option>
                      <option *ngFor="let d of districts" [value]="d">{{ d }}</option>
                    </select>
                  </div>
                  <div *ngIf="isInvalid('district')" class="error-msg">
                    Please select your district.
                  </div>
                </div>
              </div>

              <!-- Terms Consent Checkbox -->
              <div class="consent-group" #consentRow tabindex="-1">
                <div class="consent-row" [class.invalid]="isInvalid('termsConsent')">
                  <input
                    #termsCheckbox
                    id="termsConsent"
                    type="checkbox"
                    formControlName="termsConsent"
                    [attr.aria-describedby]="isInvalid('termsConsent') ? 'termsConsentError guardianConsentNote' : 'guardianConsentNote'">
                  <div class="consent-copy">
                    <label for="termsConsent" class="consent-lead">I agree to the </label>
                    <a
                      href="/student/register/terms"
                      class="policy-link"
                      (click)="openTerms($event)">Terms of Service</a>
                    <span> and </span>
                    <a
                      href="/student/register/terms#privacy"
                      class="policy-link"
                      (click)="openPrivacy($event)">Privacy Policy</a><span>. </span>
                    <span id="guardianConsentNote" class="guardian-note">Guardian consent applies separately for eligible minors.</span>
                  </div>
                </div>
                <div *ngIf="isInvalid('termsConsent')" id="termsConsentError" class="error-msg" role="alert">
                  {{ 'termsRequired' | transloco }}
                </div>
              </div>

              <!-- Submission Feedback Alert -->
              <div *ngIf="serverError" class="alert-box alert-error" role="alert">
                {{ serverError }}
              </div>

              <!-- Create Account Full-Width Dark Blue Button -->
              <div class="submit-action">
                <button
                  type="submit"
                  class="btn-submit"
                  [disabled]="isSubmitting">
                  <span *ngIf="!isSubmitting">Create account →</span>
                  <span *ngIf="isSubmitting">{{ 'creatingAccount' | transloco }}</span>
                </button>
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

    .register-page {
      width: 100%;
      min-height: 100dvh;
      margin: 0;
      padding: 0;
      background: #ffffff;
      box-sizing: border-box;
      overflow-x: hidden;
      font-family: Inter, system-ui, -apple-system, sans-serif;
    }

    .register-layout {
      display: grid;
      grid-template-columns: 38% 62%;
      min-height: 100dvh;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
    }

    /* Left Brand & Illustration Panel (~38%) */
    .brand-panel {
      position: relative;
      display: flex;
      flex-direction: column;
      padding: clamp(28px, 5dvh, 48px) clamp(24px, 3vw, 44px) 0;
      background: linear-gradient(165deg, #0b51df 0%, #0d47c2 52%, #08329e 100%);
      color: #ffffff;
      overflow: hidden;
      box-sizing: border-box;
    }

    .brand-panel::before {
      content: '';
      position: absolute;
      left: 54%;
      bottom: 6%;
      width: 420px;
      height: 420px;
      transform: translateX(-50%);
      background: radial-gradient(circle, rgba(96, 165, 250, 0.24) 0%, transparent 70%);
      pointer-events: none;
    }

    .brand-copy {
      position: relative;
      z-index: 2;
      margin-bottom: 8px;
    }

    .brand-kicker {
      margin: 0 0 14px;
      font-size: clamp(12px, 0.9vw, 13.5px);
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.88);
    }

    .brand-heading {
      margin: 0 0 16px;
      font-size: clamp(2.1rem, 3.2vw, 2.85rem);
      font-weight: 850;
      line-height: 1.08;
      letter-spacing: -0.025em;
      color: #ffffff;
    }

    .brand-subtext {
      margin: 0;
      max-width: 34ch;
      font-size: clamp(0.95rem, 1.2vw, 1.125rem);
      line-height: 1.5;
      color: rgba(255, 255, 255, 0.88);
    }

    .brand-visual {
      position: relative;
      z-index: 1;
      margin-top: auto;
      padding-top: 8px;
      padding-left: 0;
      display: flex;
      justify-content: center;
      align-items: flex-end;
    }

    .student-cutout {
      position: relative;
      z-index: 1;
      display: block;
      width: auto;
      max-width: min(100%, 540px);
      max-height: clamp(340px, 60dvh, 560px);
      height: auto;
      object-fit: contain;
    }

    .brand-footer {
      position: absolute;
      left: clamp(20px, 2.4vw, 36px);
      bottom: 14px;
      z-index: 3;
      margin: 0;
      padding: 4px 10px 4px 0;
      font-size: 12px;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.95);
      text-shadow: 0 1px 6px rgba(8, 34, 108, 0.85);
    }

    /* Right White Registration Form Panel (~62%) */
    .form-panel {
      background: #ffffff;
      display: flex;
      flex-direction: column;
      min-width: 0;
      padding: clamp(18px, 3dvh, 28px) clamp(28px, 4.5vw, 60px) clamp(24px, 3.5dvh, 36px);
      box-sizing: border-box;
    }

    .top-bar {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 6px;
      margin-bottom: clamp(14px, 2.5dvh, 24px);
      font-size: 13.5px;
    }

    .top-prompt {
      color: #64748b;
    }

    .top-signin {
      background: none;
      border: none;
      padding: 4px 2px;
      color: #1d4ed8;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
    }

    .top-signin:hover {
      text-decoration: underline;
    }

    .form-shell {
      width: 100%;
      max-width: 900px;
      margin: clamp(8px, 2dvh, 24px) 0 auto;
      align-self: flex-start;
      display: flex;
      flex-direction: column;
    }

    .header-area {
      text-align: left;
      margin-bottom: clamp(10px, 1.5dvh, 16px);
    }

    .title {
      font-size: clamp(1.65rem, 2.2vw, 2rem);
      font-weight: 850;
      color: #0b1940;
      margin: 0 0 6px;
      letter-spacing: -0.025em;
      line-height: 1.15;
    }

    .subtitle {
      font-size: 14px;
      color: #64748b;
      margin: 0;
      line-height: 1.45;
    }

    .form-content {
      display: flex;
      flex-direction: column;
      gap: 14px;
      width: 100%;
    }

    /* Restrained numbered section header with thin blue divider */
    .section-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      box-sizing: border-box;
      padding-bottom: 7px;
      margin-top: 4px;
      border-bottom: 1.5px solid #dbeafe;
      color: #1d4ed8;
      font-size: 13.5px;
      font-weight: 750;
    }

    .section-num {
      font-weight: 800;
      letter-spacing: 0.02em;
    }

    /* Multi-column grid rows */
    .two-col-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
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
      gap: 5px;
      min-width: 0;
    }

    label,
    .static-field-label {
      font-size: 13px;
      font-weight: 650;
      color: #1e293b;
      line-height: 1.25;
    }

    .three-col-grid label,
    .three-col-grid .static-field-label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .req { color: #ef4444; }
    .opt { color: #94a3b8; font-weight: 450; font-size: 12.5px; }

    /* Light blue rounded inputs */
    .input-box {
      position: relative;
      display: flex;
      align-items: center;
      background: #f1f6fd;
      border: 1.5px solid #e2ecfb;
      border-radius: 10px;
      transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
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

    .readonly-box {
      background: #e8f1fd;
      border-color: #cfe0f5;
      pointer-events: none;
      user-select: none;
      cursor: default;
    }

    .readonly-box:focus-within {
      background: #e8f1fd;
      border-color: #cfe0f5;
      box-shadow: none;
    }

    .static-level-value {
      flex: 1;
      min-width: 0;
      padding: 12px 14px;
      font-size: 13.5px;
      font-weight: 600;
      color: #1e3a8a;
      box-sizing: border-box;
      line-height: 1.35;
    }

    .lead-icon {
      width: 17px;
      height: 17px;
      color: #64748b;
      margin-left: 12px;
      flex-shrink: 0;
      pointer-events: none;
    }

    .input-box input,
    .input-box select {
      flex: 1;
      min-width: 0;
      border: none;
      background: transparent;
      padding: 12px 14px;
      font-size: 13.5px;
      color: #0f172a;
      box-sizing: border-box;
      outline: none;
      width: 100%;
      font-family: inherit;
    }

    .input-box input::placeholder {
      color: #94a3b8;
      font-size: 13px;
    }

    .select-box select {
      appearance: none;
      -webkit-appearance: none;
      cursor: pointer;
      padding-right: 30px;
    }

    .select-box::after {
      content: '';
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-left: 4.5px solid transparent;
      border-right: 4.5px solid transparent;
      border-top: 5.5px solid #64748b;
      pointer-events: none;
    }

    .toggle-pwd {
      background: transparent;
      border: none;
      padding: 0 12px;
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
      width: 18px;
      height: 18px;
    }

    .error-msg {
      font-size: 11.5px;
      color: #dc2626;
      line-height: 1.25;
    }

    .consent-group {
      margin-top: 2px;
      outline: none;
    }

    .consent-row {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      padding: 6px 8px;
      margin: -6px -8px;
      border-radius: 8px;
      border: 1px solid transparent;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .consent-row:focus-within {
      background: #f8fbff;
      border-color: #bfdbfe;
    }

    .consent-row.invalid {
      background: #fef2f2;
      border-color: #fecaca;
    }

    .consent-row input[type="checkbox"] {
      margin-top: 2px;
      cursor: pointer;
      width: 16px;
      height: 16px;
      flex-shrink: 0;
      accent-color: #1d4ed8;
    }

    .consent-row input[type="checkbox"]:focus-visible,
    .policy-link:focus-visible {
      outline: 2px solid #2563eb;
      outline-offset: 2px;
      border-radius: 3px;
    }

    .consent-copy {
      font-size: 12.8px;
      color: #475569;
      line-height: 1.45;
      font-weight: 450;
    }

    .consent-lead {
      display: inline;
      font-size: inherit;
      font-weight: inherit;
      color: inherit;
      cursor: pointer;
    }

    .policy-link {
      color: #1d4ed8;
      font-weight: 700;
      text-decoration: underline;
      text-underline-offset: 2px;
      cursor: pointer;
    }

    .policy-link:hover {
      color: #1e40af;
    }

    .guardian-note {
      color: #334155;
      font-weight: 500;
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

    .submit-action {
      margin-top: 4px;
    }

    /* Full-width dark blue Create account button */
    .btn-submit {
      width: 100%;
      min-height: 48px;
      padding: 12px 18px;
      border-radius: 10px;
      background: #0b4fd8;
      color: #ffffff;
      font-size: 14.5px;
      font-weight: 700;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(11, 79, 216, 0.22);
      transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
      letter-spacing: 0.1px;
    }

    .btn-submit:hover:not(:disabled) {
      background: #0941b5;
      box-shadow: 0 6px 18px rgba(11, 79, 216, 0.3);
      transform: translateY(-1px);
    }

    .btn-submit:disabled {
      background: #93c5fd;
      cursor: not-allowed;
      box-shadow: none;
      transform: none;
    }

    /* Tablet & Stacked Layout */
    @media (max-width: 960px) {
      .register-layout {
        grid-template-columns: minmax(0, 1fr);
      }

      .brand-panel {
        min-width: 0;
        max-width: 100%;
        padding: 24px 20px 20px;
      }

      .brand-copy {
        margin-bottom: 0;
      }

      .brand-visual,
      .brand-footer {
        display: none;
      }

      .form-panel {
        min-width: 0;
        max-width: 100%;
        padding: 24px 20px 36px;
      }

      .form-shell {
        margin: 0 auto;
      }
    }

    /* Mobile */
    @media (max-width: 640px) {
      .two-col-grid,
      .three-col-grid {
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
      }

      .half-width {
        width: 100%;
      }

      .three-col-grid label,
      .three-col-grid .static-field-label {
        white-space: normal;
      }

      .top-bar {
        flex-wrap: wrap;
      }

      .form-panel {
        padding: 20px 16px 32px;
      }

      .input-box input,
      .input-box select {
        font-size: 14.5px;
      }
    }
  `]
})
export class StudentRegisterComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly draftService = inject(StudentRegistrationDraftService);

  @ViewChild('termsCheckbox') termsCheckbox?: ElementRef<HTMLInputElement>;
  @ViewChild('consentRow') consentRow?: ElementRef<HTMLElement>;

  private clearDraftOnDestroy = false;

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
    fullName: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/.*\S.*/)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, passwordComplexityValidator]],
    grade: [12, [Validators.required]],
    medium: ['', [Validators.required]],
    streamId: ['', [Validators.required]],
    school: ['', [Validators.required, Validators.pattern(/.*\S.*/)]],
    district: ['', [Validators.required]],
    termsConsent: [false, [Validators.requiredTrue]]
  });

  ngOnInit(): void {
    const saved = this.draftService.getSnapshot();
    if (saved) {
      this.registerForm.patchValue(saved.values, { emitEvent: false });
      for (const [name, meta] of Object.entries(saved.controls)) {
        const ctrl = this.registerForm.get(name);
        if (!ctrl) continue;
        if (meta.dirty) {
          ctrl.markAsDirty({ onlySelf: true });
        } else {
          ctrl.markAsPristine({ onlySelf: true });
        }
        if (meta.touched) {
          ctrl.markAsTouched({ onlySelf: true });
        } else {
          ctrl.markAsUntouched({ onlySelf: true });
        }
        ctrl.updateValueAndValidity({ onlySelf: true, emitEvent: false });
      }
    }

    if (this.draftService.consumePendingTermsAcceptance()) {
      const consentCtrl = this.registerForm.get('termsConsent');
      consentCtrl?.setValue(true);
      consentCtrl?.markAsDirty({ onlySelf: true });
      consentCtrl?.markAsUntouched({ onlySelf: true });
      consentCtrl?.updateValueAndValidity({ onlySelf: true });
    }
  }

  ngAfterViewInit(): void {
    if (this.draftService.consumeFocusConsentOnReturn()) {
      const consentCtrl = this.registerForm.get('termsConsent');
      consentCtrl?.setValue(true);
      consentCtrl?.markAsDirty({ onlySelf: true });
      consentCtrl?.markAsUntouched({ onlySelf: true });
      consentCtrl?.updateValueAndValidity({ onlySelf: true });
      const target = this.termsCheckbox?.nativeElement ?? this.consentRow?.nativeElement;
      target?.focus();
      queueMicrotask(() => target?.focus());
    }
  }

  ngOnDestroy(): void {
    if (this.clearDraftOnDestroy) {
      this.draftService.clear();
      return;
    }
    this.saveDraft();
  }

  saveDraft(): void {
    const raw = this.registerForm.getRawValue();
    const controls: Record<string, StudentRegistrationControlMeta> = {};
    for (const [name, ctrl] of Object.entries(this.registerForm.controls)) {
      controls[name] = {
        dirty: ctrl.dirty,
        touched: ctrl.touched
      };
    }
    this.draftService.saveSnapshot({
      values: {
        fullName: raw.fullName ?? '',
        email: raw.email ?? '',
        password: raw.password ?? '',
        grade: raw.grade ?? 12,
        medium: raw.medium ?? '',
        streamId: raw.streamId ?? '',
        school: raw.school ?? '',
        district: raw.district ?? '',
        termsConsent: !!raw.termsConsent
      },
      controls
    });
  }

  openTerms(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.saveDraft();
    void this.router.navigate(['/student/register/terms']);
  }

  openPrivacy(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.saveDraft();
    void this.router.navigate(['/student/register/terms'], { fragment: 'privacy' });
  }

  isInvalid(controlName: string): boolean {
    const control = this.registerForm.get(controlName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit(): void {
    if (this.isSubmitting) {
      return;
    }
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
      grade: Number(val.grade) || 12,
      medium: val.medium,
      streamId: val.streamId,
      school: val.school.trim(),
      district: val.district
    };

    this.authService.registerStudent(payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.clearDraftOnDestroy = true;
        this.draftService.clear();
        void this.router.navigate(['/student/verify-email'], {
          queryParams: { email: payload.email }
        });
      },
      error: (err) => {
        this.isSubmitting = false;
        this.serverError = err.error?.error || err.error?.detail || err.error?.message || 'Registration failed. Please check inputs and try again.';
      }
    });
  }

  goToLogin(): void {
    this.clearDraftOnDestroy = true;
    this.draftService.clear();
    this.router.navigate(['/student/login']);
  }
}
