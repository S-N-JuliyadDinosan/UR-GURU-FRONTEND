import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { teacherUiText } from '../../teacher-ui-text';
import { ApplicationStatusComponent } from '../../application-status.component';
import { SessionNoticeComponent } from '../../session-notice.component';
import { TeacherApplication } from '../../teacher-application.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { IdentityDocumentComponent } from '../../identity-document.component';
import { TutorDraftService } from '../../tutor-draft.service';
import { documentTypes } from '../../identity-document.model';
import { TeacherAuthService } from '../../teacher-auth.service';
import { teachingStreams } from '../../teaching-streams';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal, effect, DestroyRef, OnDestroy } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';

@Component({
  selector: 'ur-tutor-portal',
  standalone: true,
  imports: [
    TutorTextPipe,
    RouterLink,
    NgTemplateOutlet,
    IdentityDocumentComponent,
    ApplicationStatusComponent,
    SessionNoticeComponent,
  ],
  templateUrl: './tutor-portal.component.html',
  styleUrl: './tutor-portal.component.css',
})
export class TutorPortalComponent implements OnDestroy {
  private readonly uiLanguage = inject(LanguagePreference);
  protected readonly draft = inject(TutorDraftService);
  protected readonly authService = inject(TeacherAuthService);
  protected readonly application = inject(TeacherApplication);
  protected get documentTypes() {
    return documentTypes;
  }
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly settings = inject(APP_SETTINGS);
  protected readonly dashboardPreviewEnabled =
    this.settings.previewEnabled && !this.settings.production;
  private readonly queryParams = toSignal(inject(ActivatedRoute).queryParamMap, {
    requireSync: true,
  });
  loginEmail = signal('');
  loginPassword = signal('');
  emailTouched = signal(false);
  registerErrorMessage = signal<string | null>(null);

  private readonly destroyRef = inject(DestroyRef);
  constructor() {
    effect(() => this.authService.setVerificationEmail(this.draft.registration().email));
  }
  // OTP Verification state
  readonly otpDigits = signal<string[]>(['', '', '', '', '', '']);
  readonly resendCooldown = signal(0);
  private resendTimer: ReturnType<typeof setInterval> | null = null;

  readonly isOtpComplete = computed(() => {
    const digits = this.otpDigits();
    return digits.length === 6 && digits.every((d) => d.length === 1 && /^[0-9]$/.test(d));
  });

  readonly combinedOtp = computed(() => this.otpDigits().join(''));

  readonly registeredEmail = computed(() => {
    return this.draft.registration().email || '';
  });

  readonly isStepAllowed = computed(() => {
    const step = this.registrationStep();
    if (step < 4) return true;
    if (this.dashboardPreviewEnabled) return true;
    return this.authService.isVerifiedFor(this.registeredEmail());
  });

