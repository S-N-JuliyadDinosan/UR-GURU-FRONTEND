import { Component } from '@angular/core';
import { PortalShellComponent } from '@ur/ui/layouts/portal-shell.component';
import { navigation } from './navigation';
@Component({selector:'ur-admin-layout',imports:[PortalShellComponent],template:`<ur-portal-shell title="Admin portal" basePath="/admin" [items]="items" />`})
export class LayoutComponent { readonly items=navigation; }
