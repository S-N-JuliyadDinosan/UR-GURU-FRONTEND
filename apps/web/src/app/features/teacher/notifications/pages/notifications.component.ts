import { TutorTextPipe } from '../../tutor-text.pipe';
import { TutorActivity } from '../../tutor-activity.service';
import { TutorDraftService } from '../../tutor-draft.service';
import { AssignmentStore } from '../../assignment-store.service';
import { SessionService } from '@ur/core/auth/session.service';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'ur-teacher-notifications',
  imports: [TutorTextPipe, RouterLink],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class NotificationsPageComponent {
  protected readonly role = inject(SessionService).previewRole;
  private readonly data = inject(TutorActivity);
  private readonly tutor = inject(TutorDraftService);
  private readonly assignments = inject(AssignmentStore);
  protected readonly updates = computed(() => [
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
  ]);
}
