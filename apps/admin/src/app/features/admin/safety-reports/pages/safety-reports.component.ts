import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';

interface ForumPost {
  id: string;
  title: string;
  content: string;
  authorDisplayName: string;
  createdAtUtc: string;
}

@Component({
  selector: 'ur-admin-safety-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page">
      <header class="head">
        <div>
          <h1>Safety Reports &amp; Community Moderation</h1>
          <p>Moderate community forum posts via the verified Admin Community Moderation endpoint.</p>
        </div>
        <button type="button" class="btn" (click)="loadPosts()" [disabled]="isPreviewMode()">Refresh</button>
      </header>

      <div class="info-note">
        Note: Dedicated safety-report queue endpoints (such as incident/support report feeds) are not yet exposed in the backend API; community post moderation is live below.
      </div>

      @if (isPreviewMode()) {
        <div class="notice">Preview mode is active. Sign in as Admin or Operations to moderate live community content.</div>
      }
      @if (statusMessage()) {
        <div class="ok">{{ statusMessage() }}</div>
      }
      @if (errorMessage()) {
        <div class="error">{{ errorMessage() }}</div>
      }

      <div class="list">
        @for (post of posts(); track post.id) {
          <article class="card">
            <div class="card-body">
              <strong>{{ post.title }}</strong>
              <p>{{ post.content }}</p>
              <small>By {{ post.authorDisplayName }} · {{ post.createdAtUtc | date: 'medium' }}</small>
            </div>
            <div class="card-actions">
              <button type="button" class="btn danger" (click)="moderate(post.id, 'Hidden')" [disabled]="isPreviewMode()">
                Hide post
              </button>
              <button type="button" class="btn" (click)="moderate(post.id, 'Active')" [disabled]="isPreviewMode()">
                Restore
              </button>
            </div>
          </article>
        } @empty {
          <p class="muted">No community posts loaded.</p>
        }
      </div>
    </section>
  `,
  styles: [`
    .page { padding: 20px; display: grid; gap: 16px; max-width: 920px; }
    .head { display: flex; justify-content: space-between; align-items: center; }
    .head h1 { margin: 0 0 4px; font-size: 22px; color: #0f172a; }
    .head p { margin: 0; font-size: 13px; color: #475569; }
    .info-note { background: #eff6ff; color: #1e40af; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .notice { background: #fef3c7; color: #92400e; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .ok { background: #f0fdf4; color: #166534; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .error { background: #fef2f2; color: #b91c1c; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .list { display: grid; gap: 10px; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .card-body p { margin: 4px 0; font-size: 13px; color: #334155; }
    .card-body small { font-size: 12px; color: #64748b; }
    .card-actions { display: flex; gap: 8px; }
    .btn { padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-weight: 600; cursor: pointer; }
    .btn.danger { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
    .muted { color: #64748b; font-size: 13px; }
  `],
})
export class SafetyReportsPageComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readonly posts = signal<ForumPost[]>([]);
  readonly statusMessage = signal('');
  readonly errorMessage = signal('');

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    if (!this.isPreviewMode()) {
      this.loadPosts();
    }
  }

  loadPosts(): void {
    this.api.get<{ items: ForumPost[] }>('/community/posts?page=1&pageSize=20').subscribe({
      next: (res) => this.posts.set(res.items ?? []),
      error: (err) => this.errorMessage.set(err?.error?.message || 'Unable to load community posts.'),
    });
  }

  moderate(contentId: string, status: 'Hidden' | 'Active'): void {
    this.statusMessage.set('');
    this.errorMessage.set('');
    this.api
      .patch(`/admin/community/content/${contentId}/status?contentType=post`, {
        status,
        reason: `Moderated to ${status} by administrator`,
      })
      .subscribe({
        next: () => this.statusMessage.set(`Post ${contentId} updated to ${status}.`),
        error: (err) => this.errorMessage.set(err?.error?.message || 'Unable to update content status.'),
      });
  }
}
