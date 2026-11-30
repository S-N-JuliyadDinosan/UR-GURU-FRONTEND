import { Routes } from '@angular/router';
import { roleGuard } from '@ur/core/guards/role.guard';

export const routes: Routes = [
  { path: 'dev3-designs', pathMatch: 'full', redirectTo: 'dev3-designs/ST-01' },
  { path: 'dev3-designs/:screenId', title: 'UR GURU | DEV 3 Design Preview', loadComponent: () => import('./features/student/shared/design-preview.component').then(m => m.DesignPreviewComponent) },
  { path: '', pathMatch: 'full', redirectTo: 'auth/splash' },
  { path: 'auth', loadChildren: () => import('./features/auth/auth.routes').then(m => m.authRoutes) },
  { path: 'student/register/terms', title: 'UR GURU | Student Terms of Service', loadComponent: () => import('./features/auth/student-terms.component').then(m => m.StudentTermsComponent) },
  { path: 'student/register', loadComponent: () => import('./features/auth/student-register.component').then(m => m.StudentRegisterComponent) },
  { path: 'student/verify-email', loadComponent: () => import('./features/auth/verify-email.component').then(m => m.VerifyEmailComponent) },
  { path: 'student/login', loadComponent: () => import('./features/auth/student-signin.component').then(m => m.StudentSignInComponent) },
  { path: 'login', redirectTo: 'student/login' },
  { path: 'student', canActivate: [roleGuard('student')], canActivateChild: [roleGuard('student')], loadComponent: () => import('./features/student/layout.component').then(m => m.LayoutComponent), loadChildren: () => import('./features/student/student.routes').then(m => m.routes) },
  { path: 'teacher', canActivate: [roleGuard('teacher')], canActivateChild: [roleGuard('teacher')], loadComponent: () => import('./features/teacher/layout.component').then(m => m.LayoutComponent), loadChildren: () => import('./features/teacher/teacher.routes').then(m => m.routes) },
  { path: '**', redirectTo: 'auth/splash' }
];


