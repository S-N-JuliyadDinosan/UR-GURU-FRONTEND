import { Component } from '@angular/core';
import { PortalShellComponent } from '@ur/ui/layouts/portal-shell.component';
import { navigation } from './navigation';
@Component({selector:'ur-teacher-layout',imports:[PortalShellComponent],template:`<ur-portal-shell title="Teacher portal" basePath="/teacher" [items]="items" />`})
export class LayoutComponent { readonly items=navigation; }