  private readonly registrationPages = [
    { route: 'register', heading: 'Tutor Registration' },
    { route: 'verify-contact', heading: 'Contact Verification' },
    { route: 'verify-otp', heading: 'OTP Verification' },
    { route: 'personal-information', heading: 'Personal Information' },
    { route: 'teaching-preferences', heading: 'Teaching Preferences' },
    { route: 'qualifications', heading: 'Qualifications & Teaching Experience' },
    { route: 'review-application', heading: 'Review Application' },
  ];
  protected readonly showingWelcome = computed(
    () => (this.queryParams().get('step') ?? 'welcome') === 'welcome',
  );
  private readonly verificationPages = [
    { route: 'verification-status', heading: 'Verification Status', back: 'review-application' },
    { route: 'submitted-documents', heading: 'Submitted Documents', back: 'verification-status' },
    {
      route: 'verification-feedback',
      heading: 'Verification Feedback',
      back: 'verification-status',
    },
    { route: 'resubmit-documents', heading: 'Resubmit Documents', back: 'verification-status' },
  ];
  protected readonly verificationPage = computed(() =>
    this.verificationPages.find(({ route }) => route === this.queryParams().get('step')),
  );
  protected readonly registrationStep = computed(
    () =>
      this.registrationPages.findIndex(({ route }) => route === this.queryParams().get('step')) + 1,
  );
  protected readonly registrationHeading = computed(
    () => this.registrationPages[this.registrationStep() - 1]?.heading,
  );
  protected readonly previousStep = computed(
    () =>
      this.verificationPage()?.back ??
      this.registrationPages[this.registrationStep() - 2]?.route ??
      'welcome',
  );
  protected readonly registrationSteps = [1, 2, 3, 4, 5, 6, 7];
  protected readonly languages = ['Tamil', 'English', 'Sinhala'];
  protected readonly selectedMedia = signal(this.draft.teachingMedia());
  protected toggleMedium(language: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.selectedMedia.update((values) =>
      checked ? [...new Set([...values, language])] : values.filter((value) => value !== language),
    );
  }
  protected get streamOptions() {
    return teachingStreams;
  }
  private readonly teachingStreamName = signal(this.draft.preferences().stream);
  protected readonly selectedTeachingStream = computed(() =>
    teachingStreams.find(({ name }) => name === this.teachingStreamName()),
  );
  protected readonly teachingSubjects = computed(() => {
    const stream = this.selectedTeachingStream();
    return stream?.subjects.map((name) => ({ name, key: stream.name + ':' + name })) ?? [];
  });
  protected addressDistrict = this.draft.profile().district;
  protected readonly districts = [
    'Ampara',
    'Anuradhapura',
    'Badulla',
    'Batticaloa',
    'Colombo',
    'Galle',
    'Gampaha',
    'Hambantota',
    'Jaffna',
    'Kalutara',
    'Kandy',
    'Kegalle',
    'Kilinochchi',
    'Kurunegala',
    'Mannar',
    'Matale',
    'Matara',
    'Monaragala',
    'Mullaitivu',
    'Nuwara Eliya',
    'Polonnaruwa',
    'Puttalam',
    'Ratnapura',
    'Trincomalee',
    'Vavuniya',
  ];
  protected readonly otpSlots = [1, 2, 3, 4, 5, 6];

  protected previewDashboard(): void {
    if (!this.dashboardPreviewEnabled) return;
    if (!this.session.current()) this.session.enterPreview('teacher');
    void this.router.navigate(['/teacher/dashboard']);
  }
  protected applicationSummary = {
    tutor: this.draft.profile().name,
    grades: this.draft.preferences().grades.join(', '),
    subjects: this.draft.subjects().join(', '),
    qualification: this.draft.preferences().qualification,
  };

  protected readonly passwordMismatch = signal(false);

  protected rememberDetail(key: string, event: Event): void {
    this.draft.onboardingDetails.update((details) => ({
      ...details,
      [key]: (event.target as HTMLInputElement).value,
    }));
  }

  protected startApplication(): void {
    this.draft.identity.clear();
    this.authService.resetVerificationState();
    if (this.draft.registration().email || this.draft.profile().name) return;
    this.draft.onboardingDetails.set({});
    this.selectedMedia.set([]);
    this.draft.profile.set({ name: '', street: '', district: '', bio: '' });
    this.draft.registration.set({ firstName: '', lastName: '', email: '', mobile: '' });
    this.addressDistrict = '';
    this.draft.identity.clear();
    this.draft.subjects.set([]);
    this.draft.preferences.set({ grades: [], stream: '', medium: '', qualification: '' });
    this.draft.subjectDraft.set(null);
    if (this.draft.photo()) URL.revokeObjectURL(this.draft.photo());
    this.draft.photo.set('');
    this.passwordMismatch.set(false);
    this.teachingStreamName.set('');
    this.applicationSummary = { tutor: '', grades: '', subjects: '', qualification: '' };
    this.registerErrorMessage.set(null);
    this.authService.registerError.set(null);
  }

  isEmailValid(email = this.loginEmail()): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  isLoginFormValid(): boolean {
    return this.isEmailValid() && this.loginPassword().length > 0;
  }

  onLoginEmailChange(val: string): void {
    this.loginEmail.set(val);
    this.authService.authError.set(null);
  }

  onLoginEmailBlur(val: string): void {
    this.emailTouched.set(true);
    this.loginEmail.set(val.trim());
  }

  onLoginPasswordChange(val: string): void {
    this.loginPassword.set(val);
    this.authService.authError.set(null);
  }

