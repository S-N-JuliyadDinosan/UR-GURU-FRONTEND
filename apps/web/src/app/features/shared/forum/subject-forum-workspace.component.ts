import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TRANSLOCO_TRANSPILER, TranslocoService } from '@jsverse/transloco';
import { of } from 'rxjs';
import { SessionService } from '@ur/core/auth/session.service';
import {
  BIOLOGY_SUBJECT,
  COMBINED_MATHEMATICS_SUBJECT,
  type CurriculumSubjectOption,
} from '../../student/shared/curriculum-fallback.data';
import {
  CommunityForumService,
  CommunityLiveSubscription,
  ForumChangedEvent,
  ForumCommentDto,
  ForumFilterStreamDto,
  ForumPostDto,
} from './community-forum.service';

export type ForumSubjectLoadState = 'loading' | 'ready' | 'missing-setup' | 'no-subjects' | 'error';

export interface ForumSubjectOption extends CurriculumSubjectOption {
  code?: string;
  streamIds?: string[];
}

@Component({
  selector: 'ur-subject-forum-workspace',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './subject-forum-workspace.component.html',
  styleUrl: './subject-forum-workspace.component.scss',
})
export class SubjectForumWorkspaceComponent {
  private readonly forumService = inject(CommunityForumService);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly transloco = inject(TRANSLOCO_TRANSPILER, { optional: true })
    ? inject(TranslocoService, { optional: true })
    : null;
  private readonly activeLang = toSignal(this.transloco?.langChanges$ ?? of('en'), {
    initialValue: this.transloco?.getActiveLang() ?? 'en',
  });

  readonly role = input<'student' | 'teacher'>('student');
  readonly streams = input<ForumFilterStreamDto[]>([]);
  readonly subjects = input<ForumSubjectOption[]>([]);
  readonly enableStreamFilter = input(false);
  readonly subjectState = input<ForumSubjectLoadState>('loading');
  readonly subjectStateMessage = input('');
  readonly setupRoute = input('/student/subjects');
  readonly setupActionLabel = input('Complete academic setup');
  readonly isPreviewMode = input(false);
  readonly initialStreamId = input('');
  readonly initialSubjectId = input('');

  readonly retrySubjects = output<void>();
  readonly filterChange = output<{ streamId: string; subjectId: string }>();

  readonly selectedStreamId = signal('');
  readonly selectedSubjectId = signal('');
  readonly showComposer = signal(false);
  readonly posts = signal<ForumPostDto[]>([]);
  readonly postsPage = signal(1);
  readonly postsTotalPages = signal(0);
  readonly postsTotalCount = signal(0);
  readonly loadingPosts = signal(false);
  readonly postsError = signal('');

  readonly selectedPost = signal<ForumPostDto | null>(null);
  readonly comments = signal<ForumCommentDto[]>([]);
  readonly commentsPage = signal(1);
  readonly commentsTotalPages = signal(0);
  readonly commentsTotalCount = signal(0);
  readonly loadingComments = signal(false);
  readonly commentsError = signal('');

  readonly creatingPost = signal(false);
  readonly postingComment = signal(false);
  readonly reportingContent = signal(false);
  readonly statusMessage = signal('');
  readonly actionError = signal('');

  // Composer drafts (preserved on failure)
  newPostSubjectId = '';
  newPostTitle = '';
  newPostContent = '';

  // Reply drafts
  newCommentContent = '';
  readonly activeReplyTarget = signal<{ id: string; authorDisplayName: string } | null>(null);
  nestedReplyContent = '';

  // Report modal state
  readonly reportTarget = signal<{ postId: string | null; commentId: string | null; label: string } | null>(null);
  reportReason = 'Inaccurate or misleading academic explanation';
  readonly reportError = signal('');
  readonly reportReasonPresets = [
    'Inaccurate or misleading academic explanation',
    'Spam, off-topic, or promotional content',
    'Harassment or inappropriate language',
  ];

  readonly availableSubjects = computed(() => {
    const list = this.subjects();
    if (!this.enableStreamFilter()) return list;
    const streamId = this.selectedStreamId();
    if (!streamId) return list;
    return list.filter((s) => s.streamIds?.includes(streamId));
  });

