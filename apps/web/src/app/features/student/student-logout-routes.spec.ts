import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import english from '../../../../public/i18n/en.json';
import { routes as appRoutes } from '../../app.routes';

describe('Student logout and auth route guards', () => {
  let httpMock: HttpTestingController;
  let session: SessionService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: english },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [
        provideRouter(appRoutes),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1', production: false, previewEnabled: false } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    for (const url of [
      '/api/v1/students/me/enrollments?page=1&pageSize=6',
      '/api/v1/xact/me/attempts?page=1&pageSize=10',
      '/api/v1/notifications/unread-count',
    ]) {
      httpMock.match(url).forEach((r) => r.flush(url.includes('unread') ? { unreadCount: 0 } : { items: [] }));
    }
    httpMock.verify();
    localStorage.clear();
  });

  function signInStudent(): void {
    session.acceptBackendSession({
      role: 'student',
      accessToken: 'student-token-123',
      refreshToken: 'student-refresh-123',
      user: {
        email: 'student@example.com',
        fullName: 'Kasun Perera',
        roles: ['Student'],
        grade: 12,
        medium: 'English',
      },
    });
  }

  it('redirects signed-in students from logout/signout URLs back to /student/dashboard without calling logout API, while other URLs open normally', async () => {
    signInStudent();
    const harness = await RouterTestingHarness.create('/student/dashboard');
    expect(router.url).toBe('/student/dashboard');

    for (const url of ['/', '/logout', '/signout', '/sign-out', '/auth/logout', '/auth/signout', '/student/logout', '/student/signout']) {
      await harness.navigateByUrl(url);
      expect(router.url).toBe('/student/dashboard');
      expect(session.hasRole(['student'])).toBe(true);
    }

    await harness.navigateByUrl('/auth/splash');
    expect(router.url).toBe('/auth/splash');

    httpMock.expectNone('/api/v1/auth/logout');
  });

  it('runs logout only on UI Confirm, clears session, navigates to /student/login, and blocks /student/dashboard afterward', async () => {
    signInStudent();
    const harness = await RouterTestingHarness.create('/student/dashboard');
    const host = harness.fixture.nativeElement as HTMLElement;

    // Open profile menu -> Log out -> Cancel keeps student signed in
    host.querySelector<HTMLButtonElement>('button.profile-trigger')?.click();
    harness.detectChanges();
    host.querySelector<HTMLButtonElement>('.profile-dropdown button.danger-item')?.click();
    harness.detectChanges();
    expect(host.querySelector('.logout-dialog')).toBeTruthy();

    host.querySelector<HTMLButtonElement>('.logout-actions .cancel-btn')?.click();
    harness.detectChanges();
    expect(host.querySelector('.logout-dialog')).toBeNull();
    expect(router.url).toBe('/student/dashboard');
    expect(session.hasRole(['student'])).toBe(true);
    httpMock.expectNone('/api/v1/auth/logout');

    // Open profile menu -> Log out -> Confirm calls POST /api/v1/auth/logout and goes to /student/login
    host.querySelector<HTMLButtonElement>('button.profile-trigger')?.click();
    harness.detectChanges();
    host.querySelector<HTMLButtonElement>('.profile-dropdown button.danger-item')?.click();
    harness.detectChanges();
    host.querySelector<HTMLButtonElement>('.logout-actions .confirm-btn')?.click();

    const req = httpMock.expectOne('/api/v1/auth/logout');
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });

    await harness.fixture.whenStable();
    expect(router.url).toBe('/student/login');
    expect(session.hasRole(['student'])).toBe(false);

    // Direct entry to /student/dashboard after logout redirects to Sign In
    await harness.navigateByUrl('/student/dashboard');
    expect(router.url).toBe('/login');
  });
});
