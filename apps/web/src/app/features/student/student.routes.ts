import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'hub', title: 'UR GURU | 53 Dev 3 Screens Hub', loadComponent: () => import('./shared/proto-hub.component').then(m => m.ProtoHubComponent) },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', title: 'UR GURU | Student Home (HO-01)', loadComponent: () => import('./dashboard/pages/dashboard.component').then(m => m.DashboardPageComponent) },
  { path: 'logout', redirectTo: 'dashboard' },
  { path: 'signout', redirectTo: 'dashboard' },
  { path: 'sign-out', redirectTo: 'dashboard' },
  { path: 'onboarding', title: 'UR GURU | Academic Setup (PF-01)', loadComponent: () => import('./onboarding/pages/onboarding.component').then(m => m.OnboardingPageComponent) },
  { path: 'profile', title: 'UR GURU | Profile Details (PF-03)', loadComponent: () => import('./profile/pages/profile.component').then(m => m.ProfilePageComponent) },
  { path: 'account-settings', title: 'UR GURU | Settings (AC-01/02/03/04)', loadComponent: () => import('./profile/pages/account-settings.component').then(m => m.AccountSettingsComponent) },
  { path: 'subjects', title: 'UR GURU | Subject Catalog (DS-01/02)', loadComponent: () => import('./subjects/pages/subjects.component').then(m => m.SubjectsPageComponent) },
  { path: 'teachers', title: 'UR GURU | Teacher Discovery (DS-03/04/05)', loadComponent: () => import('./teachers/pages/teachers.component').then(m => m.TeachersPageComponent) },
  { path: 'demo-videos', title: 'UR GURU | Teaching Previews (TR-01)', loadComponent: () => import('./demo-videos/pages/demo-videos.component').then(m => m.DemoVideosPageComponent) },
  { path: 'enrollment', title: 'UR GURU | Enrollment (EN-01/02/03)', loadComponent: () => import('./enrollment/pages/enrollment.component').then(m => m.EnrollmentPageComponent) },
  { path: 'classes', title: 'UR GURU | Classes', loadComponent: () => import('./classes/pages/classes.component').then(m => m.ClassesPageComponent) },
  { path: 'classes/calendar', title: "UR GURU | Class calendar", loadComponent: () => import('./classes/pages/class-calendar.component').then(m => m.ClassCalendarPageComponent) },
  { path: 'classes/:classId', title: "UR GURU | Class detail", loadComponent: () => import('./classes/pages/class-detail.component').then(m => m.ClassDetailPageComponent) },
  { path: 'payments', title: 'UR GURU | Payments & Billing (PY-01-06 / RG-01-03)', loadComponent: () => import('./payments/pages/payments.component').then(m => m.PaymentsPageComponent) },
  { path: 'notifications', title: 'UR GURU | Notifications (HO-03)', loadComponent: () => import('./notifications/pages/notifications.component').then(m => m.NotificationsPageComponent) },
  { path: 'support', title: 'UR GURU | Support & Safety (SP-01-03 / FB-02)', loadComponent: () => import('./support/pages/support.component').then(m => m.SupportPageComponent) },

  // Scope-Pending & Extended Services (HO-04, DS-06-08, CM-01-02, FB-01, TR-02-04, CN-01-03)
  { path: 'saved', title: 'UR GURU | Saved Teachers & Classes (HO-04)', loadComponent: () => import('./teachers/pages/saved-list.component').then(m => m.SavedListComponent) },
  { path: 'matching', title: 'UR GURU | Teacher Matching & Compare (DS-06/07/08)', loadComponent: () => import('./teachers/pages/teacher-matching.component').then(m => m.TeacherMatchingComponent) },
  { path: 'continuation', title: 'UR GURU | Continuation & Feedback (CM-01/02 / FB-01)', loadComponent: () => import('./profile/pages/continuation-feedback.component').then(m => m.ContinuationFeedbackComponent) },
  { path: 'extended-services', title: 'UR GURU | Class Requests & Counselling (TR-02-04 / CN-01-03)', loadComponent: () => import('./demo-videos/pages/extended-services.component').then(m => m.ExtendedServicesComponent) },

  // DEV 4 Preserved Routes (Untouched)
  { path: 'live-class', title: 'UR GURU | Live class', loadComponent: () => import('./live-class/pages/live-class.component').then(m => m.LiveClassPageComponent) },
  { path: 'materials', title: 'UR GURU | Materials', loadComponent: () => import('./materials/pages/materials.component').then(m => m.MaterialsPageComponent) },
  { path: 'xact', title: 'UR GURU | XACT Exams', loadComponent: () => import('./xact/pages/xact.component').then(m => m.XactPageComponent) },
  { path: 'xact-attempt', title: 'UR GURU | XACT attempt', loadComponent: () => import('./xact-attempt/pages/xact-attempt.component').then(m => m.XactAttemptPageComponent) },
  { path: 'xact-attempt/:attemptId', title: 'UR GURU | XACT attempt', loadComponent: () => import('./xact-attempt/pages/xact-attempt.component').then(m => m.XactAttemptPageComponent) },
  { path: 'xact-results', title: 'UR GURU | XACT results', loadComponent: () => import('./xact-results/pages/xact-results.component').then(m => m.XactResultsPageComponent) },
  { path: 'xact-results/:attemptId', title: 'UR GURU | XACT results', loadComponent: () => import('./xact-results/pages/xact-results.component').then(m => m.XactResultsPageComponent) },
  { path: 'assignments', title: 'UR GURU | Assignments', loadComponent: () => import('./assignments/pages/assignments.component').then(m => m.AssignmentsPageComponent) },
  { path: 'forum', title: 'UR GURU | Forum', loadComponent: () => import('./forum/pages/forum.component').then(m => m.ForumPageComponent) },
  {
    path: 'progress',
    title: 'UR GURU | My Progress',
    data: {
      title: 'My Progress',
      description: 'Academic performance and subject analytics are not yet implemented.',
    },
    loadComponent: () => import('./shared/feature-unavailable.component').then(m => m.FeatureUnavailableComponent),
  },
  {
    path: 'ai-assistant',
    title: 'UR GURU | AI Learning Assistant',
    data: {
      title: 'AI Learning Assistant',
      description: 'The AI Learning Assistant service is currently unavailable.',
    },
    loadComponent: () => import('./shared/feature-unavailable.component').then(m => m.FeatureUnavailableComponent),
  },
  {
    path: 'exam-readiness',
    title: 'UR GURU | Exam Readiness',
    data: {
      title: 'Exam Readiness',
      description: 'Examination preparation and revision planning are not yet implemented.',
    },
    loadComponent: () => import('./shared/feature-unavailable.component').then(m => m.FeatureUnavailableComponent),
  },

  { path: '**', redirectTo: 'dashboard' }
];
