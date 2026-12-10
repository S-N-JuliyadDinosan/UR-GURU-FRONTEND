import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { roleGuard } from '@ur/core/guards/role.guard';
import { rootEntryGuard, studentLogoutRouteGuard } from '@ur/core/guards/student-auth-route.guard';
import { teacherApprovalGuard, teacherSessionGuard } from './features/teacher/teacher-session.guard';
export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [rootEntryGuard], loadComponent: () => import('./features/auth/splash.component').then((m) => m.SplashComponent) },
  { path: 'auth', loadChildren: () => import('./features/auth/auth.routes').then((m) => m.authRoutes) },
  { path: 'dev3-designs', pathMatch: 'full', redirectTo: 'dev3-designs/ST-01' },
  {
    path: 'dev3-designs/:screenId',
    title: 'UR GURU | DEV 3 Design Preview',
    loadComponent: () => import('./features/student/shared/design-preview.component').then((m) => m.DesignPreviewComponent),
  },
  {
    path: 'student/register/terms',
    title: 'UR GURU | Student Terms of Service',
    loadComponent: () => import('./features/auth/student-terms.component').then((m) => m.StudentTermsComponent),
  },
  { path: 'student/register', loadComponent: () => import('./features/auth/student-register.component').then((m) => m.StudentRegisterComponent) },
  { path: 'student/verify-email', loadComponent: () => import('./features/auth/verify-email.component').then((m) => m.VerifyEmailComponent) },
  { path: 'student/login', loadComponent: () => import('./features/auth/student-signin.component').then((m) => m.StudentSignInComponent) },
  { path: 'logout', canActivate: [studentLogoutRouteGuard], loadComponent: () => import('./features/auth/student-signin.component').then(m => m.StudentSignInComponent) },
  { path: 'signout', canActivate: [studentLogoutRouteGuard], loadComponent: () => import('./features/auth/student-signin.component').then(m => m.StudentSignInComponent) },
  { path: 'sign-out', canActivate: [studentLogoutRouteGuard], loadComponent: () => import('./features/auth/student-signin.component').then(m => m.StudentSignInComponent) },
  { path: 'teacher/login', redirectTo: () => inject(Router).createUrlTree(['/teacher/portal'], { queryParams: { step: 'sign-in' } }) },
  { path: 'teacher/register', redirectTo: () => inject(Router).createUrlTree(['/teacher/portal'], { queryParams: { step: 'register' } }) },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'student',
    canActivate: [roleGuard('student')],
    canActivateChild: [roleGuard('student')],
    loadComponent: () =>
      import('./features/student/layout.component').then((m) => m.LayoutComponent),
    loadChildren: () => import('./features/student/student.routes').then((m) => m.routes),
  },
  {
    path: 'teacher/portal',
    loadComponent: () =>
      import('./features/teacher/onboarding/pages/tutor-portal.component').then(
        (m) => m.TutorPortalComponent,
      ),
  },
  // AUTH04 recovery is public; the teacher workspace below remains role guarded.
  {
    path: 'teacher/forgot-password',
    loadComponent: () =>
      import('./features/teacher/onboarding/pages/password-recovery.component').then(
        (m) => m.PasswordRecoveryComponent,
      ),
  },
  {
    path: 'teacher/reset-password',
    loadComponent: () =>
      import('./features/teacher/onboarding/pages/password-recovery.component').then(
        (m) => m.PasswordRecoveryComponent,
      ),
  },
  {
    path: 'teacher',
    canActivate: [teacherSessionGuard],
    canActivateChild: [teacherSessionGuard, teacherApprovalGuard],
    loadComponent: () =>
      import('./features/teacher/layout.component').then((m) => m.LayoutComponent),
    loadChildren: () => import('./features/teacher/teacher.routes').then((m) => m.routes),
  },
  { path: '**', redirectTo: 'auth/splash' },
];
