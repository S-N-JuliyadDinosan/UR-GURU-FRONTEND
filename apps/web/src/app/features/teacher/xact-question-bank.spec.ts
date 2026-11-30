import { TestBed } from '@angular/core/testing';
import { signal, computed } from '@angular/core';
import { Subject, of, throwError, EMPTY } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherAccount } from './teacher-account.service';
import { TeacherApplication } from './teacher-application.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { TeacherQuestionBank } from './xact-question-bank.service';
import {
  bankContext,
  bankPage,
  emptyBankFilter,
  validBankFilter,
  questionReference,
  TEACHER_QUESTION_BANK_PORT,
} from './xact-question-bank.model';
import { questionBankTranslations } from './xact-question-bank-translations';
import { QuestionBankComponent } from './xact/pages/question-bank.component';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';

// Original synthetic fixtures ONLY. No external examination content or answer keys.
const rawContext = () => ({
  ownerId: 'a',
  revision: 'auth-v1',
  state: 'available',
  subjects: [{ id: 's1', label: 'Synthetic science' }],
  papers: [
    {
      id: 'p1',
      subject: 's1',
      year: 2022,
      medium: 'ta',
      syllabus: 'sy1',
      label: 'Synthetic source',
      attribution: 'Original test fixture',
      rightsRevision: 'r1',
      rightsApproved: true,
      active: true,
    },
    {
      id: 'p2',
      subject: 's1',
      year: 2024,
      medium: 'en',
      syllabus: 'sy1',
      label: 'Synthetic English source',
      attribution: 'Original test fixture',
      rightsRevision: 'r1',
      rightsApproved: true,
      active: true,
    },
  ],
  topics: [{ id: 't1', subject: 's1', label: 'Synthetic topic' }],
  difficulties: [{ id: 'd1', label: 'Source level' }],
  difficultySupported: true,
});
const filter = () => ({ ...emptyBankFilter(), subject: 's1', medium: 'ta' });
const rawQuestion = () => ({
  canonicalId: 'q1',
  questionVersion: 'qv1',
  translationVersion: 'tv1',
  eligibilityRevision: 'e1',
  sourcePaperId: 'p1',
  rightsRevision: 'r1',
  subject: 's1',
  medium: 'ta',
  syllabus: 'sy1',
  text: 'சோதனை H₂O — α + β ≤ 3',
  equation: 'x^2 + y^2',
  topic: 't1',
  difficulty: 'd1',
  eligible: true,
  canonicalApproved: true,
  translationApproved: true,
  answerKeyApproved: true,
  active: true,
  options: [
    { id: 'o1', text: 'Synthetic first' },
    { id: 'o2', text: 'Synthetic second' },
  ],
  media: [],
  attribution: 'Original synthetic fixture',
});
const rawPage = () => ({
  ownerId: 'a',
  contextRevision: 'auth-v1',
  items: [rawQuestion()],
  nextCursor: null as string | null,
  total: 1 as number | null,
});
const context = () => bankContext(rawContext(), 'a')!;
const question = () => bankPage(rawPage(), context(), filter(), [])!.items[0];
afterEach(() => TestBed.resetTestingModule());
describe('T16 catalogue normalization', () => {
  it('uses actual catalogue years, not a rolling range', () =>
    expect(context().papers.map((p) => p.year)).toEqual([2022, 2024]));
  it('rejects another owner', () => expect(bankContext(rawContext(), 'b')).toBeNull());
  it.each(['revision', 'subjects', 'papers', 'topics', 'difficulties', 'difficultySupported'])(
    'rejects missing context %s',
    (key) => {
      const v: any = rawContext();
      delete v[key];
      expect(bankContext(v, 'a')).toBeNull();
    },
  );
  it.each(['rightsApproved', 'active'])('rejects source without %s', (key) => {
    const v: any = rawContext();
    v.papers[0][key] = false;
    expect(bankContext(v, 'a')).toBeNull();
  });
  it('rejects unknown paper subject', () => {
    const v = rawContext();
    v.papers[0].subject = 'unauthorized';
    expect(bankContext(v, 'a')).toBeNull();
  });
  it('rejects duplicate source identities', () => {
    const v = rawContext();
    v.papers.push(v.papers[0]);
    expect(bankContext(v, 'a')).toBeNull();
  });
  it('disables unsupported difficulty', () => {
    const v = rawContext();
    v.difficultySupported = false;
    const c = bankContext(v, 'a')!;
    expect(c.difficulties).toEqual([]);
    expect(validBankFilter({ ...filter(), difficulty: 'd1' }, c)).toBe(false);
  });
  it('requires explicit available medium', () => {
    expect(validBankFilter({ ...filter(), medium: '' }, context())).toBe(false);
    expect(validBankFilter({ ...filter(), medium: 'si' }, context())).toBe(false);
  });
  it('rejects unavailable year and mismatched topic', () => {
    expect(validBankFilter({ ...filter(), year: '2026' }, context())).toBe(false);
    expect(validBankFilter({ ...filter(), topic: 'foreign' }, context())).toBe(false);
  });
  it('preserves Unicode content and immutable references', () => {
    const q = question(),
      r = questionReference(q);
    expect(q.text).toContain('H₂O');
    expect(Object.isFrozen(r)).toBe(true);
    expect(Object.isFrozen(r.optionIds)).toBe(true);
    expect(r.translationVersion).toBe('tv1');
  });
  it.each([
    'canonicalId',
    'questionVersion',
    'translationVersion',
    'eligibilityRevision',
    'sourcePaperId',
    'rightsRevision',
  ])('rejects missing question %s', (key) => {
    const v: any = rawPage();
    delete v.items[0][key];
    expect(bankPage(v, context(), filter(), [])).toBeNull();
  });
  it.each(['eligible', 'canonicalApproved', 'translationApproved', 'answerKeyApproved', 'active'])(
    'rejects withdrawn/unapproved %s',
    (key) => {
      const v: any = rawPage();
      v.items[0][key] = false;
      expect(bankPage(v, context(), filter(), [])).toBeNull();
    },
  );
  it('does not substitute English for Tamil', () => {
    const v = rawPage();
    v.items[0].medium = 'en';
    expect(bankPage(v, context(), filter(), [])).toBeNull();
  });
  it('rejects stale authorization revision', () => {
    const v = rawPage();
    v.contextRevision = 'old';
    expect(bankPage(v, context(), filter(), [])).toBeNull();
  });
  it('rejects another owner page', () => {
    const v = rawPage();
    v.ownerId = 'b';
    expect(bankPage(v, context(), filter(), [])).toBeNull();
  });
  it('rejects duplicate canonical versions', () => {
    const v = rawPage();
    v.items.push({ ...rawQuestion(), questionVersion: 'qv2' });
    v.total = 2;
    expect(bankPage(v, context(), filter(), [])).toBeNull();
  });
  it('rejects duplicate or missing option identities', () => {
    const v = rawPage();
    v.items[0].options[1].id = 'o1';
    expect(bankPage(v, context(), filter(), [])).toBeNull();
  });
  it.each([
    'javascript:alert(1)',
    'http://media.test/q.png',
    'https://evil.test/q.png',
    'https://media.test/q.png?token=secret',
    'https://media.test/q.svg#script',
  ])('rejects unsafe media %s', (url) => {
    const v: any = rawPage();
    v.items[0].media = [{ url, alt: 'Synthetic diagram' }];
    expect(bankPage(v, context(), filter(), ['https://media.test'])).toBeNull();
  });
  it('accepts only explicitly approved public media', () => {
    const v: any = rawPage();
    v.items[0].media = [
      { url: 'https://media.test/q.png', alt: 'Synthetic diagram', secret: 'ignored' },
    ];
    expect(bankPage(v, context(), filter(), ['https://media.test'])!.items[0].media[0]).toEqual({
      url: 'https://media.test/q.png',
      alt: 'Synthetic diagram',
    });
  });
  it('allowlists fields and excludes hidden answer indicators', () => {
    const v: any = rawPage();
    v.items[0].correctOption = 'o1';
    v.items[0].explanation = 'hidden';
    v.items[0].providerSecret = 'secret';
    v.items[0].options[0].correct = true;
    const q = bankPage(v, context(), filter(), [])!.items[0];
    expect(JSON.stringify(q)).not.toMatch(/correct|explanation|providerSecret/);
  });
  it('preserves unknown totals and empty inventory', () => {
    const v = rawPage();
    v.items = [];
    v.total = null;
    const p = bankPage(v, context(), filter(), [])!;
    expect(p.items).toEqual([]);
    expect(p.total).toBeNull();
  });
  it('rejects invalid pagination and inflated loaded count', () => {
    const v: any = rawPage();
    v.nextCursor = 'https://evil.test';
    expect(bankPage(v, context(), filter(), [])).toBeNull();
    v.nextCursor = null;
    v.total = 0;
    expect(bankPage(v, context(), filter(), [])).toBeNull();
  });
});
function setup(
  port: any = {
    readContext: vi.fn(() => of(rawContext())),
    readQuestions: vi.fn(() => of(rawPage())),
  },
  approved = true,
) {
  const session = signal<any>({
    role: 'teacher',
    identity: { id: 'a', email: 'test@example.test' },
    accessToken: 'synthetic',
  });
  const approval = signal<any>({ ownerId: 'a', state: approved ? 'approved' : 'pending' });
  const language = signal('en');
  TestBed.configureTestingModule({
    providers: [
      TeacherQuestionBank,
      {
        provide: TeacherAccount,
        useValue: {
          currentSession: session,
          identity: computed(() => session()?.identity ?? null),
        },
      },
      { provide: TeacherApplication, useValue: { snapshot: approval, refresh: vi.fn() } },
      { provide: TEACHER_QUESTION_BANK_PORT, useValue: port },
      { provide: LanguagePreference, useValue: { current: language } },
    ],
  });
  const bank = TestBed.inject(TeacherQuestionBank);
  TestBed.tick();
  return { bank, port, session, approval, language };
}
function load(bank: TeacherQuestionBank) {
  bank.refresh();
  bank.change('subject', 's1');
  bank.change('medium', 'ta');
  bank.load();
}
describe('T16 authorization, selection and lifecycle', () => {
  it('rejects expired sessions before reads and future handoff', () => {
    const { bank, session, port } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    session.set({ ...session(), expiresAt: Date.now() - 1 });
    bank.load();
    bank.refresh();
    expect(port.readQuestions).toHaveBeenCalledTimes(1);
    expect(bank.preparationReferences()).toBeNull();
  });
  it('resets obsolete medium and paper on year changes after confirmation', () => {
    const { bank } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    bank.change('year', '2024');
    expect(bank.pendingFilter()).not.toBeNull();
    bank.confirmFilter(true);
    expect(bank.filter().medium).toBe('');
    expect(bank.filter().paper).toBe('');
    expect(bank.selection()).toHaveLength(0);
  });
  it('blocks invalid filters without another remote read', () => {
    const { bank, port } = setup();
    load(bank);
    bank.change('topic', 'foreign');
    bank.load();
    expect(port.readQuestions).toHaveBeenCalledTimes(1);
    expect(bank.page()).toBeNull();
  });
  it('prevents duplicate canonical identities across pages and versions', () => {
    const { bank, port } = setup();
    port.readQuestions
      .mockReturnValueOnce(of({ ...rawPage(), nextCursor: 'next1' }))
      .mockReturnValue(of({ ...rawPage(), items: [{ ...rawQuestion(), questionVersion: 'qv2' }] }));
    load(bank);
    bank.select(bank.page()!.items[0]);
    bank.load(true);
    bank.select(bank.page()!.items[0]);
    expect(bank.selection()).toHaveLength(1);
    expect(bank.selection()[0].questionVersion).toBe('qv1');
  });
  it('permission refresh clears all selected references before reading', () => {
    const { bank, port } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    port.readContext.mockReturnValue(of({ ...rawContext(), state: 'denied' }));
    bank.refresh();
    expect(bank.selection()).toHaveLength(0);
    expect(bank.page()).toBeNull();
    expect(bank.status()).toBe('Question catalogue permission denied');
  });
  it('filters partial source metadata without inventing coverage', () => {
    const { bank } = setup({
      readContext: () => of({ ...rawContext(), state: 'partial' }),
      readQuestions: () => of({ ...rawPage(), total: null }),
    });
    load(bank);
    expect(bank.status()).toBe('Partial catalogue capability');
    expect(bank.page()!.total).toBeNull();
  });
  it('gates all reads without approved contract', () => {
    const { bank } = setup(null);
    bank.refresh();
    bank.load();
    expect(bank.available).toBe(false);
    expect(bank.context()).toBeNull();
  });
  it.each(['pending', 'suspended', 'rejected', 'draft'])('denies %s teacher', (state) => {
    const { bank, port, approval } = setup();
    approval.set({ ownerId: 'a', state });
    bank.refresh();
    expect(port.readContext).not.toHaveBeenCalled();
  });
  it('denies unauthenticated and mismatched approval owners', () => {
    const { bank, port, session, approval } = setup();
    session.set(null);
    bank.refresh();
    approval.set({ ownerId: 'b', state: 'approved' });
    bank.refresh();
    expect(port.readContext).not.toHaveBeenCalled();
  });
  it('does not authorize from local draft labels', () => {
    const { bank, port } = setup(undefined, false);
    bank.change('subject', 's1');
    bank.load();
    expect(port.readQuestions).not.toHaveBeenCalled();
  });
  it('loads authorized medium-specific questions and selects/removes', () => {
    const { bank, port } = setup();
    load(bank);
    expect(port.readQuestions).toHaveBeenCalledWith(
      'auth-v1',
      expect.objectContaining({ subject: 's1', medium: 'ta' }),
      null,
    );
    const q = bank.page()!.items[0];
    bank.show(q);
    expect(bank.preview()).toBe(q);
    bank.select(q);
    bank.select(q);
    expect(bank.selection()).toHaveLength(1);
    expect(bank.preparationReferences()?.requiresRevalidation).toBe(true);
    bank.remove(q.canonicalId);
    expect(bank.selection()).toHaveLength(0);
  });
  it('refuses fabricated or stale preview/selection records', () => {
    const { bank } = setup();
    load(bank);
    bank.select(question());
    bank.show(question());
    expect(bank.selection()).toHaveLength(0);
    expect(bank.preview()).toBeNull();
  });
  it('requires explicit confirmation for incompatible medium', () => {
    const { bank } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    bank.change('medium', 'en');
    expect(bank.filter().medium).toBe('ta');
    expect(bank.pendingFilter()).not.toBeNull();
    bank.confirmFilter(false);
    expect(bank.selection()).toHaveLength(1);
    bank.change('medium', 'en');
    bank.confirmFilter(true);
    expect(bank.filter().medium).toBe('en');
    expect(bank.selection()).toHaveLength(0);
    expect(bank.page()).toBeNull();
  });
  it('retains compatible selections when changing topic', () => {
    const { bank } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    bank.change('topic', 't1');
    expect(bank.selection()).toHaveLength(1);
    expect(bank.preview()).toBeNull();
  });
  it('UI language does not mutate academic medium', () => {
    const { bank, language } = setup();
    load(bank);
    language.set('si');
    expect(bank.filter().medium).toBe('ta');
    expect(bank.page()!.items[0].text).toContain('சோதனை');
  });
  it('immediately hides records on account switch before effect flush', () => {
    const { bank, session } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    session.set({ identity: { id: 'b' } });
    expect(bank.page()).toBeNull();
    expect(bank.selection()).toHaveLength(0);
    expect(bank.preparationReferences()).toBeNull();
    TestBed.tick();
    expect(bank.context()).toBeNull();
  });
  it('clears revoked approval and session-ended selections', () => {
    const { bank, approval } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    approval.set({ ownerId: 'a', state: 'suspended' });
    expect(bank.selection()).toHaveLength(0);
    TestBed.tick();
    TestBed.inject(SessionLifecycle).ended.next();
    expect(bank.preview()).toBeNull();
  });
  it('deduplicates context reads and cancels stale permission responses', () => {
    const response = new Subject<unknown>();
    const { bank, port, session } = setup({
      readContext: vi.fn(() => response),
      readQuestions: vi.fn(),
    });
    bank.refresh();
    bank.refresh();
    expect(port.readContext).toHaveBeenCalledTimes(1);
    session.set(null);
    response.next(rawContext());
    expect(bank.context()).toBeNull();
  });
  it('cancels obsolete question reads on rapid filter change', () => {
    const response = new Subject<unknown>();
    const { bank } = setup({ readContext: () => of(rawContext()), readQuestions: () => response });
    load(bank);
    bank.change('medium', 'en');
    response.next(rawPage());
    expect(bank.page()).toBeNull();
    expect(bank.filter().medium).toBe('en');
  });
  it('deduplicates question reads while in flight', () => {
    const response = new Subject<unknown>();
    const { bank, port } = setup({
      readContext: () => of(rawContext()),
      readQuestions: vi.fn(() => response),
    });
    load(bank);
    bank.load();
    expect(port.readQuestions).toHaveBeenCalledTimes(1);
  });
  it.each(['unavailable', 'denied'])('gates %s source reads', (state) => {
    const { bank, port } = setup({
      readContext: () => of({ ...rawContext(), state }),
      readQuestions: vi.fn(),
    });
    load(bank);
    expect(port.readQuestions).not.toHaveBeenCalled();
  });
  it('handles read failure without leaking diagnostics and permits explicit retry', () => {
    const { bank, port } = setup({
      readContext: vi
        .fn()
        .mockReturnValueOnce(throwError(() => new Error('secret')))
        .mockReturnValue(of(rawContext())),
      readQuestions: vi.fn(),
    });
    bank.refresh();
    expect(bank.message()).not.toContain('secret');
    expect(bank.busy()).toBe(false);
    bank.refresh();
    expect(bank.context()).not.toBeNull();
    expect(port.readContext).toHaveBeenCalledTimes(2);
  });
  it('handles empty completion', () => {
    const { bank } = setup({ readContext: () => EMPTY });
    bank.refresh();
    expect(bank.busy()).toBe(false);
    expect(bank.message()).toContain('unavailable');
  });
  it('clears selection after invalid/withdrawn catalogue response', () => {
    const { bank, port } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    port.readQuestions.mockReturnValue(
      of({ ...rawPage(), items: [{ ...rawQuestion(), active: false }] }),
    );
    bank.load();
    expect(bank.page()).toBeNull();
    expect(bank.selection()).toHaveLength(0);
  });
  it('supports cursor reads and rejects cursor loops', () => {
    const { bank, port } = setup();
    port.readQuestions.mockReturnValue(of({ ...rawPage(), nextCursor: 'cursor1' }));
    load(bank);
    bank.load(true);
    expect(port.readQuestions).toHaveBeenLastCalledWith('auth-v1', expect.anything(), 'cursor1');
    expect(bank.page()).toBeNull();
  });
  it('never persists content or selection', () => {
    const storage = vi.spyOn(Storage.prototype, 'setItem');
    const { bank } = setup();
    load(bank);
    bank.select(bank.page()!.items[0]);
    expect(storage).not.toHaveBeenCalled();
    storage.mockRestore();
  });
});
describe('T16 safe accessible rendering', () => {
  it('escapes active question/option HTML and exposes no correct-answer controls', () => {
    const { bank } = setup();
    const q = rawQuestion();
    q.text = '<img src=x onerror=alert(1)> H₂O';
    const fixture = TestBed.createComponent(QuestionBankComponent);
    const scoped = fixture.componentInstance.bank;
    // Component has its own scoped service; inject the same approved synthetic adapter.
    load(scoped);
    const p = rawPage();
    p.items = [q];
    const port = TestBed.inject(TEACHER_QUESTION_BANK_PORT) as any;
    port.readQuestions.mockReturnValue(of(p));
    scoped.load();
    scoped.show(scoped.page()!.items[0]);
    fixture.detectChanges();
    const dom = fixture.nativeElement as HTMLElement;
    expect(dom.querySelector('.academic')!.textContent).toContain('<img');
    expect(dom.querySelector('[onerror]')).toBeNull();
    expect(dom.textContent).toContain('Answer review and explanations unavailable');
    expect(dom.querySelector('select')?.getAttribute('aria-hidden')).toBeNull();
    expect(bank).toBeDefined();
  });
  it('provides Tamil and Sinhala for every bank message', () => {
    for (const values of Object.values(questionBankTranslations)) {
      expect(values[0].trim()).toBeTruthy();
      expect(values[1].trim()).toBeTruthy();
    }
  });
});
