import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, finalize, from, map, shareReplay, switchMap, throwError } from 'rxjs';
import { Session } from '@ur/models/session';
import { AuthService } from '../auth/auth.service';
import { SessionService } from '../auth/session.service';
import { APP_SETTINGS } from '../config/app-settings';
import { apiScope } from './api-scope';
const studentRenewals = new WeakMap<SessionService, { owner: Session; result: Observable<Session | undefined> }>();

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService);
  const base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');
  const auth = inject(AuthService);
  const owner = session.current();
  const scope = apiScope(req.url, base);
  return next(req).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        scope.own &&
        !scope.auth &&
        owner &&
        session.current() === owner
      ) {
        if (
          owner.role === 'teacher' &&
          session.renewalAvailable &&
          ['GET', 'HEAD'].includes(req.method)
        ) {
          return from(session.refresh()).pipe(
            switchMap((renewed) => {
              if (!renewed) return throwError(() => error);
              const current = session.current();
              if (!current || current.identity?.id !== owner.identity?.id)
                return throwError(() => error);
              return next(
                req.clone({ setHeaders: { Authorization: `Bearer ${current.accessToken}` } }),
              ).pipe(
                catchError((retryError) => {
                  if (retryError instanceof HttpErrorResponse && retryError.status === 401)
                    session.expire(current);
                  return throwError(() => retryError);
                }),
              );
            }),
          );
        }
        if (owner.role === 'student' && owner.refreshToken) {
          let renewal = studentRenewals.get(session);
          if (renewal?.owner !== owner) {
            const result = auth.refresh(owner.refreshToken).pipe(
              map(({ accessToken, refreshToken, expiresAtUtc }) =>
                session.updateStudentTokens(owner, accessToken, refreshToken, expiresAtUtc),
              ),
              catchError((refreshError: unknown) => {
                if (session.current() === owner) session.expire(owner);
                return throwError(() => refreshError);
              }),
              finalize(() => {
                if (studentRenewals.get(session)?.result === result) studentRenewals.delete(session);
              }),
              shareReplay({ bufferSize: 1, refCount: false }),
            );
            renewal = { owner, result };
            studentRenewals.set(session, renewal);
          }
          return renewal.result.pipe(
            switchMap((current) => {
              if (!current || session.current()?.accessToken !== current.accessToken)
                return throwError(() => error);
              return next(
                req.clone({ setHeaders: { Authorization: `Bearer ${current.accessToken}` } }),
              ).pipe(
                catchError((retryError: unknown) => {
                  if (retryError instanceof HttpErrorResponse && retryError.status === 401)
                    session.expire(current);
                  return throwError(() => retryError);
                }),
              );
            }),
          );
        }
        if (owner.role === 'teacher') session.expire(owner);
        else session.clear();
      }
      return throwError(() => error);
    }),
  );
};
