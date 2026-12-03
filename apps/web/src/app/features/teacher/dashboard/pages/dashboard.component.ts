import { TeacherFinance } from '../../teacher-finance.service';
import { NotificationBellComponent } from '../../notification-bell.component';
import { formatMoney } from '../../teacher-finance.model';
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
import { TeacherAccount } from '../../teacher-account.service';
import { ConfirmedLesson } from '../../teacher-account.model';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';

@Component({
  selector: 'ur-teacher-dashboard',
  imports: [TutorTextPipe, RouterLink, NgTemplateOutlet, LucideAngularModule, NotificationBellComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardPageComponent {
  protected readonly account = inject(TeacherAccount);
  protected readonly finance = inject(TeacherFinance);
  private readonly language = inject(LanguagePreference);
  ngOnInit(): void {
    this.account.refreshProfile();
    this.account.refreshDashboard();
    this.finance.openOverview();
    if (this.application.available && !this.application.snapshot()) this.application.refresh();
  }
  protected readonly application = inject(TeacherApplication);
  protected readonly bell = Bell;
  protected readonly page = inject(ActivatedRoute).snapshot.data['page'];
  protected readonly data = inject(TutorActivity);
  protected readonly assignmentStore = inject(AssignmentStore);
  protected readonly greeting = computed(() => {
    const hour = Number(
      new Intl.DateTimeFormat('en', {
        timeZone: 'Asia/Colombo',
        hour: 'numeric',
        hourCycle: 'h23',
      }).format(this.account.clock.now()),
    );
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  });
  protected formatLesson(lesson: ConfirmedLesson): string {
    return new Intl.DateTimeFormat(this.language.current(), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: lesson.timezone,
    }).format(Date.parse(lesson.startsAt));
  }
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
      label: this.account.preview() ? 'Teaching Subjects' : 'Active class offerings',
      value: this.account.preview()
        ? String(this.tutor.subjects().length)
        : this.account.dashboard()?.activeOfferings === null || !this.account.dashboard()
          ? '—'
          : String(this.account.dashboard()!.activeOfferings),
      description: this.account.preview()
        ? this.tutor.subjects().join(', ') || 'Private local draft'
        : this.account.dashboard()?.activeOfferings !== null && this.account.dashboard()
          ? 'Confirmed account data'
          : 'Statistics unavailable',
    },
    {
      icon: Users,
      label: 'Students',
      value: this.account.preview()
        ? String(this.data.enrolled().length)
        : this.account.dashboard()?.enrolledStudents === null || !this.account.dashboard()
          ? '—'
          : String(this.account.dashboard()!.enrolledStudents),
      description: this.account.preview()
        ? 'Development preview data'
        : this.account.dashboard()?.enrolledStudents !== null && this.account.dashboard()
          ? 'Confirmed account data'
          : 'Statistics unavailable',
    },
    {
      icon: CalendarDays,
      label: 'Upcoming Classes',
      value: this.account.dashboard()?.sessions ? String(this.account.upcoming().length) : '—',
      description: this.account.dashboard()?.sessions
        ? 'Confirmed future sessions'
        : 'Class schedule data is currently unavailable.',
    },
    {
      icon: Wallet,
      label: 'Gross Earnings',
      value: formatMoney(this.finance.report()?.summary?.gross, this.language.current()),
      description: this.finance.report()?.summary?.gross ? 'Current reporting period' : 'Earnings unavailable. No confirmed amount has been received.',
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
    {
      icon: Users,
      label: 'Edit profile',
      description: 'Manage your private profile',
      route: '/teacher/profile',
    },
    {
      icon: CalendarDays,
      label: 'Batches',
      description: 'Manage private batch drafts',
      route: '/teacher/batches',
    },
    {
      icon: CalendarDays,
      label: 'Live sessions',
      description: 'Live session integration is unavailable',
      route: '/teacher/live-sessions',
    },
    {
      icon: BookOpen,
      label: 'Learning Resources',
      description: 'Manage teaching materials',
      route: '/teacher/resources',
    },
    {
      icon: Wallet,
      label: 'Help & Support',
      description: 'Get help with your account',
      route: '/teacher/support',
    },
  ];
}
