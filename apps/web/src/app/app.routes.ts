import { Routes } from '@angular/router';
import { roleGuard } from '@ur/core/guards/role.guard';
export const routes:Routes=[
{path:'',pathMatch:'full',redirectTo:'login'},
{path:'login',loadComponent:()=>import('./features/auth/login.component').then(m=>m.LoginComponent)},
{path:'student',canActivate:[roleGuard('student')],canActivateChild:[roleGuard('student')],loadComponent:()=>import('./features/student/layout.component').then(m=>m.LayoutComponent),loadChildren:()=>import('./features/student/student.routes').then(m=>m.routes)},
{
  path: 'teacher/portal',
  loadComponent: () =>
    import('./features/teacher/onboarding/pages/tutor-portal.component').then(
      (m) => m.TutorPortalComponent,
    ),
},
{path:'teacher',canActivate:[roleGuard('teacher')],canActivateChild:[roleGuard('teacher')],loadComponent:()=>import('./features/teacher/layout.component').then(m=>m.LayoutComponent),loadChildren:()=>import('./features/teacher/teacher.routes').then(m=>m.routes)},
{path:'**',redirectTo:'login'}];
