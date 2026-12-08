import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ApiClient } from '@ur/api/http/api-client.service';
import { ViewportScroller } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';

export type AiScreen = 'AI-01' | 'AI-02' | 'AI-03' | 'AI-04';
export type TranscriptStatus = 'All Lessons' | 'Ready' | 'Processing' | 'Unavailable';
export type StudyNoteTab = 'தமிழ்' | 'English' | 'Key ideas';
export type AiIssueCategory =
  | 'Incorrect explanation'
  | 'Tamil transcription error'
  | 'Missing important content';

interface ChatTurn {
  role: 'assistant' | 'student';
  text: string;
  demoTag?: boolean;
}

@Component({
  selector: 'ur-student-ai-assistant',
  standalone: true,
  host: { '[class.study-library-notes]': "fromStudyLibrary() && screen() === 'AI-02'" },
  imports: [FormsModule, RouterLink, TranslocoPipe],
  template: `
    <div class="ai-page">
      <div class="top-row">
        <div class="a-kicker">AI LEARNING ASSISTANT · {{ screen() }}</div>
        <div class="screen-tabs" role="tablist" aria-label="AI Learning Assistant views">
          <button
            type="button"
            role="tab"
            [class.active]="screen() === 'AI-03'"
            [attr.aria-selected]="screen() === 'AI-03'"
            (click)="screen.set('AI-03')"
          >
            AI-03 Ask AI
          </button>
          <button
            type="button"
            role="tab"
            [class.active]="screen() === 'AI-01'"
            [attr.aria-selected]="screen() === 'AI-01'"
            (click)="screen.set('AI-01')"
          >
            AI-01 Class Transcripts
          </button>
          <button
            type="button"
            role="tab"
            [class.active]="screen() === 'AI-02'"
            [attr.aria-selected]="screen() === 'AI-02'"
            (click)="screen.set('AI-02')"
          >
            AI-02 Study Notes
          </button>
          <button
            type="button"
            role="tab"
            [class.active]="screen() === 'AI-04'"
            [attr.aria-selected]="screen() === 'AI-04'"
            (click)="screen.set('AI-04')"
          >
            AI-04 Report Issue
          </button>
        </div>
      </div>

      @switch (screen()) {
        @case ('AI-01') {
          <section class="hero-banner">
            <div>
              <h1>Class transcripts</h1>
              <p>Review the status of authorized class audio transcripts and revision summaries.</p>
            </div>
            <span class="hero-badge" aria-hidden="true">AI · AUDIO</span>
          </section>

          <button type="button" class="revision-banner" (click)="screen.set('AI-02')">
            <span class="rev-icon" aria-hidden="true">✦</span>
            <div class="rev-copy">
              <strong>Tamil AI revision</strong>
              <small>Authorized class audio → Transcript → Teacher review</small>
            </div>
            <span aria-hidden="true">→</span>
          </button>

          <div class="list-header">
            <h2>Lessons</h2>
            <select
              aria-label="Filter lessons by status"
              [ngModel]="transcriptFilter()"
              (ngModelChange)="transcriptFilter.set($event)"
            >
              <option value="All Lessons">All Lessons</option>
              <option value="Ready">Ready</option>
              <option value="Processing">Processing</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>

          <div class="lesson-stack">
            @for (lesson of filteredLessons(); track lesson.name) {
              @if (lesson.status === 'Ready') {
                <button type="button" class="lesson-card clickable" (click)="screen.set('AI-02')">
                  <div class="lesson-copy">
                    <strong>{{ lesson.name }}</strong>
                    <small>Grade {{ grade() }} · Combined Mathematics</small>
                  </div>
                  <span class="status-pill ready">✓ {{ lesson.label }}</span>
                </button>
              } @else {
                <div class="lesson-card">
                  <div class="lesson-copy">
                    <strong>{{ lesson.name }}</strong>
                    <small>Grade {{ grade() }} · Combined Mathematics</small>
                  </div>
                  <span class="status-pill" [class.processing]="lesson.status === 'Processing'">
                    {{ lesson.label }}
                  </span>
                </div>
              }
            }
          </div>
        }

        @case ('AI-02') {
          @if (fromStudyLibrary()) {
            <a class="btn secondary" routerLink="/student/materials">{{ 'materials.backToLibrary' | transloco }}</a>
          }
          <section class="hero-banner">
            <div>
              <h1>Tamil revision notes</h1>
              <p>Lesson: Quadratic equations · Grade {{ grade() }}</p>
            </div>
            <span class="hero-badge" aria-hidden="true">AI NOTES</span>
          </section>

          <div class="info-banner" role="note">
            <span aria-hidden="true">ℹ</span>
            <span>
              AI-assisted study notes · Teacher review and correction status must be verified before publication.
            </span>
          </div>

          <div class="note-tabs" role="tablist" aria-label="Study note language and view">
            @for (tab of noteTabs; track tab) {
              <button
                type="button"
                role="tab"
                [class.active]="noteTab() === tab"
                [attr.aria-selected]="noteTab() === tab"
                (click)="noteTab.set(tab)"
              >
                {{ tab }}
              </button>
            }
          </div>

          <section class="note-card" role="tabpanel" [attr.aria-label]="noteTab()">
            <span class="demo-chip">✦ AI GENERATED · DEMO TEXT</span>

            @if (noteTab() === 'தமிழ்') {
              <h2 lang="ta">இருபடி சமன்பாடுகள்</h2>
              <p class="tamil-body" lang="ta">
                இருபடி சமன்பாட்டின் பொதுவான வடிவம்
                <strong lang="en" dir="ltr">ax² + bx + c = 0</strong> ஆகும். இங்கே a ≠ 0.
                தன்மைகாட்டி <strong lang="en" dir="ltr">Δ = b² − 4ac</strong> மூலம் மெய் மூலங்களின்
                தன்மையை அறியலாம்.
              </p>
              <hr />
              <h3>Key concepts</h3>
              <ul>
                <li>Identify coefficients a, b, and c accurately with their signs.</li>
                <li>Simplify common factors before substituting into the quadratic formula.</li>
                <li>Verify roots back in the original equation.</li>
              </ul>
            } @else if (noteTab() === 'Key ideas') {
              <h2>Key concepts — Quadratic equations</h2>
              <ul>
                <li>Standard form: <strong>ax² + bx + c = 0</strong> where a ≠ 0.</li>
                <li>Discriminant <strong>b² − 4ac &gt; 0</strong> gives two distinct real roots.</li>
                <li>Sum of roots <strong>α + β = −b/a</strong> and product <strong>αβ = c/a</strong>.</li>
              </ul>
            } @else {
              <h2>English notes preview</h2>
              <p class="muted">
                A quadratic equation in one variable has the form <strong>ax² + bx + c = 0</strong> (a ≠ 0).
                Always check the discriminant <strong>b² − 4ac</strong> before factoring or completing the square.
              </p>
            }
          </section>

          <div class="actions-row">
            <button type="button" class="btn secondary" (click)="screen.set('AI-03')">
              ✦ Ask AI
            </button>
            <button type="button" class="btn" (click)="screen.set('AI-04')">
              ⚠ Report issue
            </button>
          </div>
        }

        @case ('AI-03') {
          <section class="hero-banner ask-hero">
            <div>
              <h1>Ask your learning assistant</h1>
              <p>Get curriculum-focused A/L explanations and step-by-step concept guidance.</p>
            </div>
          </section>

          <section class="chat-log" role="log" aria-label="AI conversation" aria-live="polite" [attr.aria-busy]="sending()">
            @for (turn of chatTurns(); track $index) {
              <div class="chat-row" [class.student]="turn.role === 'student'">
                @if (turn.role === 'assistant') {
                  <span class="chat-avatar ai" aria-hidden="true">✦</span>
                }
                <div class="chat-bubble">
                  @if (turn.role === 'assistant') {
                    <strong class="bubble-author">UR GURU AI</strong>
                  }
                  <p>{{ turn.text }}</p>
                </div>
                @if (turn.role === 'student') {
                  <span class="chat-avatar me" aria-hidden="true">{{ initials() }}</span>
                }
              </div>
            } @empty {
              <p>Ask an A/L study question in Tamil, Sinhala or English to start your chat.</p>
            }
            @if (sending()) {
              <p role="status">Thinking…</p>
            }
          </section>

          <div class="info-banner" role="note">
            <span aria-hidden="true">ℹ</span>
            <span>AI explanations may be incorrect. Verify important exam steps with your teacher.</span>
          </div>

          <form class="composer-row" (ngSubmit)="sendQuestion()">
            <input
              type="text"
              name="questionDraft"
              aria-label="Ask a question about your class"
              placeholder="Ask a question about your A/L class…"
              [(ngModel)]="questionDraft"
              maxlength="2000"
              [disabled]="sending()"
              (ngModelChange)="chatError.set('')"
            />
            <button type="submit" class="btn" [disabled]="sending() || !questionDraft.trim()">{{ sending() ? 'Thinking…' : 'Send →' }}</button>
            <button type="button" class="btn secondary" [disabled]="sending()" (click)="newChat()">New chat</button>
          </form>

          @if (chatError()) {
            <p class="error-text" role="alert">{{ chatError() }}</p>
          }

          <p class="usage-note">
            General A/L study help · Class notes and transcripts are not connected. Chat clears when you leave this page. Avoid sharing personal details.
          </p>
        }

        @case ('AI-04') {
          <section class="hero-banner">
            <div>
              <h1>Report an AI content issue</h1>
              <p>Help your teacher or moderator correct unclear or inaccurate AI study notes.</p>
            </div>
            <span class="hero-badge" aria-hidden="true">AI QA</span>
          </section>

          <section class="card">
            <h2>Issue category</h2>
            <div class="radio-stack" role="radiogroup" aria-label="Issue category">
              @for (cat of issueCategories; track cat.name) {
                <button
                  type="button"
                  role="radio"
                  class="radio-card"
                  [class.selected]="issueCategory() === cat.name"
                  [attr.aria-checked]="issueCategory() === cat.name"
                  (click)="issueCategory.set(cat.name)"
                >
                  <span class="radio-dot" aria-hidden="true"></span>
                  <div>
                    <strong>{{ cat.name }}</strong>
                    @if (cat.desc) {
                      <small>{{ cat.desc }}</small>
                    }
                  </div>
                </button>
              }
            </div>

            <div class="field-block">
              <label for="aiIssueDesc">Describe the issue <span class="req">*</span></label>
              <textarea
                id="aiIssueDesc"
                rows="4"
                placeholder="What should be corrected?"
                [(ngModel)]="issueDescription"
                (ngModelChange)="issueError.set('')"
              ></textarea>
            </div>

            @if (issueError()) {
              <p class="error-text" role="alert">{{ issueError() }}</p>
            }

            <div class="workflow-box">
              <strong>Review workflow</strong>
              <p>
                Reports are routed to an authorized teacher or moderator, with correction status tracked under Support.
              </p>
            </div>

            <div class="actions-row">
              <button type="button" class="btn secondary" (click)="screen.set('AI-02')">
                ← Back to notes
              </button>
              <button type="button" class="btn" (click)="submitAiIssue()">
                Submit issue report →
              </button>
            </div>
          </section>
        }
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .ai-page {
      max-width: 1120px;
      margin: 0 auto;
      padding: 28px clamp(16px, 4vw, 36px) 48px;
      display: grid;
      gap: 16px;
      color: #0e1d44;
    }
    .top-row, .list-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .a-kicker {
      font-size: 0.74rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #465b83;
    }
    .screen-tabs, .note-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .screen-tabs button, .note-tabs button {
      padding: 6px 13px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334a73;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
    }
    .screen-tabs button.active, .note-tabs button.active {
      background: #0d47ff;
      border-color: #0d47ff;
      color: #ffffff;
    }
    .screen-tabs button:focus-visible, .note-tabs button:focus-visible {
      outline: 2px solid #0d47ff;
      outline-offset: 2px;
    }
    .hero-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 22px 24px;
      border-radius: 20px;
      background: linear-gradient(125deg, #0b2d8a 0%, #1d4ed8 60%, #38bdf8 100%);
      color: #ffffff;
    }
    .hero-banner h1 {
      margin: 0 0 6px;
      font-size: clamp(1.35rem, 3vw, 1.9rem);
    }
    .hero-banner p {
      margin: 0;
      color: #e0f2fe;
      font-size: 0.92rem;
    }
    .ask-hero {
      position: relative;
      isolation: isolate;
      overflow: hidden;
      min-height: 156px;
      box-sizing: border-box;
      border-radius: 24px;
      padding: 22px clamp(18px, 3vw, 34px);
      background: linear-gradient(115deg, #0a2877 0%, #113daf 60%, #1260da 100%);

      > div {
        max-width: 68%;
      }

      h1 {
        font-size: clamp(1.55rem, 3vw, 2.25rem);
      }

      &::before {
        content: '';
        position: absolute;
        z-index: -1;
        inset: -23% -7% -26% auto;
        width: min(53%, 440px);
        background: url('/assets/ai-assistant/robot-with-book.png') right center / contain no-repeat;
        opacity: .78;
        pointer-events: none;
      }
    }
    @media (max-width: 640px) {
      .ask-hero {
        > div { max-width: 88%; }
        &::before { width: 72%; opacity: .28; }
      }
    }
    .hero-badge {
      padding: 8px 14px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.18);
      font-weight: 800;
      font-size: 0.82rem;
      white-space: nowrap;
    }
    .revision-banner {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 16px 18px;
      border-radius: 16px;
      border: 1px solid #bfdbfe;
      background: #eff6ff;
      color: #1e3a8a;
      text-align: left;
      font: inherit;
      cursor: pointer;
    }
    .rev-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: #2563eb;
      color: #ffffff;
      display: grid;
      place-items: center;
      font-weight: 800;
      flex-shrink: 0;
    }
    .rev-copy {
      flex: 1;
      display: grid;
      gap: 2px;
    }
    .rev-copy small {
      color: #3b5998;
    }
    .list-header h2 {
      margin: 0;
      font-size: 1.05rem;
    }
    .list-header select {
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid #c8daf0;
      background: #ffffff;
      font: inherit;
      font-size: 0.86rem;
    }
    .lesson-stack, .radio-stack {
      display: grid;
      gap: 10px;
    }
    .lesson-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 18px;
      border-radius: 14px;
      border: 1px solid #d6e4f8;
      background: #ffffff;
      text-align: left;
      font: inherit;
      color: inherit;
    }
    .lesson-card.clickable {
      cursor: pointer;
    }
    .lesson-card.clickable:hover {
      border-color: #60a5fa;
    }
    .lesson-copy {
      display: grid;
      gap: 3px;
    }
    .lesson-copy small {
      color: #526487;
    }
    .status-pill {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 700;
      background: #f1f5f9;
      color: #475569;
    }
    .status-pill.ready {
      background: #dcfce7;
      color: #15803d;
    }
    .status-pill.processing {
      background: #fef3c7;
      color: #92400e;
    }
    .info-banner {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 16px;
      border-radius: 12px;
      background: #eff6ff;
      border: 1px solid #cfe0fb;
      color: #1e3a8a;
      font-size: 0.85rem;
    }
    .note-card, .card, .chat-log {
      background: #ffffff;
      border: 1px solid #d6e4f8;
      border-radius: 16px;
      padding: 20px;
    }
    .demo-chip {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: #ede9fe;
      color: #5b21b6;
      font-size: 0.72rem;
      font-weight: 800;
      margin-bottom: 12px;
    }
    .tamil-body {
      line-height: 1.75;
      font-size: 0.96rem;
    }
    .note-card hr {
      border: 0;
      border-top: 1px solid #e2e8f0;
      margin: 14px 0;
    }
    .note-card ul {
      margin: 8px 0 0;
      padding-left: 18px;
      color: #334a73;
      line-height: 1.65;
    }
    .chat-log {
      display: grid;
      gap: 14px;
      padding: clamp(12px, 2.4vw, 24px);
      border: 1px solid #cbdcf6;
      border-radius: 20px;
      background: #ffffff;
      box-shadow: 0 8px 20px rgba(27, 84, 162, .08);
    }
    .chat-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }
    .chat-row.student {
      justify-content: flex-end;
    }
    .chat-avatar {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      font-size: 0.8rem;
      font-weight: 800;
      flex-shrink: 0;
    }
    .chat-avatar.ai {
      background: #dbeafe;
      color: #1d4ed8;
    }
    .chat-avatar.me {
      background: #e0e7ff;
      color: #3730a3;
    }
    .chat-bubble {
      max-width: min(80%, 660px);
      min-width: 0;
      padding: 12px 14px;
      border-radius: 14px;
      background: #f5f9ff;
      border: 1px solid #dbe8fb;
    }
    .chat-row.student .chat-bubble {
      background: #0d47ff;
      border-color: #0d47ff;
      color: #ffffff;
    }
    .bubble-author {
      display: block;
      font-size: 0.76rem;
      color: #1d4ed8;
      margin-bottom: 4px;
    }
    .chat-bubble p {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      margin: 0;
      font-size: 0.9rem;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
    .composer-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto;
      gap: 10px;
    }
    @media (max-width: 600px) {
      .composer-row { grid-template-columns: 1fr 1fr; }
      .composer-row input { grid-column: 1 / -1; }
    }
    .composer-row input, textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 11px 14px;
      border: 1px solid #c8daf0;
      border-radius: 12px;
      font: inherit;
      font-size: 0.92rem;
      background: #ffffff;
    }
    .radio-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid #d6e4f8;
      background: #f8fbff;
      text-align: left;
      font: inherit;
      cursor: pointer;
    }
    .radio-card.selected {
      border-color: #0d47ff;
      background: #eef4ff;
    }
    .radio-dot {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 2px solid #94a3b8;
      flex-shrink: 0;
    }
    .radio-card.selected .radio-dot {
      border-color: #0d47ff;
      background: radial-gradient(#0d47ff 45%, transparent 50%);
    }
    .radio-card small {
      display: block;
      color: #526487;
      margin-top: 2px;
    }
    .field-block {
      display: grid;
      gap: 6px;
      margin-top: 16px;
    }
    .field-block label {
      font-weight: 700;
      font-size: 0.88rem;
    }
    .req { color: #dc2626; }
    .workflow-box {
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      font-size: 0.85rem;
    }
    .workflow-box p {
      margin: 4px 0 0;
      color: #526487;
    }
    .actions-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 16px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 10px 18px;
      border-radius: 12px;
      border: 1px solid transparent;
      background: #0d47ff;
      color: #ffffff;
      font-weight: 700;
      font-size: 0.9rem;
      cursor: pointer;
    }
    .btn.secondary {
      background: #ffffff;
      border-color: #bfd5f6;
      color: #164cce;
    }
    .error-text {
      margin: 6px 0 0;
      color: #b91c1c;
      font-size: 0.84rem;
      font-weight: 600;
    }
    .usage-note, .muted {
      margin: 0;
      color: #526487;
      font-size: 0.82rem;
    }
  `],
})
export class AiAssistantPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly api = inject(ApiClient);
  private readonly destroyRef = inject(DestroyRef);
  readonly sending = signal(false);

  readonly screen = signal<AiScreen>('AI-03');
  readonly fromStudyLibrary = signal(false);
  private readonly viewportScroller = inject(ViewportScroller);
  readonly transcriptFilter = signal<TranscriptStatus>('All Lessons');
  readonly noteTabs: StudyNoteTab[] = ['தமிழ்', 'English', 'Key ideas'];
  readonly noteTab = signal<StudyNoteTab>('தமிழ்');

  readonly lessons = [
    { name: 'Quadratic equations', status: 'Ready' as const, label: 'Ready · Sample' },
    { name: 'Factorization & polynomials', status: 'Processing' as const, label: 'Processing' },
    { name: 'Linear equations', status: 'Unavailable' as const, label: 'Unavailable' },
  ];

  readonly filteredLessons = computed(() => {
    const flt = this.transcriptFilter();
    return flt === 'All Lessons' ? this.lessons : this.lessons.filter((l) => l.status === flt);
  });

  readonly chatTurns = signal<ChatTurn[]>([]);

  questionDraft = '';
  readonly chatError = signal<string>('');

  readonly issueCategories: { name: AiIssueCategory; desc: string }[] = [
    { name: 'Incorrect explanation', desc: 'Fact, step, or calculation is wrong' },
    { name: 'Tamil transcription error', desc: 'Terminology or script mistake in transcript' },
    { name: 'Missing important content', desc: 'Key theorem or syllabus note was omitted' },
  ];
  readonly issueCategory = signal<AiIssueCategory>('Incorrect explanation');
  issueDescription = '';
  readonly issueError = signal<string>('');

  readonly grade = computed(() => this.session.current()?.user?.grade ?? 12);
  readonly initials = computed(() => {
    const full = this.session.current()?.user?.fullName?.trim();
    return full ? full.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase() : 'ST';
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen');
      this.fromStudyLibrary.set(params.get('from') === 'study-library');
      if (sc === 'AI-01' || sc === 'AI-02' || sc === 'AI-03' || sc === 'AI-04') {
        this.screen.set(sc);
      }
      if (sc === 'AI-02' && this.fromStudyLibrary()) {
        this.viewportScroller.scrollToPosition([0, 0]);
      }
    });
  }

  sendQuestion(): void {
    if (this.sending()) return;
    const q = this.questionDraft.trim();
    if (!q) {
      this.chatError.set('Type a question before sending.');
      return;
    }
    if (q.length > 2000) {
      this.chatError.set('Keep your question within 2000 characters.');
      return;
    }
    // Keep complete recent turns within the server's context budget.
    let history = this.chatTurns().slice(-18);
    while (history.reduce((size, turn) => size + turn.text.length, q.length) > 16000) {
      history = history.slice(2);
    }
    const messages = [...history, { role: 'student' as const, text: q }];
    const previousTurns = this.chatTurns();
    this.chatTurns.set([...previousTurns, { role: 'student', text: q }]);
    this.questionDraft = '';
    this.chatError.set('');
    this.sending.set(true);
    this.api.post<{ reply: string }>('/ai/chat', { messages })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.sending.set(false)))
      .subscribe({
        next: ({ reply }) => this.chatTurns.update(turns => [...turns, { role: 'assistant', text: reply }]),
        error: (err) => {
          this.chatTurns.set(previousTurns);
          this.questionDraft = q;
          this.chatError.set(err.error?.error ?? (err.status === 429
            ? 'Chat usage limit reached. Please try again later.'
            : err.status === 401 ? 'Please sign in again to use AI chat.'
            : err.status === 403 ? 'AI chat requires an active student account.'
            : 'Could not get an AI response. Please try again.'));
        },
      });
  }

  newChat(): void {
    if (this.sending()) return;
    this.chatTurns.set([]);
    this.questionDraft = '';
    this.chatError.set('');
  }

  submitAiIssue(): void {
    if (this.issueDescription.trim().length < 10) {
      this.issueError.set('Please describe the issue (at least 10 characters).');
      return;
    }
    this.issueError.set('');
    void this.router.navigate(['/student/support'], { queryParams: { screen: 'SP-03' } });
  }
}
