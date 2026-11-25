import { TutorDraftService, documentTypes } from '../../tutor-draft.service';
import { teachingStreams } from '../../teaching-streams';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';

@Component({
  selector: 'ur-tutor-portal',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './tutor-portal.component.html',
  styleUrl: './tutor-portal.component.css',
})
export class TutorPortalComponent {
  protected readonly draft = inject(TutorDraftService);
  protected readonly documentTypes = documentTypes;
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly settings = inject(APP_SETTINGS);
  protected readonly dashboardPreviewEnabled = this.settings.previewEnabled && !this.settings.production;
  private readonly queryParams = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  private readonly registrationPages = [
    { route: 'register', heading: 'Tutor Registration' },
    { route: 'verify-contact', heading: 'Contact Verification' },
    { route: 'verify-otp', heading: 'OTP Verification' },
    { route: 'personal-information', heading: 'Personal Information' },
    { route: 'teaching-preferences', heading: 'Teaching Preferences' },
    { route: 'qualifications', heading: 'Qualifications & Teaching Experience' },
    { route: 'review-application', heading: 'Review Application' },
  ];
  protected readonly showingWelcome = computed(() => this.queryParams().get('step') === 'welcome');
  private readonly verificationPages = [
    { route: 'verification-status', heading: 'Verification Status', back: 'review-application' },
    { route: 'submitted-documents', heading: 'Submitted Documents', back: 'verification-status' },
    { route: 'verification-feedback', heading: 'Verification Feedback', back: 'verification-status' },
    { route: 'resubmit-documents', heading: 'Resubmit Documents', back: 'verification-status' },
  ];
  protected readonly verificationPage = computed(
    () => this.verificationPages.find(({ route }) => route === this.queryParams().get('step')),
  );
  protected readonly registrationStep = computed(
    () => this.registrationPages.findIndex(({ route }) => route === this.queryParams().get('step')) + 1,
  );
  protected readonly registrationHeading = computed(
    () => this.registrationPages[this.registrationStep() - 1]?.heading,
  );
  protected readonly previousStep = computed(
    () => this.verificationPage()?.back
      ?? this.registrationPages[this.registrationStep() - 2]?.route
      ?? 'welcome',
  );
  protected readonly registrationSteps = [1, 2, 3, 4, 5, 6, 7];
  protected readonly languages = ['Tamil', 'Sinhala', 'English'];
  protected get streamOptions() { return teachingStreams; }
  private readonly teachingStreamName = signal('');
  protected readonly selectedTeachingStream = computed(
    () => teachingStreams.find(({ name }) => name === this.teachingStreamName()),
  );
  protected readonly teachingSubjects = computed(() => {
    const stream = this.selectedTeachingStream();
    return stream?.subjects.map((name) => ({ name, key: stream.name + ':' + name })) ?? [];
  });
  protected addressDistrict = '';
  protected readonly districts = [
    'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha',
    'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala',
    'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya',
    'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
  ];
  protected readonly otpSlots = [1, 2, 3, 4, 5, 6];

  protected previewDashboard(): void {
    if (!this.dashboardPreviewEnabled) return;
    if (!this.session.current()) this.session.enterPreview('teacher');
    void this.router.navigate(['/teacher/dashboard']);
  }
  protected applicationSummary = { tutor: '', grades: '', subjects: '', qualification: '' };

  protected readonly passwordMismatch = signal(false);

  protected startApplication(): void {
    this.draft.profile.set({ name: '', street: '', district: '', bio: '' });
    this.addressDistrict = '';
    this.draft.documents.set({});
    this.draft.subjects.set([]);
    this.passwordMismatch.set(false);
    this.teachingStreamName.set('');
    this.applicationSummary = { tutor: '', grades: '', subjects: '', qualification: '' };
  }

  protected checkPasswords(password: HTMLInputElement, confirmation: HTMLInputElement): void {
    const mismatch = !!confirmation.value && password.value !== confirmation.value;
    this.passwordMismatch.set(mismatch);
    confirmation.setCustomValidity(mismatch ? 'Passwords do not match.' : '');
  }

  protected validateDocument(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const invalid = file && (!/\.(pdf|jpe?g|png)$/i.test(file.name) || file.size > 5 * 1024 * 1024);
    input.setCustomValidity(invalid ? 'Choose a PDF, JPG or PNG up to 5 MB.' : '');
    if (invalid) input.reportValidity();
  }

  protected replaceDocument(event: SubmitEvent, type: string, input: HTMLInputElement): void {
    event.preventDefault();
    const category = documentTypes.find(item => item === type);
    if (!category || !input.reportValidity()) return;
    this.draft.remember(category, input);
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'submitted-documents' } });
  }

  protected continueOtp(event: SubmitEvent, code: string): void {
    event.preventDefault();
    if (/^[0-9]{6}$/.test(code)) {
      void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'personal-information' } });
    }
  }

  protected continuePersonal(event: SubmitEvent, name: string, street: string, district: string, front: HTMLInputElement, back: HTMLInputElement): void {
    event.preventDefault();
    this.draft.remember('NIC Front', front);
    this.draft.remember('NIC Back', back);
    this.draft.profile.update(p => ({ ...p, name: name.trim(), street: street.trim(), district }));
    this.applicationSummary.tutor = name.trim();
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'teaching-preferences' } });
  }

  protected saveTeachingPreferences(event: SubmitEvent, form: HTMLFormElement): void {
    event.preventDefault();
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
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'qualifications' } });
    this.applicationSummary.grades = fields.getAll('grade').join(', ');
    this.draft.profile.update(p => ({ ...p, bio: String(fields.get('bio') ?? '').trim() }));
    this.draft.subjects.set(fields.getAll('subject').map(String));
    this.applicationSummary.subjects = this.draft.subjects().join(', ');
  }

  protected reviewApplication(event: SubmitEvent, qualification: string, certificate: HTMLInputElement): void {
    event.preventDefault();
    this.draft.remember('Qualification Certificate', certificate);
    this.applicationSummary.qualification = qualification.trim();
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'review-application' } });
  }

  protected gradesChanged(hasTeachingGrade: boolean): void {
    if (!hasTeachingGrade) this.teachingStreamName.set('');
  }

  protected selectTeachingStream(name: string): void {
    this.teachingStreamName.set(name);
  }

  protected updateOtp(input: HTMLInputElement): void {
    input.value = input.value.replace(/[^0-9]/g, '').slice(0, 6);
  }

  protected continueRegistration(
    event: SubmitEvent,
    password: HTMLInputElement,
    confirmation: HTMLInputElement,
  ): void {
    event.preventDefault();

    if (password.value !== confirmation.value) {
      confirmation.setCustomValidity('Passwords must match.');
      confirmation.reportValidity();
      confirmation.setCustomValidity('');
      return;
    }

    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'verify-contact' } });
  }
}
