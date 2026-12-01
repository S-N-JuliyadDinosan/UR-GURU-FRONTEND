import { TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { Router, NavigationStart, NavigationEnd, provideRouter } from '@angular/router';
import { Location } from '@angular/common';
import { Subject, of, NEVER, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionService } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Session } from '@ur/models/session';
import { PasswordChangeComponent, TEACHER_PASSWORD_CHANGE_PORT } from './password-change.component';
import { TeacherBackNavigation } from './teacher-back-navigation.service';
@Component({ template: '' })
class EmptyPage {}
const account = (): Session => ({
  role: 'teacher',
  accessToken: 'synthetic-token',
  identity: { id: 'teacher-a', email: 'synthetic@example.invalid' },
});
function passwordSetup(enabled = true) {
  const current = signal<Session | null>(account());
  const change = vi.fn(
    (_input: Readonly<{ currentPassword: string; newPassword: string }>, _op: string) =>
      NEVER as import('rxjs').Observable<unknown>,
  );
  const logout = vi.fn(async () => {
    current.set(null);
    TestBed.inject(SessionLifecycle).ended.next();
  });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: EmptyPage }]),
      { provide: SessionService, useValue: { current, logout } },
      { provide: TEACHER_PASSWORD_CHANGE_PORT, useValue: enabled ? { change } : null },
    ],
  });
  const fixture = TestBed.createComponent(PasswordChangeComponent);
  fixture.detectChanges();
  const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
  const fill = (old = 'OldPass1!', next = 'NewPass2!', confirm = next) => {
    for (const [name, value] of [
      ['current', old],
      ['new', next],
      ['confirmation', confirm],
    ])
      (form.elements.namedItem(name) as HTMLInputElement).value = value;
  };
  const submit = () => {
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
  };
  return { current, change, logout, fixture, form, fill, submit };
}
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe('Authenticated Teacher password change boundary', () => {
  it('disables credential entry without a configured approved adapter', () => {
    const h = passwordSetup(false);
    expect(h.form.querySelector('button[type=submit]')?.hasAttribute('disabled')).toBe(true);
    expect(Array.from(h.form.querySelectorAll('input')).every((i) => i.disabled)).toBe(true);
    h.fill();
    h.submit();
    expect(h.change).not.toHaveBeenCalled();
    expect(h.form.textContent).toContain('No password has been changed');
  });
  it('validates confirmation and password policy before any request', () => {
    const h = passwordSetup();
    for (const values of [
      ['OldPass1!', 'weak', 'weak'],
      ['OldPass1!', 'NewPass2!', 'different'],
      ['OldPass1!', 'OldPass1!', 'OldPass1!'],
      ['', 'NewPass2!', 'NewPass2!'],
    ]) {
      h.fill(...(values as [string, string, string]));
      h.submit();
    }
    expect(h.change).not.toHaveBeenCalled();
    expect(h.form.textContent).toContain('Check the current password');
  });
  it('changes only through authoritative account confirmation and signs out', async () => {
    const h = passwordSetup();
    let serverPassword = 'OldPass1!';
    h.change.mockImplementation((i, op) => {
      expect(i.currentPassword).toBe(serverPassword);
      serverPassword = i.newPassword;
      return of({
        ownerId: 'teacher-a',
        operationId: op,
        outcome: 'changed',
        reauthenticationRequired: true,
      });
    });
    h.fill();
    h.submit();
    await h.fixture.whenStable();
    expect(h.logout).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/teacher/portal?step=sign-in');
    expect(serverPassword === 'NewPass2!').toBe(true);
    expect(serverPassword === 'OldPass1!').toBe(false);
    expect(h.form.querySelector('input')?.value).toBe('');
  });
  it('locks duplicate pending submits and clears form secrets immediately', () => {
    const h = passwordSetup();
    h.fill();
    h.submit();
    expect(h.form.querySelector('input')?.value).toBe('');
    h.submit();
    expect(h.change).toHaveBeenCalledTimes(1);
    expect(h.fixture.componentInstance.busy()).toBe(true);
    expect(h.form.querySelector('input')?.value).toBe('');
  });
  it('does not claim success for a nonapplied change', () => {
    const h = passwordSetup();
    h.change.mockImplementation((_i, op) =>
      of({ ownerId: 'teacher-a', operationId: op, outcome: 'not-applied' }),
    );
    h.fill();
    h.submit();
    expect(h.logout).not.toHaveBeenCalled();
    expect(h.form.textContent).toContain('password was not changed');
    expect(h.fixture.componentInstance.uncertain()).toBe(false);
  });
  for (const invalid of ['wrong-owner', 'wrong-operation', 'unconfirmed-change'])
    it('locks ambiguous acknowledgement ' + invalid, () => {
      const h = passwordSetup();
      h.change.mockImplementation((_i, op) =>
        of({
          ownerId: invalid === 'wrong-owner' ? 'other' : 'teacher-a',
          operationId: invalid === 'wrong-operation' ? 'other' : op,
          outcome: 'changed',
          reauthenticationRequired: invalid !== 'unconfirmed-change',
        }),
      );
      h.fill();
      h.submit();
      expect(h.fixture.componentInstance.uncertain()).toBe(true);
      expect(h.logout).not.toHaveBeenCalled();
      expect(h.form.textContent).toContain('outcome unknown');
      h.fill();
      h.submit();
      expect(h.change).toHaveBeenCalledTimes(1);
    });
  it('does not replay an unknown transport outcome', () => {
    const h = passwordSetup();
    h.change.mockReturnValue(throwError(() => ({ status: 503 })));
    h.fill();
    h.submit();
    h.submit();
    expect(h.change).toHaveBeenCalledTimes(1);
    expect(h.fixture.componentInstance.uncertain()).toBe(true);
    expect(h.form.querySelector('input')?.value).toBe('');
  });
  it('cancels protected operations on account switching and logout', () => {
    const h = passwordSetup();
    const pending = new Subject<unknown>();
    h.change.mockReturnValue(pending);
    h.fill();
    h.submit();
    expect(pending.observed).toBe(true);
    h.current.set({ ...account(), identity: { id: 'teacher-b', email: 'other@example.invalid' } });
    h.fixture.detectChanges();
    expect(pending.observed).toBe(false);
    expect(h.form.querySelector('input')?.value).toBe('');
    TestBed.inject(SessionLifecycle).ended.next();
    expect(h.fixture.componentInstance.busy()).toBe(false);
  });
  it('times out without automatic retry or persistent password storage', async () => {
    vi.useFakeTimers();
    const h = passwordSetup();
    const store = vi.spyOn(Storage.prototype, 'setItem');
    h.fill();
    h.submit();
    await vi.advanceTimersByTimeAsync(15001);
    expect(h.fixture.componentInstance.uncertain()).toBe(true);
    expect(store).not.toHaveBeenCalled();
    expect(h.logout).not.toHaveBeenCalled();
  });
});
describe('Teacher previous-screen history', () => {
  function setup() {
    const events = new Subject<unknown>();
    const router = { events, navigateByUrl: vi.fn() };
    const location = { back: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: Location, useValue: location },
      ],
    });
    const back = TestBed.inject(TeacherBackNavigation);
    return { back, events, router, location };
  }
  it('returns through native history preserving exact class filter context', () => {
    const h = setup();
    h.events.next(new NavigationStart(1, '/teacher/classes?step=hub'));
    h.events.next(new NavigationEnd(1, '/teacher/classes?step=hub', '/teacher/classes?step=hub'));
    h.events.next(new NavigationStart(2, '/teacher/schedule?classId=synthetic'));
    h.events.next(
      new NavigationEnd(
        2,
        '/teacher/schedule?classId=synthetic',
        '/teacher/schedule?classId=synthetic',
      ),
    );
    h.back.back();
    expect(h.location.back).toHaveBeenCalledTimes(1);
    expect(h.router.navigateByUrl).not.toHaveBeenCalled();
  });
  it('uses a safe fallback on a direct-loaded screen', () => {
    const h = setup();
    h.events.next(new NavigationEnd(1, '/teacher/schedule', '/teacher/schedule'));
    h.back.back('/teacher/classes');
    expect(h.router.navigateByUrl).toHaveBeenCalledWith('/teacher/classes');
  });
  it('does not turn an external fallback into an open redirect', () => {
    const h = setup();
    h.back.back('https://example.invalid');
    expect(h.router.navigateByUrl).toHaveBeenCalledWith('/teacher/dashboard');
  });
  it('tracks native back and forward aliases without adding synthetic pages', () => {
    const h = setup();
    h.events.next(new NavigationEnd(1, '/teacher/classes', '/teacher/classes'));
    h.events.next(new NavigationEnd(2, '/teacher/schedule', '/teacher/schedule'));
    h.events.next(new NavigationStart(3, '/teacher/classes', 'popstate', { navigationId: 1 }));
    h.events.next(new NavigationEnd(3, '/teacher/classes', '/teacher/classes'));
    h.back.back('/teacher/dashboard');
    expect(h.location.back).not.toHaveBeenCalled();
    h.events.next(new NavigationStart(4, '/teacher/schedule', 'popstate', { navigationId: 2 }));
    h.events.next(new NavigationEnd(4, '/teacher/schedule', '/teacher/schedule'));
    h.back.back();
    expect(h.location.back).toHaveBeenCalledTimes(1);
  });
  it('clears account history at logout and when leaving the workspace', () => {
    const h = setup();
    h.events.next(new NavigationEnd(1, '/teacher/classes', '/teacher/classes'));
    h.events.next(new NavigationEnd(2, '/teacher/schedule', '/teacher/schedule'));
    TestBed.inject(SessionLifecycle).ended.next();
    h.back.back();
    expect(h.location.back).not.toHaveBeenCalled();
    h.events.next(new NavigationEnd(3, '/teacher/classes', '/teacher/classes'));
    h.events.next(new NavigationEnd(4, '/student/classes', '/student/classes'));
    h.back.back();
    expect(h.router.navigateByUrl).toHaveBeenCalledWith('/teacher/dashboard');
  });
});

