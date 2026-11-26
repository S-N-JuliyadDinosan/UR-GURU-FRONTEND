import { sampleStudents } from '../../students/sample-students';
import { TutorDraftService } from '../../tutor-draft.service';
import { Bell, BookOpen, Users, CalendarDays, Wallet, SquarePen, LucideAngularModule } from 'lucide-angular';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-teacher-dashboard',
  imports: [RouterLink, NgTemplateOutlet, LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardPageComponent {
  protected readonly bell = Bell;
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
  protected readonly tutor = inject(TutorDraftService);
  protected readonly scheduled = computed(() => {
    const draft = this.tutor.subjectDraft();
    const registered = this.tutor.subjects();
    const examples = this.sampleClasses.filter(lesson => registered.includes('Combined Mathematics') && this.tutor.preferences().grades.some(grade => lesson.title.startsWith(grade + ' ')));
    if (!draft) return examples;
    const today = new Date();
    const localDate = [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-');
    return (this.page === 'schedule' || draft.date === localDate) && registered.includes(draft.subject) ? [...examples, { title: draft.title + ' (draft)', time: draft.date + ' · ' + draft.time, minutes: draft.duration, students: 0 }] : examples;
  });
  protected readonly metrics = computed(() => [
    { icon: BookOpen, label: 'Teaching Subjects', value: String(this.tutor.subjects().length), description: this.tutor.subjects().join(', ') || 'Manage your subjects' },
    { icon: Users, label: 'Students', value: String(sampleStudents.filter(student => this.tutor.subjects().includes(student.subject)).length), description: 'In your student directory' },
    { icon: CalendarDays, label: 'Upcoming Classes', value: String(this.scheduled().length), description: 'On the schedule today' },
    { icon: Wallet, label: 'Gross Earnings', value: 'LKR 30,000', description: 'Before platform commission' },
  ]);
  protected readonly actions = [
    { icon: BookOpen, label: 'Create Subject', description: 'Start a new subject', route: '/teacher/classes', query: { step: 'create' } },
    { icon: SquarePen, label: 'Create Assignment', description: 'Add an assignment', route: '/teacher/assignments', query: { step: 'create' } },
    { icon: Users, label: 'My Students', description: 'Review student progress', route: '/teacher/students' },
  ];
}
