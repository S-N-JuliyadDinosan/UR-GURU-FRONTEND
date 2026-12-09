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

  it('renders AI Learning Assistant as a direct link without a dropdown and navigates to Ask AI', async () => {
    configureTestingModule();
    const router = TestBed.inject(Router);
    const transloco = TestBed.inject(TranslocoService);
    const harness = await RouterTestingHarness.create('/student/dashboard');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.routeNativeElement!;
    expect(root.querySelector('button[aria-controls="ai-assistant-submenu"]')).toBeNull();
    expect(root.querySelector('#ai-assistant-submenu')).toBeNull();

    const aiLink = root.querySelector<HTMLAnchorElement>('a[href="/student/ai-assistant"]')!;
    expect(aiLink).not.toBeNull();
    expect(aiLink.textContent).toContain('AI Learning Assistant');

    const shell = harness.fixture.debugElement.query(By.directive(TestStudentShellComponent))
      .componentInstance as TestStudentShellComponent;
    shell.mobileOpen = true;
    harness.detectChanges();

    aiLink.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toBe('/student/ai-assistant');
    expect(aiLink.classList.contains('active')).toBe(true);
    expect(root.querySelector('ur-student-ai-assistant h1')?.textContent).toContain('Ask your learning assistant');
    expect(shell.mobileClosedCount).toBe(1);

    transloco.setActiveLang('ta');
    harness.detectChanges();
    expect(aiLink.textContent).toContain('AI கற்றல் உதவியாளர்');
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
