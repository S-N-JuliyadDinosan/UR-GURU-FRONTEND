import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';

interface NotificationDto {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAtUtc: string;
}

@Component({
  selector: 'ur-admin-notifications',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page">
      <header class="head">
        <div>
          <h1>Admin Notifications</h1>
          <p>Unread count: {{ unreadCount() }}</p>
        </div>
        <button type="button" class="btn" (click)="load()" [disabled]="isPreviewMode()">Refresh</button>
      </header>

      @if (isPreviewMode()) {
        <div class="notice">Preview mode is active. Sign in to load live admin notifications.</div>
      }

      <div class="list">
        @for (item of items(); track item.id) {
          <article class="card" [class.unread]="!item.isRead">
            <div>
              <strong>{{ item.title }}</strong>
              <p>{{ item.message }}</p>
              <small>{{ item.createdAtUtc | date: 'medium' }}</small>
            </div>
            @if (!item.isRead) {
              <button type="button" class="btn" (click)="markRead(item.id)">Mark read</button>
            }
          </article>
        } @empty {
          <p class="muted">No notifications available.</p>
        }
      </div>
    </section>
  `,
  styles: [`
    .page { padding: 20px; display: grid; gap: 16px; max-width: 860px; }
    .head { display: flex; justify-content: space-between; align-items: center; }
    .head h1 { margin: 0 0 4px; font-size: 22px; color: #0f172a; }
    .head p { margin: 0; font-size: 13px; color: #475569; }
    .list { display: grid; gap: 10px; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .card.unread { border-left: 4px solid #0d47ff; }
    .card p { margin: 4px 0; font-size: 13px; color: #334155; }
    .card small { font-size: 12px; color: #64748b; }
    .btn { padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-weight: 600; cursor: pointer; }
    .notice { background: #fef3c7; color: #92400e; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .muted { color: #64748b; font-size: 13px; }
  `],
})
export class NotificationsPageComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readonly items = signal<NotificationDto[]>([]);
  readonly unreadCount = signal(0);

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    if (!this.isPreviewMode()) {
      this.load();
    }
  }

  load(): void {
    this.api.get<{ items: NotificationDto[] }>('/notifications?page=1&pageSize=20').subscribe({
      next: (res) => this.items.set(res.items ?? []),
    });
    this.api.get<{ unreadCount: number }>('/notifications/unread-count').subscribe({
      next: (res) => this.unreadCount.set(res.unreadCount ?? 0),
    });
  }

  markRead(id: string): void {
    this.api.patch(`/notifications/${id}/read`, {}).subscribe({
      next: () => {
        this.items.update((curr) => curr.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
        this.unreadCount.update((c) => (c > 0 ? c - 1 : 0));
      },
    });
  }
}
