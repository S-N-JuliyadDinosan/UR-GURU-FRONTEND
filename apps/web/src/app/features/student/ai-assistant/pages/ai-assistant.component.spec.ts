import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { describe, expect, it } from 'vitest';
import english from '../../../../../../public/i18n/en.json';
import { AiAssistantPageComponent } from './ai-assistant.component';

describe('AiAssistantPageComponent (Ask AI AI-03)', () => {
  async function setup(url = '/student/ai-assistant?screen=AI-03') {
    TestBed.configureTestingModule({
      imports: [
        AiAssistantPageComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: english },
          preloadLangs: true,
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/ai-assistant', component: AiAssistantPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: {
            current: () => ({ accessToken: 'tok', role: 'student', user: { fullName: 'Nethmi Silva', grade: 12 } }),
            previewRole: () => null,
          },
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    harness.detectChanges();
    return { http, harness, component: harness.routeDebugElement?.componentInstance as AiAssistantPageComponent };
  }

  it('shows compact banner, 4 clickable starter cards, fills & focuses composer, sends, recovers error, and resets on New chat', async () => {
    const { http, harness, component } = await setup();
    const el: HTMLElement = harness.fixture.nativeElement;

    expect(el.textContent).toContain('Ask your learning assistant');
    expect(el.textContent).toContain('Work through A/L concepts in Tamil, Sinhala, or English.');
    expect(el.textContent).toContain('Start with a subject');
    expect(el.textContent).toContain('AI can make mistakes. Check important exam steps with your teacher.');
    expect(el.querySelector('.new-chat-btn')).toBeNull();

    const cards = Array.from(el.querySelectorAll<HTMLButtonElement>('.starter-card'));
    expect(cards.length).toBe(4);
    expect(cards.map((c) => c.querySelector('.starter-subject')?.textContent?.trim())).toEqual([
      'Biology',
      'Chemistry',
      'Combined Mathematics',
      'Physics',
    ]);

    // Click Physics starter card -> populates composer and lets user edit before Send
    cards[3].click();
    harness.detectChanges();
    const textarea = el.querySelector<HTMLTextAreaElement>('textarea[name="questionDraft"]')!;
    expect(component.questionDraft).toBe('Explain Lenz’s law using a magnet and a coil.');
    expect(el.querySelector('.starter-section')).not.toBeNull();

    // Edit question and submit
    component.questionDraft = `${component.questionDraft} Give a short example.`;
    harness.detectChanges();
    el.querySelector<HTMLButtonElement>('.send-btn')!.click();
    harness.detectChanges();

    const req1 = http.expectOne('/api/v1/ai/chat');
    expect(req1.request.body.messages).toEqual([
      { role: 'student', text: 'Explain Lenz’s law using a magnet and a coil. Give a short example.' },
    ]);
    req1.flush({ reply: 'Lenz’s law states the induced current opposes the change in magnetic flux.' });
    harness.detectChanges();

    expect(el.querySelector('.starter-section')).toBeNull();
    expect(el.querySelector('.chat-log')?.textContent).toContain('Lenz’s law states');

    // Follow-up error recovery preserves draft
    component.questionDraft = 'What about Faraday’s law?';
    harness.detectChanges();
    el.querySelector<HTMLButtonElement>('.send-btn')!.click();
    harness.detectChanges();

    const req2 = http.expectOne('/api/v1/ai/chat');
    req2.flush({ error: 'Rate limit reached' }, { status: 429, statusText: 'Too Many Requests' });
    harness.detectChanges();
    expect(component.questionDraft).toBe('What about Faraday’s law?');
    expect(el.querySelector('.error-text')?.textContent).toContain('Rate limit reached');

    // New chat restores starter cards
    el.querySelector<HTMLButtonElement>('.new-chat-btn')!.click();
    harness.detectChanges();
    expect(el.querySelectorAll('.starter-card').length).toBe(4);
    expect(component.questionDraft).toBe('');
    http.verify();
  });

  it('renders Markdown formatting safely, preserves scientific notation & Tamil/Sinhala, and neutralizes raw HTML & unsafe links', async () => {
    const { http, harness, component } = await setup();
    const el: HTMLElement = harness.fixture.nativeElement;

    const studentPrompt = 'Explain how DNA replication works, step by step. **keep literal**';
    component.questionDraft = studentPrompt;
    harness.detectChanges();
    el.querySelector<HTMLButtonElement>('.send-btn')!.click();
    harness.detectChanges();

    const markdownReply = [
      '### **Step 1: Initiation and Unwinding**',
      '',
      '---',
      '',
      '* **Target site:** Replication begins at the **origin of replication**.',
      '* **Chemistry & Notation:** Cu²⁺ + H₂O, 6.022 × 10²³ mol⁻¹, and `a < b && c > d`.',
      '* **Languages:** தமிழ் · සිංහල · English.',
      '* **Safety check:** <script>alert(1)</script> [unsafe](javascript:alert(1)) [NIE](https://nie.lk).',
    ].join('\n');

    http.expectOne('/api/v1/ai/chat').flush({ reply: markdownReply });
    harness.detectChanges();

    // Student bubble remains escaped plain text
    const studentText = el.querySelector('.chat-row.student .student-text')?.textContent ?? '';
    expect(studentText).toContain('**keep literal**');

    // Assistant bubble renders formatted HTML without raw ### or ** markers
    const mdBody = el.querySelector('.md-body')!;
    expect(mdBody.querySelector('h3')?.textContent?.trim()).toBe('Step 1: Initiation and Unwinding');
    expect(mdBody.querySelector('hr')).not.toBeNull();
    expect(mdBody.querySelectorAll('ul li').length).toBe(4);
    expect(mdBody.textContent).not.toContain('###');
    expect(mdBody.textContent).not.toContain('**Target site:**');
    expect(mdBody.textContent).toContain('Cu²⁺ + H₂O, 6.022 × 10²³ mol⁻¹');
    expect(mdBody.textContent).toContain('a < b && c > d');
    expect(mdBody.textContent).toContain('தமிழ் · සිංහල · English');

    // Raw HTML & javascript: links are neutralized
    expect(mdBody.querySelector('script')).toBeNull();
    const anchors = Array.from(mdBody.querySelectorAll('a'));
    expect(anchors.length).toBe(1);
    expect(anchors[0].getAttribute('href')).toBe('https://nie.lk');

    // Follow-up preserves original unformatted reply in API context
    component.questionDraft = 'What happens in Step 2?';
    harness.detectChanges();
    el.querySelector<HTMLButtonElement>('.send-btn')!.click();
    harness.detectChanges();

    const followUp = http.expectOne('/api/v1/ai/chat');
    expect(followUp.request.body.messages[1].text).toBe(markdownReply);
    followUp.flush({ reply: 'DNA polymerase synthesizes the new strand.' });
    http.verify();
  });

  it('renders Lenz’s law reply with readable Unicode equations, numbered steps, and no raw Markdown syntax', async () => {
    const { http, harness } = await setup();
    const el: HTMLElement = harness.fixture.nativeElement;

    const physicsCard = el.querySelectorAll<HTMLButtonElement>('.starter-card')[3];
    physicsCard.click();
    harness.detectChanges();
    el.querySelector<HTMLButtonElement>('.send-btn')!.click();
    harness.detectChanges();

    const lenzReply = [
      '**Lenz’s law** states that the direction of an induced current always opposes the change in magnetic flux that produces it (`emf = −N × dΦ/dt`).',
      '',
      '1. **Magnet approaching the coil:** Magnetic flux increases, so the coil induces a pole that repels the approaching magnet.',
      '2. **Magnet moving away:** Magnetic flux decreases, so the coil induces an opposite pole that attracts the receding magnet.',
      '3. **Magnet held stationary:** Flux does not change (`dΦ/dt = 0`), so no emf or current is induced.',
    ].join('\n');

    http.expectOne('/api/v1/ai/chat').flush({ reply: lenzReply });
    harness.detectChanges();

    const mdBody = el.querySelector('.md-body')!;
    expect(mdBody.querySelectorAll('ol li').length).toBe(3);
    expect(mdBody.textContent).toContain('emf = −N × dΦ/dt');
    expect(mdBody.textContent).toContain('Magnet held stationary');
    expect(mdBody.textContent).not.toContain('**');
    expect(mdBody.textContent).not.toContain('###');
    http.verify();
  });
});
