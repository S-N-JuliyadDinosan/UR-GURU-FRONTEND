import {
  Injectable,
  Injector,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionService } from '@ur/core/auth/session.service';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription } from 'rxjs';
import { TeacherAuthService } from './teacher-auth.service';
import { TutorDraftService } from './tutor-draft.service';
import {
  ApplicationDraftInput,
  ApplicationSnapshot,
  TEACHER_APPLICATION_PORT,
  applicationSnapshot,
} from './teacher-application.model';
@Injectable({ providedIn: 'root' })
export class TeacherApplication {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private get auth(): TeacherAuthService {
    return this.injector.get(TeacherAuthService);
  }
  private get session(): SessionService {
    return this.injector.get(SessionService);
  }
  readonly draft = inject(TutorDraftService);
  private readonly port = inject(TEACHER_APPLICATION_PORT);
  readonly available = !!this.port;
  private readonly data = signal<ApplicationSnapshot | null>(null);
  private receiptScope: ReturnType<TeacherApplication['scope']> | null = null;
  readonly snapshot = computed(() => {
    const value = this.data();
    return value && this.receiptScope && this.same(this.receiptScope) ? value : null;
  });
  private readonly operation = signal<'read' | 'submit' | 'resubmit'>('read');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly acknowledgement = signal('');
  private epoch = 0;
  private requestSubscription?: Subscription;
  private scope() {
    return {
      session: this.session.current?.() ?? null,
      identity: this.auth.authenticatedTeacher(),
      email: this.draft.registration().email.trim().toLowerCase(),
      revision: this.auth.verificationRevision(),
    };
  }
  private same(scope: ReturnType<TeacherApplication['scope']>): boolean {
    const now = this.scope();
    return (
      now.session === scope.session &&
      now.identity === scope.identity &&
      now.email === scope.email &&
      now.revision === scope.revision
    );
  }
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.invalidate());
    // No auth/API dependencies are resolved for ordinary local draft screens when the contract is absent.
    if (this.port) {
      let previous = this.scope();
      effect(() => {
        const scope = this.scope();
        const changed =
          scope.session !== previous.session ||
          scope.identity !== previous.identity ||
          scope.email !== previous.email ||
          scope.revision !== previous.revision;
        previous = scope;
        if (changed) untracked(() => this.invalidate());
      });
    }
  }
  private invalidate(): void {
    this.requestSubscription?.unsubscribe();
    this.epoch++;
    this.receiptScope = null;
    this.data.set(null);
    this.busy.set(false);
    this.error.set('');
    this.acknowledgement.set('');
  }
  readonly summary = computed<ApplicationDraftInput>(() => {
    const reg = this.draft.registration(),
      profile = this.draft.profile(),
      prefs = this.draft.preferences(),
      saved = this.snapshot()?.savedApplication,
      localSubjects = this.draft.subjects(),
      localMedia = this.draft.teachingMedia();
    return {
      name: profile.name || [reg.firstName, reg.lastName].filter(Boolean).join(' '),
      email: reg.email || this.auth.authenticatedTeacher()?.email || this.session.current()?.identity?.email || '',
      mobile: reg.mobile,
      address: profile.street,
      district: profile.district || reg.districtCity || '',
      bio: profile.bio,
      qualification: prefs.qualification,
      occupation: this.draft.onboardingDetails()['current-occupation'] || saved?.occupation || '',
      stream: prefs.stream,
      primaryMedium: this.draft.onboardingDetails()['primary-medium'] || saved?.medium || '',
      grades: [...prefs.grades],
      subjects: localSubjects.length ? [...localSubjects] : [...(saved?.subjectNames ?? [])],
      medium: localMedia.length ? [...localMedia] : saved?.medium ? [saved.medium] : [],
      experience: this.draft.onboardingDetails()['teaching-experience'] || (saved?.occupation ? String(saved.experienceYears) : ''),
      additionalMonths: this.draft.onboardingDetails()['experience-months'] || String(saved?.experienceAdditionalMonths ?? 0),
      savedSubjectIds: localSubjects.length ? undefined : saved?.subjectIds,
      evidence: (this.snapshot()?.evidence ?? []).map((item) => ({ ...item })),
    };
  });
  readonly draftMatchesAccount = computed(
    () =>
      !this.auth.authenticatedTeacher() ||
      this.auth.authenticatedTeacher()!.email.toLowerCase() ===
        this.summary().email.trim().toLowerCase(),
  );
  readonly verifiedEmail = computed(
    () => !!this.summary().email && this.auth.isVerifiedFor(this.summary().email),
  );
  readonly state = computed(() =>
    this.busy() ? 'loading' : (this.snapshot()?.state ?? 'unavailable'),
  );
  readonly label = computed(() =>
    this.canSubmit()
      ? 'Ready for submission'
      : {
          loading:
            this.operation() === 'read' ? 'Checking application status' : 'Submission in progress',
          unavailable: 'Status unavailable',
          draft: 'Draft / Incomplete',
          pending: 'Pending review',
          'needs-information': 'Additional information required',
          approved: 'Approved',
          rejected: 'Rejected',
          suspended: 'Suspended',
        }[this.state()],
  );
  readonly guidance = computed(
    () =>
      ({
        loading: 'Please wait...',
        unavailable:
          'Application status is unavailable. Approval and publication cannot be confirmed.',
        draft: 'Complete the application requirements before submitting.',
        pending: 'Your application is awaiting review. No approval date has been confirmed.',
        'needs-information': 'Review the requested corrections before resubmitting.',
        approved: 'Teacher approval does not automatically publish your profile or classes.',
        rejected:
          'Review the decision below. Resubmission is available only when explicitly permitted.',
        suspended:
          'Your account is restricted. Publishing is unavailable; contact support for guidance.',
      })[this.state()],
  );
  readonly canEditEvidence = computed(
    () => !this.snapshot() || this.snapshot()?.state === 'draft' || this.canCorrect(),
  );
  readonly canCorrect = computed(
    () => !!this.snapshot()?.canCorrect && ['needs-information', 'rejected'].includes(this.state()),
  );
  readonly mayPublish = computed(
    () =>
      this.available &&
      !this.busy() &&
      this.snapshot()?.state === 'approved' &&
      this.snapshot()?.publicationEligible === true &&
      this.snapshot()?.ownerId === this.auth.authenticatedTeacher()?.id,
  );
  readonly missingFields = computed(
    () =>
      this.snapshot()?.requiredFields.filter((field) => {
        const value = this.summary()[field];
        return Array.isArray(value) ? !value.length : !value.trim();
      }) ?? [],
  );
  readonly missing = computed(() => {
    const messages: string[] = [];
    const summary = this.summary(),
      snapshot = this.snapshot();
    if (!summary.email.trim()) messages.push('Add the current registration email.');
    if (!this.verifiedEmail())
      messages.push('Verify the current registration email with the backend.');
    if (!this.available)
      messages.push('Application integration is unavailable. Submission is disabled.');
    if (!snapshot)
      messages.push('Required application and evidence policies have not been confirmed.');
    if (snapshot) {
      for (const field of snapshot.requiredFields) {
        const value = summary[field];
        if (Array.isArray(value) ? !value.length : !value.trim())
          messages.push('Complete the required profile information.');
      }
      for (const category of snapshot.requiredDocuments)
        if (
          !snapshot.evidence.some(
            (item) => item.category === category && item.review !== 'rejected',
          )
        )
          messages.push('Upload the required evidence and obtain backend confirmation.');
      if (
        ['needs-information', 'rejected'].includes(snapshot.state) &&
        !snapshot.correctionsComplete
      )
        messages.push('Complete requested corrections and confirm replacement uploads.');
      if (!snapshot.declarationsSatisfied)
        messages.push('Complete the required declarations under the approved policy.');
    }
    if (this.draft.identity.hasLocalOnlyFiles())
      messages.push(
        'Locally selected files are not upload receipts. Upload replacements before submission.',
      );
    if (this.available) {
      const identity = this.auth.authenticatedTeacher();
      if (!identity || identity.email.toLowerCase() !== summary.email.trim().toLowerCase())
        messages.push('Sign in as the owner of this registration before submitting.');
    }
    return [...new Set(messages)];
  });
  readonly canSubmit = computed(
    () =>
      this.available &&
      !this.busy() &&
      this.snapshot()?.state === 'draft' &&
      this.snapshot()?.canSubmit === true &&
      !this.missing().length,
  );
  readonly canResubmit = computed(
    () =>
      this.available &&
      !this.busy() &&
      this.canCorrect() &&
      this.snapshot()?.canResubmit === true &&
      !!this.snapshot()?.reference &&
      !!this.snapshot()?.version &&
      !this.missing().length,
  );
  refresh(): void {
    if (this.busy()) return;
    if (!this.port) {
      this.data.set(null);
      this.error.set('Application integration is unavailable. Submission is disabled.');
      return;
    }
    this.request(() => this.port!.readCurrent());
  }
  submit(): void {
    if (!this.canSubmit()) return;
    const payload = this.summary();
    this.request(() => this.port!.submitCurrent(payload), 'submit');
  }
  resubmit(): void {
    if (!this.canResubmit()) return;
    const data = this.snapshot()!,
      payload = this.summary();
    this.request(
      () =>
        this.port!.resubmitCurrent({ reference: data.reference, version: data.version }, payload),
      'resubmit',
    );
  }
  private request(
    operation: () => Observable<unknown>,
    kind: 'read' | 'submit' | 'resubmit' = 'read',
  ): void {
    const scope = this.scope();
    const owner = scope.identity?.id;
    if (!scope.session || scope.session.role !== 'teacher' || !owner) {
      this.data.set(null);
      this.error.set('Sign in as the owner of this registration before submitting.');
      return;
    }
    const epoch = ++this.epoch;
    this.operation.set(kind);
    this.busy.set(true);
    this.data.set(null);
    this.error.set('');
    this.acknowledgement.set('');
    let responded = false;
    try {
      this.requestSubscription = operation()
        .pipe(takeUntilDestroyed(this.injector.get(DestroyRef)))
        .subscribe({
          next: (value) => {
            if (epoch !== this.epoch || !this.same(scope)) return;
            responded = true;
            const snapshot = applicationSnapshot(value, owner);
            if (!snapshot || (kind !== 'read' && snapshot.state !== 'pending')) {
              this.data.set(null);
              this.acknowledgement.set('');
              this.error.set(
                'The application response could not be confirmed. Refresh status before trying again.',
              );
              return;
            }
            this.receiptScope = scope;
            this.data.set(snapshot);
            this.draft.identity.syncRemoteUploaded({
              'NIC Front': snapshot.evidence.some((item) => item.category === 'NIC Front'),
              'NIC Back': snapshot.evidence.some((item) => item.category === 'NIC Back'),
              'Facial Photograph': snapshot.evidence.some((item) => item.category === 'Facial Photograph'),
            });
            if (kind !== 'read')
              this.acknowledgement.set('Application receipt confirmed by the backend.');
          },
          error: (error) => {
            if (epoch !== this.epoch || !this.same(scope)) return;
            this.acknowledgement.set('');
            this.data.set(null);
            this.busy.set(false);
            this.error.set(
              error instanceof HttpErrorResponse && [401, 403].includes(error.status)
                ? 'Sign in again to retrieve your application status.'
                : error instanceof HttpErrorResponse && (error.error?.detail || error.error?.error || error.error?.title)
                  ? String(error.error.detail || error.error.error || error.error.title)
                  : error instanceof Error && !(error instanceof HttpErrorResponse)
                    ? error.message
                    : 'Application service could not be reached. Refresh status to check before retrying submission.',
            );
          },
          complete: () => {
            if (!this.destroyRef.destroyed && epoch === this.epoch && this.same(scope)) {
              this.busy.set(false);
              if (!responded)
                this.error.set(
                  'The application response could not be confirmed. Refresh status before trying again.',
                );
            }
          },
        });
    } catch {
      this.busy.set(false);
      this.error.set(
        'The application response could not be confirmed. Refresh status before trying again.',
      );
    }
  }
  logout(): void {
    void this.session.logout();
  }
}