  readonly hasActiveFilters = computed(() => Boolean(this.selectedStreamId() || this.selectedSubjectId()));

  readonly selectedStreamName = computed(() => {
    const id = this.selectedStreamId();
    return this.streams().find((s) => s.id === id)?.name ?? '';
  });

  readonly selectedSubjectName = computed(() => {
    const id = this.selectedSubjectId();
    return this.subjects().find((s) => s.id === id)?.name ?? '';
  });

  readonly activeFilterSummary = computed(() => {
    const sub = this.selectedSubjectName();
    const stream = this.selectedStreamName();
    if (sub && stream) return `${stream} · ${sub}`;
    if (sub) return sub;
    if (stream) return stream;
    return '';
  });

  private postsRequestToken = 0;
  private commentsRequestToken = 0;
  private liveSub: CommunityLiveSubscription | null = null;
  private lastAppliedInputKey: string | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.liveSub?.dispose();
      this.liveSub = null;
    });

    effect(() => {
      const preview = this.isPreviewMode();
      const state = this.subjectState();
      const list = this.subjects();
      const streamList = this.streams();
      const streamFilterEnabled = this.enableStreamFilter();
      const requestedStream = this.initialStreamId();
      const requestedSubject = this.initialSubjectId();

      untracked(() => {
        if (preview) {
          this.liveSub?.dispose();
          this.liveSub = null;
          if (streamFilterEnabled) {
            const validStream = requestedStream && streamList.some((s) => s.id === requestedStream) ? requestedStream : '';
            let validSubject = requestedSubject && list.some((s) => s.id === requestedSubject) ? requestedSubject : '';
            if (validStream && validSubject) {
              const sub = list.find((s) => s.id === validSubject);
              if (!sub?.streamIds?.includes(validStream)) {
                validSubject = '';
              }
            }
            const key = `preview|${validStream}|${validSubject}`;
            if (this.lastAppliedInputKey !== key) {
              this.lastAppliedInputKey = key;
              this.selectedStreamId.set(validStream);
              this.selectedSubjectId.set(validSubject);
              this.newPostSubjectId = validSubject;
            }
          } else if (!this.selectedSubjectId() && list.length > 0) {
            const initial =
              list.find((s) => s.id === requestedSubject)?.id ??
              list.find((s) => s.id === COMBINED_MATHEMATICS_SUBJECT.id)?.id ??
              list[0].id;
            this.selectedSubjectId.set(initial);
            this.newPostSubjectId = initial;
          }
          this.loadPreviewPosts();
          return;
        }

        if (state !== 'ready' || list.length === 0) {
          this.posts.set([]);
          this.selectedPost.set(null);
          this.comments.set([]);
          return;
        }

        if (streamFilterEnabled) {
          const validStream = requestedStream && streamList.some((s) => s.id === requestedStream) ? requestedStream : '';
          let validSubject = requestedSubject && list.some((s) => s.id === requestedSubject) ? requestedSubject : '';
          if (validStream && validSubject) {
            const sub = list.find((s) => s.id === validSubject);
            if (!sub?.streamIds?.includes(validStream)) {
              validSubject = '';
            }
          }
          const key = `${validStream}|${validSubject}`;
          if (this.lastAppliedInputKey !== key) {
            this.lastAppliedInputKey = key;
            if (this.selectedStreamId() !== validStream || this.selectedSubjectId() !== validSubject || this.posts().length === 0) {
              this.selectedStreamId.set(validStream);
              this.selectedSubjectId.set(validSubject);
              this.newPostSubjectId = validSubject;
              this.selectedPost.set(null);
              this.comments.set([]);
              this.loadPosts(1);
              this.syncLiveSubscription(validSubject);
            }
          }
          return;
        }

        const current = this.selectedSubjectId();
        const validCurrent = current && list.some((s) => s.id === current);
        if (!validCurrent) {
          const nextId = (requestedSubject && list.find((s) => s.id === requestedSubject)?.id) || list[0].id;
          this.selectedSubjectId.set(nextId);
          this.newPostSubjectId = nextId;
          this.loadPosts(1);
          this.syncLiveSubscription(nextId);
        }
      });
    });
  }

  t(key: string, fallback: string): string {
    this.activeLang();
    if (!this.transloco) return fallback;
    const translated = this.transloco.translate(key);
    return translated && translated !== key ? translated : fallback;
  }

  subjectNameForPost(post: ForumPostDto): string {
    return post.subjectName || this.subjects().find((s) => s.id === post.subjectId)?.name || '';
  }

  subjectTone(subject: { code?: string; name?: string } | ForumPostDto): 'bio' | 'chem' | 'phys' | 'maths' | 'default' {
    const code = ('subjectId' in subject ? subject.subjectCode : subject.code)?.toUpperCase() ?? '';
    const name = ('subjectId' in subject ? this.subjectNameForPost(subject) : subject.name)?.toLowerCase() ?? '';
    if (code === 'BIO' || name.includes('biology')) return 'bio';
    if (code === 'CHEM' || name.includes('chemistry')) return 'chem';
    if (code === 'PHYS' || name.includes('physics')) return 'phys';
    if (code === 'CMATH' || code === 'MATHS' || name.includes('math')) return 'maths';
    return 'default';
  }

  authorInitials(displayName: string): string {
    const parts = (displayName || 'U')
      .replaceAll('.', ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  closeThread(): void {
    this.selectedPost.set(null);
    this.comments.set([]);
    this.activeReplyTarget.set(null);
    this.nestedReplyContent = '';
    this.commentsError.set('');
    this.actionError.set('');
  }

  onStreamFilterChange(streamId: string): void {
    this.selectedStreamId.set(streamId);
    const currentSubject = this.selectedSubjectId();
    let nextSubject = currentSubject;
    if (streamId && currentSubject) {
      const sub = this.subjects().find((s) => s.id === currentSubject);
      if (!sub?.streamIds?.includes(streamId)) {
        nextSubject = '';
        this.selectedSubjectId.set('');
        this.newPostSubjectId = '';
      }
    }
    this.lastAppliedInputKey = `${this.isPreviewMode() ? 'preview|' : ''}${streamId}|${nextSubject}`;
    this.selectedPost.set(null);
    this.comments.set([]);
    this.activeReplyTarget.set(null);
    this.actionError.set('');
    this.statusMessage.set('');
    this.filterChange.emit({ streamId, subjectId: nextSubject });

    if (this.isPreviewMode()) {
      this.loadPreviewPosts();
      return;
    }
    this.loadPosts(1);
    this.syncLiveSubscription(nextSubject);
  }

  onSubjectFilterChange(subjectId: string): void {
    this.selectedSubjectId.set(subjectId);
    this.newPostSubjectId = subjectId;
    const streamId = this.selectedStreamId();
    this.lastAppliedInputKey = `${this.isPreviewMode() ? 'preview|' : ''}${streamId}|${subjectId}`;
    this.selectedPost.set(null);
    this.comments.set([]);
    this.activeReplyTarget.set(null);
    this.actionError.set('');
    this.statusMessage.set('');
    if (this.enableStreamFilter()) {
      this.filterChange.emit({ streamId, subjectId });
    }
    if (this.isPreviewMode()) {
      this.loadPreviewPosts();
      return;
    }
    if (subjectId || this.enableStreamFilter()) {
      this.loadPosts(1);
      this.syncLiveSubscription(subjectId);
    } else {
      this.posts.set([]);
    }
  }

  clearFilters(): void {
    this.selectedStreamId.set('');
    this.selectedSubjectId.set('');
    this.newPostSubjectId = '';
    this.lastAppliedInputKey = `${this.isPreviewMode() ? 'preview|' : ''}|`;
    this.selectedPost.set(null);
    this.comments.set([]);
    this.activeReplyTarget.set(null);
    this.actionError.set('');
    this.statusMessage.set('');
    this.filterChange.emit({ streamId: '', subjectId: '' });
    if (this.isPreviewMode()) {
      this.loadPreviewPosts();
      return;
    }
    this.loadPosts(1);
    this.syncLiveSubscription('');
  }

  openComposerForCurrentSubject(): void {
    if (this.selectedSubjectId()) {
      this.newPostSubjectId = this.selectedSubjectId();
    } else if (!this.enableStreamFilter() && !this.newPostSubjectId) {
      this.newPostSubjectId = this.subjects()[0]?.id ?? '';
    }
    this.showComposer.set(true);
  }

  loadPosts(page = this.postsPage()): void {
    if (this.isPreviewMode()) {
      this.loadPreviewPosts();
      return;
    }
    const subjectId = this.selectedSubjectId();
    const streamId = this.selectedStreamId();
    if (!this.enableStreamFilter() && !subjectId) {
      return;
    }

    const token = ++this.postsRequestToken;
    this.loadingPosts.set(true);
    this.postsError.set('');
    this.postsPage.set(page);

    this.forumService.listPosts({ streamId, subjectId }, page, 20).subscribe({
      next: (res) => {
        if (token !== this.postsRequestToken) return;
        this.loadingPosts.set(false);
        const items = res.items ?? [];
        this.posts.set(items);
        this.postsTotalPages.set(res.totalPages ?? 0);
        this.postsTotalCount.set(res.totalCount ?? items.length);

        const active = this.selectedPost();
        if (active) {
          const refreshed = items.find((p) => p.id === active.id);
          if (!refreshed && page === 1) {
            this.selectedPost.set(null);
            this.comments.set([]);
          } else if (refreshed) {
            this.selectedPost.set(refreshed);
          }
        }
      },
      error: (err) => {
        if (token !== this.postsRequestToken) return;
        this.loadingPosts.set(false);
        this.postsError.set(this.mapHttpError(err, 'Unable to load subject discussions.'));
      },
    });
  }

  selectPost(post: ForumPostDto): void {
    this.selectedPost.set(post);
    this.activeReplyTarget.set(null);
    this.nestedReplyContent = '';
    this.commentsError.set('');
    this.actionError.set('');
    this.loadComments(post.id, 1);
  }

  loadComments(postId: string, page = this.commentsPage()): void {
    if (this.isPreviewMode()) {
      this.comments.set([
        {
          id: 'preview-c1',
          forumPostId: postId,
          parentCommentId: null,
          content: 'Factorize first, mark the roots on a number line, and test one interval.',
          authorDisplayName: 'Ms. Nethmi Silva',
          authorRole: 'Teacher',
          isTeacherVerified: true,
          createdAtUtc: new Date().toISOString(),
          replies: [],
        },
      ]);
      this.commentsPage.set(1);
      this.commentsTotalPages.set(1);
      this.commentsTotalCount.set(1);
      return;
    }

    const token = ++this.commentsRequestToken;
    this.loadingComments.set(true);
    this.commentsError.set('');
    this.commentsPage.set(page);

    this.forumService.listComments(postId, page, 50).subscribe({
      next: (res) => {
        if (token !== this.commentsRequestToken) return;
        this.loadingComments.set(false);
        this.comments.set(res.items ?? []);
        this.commentsTotalPages.set(res.totalPages ?? 0);
        this.commentsTotalCount.set(res.totalCount ?? (res.items?.length ?? 0));
      },
      error: (err) => {
        if (token !== this.commentsRequestToken) return;
        this.loadingComments.set(false);
        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.handleModeratedOrMissingPost(postId);
          return;
        }
        this.commentsError.set(this.mapHttpError(err, 'Unable to load discussion replies.'));
      },
    });
  }

  createPost(): void {
    if (this.isPreviewMode() || this.creatingPost()) return;
    const subjectId = this.newPostSubjectId || this.selectedSubjectId();
    const title = this.newPostTitle.trim();
    const content = this.newPostContent.trim();
    if (!subjectId || !title || !content) {
      this.actionError.set('Choose a subject and enter both a title and question details.');
      return;
    }

    this.creatingPost.set(true);
    this.actionError.set('');
    this.statusMessage.set('');

    this.forumService.createPost({ subjectId, title, content }).subscribe({
      next: (created) => {
        this.creatingPost.set(false);
        this.newPostTitle = '';
        this.newPostContent = '';
        this.showComposer.set(false);
        this.statusMessage.set('Question published.');
        if (this.enableStreamFilter()) {
          const activeStream = this.selectedStreamId();
          const activeSubject = this.selectedSubjectId();
          const postedSubject = this.subjects().find((s) => s.id === subjectId);
          const streamMismatch = activeStream && !postedSubject?.streamIds?.includes(activeStream);
          const subjectMismatch = activeSubject && activeSubject !== subjectId;
          if (streamMismatch || subjectMismatch) {
            this.selectedStreamId.set(streamMismatch ? '' : activeStream);
            this.selectedSubjectId.set(subjectMismatch ? '' : activeSubject);
            this.lastAppliedInputKey = `${this.selectedStreamId()}|${this.selectedSubjectId()}`;
            this.filterChange.emit({ streamId: this.selectedStreamId(), subjectId: this.selectedSubjectId() });
            this.syncLiveSubscription(this.selectedSubjectId());
          }
          this.newPostSubjectId = this.selectedSubjectId();
        } else if (subjectId !== this.selectedSubjectId()) {
          this.selectedSubjectId.set(subjectId);
          this.syncLiveSubscription(subjectId);
        }
        this.loadPosts(1);
        this.selectPost(created);
      },
      error: (err) => {
        this.creatingPost.set(false);
        this.actionError.set(this.mapHttpError(err, 'Unable to publish question.'));
      },
    });
  }

  addComment(): void {
    const post = this.selectedPost();
    const content = this.newCommentContent.trim();
    if (this.isPreviewMode() || this.postingComment() || !post || !content) return;

    this.postingComment.set(true);
    this.actionError.set('');
    this.statusMessage.set('');

    this.forumService.createComment(post.id, { content, parentCommentId: null }).subscribe({
      next: () => {
        this.postingComment.set(false);
        this.newCommentContent = '';
        this.statusMessage.set(this.role() === 'teacher' ? 'Teacher answer posted.' : 'Reply posted.');
        this.loadComments(post.id, this.commentsPage());
        this.loadPosts(this.postsPage());
      },
      error: (err) => {
        this.postingComment.set(false);
        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.handleModeratedOrMissingPost(post.id);
          return;
        }
        this.actionError.set(this.mapHttpError(err, 'Unable to post reply.'));
      },
    });
  }

  startNestedReply(comment: ForumCommentDto): void {
    this.activeReplyTarget.set({ id: comment.id, authorDisplayName: comment.authorDisplayName });
    this.nestedReplyContent = '';
    this.actionError.set('');
  }

  cancelNestedReply(): void {
    this.activeReplyTarget.set(null);
    this.nestedReplyContent = '';
  }

  submitNestedReply(): void {
    const post = this.selectedPost();
    const target = this.activeReplyTarget();
    const content = this.nestedReplyContent.trim();
    if (this.isPreviewMode() || this.postingComment() || !post || !target || !content) return;

    this.postingComment.set(true);
    this.actionError.set('');

    this.forumService.createComment(post.id, { content, parentCommentId: target.id }).subscribe({
      next: () => {
        this.postingComment.set(false);
        this.activeReplyTarget.set(null);
        this.nestedReplyContent = '';
        this.statusMessage.set('Reply added.');
        this.loadComments(post.id, this.commentsPage());
        this.loadPosts(this.postsPage());
      },
      error: (err) => {
        this.postingComment.set(false);
        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.handleModeratedOrMissingPost(post.id);
          return;
        }
        this.actionError.set(this.mapHttpError(err, 'Unable to post nested reply.'));
      },
    });
  }

  openReportModal(postId: string | null, commentId: string | null, label: string): void {
    if (this.isPreviewMode()) return;
    this.reportTarget.set({ postId, commentId, label });
    this.reportReason = this.reportReasonPresets[0];
    this.reportError.set('');
  }

  closeReportModal(): void {
    this.reportTarget.set(null);
    this.reportError.set('');
  }

  submitReport(): void {
    const target = this.reportTarget();
    const reason = this.reportReason.trim();
    if (this.isPreviewMode() || this.reportingContent() || !target) return;
    if (reason.length < 5) {
      this.reportError.set('Please provide a reason of at least 5 characters.');
      return;
    }

    this.reportingContent.set(true);
    this.reportError.set('');
    this.statusMessage.set('');

    this.forumService
      .reportContent({
        postId: target.postId,
        commentId: target.commentId,
        reason,
      })
      .subscribe({
        next: (res) => {
          this.reportingContent.set(false);
          this.reportTarget.set(null);
          this.statusMessage.set(res.message || 'Content reported for moderator review.');
        },
        error: (err) => {
          this.reportingContent.set(false);
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.reportError.set('You have already reported this content.');
          } else {
            this.reportError.set(this.mapHttpError(err, 'Unable to submit report.'));
          }
        },
      });
  }

  private loadPreviewPosts(): void {
    const subId = this.selectedSubjectId();
    const streamId = this.selectedStreamId();
    const allPreviewPosts: ForumPostDto[] = [
      {
        id: 'preview-1',
        subjectId: COMBINED_MATHEMATICS_SUBJECT.id,
        subjectName: COMBINED_MATHEMATICS_SUBJECT.name,
        subjectCode: 'CMATH',
        title: 'How do you solve quadratic inequalities quickly?',
        content: 'Looking for a fast sign-chart method for A/L Combined Maths.',
        authorDisplayName: 'K. P.',
        authorRole: 'Student',
        isTeacherVerified: false,
        activeCommentCount: 1,
        createdAtUtc: new Date().toISOString(),
      },
      {
        id: 'preview-2',
        subjectId: BIOLOGY_SUBJECT.id,
        subjectName: BIOLOGY_SUBJECT.name,
        subjectCode: 'BIO',
        title: 'Light-dependent vs Calvin cycle ATP yield',
        content: 'How many ATP and NADPH molecules are consumed per glucose?',
        authorDisplayName: 'S. M.',
        authorRole: 'Student',
        isTeacherVerified: false,
        activeCommentCount: 0,
        createdAtUtc: new Date(Date.now() - 3600_000).toISOString(),
      },
    ];

    const filtered = allPreviewPosts.filter((post) => {
      if (subId && post.subjectId !== subId) return false;
      if (streamId && this.enableStreamFilter()) {
        const sub = this.subjects().find((s) => s.id === post.subjectId);
        if (!sub?.streamIds?.includes(streamId)) return false;
      }
      return true;
    });

    this.posts.set(filtered);
    this.postsTotalCount.set(filtered.length);
    this.postsTotalPages.set(filtered.length > 0 ? 1 : 0);
    if (this.selectedPost() && !filtered.some((p) => p.id === this.selectedPost()?.id)) {
      this.selectedPost.set(null);
      this.comments.set([]);
    }
  }

  private syncLiveSubscription(subjectId: string): void {
    if (this.isPreviewMode() || !subjectId) {
      this.liveSub?.dispose();
      this.liveSub = null;
      return;
    }
    if (!this.liveSub) {
      const token = this.session.current()?.accessToken ?? null;
      this.liveSub = this.forumService.createLiveSubscription(token, (evt) => this.handleLiveEvent(evt));
    }
    this.liveSub.watchSubject(subjectId);
  }

  private handleLiveEvent(event: ForumChangedEvent): void {
    if (!event || event.subjectId !== this.selectedSubjectId()) return;
    this.loadPosts(this.postsPage());
    const active = this.selectedPost();
    if (active && active.id === event.postId) {
      if (event.change === 'ContentModerated' && !event.commentId) {
        this.handleModeratedOrMissingPost(active.id);
      } else {
        this.loadComments(active.id, this.commentsPage());
      }
    }
  }

  private handleModeratedOrMissingPost(postId: string): void {
    this.posts.update((list) => list.filter((p) => p.id !== postId));
    if (this.selectedPost()?.id === postId) {
      this.selectedPost.set(null);
      this.comments.set([]);
    }
    this.actionError.set('This discussion is no longer available (it may have been removed by a moderator).');
  }

  private mapHttpError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 401) return 'Session expired. Please sign in again.';
      if (err.status === 403) return 'You do not have permission to access this forum action.';
      if (err.status === 429) return 'You are posting too quickly. Please wait a moment and try again.';
      if (err.status === 0) return 'Network error while contacting UR GURU API.';
      return err.error?.detail || err.error?.message || fallback;
    }
    return fallback;
  }
}
