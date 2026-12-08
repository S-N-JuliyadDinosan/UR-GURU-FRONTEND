import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, of, Subject, throwError } from 'rxjs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { ApiClient } from '@ur/api/http/api-client.service';
import { TeacherAuthService } from './teacher-auth.service';
import { TutorDraftService } from './tutor-draft.service';
import { TeacherApplication } from './teacher-application.service';
import {
  ApplicationSnapshot,
  TeacherApplicationPort,
  TEACHER_APPLICATION_PORT,
  applicationSnapshot,
} from './teacher-application.model';
import { ApplicationStatusComponent } from './application-status.component';
import { tutorTranslations } from './tutor-translations';
function record(
  state: ApplicationSnapshot['state'] = 'draft',
  overrides: Partial<ApplicationSnapshot> = {},
): ApplicationSnapshot {
  return {
    ownerId: 'teacher-1',
    state,
    reference: 'application-test',
    version: 'version-test',
    requiredDocuments: ['NIC Front'],
    requestedDocuments: [],
    correctionsComplete: true,
    requiredFields: ['name', 'subjects', 'medium', 'qualification'],
    evidence: [
      {
        category: 'NIC Front',
        reference: 'receipt-test',
        ownerId: 'teacher-1',
        applicationReference: 'application-test',
        review: 'uploaded',
      },
    ],
    declarationsSatisfied: true,
    canSubmit: true,
    canCorrect: false,
    canResubmit: false,
    publicationEligible: false,
    ...overrides,
  };
}
function setup(available = true) {
  const port = {
    readCurrent: vi.fn().mockReturnValue(of(record())),
    submitCurrent: vi.fn().mockReturnValue(of(record('pending'))),
    resubmitCurrent: vi.fn().mockReturnValue(of(record('pending'))),
  };
  const post = vi.fn((url: string) =>
    of(
      url === '/auth/login'
        ? {
            accessToken: 'test-token',
            user: {
              id: 'teacher-1',
              email: 'teacher@example.com',
              role: 'teacher',
              status: 'Approved',
            },
          }
        : { verified: true },
    ),
  );
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: APP_SETTINGS,
        useValue: { production: true, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
      { provide: ApiClient, useValue: { post } },
      { provide: TEACHER_APPLICATION_PORT, useValue: available ? port : null },
    ],
  });
  const auth = TestBed.inject(TeacherAuthService);
  auth.login({ email: 'teacher@example.com', password: 'test-only' }).subscribe();
  const draft = TestBed.inject(TutorDraftService);
  draft.registration.set({
    firstName: 'Test',
    lastName: 'Tutor',
    email: 'teacher@example.com',
    mobile: '0771234567',
  });
  draft.profile.set({
    name: 'Test Tutor',
    street: 'Test street',
    district: 'Jaffna',
    bio: 'Teaching',
  });
  draft.subjects.set(['Biology']);
  draft.preferences.set({
    grades: ['Grade 12'],
    stream: 'Biological Science (Bio)',
    medium: 'Tamil',
    qualification: 'BSc',
  });
  auth.verifyContact({ email: 'teacher@example.com', code: '123456' }).subscribe();
  const app = TestBed.inject(TeacherApplication),
    session = TestBed.inject(SessionService);
  TestBed.flushEffects();
  return { app, auth, draft, port, post, session };
}
afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});
describe('Teacher application security', () => {
  it('shows server-saved teaching details after the browser draft is cleared', () => {
    const { app, draft, port } = setup();
    draft.subjects.set([]);
    draft.onboardingDetails.set({});
    draft.preferences.set({ grades: [], stream: '', medium: '', qualification: '' });
    port.readCurrent.mockReturnValue(of(record('pending', {
      savedApplication: {
        occupation: 'Synthetic teacher',
        experienceYears: 2,
        experienceAdditionalMonths: 3,
        medium: 'English',
        subjectIds: ['subject-1'],
        subjectNames: ['Biology'],
      },
    })));
    app.refresh();
    expect(app.summary()).toMatchObject({
      occupation: 'Synthetic teacher',
      experience: '2',
      additionalMonths: '3',
      subjects: ['Biology'],
      savedSubjectIds: ['subject-1'],
      medium: ['English'],
    });
  });
  it('shows the local summary without exposing NIC numbers or document references', () => {
    const { app, draft } = setup(false);
    draft.onboardingDetails.set({ 'nic-number': 'SYNTHETIC-PRIVATE-NIC' });
    const fixture = TestBed.createComponent(ApplicationStatusComponent);
    fixture.componentRef.setInput('summaryMode', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Test Tutor');
    expect(fixture.nativeElement.textContent).toContain('Biology');
    expect(fixture.nativeElement.textContent).toContain('Tamil');
    expect(fixture.nativeElement.textContent).not.toContain('SYNTHETIC-PRIVATE-NIC');
    expect(app.summary()).not.toHaveProperty('nic-number');
    const edit = fixture.nativeElement.querySelector('a[href*="qualifications"]');
    expect(edit).toBeTruthy();
  });
  it('keeps unknown policy and contract-unavailable operations disabled', () => {
    const { app, port } = setup(false);
    app.submit();
    app.resubmit();
    app.refresh();
    expect(app.canSubmit()).toBe(false);
    expect(app.canResubmit()).toBe(false);
    expect(app.mayPublish()).toBe(false);
    expect(app.missing()).toContain(
      'Required application and evidence policies have not been confirmed.',
    );
    expect(port.submitCurrent).not.toHaveBeenCalled();
    expect(port.readCurrent).not.toHaveBeenCalled();
  });
  it('does not use login role, email proof, query or storage as approval', () => {
    sessionStorage.setItem('teacher-approval', 'Approved');
    localStorage.setItem(
      'application',
      JSON.stringify(record('approved', { publicationEligible: true })),
    );
    const { app } = setup(false);
    expect(app.verifiedEmail()).toBe(true);
    expect(app.state()).toBe('unavailable');
    expect(app.mayPublish()).toBe(false);
  });
  it('requires confirmed profile fields, email proof and evidence receipts', () => {
    const { app, port, draft, auth } = setup();
    port.readCurrent.mockReturnValue(of(record('draft', { evidence: [] })));
    app.refresh();
    expect(app.canSubmit()).toBe(false);
    expect(app.missing()).toContain(
      'Upload the required evidence and obtain backend confirmation.',
    );
    port.readCurrent.mockReturnValue(of(record()));
    draft.profile.update((value) => ({ ...value, name: '' }));
    draft.registration.update((value) => ({ ...value, firstName: '', lastName: '' }));
    app.refresh();
    expect(app.canSubmit()).toBe(false);
    auth.resetVerificationState();
    expect(app.verifiedEmail()).toBe(false);
    expect(app.canSubmit()).toBe(false);
  });
  it('never treats locally selected replacements as backend receipts', async () => {
    const { app, port, draft } = setup();
    port.readCurrent.mockReturnValue(of(record()));
    app.refresh();
    expect(app.canSubmit()).toBe(true);
    await draft.identity.select(
      'NIC Front',
      new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0])], 'synthetic.png', {
        type: 'image/png',
      }),
    );
    expect(app.canSubmit()).toBe(false);
    app.submit();
    expect(port.submitCurrent).not.toHaveBeenCalled();
  });
  it('submits once and acknowledges only a confirmed pending receipt', () => {
    const { app, port } = setup();
    app.refresh();
    expect(app.canSubmit()).toBe(true);
    const response = new Subject<unknown>();
    port.submitCurrent.mockReturnValue(response);
    app.submit();
    app.submit();
    expect(port.submitCurrent).toHaveBeenCalledTimes(1);
    expect(app.busy()).toBe(true);
    expect(app.label()).toBe('Submission in progress');
    expect(app.acknowledgement()).toBe('');
    expect(port.submitCurrent.mock.calls[0][0].evidence).toHaveLength(1);
    response.next(record('pending'));
    response.complete();
    expect(app.state()).toBe('pending');
    expect(app.acknowledgement()).toBeTruthy();
    expect(app.mayPublish()).toBe(false);
  });
  it.each([
    null,
    {},
    { state: 'Approved' },
    record('approved', { ownerId: 'other' }),
    record('pending', { reference: '' }),
  ])('rejects malformed or mismatched authoritative data %j', (value) => {
    const { app, port } = setup();
    port.readCurrent.mockReturnValue(of(value));
    app.refresh();
    expect(app.state()).toBe('unavailable');
    expect(app.mayPublish()).toBe(false);
    expect(app.error()).toBeTruthy();
  });
  it.each(['draft', 'pending', 'needs-information', 'approved', 'rejected', 'suspended'] as const)(
    'presents confirmed %s without self-approval controls',
    (state) => {
      const { app, port } = setup();
      port.readCurrent.mockReturnValue(of(record(state, { canSubmit: false })));
      app.refresh();
      expect(app.state()).toBe(state);
      const fixture = TestBed.createComponent(ApplicationStatusComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(app.label());
      const buttons = [...fixture.nativeElement.querySelectorAll('button')].map((button: unknown) =>
        (button as HTMLButtonElement).textContent?.trim(),
      );
      expect(buttons).not.toContain('Approve');
      expect(buttons).not.toContain('Reject');
    },
  );
  it('requires separate publication eligibility and fails closed on status refresh errors', () => {
    const { app, port } = setup();
    port.readCurrent.mockReturnValue(of(record('approved')));
    app.refresh();
    expect(app.mayPublish()).toBe(false);
    port.readCurrent.mockReturnValue(of(record('approved', { publicationEligible: true })));
    app.refresh();
    expect(app.mayPublish()).toBe(true);
    port.readCurrent.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 503, error: { message: 'internal notes' } }),
      ),
    );
    app.refresh();
    expect(app.mayPublish()).toBe(false);
    expect(app.state()).toBe('unavailable');
    expect(app.error()).not.toContain('internal notes');
  });
  it('supports corrections only when explicitly permitted and requires versioned resubmission', () => {
    const { app, port } = setup();
    port.readCurrent.mockReturnValue(of(record('rejected')));
    app.refresh();
    expect(app.canCorrect()).toBe(false);
    expect(app.canResubmit()).toBe(false);
    app.resubmit();
    expect(port.resubmitCurrent).not.toHaveBeenCalled();
    port.readCurrent.mockReturnValue(
      of(
        record('needs-information', {
          canCorrect: true,
          canResubmit: true,
          teacherMessage: 'Please replace the requested evidence.',
        }),
      ),
    );
    app.refresh();
    expect(app.canResubmit()).toBe(true);
    const response = new Subject<unknown>();
    port.resubmitCurrent.mockReturnValue(response);
    app.resubmit();
    app.resubmit();
    expect(port.resubmitCurrent).toHaveBeenCalledTimes(1);
    expect(port.resubmitCurrent.mock.calls[0][0]).toEqual({
      reference: 'application-test',
      version: 'version-test',
    });
    response.next(record('pending'));
    response.complete();
    expect(app.state()).toBe('pending');
  });
  it('denies suspended operations even if conflicting permissions are supplied', () => {
    const { app, port } = setup();
    port.readCurrent.mockReturnValue(
      of(
        record('suspended', {
          publicationEligible: true,
          canSubmit: true,
          canCorrect: true,
          canResubmit: true,
        }),
      ),
    );
    app.refresh();
    expect(app.mayPublish()).toBe(false);
    expect(app.canSubmit()).toBe(false);
    expect(app.canResubmit()).toBe(false);
    expect(app.canEditEvidence()).toBe(false);
  });
  it('isolates logout and account switching, rejecting late responses', () => {
    const { app, port, session, auth } = setup();
    const response = new Subject<unknown>();
    port.readCurrent.mockReturnValue(response);
    app.refresh();
    session.clear();
    response.next(record('approved', { publicationEligible: true }));
    response.complete();
    expect(app.snapshot()).toBeNull();
    expect(app.mayPublish()).toBe(false);
    auth.login({ email: 'teacher@example.com', password: 'test-only' }).subscribe();
    TestBed.flushEffects();
    app.refresh();
    session.acceptBackendSession({
      role: 'teacher',
      accessToken: 'different-session',
      identity: { id: 'other', email: 'other@example.com' },
    });
    response.next(record('approved', { publicationEligible: true }));
    expect(app.snapshot()).toBeNull();
    expect(app.mayPublish()).toBe(false);
  });
  it('invalidates current approval immediately on registration reset or email change', () => {
    const { app, port, auth, draft } = setup();
    port.readCurrent.mockReturnValue(of(record('approved', { publicationEligible: true })));
    app.refresh();
    expect(app.mayPublish()).toBe(true);
    auth.resetVerificationState();
    expect(app.mayPublish()).toBe(false);
    TestBed.flushEffects();
    app.refresh();
    draft.registration.update((value) => ({ ...value, email: 'another@example.com' }));
    expect(app.snapshot()).toBeNull();
    expect(app.canSubmit()).toBe(false);
  });
  it.each([401, 403, 0, 500])('handles HTTP %s without inventing submission success', (status) => {
    const { app, port } = setup();
    app.refresh();
    port.submitCurrent.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status, error: { message: 'secret' } })),
    );
    app.submit();
    expect(app.acknowledgement()).toBe('');
    expect(app.mayPublish()).toBe(false);
    expect(app.error()).toBeTruthy();
    expect(app.error()).not.toContain('secret');
  });
  it('rejects cross-owner/cross-application evidence and ignores private reviewer notes', () => {
    expect(
      applicationSnapshot(
        record('draft', {
          evidence: [
            {
              category: 'NIC Front',
              reference: 'r',
              ownerId: 'another',
              applicationReference: 'application-test',
              review: 'accepted',
            },
          ],
        }),
        'teacher-1',
      ),
    ).toBeNull();
    const normalized = applicationSnapshot(
      { ...record('rejected'), teacherMessage: 'Public review reason', internalNotes: 'PRIVATE' },
      'teacher-1',
    );
    expect(normalized?.teacherMessage).toBe('Public review reason');
    expect(normalized).not.toHaveProperty('internalNotes');
  });
  it('blocks missing corrections and preserves unaffected accepted evidence', async () => {
    const { app, port, draft } = setup();
    port.readCurrent.mockReturnValue(
      of(
        record('needs-information', {
          canCorrect: true,
          canResubmit: true,
          correctionsComplete: false,
          requestedDocuments: ['NIC Back'],
        }),
      ),
    );
    app.refresh();
    expect(app.canResubmit()).toBe(false);
    expect(app.missing()).toContain(
      'Complete requested corrections and confirm replacement uploads.',
    );
    await draft.identity.select(
      'NIC Back',
      new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0])], 'synthetic.png', {
        type: 'image/png',
      }),
    );
    expect(app.snapshot()?.evidence[0].reference).toBe('receipt-test');
    app.resubmit();
    expect(port.resubmitCurrent).not.toHaveBeenCalled();
  });
  it('rejects empty or malformed submission confirmation without manufacturing pending status', () => {
    const { app, port } = setup();
    app.refresh();
    port.submitCurrent.mockReturnValue(of({ success: true }));
    app.submit();
    expect(app.state()).toBe('unavailable');
    expect(app.acknowledgement()).toBe('');
    port.readCurrent.mockReturnValue(EMPTY);
    app.refresh();
    expect(app.error()).toBeTruthy();
    expect(app.mayPublish()).toBe(false);
  });
  it('prevents duplicate refreshes and ignores responses from a replaced session', () => {
    const { app, port, session } = setup();
    const pending = new Subject<unknown>();
    port.readCurrent.mockReturnValue(pending);
    app.refresh();
    app.refresh();
    expect(port.readCurrent).toHaveBeenCalledTimes(1);
    session.acceptBackendSession({
      role: 'teacher',
      accessToken: 'other-test-session',
      identity: { id: 'teacher-1', email: 'teacher@example.com' },
    });
    pending.next(record('approved', { publicationEligible: true }));
    pending.complete();
    expect(app.snapshot()).toBeNull();
    expect(app.mayPublish()).toBe(false);
  });
  it('requires backend identity rather than development preview role for application requests', () => {
    const { app, port, session } = setup();
    session.clear();
    session.enterPreview('teacher');
    TestBed.flushEffects();
    app.refresh();
    expect(port.readCurrent).not.toHaveBeenCalled();
    expect(app.mayPublish()).toBe(false);
  });
  it('keeps every new status label translated in Tamil and Sinhala', () => {
    for (const key of [
      'Status unavailable',
      'Draft / Incomplete',
      'Pending review',
      'Additional information required',
      'Approved',
      'Rejected',
      'Suspended',
      'Refresh Status',
      'Submit Application',
      'Resubmit Application',
    ]) {
      expect(tutorTranslations[key]?.[0], key).toBeTruthy();
      expect(tutorTranslations[key]?.[1], key).toBeTruthy();
    }
  });
});
