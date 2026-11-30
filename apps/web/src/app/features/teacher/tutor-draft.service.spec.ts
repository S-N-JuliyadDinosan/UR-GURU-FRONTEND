import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { expect, it } from 'vitest';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { ApiClient } from '@ur/api/http/api-client.service';
import { TutorDraftService } from './tutor-draft.service';

it('restores tutor details after reload and clears them when the session ends', () => {
  sessionStorage.removeItem('ur-guru.tutor-session.v1');
  const ended = new Subject<void>();
  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionLifecycle, useValue: { ended } },
        { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
        { provide: ApiClient, useValue: {} },
      ],
    });
    return TestBed.inject(TutorDraftService);
  };
  let draft = setup();
  draft.registration.set({
    firstName: 'Test',
    lastName: 'Tutor',
    email: 'tutor@example.com',
    mobile: '0771234567',
  });
  draft.subjects.set(['Biology']);
  draft.preferences.update((value) => ({ ...value, grades: ['Grade 12'], medium: 'Tamil' }));

  TestBed.flushEffects();
  TestBed.resetTestingModule();
  draft = setup();
  expect(draft.registration().firstName).toBe('Test');
  expect(draft.subjects()).toEqual(['Biology']);
  expect(draft.preferences().medium).toBe('Tamil');
  expect(draft.documents()['NIC Front']).toBeUndefined();
  ended.next();
  TestBed.flushEffects();
  expect(draft.registration().email).toBe('');
  expect(draft.subjects()).toEqual([]);
  TestBed.resetTestingModule();
  draft = setup();
  expect(draft.registration().email).toBe('');
  sessionStorage.removeItem('ur-guru.tutor-session.v1');
});
