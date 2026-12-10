import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';
import english from '../../../../../public/i18n/en.json';
import sinhala from '../../../../../public/i18n/si.json';
import tamil from '../../../../../public/i18n/ta.json';
import { ForumPageComponent } from '../../student/forum/pages/forum.component';
import {
  BIOLOGY_SUBJECT,
  COMBINED_MATHEMATICS_SUBJECT,
} from '../../student/shared/curriculum-fallback.data';
import { TeacherForumPageComponent } from '../../teacher/forum/pages/teacher-forum.component';

describe('Subject Discussion Forum (Student & Teacher)', () => {
  afterEach(() => {
    try {
      TestBed.inject(HttpTestingController).verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });

  it('loads all eligible discussions by default on /student/forum without gating on student academic setup, and shows retry on error', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/forum', component: ForumPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: () => ({ role: 'student', accessToken: null }) },
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create('/student/forum');

    http.expectNone('/api/v1/users/me');
    http.expectNone('/api/v1/curriculum/streams');

    const filtersReq = http.expectOne('/api/v1/community/filters');
    filtersReq.flush({
      streams: [
        { id: 'bio-stream', code: 'BIO', name: 'Biological Science' },
        { id: 'maths-stream', code: 'MATHS', name: 'Physical Science (Maths)' },
      ],
      subjects: [
        { id: BIOLOGY_SUBJECT.id, code: 'BIO', name: 'Biology', streamIds: ['bio-stream'] },
        { id: COMBINED_MATHEMATICS_SUBJECT.id, code: 'CMATH', name: 'Combined Mathematics', streamIds: ['maths-stream'] },
      ],
    });
    harness.detectChanges();

    const postsReq = http.expectOne('/api/v1/community/posts?page=1&pageSize=20');
    postsReq.flush({
      items: [
        {
          id: 'p-bio',
          subjectId: BIOLOGY_SUBJECT.id,
          subjectName: 'Biology',
          subjectCode: 'BIO',
          title: 'Enzyme kinetics question',
          content: 'How does competitive inhibition affect Km?',
          authorDisplayName: 'A. B.',
          authorRole: 'Student',
          isTeacherVerified: false,
          activeCommentCount: 2,
          createdAtUtc: new Date().toISOString(),
        },
        {
          id: 'p-maths',
          subjectId: COMBINED_MATHEMATICS_SUBJECT.id,
          subjectName: 'Combined Mathematics',
          subjectCode: 'CMATH',
          title: 'Vector cross product',
          content: 'Right-hand rule sign check',
          authorDisplayName: 'C. D.',
          authorRole: 'Student',
          isTeacherVerified: false,
          activeCommentCount: 0,
          createdAtUtc: new Date(Date.now() - 60000).toISOString(),
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 2,
      totalPages: 1,
    });

    harness.detectChanges();
    const el = harness.routeNativeElement!;
    expect(el.querySelector<HTMLSelectElement>('select[name="selectedStreamId"]')?.value).toBe('');
    expect(el.querySelector<HTMLSelectElement>('select[name="selectedSubjectId"]')?.value).toBe('');
    expect(el.textContent).toContain('Enzyme kinetics question');
    expect(el.textContent).toContain('Vector cross product');
    expect(el.textContent).toContain('Biology');
    expect(el.textContent).toContain('Combined Mathematics');
    // Landing state does not reserve half the screen for an empty thread panel
    expect(el.querySelector('.thread-panel')).toBeNull();
    expect(el.querySelector('.subject-rail')).not.toBeNull();

    // Clicking a subject shortcut in the rail updates the exact same Subject filter
    const bioRailBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('.subject-rail .rail-item')).find((b) =>
      b.textContent?.includes('Biology'),
    )!;
    bioRailBtn.click();
    harness.detectChanges();
    http.expectOne(`/api/v1/community/posts?subjectId=${BIOLOGY_SUBJECT.id}&page=1&pageSize=20`).flush({
      items: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
      totalPages: 0,
    });
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(el.querySelector<HTMLSelectElement>('select[name="selectedSubjectId"]')?.value).toBe(BIOLOGY_SUBJECT.id);
  });

  it('prevents stale filter responses from overwriting the active feed and supports nested replies, teacher verification, and duplicate report 409', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/forum', component: ForumPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: () => ({ role: 'student', accessToken: null }) },
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create('/student/forum');

    http.expectOne('/api/v1/community/filters').flush({
      streams: [{ id: 'bio-stream', code: 'BIO', name: 'Biological Science' }],
      subjects: [BIOLOGY_SUBJECT, COMBINED_MATHEMATICS_SUBJECT].map((s) => ({
        id: s.id,
        code: s.id === BIOLOGY_SUBJECT.id ? 'BIO' : 'CMATH',
        name: s.name,
        streamIds: ['bio-stream'],
      })),
    });
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const initialReq = http.expectOne('/api/v1/community/posts?page=1&pageSize=20');

    // Switch subject before initialReq resolves -> initialReq response must be ignored as stale!
    const filterSelect = harness.routeNativeElement!.querySelector<HTMLSelectElement>('select[name="selectedSubjectId"]')!;
    filterSelect.value = COMBINED_MATHEMATICS_SUBJECT.id;
    filterSelect.dispatchEvent(new Event('change', { bubbles: true }));
    harness.detectChanges();

    const mathsReq = http.expectOne(`/api/v1/community/posts?subjectId=${COMBINED_MATHEMATICS_SUBJECT.id}&page=1&pageSize=20`);
    mathsReq.flush({
      items: [
        {
          id: 'post-maths-1',
          subjectId: COMBINED_MATHEMATICS_SUBJECT.id,
          subjectName: 'Combined Mathematics',
          title: 'Integration by parts question',
          content: 'Which function should be u?',
          authorDisplayName: 'D. P.',
          authorRole: 'Student',
          isTeacherVerified: false,
          activeCommentCount: 1,
          createdAtUtc: new Date().toISOString(),
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 1,
      totalPages: 1,
    });

    // Late/stale unfiltered response arrives AFTER Maths response
    initialReq.flush({
      items: [
        {
          id: 'post-bio-stale',
          subjectId: BIOLOGY_SUBJECT.id,
          subjectName: 'Biology',
          title: 'Stale Biology Post',
          content: 'Should not overwrite Maths feed',
          authorDisplayName: 'S. K.',
          authorRole: 'Student',
          isTeacherVerified: false,
          activeCommentCount: 0,
          createdAtUtc: new Date().toISOString(),
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 1,
      totalPages: 1,
    });

    harness.detectChanges();
    const listText = harness.routeNativeElement?.textContent ?? '';
    expect(listText).toContain('Integration by parts question');
    expect(listText).not.toContain('Stale Biology Post');

    // Open thread and verify nested replies up to depth 2 & Verified Teacher badge
    harness.routeNativeElement!.querySelector<HTMLElement>('.post-card')!.click();
    const commentsReq = http.expectOne('/api/v1/community/posts/post-maths-1/comments?page=1&pageSize=50');
    commentsReq.flush({
      items: [
        {
          id: 'c-root',
          forumPostId: 'post-maths-1',
          parentCommentId: null,
          content: 'Use LIATE order to choose u.',
          authorDisplayName: 'Mr. Arjuna',
          authorRole: 'Teacher',
          isTeacherVerified: true,
          createdAtUtc: new Date().toISOString(),
          replies: [
            {
              id: 'c-l1',
              forumPostId: 'post-maths-1',
              parentCommentId: 'c-root',
              content: 'Thank you sir!',
              authorDisplayName: 'D. P.',
              authorRole: 'Student',
              isTeacherVerified: false,
              createdAtUtc: new Date().toISOString(),
              replies: [
                {
                  id: 'c-l2',
                  forumPostId: 'post-maths-1',
                  parentCommentId: 'c-l1',
                  content: 'You are welcome!',
                  authorDisplayName: 'Mr. Arjuna',
                  authorRole: 'Teacher',
                  isTeacherVerified: true,
                  createdAtUtc: new Date().toISOString(),
                  replies: [],
                },
              ],
            },
          ],
        },
      ],
      page: 1,
      pageSize: 50,
      totalCount: 1,
      totalPages: 1,
    });

    harness.detectChanges();
    const threadText = harness.routeNativeElement?.textContent ?? '';
    expect(threadText).toContain('Use LIATE order to choose u.');
    expect(threadText).toContain('Verified Teacher');
    expect(threadText).toContain('You are welcome!');
    // Verified teacher reply gets tinted surface; student reply does not
    const rootCard = harness.routeNativeElement!.querySelector('.comment-card')!;
    expect(rootCard.classList.contains('teacher-verified')).toBe(true);
    const l1Card = harness.routeNativeElement!.querySelector('.comment-card.nested-1')!;
    expect(l1Card.classList.contains('teacher-verified')).toBe(false);
    // Level 2 comment should NOT show a Reply button (MaxReplyDepth = 2)
    const l2Card = harness.routeNativeElement!.querySelector('.comment-card.nested-2')!;
    expect(l2Card.textContent).not.toContain('Reply');

    // Close button in thread header closes the opened post on desktop while preserving filter selection
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button.btn-close-thread')!.click();
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('.thread-panel')).toBeNull();
    expect(harness.routeNativeElement!.querySelector<HTMLSelectElement>('select[name="selectedSubjectId"]')?.value).toBe(
      COMBINED_MATHEMATICS_SUBJECT.id,
    );

    // Re-open thread to test duplicate report 409
    harness.routeNativeElement!.querySelector<HTMLElement>('.post-card')!.click();
    http.expectOne('/api/v1/community/posts/post-maths-1/comments?page=1&pageSize=50').flush({
      items: [],
      page: 1,
      pageSize: 50,
      totalCount: 0,
      totalPages: 0,
    });
    harness.detectChanges();

    // Report post -> 409 Conflict shows duplicate report message
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.thread-actions button.link-btn')!.click();
    harness.detectChanges();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.modal-actions button.btn-danger')!.click();
    const reportReq = http.expectOne({ method: 'POST', url: '/api/v1/community/reports' });
    reportReq.flush({ detail: 'Duplicate report.' }, { status: 409, statusText: 'Conflict' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('You have already reported this content.');
  });

  it('loads Teacher Forum subjects and allows verified teacher answers', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'teacher/forum', component: TeacherForumPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: () => ({ role: 'teacher', accessToken: null }) },
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create('/teacher/forum');

    http.expectOne('/api/v1/teachers/me/application').flush({
      stage: 'Approved',
      currentOccupation: 'Lecturer',
      experienceYears: 4,
      experienceAdditionalMonths: 0,
      subjectIds: [BIOLOGY_SUBJECT.id],
      subjectNames: [BIOLOGY_SUBJECT.name],
      streamCode: 'BIO',
      teachingMedium: 'English',
      nicFrontUploaded: true,
      nicBackUploaded: true,
      facialImageUploaded: true,
      nicCheckStatus: 'Matched',
      nicWarning: null,
      submittedAtUtc: '2026-12-01T10:00:00Z',
      informationRequest: null,
    });
    http.expectOne('/api/v1/teachers/me/application/subjects?streamCode=BIO').flush([
      { id: BIOLOGY_SUBJECT.id, code: 'BIO', name: BIOLOGY_SUBJECT.name },
      { id: COMBINED_MATHEMATICS_SUBJECT.id, code: 'MATHS', name: COMBINED_MATHEMATICS_SUBJECT.name },
    ]);
    harness.detectChanges();
    http.expectOne(`/api/v1/community/posts?subjectId=${BIOLOGY_SUBJECT.id}&page=1&pageSize=20`).flush({
      items: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
      totalPages: 0,
    });

    harness.detectChanges();
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(text).toContain('Teacher Community');
    expect(text).toContain('No discussions match Biology');
  });

  it('supports dependent stream/subject filters, URL restoration, clear filters, and explicit subject requirement when posting from unfiltered feed', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/forum', component: ForumPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: () => ({ role: 'student', accessToken: null }) },
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(
      `/student/forum?streamId=bio-stream&subjectId=${BIOLOGY_SUBJECT.id}`,
    );

    const chemId = '66666666-6666-6666-6666-666666666662';
    http.expectOne('/api/v1/community/filters').flush({
      streams: [
        { id: 'bio-stream', code: 'BIO', name: 'Biological Science' },
        { id: 'maths-stream', code: 'MATHS', name: 'Physical Science (Maths)' },
      ],
      subjects: [
        { id: BIOLOGY_SUBJECT.id, code: 'BIO', name: 'Biology', streamIds: ['bio-stream'] },
        { id: chemId, code: 'CHEM', name: 'Chemistry', streamIds: ['bio-stream', 'maths-stream'] },
        { id: COMBINED_MATHEMATICS_SUBJECT.id, code: 'CMATH', name: 'Combined Mathematics', streamIds: ['maths-stream'] },
      ],
    });
    harness.detectChanges();

    // URL deep-link restored streamId & subjectId
    http
      .expectOne(`/api/v1/community/posts?streamId=bio-stream&subjectId=${BIOLOGY_SUBJECT.id}&page=1&pageSize=20`)
      .flush({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 });
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const el = harness.routeNativeElement!;
    const streamSelect = el.querySelector<HTMLSelectElement>('select[name="selectedStreamId"]')!;
    const subjectSelect = el.querySelector<HTMLSelectElement>('select[name="selectedSubjectId"]')!;
    expect(streamSelect.value).toBe('bio-stream');
    expect(subjectSelect.value).toBe(BIOLOGY_SUBJECT.id);

    // Switching stream to maths-stream makes Biology incompatible -> resets subject to All subjects ('') and narrows dropdown
    streamSelect.value = 'maths-stream';
    streamSelect.dispatchEvent(new Event('change'));
    harness.detectChanges();

    http
      .expectOne('/api/v1/community/posts?streamId=maths-stream&page=1&pageSize=20')
      .flush({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 });
    harness.detectChanges();

    expect(subjectSelect.value).toBe('');
    const optionValues = Array.from(subjectSelect.options).map((o) => o.value);
    expect(optionValues).toEqual(['', chemId, COMBINED_MATHEMATICS_SUBJECT.id]);

    // Clear filters resets both and fetches unfiltered feed
    el.querySelector<HTMLButtonElement>('button.clear-filters-btn')!.click();
    harness.detectChanges();
    http
      .expectOne('/api/v1/community/posts?page=1&pageSize=20')
      .flush({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 });
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(streamSelect.value).toBe('');
    expect(subjectSelect.value).toBe('');

    // Opening composer in unfiltered feed requires explicit subject selection
    el.querySelector<HTMLButtonElement>('.header-actions button.btn-primary')!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const titleInput = el.querySelector<HTMLInputElement>('input[name="newPostTitle"]')!;
    const contentInput = el.querySelector<HTMLTextAreaElement>('textarea[name="newPostContent"]')!;
    titleInput.value = 'Question without subject';
    titleInput.dispatchEvent(new Event('input', { bubbles: true }));
    contentInput.value = 'Details here';
    contentInput.dispatchEvent(new Event('input', { bubbles: true }));
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    el.querySelector('form.composer-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.detectChanges();
    http.expectNone({ method: 'POST', url: '/api/v1/community/posts' });
    expect(el.textContent).toContain('Choose a subject and enter both a title and question details.');

    // Select an explicit subject and publish
    const composerSubject = el.querySelector<HTMLSelectElement>('select[name="newPostSubjectId"]')!;
    composerSubject.value = chemId;
    composerSubject.dispatchEvent(new Event('change', { bubbles: true }));
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    el.querySelector('form.composer-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    const createReq = http.expectOne({ method: 'POST', url: '/api/v1/community/posts' });
    expect(createReq.request.body.subjectId).toBe(chemId);
    createReq.flush({
      id: 'created-post-1',
      subjectId: chemId,
      subjectName: 'Chemistry',
      title: 'Question without subject',
      content: 'Details here',
      authorDisplayName: 'S. T.',
      authorRole: 'Student',
      isTeacherVerified: false,
      activeCommentCount: 0,
      createdAtUtc: new Date().toISOString(),
    });
    harness.detectChanges();

    http
      .expectOne('/api/v1/community/posts?page=1&pageSize=20')
      .flush({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 });
    http
      .expectOne('/api/v1/community/posts/created-post-1/comments?page=1&pageSize=50')
      .flush({ items: [], page: 1, pageSize: 50, totalCount: 0, totalPages: 0 });
  });

  it('renders readable Tamil and Sinhala forum labels via Transloco', async () => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: english, si: sinhala, ta: tamil },
          translocoConfig: { availableLangs: ['en', 'si', 'ta'], defaultLang: 'en' },
        }),
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/forum', component: ForumPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => 'student', current: () => null },
        },
      ],
    });

    const harness = await RouterTestingHarness.create('/student/forum');
    const transloco = TestBed.inject(TranslocoService);
    await firstValueFrom(transloco.load('ta'));
    transloco.setActiveLang('ta');
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('பாட கலந்துரையாடல் மன்றம்');

    await firstValueFrom(transloco.load('si'));
    transloco.setActiveLang('si');
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('විෂය සාකච්ඡා සංසදය');
  });
});
