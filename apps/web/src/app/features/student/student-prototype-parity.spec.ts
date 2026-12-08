import { ViewportScroller } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import english from '../../../../public/i18n/en.json';
import { AiAssistantPageComponent } from './ai-assistant/pages/ai-assistant.component';
import { DashboardPageComponent } from './dashboard/pages/dashboard.component';
import { ExamReadinessPageComponent } from './exam-readiness/pages/exam-readiness.component';
import { ForumPageComponent } from './forum/pages/forum.component';
import { LayoutComponent } from './layout.component';
import {
  DEFAULT_STUDENT_NOTIFICATIONS,
  StudentNotificationItem,
  StudentNotificationsService,
} from './notifications/student-notifications.service';
import { PaymentsPageComponent } from './payments/pages/payments.component';
import { ProgressPageComponent } from './progress/pages/progress.component';
import { BIOLOGY_SUBJECT, COMBINED_MATHEMATICS_SUBJECT } from './shared/curriculum-fallback.data';
import { routes as studentRoutes } from './student.routes';

const translations = TranslocoTestingModule.forRoot({
  langs: { en: english },
  translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
});

describe('Student portal prototype parity', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideRouter([{ path: 'student', children: studentRoutes }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1', production: false, previewEnabled: true } },
      ],
    });
    TestBed.inject(StudentNotificationsService).resetForTesting();
  });

  it('filters published classes by the selected time slot and checks the fee at enrollment review', async () => {
    vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToPosition').mockImplementation(() => {});
    const harness = await RouterTestingHarness.create('/student/teachers?screen=DS-03&mode=live');
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    http.expectOne('/api/v1/classes?page=1&pageSize=20').flush({ items: [], totalPages: 0 });
    await harness.fixture.whenStable();
    const page = harness.routeNativeElement!;
    const grade = page.querySelector<HTMLSelectElement>('[name="grade"]')!;
    expect(Array.from(grade.options).map(option => option.value)).toEqual(['', '12', '13']);
    expect(page.querySelector('[name="fee"]')).toBeNull();

    const set = (name: string, value: string, event = 'change') => {
      const control = page.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`)!;
      control.value = value;
      control.dispatchEvent(new Event(event, { bubbles: true }));
    };
    set('grade', '12');
    set('medium', 'Tamil');
    set('subject', 'Biology', 'input');
    set('slot', 'evening');
    const demoCheckbox = page.querySelector<HTMLInputElement>('[name="demoOnly"]')!;
    const demoLabel = demoCheckbox.labels![0];
    expect(demoLabel.textContent?.trim()).toBe('Approved demo available');
    expect(getComputedStyle(demoLabel).display).toBe('flex');
    expect(getComputedStyle(demoLabel).alignItems).toBe('center');
    demoCheckbox.click();
    page.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const offering = { title: 'Biology evening class', grade: 12, medium: 'Tamil', subjects: [{ name: 'Biology' }], teacher: { name: 'Approved teacher' } };
    http.expectOne('/api/v1/classes?page=1&pageSize=20&grade=12&medium=Tamil').flush({ items: [
      { ...offering, id: 'biology', hasDemoVideo: true },
      { ...offering, id: 'no-demo', title: 'Biology without demo', hasDemoVideo: false },
      { ...offering, id: 'physics', title: 'Physics instead', subjects: [{ name: 'Physics' }], hasDemoVideo: true },
    ], totalPages: 1 });
    http.expectOne('/api/v1/classes/biology/batches').flush([
      { id: 'morning', availableSeats: 5, schedules: [{ startTime: '09:00:00' }] },
      { id: 'evening', availableSeats: 5, schedules: [{ startTime: '17:00:00' }] },
      { id: 'full', availableSeats: 0, schedules: [{ startTime: '18:00:00' }] },
    ]);
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/teachers?screen=DS-04&mode=live');
    expect(harness.routeNativeElement!.textContent).toContain('Biology evening class');
    expect(harness.routeNativeElement!.querySelector('[aria-label="Remove Grade 12"]')).toBeTruthy();
    expect(harness.routeNativeElement!.textContent).not.toContain('Biology without demo');
    expect(harness.routeNativeElement!.textContent).not.toContain('Physics instead');

    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.result-toggle')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toContain('screen=DS-05');
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toBe('Approved teacher');
    const click = async (label: string) => {
      Array.from(harness.routeNativeElement!.querySelectorAll('button')).find(button => button.textContent?.trim() === label)!.click();
      await harness.fixture.whenStable();
      harness.detectChanges();
    };
    await click('View available batches');
    const evening = { id: 'evening', batchName: 'Evening group', availableSeats: 5, schedules: [{ dayOfWeek: 'Monday', startTime: '17:00:00', endTime: '18:00:00', timeZoneId: 'Asia/Colombo' }] };
    http.expectOne('/api/v1/classes/biology/batches').flush([evening]);
    harness.detectChanges();
    harness.routeNativeElement!.querySelector<HTMLInputElement>('[name="selectedBatch"]')!.click();
    harness.detectChanges();
    await click('Review enrollment');
    http.expectOne('/api/v1/classes/biology/batches').flush([evening]);
    http.expectOne('/api/v1/batches/evening').flush({ pricing: {
      isAvailable: true, currency: 'LKR', calculatedFee: 1600, periodStartsOn: '2026-12-07', periodEndsOn: '2026-12-28',
    } });
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).toContain('LKR 1600');
    expect(harness.routeNativeElement!.textContent).toContain('2026-12-07 to 2026-12-28');
    expect(harness.routeNativeElement!.querySelector('a[href="/student/payments?screen=PY-01&batchId=evening"]')?.textContent).toContain('Continue to checkout');

    await click('Back to teacher results');
    expect(harness.routeNativeElement!.textContent).toContain('Biology evening class');
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.result-toggle')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    await click('Watch teaching preview');
    http.expectOne('/api/v1/classes/biology/demos').flush([{ id: 'demo', title: 'Introduction to Biology' }]);
    harness.detectChanges();
    Array.from(harness.routeNativeElement!.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Introduction to Biology')!.click();
    http.expectOne('/api/v1/demos/demo/playback').flush({ url: '/api/v1/demos/demo/stream?token=test' });
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('video')?.getAttribute('src')).toBe('/api/v1/demos/demo/stream?token=test');
    expect(router.url).toContain('screen=TR-01');
    http.verify();
  });

  it('opens the localhost sample flow from Find Teachers and completes checkout preview without an API', async () => {
    vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToPosition').mockImplementation(() => {});
    const harness = await RouterTestingHarness.create('/student/dashboard');
    const router = TestBed.inject(Router);
    const view = () => harness.routeNativeElement!;
    const click = async (label: string) => {
      Array.from(view().querySelectorAll('button')).find(button => button.textContent?.trim() === label)!.click();
      await harness.fixture.whenStable();
      harness.detectChanges();
    };
    view().querySelector<HTMLAnchorElement>('.shortcuts a[href="/student/teachers"]')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(view().textContent).toContain('Ms. Nirmala S.');
    expect(view().querySelectorAll('.result-toggle')).toHaveLength(4);
    await harness.fixture.whenStable();
    const quickDistrict = view().querySelector<HTMLSelectElement>('#directory-district')!;
    expect(quickDistrict.options).toHaveLength(26);
    quickDistrict.value = 'Galle';
    quickDistrict.dispatchEvent(new Event('change', { bubbles: true }));
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(view().querySelectorAll('.result-toggle')).toHaveLength(1);
    expect(view().textContent).toContain('Mr. Isuru M.');
    await click('DS-03 Filter & Sort Sheet');
    const district = view().querySelector<HTMLSelectElement>('[name="district"]')!;
    district.value = 'Jaffna';
    district.dispatchEvent(new Event('change', { bubbles: true }));
    await click('Apply filters');
    expect(view().querySelectorAll('.result-toggle')).toHaveLength(1);
    view().querySelector<HTMLButtonElement>('.result-toggle')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toContain('screen=DS-05');
    expect(view().querySelector('h1')?.textContent).toBe('Ms. Nirmala S.');
    await click('Watch teaching preview');
    expect(router.url).toContain('screen=TR-01');
    await click('View available batches');
    view().querySelector<HTMLInputElement>('[name="selectedBatch"]')!.click();
    harness.detectChanges();
    await click('Review enrollment');
    expect(router.url).toContain('screen=EN-02');
    expect(view().textContent).toContain('LKR 1500 / month');
    expect(view().querySelector('[href*="/student/payments"]')).toBeNull();
    await click('Open checkout preview');
    expect(router.url).toContain('screen=PY-01');
    expect(view().textContent).toContain('This sample checkout has no payment or seat reservation.');
    await click('Done');
    expect(view().querySelector('[aria-label="Remove Jaffna"]')).toBeTruthy();
    view().querySelector<HTMLButtonElement>('[aria-label="Remove Jaffna"]')!.click();
    harness.detectChanges();
    view().querySelector<HTMLButtonElement>('.result-toggle[aria-label$="Mr. Tharindu K."]')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    await click('View available batches');
    expect(view().querySelectorAll('[name="selectedBatch"]')).toHaveLength(2);
    TestBed.inject(HttpTestingController).verify();
  });

  it('enables all 6 dashboard quick actions and links to forum, AI, progress, and exam readiness', async () => {
    const harness = await RouterTestingHarness.create();
    const dashboard = await harness.navigateByUrl('/student/dashboard', DashboardPageComponent);

    expect(dashboard.shortcuts.every((s) => Boolean(s.path))).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('Open Student Forum');
  });

  it('opens Study Library resources and omits the sample AI notes card', async () => {
    vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToPosition').mockImplementation(() => {});
    const harness = await RouterTestingHarness.create('/student/materials');
    const headings = ['Lesson slides · PDF', 'Practice worksheet', 'Recorded lesson'];

    for (const [index, heading] of headings.entries()) {
      harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('.sl-resource')[index].click();
      harness.detectChanges();
      expect(harness.routeNativeElement!.querySelector('.resource-heading h2')?.textContent?.trim()).toBe(heading);
      harness.routeNativeElement!.querySelector<HTMLButtonElement>('.resource-detail button')!.click();
      harness.detectChanges();
    }

    expect(harness.routeNativeElement!.textContent).not.toContain('Quadratic equations revision notes');
  });

  it('keeps dashboard sections full width, wraps long names and navigates all action links', async () => {
    const session = TestBed.inject(SessionService);
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'student', component: LayoutComponent, children: studentRoutes }]);
    session.acceptRegisteredStudent({
      email: 'longstudent@example.com',
      fullName: 'Thirunavukkarasu-Chandrasekaran Subramaniyam',
      roles: ['Student'],
      grade: 12,
      medium: 'Tamil',
    });

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/student/dashboard');
    harness.detectChanges();

    const host = harness.fixture.nativeElement as HTMLElement;
    const header = host.querySelector<HTMLElement>('header.student-header')!;
    const home = host.querySelector<HTMLElement>('.home')!;
    const hero = host.querySelector<HTMLElement>('.hero')!;
    const heroHeading = hero.querySelector<HTMLElement>('h1')!;
    const heroBadges = hero.querySelectorAll<HTMLElement>('.hero-badges .grade');
    const heroImage = hero.querySelector<HTMLImageElement>('img')!;
    const overview = home.querySelector<HTMLElement>(':scope > aside.overview-cards')!;
    const overviewPanels = overview.querySelectorAll('.panel');
    const allPanels = Array.from(home.querySelectorAll<HTMLElement>('.panel'));

    // 1. Full-width flexible container (no max-width/auto-margin offset from header search box)
    const homeStyle = getComputedStyle(home);
    expect(homeStyle.width).toBe('100%');
    expect(homeStyle.marginLeft).toBe('0px');
    expect(homeStyle.marginRight).toBe('0px');
    expect(homeStyle.boxSizing).toBe('border-box');
    expect(homeStyle.gridTemplateColumns).toBe('minmax(0, 1fr)');
    expect(header.querySelector('.desktop-search')).toBeTruthy();

    // 2. The overview cards have their own full-width grid below the main content.
    expect(getComputedStyle(overview).display).toBe('grid');
    expect(overviewPanels).toHaveLength(4);
    expect(overview.textContent).toContain('Exam readiness');
    expect(overview.textContent).toContain('My tasks');
    expect(overview.textContent).toContain('AI Learning Assistant');
    expect(overview.textContent).toContain('Recommended teachers');
    for (const panel of allPanels) {
      expect(getComputedStyle(panel).marginTop).toBe('0px');
      expect(getComputedStyle(panel).borderRadius).toBe('16px');
    }

    // 3. Cohesive Welcome back banner: long student name wraps cleanly & non-breaking space keeps waving emoji attached
    expect(heroHeading.textContent).toContain('Welcome back, Thirunavukkarasu-Chandrasekaran!\u00A0👋');
    expect(getComputedStyle(heroHeading).overflowWrap).toBe('break-word');
    expect(heroBadges.length).toBe(2);
    expect(heroBadges[0].textContent).toContain('Grade 12');
    expect(heroImage.getAttribute('src')).toContain('student-hero-blue-cutout.png');

    // 4. Quick Actions heading + Explore More link + consistent 6 action cards
    const quickHeadingRow = host.querySelector<HTMLElement>('section[aria-labelledby="quick-actions"] .section-heading')!;
    expect(getComputedStyle(quickHeadingRow).display).toBe('flex');
    expect(getComputedStyle(quickHeadingRow).justifyContent).toBe('space-between');
    expect(quickHeadingRow.querySelector('a')?.getAttribute('href')).toBe('/student/subjects');

    const shortcutCards = Array.from(host.querySelectorAll<HTMLAnchorElement>('.shortcuts a.shortcut-card'));
    expect(shortcutCards.length).toBe(6);
    for (const card of shortcutCards) {
      expect(getComputedStyle(card).minHeight).toBe('108px');
      expect(getComputedStyle(card).borderRadius).toBe('16px');
    }
    const xactBadge = host.querySelector<HTMLElement>('.shortcut-icon.wordmark')!;
    expect(xactBadge.textContent?.trim()).toBe('Xact');

    // 5. The Student Forum banner shares the same full-width track.
    const forumBanner = home.querySelector<HTMLElement>(':scope > .forum-banner')!;
    expect(forumBanner).toBeTruthy();
    const forumCta = forumBanner.querySelector<HTMLAnchorElement>('a.forum-cta')!;
    expect(forumCta.getAttribute('href')).toBe('/student/forum');

    // 6. Verify navigation for Explore More, Quick Actions, and overview links.
    const expectedRoutes = [
      '/student/subjects',
      '/student/teachers',
      '/student/xact',
      '/student/assignments',
      '/student/ai-assistant',
      '/student/progress',
      '/student/exam-readiness',
      '/student/forum',
    ];
    for (const targetRoute of expectedRoutes) {
      await harness.navigateByUrl('/student/dashboard');
      harness.detectChanges();
      const homeRoot = host.querySelector<HTMLElement>('ur-student-dashboard')!;
      const link = homeRoot.querySelector<HTMLAnchorElement>(`a[href="${targetRoute}"]`);
      expect(link).toBeTruthy();
      link!.click();
      await harness.fixture.whenStable();
      expect(router.url).toBe(targetRoute);
    }
  });

  it('shows forum preview content without allowing anonymous posts or replies', async () => {
    const harness = await RouterTestingHarness.create();
    const forum = await harness.navigateByUrl('/student/forum?screen=SF-03', ForumPageComponent);
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(forum.isPreviewMode()).toBe(true);
    expect(forum.posts()).toHaveLength(2);
    forum.newPostTitle = 'How does projectile range vary with launch angle?';
    forum.newPostContent = 'Why do complementary angles give the same horizontal range?';
    forum.createPost();
    expect(forum.posts()).toHaveLength(2);

    forum.selectPost(forum.posts()[0]);
    expect(forum.comments()).toHaveLength(1);
    forum.newCommentContent = 'A reply from an anonymous visitor';
    forum.addComment();
    expect(forum.comments()).toHaveLength(1);
  });

  it('lets a signed-in student select a forum subject and sends its catalogue ID', async () => {
    TestBed.inject(SessionService).acceptRegisteredStudent({
      email: 'student@example.com', fullName: 'Student', roles: ['Student'], grade: 12, medium: 'Tamil',
    });
    const harness = await RouterTestingHarness.create('/student/forum');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/community/filters').flush({
      streams: [{ id: 'student-stream', code: 'BIO', name: 'Biological Science' }],
      subjects: [
        { id: BIOLOGY_SUBJECT.id, code: 'BIO', name: BIOLOGY_SUBJECT.name, streamIds: ['student-stream'] },
        { id: COMBINED_MATHEMATICS_SUBJECT.id, code: 'CMATH', name: COMBINED_MATHEMATICS_SUBJECT.name, streamIds: ['student-stream'] },
      ],
    });
    harness.detectChanges();
    http.expectOne('/api/v1/community/posts?page=1&pageSize=20').flush({
      items: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
      totalPages: 0,
    });
    await harness.fixture.whenStable();
    harness.detectChanges();
    const page = harness.routeNativeElement!;
    page.querySelector<HTMLButtonElement>('.empty-card button.btn-primary')!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const select = page.querySelector<HTMLSelectElement>('[name="newPostSubjectId"]')!;
    expect(Array.from(select.options).map(option => [option.text, option.value])).toEqual([
      ['Select subject', ''],
      ['Biology', BIOLOGY_SUBJECT.id],
      ['Combined Mathematics', COMBINED_MATHEMATICS_SUBJECT.id],
    ]);
    select.value = BIOLOGY_SUBJECT.id;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    for (const [name, value] of [['newPostTitle', 'Biology revision'], ['newPostContent', 'How can I revise cell structure?']]) {
      const input = page.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`)!;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    page.querySelector('form.composer-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    const request = http.expectOne({ url: '/api/v1/community/posts', method: 'POST' });
    expect(request.request.body.subjectId).toBe(BIOLOGY_SUBJECT.id);
    request.flush({ id: 'new-post', subjectId: BIOLOGY_SUBJECT.id, title: 'Biology revision', content: 'How can I revise cell structure?' });
    http.expectOne('/api/v1/community/posts?page=1&pageSize=20').flush({
      items: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
      totalPages: 0,
    });
    http.expectOne('/api/v1/community/posts/new-post/comments?page=1&pageSize=50').flush({ items: [] });
    http.verify();
  });

  it('opens My Progress and shows the selected subject insights', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/student/progress', ProgressPageComponent);
    expect(harness.routeNativeElement?.textContent).toContain('Sample preview');
    page.openSubjectInsights('physics');
    expect(page.screen()).toBe('PR-02');
    expect(page.activeSubject().name).toBe('Physics');
  });

  it('opens AI study notes and sends questions with conversation context', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/student/ai-assistant?screen=AI-02', AiAssistantPageComponent);
    expect(page.screen()).toBe('AI-02');
    await harness.navigateByUrl('/student/ai-assistant?screen=AI-03', AiAssistantPageComponent);
    page.questionDraft = 'How do I solve a quadratic equation?';
    page.sendQuestion();
    expect(page.sending()).toBe(true);
    const http = TestBed.inject(HttpTestingController);
    const first = http.expectOne('/api/v1/ai/chat');
    expect(first.request.body.messages).toEqual([{ role: 'student', text: 'How do I solve a quadratic equation?' }]);
    page.sendQuestion(); // Duplicate submissions must not start another request.
    first.flush({ reply: 'Use factorization or the quadratic formula.' });
    expect(page.chatTurns().at(-1)).toMatchObject({ role: 'assistant', text: 'Use factorization or the quadratic formula.' });
    expect(page.sending()).toBe(false);
    expect(page.questionDraft).toBe('');
    page.questionDraft = 'Explain in Tamil';
    page.sendQuestion();
    const followUp = http.expectOne('/api/v1/ai/chat');
    expect(followUp.request.body.messages).toHaveLength(3);
    followUp.flush({ error: 'Provider quota reached' }, { status: 429, statusText: 'Too Many Requests' });
    expect(page.chatError()).toBe('Provider quota reached');
    expect(page.questionDraft).toBe('Explain in Tamil');
    expect(page.chatTurns()).toHaveLength(2);
    expect(page.sending()).toBe(false);
    page.newChat();
    expect(page.chatTurns()).toEqual([]);
    http.verify();
  });

  it('opens Exam Readiness and updates its sample checklist progress', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/student/exam-readiness', ExamReadinessPageComponent);
    expect(page.readinessPercent()).toBe(50);
    page.toggleTask('t3');
    expect(page.readinessPercent()).toBe(75);
  });

  it('blocks unauthenticated refund requests', async () => {
    const harness = await RouterTestingHarness.create();
    const payments = await harness.navigateByUrl('/student/payments?screen=RG-02', PaymentsPageComponent);
    expect(payments.step()).toBe('PY-01');
    expect(payments.isLiveStudent()).toBe(false);
    expect(payments.refundTargetPaymentId()).toBeNull();
  });

  it('shows one shared Back link above student pages and returns to the dashboard', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'student', component: LayoutComponent, children: studentRoutes }]);
    const harness = await RouterTestingHarness.create('/student/ai-assistant?screen=AI-01');
    const host = harness.fixture.nativeElement as HTMLElement;
    const selector = 'main > .student-page-navigation > a.student-page-back';

    for (const path of ['ai-assistant?screen=AI-01', 'subjects', 'forum', 'resources', 'materials', 'assignments', 'progress', 'account-settings']) {
      await harness.navigateByUrl(`/student/${path}`);
      const links = host.querySelectorAll<HTMLAnchorElement>(selector);
      expect(links).toHaveLength(1);
      const [link] = links;
      expect(link.textContent?.trim()).toBe('‹ Back');
      expect(link.getAttribute('href')).toBe('/student/dashboard');
    }

    host.querySelector<HTMLAnchorElement>(selector)!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toBe('/student/dashboard');
    expect(host.querySelector(selector)).toBeNull();
  });

  it('omits the language dropdown from the shared student header while preserving search, bell, profile menu, and notifications content', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'student', component: LayoutComponent, children: studentRoutes }]);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/student/dashboard');
    const host = harness.fixture.nativeElement as HTMLElement;
    const header = host.querySelector('header.student-header')!;

    expect(header).toBeTruthy();
    expect(header.querySelector('select')).toBeNull();
    expect(header.querySelector('.lang-switcher')).toBeNull();

    const headerActions = header.querySelector('.header-actions')!;
    expect(headerActions.children.length).toBe(2);
    expect(Array.from(headerActions.children).map((el) => el.tagName)).toEqual(['DIV', 'DIV']);
    expect(getComputedStyle(header).justifyContent).toBe('space-between');
    expect(getComputedStyle(headerActions).gap).toBe('12px');

    const shell = host.querySelector<HTMLElement>('.student-shell')!;
    const mainRegion = host.querySelector<HTMLElement>('.student-main-region')!;
    const mainContent = host.querySelector<HTMLElement>('main.dev3-wave-background')!;
    expect(getComputedStyle(shell).minHeight).toBe('100dvh');
    expect(getComputedStyle(mainRegion).minHeight).toBe('100dvh');
    expect(getComputedStyle(mainContent).display).toBe('flow-root');
    expect(getComputedStyle(mainContent).overflowY).not.toBe('hidden');
    expect(host.querySelector('.forum-banner')?.textContent).toContain('Open Student Forum');

    const mobileToggle = header.querySelector<HTMLButtonElement>('button.mobile-menu-toggle')!;
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('false');
    mobileToggle.click();
    harness.detectChanges();
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('true');

    const bellButton = headerActions.querySelector<HTMLButtonElement>('button.bell-trigger')!;
    expect(bellButton).toBeTruthy();
    expect(bellButton.getAttribute('aria-expanded')).toBe('false');
    bellButton.click();
    harness.detectChanges();

    expect(router.url).toBe('/student/dashboard');
    expect(bellButton.getAttribute('aria-expanded')).toBe('true');
    expect(headerActions.querySelector('ur-student-notifications-panel')).toBeTruthy();

    await harness.navigateByUrl('/student/notifications');
    harness.detectChanges();
    expect(router.url).toBe('/student/notifications');
    expect(host.querySelector('header.student-header select')).toBeNull();
    expect(host.textContent).toContain('Notifications');
    expect(host.textContent).toContain('Mark all read');
    const notificationsHost = host.querySelector<HTMLElement>('ur-student-notifications')!;
    expect(notificationsHost).toBeTruthy();

    const profileTrigger = headerActions.querySelector<HTMLButtonElement>('button.profile-trigger')!;
    profileTrigger.click();
    harness.detectChanges();
    expect(headerActions.querySelector('.profile-dropdown')).toBeTruthy();
    expect(headerActions.querySelector('ur-student-notifications-panel')).toBeNull();

    const searchInput = header.querySelector<HTMLInputElement>('form.desktop-search input')!;
    searchInput.value = 'Physics';
    searchInput.dispatchEvent(new Event('input'));
    harness.detectChanges();
    header.querySelector<HTMLFormElement>('form.desktop-search')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/subjects?screen=HO-02&q=Physics');
  });

  it('opens a compact Notifications panel from Dashboard and My Classes without navigating or losing scroll, supports filters/preferences/Mark all read/keyboard/outside close, scrolls long lists, and syncs state with /student/notifications', async () => {
    const router = TestBed.inject(Router);
    const notificationsService = TestBed.inject(StudentNotificationsService);
    router.resetConfig([{ path: 'student', component: LayoutComponent, children: studentRoutes }]);
    const harness = await RouterTestingHarness.create();

    // 1. Open on /student/dashboard and preserve URL + window scroll position
    await harness.navigateByUrl('/student/dashboard');
    const host = harness.fixture.nativeElement as HTMLElement;
    const bellButton = host.querySelector<HTMLButtonElement>('header.student-header button.bell-trigger')!;
    Object.defineProperty(window, 'scrollY', { value: 260, writable: true, configurable: true });

    expect(bellButton.querySelector('.bell-unread-badge')).toBeTruthy();
    bellButton.click();
    harness.detectChanges();

    expect(router.url).toBe('/student/dashboard');
    expect(window.scrollY).toBe(260);
    const panelHost = host.querySelector<HTMLElement>('ur-student-notifications-panel')!;
    const panelDialog = panelHost.querySelector<HTMLElement>('.notifications-panel')!;
    const panelBody = panelHost.querySelector<HTMLElement>('.panel-body')!;
    expect(panelDialog).toBeTruthy();
    expect(getComputedStyle(panelHost).position).toBe('absolute');
    expect(getComputedStyle(panelHost).right).toBe('0px');
    expect(getComputedStyle(panelDialog).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(panelBody).overflowY).toBe('auto');

    // Today / Earlier grouping & unread indicators present
    expect(panelHost.textContent).toContain('Notifications');
    expect(panelHost.textContent).toContain('Mark all read');
    expect(panelHost.textContent).toContain('Today');
    expect(panelHost.textContent).toContain('Earlier');
    expect(panelHost.querySelectorAll('.notif-row.unread').length).toBe(2);
    expect(panelHost.querySelectorAll('.unread-dot').length).toBe(2);

    // 2. Toggle off by clicking bell again, keeping scroll position
    bellButton.click();
    harness.detectChanges();
    expect(host.querySelector('ur-student-notifications-panel')).toBeNull();
    expect(window.scrollY).toBe(260);

    // 3. Re-open, test × close button returning focus to bell
    bellButton.click();
    harness.detectChanges();
    host.querySelector<HTMLButtonElement>('ur-student-notifications-panel .close-btn')!.click();
    harness.detectChanges();
    expect(host.querySelector('ur-student-notifications-panel')).toBeNull();
    expect(document.activeElement).toBe(bellButton);
    expect(window.scrollY).toBe(260);

    // 4. Open on /student/classes (My Classes), test Escape and outside click
    await harness.navigateByUrl('/student/classes');
    harness.detectChanges();
    Object.defineProperty(window, 'scrollY', { value: 180, writable: true, configurable: true });

    bellButton.click();
    harness.detectChanges();
    expect(router.url).toBe('/student/classes');
    expect(host.querySelector('ur-student-notifications-panel')).toBeTruthy();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    harness.detectChanges();
    expect(host.querySelector('ur-student-notifications-panel')).toBeNull();
    expect(document.activeElement).toBe(bellButton);
    expect(router.url).toBe('/student/classes');
    expect(window.scrollY).toBe(180);

    bellButton.click();
    harness.detectChanges();
    expect(host.querySelector('ur-student-notifications-panel')).toBeTruthy();
    document.body.click();
    harness.detectChanges();
    expect(host.querySelector('ur-student-notifications-panel')).toBeNull();

    // 5. Test filters (All, Unread, Classes, Payments), keyboard arrow navigation, preferences, and Mark all read
    bellButton.click();
    harness.detectChanges();
    const activePanel = host.querySelector<HTMLElement>('ur-student-notifications-panel')!;
    const filterTabs = Array.from(activePanel.querySelectorAll<HTMLButtonElement>('.filter-chip'));
    expect(filterTabs.map((t) => t.textContent?.trim())).toEqual(['All', 'Unread', 'Classes', 'Payments']);

    // Payments filter shows only n3
    filterTabs[3].click();
    harness.detectChanges();
    expect(activePanel.querySelectorAll('.notif-row').length).toBe(1);
    expect(activePanel.textContent).toContain('Payment update');

    // Keyboard ArrowRight wraps from Payments (index 3) back to All (index 0), then ArrowRight to Unread (index 1)
    const filterRow = activePanel.querySelector<HTMLElement>('.filter-row')!;
    filterRow.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    harness.detectChanges();
    expect(filterTabs[0].getAttribute('aria-selected')).toBe('true');

    filterRow.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    harness.detectChanges();
    expect(filterTabs[1].getAttribute('aria-selected')).toBe('true');
    expect(activePanel.querySelectorAll('.notif-row').length).toBe(2);

    // Toggle Notification preferences and update Tips preference
    const prefsToggle = activePanel.querySelector<HTMLButtonElement>('.prefs-toggle')!;
    prefsToggle.click();
    harness.detectChanges();
    const prefCheckboxes = Array.from(activePanel.querySelectorAll<HTMLInputElement>('.prefs-box input[type="checkbox"]'));
    expect(prefCheckboxes.length).toBe(3);
    expect(prefCheckboxes[2].checked).toBe(false);
    prefCheckboxes[2].checked = true;
    prefCheckboxes[2].dispatchEvent(new Event('change'));
    harness.detectChanges();
    expect(notificationsService.preferences().tips).toBe(true);

    // Click Mark all read -> Unread filter shows empty state and bell unread badge disappears
    activePanel.querySelector<HTMLButtonElement>('.mark-all-btn')!.click();
    harness.detectChanges();
    expect(activePanel.querySelectorAll('.notif-row').length).toBe(0);
    expect(activePanel.textContent).toContain('No notifications match this filter.');
    expect(bellButton.querySelector('.bell-unread-badge')).toBeNull();

    // Switch back to All and click an individual notification (n2 -> /student/demo-videos)
    notificationsService.resetForTesting(DEFAULT_STUDENT_NOTIFICATIONS, { n1: false, n2: false, n3: true });
    notificationsService.setPreference('tips', true);
    filterTabs[0].click();
    harness.detectChanges();
    const secondRow = activePanel.querySelectorAll<HTMLAnchorElement>('.notif-row')[1];
    secondRow.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/demo-videos');
    expect(host.querySelector('ur-student-notifications-panel')).toBeNull();
    expect(notificationsService.readIds()['n2']).toBe(true);

    // 6. Verify state changes made in the panel appear on direct /student/notifications page
    await harness.navigateByUrl('/student/notifications');
    harness.detectChanges();
    const pageEl = host.querySelector<HTMLElement>('ur-student-notifications')!;
    expect(pageEl.querySelectorAll('a.card.unread').length).toBe(1); // Only n1 remains unread
    pageEl.querySelector<HTMLButtonElement>('button.btn.full')!.click();
    harness.detectChanges();
    const pageCheckboxes = Array.from(pageEl.querySelectorAll<HTMLInputElement>('.prefs-panel input[type="checkbox"]'));
    expect(pageCheckboxes[2].checked).toBe(true); // Tips preference synced

    // 7. Verify a long notification list renders compact rows inside the scrollable panel body
    const longList: StudentNotificationItem[] = Array.from({ length: 12 }, (_, i) => ({
      id: `long-${i + 1}`,
      group: i < 6 ? 'today' : 'earlier',
      category: i % 2 === 0 ? 'Classes' : 'Payments',
      icon: '◷',
      titleKey: 'notifications.n1Title',
      descKey: 'notifications.n1Desc',
      route: '/student/payments',
    }));
    notificationsService.resetForTesting(longList, {});
    await harness.navigateByUrl('/student/dashboard');
    harness.detectChanges();

    bellButton.click();
    harness.detectChanges();
    const longPanel = host.querySelector<HTMLElement>('ur-student-notifications-panel')!;
    expect(longPanel.querySelectorAll('.notif-row').length).toBe(12);
    expect(getComputedStyle(longPanel.querySelector<HTMLElement>('.panel-body')!).overflowY).toBe('auto');
    expect(longPanel.querySelector<HTMLButtonElement>('.close-btn')).toBeTruthy();
  });
});
