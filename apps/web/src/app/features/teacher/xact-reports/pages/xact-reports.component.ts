import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TeacherWorkspace } from '../../workspace';
@Component({
  selector: 'ur-teacher-xact-reports',
  imports: [TutorTextPipe, RouterLink],
  templateUrl: './xact-reports.component.html',
  styleUrl: '../../workspace.css',
})
export class XactReportsPageComponent {
  protected readonly workspace = inject(TeacherWorkspace);
  protected selection = '';
}
