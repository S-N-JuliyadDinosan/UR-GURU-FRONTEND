import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, StaffNotificationItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-notifications',
  standalone: true,
  imports: [CommonModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Staff Notifications"
      subtitle="Account notifications and linked administrative cases."
    >
      @if (unreadCount() !== null) {
        <ur-admin-status-badge [label]="unreadCount() + ' unread'" [tone]="unreadCount()! > 0 ? 'info' : 'neutral'" />
      }
      <button type="button" class="adm-btn" (click)="load()" [disabled]="loading()">Refresh</button>
    </ur-admin-page-header>

    <div class="tabs-bar" role="tablist" aria-label="Notification read status">
      <button type="button" role="tab" [attr.aria-selected]="readFilter() === 'all'" class="adm-btn" [class.primary]="readFilter() === 'all'" (click)="setFilter('all')">All</button>
      <button type="button" role="tab" [attr.aria-selected]="readFilter() === 'unread'" class="adm-btn" [class.primary]="readFilter() === 'unread'" (click)="setFilter('unread')">Unread</button>
      <button type="button" role="tab" [attr.aria-selected]="readFilter() === 'read'" class="adm-btn" [class.primary]="readFilter() === 'read'" (click)="setFilter('read')">Read</button>
    </div>

    @if (actionError()) {
      <div class="adm-banner adm-banner-danger" role="alert">{{ actionError() }}</div>
    }

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel
        [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'"
        [heading]="stateHeading()"
        [message]="errorMsg()"
        [showRetry]="stateMode() === 'error'"
        (retry)="load()"
      />
    } @else {
      <div class="notif-list">
        @for (n of items(); track n.id) {
          <article class="adm-card notif-card" [class.unread]="!n.isRead">
            <div class="notif-head">
              <div class="notif-title">
                <strong>{{ n.title }}</strong>
                <ur-admin-status-badge [label]="n.isRead ? 'Read' : 'Unread'" [tone]="n.isRead ? 'neutral' : 'info'" />
              </div>
              <span class="meta">{{ n.createdAtUtc | colomboTime }}</span>
            </div>
            <p class="notif-body">{{ n.message }}</p>
            <div class="notif-actions">
              @if (caseRoute(n); as link) {
                <a class="adm-btn" [routerLink]="link">Open linked case</a>
              }
              @if (!n.isRead) {
                <button type="button" class="adm-btn primary" [disabled]="busyId() === n.id" (click)="markRead(n.id)">
                  {{ busyId() === n.id ? 'Saving...' : 'Mark as read' }}
                </button>
              }
            </div>
          </article>
        }
      </div>

      <ur-admin-pagination [page]="page()" [totalPages]="totalPages()" [totalCount]="totalCount()" (pageChange)="goToPage($event)" />
    }
  `,
  styles: [`
    .tabs-bar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
    .notif-list { display: grid; gap: 12px; }
    .notif-card { display: grid; gap: 10px; }
    .notif-card.unread { border-left: 4px solid #0d47ff; }
    .notif-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .notif-title { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .meta { font-size: 12px; color: #64748b; }
    .notif-body { margin: 0; font-size: 14px; color: #334155; }
    .notif-actions { display: flex; gap: 10px; flex-wrap: wrap; }
  `],
})
export class NotificationsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly items = signal<StaffNotificationItem[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly unreadCount = signal<number | null>(null);
  readonly readFilter = signal<'all' | 'unread' | 'read'>('all');
  readonly loading = signal(false);
  readonly busyId = signal<string | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('Notifications');
  readonly errorMsg = signal('');
  readonly actionError = signal('');

  ngOnInit(): void {
    this.load();
  }

  setFilter(next: 'all' | 'unread' | 'read'): void {
    this.readFilter.set(next);
    this.page.set(1);
    this.load();
  }

  load(): void {
    if (this.session.previewRole()) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Unavailable in preview mode');
      this.errorMsg.set('Sign in with a live staff account to load notifications.');
      return;
    }

    this.loading.set(true);
    this.actionError.set('');
    this.stateMode.set('loading');
    const isReadParam = this.readFilter() === 'unread' ? false : this.readFilter() === 'read' ? true : undefined;
    this.api.getUnreadNotificationCount().subscribe({
      next: (c) => this.unreadCount.set(c.unreadCount),
      error: () => this.unreadCount.set(null),
    });
    this.api.listNotifications(this.page(), 20, isReadParam).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No notifications');
          this.errorMsg.set('You have no staff notifications matching this filter.');
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.stateMode.set('error');
        this.stateHeading.set('Unable to load notifications');
        this.errorMsg.set(err?.error?.detail || 'Please try again.');
      },
    });
  }

  goToPage(next: number): void {
    this.page.set(next);
    this.load();
  }

  markRead(id: string): void {
    this.busyId.set(id);
    this.actionError.set('');
    this.api.markNotificationRead(id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.items.update((list) => list.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
        this.unreadCount.update((c) => (c !== null && c > 0 ? c - 1 : c));
      },
      error: (err) => {
        this.busyId.set(null);
        this.actionError.set(err?.error?.detail || 'Failed to update notification status.');
      },
    });
  }

  caseRoute(n: StaffNotificationItem): string | null {
    if (!n.relatedEntityId) return null;
    if (n.relatedEntityType === 'TeacherProfile') return `/admin/teacher-approvals/final/${n.relatedEntityId}`;
    if (n.relatedEntityType === 'Refund') return `/admin/payments-refunds/${n.relatedEntityId}`;
    if (n.relatedEntityType === 'DemoVideo') return `/admin/demo-moderation/${n.relatedEntityId}`;
    return null;
  }
}
