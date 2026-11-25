import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { TeacherWorkspace } from '../../workspace';
@Component({
  selector: 'ur-teacher-xact-reports',
  imports: [RouterLink],
  templateUrl: './xact-reports.component.html',
  styleUrl: '../../workspace.css',
})
export class XactReportsPageComponent {
  protected readonly workspace = inject(TeacherWorkspace);
  protected readonly preview = inject(SessionService).previewRole;
  protected selection = '';
  protected readonly sample = [{ learner:'Student A', mark:16 }, { learner:'Student B', mark:14 }, { learner:'Student C', mark:18 }];
}
