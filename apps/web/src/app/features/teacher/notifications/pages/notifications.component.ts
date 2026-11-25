import { SessionService } from '@ur/core/auth/session.service';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'ur-teacher-notifications',
  imports: [RouterLink],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class NotificationsPageComponent {
  protected readonly role = inject(SessionService).previewRole;
  protected readonly updates = [
    { title:'Tutor profile verification', detail:'Your application status is Draft', picture:'bell', route:'/teacher/verification' },
    { title:'Class reminder', detail:'Grade 12 Combined Mathematics · 10:00 AM', picture:'calendar', route:'/teacher/schedule' },
    { title:'New student enrollment', detail:'Review your sample enrollments', picture:'students', route:'/teacher/students' },
    { title:'Payout statement', detail:'View your latest transaction history', picture:'card', route:'/teacher/earnings', query:{ step:'transactions' } },
  ];
}
