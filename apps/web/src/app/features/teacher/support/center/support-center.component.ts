import { Component, ElementRef, ViewChild, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { TeacherSupport, SupportLoad } from '../../teacher-support.service';
import { SupportKind, SupportLabels, CaseStatus } from '../../teacher-support.model';
@Component({
  selector: 'ur-teacher-support-center',
  imports: [RouterLink, TutorTextPipe],
  templateUrl: './support-center.component.html',
  styleUrl: './support-center.component.css',
})
export class SupportCenterComponent {
  readonly reportProblem = input(false);
  protected readonly support = inject(TeacherSupport);
  protected readonly language = inject(LanguagePreference);
  protected readonly reviewing = signal(false);
  protected readonly localError = signal('');
  protected readonly entries: { kind: SupportKind; label: string; summary: string }[] = [
    {
      kind: 'support',
      label: 'General support',
      summary: 'Get help with your account or teaching tools.',
    },
    {
      kind: 'complaint',
      label: 'Confidential complaint',
      summary: 'Describe an operational concern privately.',
    },
    {
      kind: 'safety',
      label: 'Report a safety concern',
      summary: 'Use the confidential safeguarding channel.',
    },
    {
      kind: 'privacy',
      label: 'Privacy assistance',
      summary: 'Request personal-data access, correction or deletion review.',
    },
  ];
  protected readonly heading = computed(
    () => this.entries.find((e) => e.kind === this.support.kind())!.label,
  );
  protected readonly rows = computed(() => {
    const term = this.support.loadedSearch().toLocaleLowerCase(this.language.current());
    return (
      this.support
        .history()
        ?.items.filter(
          (r) =>
            !term ||
            (r.reference + ' ' + (r.subject ?? ''))
              .toLocaleLowerCase(this.language.current())
              .includes(term),
        ) ?? []
    );
  });
  protected readonly operationText = computed(() => {
    const op = this.support.operation();
    return {
      idle: '',
      checking: 'Checking current support access…',
      pending: 'Awaiting case submission acknowledgement…',
      uncertain: 'Submission outcome unknown. Do not submit again.',
      reconciling: 'Reconciling this submission…',
      confirmed: 'Receipt confirmed. This does not confirm review, staff delivery or resolution.',
      'not-applied': 'No case was created. Your private draft is retained.',
      'check-failed': 'Access could not be checked. Nothing was submitted. Draft retained.',
      'context-changed': 'Support permissions changed. Private drafts were cleared.',
    }[op];
  });
  @ViewChild('compose', { static: true }) private compose!: ElementRef<HTMLDialogElement>;
  @ViewChild('caseDetail', { static: true }) private caseDetail!: ElementRef<HTMLDialogElement>;
  @ViewChild('reviewHeading') set reviewHeading(el: ElementRef<HTMLElement> | undefined) {
    if (el && this.compose.nativeElement.open) el.nativeElement.focus();
  }
  @ViewChild('category') set category(el: ElementRef<HTMLSelectElement> | undefined) {
    if (el && this.compose.nativeElement.open) el.nativeElement.focus();
  }
  private opener: HTMLElement | null = null;
  private detailOpener: HTMLElement | null = null;
  constructor() {
    effect(() => {
      if (!this.support.authenticated() || this.support.state() === 'denied') {
        for (const d of [this.compose, this.caseDetail])
          if (d?.nativeElement.open) d.nativeElement.close();
      }
      if (!this.support.selected() && this.caseDetail?.nativeElement.open)
        this.caseDetail.nativeElement.close();
      if (this.support.operation() === 'context-changed' && this.compose?.nativeElement.open)
        this.compose.nativeElement.close();
    });
  }
  ngOnInit() {
    if (this.reportProblem()) this.support.choose('support');
    this.support.ensure();
  }
  protected label(labels: SupportLabels | null | undefined) {
    return labels?.[this.language.current()] ?? '';
  }
  protected choose(kind: SupportKind) {
    this.support.choose(kind);
    this.localError.set('');
  }
  protected stateText(s: SupportLoad) {
    return {
      unavailable: 'This support service is unavailable.',
      unauthorized: 'Sign in with an authenticated Tutor account to access your own cases.',
      loading: 'Loading authorized support information…',
      ready: 'Only your authorized case information is shown.',
      error: 'Support information could not be retrieved. Retry the read safely.',
      invalid: 'Support information could not be verified.',
      denied: 'Support access denied. Protected details have been cleared.',
      limited: 'Rate limit reached. Follow the server retry guidance.',
    }[s];
  }
  protected status(s: CaseStatus) {
    return {
      submitted: 'Submitted',
      'under-review': 'Under review',
      'awaiting-information': 'Awaiting information',
      resolved: 'Resolved',
      closed: 'Closed',
      unknown: 'Unknown case status',
    }[s];
  }
  protected categoryLabel() {
    return this.label(
      this.support.policy()?.categories.find((c) => c.key === this.support.draft().categoryKey)
        ?.labels,
    );
  }
  protected caseCategory(key: string) {
    return this.label(
      this.support.policy()?.categories.find((category) => category.key === key)?.labels,
    );
  }
  protected purpose() {
    const purpose = this.support
      .policy()
      ?.categories.find((c) => c.key === this.support.draft().categoryKey)?.purpose;
    return purpose
      ? {
          access: 'Personal-data access request',
          correction: 'Personal-data correction request',
          'deletion-review': 'Personal-data deletion review request',
        }[purpose]
      : '';
  }
  protected date(v: string) {
    return new Intl.DateTimeFormat(this.language.current(), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Colombo',
    }).format(Date.parse(v));
  }
  protected open(event: Event) {
    if (!this.support.canCreate()) return;
    this.opener = event.currentTarget as HTMLElement;
    this.reviewing.set(false);
    this.localError.set('');
    this.compose.nativeElement.showModal();
  }
  protected close(cancel = false) {
    if (cancel) this.support.cancelDraft();
    this.compose.nativeElement.close();
  }
  protected closed() {
    this.reviewing.set(false);
    this.localError.set('');
    if (this.opener?.isConnected) this.opener.focus();
    this.opener = null;
  }
  protected review(event: SubmitEvent) {
    event.preventDefault();
    const policy = this.support.policy(),
      d = this.support.draft();
    if (
      !this.support.valid() ||
      !this.label(policy?.categories.find((c) => c.key === d.categoryKey)?.labels) ||
      (d.referenceId &&
        !this.label(policy?.references.find((r) => r.id === d.referenceId)?.labels)) ||
      (this.support.kind() === 'privacy' && !this.label(this.support.context()?.privacyNotice))
    ) {
      this.localError.set('Check approved categories, references and content limits.');
      return;
    }
    this.localError.set('');
    this.reviewing.set(true);
  }
  protected confirm() {
    if (this.reviewing()) this.support.submit();
  }
  protected openDetail(id: string, event: Event) {
    if (!this.support.select(id)) return;
    this.detailOpener = event.currentTarget as HTMLElement;
    this.caseDetail.nativeElement.showModal();
  }
  protected closeDetail() {
    this.caseDetail.nativeElement.close();
  }
  protected detailClosed() {
    this.support.closeDetail();
    if (this.detailOpener?.isConnected) this.detailOpener.focus();
    this.detailOpener = null;
  }
}
