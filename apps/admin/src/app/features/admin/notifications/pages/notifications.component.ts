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
      <button type="button" class="adm-btn" (click)="load()" [disabled]="loading()">Refresh</button>
    </ur-admin-page-header>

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
  readonly loading = signal(false);
  readonly busyId = signal<string | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('Notifications');
  readonly errorMsg = signal('');

  ngOnInit(): void {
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
    this.stateMode.set('loading');
    this.api.listNotifications(this.page(), 20).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No notifications');
          this.errorMsg.set('You have no staff notifications.');
        }
      },
      error: () => {
        this.loading.set(false);
        this.stateMode.set('error');
        this.stateHeading.set('Unable to load notifications');
        this.errorMsg.set('Please try again.');
      },
    });
  }

  goToPage(next: number): void {
    this.page.set(next);
    this.load();
  }

  markRead(id: string): void {
    this.busyId.set(id);
    this.api.markNotificationRead(id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.items.update((list) => list.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      },
      error: () => {
        this.busyId.set(null);
        this.stateMode.set('error');
        this.errorMsg.set('Failed to update notification status.');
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
