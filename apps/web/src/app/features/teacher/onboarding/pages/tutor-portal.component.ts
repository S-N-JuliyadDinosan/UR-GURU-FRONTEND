import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Eye, EyeOff, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'ur-tutor-portal',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet, LucideAngularModule],
  templateUrl: './tutor-portal.component.html',
  styleUrl: './tutor-portal.component.css',
})
export class TutorPortalComponent {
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
  protected readonly teachingStreams = [
    { name: 'Physical Science (Maths)', subjects: ['Combined Mathematics', 'Chemistry', 'Physics'] },
    { name: 'Biological Science (Bio)', subjects: ['Biology', 'Chemistry', 'Physics'] },
  ];
  private readonly teachingStreamName = linkedSignal({
    source: this.registrationStep,
    computation: () => '',
  });
  protected readonly selectedTeachingStream = computed(
    () => this.teachingStreams.find(({ name }) => name === this.teachingStreamName()),
  );
  protected readonly teachingSubjects = computed(() => {
    const stream = this.selectedTeachingStream();
    return stream?.subjects.map((name) => ({ name, key: stream.name + ':' + name })) ?? [];
  });
  protected readonly districts = [
    'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha',
    'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala',
    'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya',
    'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
  ];
  protected readonly otpSlots = [1, 2, 3, 4, 5, 6];
  protected readonly eyeIcon = Eye;
  protected readonly eyeOffIcon = EyeOff;

  protected previewDashboard(): void {
    if (!this.dashboardPreviewEnabled) return;
    if (!this.session.current()) this.session.enterPreview('teacher');
    void this.router.navigate(['/teacher/dashboard']);
  }
  protected applicationSummary = { tutor: '', grades: '', subjects: '', qualification: '' };

  protected startApplication(): void {
    this.applicationSummary = { tutor: '', grades: '', subjects: '', qualification: '' };
  }

  protected saveTeachingPreferences(form: HTMLFormElement): void {
    const fields = new FormData(form);
    this.applicationSummary.grades = fields.getAll('grade').join(', ');
    this.applicationSummary.subjects = fields.getAll('subject').join(', ');
  }

  protected reviewApplication(event: SubmitEvent, qualification: string): void {
    event.preventDefault();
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
