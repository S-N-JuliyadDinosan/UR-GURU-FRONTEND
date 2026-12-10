import { ApplicationStatusComponent } from '../../application-status.component';
import { SessionNoticeComponent } from '../../session-notice.component';
import { TeacherApplication } from '../../teacher-application.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { IdentityDocumentComponent } from '../../identity-document.component';
import { TutorDraftService } from '../../tutor-draft.service';
import { applicationDocumentTypes } from '../../identity-document.model';
import { TeacherAuthService } from '../../teacher-auth.service';
import { teachingStreams } from '../../teaching-streams';
import { NgTemplateOutlet } from '@angular/common';
import { AfterViewInit, Component, ElementRef, computed, inject, signal, effect, untracked, DestroyRef, OnDestroy, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Lock, LucideAngularModule, Mail } from 'lucide-angular';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { catchError, finalize, of, switchMap, throwError } from 'rxjs';
import { TeacherApplicationApiDto } from '../../teacher-api.adapters';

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
    LucideAngularModule,
  ],
  templateUrl: './tutor-portal.component.html',
  styleUrl: './tutor-portal.component.css',
})
export class TutorPortalComponent implements AfterViewInit, OnDestroy {
  protected readonly mailIcon = Mail;
  protected readonly lockIcon = Lock;
  private readonly tutorEmailInput = viewChild<ElementRef<HTMLInputElement>>('tutorEmailInput');
  private readonly tutorPasswordInput = viewChild<ElementRef<HTMLInputElement>>('tutorPasswordInput');
  private autofillTimer: ReturnType<typeof setTimeout> | null = null;
  protected readonly draft = inject(TutorDraftService);
  protected readonly authService = inject(TeacherAuthService);
  protected readonly application = inject(TeacherApplication);
  protected get documentTypes() {
    return applicationDocumentTypes;
  }
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(SessionService);
  private readonly settings = inject(APP_SETTINGS);
  private readonly api = inject(ApiClient, { optional: true });
  protected readonly dashboardPreviewEnabled =
    this.settings.previewEnabled && !this.settings.production;
  protected readonly registrationPreview = computed(() =>
    this.dashboardPreviewEnabled && !this.session.current() && this.session.previewRole() === 'teacher',
  );
  private readonly queryParams = toSignal(this.route.queryParamMap, {
    requireSync: true,
  });
  loginEmail = signal('');
  loginPassword = signal('');
  emailTouched = signal(false);
  registerErrorMessage = signal<string | null>(null);
  protected readonly teachingSaveBusy = signal(false);
  protected readonly teachingSaveError = signal('');
  protected readonly identitySaveBusy = signal(false);
  protected readonly identitySaveError = signal('');

