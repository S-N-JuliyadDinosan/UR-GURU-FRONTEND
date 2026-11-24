import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-teacher-dashboard',
  imports: [RouterLink, NgTemplateOutlet],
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
  protected readonly metrics = [
    { icon: '📚', label: 'Active Subjects', description: 'Published subjects' },
    { icon: '👥', label: 'Enrolled Students', description: 'Across your subjects' },
    { icon: '📅', label: 'Upcoming Classes', description: 'Scheduled lessons' },
    { icon: '💰', label: 'Monthly Earnings', description: 'Current month' },
  ];
  protected readonly actions = [
    { icon: '📚', label: 'Create Subject', description: 'Start a new subject', route: '/teacher/classes', query: { step: 'create' } },
    { icon: '📝', label: 'Create Assessment', description: 'Add a quiz or assignment', route: '/teacher/assignments', query: { step: 'create' } },
    { icon: '👥', label: 'My Students', description: 'Review student progress', route: '/teacher/students' },
    { icon: '💰', label: 'View Earnings', description: 'Track income and payouts', route: '/teacher/earnings' },
  ];
}
