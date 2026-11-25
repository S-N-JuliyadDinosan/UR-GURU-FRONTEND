import { BookOpen, Users, CalendarDays, Wallet, SquarePen, LucideAngularModule } from 'lucide-angular';
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-teacher-dashboard',
  imports: [RouterLink, NgTemplateOutlet, LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardPageComponent {
  protected readonly page = inject(ActivatedRoute).snapshot.data['page'];
  protected readonly previewRole = inject(SessionService).previewRole;
  protected readonly sampleClasses = [
    { title: 'Grade 12 Combined Mathematics', time: '10:00 AM', minutes: 60, students: 20 },
    { title: 'Grade 13 Combined Mathematics', time: '4:00 PM', minutes: 60, students: 15 },
  ];
  private readonly hour = new Date().getHours();
  protected readonly greeting = this.hour < 12 ? 'Good morning' : this.hour < 18 ? 'Good afternoon' : 'Good evening';
  protected readonly activity = [
    { icon: '📝', title: 'Pending Assessments', detail: 'Review student submissions', route: '/teacher/assignments' },
    { icon: '👥', title: 'New Enrollments', detail: 'View your enrolled students', route: '/teacher/students' },
    { icon: '💬', title: 'Unread Messages', detail: 'Open your tutor inbox', route: '/teacher/inbox' },
  ];
  protected readonly metrics = [
    { icon: BookOpen, label: 'Scheduled Subjects', value: '1', description: 'Combined Mathematics' },
    { icon: Users, label: 'Students', value: '4', description: 'In your student directory' },
    { icon: CalendarDays, label: 'Upcoming Classes', value: String(this.sampleClasses.length), description: 'On the schedule today' },
    { icon: Wallet, label: 'Gross Earnings', value: 'LKR 30,000', description: 'Before platform commission' },
  ];
  protected readonly actions = [
    { icon: BookOpen, label: 'Create Subject', description: 'Start a new subject', route: '/teacher/classes', query: { step: 'create' } },
    { icon: SquarePen, label: 'Create Assessment', description: 'Add a quiz or assignment', route: '/teacher/assignments', query: { step: 'create' } },
    { icon: Users, label: 'My Students', description: 'Review student progress', route: '/teacher/students' },
    { icon: Wallet, label: 'View Earnings', description: 'Track income and payouts', route: '/teacher/earnings' },
  ];
}
