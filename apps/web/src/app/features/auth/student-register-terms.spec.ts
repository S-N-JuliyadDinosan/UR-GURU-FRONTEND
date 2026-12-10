import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { roleGuard } from '@ur/core/guards/role.guard';
import { authInterceptor } from '@ur/core/interceptors/auth.interceptor';
import { errorInterceptor } from '@ur/core/interceptors/error.interceptor';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import en from '../../../../public/i18n/en.json';
import si from '../../../../public/i18n/si.json';
import ta from '../../../../public/i18n/ta.json';
import { DashboardPageComponent } from '../student/dashboard/pages/dashboard.component';
import { LayoutComponent } from '../student/layout.component';
import { StudentRegisterComponent } from './student-register.component';
import { StudentRegistrationDraftService } from './student-registration-draft.service';
import { StudentSignInComponent } from './student-signin.component';
import { StudentTermsComponent } from './student-terms.component';
import { VerifyEmailComponent } from './verify-email.component';
import { LoginComponent } from './login.component';
import { WelcomeRoleComponent } from './welcome-role.component';
import { AuthChoiceComponent } from './auth-choice.component';

describe('Student registration Terms of Service flow', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en, ta, si },
          preloadLangs: true,
          translocoConfig: { availableLangs: ['en', 'ta', 'si'], defaultLang: 'en', reRenderOnLangChange: true }
        })
      ],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        {
          provide: APP_SETTINGS,
          useValue: {
            production: false,
            apiBaseUrl: 'http://localhost:5080/api/v1',
            previewEnabled: false
          }
        },
        provideRouter([
          { path: 'student/register/terms', component: StudentTermsComponent },
          { path: 'student/register', component: StudentRegisterComponent },
          { path: 'student/verify-email', component: VerifyEmailComponent },
          { path: 'student/dashboard', canActivate: [roleGuard('student')], component: DashboardPageComponent },
          { path: 'student/login', component: StudentSignInComponent },
          { path: 'login', component: StudentSignInComponent }
        ])
      ]
    });
  });

  afterEach(() => {
    const http = TestBed.inject(HttpTestingController);
    for (const url of [
      'http://localhost:5080/api/v1/students/me/enrollments?page=1&pageSize=6',
      'http://localhost:5080/api/v1/xact/me/attempts?page=1&pageSize=10',
      'http://localhost:5080/api/v1/notifications/unread-count',
    ]) {
      http.match(url).forEach((r) => r.flush(url.includes('unread') ? { unreadCount: 0 } : { items: [] }));
    }
    http.verify();
    TestBed.inject(StudentRegistrationDraftService).clear();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('preserves in-progress form values in memory without checking consent when returning via Back to registration', async () => {
    const harness = await RouterTestingHarness.create('/student/register');
    const regComponent = harness.routeDebugElement?.componentInstance as StudentRegisterComponent;

    regComponent.registerForm.patchValue({
      fullName: 'Nimal Perera',
      email: 'nimal.test@example.com',
      password: 'StrongPassword1!',
      medium: 'English',
      streamId: regComponent.bioStreamId,
      school: 'Royal College',
      district: 'Colombo'
    });
    harness.detectChanges();

    const termsLink = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a.policy-link[href="/student/register/terms"]');
    expect(termsLink).toBeTruthy();
    termsLink?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const router = TestBed.inject(Router);
    expect(router.url).toBe('/student/register/terms');
    expect(router.url).not.toContain('StrongPassword1!');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    expect(harness.routeNativeElement?.textContent).toContain('Guardian consent for eligible minors is a separate requirement');

    const backBtn = harness.routeNativeElement?.querySelector<HTMLButtonElement>('.actions-bar .btn-secondary');
    expect(backBtn?.textContent?.trim()).toBe('Back to registration');
    backBtn?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/register');
    const restoredReg = harness.routeDebugElement?.componentInstance as StudentRegisterComponent;
    expect(restoredReg.registerForm.get('fullName')?.value).toBe('Nimal Perera');
    expect(restoredReg.registerForm.get('email')?.value).toBe('nimal.test@example.com');
    expect(restoredReg.registerForm.get('password')?.value).toBe('StrongPassword1!');
    expect(restoredReg.registerForm.get('school')?.value).toBe('Royal College');
    expect(restoredReg.registerForm.get('district')?.value).toBe('Colombo');
    expect(restoredReg.registerForm.get('termsConsent')?.value).toBe(false);

    const checkbox = harness.routeNativeElement?.querySelector<HTMLInputElement>('#termsConsent');
    expect(checkbox?.checked).toBe(false);
  });

  it('checks consent, clears validation error, focuses consent checkbox on Accept, blocks again if cleared, and submits to verify-email when accepted', async () => {
    const harness = await RouterTestingHarness.create('/student/register');
    const regComponent = harness.routeDebugElement?.componentInstance as StudentRegisterComponent;

    regComponent.registerForm.patchValue({
      fullName: 'Kavindi Silva',
      email: 'kavindi.test@example.com',
      password: 'StrongPassword1!',
      medium: 'Sinhala',
      streamId: regComponent.mathsStreamId,
      school: 'Visakha Vidyalaya',
      district: 'Colombo'
    });
    harness.detectChanges();

    // Attempt submit without accepting Terms -> blocked with validation error
    harness.routeNativeElement?.querySelector<HTMLButtonElement>('.btn-submit')?.click();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('#termsConsentError')?.textContent?.trim()).toBe(en.termsRequired);

    // Open Terms and click Accept and return to registration
    harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a.policy-link[href="/student/register/terms"]')?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const acceptBtn = harness.routeNativeElement?.querySelector<HTMLButtonElement>('.btn-accept');
    expect(acceptBtn?.textContent?.trim()).toBe('Accept and return to registration');
    acceptBtn?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    await harness.fixture.whenStable();

    const router = TestBed.inject(Router);
    expect(router.url).toBe('/student/register');

    const checkbox = harness.routeNativeElement?.querySelector<HTMLInputElement>('#termsConsent');
    expect(checkbox?.checked).toBe(true);
    expect(harness.routeNativeElement?.querySelector('#termsConsentError')).toBeNull();
    expect(document.activeElement).toBe(checkbox);

    // Unchecking the checkbox blocks submission again
    checkbox?.click();
    harness.detectChanges();
    expect(checkbox?.checked).toBe(false);
    expect(harness.routeNativeElement?.querySelector('#termsConsentError')?.textContent?.trim()).toBe(en.termsRequired);

    harness.routeNativeElement?.querySelector<HTMLButtonElement>('.btn-submit')?.click();
    harness.detectChanges();
    expect(router.url).toBe('/student/register');

    // Re-check and submit -> calls register API and redirects to /student/verify-email
    checkbox?.click();
    harness.detectChanges();
    harness.routeNativeElement?.querySelector<HTMLButtonElement>('.btn-submit')?.click();

    const httpMock = TestBed.inject(HttpTestingController);
    const req = httpMock.expectOne('http://localhost:5080/api/v1/auth/register/student');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      fullName: 'Kavindi Silva',
      email: 'kavindi.test@example.com',
      password: 'StrongPassword1!',
      grade: 12,
      medium: 'Sinhala',
      streamId: regComponent.mathsStreamId,
      school: 'Visakha Vidyalaya',
      district: 'Colombo'
    });
    req.flush({}, { status: 202, statusText: 'Accepted' });

    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toBe('/student/verify-email?email=kavindi.test@example.com');
    expect(TestBed.inject(StudentRegistrationDraftService).getSnapshot()).toBeNull();

    // Enter 6-digit verification code -> verifies student OTP, issues backend session tokens, and opens /student/dashboard
    const verifyComponent = harness.routeDebugElement?.componentInstance as VerifyEmailComponent;
    verifyComponent.onCodeChange('123456');
    verifyComponent.onVerify();
    // Duplicate click while verification is in flight is ignored
    verifyComponent.onVerify();

    const verifyReq = httpMock.expectOne('http://localhost:5080/api/v1/auth/verify-contact');
    expect(verifyReq.request.body).toEqual({
      email: 'kavindi.test@example.com',
      code: '123456'
    });
    verifyReq.flush(
      { accessToken: 'jwt-token', refreshToken: 'refresh-token', expiresAtUtc: '2026-12-01T00:00:00Z' },
      { status: 200, statusText: 'OK' }
    );

    const meReq = httpMock.expectOne('http://localhost:5080/api/v1/users/me');
    meReq.flush({
      email: 'kavindi.test@example.com',
      fullName: 'Kavindi Silva',
      roles: ['Student'],
      studentProfile: {
        grade: 12,
        medium: 'Sinhala',
        streamId: regComponent.mathsStreamId,
        school: 'Visakha Vidyalaya',
        district: 'Colombo'
      }
    });

    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toBe('/student/dashboard');
    expect(TestBed.inject(SessionService).current()?.accessToken).toBe('jwt-token');
    expect(TestBed.inject(SessionService).current()?.user?.fullName).toBe('Kavindi Silva');
    expect(JSON.stringify(localStorage)).not.toContain('StrongPassword1!');
    expect(JSON.stringify(sessionStorage)).not.toContain('StrongPassword1!');
  });

  it('redirects to /student/login without creating a tokenless session if /users/me returns 401 and errorInterceptor clears tokens', async () => {
    const harness = await RouterTestingHarness.create('/student/register');
    const regComponent = harness.routeDebugElement?.componentInstance as StudentRegisterComponent;

    regComponent.registerForm.patchValue({
      fullName: 'Tharushi Fernando',
      email: 'tharushi.test@example.com',
      password: 'StrongPassword1!',
      medium: 'Tamil',
      streamId: regComponent.bioStreamId,
      school: 'Vembadi Girls High School',
      district: 'Jaffna',
      termsConsent: true
    });
    harness.detectChanges();

    harness.routeNativeElement?.querySelector<HTMLButtonElement>('.btn-submit')?.click();
    const httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne('http://localhost:5080/api/v1/auth/register/student').flush({}, { status: 202, statusText: 'Accepted' });

    await harness.fixture.whenStable();
    harness.detectChanges();

    const router = TestBed.inject(Router);
    expect(router.url).toBe('/student/verify-email?email=tharushi.test@example.com');

    const verifyComponent = harness.routeDebugElement?.componentInstance as VerifyEmailComponent;
    verifyComponent.onCodeChange('654321');
    verifyComponent.onVerify();

    httpMock.expectOne('http://localhost:5080/api/v1/auth/verify-contact').flush(
      { accessToken: 'jwt-token', refreshToken: 'refresh-token', expiresAtUtc: '2026-12-01T00:00:00Z' },
      { status: 200, statusText: 'OK' }
    );
    httpMock.expectOne('http://localhost:5080/api/v1/users/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne('http://localhost:5080/api/v1/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });

    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/login?email=tharushi.test@example.com&verified=1');
    expect(TestBed.inject(SessionService).hasRole(['student'])).toBe(false);
    expect(TestBed.inject(SessionService).current()).toBeNull();
  });

  it('rejects wrong codes on the verification page, supports resend, and completes sign-in after verification page and dashboard reloads', async () => {
    // Simulates reloading /student/verify-email?email=... (no in-memory registration draft/password)
    const harness = await RouterTestingHarness.create('/student/verify-email?email=reloaded.student@example.com');
    const verifyComponent = harness.routeDebugElement?.componentInstance as VerifyEmailComponent;
    const httpMock = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);

    // 1. Wrong code shows clear error and stays on /student/verify-email
    verifyComponent.onCodeChange('000000');
    verifyComponent.onVerify();
    httpMock.expectOne('http://localhost:5080/api/v1/auth/verify-contact').flush(null, {
      status: 401,
      statusText: 'Unauthorized'
    });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/verify-email?email=reloaded.student@example.com');
    expect(verifyComponent.hasError).toBe(true);
    expect(verifyComponent.errorMessage).toContain('Invalid or expired verification code');

    // 2. Resend after countdown expires sends a new code and resets OTP boxes
    verifyComponent.countdown = 0;
    verifyComponent.onResend();
    httpMock.expectOne('http://localhost:5080/api/v1/auth/resend-verification').flush({}, {
      status: 202,
      statusText: 'Accepted'
    });
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(verifyComponent.successMessage).toContain('new verification code');
    expect(verifyComponent.token).toBe('');

    // 3. Entering the new code completes verification, issues tokens, loads profile, and opens /student/dashboard
    verifyComponent.onCodeChange('112233');
    verifyComponent.onVerify();

    httpMock.expectOne('http://localhost:5080/api/v1/auth/verify-contact').flush(
      { accessToken: 'reloaded-jwt', refreshToken: 'reloaded-refresh', expiresAtUtc: '2026-12-01T00:00:00Z' },
      { status: 200, statusText: 'OK' }
    );
    httpMock.expectOne('http://localhost:5080/api/v1/users/me').flush({
      email: 'reloaded.student@example.com',
      fullName: 'Reloaded Student',
      roles: ['Student'],
      studentProfile: {
        grade: 12,
        medium: 'English',
        streamId: '44444444-4444-4444-4444-444444444444',
        school: 'Ananda College',
        district: 'Colombo'
      }
    });

    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/dashboard');
    expect(TestBed.inject(SessionService).hasRole(['student'])).toBe(true);
    expect(TestBed.inject(SessionService).current()?.accessToken).toBe('reloaded-jwt');
  });

  it('keeps the student signed in across a full Dashboard page refresh after verification', async () => {
    localStorage.setItem('ur_guru_user_role', 'student');
    localStorage.setItem('ur_guru_access_token', 'reloaded-jwt');
    localStorage.setItem('ur_guru_refresh_token', 'reloaded-refresh');
    localStorage.setItem('ur_guru_user_profile', JSON.stringify({
      email: 'reloaded.student@example.com',
      fullName: 'Reloaded Student',
      roles: ['Student'],
      grade: 12,
      medium: 'English'
    }));

    // Re-create module so SessionService initializes fresh from browser storage (just like a full browser reload)
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en, ta, si },
          preloadLangs: true,
          translocoConfig: { availableLangs: ['en', 'ta', 'si'], defaultLang: 'en', reRenderOnLangChange: true }
        })
      ],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        {
          provide: APP_SETTINGS,
          useValue: {
            production: false,
            apiBaseUrl: 'http://localhost:5080/api/v1',
            previewEnabled: false
          }
        },
        provideRouter([
          { path: 'student/dashboard', canActivate: [roleGuard('student')], component: DashboardPageComponent },
          { path: 'student/login', component: StudentSignInComponent },
          { path: 'login', component: StudentSignInComponent }
        ])
      ]
    });

    const refreshedHarness = await RouterTestingHarness.create('/student/dashboard');
    await refreshedHarness.fixture.whenStable();
    refreshedHarness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/student/dashboard');
    expect(TestBed.inject(SessionService).hasRole(['student'])).toBe(true);
    expect(TestBed.inject(SessionService).current()?.accessToken).toBe('reloaded-jwt');
    expect(TestBed.inject(SessionService).current()?.user?.fullName).toBe('Reloaded Student');
  });

  it('renders GCE A/L as a non-clickable static display on /student/register and aligns /login & /auth/welcome with Prototype ST-03', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([
      { path: 'login', component: LoginComponent },
      { path: 'auth/welcome', component: WelcomeRoleComponent },
      { path: 'auth/choice', component: AuthChoiceComponent },
      { path: 'student/register', component: StudentRegisterComponent },
    ]);

    const harness = await RouterTestingHarness.create('/student/register');
    const regHost = harness.routeNativeElement as HTMLElement;
    const staticBox = regHost.querySelector('.readonly-box')!;
    expect(staticBox).toBeTruthy();
    expect(staticBox.querySelector('input')).toBeNull();
    expect(staticBox.querySelector('.static-level-value')?.textContent?.trim()).toBe('GCE A/L');
    expect(getComputedStyle(staticBox).pointerEvents).toBe('none');

    await harness.navigateByUrl('/login', LoginComponent);
    const loginHost = harness.routeNativeElement as HTMLElement;
    expect(loginHost.textContent).toContain('A smarter way to learn');
    expect(loginHost.textContent).toContain('Continue as Student →');
    expect(loginHost.textContent).toContain('Continue as Teacher →');
    expect(loginHost.textContent).not.toContain('Student preview');
    expect(loginHost.querySelectorAll('a.access-primary').length).toBe(2);

    await harness.navigateByUrl('/auth/welcome', WelcomeRoleComponent);
    const welcomeHost = harness.routeNativeElement as HTMLElement;
    expect(welcomeHost.textContent).toContain('A smarter way to learn');
    const welcomeButtons = Array.from(welcomeHost.querySelectorAll<HTMLButtonElement>('section.card button.btn'));
    expect(welcomeButtons.length).toBe(2);
    expect(welcomeButtons.map((b) => b.textContent?.trim())).toEqual(['Continue as Student →', 'Continue as Teacher →']);
  });

  it('prefills the last registered student email and password on /student/login after logging out from /student/dashboard without storing password in browser storage', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([
      { path: 'student/register', component: StudentRegisterComponent },
      { path: 'student/verify-email', component: VerifyEmailComponent },
      { path: 'student/login', component: StudentSignInComponent },
      {
        path: 'student',
        canActivate: [roleGuard('student')],
        component: LayoutComponent,
        children: [{ path: 'dashboard', component: DashboardPageComponent }]
      }
    ]);

    const harness = await RouterTestingHarness.create('/student/register');
    const regComponent = harness.routeDebugElement?.componentInstance as StudentRegisterComponent;
    const httpMock = TestBed.inject(HttpTestingController);

    regComponent.registerForm.patchValue({
      fullName: 'Arjun Selvam',
      email: 'arjun.selvam@example.com',
      password: 'StrongPassword1!',
      medium: 'Tamil',
      streamId: regComponent.mathsStreamId,
      school: 'Jaffna Hindu College',
      district: 'Jaffna',
      termsConsent: true
    });
    harness.detectChanges();

    harness.routeNativeElement?.querySelector<HTMLButtonElement>('.btn-submit')?.click();
    httpMock.expectOne('http://localhost:5080/api/v1/auth/register/student').flush({}, { status: 202, statusText: 'Accepted' });
    await harness.fixture.whenStable();
    harness.detectChanges();

    const verifyComponent = harness.routeDebugElement?.componentInstance as VerifyEmailComponent;
    verifyComponent.onCodeChange('778899');
    verifyComponent.onVerify();

    httpMock.expectOne('http://localhost:5080/api/v1/auth/verify-contact').flush(
      { accessToken: 'arjun-jwt', refreshToken: 'arjun-refresh', expiresAtUtc: '2026-12-01T00:00:00Z' },
      { status: 200, statusText: 'OK' }
    );
    httpMock.expectOne('http://localhost:5080/api/v1/users/me').flush({
      email: 'arjun.selvam@example.com',
      fullName: 'Arjun Selvam',
      roles: ['Student'],
      studentProfile: {
        grade: 12,
        medium: 'Tamil',
        streamId: regComponent.mathsStreamId,
        school: 'Jaffna Hindu College',
        district: 'Jaffna'
      }
    });
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toBe('/student/dashboard');

    // Open profile menu -> Log out -> Confirm Log out
    const rootHost = harness.fixture.nativeElement as HTMLElement;
    rootHost.querySelector<HTMLButtonElement>('button.profile-trigger')?.click();
    harness.detectChanges();
    rootHost.querySelector<HTMLButtonElement>('.profile-dropdown button.danger-item')?.click();
    harness.detectChanges();
    rootHost.querySelector<HTMLButtonElement>('.logout-actions button.confirm-btn')?.click();

    httpMock.expectOne('http://localhost:5080/api/v1/auth/logout').flush({}, { status: 204, statusText: 'No Content' });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/login');
    const signInComponent = harness.routeDebugElement?.componentInstance as StudentSignInComponent;
    expect(signInComponent.loginForm.get('email')?.value).toBe('arjun.selvam@example.com');
    expect(signInComponent.loginForm.get('password')?.value).toBe('StrongPassword1!');
    expect(signInComponent.loginForm.valid).toBe(true);

    // Ensure password was never persisted in browser storage or URL
    expect(router.url).not.toContain('StrongPassword1!');
    expect(JSON.stringify(localStorage)).not.toContain('StrongPassword1!');
    expect(JSON.stringify(sessionStorage)).not.toContain('StrongPassword1!');
  });
});
