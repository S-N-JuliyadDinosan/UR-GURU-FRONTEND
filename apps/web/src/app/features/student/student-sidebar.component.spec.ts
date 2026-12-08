import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { describe, expect, it } from 'vitest';
import english from '../../../../public/i18n/en.json';
import sinhala from '../../../../public/i18n/si.json';
import tamil from '../../../../public/i18n/ta.json';
import { AiAssistantPageComponent } from './ai-assistant/pages/ai-assistant.component';
import { AccountSettingsComponent } from './profile/pages/account-settings.component';
import { StudentSidebarComponent } from './student-sidebar.component';

@Component({
  selector: 'ur-test-student-shell',
  standalone: true,
  imports: [StudentSidebarComponent, RouterOutlet],
  template: `
    <ur-student-sidebar [mobileOpen]="mobileOpen" (closeMobile)="mobileClosedCount = mobileClosedCount + 1" />
    <main><router-outlet /></main>
  `,
})
class TestStudentShellComponent {
  mobileOpen = false;
  mobileClosedCount = 0;
}

@Component({
  selector: 'ur-test-dummy-dashboard',
  standalone: true,
  template: `<p>Student Dashboard</p>`,
})
class DummyDashboardComponent {}

@Component({
  selector: 'ur-test-dummy-support',
  standalone: true,
  template: `<p>Student Support</p>`,
})
class DummySupportComponent {}

