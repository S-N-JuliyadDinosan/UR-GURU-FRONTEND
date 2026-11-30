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
