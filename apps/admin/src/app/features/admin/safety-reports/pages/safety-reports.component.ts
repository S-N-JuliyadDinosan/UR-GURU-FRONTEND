import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminPageHeaderComponent, AdminStatePanelComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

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
  imports: [CommonModule, AdminPageHeaderComponent, AdminStatePanelComponent, ColomboTimePipe],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="Safety Reports & Community Moderation"
        subtitle="Moderate community forum posts via the verified Admin Community Moderation endpoint."
        badge="Partial Module"
        badgeTone="warning"
      >
        <button type="button" class="adm-btn adm-btn-secondary" (click)="loadPosts()" [disabled]="isPreviewMode()">
          Refresh
        </button>
      </ur-admin-page-header>

      <ur-admin-state-panel
        mode="unavailable"
        title="Dedicated safety-report queue endpoints are not yet exposed"
        message="Incident and safety-report feeds are not yet available in the backend API; live community post moderation is available below."
      />

      @if (!canMutate()) {
        <div class="adm-banner adm-banner-warning">
          Read-only mode is active. Sign in as a live Admin account to hide or restore community posts.
        </div>
      }
      @if (statusMessage()) {
        <div class="adm-banner adm-banner-success">{{ statusMessage() }}</div>
      }
      @if (errorMessage()) {
        <div class="adm-banner adm-banner-danger">{{ errorMessage() }}</div>
      }

      @if (posts().length === 0) {
        <ur-admin-state-panel
          mode="empty"
          title="No community posts loaded"
          message="There are currently no community forum posts returned by the moderation feed."
        />
      } @else {
        <div class="adm-stack">
          @for (post of posts(); track post.id) {
            <article class="adm-card sr-card">
              <div class="sr-body">
                <strong>{{ post.title }}</strong>
                <p>{{ post.content }}</p>
                <small>By {{ post.authorDisplayName }} · {{ post.createdAtUtc | colomboTime }}</small>
              </div>
              <div class="adm-actions">
                <button type="button" class="adm-btn adm-btn-danger" (click)="moderate(post.id, 'Hidden')" [disabled]="!canMutate()">
                  Hide post
                </button>
                <button type="button" class="adm-btn adm-btn-secondary" (click)="moderate(post.id, 'Active')" [disabled]="!canMutate()">
                  Restore
                </button>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .adm-stack { display: grid; gap: 12px; }
    .sr-card { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
    .sr-body p { margin: 6px 0; font-size: 14px; color: var(--adm-ink-2); }
    .sr-body small { font-size: 12px; color: var(--adm-ink-3); }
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

  canMutate(): boolean {
    return !this.session.previewRole() && this.session.hasRole(['admin']);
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
