import { TestBed } from '@angular/core/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { TutorSessionState } from './session-state.service';
import { AssignmentStore } from './assignment-store.service';
import { TutorDraftService } from './tutor-draft.service';
import { TutorActivity } from './tutor-activity.service';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TutorTextPipe } from './tutor-text.pipe';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { TeacherClasses } from './class-management.service';

const prepare = () => {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: APP_SETTINGS,
        useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
    ],
  });
  TestBed.inject(SessionService).enterPreview('teacher');
  const tutor = TestBed.inject(TutorDraftService);
  tutor.subjects.set(['Biology']);
  tutor.preferences.set({
    grades: ['Grade 12'],
    stream: 'Biological Science (Bio)',
    medium: 'Tamil',
    qualification: 'BSc',
  });
  return tutor;
};
afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  TestBed.resetTestingModule();
});

it('restores batches, papers and nonfinancial preferences, then clears all on logout', () => {
  sessionStorage.clear();
  const create = () =>
    TestBed.runInInjectionContext(() => {
      const state = TestBed.inject(TutorSessionState);
      return {
        batches: state.field('batches', [] as { name: string }[]),
        papers: state.field('papers', [] as { title: string }[]),
        preference: state.field('test-preference', { display: '' }),
      };
    });
  let data = create();
  data.batches.set([{ name: 'Biology revision' }]);
  data.papers.set([{ title: 'Cell biology' }]);
  data.preference.set({ display: 'compact' });
  TestBed.flushEffects();
  TestBed.resetTestingModule();
  data = create();
  expect(data.batches()[0].name).toBe('Biology revision');
  expect(data.papers()[0].title).toBe('Cell biology');
  expect(data.preference().display).toBe('compact');
  TestBed.inject(SessionLifecycle).ended.next();
  TestBed.flushEffects();
  expect(data.batches()).toEqual([]);
  expect(data.papers()).toEqual([]);
  expect(data.preference()).toEqual({ display: '' });
  TestBed.resetTestingModule();
  data = create();
  expect(data.batches()).toEqual([]);
  expect(data.preference().display).toBe('');
});

it('rejects invalid grades and keeps evaluations within registered subjects', () => {
  const tutor = prepare();
  const store = TestBed.inject(AssignmentStore);
  store.drafts.set([
    {
      id: 'a1',
      title: 'Biology',
      subject: 'Grade 12 Biology',
      due: '2027-01-01',
      marks: 25,
      instructions: 'Explain',
      question: 'Describe mitosis',
    },
  ]);
  store.submissions.set([
    {
      id: 's1',
      assignmentId: 'a1',
      learner: 'Local learner',
      answer: 'Cell division',
      marks: null,
      feedback: '',
      received: '2026-11-26',
    },
  ]);
  expect(store.pending()).toBe(1);
  for (const marks of [-1, 26, NaN, Infinity])
    expect(store.grade('s1', marks, 'Check the diagram.')).toBe(false);
  expect(store.grade('s1', 10, '  ')).toBe(false);
  expect(store.grade('s1', 0, 'Please review the stages.')).toBe(true);
  expect(store.pending()).toBe(0);
  expect(store.grade('s1', 25, 'Complete answer.')).toBe(true);
  expect(store.submissions()[0].feedback).toBe('Complete answer.');
  tutor.subjects.set(['Physics']);
  expect(store.visible()).toEqual([]);
  expect(store.grade('s1', 12, 'Changed')).toBe(false);
});

it('uses the same scoped records for dashboard, schedules and students', () => {
  const tutor = prepare();
  const activity = TestBed.inject(TutorActivity);
  expect(activity.enrolled()).toEqual([]);
  expect(activity.schedule()).toEqual([]);
  tutor.subjectDraft.set({
    title: 'Biology lesson',
    subject: 'Biology',
    grade: 'Grade 12',
    stream: 'Biological Science (Bio)',
    medium: 'Tamil',
    description: 'Cells',
    capacity: 20,
    date: '2027-01-01',
    time: '09:00',
    duration: 45,
  });
  expect(activity.schedule()).toEqual([]);
  expect(TestBed.inject(TeacherClasses).importLegacy()).toBeTruthy();
  expect(activity.schedule().map((row) => row.title)).toEqual(['Biology lesson']);
  tutor.subjects.set([]);
  expect(activity.schedule()).toEqual([]);
});

it('translates Tamil and Sinhala labels without changing saved subject values and remembers the language', () => {
  const preference = TestBed.inject(LanguagePreference);
  const pipe = TestBed.runInInjectionContext(() => new TutorTextPipe());
  preference.set('ta');
  expect(pipe.transform('Tutor Dashboard')).toBe('ஆசிரியர் முகப்புப் பலகை');
  expect(pipe.transform('Grade 12 Biology')).toBe('தரம் 12 உயிரியல்');
  preference.set('si');
  expect(pipe.transform('Save Assignment')).toBe('පැවරුම සුරකින්න');
  expect(pipe.transform('My custom lesson title')).toBe('My custom lesson title');
  TestBed.resetTestingModule();
  expect(TestBed.inject(LanguagePreference).current()).toBe('si');
  TestBed.inject(SessionLifecycle).ended.next();
  expect(TestBed.inject(LanguagePreference).current()).toBe('en');
});

it('keeps editing in memory and shows a useful message when browser storage is unavailable', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Quota');
  });
  const state = TestBed.inject(TutorSessionState);
  const field = TestBed.runInInjectionContext(() => state.field('test-records', [] as string[]));
  field.set(['Still available']);
  TestBed.flushEffects();
  expect(field()).toEqual(['Still available']);
  expect(state.error()).toContain('storage is full or unavailable');
});
