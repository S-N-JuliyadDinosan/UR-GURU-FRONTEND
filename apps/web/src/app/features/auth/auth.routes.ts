import { Routes } from '@angular/router';
import { studentLogoutRouteGuard } from '@ur/core/guards/student-auth-route.guard';

export const authRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'role-select' },
  { path: 'role-select', title: 'UR GURU | Select Role', loadComponent: () => import('./role-selection.component').then(m => m.RoleSelectionComponent) },
  { path: 'splash', title: 'UR GURU | Splash', loadComponent: () => import('./splash.component').then(m => m.SplashComponent) },
  { path: 'language', title: 'UR GURU | Language', loadComponent: () => import('./language.component').then(m => m.LanguageComponent) },
  { path: 'welcome', title: 'UR GURU | Welcome', loadComponent: () => import('./welcome-role.component').then(m => m.WelcomeRoleComponent) },
  { path: 'choice', title: 'UR GURU | Get Started', loadComponent: () => import('./auth-choice.component').then(m => m.AuthChoiceComponent) },
  { path: 'register/terms', pathMatch: 'full', redirectTo: '/student/register/terms' },
  { path: 'register', title: 'UR GURU | Student Registration', loadComponent: () => import('./student-register.component').then(m => m.StudentRegisterComponent) },
  { path: 'verify', title: 'UR GURU | Verify Email', loadComponent: () => import('./verify-email.component').then(m => m.VerifyEmailComponent) },
  { path: 'verify-email', title: 'UR GURU | Verify Email', loadComponent: () => import('./verify-email.component').then(m => m.VerifyEmailComponent) },
  { path: 'guardian', title: 'UR GURU | Guardian Details', loadComponent: () => import('./parent-guardian.component').then(m => m.ParentGuardianComponent) },
  { path: 'login', title: 'UR GURU | Sign In', loadComponent: () => import('./student-signin.component').then(m => m.StudentSignInComponent) },
  { path: 'logout', canActivate: [studentLogoutRouteGuard], loadComponent: () => import('./student-signin.component').then(m => m.StudentSignInComponent) },
  { path: 'signout', canActivate: [studentLogoutRouteGuard], loadComponent: () => import('./student-signin.component').then(m => m.StudentSignInComponent) },
  { path: 'sign-out', canActivate: [studentLogoutRouteGuard], loadComponent: () => import('./student-signin.component').then(m => m.StudentSignInComponent) },
  { path: 'recovery', title: 'UR GURU | Recover Account', loadComponent: () => import('./account-recovery.component').then(m => m.AccountRecoveryComponent) }
];
