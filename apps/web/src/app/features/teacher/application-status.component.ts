import { Component, OnInit, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TeacherApplication } from './teacher-application.service';
import { TutorTextPipe } from './tutor-text.pipe';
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
  logout(): void {
    this.application.logout();
    void this.router.navigate(['/teacher/portal'], { queryParams: { step: 'sign-in' } });
  }
}
