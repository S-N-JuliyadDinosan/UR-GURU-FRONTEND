import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { BIOLOGY_SUBJECT, COMBINED_MATHEMATICS_SUBJECT, type CurriculumSubjectOption } from '../../shared/curriculum-fallback.data';

interface ForumPost {
  id: string;
  subjectId: string;
  title: string;
  content: string;
  authorDisplayName: string;
  authorRole: string;
  isTeacherVerified: boolean;
  activeCommentCount: number;
  createdAtUtc: string;
}

interface ForumComment {
  id: string;
  forumPostId: string;
  parentCommentId?: string | null;
  content: string;
  authorDisplayName: string;
  authorRole: string;
  isTeacherVerified: boolean;
  createdAtUtc: string;
  replies?: ForumComment[];
}

interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

@Component({
  selector: 'ur-student-forum',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="forum-page">
      <header class="forum-header">
        <div>
          <span class="kicker">Student Community</span>
          <h1>Subject Discussion Forum</h1>
          <p>Ask questions, share study notes, and discuss topics with peers and verified teachers.</p>
        </div>
        @if (isPreviewMode()) {
          <span class="preview-pill">Preview mode — sign in to post or report</span>
        }
      </header>

      <div class="forum-controls">
        <label class="subject-filter">
          <span>Filter by subject</span>
          <select [(ngModel)]="selectedSubjectId" name="selectedSubjectId" (change)="loadPosts()">
            <option value="">All subjects</option>
            @for (sub of subjects(); track sub.id) {
              <option [value]="sub.id">{{ sub.name }}</option>
            }
          </select>
        </label>
        <button type="button" class="btn-secondary" (click)="loadPosts()" [disabled]="loadingPosts()">
          {{ loadingPosts() ? 'Refreshing...' : 'Refresh' }}
        </button>
      </div>

      @if (errorMessage()) {
        <div class="alert-error" role="alert">{{ errorMessage() }}</div>
      }
      @if (statusMessage()) {
        <div class="alert-ok">{{ statusMessage() }}</div>
      }

      <section class="composer-card" aria-label="Create new post">
        <h2>Start a discussion</h2>
        <form class="composer-form" (ngSubmit)="createPost()">
          <div class="composer-row">
            <select [(ngModel)]="newPostSubjectId" name="newPostSubjectId" aria-label="Select subject" required>
              <option value="" disabled>Select subject</option>
              @for (sub of subjects(); track sub.id) {
                <option [value]="sub.id">{{ sub.name }}</option>
              }
            </select>
            <input
              type="text"
              [(ngModel)]="newPostTitle"
              name="newPostTitle"
              placeholder="Question or topic title"
              required
              maxlength="160"
            />
          </div>
          <textarea
            [(ngModel)]="newPostContent"
            name="newPostContent"
            rows="3"
            placeholder="Describe your question or topic..."
            required
          ></textarea>
          <div class="composer-actions">
            <button type="submit" class="btn-primary" [disabled]="creatingPost() || isPreviewMode()">
              {{ creatingPost() ? 'Posting...' : 'Publish post' }}
            </button>
          </div>
        </form>
      </section>

      <div class="forum-grid">
        <section class="posts-list" aria-label="Forum posts">
          @if (loadingPosts()) {
            <p class="muted">Loading discussions...</p>
          } @else if (posts().length === 0) {
            <div class="empty-card">No discussions found for this filter yet.</div>
          } @else {
            @for (post of posts(); track post.id) {
              <article
                class="post-card"
                [class.selected]="selectedPost()?.id === post.id"
                (click)="selectPost(post)"
              >
                <div class="post-meta">
                  <span class="author">{{ post.authorDisplayName }}</span>
                  @if (post.isTeacherVerified) {
                    <span class="verified-badge">Verified Teacher</span>
                  }
                  <span class="date">{{ post.createdAtUtc | date: 'mediumDate' }}</span>
                </div>
                <h3>{{ post.title }}</h3>
                <p>{{ post.content }}</p>
                <div class="post-footer">
                  <span>{{ post.activeCommentCount }} replies</span>
                  <button
                    type="button"
                    class="link-btn"
                    (click)="$event.stopPropagation(); reportContent(post.id, null)"
                    [disabled]="isPreviewMode()"
                  >
                    Report
                  </button>
                </div>
              </article>
            }
          }
        </section>

        <section class="thread-panel" aria-label="Selected post thread">
          @if (selectedPost(); as post) {
            <div class="thread-head">
              <h2>{{ post.title }}</h2>
              <p class="thread-meta">By {{ post.authorDisplayName }} · {{ post.authorRole }}</p>
              <p class="thread-body">{{ post.content }}</p>
            </div>

            <form class="reply-form" (ngSubmit)="addComment()">
              <textarea
                [(ngModel)]="newCommentContent"
                name="newCommentContent"
                rows="2"
                placeholder="Write a helpful reply..."
                required
              ></textarea>
              <button type="submit" class="btn-primary" [disabled]="postingComment() || isPreviewMode()">
                {{ postingComment() ? 'Sending...' : 'Reply' }}
              </button>
            </form>

            <div class="comments-list">
              @if (loadingComments()) {
                <p class="muted">Loading replies...</p>
              } @else if (comments().length === 0) {
                <p class="muted">No replies yet. Be the first to respond.</p>
              } @else {
                @for (comment of comments(); track comment.id) {
                  <div class="comment-card">
                    <div class="comment-meta">
                      <strong>{{ comment.authorDisplayName }}</strong>
                      @if (comment.isTeacherVerified) {
                        <span class="verified-badge">Teacher</span>
                      }
                      <span>{{ comment.createdAtUtc | date: 'short' }}</span>
                      <button
                        type="button"
                        class="link-btn"
                        (click)="reportContent(null, comment.id)"
                        [disabled]="isPreviewMode()"
                      >
                        Report
                      </button>
                    </div>
                    <p>{{ comment.content }}</p>
                  </div>
                }
              }
            </div>
          } @else {
            <div class="empty-card">Select a discussion to view and post replies.</div>
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    .forum-page { padding: 20px; max-width: 1120px; margin: 0 auto; display: grid; gap: 16px; }
    .forum-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .kicker { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #0d47ff; }
    .forum-header h1 { margin: 4px 0; font-size: 24px; color: #0f172a; }
    .forum-header p { margin: 0; color: #475569; font-size: 14px; }
    .preview-pill { background: #fef3c7; color: #92400e; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .forum-controls { display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap; }
    .subject-filter { display: grid; gap: 4px; font-size: 12px; font-weight: 600; color: #334155; }
    .subject-filter select, .composer-row select, .composer-row input, textarea {
      padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; background: #fff;
    }
    .composer-card, .post-card, .thread-panel, .empty-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px;
    }
    .composer-card h2 { margin: 0 0 10px; font-size: 16px; color: #0f172a; }
    .composer-form { display: grid; gap: 10px; }
    .composer-row { display: grid; grid-template-columns: 220px 1fr; gap: 10px; }
    .forum-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 16px; align-items: start; }
    .posts-list { display: grid; gap: 10px; }
    .post-card { cursor: pointer; transition: border-color 0.15s; }
    .post-card.selected { border-color: #0d47ff; box-shadow: 0 0 0 1px #0d47ff; }
    .post-card h3 { margin: 6px 0; font-size: 15px; color: #0f172a; }
    .post-card p { margin: 0 0 8px; font-size: 13px; color: #475569; }
    .post-meta, .post-footer, .comment-meta { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: 12px; color: #64748b; }
    .verified-badge { background: #dbeafe; color: #1d4ed8; padding: 2px 8px; border-radius: 999px; font-weight: 600; font-size: 11px; }
    .btn-primary { background: #0d47ff; color: #fff; border: none; border-radius: 8px; padding: 8px 16px; font-weight: 600; cursor: pointer; }
    .btn-secondary { background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 14px; font-weight: 600; cursor: pointer; }
    .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }
    .link-btn { background: none; border: none; color: #dc2626; font-size: 12px; cursor: pointer; padding: 0; }
    .reply-form { display: grid; gap: 8px; margin: 12px 0; }
    .comments-list { display: grid; gap: 10px; }
    .comment-card { background: #f8fafc; border-radius: 8px; padding: 10px 12px; }
    .comment-card p { margin: 6px 0 0; font-size: 13px; color: #1e293b; }
    .alert-error { background: #fef2f2; color: #b91c1c; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .alert-ok { background: #f0fdf4; color: #166534; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .muted { color: #64748b; font-size: 13px; }
    @media (max-width: 900px) {
      .forum-grid, .composer-row { grid-template-columns: 1fr; }
    }
  `],
})
export class ForumPageComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readonly subjects = signal<CurriculumSubjectOption[]>([BIOLOGY_SUBJECT, COMBINED_MATHEMATICS_SUBJECT]);
  readonly posts = signal<ForumPost[]>([]);
  readonly selectedPost = signal<ForumPost | null>(null);
  readonly comments = signal<ForumComment[]>([]);
  readonly loadingPosts = signal(false);
  readonly loadingComments = signal(false);
  readonly creatingPost = signal(false);
  readonly postingComment = signal(false);
  readonly reportingContent = signal(false);
  readonly errorMessage = signal('');
  readonly statusMessage = signal('');

  selectedSubjectId = '';
  newPostSubjectId = '';
  newPostTitle = '';
  newPostContent = '';
  newCommentContent = '';

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    this.loadSubjects();
    this.loadPosts();
  }

  private loadSubjects(): void {
    if (this.isPreviewMode()) return;
    this.api.get<{ studentProfile?: { streamId?: string; grade?: number; medium?: string } | null }>('/users/me').subscribe({
      next: (me) => {
        const sp = me?.studentProfile;
        if (sp?.streamId && sp?.grade && sp?.medium) {
          this.fetchEligibleSubjects(sp.streamId, sp.grade, sp.medium);
        } else {
          this.api.get<{ id: string }[]>('/curriculum/streams').subscribe({
            next: (streams) => {
              if (streams?.length) {
                this.fetchEligibleSubjects(streams[0].id, 12, 'English');
              }
            },
          });
        }
      },
    });
  }

  private fetchEligibleSubjects(streamId: string, grade: number, medium: string): void {
    const q = new URLSearchParams({ streamId, grade: String(grade), medium });
    this.api.get<CurriculumSubjectOption[]>(`/curriculum/subjects?${q.toString()}`).subscribe({
      next: (list) => {
        this.subjects.set(list ?? []);
        if (list?.length && !this.newPostSubjectId) {
          this.newPostSubjectId = list[0].id;
        }
      },
    });
  }

  loadPosts(): void {
    if (this.isPreviewMode()) {
      if (this.selectedSubjectId && this.selectedSubjectId !== COMBINED_MATHEMATICS_SUBJECT.id) {
        this.posts.set([]);
        this.selectedPost.set(null);
        this.comments.set([]);
        return;
      }
      this.posts.set([
        {
          id: 'preview-1',
          subjectId: COMBINED_MATHEMATICS_SUBJECT.id,
          title: 'How do you solve quadratic inequalities quickly?',
          content: 'Looking for a fast sign-chart method for A/L Combined Maths.',
          authorDisplayName: 'Kasun Perera',
          authorRole: 'Student',
          isTeacherVerified: false,
          activeCommentCount: 1,
          createdAtUtc: new Date().toISOString(),
        },
      ]);
      return;
    }

    this.loadingPosts.set(true);
    this.errorMessage.set('');
    const query = new URLSearchParams({ page: '1', pageSize: '20' });
    if (this.selectedSubjectId) {
      query.set('subjectId', this.selectedSubjectId);
    }
    this.api.get<PagedResult<ForumPost>>(`/community/posts?${query.toString()}`).subscribe({
      next: (res) => {
        this.loadingPosts.set(false);
        this.posts.set(res.items ?? []);
      },
      error: (err) => {
        this.loadingPosts.set(false);
        this.errorMessage.set(err?.error?.message || 'Unable to load community posts.');
      },
    });
  }

  selectPost(post: ForumPost): void {
    this.selectedPost.set(post);
    if (this.isPreviewMode()) {
      this.comments.set([
        {
          id: 'preview-c1',
          forumPostId: post.id,
          content: 'Factorize first, mark the roots on a number line, and test one interval.',
          authorDisplayName: 'Ms. Nethmi Silva',
          authorRole: 'Teacher',
          isTeacherVerified: true,
          createdAtUtc: new Date().toISOString(),
        },
      ]);
      return;
    }

    this.loadingComments.set(true);
    this.api.get<PagedResult<ForumComment>>(`/community/posts/${post.id}/comments?page=1&pageSize=50`).subscribe({
      next: (res) => {
        this.loadingComments.set(false);
        this.comments.set(res.items ?? []);
      },
      error: () => {
        this.loadingComments.set(false);
        this.comments.set([]);
      },
    });
  }

  createPost(): void {
    if (this.isPreviewMode() || !this.newPostSubjectId || !this.newPostTitle.trim() || !this.newPostContent.trim()) {
      return;
    }
    this.creatingPost.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');
    this.api
      .post<ForumPost>('/community/posts', {
        subjectId: this.newPostSubjectId,
        title: this.newPostTitle.trim(),
        content: this.newPostContent.trim(),
      })
      .subscribe({
        next: (created) => {
          this.creatingPost.set(false);
          this.newPostTitle = '';
          this.newPostContent = '';
          this.statusMessage.set('Post published.');
          this.posts.update((curr) => [created, ...curr]);
          this.selectPost(created);
        },
        error: (err) => {
          this.creatingPost.set(false);
          this.errorMessage.set(err?.error?.message || 'Unable to publish post.');
        },
      });
  }

  addComment(): void {
    const post = this.selectedPost();
    if (this.isPreviewMode() || !post || !this.newCommentContent.trim()) {
      return;
    }
    this.postingComment.set(true);
    this.errorMessage.set('');
    this.api
      .post<ForumComment>(`/community/posts/${post.id}/comments`, {
        content: this.newCommentContent.trim(),
        parentCommentId: null,
      })
      .subscribe({
        next: (created) => {
          this.postingComment.set(false);
          this.newCommentContent = '';
          this.comments.update((curr) => [...curr, created]);
        },
        error: (err) => {
          this.postingComment.set(false);
          this.errorMessage.set(err?.error?.message || 'Unable to post reply.');
        },
      });
  }

  reportContent(postId: string | null, commentId: string | null): void {
    if (this.isPreviewMode() || this.reportingContent()) return;
    this.reportingContent.set(true);
    this.api
      .post('/community/reports', {
        postId,
        commentId,
        reason: 'Reported by student from community forum',
      })
      .subscribe({
        next: () => {
          this.reportingContent.set(false);
          this.statusMessage.set('Content reported for moderator review.');
        },
        error: (err) => {
          this.reportingContent.set(false);
          this.errorMessage.set(err?.error?.message || 'Unable to submit report.');
        },
      });
  }
}
