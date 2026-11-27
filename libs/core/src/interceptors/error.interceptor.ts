import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { SessionService } from '../auth/session.service';
import { APP_SETTINGS } from '../config/app-settings';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService);
  const base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');
  return next(req).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        req.url.includes('/auth/refresh') &&
        (req.url === base || req.url.startsWith(base + '/'))
      ) {
        session.clear();
      }
      return throwError(() => error);
    })
  );
};
