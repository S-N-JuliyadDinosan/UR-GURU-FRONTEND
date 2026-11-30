import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { APP_SETTINGS } from '../config/app-settings';
import { SessionService } from '../auth/session.service';
import { apiScope } from './api-scope';
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');
  const session = inject(SessionService);
  const current = session.current();
  if (current?.role === 'teacher' && !session.hasRole(['teacher'])) session.expire(current);
  const token =
    current && (current.role !== 'teacher' || session.hasRole(['teacher']))
      ? current.accessToken
      : null;
  const scope = apiScope(req.url, base);
  return next(
    scope.own && (!scope.auth || (scope.logout && current?.role === 'student')) && token
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req,
  );
};