  private readonly destroyRef = inject(DestroyRef);
  constructor() {
    effect(() => this.authService.setVerificationEmail(this.draft.registration().email));
    effect(() => {
      if (this.registrationStep() < 4) return;
      const identity = this.authService.authenticatedTeacher();
      if (!identity) return;
      const email = this.registeredEmail().trim().toLowerCase();
      if (email && email !== identity.email.toLowerCase()) return;
      if (!email) this.draft.registration.update((draft) => ({ ...draft, email: identity.email }));
      if (!this.authService.isVerifiedFor(identity.email)) {
        this.authService.markEmailVerified(identity.email);
      }
    });
    effect(() => {
      if (this.session.state() === 'initializing') return;
      const step = this.queryParams().get('step');
      if (step !== 'personal-information' && (this.registrationStep() >= 4 || this.isStepAllowed())) return;
      const next = step === 'personal-information' || this.isEmailVerifiedForRegistration()
        ? 'teaching-preferences'
        : 'register';
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { step: next },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    });
    effect(() => {
      if (
        this.registrationStep() >= 4 &&
        this.session.current()?.role === 'teacher' &&
        this.application.available &&
        !this.application.snapshot() &&
        !this.application.busy() &&
        !this.application.error()
      ) {
        untracked(() => this.application.refresh());
      }
    });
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

  readonly isEmailVerifiedForRegistration = computed(() => {
    const email = this.registeredEmail().trim().toLowerCase();
    if (!email) return false;
    if (this.authService.isVerifiedFor(email)) return true;
    const current = this.session.current();
    return (
      current?.role === 'teacher' &&
      current.identity?.email?.trim().toLowerCase() === email
    );
  });

  readonly isStepAllowed = computed(() => {
    const step = this.registrationStep();
    if (this.registrationPreview()) return true;
    const verified = this.isEmailVerifiedForRegistration();
    if (step === 2 || step === 3) {
      return !!this.registeredEmail() && (!verified ||
        (step === 3 && (this.authService.isVerifyingOtp() || this.authService.isAuthenticating())));
    }
    if (step < 4) return true;
    return verified;
  });
  protected readonly sessionState = this.session.state;

  protected retryRestoration(): void {
    void this.session.initialize();
  }

  protected signInToResumeStep(): void {
    this.signInToContinue(this.registrationPages[this.registrationStep() - 1]?.route);
  }

  private readonly registrationPages = [
    { route: 'register', heading: 'Tutor Registration', label: 'Account' },
    { route: 'verify-contact', heading: 'Contact Verification', label: 'Contact' },
    { route: 'verify-otp', heading: 'OTP Verification', label: 'OTP' },
    { route: 'teaching-preferences', heading: 'Teaching Preferences', label: 'Teaching' },
    {
      route: 'qualifications',
      heading: 'Identity & Teaching Experience',
      label: 'Identity',
    },
    { route: 'review-application', heading: 'Review Application', label: 'Review' },
  ];
  protected readonly showingWelcome = computed(
    () => (this.queryParams().get('step') ?? 'welcome') === 'welcome',
  );
  protected readonly showingSignIn = computed(() => this.queryParams().get('step') === 'sign-in');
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
      this.registrationPages.findIndex(({ route }) => route ===
        (this.queryParams().get('step') === 'personal-information' ? 'teaching-preferences' : this.queryParams().get('step')),
      ) + 1,
  );
  protected readonly registrationHeading = computed(
    () => this.registrationPages[this.registrationStep() - 1]?.heading,
  );
  protected readonly previousStep = computed(
    () =>
      this.verificationPage()?.back ??
      (this.registrationStep() === 4 && this.isEmailVerifiedForRegistration()
        ? 'register'
        : this.registrationPages[this.registrationStep() - 2]?.route) ??
      'welcome',
  );
  protected readonly registrationSteps = this.registrationPages.map((page, index) => ({
    num: index + 1,
    label: page.label,
  }));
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
  protected readonly passwordMismatch = signal(false);

  protected rememberDetail(key: string, event: Event): void {
    this.draft.onboardingDetails.update((details) => ({
      ...details,
      [key]: (event.target as HTMLInputElement).value,
    }));
  }

  protected startApplication(): void {
    if (this.registrationPreview()) this.session.clear();
    this.draft.identity.clear();
    this.authService.resetVerificationState();
    if (this.draft.registration().email || this.draft.profile().name) return;
    this.draft.onboardingDetails.set({});
    this.selectedMedia.set([]);
    this.draft.profile.set({ name: '', street: '', district: '', bio: '' });
    this.draft.registration.set({ firstName: '', lastName: '', email: '', mobile: '' });
    this.draft.identity.clear();
    this.draft.subjects.set([]);
    this.draft.preferences.set({ grades: [], stream: '', medium: '', qualification: '' });
    this.draft.subjectDraft.set(null);
    if (this.draft.photo()) URL.revokeObjectURL(this.draft.photo());
    this.draft.photo.set('');
    this.passwordMismatch.set(false);
    this.teachingStreamName.set('');
    this.registerErrorMessage.set(null);
    this.authService.registerError.set(null);
  }

  ngAfterViewInit(): void {
    if (!this.showingSignIn()) return;
    this.autofillTimer = setTimeout(() => {
      const email = this.tutorEmailInput()?.nativeElement.value ?? '';
      const pass = this.tutorPasswordInput()?.nativeElement.value ?? '';
      this.syncAutofill(email, pass);
    }, 150);
  }

