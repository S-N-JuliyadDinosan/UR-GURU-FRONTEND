import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

export const teacherSessionGuard: CanActivateFn = async () => {
  const session = inject(SessionService),
    router = inject(Router);
  if (session.hasRole(['teacher'])) return true;
  const invalid = session.current();
  if (invalid?.role === 'teacher') session.expire(invalid);
  if (session.state() === 'unauthenticated' || session.state() === 'initializing')
    await session.initialize();
  return (
    session.hasRole(['teacher']) ||
    router.createUrlTree(['/teacher/portal'], { queryParams: { step: 'sign-in' } })
  );
};

export const pendingTeacherPaths = new Set([
  'verification',
  'notifications',
  'settings',
  'support',
]);

export function teacherWorkspaceApproved(session: SessionService): boolean {
  const current = session.current();
  if (!current) return session.previewRole() === 'teacher' && session.hasRole(['teacher']);
  if (current.role !== 'teacher') return false;
  try {
    const payload = current.accessToken.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
    return !!payload && JSON.parse(atob(payload)).teacher_verified === 'true';
  } catch {
    return false;
  }
}

export const teacherApprovalGuard: CanActivateFn = (route) => {
  if (pendingTeacherPaths.has(route.routeConfig?.path ?? '')) return true;
  const session = inject(SessionService);
  if (teacherWorkspaceApproved(session)) return true;
  return inject(Router).createUrlTree(['/teacher/verification']);
};
