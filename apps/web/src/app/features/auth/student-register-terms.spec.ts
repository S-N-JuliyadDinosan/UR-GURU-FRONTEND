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
import { StudentRegisterComponent } from './student-register.component';
import { StudentRegistrationDraftService } from './student-registration-draft.service';
import { StudentSignInComponent } from './student-signin.component';
import { StudentTermsComponent } from './student-terms.component';
import { VerifyEmailComponent } from './verify-email.component';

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
          { path: 'login', component: StudentSignInComponent }
        ])
      ]
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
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

    // Enter 6-digit verification code -> verifies contact, logs in automatically, and opens /student/dashboard
    const verifyComponent = harness.routeDebugElement?.componentInstance as VerifyEmailComponent;
    verifyComponent.token = '123456';
    verifyComponent.onVerify();

    const verifyReq = httpMock.expectOne('http://localhost:5080/api/v1/auth/verify-contact');
    expect(verifyReq.request.body).toEqual({
      email: 'kavindi.test@example.com',
      code: '123456'
    });
    verifyReq.flush({}, { status: 200, statusText: 'OK' });

    const loginReq = httpMock.expectOne('http://localhost:5080/api/v1/auth/login');
    loginReq.flush(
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
    expect(TestBed.inject(SessionService).current()?.user?.fullName).toBe('Kavindi Silva');
  });

  it('still lands on /student/dashboard after OTP verify even if /users/me returns 401 and authInterceptor clears tokens', async () => {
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

    httpMock.expectOne('http://localhost:5080/api/v1/auth/verify-contact').flush(null, { status: 204, statusText: 'No Content' });
    httpMock.expectOne('http://localhost:5080/api/v1/auth/login').flush(
      { accessToken: 'jwt-token', refreshToken: 'refresh-token', expiresAtUtc: '2026-12-01T00:00:00Z' },
      { status: 200, statusText: 'OK' }
    );
    httpMock.expectOne('http://localhost:5080/api/v1/users/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne('http://localhost:5080/api/v1/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });

    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/dashboard');
    expect(TestBed.inject(SessionService).hasRole(['student'])).toBe(true);
    expect(TestBed.inject(SessionService).current()?.user?.fullName).toBe('Tharushi Fernando');
  });

  it('lands on /student/dashboard after OTP verify even after a page reload on /student/verify-email', async () => {
    const harness = await RouterTestingHarness.create('/student/verify-email?email=reloaded.student@example.com');
    const verifyComponent = harness.routeDebugElement?.componentInstance as VerifyEmailComponent;

    verifyComponent.onCodeChange('112233');
    verifyComponent.onVerify();

    const httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne('http://localhost:5080/api/v1/auth/verify-contact').flush(null, { status: 204, statusText: 'No Content' });

    await harness.fixture.whenStable();
    harness.detectChanges();

    const router = TestBed.inject(Router);
    expect(router.url).toBe('/student/dashboard');
    expect(TestBed.inject(SessionService).hasRole(['student'])).toBe(true);
  });
});