  syncAutofill(email: string, pass: string): void {
    if (email && email !== this.loginEmail()) {
      this.loginEmail.set(email);
    }
    if (pass && pass !== this.loginPassword()) {
      this.loginPassword.set(pass);
    }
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

    const resume = this.queryParams().get('resume') === 'registration' &&
      (!this.registeredEmail() || cleanEmail.toLowerCase() === this.registeredEmail().trim().toLowerCase());
    const registration = this.draft.registration();
    const profile = this.draft.profile();
    const preferences = this.draft.preferences();
    const subjects = this.draft.subjects();
    const details = this.draft.onboardingDetails();
    const restoreDraft = () => {
      this.restoreRegistration(registration, profile);
      this.draft.preferences.set(preferences);
      this.draft.subjects.set(subjects);
      this.draft.onboardingDetails.set(details);
    };
    this.authService.login({ email: cleanEmail, password: pass }).subscribe({
      next: () => {
        if (resume) {
          restoreDraft();
          this.authService.markEmailVerified(cleanEmail);
        }
        const app$ = typeof this.api?.get === 'function'
          ? this.api.get<TeacherApplicationApiDto>('/teachers/me/application')
          : undefined;
        if (!app$) {
          this.authService.authError.set('Could not load your registration progress. Please try again.');
          return;
        }
        app$
          .pipe(catchError(() => of(null)))
          .subscribe((dto) => {
            if (!dto) {
              this.authService.authError.set('Could not load your registration progress. Please try again.');
              return;
            }
            this.hydrateDraftFromApplication(dto, cleanEmail);
            this.authService.markEmailVerified(cleanEmail);
            const stage = (dto.stage || '').toLowerCase();
            if (stage === 'approved') {
              void this.router.navigate(['/teacher/dashboard']);
              return;
            }
            if (['submitted', 'rejected', 'suspended', 'moreinformation', 'finalmoreinformation'].includes(stage)) {
              void this.router.navigate(['/teacher/portal'], {
                queryParams: { step: 'verification-status' },
              });
              return;
            }
            const hasTeaching = (dto.subjectIds?.length ?? 0) > 0 &&
              !!dto.teachingMedium?.trim() && !!dto.bio?.trim();
            const hasQualificationsAndDocs =
              !!dto.currentOccupation?.trim() &&
              dto.nicFrontUploaded &&
              dto.nicBackUploaded &&
              dto.facialImageUploaded;
            const nextStep = !hasTeaching
              ? 'teaching-preferences'
              : !hasQualificationsAndDocs
                ? 'qualifications'
                : 'review-application';
            void this.router.navigate(['/teacher/portal'], { queryParams: { step: nextStep } });
          });
      },
      error: () => { if (resume) restoreDraft(); },
    });
  }

  private hydrateDraftFromApplication(dto: TeacherApplicationApiDto, fallbackEmail: string): void {
    const email = (dto.email || fallbackEmail).trim();
    const fullName = (dto.fullName || '').trim();
    const parts = fullName ? fullName.split(/\s+/) : [];
    const firstName = parts[0] ?? '';
    const lastName = parts.slice(1).join(' ');
    const currentReg = this.draft.registration();
    const sameEmail = currentReg.email.trim().toLowerCase() === email.toLowerCase();

    this.draft.registration.set({
      firstName: firstName || (sameEmail ? currentReg.firstName : ''),
      lastName: lastName || (sameEmail ? currentReg.lastName : ''),
      email,
      mobile: dto.contactNumber || (sameEmail ? currentReg.mobile : ''),
      nicNumber: sameEmail ? currentReg.nicNumber : undefined,
      dateOfBirth: sameEmail ? currentReg.dateOfBirth : undefined,
      districtCity: dto.districtCity || (sameEmail ? currentReg.districtCity : ''),
      headline: sameEmail ? currentReg.headline : undefined,
    });

    const currentProfile = this.draft.profile();
    this.draft.profile.set({
      name: fullName || (sameEmail ? currentProfile.name : ''),
      street: sameEmail ? currentProfile.street : '',
      district: dto.districtCity || (sameEmail ? currentProfile.district : ''),
      bio: dto.bio ?? (sameEmail ? currentProfile.bio : ''),
    });

    const streamName =
      teachingStreams.find((s) => s.code === dto.streamCode)?.name ??
      (sameEmail ? this.draft.preferences().stream : '');
    const grades = dto.teachingGrades?.length
      ? dto.teachingGrades.map((g) => `Grade ${g}`)
      : sameEmail
        ? this.draft.preferences().grades
        : [];
    const mediumList = dto.teachingMedium?.trim()
      ? [dto.teachingMedium.trim()]
      : sameEmail
        ? this.draft.teachingMedia()
        : [];
    const subjectNames = dto.subjectNames?.length
      ? [...dto.subjectNames]
      : sameEmail
        ? this.draft.subjects()
        : [];

    this.teachingStreamName.set(streamName);
    this.selectedMedia.set(mediumList);
    this.draft.preferences.update((p) => ({
      ...p,
      grades,
      stream: streamName,
      medium: mediumList.join(', '),
    }));
    this.draft.subjects.set(subjectNames);
    this.draft.onboardingDetails.update((details) => ({
      ...(sameEmail ? details : {}),
      ...(dto.currentOccupation ? { 'current-occupation': dto.currentOccupation } : {}),
      ...(dto.experienceYears > 0 || dto.currentOccupation
        ? { 'teaching-experience': String(dto.experienceYears) }
        : {}),
      ...(mediumList[0] ? { 'primary-medium': mediumList[0] } : {}),
    }));
    this.draft.identity.syncRemoteUploaded({
      'NIC Front': dto.nicFrontUploaded,
      'NIC Back': dto.nicBackUploaded,
      'Facial Photograph': dto.facialImageUploaded,
    });
  }

