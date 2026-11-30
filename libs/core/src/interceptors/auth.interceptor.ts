import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { APP_SETTINGS } from '../config/app-settings';
import { SessionService } from '../auth/session.service';
import { AuthService, TokenResponse } from '../auth/auth.service';

let refreshInFlight$: Observable<TokenResponse> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');
  const sessionService = inject(SessionService);
  const authService = inject(AuthService);
  const token = sessionService.current()?.accessToken;
  const ownApi = req.url === base || req.url.startsWith(base + '/');

  const isAuthEndpoint = req.url.includes('/auth/login') ||
                         req.url.includes('/auth/register') ||
                         req.url.includes('/auth/refresh') ||
                         req.url.includes('/auth/verify-contact');

  let authReq = req;
  if (ownApi && token && !isAuthEndpoint) {
    authReq = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && ownApi && !isAuthEndpoint && !!token) {
        const refreshToken = sessionService.getRefreshToken();
        if (!refreshToken) {
          sessionService.clear();
          return throwError(() => error);
        }

        if (!refreshInFlight$) {
          refreshInFlight$ = authService.refresh(refreshToken).pipe(
            shareReplay(1),
            finalize(() => {
              refreshInFlight$ = null;
            })
          );
        }

        return refreshInFlight$.pipe(
          switchMap((tokenRes) => {
            const retryReq = req.clone({
              setHeaders: { Authorization: `Bearer ${tokenRes.accessToken}` }
            });
            return next(retryReq);
          }),
          catchError((refreshErr) => {
            sessionService.clear();
            return throwError(() => refreshErr);
          })
        );
      }
      return throwError(() => error);
    })
  );
};
