import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import {
  BookOpen,
  CalendarDays,
  Inbox,
  LayoutGrid,
  LifeBuoy,
  LucideAngularModule,
  Radio,
  SquarePen,
  UserCog,
  Users,
  Wallet,
} from 'lucide-angular';
import { AssignmentStore } from '../../assignment-store.service';
import { ConfirmedLesson } from '../../teacher-account.model';
import { TeacherAccount } from '../../teacher-account.service';
import { TeacherApplication } from '../../teacher-application.service';
import { TutorActivity } from '../../tutor-activity.service';
import { TutorDraftService } from '../../tutor-draft.service';
import { TutorTextPipe } from '../../tutor-text.pipe';

@Component({
  selector: 'ur-teacher-dashboard',
  imports: [TutorTextPipe, RouterLink, NgTemplateOutlet, LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardPageComponent implements OnInit {
  protected readonly account = inject(TeacherAccount);
  protected readonly application = inject(TeacherApplication);
  protected readonly page = inject(ActivatedRoute).snapshot.data['page'];
  protected readonly data = inject(TutorActivity);
  protected readonly assignmentStore = inject(AssignmentStore);
  protected readonly tutor = inject(TutorDraftService);
  private readonly language = inject(LanguagePreference);

  ngOnInit(): void {
    this.account.refreshProfile();
    this.account.refreshDashboard();
    if (this.application.available && !this.application.snapshot()) {
      this.application.refresh();
    }
  }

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

  protected readonly displayName = computed(
    () =>
      this.account.profile()?.displayName?.trim() ||
      this.account.currentSession()?.user?.fullName?.trim() ||
      'Tutor',
  );

  protected readonly profileVisibility = computed(() => {
    if (this.account.profileBusy()) return 'Loading...';
    const profile = this.account.profile() as
      | (ReturnType<TeacherAccount['profile']> & {
          isPublished?: boolean;
          visibility?: string;
        })
      | null;
    if (!profile) return 'Unavailable';
    if (typeof profile.isPublished === 'boolean') {
      return profile.isPublished ? 'Published' : 'Unpublished';
    }
    if (profile.visibility === 'Published' || profile.visibility === 'Unpublished') {
      return profile.visibility;
    }
    return 'Unavailable';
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

  protected readonly scheduled = computed(() =>
    this.page === 'schedule' ? this.data.schedule() : this.data.today(),
  );

  protected readonly overviewIcon = LayoutGrid;
  protected readonly actionIcon = BookOpen;

  protected readonly metrics = computed(() => {
    const busy = this.account.dashboardBusy();
    const dash = this.account.dashboard();
    const isPreview = this.account.preview();

    const offeringsVal = isPreview
      ? this.tutor.subjects().length
      : dash?.activeOfferings ?? null;
    const studentsVal = isPreview
      ? this.data.enrolled().length
      : dash?.enrolledStudents ?? null;
    const upcomingCount = dash?.sessions ? this.account.upcoming().length : null;
    const earningsObj = dash?.earnings ?? null;

    return [
      {
        icon: BookOpen,
        tone: 'mint',
        label: isPreview ? 'Teaching Subjects' : 'Active class offerings',
        value: busy && offeringsVal === null ? '…' : offeringsVal === null ? '—' : String(offeringsVal),
        description: isPreview
          ? this.tutor.subjects().join(', ') || 'Private local draft'
          : offeringsVal === null
            ? 'Statistics unavailable'
            : offeringsVal === 0
              ? 'None published'
              : 'Confirmed account data',
      },
      {
        icon: Users,
        tone: 'aqua',
        label: 'Students',
        value: busy && studentsVal === null ? '…' : studentsVal === null ? '—' : String(studentsVal),
        description: isPreview
          ? 'Development preview data'
          : studentsVal === null
            ? 'Statistics unavailable'
            : studentsVal === 0
              ? 'None enrolled'
              : 'Confirmed account data',
      },
      {
        icon: CalendarDays,
        tone: 'amber',
        label: 'Upcoming classes',
        value: busy && upcomingCount === null ? '…' : upcomingCount === null ? '—' : String(upcomingCount),
        description:
          upcomingCount === null
            ? 'Unavailable'
            : upcomingCount === 0
              ? 'Nothing scheduled'
              : 'Confirmed future sessions',
      },
      {
        icon: Wallet,
        tone: 'sky',
        label: 'Gross earnings',
        value: isPreview
          ? 'LKR ' + this.data.gross().toLocaleString()
          : busy && !earningsObj
            ? '…'
            : earningsObj
              ? `${earningsObj.currency} ${earningsObj.amount.toLocaleString()}`
              : '—',
        description: isPreview
          ? 'Development preview data'
          : !earningsObj
            ? 'Unavailable'
            : earningsObj.amount === 0
              ? 'No payouts yet'
              : 'Backend earnings only',
      },
    ];
  });

  protected readonly actions = [
    {
      icon: BookOpen,
      tone: 'mint',
      label: 'Create Subject',
      description: 'Start a new subject',
      route: '/teacher/classes',
      query: { step: 'create' },
    },
    {
      icon: SquarePen,
      tone: 'aqua',
      label: 'Create Assignment',
      description: 'Add an assignment',
      route: '/teacher/assignments',
      query: { step: 'create' },
    },
    {
      icon: Users,
      tone: 'amber',
      label: 'My Students',
      description: 'Review student progress',
      route: '/teacher/students',
    },
    {
      icon: Inbox,
      tone: 'sky',
      label: 'Manage Classes',
      description: 'Create or update classes',
      route: '/teacher/classes',
    },
    {
      icon: CalendarDays,
      tone: 'lavender',
      label: 'Schedule',
      description: 'View class schedule',
      route: '/teacher/schedule',
    },
    {
      icon: Radio,
      tone: 'rose',
      label: 'Live sessions',
      description: 'Live session integration is unavailable',
      route: '/teacher/live-sessions',
    },
    {
      icon: Inbox,
      tone: 'mint',
      label: 'Tutor Inbox',
      description: 'Open your tutor inbox',
      route: '/teacher/inbox',
    },
    {
      icon: CalendarDays,
      tone: 'aqua',
      label: 'Batches',
      description: 'Manage private batch drafts',
      route: '/teacher/batches',
    },
    {
      icon: BookOpen,
      tone: 'sky',
      label: 'Learning Resources',
      description: 'Manage teaching materials',
      route: '/teacher/resources',
    },
    {
      icon: UserCog,
      tone: 'amber',
      label: 'Edit profile',
      description: 'Manage your private profile',
      route: '/teacher/profile',
    },
    {
      icon: LifeBuoy,
      tone: 'lavender',
      label: 'Help & Support',
      description: 'Get help with your account',
      route: '/teacher/support',
    },
  ];

  protected readonly dashboardActions = this.actions.slice(0, 6);
}
