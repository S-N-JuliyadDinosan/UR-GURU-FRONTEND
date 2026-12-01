import { Component, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { TeacherCommunity, ForumState } from '../../community.service';
import { ForumVisibility, ForumAuthor, validReportInput } from '../../community.model';

@Component({
  selector: 'ur-teacher-community',
  imports: [RouterLink, TutorTextPipe],
  templateUrl: './community.component.html',
  styleUrl: './community.component.css',
})
export class CommunityPageComponent {
  protected readonly forum = inject(TeacherCommunity);
  protected readonly language = inject(LanguagePreference);
  protected readonly localError = signal('');
  protected readonly reviewingReport = signal(false);
  protected readonly postSubjects = computed(
    () => this.forum.context()?.subjects.filter((s) => s.post && s.browse) ?? [],
  );
  protected readonly browseSubjects = computed(
    () => this.forum.context()?.subjects.filter((s) => s.browse) ?? [],
  );
  protected readonly postMedia = computed(
    () => this.postSubjects().find((s) => s.id === this.forum.draft().subjectId)?.media ?? [],
  );
  protected readonly filterMedia = computed(() => [
    ...new Set(
      this.browseSubjects()
        .filter((s) => !this.forum.query().subjectId || s.id === this.forum.query().subjectId)
        .flatMap((s) => s.media),
    ),
  ]);
  protected readonly visiblePosts = computed(() => {
    const term = this.forum.loadedSearch().toLocaleLowerCase(this.language.current());
    return (
      this.forum
        .feed()
        ?.items.filter(
          (p) =>
            !term ||
            ((p.title ?? '') + ' ' + (p.body ?? ''))
              .toLocaleLowerCase(this.language.current())
              .includes(term),
        ) ?? []
    );
  });
  protected readonly emptyText = computed(() =>
    this.forum.loadedSearch()
      ? 'No loaded posts match this search.'
      : this.forum.feed()?.total === 0
        ? 'No authorized discussions match these filters.'
        : 'No loaded discussions. The total is unavailable.',
  );
  protected readonly operationText = computed(() => {
    const s = this.forum.operation(),
      r = this.forum.receipt();
    if (s === 'idle') return '';
    if (s === 'confirmed')
      return r?.input.kind === 'report'
        ? 'Report receipt confirmed. Moderation is handled separately.'
        : r?.input.kind === 'reply'
          ? r.comment?.visibility === 'pending-review'
            ? 'Reply received for review.'
            : 'Reply confirmed by the service.'
          : r?.post?.visibility === 'pending-review'
            ? 'Post received for review.'
            : 'Post confirmed by the service.';
    return {
      checking: 'Checking current forum eligibility…',
      pending: 'Awaiting server confirmation…',
      uncertain: 'Submission outcome unknown. Reconcile before trying again.',
      reconciling: 'Reconciling the submission…',
      'not-applied': 'The service confirmed no change was applied. Your draft is retained.',
      'check-failed': 'Eligibility could not be checked. Nothing was submitted. Draft retained.',
      'context-changed': 'Forum permissions changed. Private drafts were cleared.',
    }[s];
  });
  @ViewChild('compose', { static: true }) private compose!: ElementRef<HTMLDialogElement>;
  @ViewChild('discussion', { static: true }) private discussion!: ElementRef<HTMLDialogElement>;
  @ViewChild('report', { static: true }) private report!: ElementRef<HTMLDialogElement>;
  @ViewChild('reportConfirmation') set reportConfirmation(
    value: ElementRef<HTMLElement> | undefined,
  ) {
    if (value && this.report?.nativeElement.open) value.nativeElement.focus();
  }
  @ViewChild('reportReason') set reportReason(value: ElementRef<HTMLSelectElement> | undefined) {
    if (value && this.report?.nativeElement.open) value.nativeElement.focus();
  }
  private composeOpener: HTMLElement | null = null;
  private discussionOpener: HTMLElement | null = null;
  private reportOpener: HTMLElement | null = null;
  constructor() {
    effect(() => {
      if (!this.forum.authenticated() || this.forum.state() === 'denied') {
        [this.compose, this.discussion, this.report].forEach((d) => {
          if (d?.nativeElement.open) d.nativeElement.close();
        });
      }
      if (!this.forum.selected() && this.discussion?.nativeElement.open)
        this.discussion.nativeElement.close();
      if (!this.forum.reportTarget() && this.report?.nativeElement.open)
        this.report.nativeElement.close();
    });
  }
  ngOnInit(): void {
    this.forum.ensure();
  }
  protected stateText(state: ForumState): string {
    return {
      unavailable: 'Community integration is unavailable.',
      unauthorized: 'Sign in with an authenticated Tutor account to view the forum.',
      loading: 'Loading authorized academic discussions…',
      ready: 'Authorized subject-based academic discussions',
      error: 'Community information could not be retrieved. Retry the read safely.',
      invalid: 'Community data could not be verified.',
      denied: 'Community access denied. Refresh your account permissions.',
      restricted: 'Forum participation or discussion access is restricted.',
      limited: 'Rate limit reached. Follow the server retry guidance.',
    }[state];
  }
  protected status(state: ForumVisibility): string {
    return {
      visible: 'Visible',
      'pending-review': 'Pending review',
      restricted: 'Restricted',
      hidden: 'Hidden',
      removed: 'Removed',
      unknown: 'Unknown status',
    }[state];
  }
  protected badge(a: ForumAuthor): string {
    return a.badge === 'verified-teacher'
      ? 'Verified teacher'
      : a.badge === 'none'
        ? 'Participant'
        : 'Author status unconfirmed';
  }
  protected date(s: string): string {
    return new Intl.DateTimeFormat(this.language.current(), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Colombo',
    }).format(Date.parse(s));
  }
  protected subjectLabel(id: string): string {
    return this.forum.context()?.subjects.find((s) => s.id === id)?.label ?? 'Subject unavailable';
  }
  protected filters(event: SubmitEvent): void {
    event.preventDefault();
    const f = event.currentTarget as HTMLFormElement;
    const value = (name: string) =>
      (f.elements.namedItem(name) as HTMLSelectElement)?.value || null;
    this.localError.set(
      this.forum.filter({ subjectId: value('subject'), medium: value('medium'), cursor: null })
        ? ''
        : 'Choose authorized subject and medium filters.',
    );
  }
  protected subjectChanged(id: string): void {
    this.forum.editPost({ subjectId: id, medium: null });
  }
  protected openCompose(event: Event): void {
    if (!this.forum.canPost()) return;
    this.composeOpener = event.currentTarget as HTMLElement;
    this.compose.nativeElement.showModal();
  }
  protected closeCompose(cancel = false): void {
    if (cancel) this.forum.cancelPost();
    this.compose.nativeElement.close();
  }
  protected composeClosed(): void {
    if (this.composeOpener?.isConnected) this.composeOpener.focus();
    this.composeOpener = null;
  }
  protected openDiscussion(id: string, event: Event): void {
    if (!this.forum.select(id)) return;
    this.discussionOpener = event.currentTarget as HTMLElement;
    this.discussion.nativeElement.showModal();
  }
  protected closeDiscussion(): void {
    this.discussion.nativeElement.close();
  }
  protected discussionClosed(): void {
    this.forum.closeDiscussion();
    if (this.discussionOpener?.isConnected) this.discussionOpener.focus();
    this.discussionOpener = null;
  }
  protected openReport(kind: 'post' | 'comment', id: string, event: Event): void {
    if (!this.forum.chooseReport(kind, id)) return;
    this.reportOpener = event.currentTarget as HTMLElement;
    this.reviewingReport.set(false);
    this.localError.set('');
    this.report.nativeElement.showModal();
  }
  protected closeReport(cancel = false): void {
    if (cancel) this.forum.cancelReport();
    this.report.nativeElement.close();
  }
  protected reportClosed(): void {
    if (!this.forum.locked()) this.forum.cancelReport();
    if (this.reportOpener?.isConnected) this.reportOpener.focus();
    this.reportOpener = null;
    this.reviewingReport.set(false);
  }
  protected reviewReport(event: SubmitEvent): void {
    event.preventDefault();
    const c = this.forum.context(),
      target = this.forum.reportTarget(),
      d = this.forum.reportDraft();
    if (
      !c ||
      !target ||
      !validReportInput(
        {
          kind: 'report',
          contextRevision: c.revision,
          target,
          reasonKey: d.reasonKey,
          explanation: d.explanation.trim() ? d.explanation : null,
        },
        c,
        target,
      ) ||
      !c.reportReasons.find((r) => r.key === d.reasonKey)?.labels[this.language.current()]
    ) {
      this.localError.set('Choose an approved reason and permitted explanation.');
      return;
    }
    this.localError.set('');
    this.reviewingReport.set(true);
  }
  protected reasonLabel(): string {
    return (
      this.forum.context()?.reportReasons.find((r) => r.key === this.forum.reportDraft().reasonKey)
        ?.labels[this.language.current()] ?? 'Reason unavailable in selected language'
    );
  }
}