  submitLogin(event: SubmitEvent, email: string, pass: string): void {
    event.preventDefault();
    this.emailTouched.set(true);
    const cleanEmail = email.trim();
    this.loginEmail.set(cleanEmail);
    this.loginPassword.set(pass);

    if (!this.isLoginFormValid() || this.authService.isAuthenticating()) {
      return;
    }

    this.authService.login({ email: cleanEmail, password: pass }).subscribe({
      next: () => {
        void this.router.navigate(['/teacher/dashboard']);
      },
      error: () => {
        // Handled in authService and displayed via authError signal
      },
    });
  }

  protected checkPasswords(password: HTMLInputElement, confirmation: HTMLInputElement): void {
    const mismatch = !!confirmation.value && password.value !== confirmation.value;
    this.passwordMismatch.set(mismatch);
    confirmation.setCustomValidity(mismatch ? teacherUiText('Passwords do not match.',this.uiLanguage.current()) : '');
  }

  protected continueOtp(event: SubmitEvent, code: string): void {
    event.preventDefault();
    const email = this.registeredEmail();
    if (
      !/^[0-9]{6}$/.test(code) ||
      !email ||
      this.authService.isVerifyingOtp() ||
      this.authService.isResendingOtp()
    )
      return;
    this.authService
      .verifyContact({ email, code, type: 'email' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (
            !this.authService.isVerifiedFor(this.registeredEmail()) ||
            this.registrationStep() !== 3
          )
            return;
          this.otpDigits.set(this.otpSlots.map(() => ''));
          void this.router.navigate(['/teacher/portal'], {
            queryParams: { step: 'personal-information' },
          });
        },
        error: () => {
          /* Auth client exposes the error; never advance. */
        },
      });
  }

  protected async continuePersonal(
    event: SubmitEvent,
    name: string,
    street: string,
    district: string,
  ): Promise<void> {
    event.preventDefault();
    this.draft.profile.update((p) => ({
      ...p,
      name: name.trim(),
      street: street.trim(),
      district,
    }));
    this.applicationSummary.tutor = name.trim();
    void this.router.navigate(['/teacher/portal'], {
      queryParams: { step: 'teaching-preferences' },
    });
  }

  protected saveTeachingPreferences(event: SubmitEvent, form: HTMLFormElement): void {
    event.preventDefault();
    const fields = new FormData(form);
    if (!fields.has('subject')) {
      const first = form.querySelector<HTMLInputElement>('input[name=subject]');
      if (first) {
        first.setCustomValidity(teacherUiText('Select at least one teaching subject.',this.uiLanguage.current()));
        first.reportValidity();
        first.setCustomValidity('');
      }
      return;
    }
    const media = fields
      .getAll('medium')
      .map(String)
      .filter((value) => this.languages.includes(value));
    if (!media.length) {
      const first = form.querySelector<HTMLInputElement>('input[name=medium]');
      first?.reportValidity();
      return;
    }
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'qualifications' } });
    this.draft.preferences.update((p) => ({
      ...p,
      grades: fields.getAll('grade').map(String),
      stream: this.teachingStreamName(),
      medium: media.join(', '),
    }));
    this.applicationSummary.grades = fields.getAll('grade').join(', ');
    this.draft.profile.update((p) => ({ ...p, bio: String(fields.get('bio') ?? '').trim() }));
    this.draft.subjects.set(fields.getAll('subject').map(String));
    this.applicationSummary.subjects = this.draft.subjects().join(', ');
  }

  protected async reviewApplication(event: SubmitEvent, qualification: string): Promise<void> {
    event.preventDefault();

    this.draft.preferences.update((p) => ({ ...p, qualification: qualification.trim() }));
    this.applicationSummary.qualification = qualification.trim();
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'review-application' } });
  }

  protected gradesChanged(hasTeachingGrade: boolean): void {
    if (!hasTeachingGrade) this.teachingStreamName.set('');
  }

  protected selectTeachingStream(name: string): void {
    this.teachingStreamName.set(name);
  }

  private focusDigit(index: number): void {
    const field = document.getElementById('otp-slot-' + index) as HTMLInputElement | null;
    field?.focus();
    field?.select();
  }

  protected onDigitInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '').slice(-1);
    this.otpDigits.update((values) =>
      values.map((value, i) => (i === index ? input.value : value)),
    );
    if (input.value && index < 5) this.focusDigit(index + 1);
  }

  protected onDigitKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.otpDigits()[index] && index > 0) {
      event.preventDefault();
      this.focusDigit(index - 1);
    }
  }

  protected onDigitPaste(event: ClipboardEvent, index: number): void {
    event.preventDefault();
    const digits = (event.clipboardData?.getData('text') ?? '')
      .replace(/[^0-9]/g, '')
      .slice(0, 6 - index);
    if (!digits) return;
    this.otpDigits.update((values) => values.map((value, i) => digits[i - index] ?? value));
    this.focusDigit(Math.min(index + digits.length, 5));
  }

  protected onLegacyVerificationCodeInput(input: HTMLInputElement): void {
    input.value = input.value.replace(/[^0-9]/g, '').slice(0, 6);
    this.otpDigits.set(this.otpSlots.map((_, i) => input.value[i] ?? ''));
  }

  protected resendOtp(): void {
    const email = this.registeredEmail();
    if (!email || this.resendCooldown() || this.authService.isResendingOtp()) return;
    this.authService
      .resendVerification({ email, type: 'email' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.otpDigits.set(this.otpSlots.map(() => ''));
          this.startResendTimer();
        },
        error: () => this.startResendTimer(),
      });
  }
  private startResendTimer(): void {
    this.stopResendTimer();
    this.resendCooldown.set(this.authService.retryAfterSeconds());
    if (!this.resendCooldown()) return;
    this.resendTimer = setInterval(() => {
      this.resendCooldown.update((value) => Math.max(0, value - 1));
      if (!this.resendCooldown()) this.stopResendTimer();
    }, 1000);
  }

  private stopResendTimer(): void {
    if (this.resendTimer !== null) clearInterval(this.resendTimer);
    this.resendTimer = null;
  }

  protected changeEmail(): void {
    this.draft.identity.clear();
    this.stopResendTimer();
    this.resendCooldown.set(0);
    this.otpDigits.set(this.otpSlots.map(() => ''));
    this.authService.resetVerificationState();
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'register' } });
  }

  ngOnDestroy(): void {
    this.draft.identity.clear();
    this.stopResendTimer();
  }

  protected continueRegistration(
    event: SubmitEvent,
    password: HTMLInputElement,
    confirmation: HTMLInputElement,
  ): void {
    event.preventDefault();

    if (password.value !== confirmation.value) {
      confirmation.setCustomValidity(teacherUiText('Passwords must match.',this.uiLanguage.current()));
      confirmation.reportValidity();
      confirmation.setCustomValidity('');
      return;
    }

    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const firstName = String(data.get('given-name') ?? '').trim();
    const lastName = String(data.get('family-name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const mobile = String(data.get('tel') ?? '').trim();
    const dateOfBirth = String(data.get('dateOfBirth') ?? '').trim();
    const nicNumber = String(data.get('nicNumber') ?? '').trim();
    const districtCity = String(data.get('districtCity') ?? '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.registerErrorMessage.set('Enter a valid email address.');
      return;
    }
    if (!dateOfBirth || dateOfBirth > new Date().toISOString().slice(0, 10) || !nicNumber || !districtCity) {
      this.registerErrorMessage.set('Complete your date of birth, NIC number and district.');
      return;
    }

    this.authService.resetVerificationState();
    this.authService.setVerificationEmail(email);
    this.draft.identity.clear();
    this.draft.registration.set({ firstName, lastName, email, mobile });
    this.draft.profile.update((profile) => ({
      ...profile,
      name: `${firstName} ${lastName}`.trim(),
      district: districtCity,
    }));
    this.draft.onboardingDetails.update((details) => ({
      ...details,
      'date-of-birth': dateOfBirth,
      'nic-number': nicNumber,
    }));
    this.applicationSummary.tutor = `${firstName} ${lastName}`.trim();
    this.addressDistrict = districtCity;
    this.registerErrorMessage.set(null);

    this.authService
      .registerTeacher({
        email,
        password: password.value,
        fullName: `${firstName} ${lastName}`.trim(),
        nicNumber,
        headline: null,
        dateOfBirth,
        contactNumber: mobile,
        districtCity,
      })
      .subscribe({
        next: () => {
          void this.router.navigate(['/teacher/portal'], {
            queryParams: { step: 'verify-contact' },
          });
        },
        error: (err: unknown) => {
          this.registerErrorMessage.set(this.authService.mapError(err, 'registration'));
        },
      });
  }
}
