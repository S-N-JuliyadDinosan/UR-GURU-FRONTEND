import { TeacherWorkspace } from './workspace';
import { Component, inject } from '@angular/core';
import { TutorSessionState } from './session-state.service';
import { TutorTextPipe } from './tutor-text.pipe';
import { PortalShellComponent } from '@ur/ui/layouts/portal-shell.component';
import { navigation } from './navigation';
@Component({
  selector: 'ur-teacher-layout',
  providers: [TeacherWorkspace],
  imports: [PortalShellComponent, TutorTextPipe],
  template: `<ur-portal-shell
    class="tutor-workspace"
    title="Tutor Workspace"
    basePath="/teacher"
    brandLogo="branding/ur-guru-logo-clean.png"
    [items]="items"
    [statusMessage]="state.error() | tutorText"
  />`,
})
export class LayoutComponent {
  readonly items = navigation;
  protected readonly state = inject(TutorSessionState);
}
