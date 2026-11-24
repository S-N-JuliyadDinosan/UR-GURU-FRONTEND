import { Routes } from '@angular/router';
import { roleGuard } from '@ur/core/guards/role.guard';
export const routes: Routes = [
  {path:'',pathMatch:'full',redirectTo:'dashboard'},
  {path: 'dashboard', title: "UR GURU | Dashboard", canActivate: [roleGuard('admin','operations','academic-reviewer','finance-reviewer')], loadComponent: () => import('./dashboard/pages/dashboard.component').then(m => m.DashboardPageComponent)},
  {path: 'users', title: "UR GURU | Users", canActivate: [roleGuard('admin','operations')], loadComponent: () => import('./users/pages/users.component').then(m => m.UsersPageComponent)},
  {path: 'teacher-approvals', title: "UR GURU | Teacher approvals", canActivate: [roleGuard('admin','operations')], loadComponent: () => import('./teacher-approvals/pages/teacher-approvals.component').then(m => m.TeacherApprovalsPageComponent)},
  {path: 'curriculum', title: "UR GURU | Curriculum", canActivate: [roleGuard('admin','academic-reviewer')], loadComponent: () => import('./curriculum/pages/curriculum.component').then(m => m.CurriculumPageComponent)},
  {path: 'demo-moderation', title: "UR GURU | Demo moderation", canActivate: [roleGuard('admin','operations')], loadComponent: () => import('./demo-moderation/pages/demo-moderation.component').then(m => m.DemoModerationPageComponent)},
  {path: 'class-management', title: "UR GURU | Class management", canActivate: [roleGuard('admin','operations')], loadComponent: () => import('./class-management/pages/class-management.component').then(m => m.ClassManagementPageComponent)},
  {path: 'payments-refunds', title: "UR GURU | Payments & refunds", canActivate: [roleGuard('admin','finance-reviewer')], loadComponent: () => import('./payments-refunds/pages/payments-refunds.component').then(m => m.PaymentsRefundsPageComponent)},
  {path: 'payouts', title: "UR GURU | Payouts", canActivate: [roleGuard('admin','finance-reviewer')], loadComponent: () => import('./payouts/pages/payouts.component').then(m => m.PayoutsPageComponent)},
  {path: 'question-bank', title: "UR GURU | Question bank", canActivate: [roleGuard('admin','academic-reviewer')], loadComponent: () => import('./question-bank/pages/question-bank.component').then(m => m.QuestionBankPageComponent)},
  {path: 'xact-review', title: "UR GURU | XACT review", canActivate: [roleGuard('admin','academic-reviewer')], loadComponent: () => import('./xact-review/pages/xact-review.component').then(m => m.XactReviewPageComponent)},
  {path: 'safety-reports', title: "UR GURU | Safety reports", canActivate: [roleGuard('admin','operations')], loadComponent: () => import('./safety-reports/pages/safety-reports.component').then(m => m.SafetyReportsPageComponent)},
  {path: 'support', title: "UR GURU | Support cases", canActivate: [roleGuard('admin','operations')], loadComponent: () => import('./support/pages/support.component').then(m => m.SupportPageComponent)},
  {path: 'audit-logs', title: "UR GURU | Audit logs", canActivate: [roleGuard('admin')], loadComponent: () => import('./audit-logs/pages/audit-logs.component').then(m => m.AuditLogsPageComponent)},
  {path: 'notifications', title: "UR GURU | Notifications", canActivate: [roleGuard('admin','operations','academic-reviewer','finance-reviewer')], loadComponent: () => import('./notifications/pages/notifications.component').then(m => m.NotificationsPageComponent)},
  {path:"**",redirectTo:"dashboard"},
];
