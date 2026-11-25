import { TeacherWorkspace } from './workspace';
import { Component } from '@angular/core';
import { PortalShellComponent } from '@ur/ui/layouts/portal-shell.component';
import { navigation } from './navigation';
@Component({
  selector: 'ur-teacher-layout',
  providers: [TeacherWorkspace],
  imports: [PortalShellComponent],
  template: `<ur-portal-shell class="tutor-workspace" title="Tutor Workspace"
    basePath="/teacher" brandLogo="branding/ur-guru-logo-clean.png" [items]="items" />`,
})
export class LayoutComponent { readonly items=navigation; }