describe('StudentSidebarComponent & AI Learning Assistant Navigation', () => {
  const translations = TranslocoTestingModule.forRoot({
    langs: { en: english, si: sinhala, ta: tamil },
    preloadLangs: true,
    translocoConfig: { availableLangs: ['en', 'si', 'ta'], defaultLang: 'en' },
  });

  function configureTestingModule() {
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'student',
            component: TestStudentShellComponent,
            children: [
              { path: 'dashboard', component: DummyDashboardComponent },
              { path: 'resources', component: DummyDashboardComponent },
              { path: 'materials', component: DummyDashboardComponent },
              { path: 'ai-assistant', component: AiAssistantPageComponent },
              { path: 'account-settings', component: AccountSettingsComponent },
              { path: 'support', component: DummySupportComponent },
            ],
          },
        ]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: {
            previewRole: () => null,
            current: () => ({ role: 'student', user: { fullName: 'Dulani Perera', grade: 12 } }),
          },
        },
      ],
    });
  }

  it('starts collapsed on unrelated student pages and toggles without navigating or losing chat state', async () => {
    configureTestingModule();
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create('/student/dashboard');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.routeNativeElement!;
    const toggleBtn = root.querySelector<HTMLButtonElement>('button[aria-controls="ai-assistant-submenu"]')!;
    expect(toggleBtn).not.toBeNull();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(toggleBtn.getAttribute('aria-controls')).toBe('ai-assistant-submenu');
    expect(root.querySelector('#ai-assistant-submenu')).toBeNull();

    // Expanding on /student/dashboard reveals all 4 child links without navigating away
    toggleBtn.click();
    harness.detectChanges();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    expect(router.url).toBe('/student/dashboard');

    const childLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('#ai-assistant-submenu a.nav-subitem'));
    expect(childLinks.map((a) => a.textContent?.trim())).toEqual([
      'Ask AI',
      'Class Transcripts',
      'Study Notes',
      'Report Issue',
    ]);

    // Collapse again without navigation
    toggleBtn.click();
    harness.detectChanges();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('#ai-assistant-submenu')).toBeNull();
    expect(router.url).toBe('/student/dashboard');
  });

  it('auto-expands on direct AI routes, highlights only the active child, removes header tabs, and preserves chat on toggle', async () => {
    configureTestingModule();
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create('/student/ai-assistant');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.routeNativeElement!;
    const toggleBtn = root.querySelector<HTMLButtonElement>('button[aria-controls="ai-assistant-submenu"]')!;
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    expect(toggleBtn.classList.contains('group-active')).toBe(true);

    // Duplicate horizontal page tabs and section codes are removed from page header
    expect(root.querySelector('.screen-tabs')).toBeNull();
    expect(root.querySelector('.a-kicker')?.textContent?.trim()).toBe('AI LEARNING ASSISTANT');

    // Default /student/ai-assistant highlights only "Ask AI"
    let activeChildren = Array.from(root.querySelectorAll<HTMLAnchorElement>('#ai-assistant-submenu a.active'));
    expect(activeChildren.length).toBe(1);
    expect(activeChildren[0].textContent?.trim()).toBe('Ask AI');
    expect(activeChildren[0].getAttribute('aria-current')).toBe('page');
    expect(root.querySelector('ur-student-ai-assistant h1')?.textContent).toContain('Ask your learning assistant');

    // Type an in-progress chat message, collapse and re-expand sidebar group -> draft stays intact
    const chatInput = root.querySelector<HTMLTextAreaElement>('[name="questionDraft"]')!;
    chatInput.value = 'Explain organic functional groups';
    chatInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    toggleBtn.click();
    harness.detectChanges();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector<HTMLTextAreaElement>('[name="questionDraft"]')?.value).toBe('Explain organic functional groups');

    toggleBtn.click();
    harness.detectChanges();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');

    // Click each of the other 3 child links and verify active state & section
    const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('#ai-assistant-submenu a.nav-subitem'));
    links[1].click(); // Class Transcripts
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toContain('screen=AI-01');
    activeChildren = Array.from(root.querySelectorAll<HTMLAnchorElement>('#ai-assistant-submenu a.active'));
    expect(activeChildren.length).toBe(1);
    expect(activeChildren[0].textContent?.trim()).toBe('Class Transcripts');
    expect(root.querySelector('ur-student-ai-assistant h1')?.textContent).toContain('Class transcripts');

    links[2].click(); // Study Notes
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toContain('screen=AI-02');
    expect(root.querySelector('#ai-assistant-submenu a.active')?.textContent?.trim()).toBe('Study Notes');
    expect(root.querySelector('ur-student-ai-assistant h1')?.textContent).toContain('Tamil revision notes');

    links[3].click(); // Report Issue
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toContain('screen=AI-04');
    expect(root.querySelector('#ai-assistant-submenu a.active')?.textContent?.trim()).toBe('Report Issue');
    expect(root.querySelector('ur-student-ai-assistant h1')?.textContent).toContain('Report an AI content issue');

    // Direct navigation back to /student/ai-assistant without queryParam restores Ask AI
    await router.navigateByUrl('/student/ai-assistant');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(root.querySelector('#ai-assistant-submenu a.active')?.textContent?.trim()).toBe('Ask AI');
  });

  it('supports translations and mobile drawer close behavior', async () => {
    configureTestingModule();
    const transloco = TestBed.inject(TranslocoService);
    const harness = await RouterTestingHarness.create('/student/ai-assistant?screen=AI-02');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const shell = harness.fixture.debugElement.query(By.directive(TestStudentShellComponent))
      .componentInstance as TestStudentShellComponent;
    shell.mobileOpen = true;
    harness.detectChanges();

    const root = harness.routeNativeElement!;
    // Clicking parent toggle does NOT close the mobile drawer
    root.querySelector<HTMLButtonElement>('button[aria-controls="ai-assistant-submenu"]')!.click();
    harness.detectChanges();
    expect(shell.mobileClosedCount).toBe(0);

    // Re-open and click a child link -> closes mobile drawer
    root.querySelector<HTMLButtonElement>('button[aria-controls="ai-assistant-submenu"]')!.click();
    harness.detectChanges();
    root.querySelector<HTMLAnchorElement>('#ai-assistant-submenu a.nav-subitem')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(shell.mobileClosedCount).toBe(1);

    // Switch language to Tamil -> sidebar labels update
    transloco.setActiveLang('ta');
    harness.detectChanges();
    expect(root.querySelector('button[aria-controls="ai-assistant-submenu"]')?.textContent).toContain('AI கற்றல் உதவியாளர்');
    expect(root.querySelector('#ai-assistant-submenu')?.textContent).toContain('வகுப்பு உரைப்படிகள்');
  });

  it('expands Settings sidebar group, preserves form state, removes page tabs, and supports all 4 AC routes & translations', async () => {
    configureTestingModule();
    const router = TestBed.inject(Router);
    const transloco = TestBed.inject(TranslocoService);
    const harness = await RouterTestingHarness.create('/student/dashboard');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.routeNativeElement!;
    const settingsBtn = root.querySelector<HTMLButtonElement>('button[aria-controls="settings-submenu"]')!;
    expect(settingsBtn).not.toBeNull();
    expect(settingsBtn.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('#settings-submenu')).toBeNull();

    // Direct navigation to Security & Privacy (AC-03) auto-expands Settings and highlights Security & Privacy
    await router.navigateByUrl('/student/account-settings?screen=AC-03');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(settingsBtn.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('.proto-screen-selector')).toBeNull();
    expect(root.querySelector('#settings-submenu a.active')?.textContent?.trim()).toBe('Security & Privacy');
    expect(root.querySelector('#settings-submenu a.active')?.getAttribute('aria-current')).toBe('page');

    // Edit Security form, collapse & re-expand Settings -> form values stay intact
    const pwdInput = root.querySelector<HTMLInputElement>('input[name="currentPassword"]')!;
    pwdInput.value = 'OldPass!123';
    pwdInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    settingsBtn.click();
    harness.detectChanges();
    expect(settingsBtn.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector<HTMLInputElement>('input[name="currentPassword"]')?.value).toBe('OldPass!123');

    settingsBtn.click();
    harness.detectChanges();
    expect(settingsBtn.getAttribute('aria-expanded')).toBe('true');

    // Click all 4 child links and verify URL + active highlight
    const settingsLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('#settings-submenu a.nav-subitem'));
    expect(settingsLinks.map((a) => a.textContent?.trim())).toEqual([
      'Account Settings',
      'Language & Accessibility',
      'Security & Privacy',
      'Account Closure',
    ]);

    settingsLinks[0].click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toContain('screen=AC-01');
    expect(root.querySelector('#settings-submenu a.active')?.textContent?.trim()).toBe('Account Settings');

    settingsLinks[1].click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toContain('screen=AC-02');
    expect(root.querySelector('#settings-submenu a.active')?.textContent?.trim()).toBe('Language & Accessibility');

    settingsLinks[3].click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toContain('screen=AC-04');
    expect(root.querySelector('#settings-submenu a.active')?.textContent?.trim()).toBe('Account Closure');

    // Direct navigation to /student/account-settings without queryParam defaults to Account Settings
    await router.navigateByUrl('/student/account-settings');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(root.querySelector('#settings-submenu a.active')?.textContent?.trim()).toBe('Account Settings');

    // Sinhala & Tamil translations update Settings labels
    transloco.setActiveLang('si');
    harness.detectChanges();
    expect(settingsBtn.textContent).toContain('සැකසුම්');
    expect(root.querySelector('#settings-submenu')?.textContent).toContain('ගිණුම වසා දැමීම');

    transloco.setActiveLang('ta');
    harness.detectChanges();
    expect(settingsBtn.textContent).toContain('அமைப்புகள்');
    expect(root.querySelector('#settings-submenu')?.textContent).toContain('கணக்கு மூடல்');
  });

  it('expands Learning Resources collapsible group and highlights active child routes', async () => {
    configureTestingModule();
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create('/student/resources');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.fixture.nativeElement as HTMLElement;
    const resourcesSubmenu = root.querySelector('#submenu-learning-resources');
    expect(resourcesSubmenu).not.toBeNull();
    expect(resourcesSubmenu?.querySelector('a.active')?.textContent?.trim()).toBe('Sri Lankan A/L Resource Books');

    await router.navigateByUrl('/student/materials');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(root.querySelector('#submenu-learning-resources a.active')?.textContent?.trim()).toBe('Class Study Materials');
  });
});
