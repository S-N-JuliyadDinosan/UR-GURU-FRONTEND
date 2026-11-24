import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { APP_SETTINGS } from '../config/app-settings';
import { SessionService } from '../auth/session.service';
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');
  const token = inject(SessionService).current()?.accessToken;
  const ownApi = req.url === base || req.url.startsWith(base + '/');
  return next(ownApi && token ? req.clone({setHeaders:{Authorization:`Bearer ${token}`}}) : req);
};
