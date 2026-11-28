import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { SessionService } from '../auth/session.service';
import { APP_SETTINGS } from '../config/app-settings';
import { apiScope } from './api-scope';
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService);
  const base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');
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
        if (owner.role === 'teacher') session.expire(owner);
        else session.clear();
      }
      return throwError(() => error);
    }),
  );
};
