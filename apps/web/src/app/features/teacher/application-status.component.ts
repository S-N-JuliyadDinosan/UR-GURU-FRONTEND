import { Component, OnInit, inject, input, signal } from '@angular/core';
import { SessionService } from '@ur/core/auth/session.service';
import { Router, RouterLink } from '@angular/router';
import { TeacherApplication } from './teacher-application.service';
import { TutorTextPipe } from './tutor-text.pipe';
import { teacherWorkspaceApproved } from './teacher-session.guard';
@Component({
  selector: 'ur-application-status',
  imports: [RouterLink, TutorTextPipe],
  templateUrl: './application-status.component.html',
  styleUrl: './application-status.component.css',
})
export class ApplicationStatusComponent implements OnInit {
  ngOnInit(): void {
    if (this.application.available && (this.summaryMode() || !this.application.snapshot())) this.application.refresh();
  }
  readonly summaryMode = input(false);
  readonly application = inject(TeacherApplication);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  readonly openingDashboard = signal(false);
  readonly dashboardAccessError = signal(false);
  readonly fieldLabels = {
    name: 'Tutor',
    mobile: 'Sri Lankan Mobile Number',
    address: 'Address',
    district: 'District',
    bio: 'Professional Biography',
    qualification: 'Qualification',
    occupation: 'Current occupation',
    grades: 'Grades',
    subjects: 'Subjects',
    medium: 'Teaching Medium',
    experience: 'Years of Teaching Experience',
  };
  readonly categories = ['NIC Front', 'NIC Back', 'Facial Photograph'] as const;
  async openDashboard(): Promise<void> {
    if (this.openingDashboard() || this.application.snapshot()?.state !== 'approved') return;
    this.openingDashboard.set(true);
    this.dashboardAccessError.set(false);
    try {
      if (!teacherWorkspaceApproved(this.session)) await this.session.refresh();
      if (!teacherWorkspaceApproved(this.session)) {
        this.dashboardAccessError.set(true);
        return;
      }
      await this.router.navigate(['/teacher/dashboard']);
    } finally {
      this.openingDashboard.set(false);
    }
  }

  logout(): void {
    this.application.logout();
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'sign-in' } });
  }
}
