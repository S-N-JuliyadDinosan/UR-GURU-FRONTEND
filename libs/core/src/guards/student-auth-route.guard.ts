import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';

/**
 * Redirects already-authenticated students away from sign-in routes back to
 * `/student/dashboard` after waiting for session restoration.
 */
export const redirectSignedInStudentGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  await session.initialize();
  return session.hasRole(['student']) ? router.createUrlTree(['/student/dashboard']) : true;
};

/**
 * Prevents direct URL navigation to logout routes from ending an active
 * student session. Signed-in students are returned to `/student/dashboard`;
 * signed-out visitors are sent to `/student/login`.
 */
export const studentLogoutRouteGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  await session.initialize();
  return session.hasRole(['student'])
    ? router.createUrlTree(['/student/dashboard'])
    : router.createUrlTree(['/student/login']);
};

/**
 * Sends signed-in students visiting the root URL (`/`) straight to
 * `/student/dashboard` instead of the Splash screen, while unauthenticated
 * visitors go to `/auth/splash`.
 */
export const rootEntryGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  await session.initialize();
  return session.hasRole(['student'])
    ? router.createUrlTree(['/student/dashboard'])
    : router.createUrlTree(['/auth/splash']);
};
