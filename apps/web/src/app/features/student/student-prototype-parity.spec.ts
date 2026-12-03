import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { beforeEach, describe, expect, it } from 'vitest';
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
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    TestBed.inject(StudentNotificationsService).resetForTesting();
  });

  it('enables all 6 dashboard quick actions and links to forum, AI, progress, and exam readiness', async () => {
    const harness = await RouterTestingHarness.create();
    const dashboard = await harness.navigateByUrl('/student/dashboard', DashboardPageComponent);

    expect(dashboard.shortcuts.every((s) => Boolean(s.path))).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('Open Student Forum');
  });

  it('polishes the student dashboard layout, aligns edges with the header, keeps right-side cards unclipped, wraps long names cleanly, and navigates all action links', async () => {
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
    const sideColumn = host.querySelector<HTMLElement>('aside.home-side')!;
    const sidePanels = Array.from(sideColumn.querySelectorAll<HTMLElement>('.panel'));
    const allPanels = Array.from(home.querySelectorAll<HTMLElement>('.panel'));

    // 1. Full-width flexible container (no max-width/auto-margin offset from header search box)
    const homeStyle = getComputedStyle(home);
    expect(homeStyle.width).toBe('100%');
    expect(homeStyle.marginLeft).toBe('0px');
    expect(homeStyle.marginRight).toBe('0px');
    expect(homeStyle.boxSizing).toBe('border-box');
    expect(header.querySelector('.desktop-search')).toBeTruthy();

    // 2. Right-side Exam Readiness, My Tasks, AI Assistant, and Recommended Teachers cards are visible & reset margin-top: 0 (no 16px global.scss offset)
    expect(getComputedStyle(sideColumn).display).toBe('grid');
    expect(sidePanels.length).toBe(4);
    expect(sideColumn.textContent).toContain('Exam readiness');
    expect(sideColumn.textContent).toContain('My tasks');
    expect(sideColumn.textContent).toContain('AI Learning Assistant');
    expect(sideColumn.textContent).toContain('Recommended teachers');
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
      expect(getComputedStyle(card).minHeight).toBe('96px');
      expect(getComputedStyle(card).borderRadius).toBe('16px');
    }
    const xactBadge = host.querySelector<HTMLElement>('.shortcut-icon.wordmark')!;
    expect(xactBadge.textContent?.trim()).toBe('Xact');

    // 5. Last section (Student Forum banner) is a direct child of .home (full-bleed across both columns on desktop, eliminating right-column dead space)
    const forumBanner = home.querySelector<HTMLElement>(':scope > .forum-banner')!;
    expect(forumBanner).toBeTruthy();
    const forumCta = forumBanner.querySelector<HTMLAnchorElement>('a.forum-cta')!;
    expect(forumCta.getAttribute('href')).toBe('/student/forum');

    // 6. Verify navigation for Explore More, Quick Actions, and right-side card links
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

  it('validates anonymous doubt creation and reply submission in Student Forum (SF-01..03)', async () => {
    const harness = await RouterTestingHarness.create();
    const forum = await harness.navigateByUrl('/student/forum?screen=SF-03', ForumPageComponent);

    expect(forum.screen()).toBe('SF-03');
    forum.submitPost();
    expect(forum.composeError()).toContain('Add a question');

    forum.composeSubject = 'Physics';
    forum.composeTitle = 'How does projectile range vary with launch angle?';
    forum.composeBody = 'Why do complementary angles give the same horizontal range?';
    forum.submitPost();

    expect(forum.screen()).toBe('SF-02');
    expect(forum.activePost()?.title).toContain('projectile range');

    forum.submitReply();
    expect(forum.replyError()).toContain('Write a reply');

    forum.replyDraft = 'Because sin(2θ) equals sin(2(90° − θ)) = sin(180° − 2θ).';
    forum.submitReply();
    expect(forum.activePost()?.replies.length).toBe(1);
  });

  it('renders PR-01 progress overview and navigates to PR-02 subject analytics', async () => {
    const harness = await RouterTestingHarness.create();
    const progress = await harness.navigateByUrl('/student/progress', ProgressPageComponent);

    expect(progress.screen()).toBe('PR-01');
    progress.openSubjectInsights('physics');
    expect(progress.screen()).toBe('PR-02');
    expect(progress.activeSubject().name).toBe('Physics');
  });

  it('loads AI-02 study notes via query param and validates AI-03 empty question input', async () => {
    const harness = await RouterTestingHarness.create();
    const ai = await harness.navigateByUrl('/student/ai-assistant?screen=AI-02', AiAssistantPageComponent);

    expect(ai.screen()).toBe('AI-02');
    expect(ai.noteTab()).toBe('தமிழ்');

    ai.screen.set('AI-03');
    ai.sendQuestion();
    expect(ai.chatError()).toContain('Type a question');

    ai.questionDraft = 'How do I check roots of x^2 - 5x + 6 = 0?';
    ai.sendQuestion();
    expect(ai.chatError()).toBe('');
    expect(ai.chatTurns().length).toBeGreaterThanOrEqual(5);
  });

  it('tracks Exam Readiness checklist completion and requires refund reason on RG-02', async () => {
    const harness = await RouterTestingHarness.create();
    const readiness = await harness.navigateByUrl('/student/exam-readiness', ExamReadinessPageComponent);
    expect(readiness.readinessPercent()).toBe(50);
    readiness.toggleTask('t3');
    expect(readiness.readinessPercent()).toBe(75);

    const payments = await harness.navigateByUrl('/student/payments?screen=RG-02', PaymentsPageComponent);
    expect(payments.step()).toBe('RG-02');
    payments.submitRefundRequest();
    expect(payments.refundError()).toContain('Select a reason');

    payments.selectRefundReason('Unable to attend');
    payments.submitRefundRequest();
    expect(payments.step()).toBe('RG-03');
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
