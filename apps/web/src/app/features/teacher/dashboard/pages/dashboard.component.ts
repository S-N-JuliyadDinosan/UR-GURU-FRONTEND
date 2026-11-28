import { TeacherApplication } from '../../teacher-application.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { TutorActivity } from '../../tutor-activity.service';
import { AssignmentStore } from '../../assignment-store.service';
import { TutorDraftService } from '../../tutor-draft.service';
import {
  Bell,
  BookOpen,
  Users,
  CalendarDays,
  Wallet,
  SquarePen,
  LucideAngularModule,
} from 'lucide-angular';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-teacher-dashboard',
  imports: [TutorTextPipe, RouterLink, NgTemplateOutlet, LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardPageComponent {
  protected readonly application = inject(TeacherApplication);
  protected readonly bell = Bell;
  protected readonly page = inject(ActivatedRoute).snapshot.data['page'];
  protected readonly previewRole = inject(SessionService).previewRole;
  private readonly session = inject(SessionService);
  protected readonly privateDraftAccess = computed(
    () =>
      this.previewRole() === 'teacher' ||
      (!!this.session.current?.()?.identity && this.session.hasRole(['teacher'])),
  );
  protected readonly data = inject(TutorActivity);
  protected readonly assignmentStore = inject(AssignmentStore);
  private readonly hour = new Date().getHours();
  protected readonly greeting =
    this.hour < 12 ? 'Good morning' : this.hour < 18 ? 'Good afternoon' : 'Good evening';
  protected readonly activity = [
    {
      icon: '📝',
      title: 'Pending Assignments',
      detail: 'Review student submissions',
      route: '/teacher/assignments',
    },
    {
      icon: '👥',
      title: 'New Enrollments',
      detail: 'View your enrolled students',
      route: '/teacher/students',
    },
    {
      icon: '💬',
      title: 'Unread Messages',
      detail: 'Open your tutor inbox',
      route: '/teacher/inbox',
    },
  ];
  protected readonly tutor = inject(TutorDraftService);
  protected readonly scheduled = computed(() =>
    this.page === 'schedule' ? this.data.schedule() : this.data.today(),
  );
  protected readonly metrics = computed(() => [
    {
      icon: BookOpen,
      label: 'Teaching Subjects',
      value: String(this.tutor.subjects().length),
      description: this.tutor.subjects().join(', ') || 'Manage your subjects',
    },
    {
      icon: Users,
      label: 'Students',
      value: String(this.data.enrolled().length),
      description: 'In your student directory',
    },
    {
      icon: CalendarDays,
      label: 'Upcoming Classes',
      value: String(this.data.schedule().length),
      description: 'Saved class drafts',
    },
    {
      icon: Wallet,
      label: 'Gross Earnings',
      value: 'LKR ' + this.data.gross().toLocaleString(),
      description: 'Before platform commission',
    },
  ]);
  protected readonly actions = [
    {
      icon: BookOpen,
      label: 'Create Subject',
      description: 'Start a new subject',
      route: '/teacher/classes',
      query: { step: 'create' },
    },
    {
      icon: SquarePen,
      label: 'Create Assignment',
      description: 'Add an assignment',
      route: '/teacher/assignments',
      query: { step: 'create' },
    },
    {
      icon: Users,
      label: 'My Students',
      description: 'Review student progress',
      route: '/teacher/students',
    },
  ];
}
