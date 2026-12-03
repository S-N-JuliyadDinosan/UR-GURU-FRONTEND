import { Component } from '@angular/core';
import { PortalShellComponent } from '@ur/ui/layouts/portal-shell.component';
import { navigation } from './navigation';
@Component({selector:'ur-student-layout',imports:[PortalShellComponent],template:`<ur-portal-shell title="Student portal" basePath="/student" [items]="items" />`})
export class LayoutComponent { readonly items=navigation; }
