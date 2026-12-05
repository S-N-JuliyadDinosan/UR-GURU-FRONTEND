import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
@Injectable({providedIn:'root'})
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');
  private url(path: string): string { if (!/^\/[a-zA-Z0-9]/.test(path) || path.includes('..') || path.includes('\\')) throw new Error('Expected an API-relative path'); return this.base + path; }
  get<T>(path: string) { return this.http.get<T>(this.url(path)); }
  post<T>(path: string, body: unknown) { return this.http.post<T>(this.url(path),body); }
  postResponse<T>(path: string, body: unknown) { return this.http.post<T>(this.url(path), body, { observe: 'response' }); }
  put<T>(path: string, body: unknown) { return this.http.put<T>(this.url(path),body); }
  patch<T>(path: string, body: unknown) { return this.http.patch<T>(this.url(path),body); }
  delete<T>(path: string) { return this.http.delete<T>(this.url(path)); }
}
