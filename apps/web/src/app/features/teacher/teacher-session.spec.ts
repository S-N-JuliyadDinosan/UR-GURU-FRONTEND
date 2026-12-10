import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouterTestingHarness } from '@angular/router/testing';
import { Session } from '@ur/models/session';
import { SessionService } from '@ur/core/auth/session.service';
import { TEACHER_SESSION_PORT, TeacherSessionPort } from '@ur/core/auth/teacher-session-port';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { authInterceptor } from '@ur/core/interceptors/auth.interceptor';
import { errorInterceptor } from '@ur/core/interceptors/error.interceptor';
import { TeacherAuthService } from './teacher-auth.service';
import { teacherApprovalGuard, teacherSessionGuard } from './teacher-session.guard';
import { TutorDraftService } from './tutor-draft.service';
import { routes } from '../../app.routes';
import { AssignmentsPageComponent } from './assignments/pages/assignments.component';
import { tutorTranslations } from './tutor-translations';

const teacher = (id = 'a', token = 'opaque-test-token'): Session => ({
  role: 'teacher',
  accessToken: token,
  identity: { id, email: id + '@example.com' },
});
function pending<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function setup(port: TeacherSessionPort | null = null, production = true) {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: APP_SETTINGS,
        useValue: { apiBaseUrl: '/api/v1', production, previewEnabled: true },
      },
      { provide: TEACHER_SESSION_PORT, useValue: port },
      provideRouter([]),
      provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return {
    session: TestBed.inject(SessionService),
    http: TestBed.inject(HttpClient),
    requests: TestBed.inject(HttpTestingController),
  };
}
function adapter() {
  return {
    restore: vi.fn(async () => teacher()),
    refresh: vi.fn(async () => teacher('a', 'renewed-test-token')),
    revoke: vi.fn(async () => {}),
  };
}
afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.useRealTimers();
});
describe('T07 Teacher session security', () => {
  it('cannot replace a Student session established while Teacher login was in flight', () => {
    const { session, requests } = setup();
    const auth = TestBed.inject(TeacherAuthService);
    auth.login({ email: 'a@example.com', password: 'test' }).subscribe();
    session.acceptBackendSession({ role: 'student', accessToken: 'student-test' });
    requests
      .expectOne('/api/v1/auth/login')
      .flush({ accessToken: 'late', user: { role: 'teacher', ...teacher().identity } });
    expect(session.current()?.role).toBe('student');
    expect(auth.isAuthenticating()).toBe(false);
  });
  it('opens real Teacher private assignment drafts without previewRole or sample submissions', async () => {
    const { session } = setup();
    session.acceptBackendSession(teacher());
    TestBed.inject(Router).resetConfig([
      { path: 'assignments', component: AssignmentsPageComponent },
    ]);
    const harness = await RouterTestingHarness.create('/assignments?step=create');
    expect(harness.routeNativeElement?.textContent).toContain('Assignment Title');
    expect(harness.routeNativeElement?.textContent).not.toContain(
      'Live assignment data is currently unavailable.',
    );
    expect(session.previewRole()).toBeNull();
  });
  it('does not let old revocation finish or deduplication affect a new account logout', async () => {
    const port = adapter(),
      old = pending<void>();
    port.revoke.mockReturnValueOnce(old.promise);
    const { session } = setup(port);
    session.acceptBackendSession(teacher());
    const first = session.logout();
    session.acceptBackendSession(teacher('b'));
    await session.logout();
    expect(port.revoke).toHaveBeenCalledTimes(2);
    old.resolve();
    await first;
    expect(session.current()).toBeNull();
    expect(session.revocation()).toBe('confirmed');
  });
  it('local logout clears T03 proof and authenticated identity', async () => {
    const { session, requests } = setup();
    const auth = TestBed.inject(TeacherAuthService);
    auth.login({ email: 'a@example.com', password: 'test' }).subscribe();
    requests
      .expectOne('/api/v1/auth/login')
      .flush({ accessToken: 'test', user: { role: 'teacher', ...teacher().identity } });
    auth.verifyContact({ email: 'a@example.com', code: '123456' }).subscribe();
    requests.expectOne('/api/v1/auth/verify-contact').flush({ verified: true });
    expect(auth.isVerifiedFor('a@example.com')).toBe(true);
    await session.logout();
    expect(auth.isVerifiedFor('a@example.com')).toBe(false);
    expect(auth.authenticatedTeacher()).toBeNull();
  });
  it('translates session guidance in both supported additional languages', () => {
    for (const key of [
      'Restoring your session. Please wait.',
      'Renewing your session. Please wait.',
      'Your session has expired. Please sign in again.',
      'Session restoration is unavailable. Please sign in again.',
      'Signing out...',
      'Sign in to continue. Server session revocation has not been confirmed.',
    ]) {
      expect(tutorTranslations[key]?.[0]).toBeTruthy();
      expect(tutorTranslations[key]?.[1]).toBeTruthy();
    }
  });
  it('fails closed with no restoration/refresh contract', async () => {
    const { session } = setup();
    await session.initialize();
    expect(session.state()).toBe('unavailable');
    expect(session.hasRole(['teacher'])).toBe(false);
    expect(await session.refresh()).toBe(false);
    expect(session.current()).toBeNull();
  });
  it('initializes once and waits for authoritative identity', async () => {
    const port = adapter(),
      result = pending<Session | null>();
    port.restore.mockReturnValue(result.promise as Promise<Session>);
    const { session } = setup(port);
    const first = session.initialize();
    expect(session.initialize()).toBe(first);
    expect(session.state()).toBe('initializing');
    expect(session.hasRole(['teacher'])).toBe(false);
    result.resolve(teacher());
    await first;
    expect(port.restore).toHaveBeenCalledTimes(1);
    expect(session.hasRole(['teacher'])).toBe(true);
  });
  it('does not restore after logout', async () => {
    const port = adapter(),
      result = pending<Session>();
    port.restore.mockReturnValue(result.promise);
    const { session } = setup(port);
    const init = session.initialize();
    await session.logout();
    result.resolve(teacher());
    await init;
    expect(session.current()).toBeNull();
  });
  it.each([
    null,
    { role: 'teacher', accessToken: 'token' },
    { ...teacher(), role: 'student' },
    { ...teacher(), expiresAt: 0 },
  ])('rejects invalid restoration %j', async (value) => {
    const port = adapter();
    port.restore.mockResolvedValue(value as Session);
    const { session } = setup(port);
    await session.initialize();
    expect(session.current()).toBeNull();
    expect(session.hasRole(['teacher'])).toBe(false);
  });
  it('handles restoration rejection without leaking diagnostics', async () => {
    const port = adapter();
    port.restore.mockRejectedValue(new Error('private details'));
    const { session } = setup(port);
    await session.initialize();
    expect(session.state()).toBe('unavailable');
  });
  it('renews once for concurrent requests and preserves account state', async () => {
    const port = adapter(),
      result = pending<Session>();
    port.refresh.mockReturnValue(result.promise);
    const { session } = setup(port);
    session.acceptBackendSession(teacher());
    const draft = TestBed.inject(TutorDraftService);
    draft.profile.update((p) => ({ ...p, name: 'Private draft' }));
    const a = session.refresh(),
      b = session.refresh();
    expect(a).toBe(b);
    expect(session.state()).toBe('refreshing');
    result.resolve(teacher('a', 'renewed'));
    expect(await a).toBe(true);
    expect(port.refresh).toHaveBeenCalledTimes(1);
    expect(draft.profile().name).toBe('Private draft');
  });
  it.each(['logout', 'switch'])('rejects late renewal after %s', async (action) => {
    const port = adapter(),
      result = pending<Session>();
    port.refresh.mockReturnValue(result.promise);
    const { session } = setup(port);
    session.acceptBackendSession(teacher());
    const renew = session.refresh();
    if (action === 'logout') await session.logout();
    else session.acceptBackendSession(teacher('b'));
    result.resolve(teacher());
    expect(await renew).toBe(false);
    expect(session.current()?.identity?.id ?? null).toBe(action === 'logout' ? null : 'b');
  });
  it.each(['failure', 'other-owner', 'expired'])('expires on invalid renewal: %s', async (mode) => {
    const port = adapter();
    if (mode === 'failure') port.refresh.mockRejectedValue(new Error('invalid refresh'));
    else
      port.refresh.mockResolvedValue(
        mode === 'other-owner' ? teacher('b') : { ...teacher(), expiresAt: 0 },
      );
    const { session } = setup(port);
    session.acceptBackendSession(teacher());
    expect(await session.refresh()).toBe(false);
    expect(session.state()).toBe('expired');
    expect(session.current()).toBeNull();
  });
  it('expires only at backend-mapped expiry and clears sensitive account data', () => {
    vi.useFakeTimers();
    const { session } = setup();
    session.acceptBackendSession({ ...teacher(), expiresAt: Date.now() + 1000 });
    const draft = TestBed.inject(TutorDraftService);
    draft.profile.update((p) => ({ ...p, name: 'Private' }));
    vi.advanceTimersByTime(1001);
    expect(session.state()).toBe('expired');
    expect(draft.profile().name).toBe('');
    expect(session.current()).toBeNull();
  });
  it('does not invent token expiry', () => {
    vi.useFakeTimers();
    const { session } = setup();
    session.acceptBackendSession(teacher());
    vi.advanceTimersByTime(86400000);
    expect(session.current()).not.toBeNull();
  });
  it('clears scoped persisted drafts even before services instantiate and preserves unrelated storage', () => {
    const { session } = setup();
    sessionStorage.setItem('ur-guru.tutor-state.assignments', '["old"]');
    sessionStorage.setItem('student-data', 'keep');
    localStorage.setItem('ordinary-library-file', 'keep');
    session.acceptBackendSession(teacher());
    expect(sessionStorage.getItem('ur-guru.tutor-state.assignments')).toBeNull();
    expect(sessionStorage.getItem('student-data')).toBe('keep');
    expect(localStorage.getItem('ordinary-library-file')).toBe('keep');
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(
      'opaque-test-token',
    );
  });
  it('clears local session immediately and deduplicates revocation even on failure', async () => {
    const port = adapter(),
      result = pending<void>();
    port.revoke.mockReturnValue(result.promise);
    const { session } = setup(port);
    session.acceptBackendSession(teacher());
    const a = session.logout(),
      b = session.logout();
    expect(a).toBe(b);
    expect(session.current()).toBeNull();
    expect(session.state()).toBe('logging-out');
    result.reject(new Error('network'));
    await a;
    expect(port.revoke).toHaveBeenCalledTimes(1);
    expect(session.revocation()).toBe('unconfirmed');
  });
  it('records confirmed revocation only from approved adapter', async () => {
    const { session } = setup(adapter());
    session.acceptBackendSession(teacher());
    await session.logout();
    expect(session.revocation()).toBe('confirmed');
  });
  it('production ignores edited preview storage and flags', () => {
    sessionStorage.setItem('ur-guru.teacher-preview-session', 'teacher');
    const { session } = setup();
    session.enterPreview('teacher');
    expect(session.hasRole(['teacher'])).toBe(false);
  });
  it('real Teacher access works without preview and has no sample authority', () => {
    const { session } = setup(null, false);
    session.enterPreview('teacher');
    session.acceptBackendSession(teacher());
    expect(session.previewRole()).toBeNull();
    expect(session.hasRole(['teacher'])).toBe(true);
    expect(sessionStorage.getItem('ur-guru.teacher-preview-session')).toBeNull();
  });
  it('preserves Student and Admin role matching', () => {
    const { session } = setup();
    for (const role of ['student', 'admin'] as const) {
      session.acceptBackendSession({ role, accessToken: 'test' });
      expect(session.hasRole([role])).toBe(true);
      expect(session.hasRole(['teacher'])).toBe(false);
    }
  });
  it('attaches bearer only to API business requests, preserving headers', () => {
    const { session, http, requests } = setup();
    session.acceptBackendSession(teacher());
    http.get('/api/v1/teachers/me', { headers: { 'X-Test': 'preserved' } }).subscribe();
    const req = requests.expectOne('/api/v1/teachers/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer opaque-test-token');
    expect(req.request.headers.get('X-Test')).toBe('preserved');
    req.flush({});
  });
  it.each([
    'https://external.example/api/v1/me',
    '/api/v10/me',
    '//external.example/api/v1/me',
    '/api/v1/auth/login',
    '/api/v1/auth/refresh',
  ])('does not attach private credentials to %s', (url) => {
    const { session, http, requests } = setup();
    session.acceptBackendSession(teacher());
    http.get(url).subscribe();
    const req = requests.expectOne(url);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
  it.each([403, 0, 500])('preserves session and propagates HTTP %i', (status) => {
    const { session, http, requests } = setup();
    session.acceptBackendSession(teacher());
    const error = vi.fn();
    http.get('/api/v1/teachers/me').subscribe({ error });
    requests.expectOne('/api/v1/teachers/me').flush(null, { status, statusText: 'test' });
    expect(error).toHaveBeenCalled();
    expect(session.current()).not.toBeNull();
  });
  it('expires on current-session 401 when refresh is unavailable', () => {
    const { session, http, requests } = setup();
    session.acceptBackendSession(teacher());
    http.get('/api/v1/teachers/me').subscribe({ error: () => {} });
    requests.expectOne('/api/v1/teachers/me').flush(null, { status: 401, statusText: 'test' });
    expect(session.state()).toBe('expired');
    requests.expectNone('/api/v1/auth/refresh');
  });
  it('does not expire a newer account on stale request 401 or auth-endpoint 401', () => {
    const { session, http, requests } = setup();
    session.acceptBackendSession(teacher());
    http.get('/api/v1/teachers/me').subscribe({ error: () => {} });
    session.acceptBackendSession(teacher('b'));
    requests.expectOne('/api/v1/teachers/me').flush(null, { status: 401, statusText: 'test' });
    http.post('/api/v1/auth/login', {}).subscribe({ error: () => {} });
    requests.expectOne('/api/v1/auth/login').flush(null, { status: 401, statusText: 'test' });
    expect(session.current()?.identity?.id).toBe('b');
  });
  it('retries concurrent safe requests once using a single renewal', async () => {
    const port = adapter(),
      result = pending<Session>();
    port.refresh.mockReturnValue(result.promise);
    const { session, http, requests } = setup(port);
    session.acceptBackendSession(teacher());
    const errors = vi.fn();
    http.get('/api/v1/a').subscribe({ error: errors });
    http.get('/api/v1/b').subscribe({ error: errors });
    requests.expectOne('/api/v1/a').flush(null, { status: 401, statusText: 'test' });
    requests.expectOne('/api/v1/b').flush(null, { status: 401, statusText: 'test' });
    expect(port.refresh).toHaveBeenCalledTimes(1);
    result.resolve(teacher('a', 'new-token'));
    await session.refresh();
    await Promise.resolve();
    for (const url of ['/api/v1/a', '/api/v1/b']) {
      const retry = requests.expectOne(url);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer new-token');
      retry.flush(null, { status: 401, statusText: 'test' });
    }
    expect(errors).toHaveBeenCalledTimes(2);
    expect(port.refresh).toHaveBeenCalledTimes(1);
    expect(session.current()).toBeNull();
  });
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'never replays unsafe %s requests/uploads',
    (method) => {
      const port = adapter();
      const { session, http, requests } = setup(port);
      session.acceptBackendSession(teacher());
      http
        .request(method, '/api/v1/mutation', { body: new FormData() })
        .subscribe({ error: () => {} });
      requests.expectOne('/api/v1/mutation').flush(null, { status: 401, statusText: 'test' });
      expect(port.refresh).not.toHaveBeenCalled();
      requests.expectNone('/api/v1/mutation');
    },
  );
  it('Teacher guard waits for initialization and rejects wrong roles', async () => {
    const port = adapter(),
      result = pending<Session>();
    port.restore.mockReturnValue(result.promise);
    const { session } = setup(port);
    const guard = TestBed.runInInjectionContext(() =>
      teacherSessionGuard({} as never, {} as never),
    );
    result.resolve(teacher());
    expect(await guard).toBe(true);
    session.acceptBackendSession({ role: 'student', accessToken: 'test' });
    const denied = await TestBed.runInInjectionContext(() =>
      teacherSessionGuard({} as never, {} as never),
    );
    expect(String(denied)).toBe('/teacher/portal?step=sign-in');
  });
  it('keeps public recovery and portal routes unguarded', () => {
    for (const path of ['teacher/portal', 'teacher/forgot-password', 'teacher/reset-password'])
      expect(routes.find((r) => r.path === path)?.canActivate).toBeUndefined();
    expect(routes.find((r) => r.path === 'teacher')?.canActivate).toContain(teacherSessionGuard);
  });
  it('routes pending teachers to verification and keeps approved workspaces available', () => {
    const { session } = setup(adapter());
    const canOpen = (path: string) => TestBed.runInInjectionContext(() =>
      teacherApprovalGuard({ routeConfig: { path } } as never, {} as never),
    );
    const accessToken = (teacherVerified: string) =>
      `header.${btoa(JSON.stringify({ teacher_verified: teacherVerified })).replace(/=+$/, '')}.signature`;

    session.acceptBackendSession({ ...teacher(), accessToken: accessToken('false') });
    expect(String(canOpen('classes'))).toBe('/teacher/verification');
    expect(canOpen('verification')).toBe(true);
    expect(canOpen('support')).toBe(true);

    session.acceptBackendSession({ ...teacher(), accessToken: accessToken('true') });
    expect(canOpen('classes')).toBe(true);
  });
  it.each([
    { accessToken: '  ', user: { id: 'a', email: 'a@example.com', role: 'teacher' } },
    { accessToken: 'test', user: { role: 'teacher' } },
    { accessToken: 'test', user: { id: 'a', email: 'b@example.com', role: 'teacher' } },
  ])('rejects malformed login %j', (response) => {
    const { session, requests } = setup();
    const auth = TestBed.inject(TeacherAuthService);
    auth.login({ email: 'a@example.com', password: 'test' }).subscribe({ error: () => {} });
    requests.expectOne('/api/v1/auth/login').flush(response);
    expect(session.current()).toBeNull();
  });
  it('ignores login response after logout and prevents duplicate login', () => {
    const { session, requests } = setup();
    const auth = TestBed.inject(TeacherAuthService);
    auth.login({ email: 'a@example.com', password: 'test' }).subscribe();
    auth.login({ email: 'a@example.com', password: 'test' }).subscribe();
    const request = requests.expectOne('/api/v1/auth/login');
    requests.expectNone('/api/v1/auth/login');
    session.clear();
    request.flush({ accessToken: 'late-token', user: { ...teacher().identity, role: 'teacher' } });
    expect(session.current()).toBeNull();
    expect(auth.authenticatedTeacher()).toBeNull();
  });
});
