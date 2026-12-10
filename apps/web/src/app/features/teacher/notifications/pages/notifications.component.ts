import { TutorTextPipe } from '../../tutor-text.pipe';
import { TutorActivity } from '../../tutor-activity.service';
import { TutorDraftService } from '../../tutor-draft.service';
import { AssignmentStore } from '../../assignment-store.service';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface BackendNotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
}

@Component({
  selector: 'ur-teacher-notifications',
  imports: [TutorTextPipe, RouterLink],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class NotificationsPageComponent implements OnInit {
  private readonly session = inject(SessionService);
  private readonly api = inject(ApiClient, { optional: true });
  protected readonly role = this.session.previewRole;
  private readonly data = inject(TutorActivity);
  private readonly tutor = inject(TutorDraftService);
  private readonly assignments = inject(AssignmentStore);

  readonly liveItems = signal<readonly BackendNotificationItem[]>([]);
  readonly loadingLive = signal(false);

  readonly liveError = signal(false);
  protected readonly live = computed(() => !this.role() && !!this.session.current()?.accessToken);

  ngOnInit(): void {
    this.loadNotifications();
  }

  protected loadNotifications(): void {
    if (!this.live() || !this.api) return;
    this.liveError.set(false);
    this.loadingLive.set(true);
    this.api.get<{ items: BackendNotificationItem[] }>('/notifications/?page=1&pageSize=50').subscribe({
      next: (res) => {
        this.loadingLive.set(false);
        this.liveItems.set(res?.items ?? []);
      },
      error: () => {
        this.loadingLive.set(false);
        this.liveError.set(true);
      },
    });
  }

  protected readonly updates = computed(() => {
    if (!this.role() && this.session.current()?.accessToken) {
      return this.liveItems().map((n) => ({
        title: n.title,
        detail: n.message,
        picture: n.type.toLowerCase().includes('payout') || n.type.toLowerCase().includes('payment') ? 'card' : 'bell',
        route: '/teacher/dashboard',
        query: {},
      }));
    }
    return [
    {
      title: 'Tutor profile verification',
      detail: Object.keys(this.tutor.documents()).length + ' documents saved · Application Draft',
      picture: 'bell',
      route: '/teacher/verification',
      query: {},
    },
    ...this.data
      .today()
      .map((row) => ({
        title: 'Class reminder',
        detail: row.title + ' · ' + row.subject + ' · ' + row.time,
        picture: 'calendar',
        route: '/teacher/schedule',
        query: {},
      })),
    ...(this.assignments.pending()
      ? [
          {
            title: 'Assignments awaiting review',
            detail: this.assignments.pending() + ' local submissions',
            picture: 'students',
            route: '/teacher/assignments',
            query: {},
          },
        ]
      : []),
    ...(this.data.payments().length
      ? [
          {
            title: 'Payout statement',
            detail: 'View your latest transaction history',
            picture: 'card',
            route: '/teacher/earnings',
            query: { step: 'transactions' },
          },
        ]
      : []),
    ];
  });
}