  private restoreRegistration(registration: ReturnType<TutorDraftService['registration']>, profile: ReturnType<TutorDraftService['profile']>): void {
    this.draft.registration.set(registration);
    this.draft.profile.set(profile);
  }

  protected signInToContinue(returnStep?: string): void {
    this.loginEmail.set(this.registeredEmail());
    void this.router.navigate(['/teacher/portal'], {
      queryParams: { step: 'sign-in', resume: 'registration', returnStep },
      replaceUrl: true,
    });
  }

  protected checkPasswords(password: HTMLInputElement, confirmation: HTMLInputElement): void {
    const mismatch = !!confirmation.value && password.value !== confirmation.value;
    this.passwordMismatch.set(mismatch);
    confirmation.setCustomValidity(mismatch ? 'Passwords do not match.' : '');
  }

  protected continueOtp(event: SubmitEvent, code: string): void {
    event.preventDefault();
    const email = this.registeredEmail();
    if (
      !/^[0-9]{6}$/.test(code) ||
      !email ||
      this.authService.isVerifyingOtp() ||
      this.authService.isResendingOtp() || this.authService.isAuthenticating()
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
          const pending = this.authService.getPendingRegistrationCredentials();
          this.authService.clearPendingRegistrationCredentials();
          const finishVerification = () => {
            this.otpDigits.set(this.otpSlots.map(() => ''));
            void this.router.navigate(['/teacher/portal'], {
              queryParams: { step: 'teaching-preferences' },
            });
          };
          if (pending && !this.registrationPreview()) {
            const registration = this.draft.registration();
            const profile = this.draft.profile();
            this.authService.login(pending).subscribe({
              next: () => {
                this.restoreRegistration(registration, profile);
                finishVerification();
              },
              error: () => {
                this.restoreRegistration(registration, profile);
                this.signInToContinue();
              },
            });
            return;
          }
          if (this.registrationPreview() || this.authService.authenticatedTeacher()?.email === email.trim().toLowerCase()) {
            finishVerification();
          } else {
            this.signInToContinue();
          }
        },
        error: () => {
          /* Auth client exposes the error; never advance. */
        },
      });
  }

  protected saveTeachingPreferences(event: SubmitEvent, form: HTMLFormElement): void {
    event.preventDefault();
    if (this.teachingSaveBusy()) return;
    this.teachingSaveError.set('');
    const fields = new FormData(form);
    if (!fields.has('subject')) {
      const first = form.querySelector<HTMLInputElement>('input[name=subject]');
      if (first) {
        first.setCustomValidity('Select at least one teaching subject.');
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
    this.storeTeachingDraft(form);
    if (this.registrationPreview()) {
      void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'qualifications' } });
      return;
    }
    this.persistTeachingDraftToBackend();
  }

  private persistTeachingDraftToBackend(): void {
    if (
      this.session.current()?.role !== 'teacher' ||
      typeof this.api?.get !== 'function' ||
      typeof this.api?.put !== 'function' ||
      typeof this.api?.patch !== 'function'
    ) {
      this.teachingSaveError.set('Sign in and try saving your teaching details again.');
      return;
    }
    const prefs = this.draft.preferences();
    const subjects = this.draft.subjects();
    const media = this.draft.teachingMedia();
    const primary = this.draft.onboardingDetails()['primary-medium'] || '';
    const medium = media.includes(primary) ? primary : media[0];
    const streamCode = teachingStreams.find((s) => s.name === prefs.stream)?.code;
    const bio = this.draft.profile().bio.trim();
    if (!streamCode || !medium || !subjects.length || !bio) {
      this.teachingSaveError.set('Complete the teaching details before continuing.');
      return;
    }
    this.teachingSaveBusy.set(true);
    this.api.get<{ id: string; name: string }[]>(
      `/teachers/me/application/subjects?streamCode=${encodeURIComponent(streamCode)}`,
    )
      .pipe(
        switchMap((catalogue) => {
          const byName = new Map(catalogue.map(({ id, name }) => [name.toLowerCase(), id]));
          const subjectIds = subjects
            .map((name) => byName.get(name.toLowerCase()))
            .filter((id): id is string => !!id);
          if (subjectIds.length !== subjects.length)
            return throwError(() => new Error('A selected subject is unavailable.'));
          return this.api!.put<TeacherApplicationApiDto>('/teachers/me/application', {
              teachingMedium: medium,
              subjectIds,
            }).pipe(switchMap((saved) => {
              if (!saved || saved.subjectIds?.length !== subjectIds.length || saved.teachingMedium !== medium)
                return throwError(() => new Error('Teaching details were not confirmed.'));
              return this.api!.patch('/teachers/me/profile', { bio });
            }));
        }),
        takeUntilDestroyed(this.destroyRef),
        catchError((error: unknown) => {
          this.teachingSaveError.set(this.mapTeachingSaveError(error));
          return of(null);
        }),
        finalize(() => this.teachingSaveBusy.set(false)),
      )
      .subscribe((saved) => {
        if (saved === null) return;
        void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'qualifications' } });
      });
  }

  private mapTeachingSaveError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401 || error.status === 403) {
        return 'Your session expired. Sign in again to save your teaching details.';
      }
      if (error.status === 400) {
        return (
          error.error?.error ||
          error.error?.detail ||
          'Invalid teaching details. Check your selections and try again.'
        );
      }
      if (error.status === 404) {
        return 'Teaching details service is unavailable on the running API. Ensure the latest backend is running.';
      }
      if (error.status === 409) {
        return (
          error.error?.detail ||
          error.error?.error ||
          'Your application cannot be edited in its current state.'
        );
      }
      if (error.status >= 500) {
        return 'Server error while saving your teaching details. Please try again.';
      }
      if (error.status === 0) {
        return 'Could not reach the server. Check your connection and try again.';
      }
      if (error.error?.detail || error.error?.error) {
        return String(error.error.detail || error.error.error);
      }
    }
    if (error instanceof Error && error.message.trim()) {
      return error.message;
    }
    return 'Could not save your teaching details. Please try again.';
  }

  protected storeTeachingDraft(form: HTMLFormElement): void {
    const fields = new FormData(form);
    const media = fields.getAll('medium').map(String).filter((value) => this.languages.includes(value));
    const validSubjects = this.selectedTeachingStream()?.subjects ?? [];
    this.draft.preferences.update((p) => ({
      ...p,
      grades: fields.getAll('grade').map(String),
      stream: this.teachingStreamName(),
      medium: media.join(', '),
    }));
    this.draft.profile.update((p) => ({ ...p, bio: String(fields.get('bio') ?? '') }));
    this.draft.subjects.set(fields.getAll('subject').map(String).filter((subject) => validSubjects.includes(subject)));
    const preferred = String(fields.get('primary-medium') ?? '');
    this.draft.onboardingDetails.update((details) => ({ ...details, 'primary-medium': media.includes(preferred) ? preferred : (media[0] ?? '') }));
  }

  protected reviewApplication(event: SubmitEvent): void {
    event.preventDefault();

    if (this.draft.identity.checking() || this.identitySaveBusy()) return;
    this.identitySaveError.set('');

    if (this.registrationPreview()) {
      void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'review-application' } });
      return;
    }
    if (this.session.current()?.role !== 'teacher' || typeof this.api?.put !== 'function') {
      this.identitySaveError.set('Sign in and try saving your experience again.');
      return;
    }
    const occupation = (this.draft.onboardingDetails()['current-occupation'] || '').trim();
    const years = Number.parseInt(this.draft.onboardingDetails()['teaching-experience'] || '', 10);
    const months = Number.parseInt(this.draft.onboardingDetails()['experience-months'] || '0', 10);
    if (!occupation || !Number.isInteger(years) || years < 0 || years > 60 ||
      !Number.isInteger(months) || months < 0 || months > 11) {
      this.identitySaveError.set('Complete your teaching experience before continuing.');
      return;
    }
    this.identitySaveBusy.set(true);
    this.api.put<TeacherApplicationApiDto>('/teachers/me/application', {
      currentOccupation: occupation,
      experienceYears: years,
      experienceAdditionalMonths: months,
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      catchError(() => {
        this.identitySaveError.set('Could not save your teaching experience. Please try again.');
        return of(null);
      }),
      finalize(() => this.identitySaveBusy.set(false)),
    ).subscribe((saved) => {
      if (!saved || saved.currentOccupation !== occupation ||
        saved.experienceYears !== years || saved.experienceAdditionalMonths !== months) {
        if (saved) this.identitySaveError.set('Teaching experience was not confirmed. Please try again.');
        return;
      }
      void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'review-application' } });
    });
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
    if (this.registrationPreview()) this.session.clear();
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
    if (this.authService.isRegistering() || this.authService.isAuthenticating()) return;

    if (password.value !== confirmation.value) {
      confirmation.setCustomValidity('Passwords must match.');
      confirmation.reportValidity();
      confirmation.setCustomValidity('');
      return;
    }

    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const firstName = String(data.get('given-name') ?? '').trim();
    const lastName = String(data.get('family-name') ?? '').trim();
    const fullName = `${firstName} ${lastName}`.trim();
    const email = String(data.get('email') ?? '').trim();
    const mobile = String(data.get('tel') ?? '').trim();
    const nicNumber = String(data.get('nicNumber') ?? '').trim();
    const dateOfBirth = String(data.get('dateOfBirth') ?? '').trim();
    const districtCity = String(data.get('districtCity') ?? '').trim();
    const headline = String(data.get('headline') ?? '').trim();

    if (!firstName || !lastName) {
      this.registerErrorMessage.set('Enter your full name.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.registerErrorMessage.set('Enter a valid email address.');
      return;
    }

    if (!nicNumber || !dateOfBirth || !districtCity) {
      this.registerErrorMessage.set('Complete your NIC number, date of birth, and district.');
      return;
    }

    const wasAlreadyVerified =
      this.authService.isVerifiedFor(email) ||
      (this.session.current()?.role === 'teacher' &&
        this.session.current()?.identity?.email?.trim().toLowerCase() === email.toLowerCase());

    this.authService.resetVerificationState();
    this.authService.setVerificationEmail(email);
    this.draft.identity.clear();
    this.draft.registration.set({
      firstName,
      lastName,
      email,
      mobile,
      nicNumber,
      dateOfBirth,
      districtCity,
      headline,
    });
    this.draft.profile.update((p) => ({
      ...p,
      name: fullName,
      district: districtCity,
    }));
    this.registerErrorMessage.set(null);

    if (this.registrationPreview()) {
      void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'verify-contact' } });
      return;
    }

    this.authService
      .registerTeacher({
        email,
        password: password.value,
        fullName,
        nicNumber,
        headline: headline || undefined,
        dateOfBirth,
        contactNumber: mobile,
        districtCity,
      })
      .subscribe({
        next: (response) => {
          const confirmed = response?.emailConfirmed === true || wasAlreadyVerified;
          if (!confirmed) {
            void this.router.navigate(['/teacher/portal'], {
              queryParams: { step: 'verify-contact' },
            });
            return;
          }
          this.authService.markEmailVerified(email);
          this.authService.clearPendingRegistrationCredentials();
          const current = this.session.current();
          if (
            current?.role === 'teacher' &&
            current.identity?.email?.trim().toLowerCase() === email.toLowerCase()
          ) {
            void this.router.navigate(['/teacher/portal'], {
              queryParams: { step: 'teaching-preferences' },
            });
            return;
          }
          const registration = this.draft.registration();
          const profile = this.draft.profile();
          this.authService.login({ email, password: password.value }).subscribe({
            next: () => {
              this.restoreRegistration(registration, profile);
              void this.router.navigate(['/teacher/portal'], {
                queryParams: { step: 'teaching-preferences' },
              });
            },
            error: () => {
              this.restoreRegistration(registration, profile);
              this.signInToContinue();
            },
          });
        },
        error: (err: unknown) => {
          this.registerErrorMessage.set(
            this.authService.registerError() ?? this.authService.mapError(err, 'registration'),
          );
        },
      });
  }
}
