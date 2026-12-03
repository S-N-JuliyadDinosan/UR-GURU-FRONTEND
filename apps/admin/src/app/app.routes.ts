import { Routes } from '@angular/router';
import { roleGuard } from '@ur/core/guards/role.guard';
export const routes:Routes=[
{path:'',pathMatch:'full',redirectTo:'login'},
{path:'login',loadComponent:()=>import('./features/auth/login.component').then(m=>m.LoginComponent)},
{path:'forgot-password',loadComponent:()=>import('./features/auth/forgot-password.component').then(m=>m.ForgotPasswordComponent)},
{path:'admin',canActivate:[roleGuard('admin','hr','academic-reviewer','finance-reviewer','operations')],canActivateChild:[roleGuard('admin','hr','academic-reviewer','finance-reviewer','operations')],loadComponent:()=>import('./features/admin/layout.component').then(m=>m.LayoutComponent),loadChildren:()=>import('./features/admin/admin.routes').then(m=>m.routes)},
{path:'**',redirectTo:'login'}];
