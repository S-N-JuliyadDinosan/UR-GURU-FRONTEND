import { Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ApiClient } from '@ur/api/http/api-client.service';
import { FormsModule } from '@angular/forms';
import { SessionService } from '@ur/core/auth/session.service';
import { renderAssistantMarkdown } from '../markdown-renderer';

interface ChatTurn {
  role: 'assistant' | 'student';
  text: string;
}

interface StarterSubjectCard {
  subject: string;
  prompt: string;
  tone: 'bio' | 'chem' | 'math' | 'phys';
  glyph: string;
}

@Component({
  selector: 'ur-student-ai-assistant',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="ai-page">
      <div class="top-row">
        <div class="a-kicker">AI LEARNING ASSISTANT</div>
      </div>

      <section class="hero-banner ask-hero">
        <div>
          <h1>Ask your learning assistant</h1>
          <p>Work through A/L concepts in Tamil, Sinhala, or English.</p>
        </div>
      </section>

      @if (chatTurns().length === 0 && !sending()) {
        <section class="starter-section" aria-label="Start with a subject">
          <h2 class="section-heading">Start with a subject</h2>
          <div class="starter-grid">
            @for (card of starterCards; track card.subject) {
              <button type="button" class="starter-card" (click)="selectStarter(card.prompt)">
                <div class="starter-card-top">
                  <span class="starter-icon" [class]="card.tone" aria-hidden="true">{{ card.glyph }}</span>
                  <span class="starter-arrow" aria-hidden="true">↗</span>
                </div>
                <strong class="starter-subject">{{ card.subject }}</strong>
                <p class="starter-prompt">{{ card.prompt }}</p>
              </button>
            }
          </div>
        </section>
      } @else {
        <section #chatLogContainer class="chat-log" role="log" aria-label="AI conversation" aria-live="polite" [attr.aria-busy]="sending()">
          @if (chatTurns().length > 0) {
            <div class="chat-log-header">
              <button type="button" class="btn secondary new-chat-btn" [disabled]="sending()" (click)="newChat()">
                <span aria-hidden="true">+</span>
                <span>New chat</span>
              </button>
            </div>
          }
          @for (turn of chatTurns(); track $index) {
            <div class="chat-row" [class.student]="turn.role === 'student'">
              @if (turn.role === 'assistant') {
                <span class="chat-avatar ai" aria-hidden="true">✦</span>
              }
              <div class="chat-bubble">
                @if (turn.role === 'assistant') {
                  <strong class="bubble-author">UR GURU AI</strong>
                  <div class="md-body" [innerHTML]="formatAssistantReply(turn.text)"></div>
                } @else {
                  <p class="student-text">{{ turn.text }}</p>
                }
              </div>
              @if (turn.role === 'student') {
                <span class="chat-avatar me" aria-hidden="true">{{ initials() }}</span>
              }
            </div>
          }
          @if (sending()) {
            <div class="chat-row thinking-row" role="status">
              <span class="chat-avatar ai" aria-hidden="true">✦</span>
              <div class="chat-bubble thinking-bubble">
                <strong class="bubble-author">UR GURU AI</strong>
                <p class="thinking-status">Thinking…</p>
              </div>
            </div>
          }
        </section>
      }

      <div class="composer-shell">
        <form class="composer-card" (ngSubmit)="sendQuestion()">
          <div class="composer-row">
            <textarea
              #askComposer
              rows="1"
              name="questionDraft"
              aria-label="Ask an A/L study question"
              placeholder="Ask an A/L study question..."
              [(ngModel)]="questionDraft"
              maxlength="2000"
              [disabled]="sending()"
              (ngModelChange)="chatError.set('')"
              (keydown)="onComposerKeydown($event)"
            ></textarea>
            <button type="submit" class="btn send-btn" [disabled]="sending() || !questionDraft.trim()">
              <span>{{ sending() ? 'Thinking…' : 'Send' }}</span>
              @if (!sending()) {
                <span aria-hidden="true">→</span>
              }
            </button>
          </div>
          <p class="composer-disclaimer">
            AI can make mistakes. Check important exam steps with your teacher.
          </p>
        </form>

        @if (chatError()) {
          <p class="error-text" role="alert">{{ chatError() }}</p>
        }

        <p class="usage-note">
          General A/L study help · Class notes and transcripts are not connected. Chat clears when you leave this page. Avoid sharing personal details.
        </p>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      background: transparent;
    }
    .ai-page {
      max-width: 1120px;
      margin: 0 auto;
      padding: 20px clamp(16px, 4vw, 36px) 80px;
      display: grid;
      gap: 16px;
      color: #0e1d44;
      background: transparent;
    }
    .top-row {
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
    .hero-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      color: #ffffff;
    }
    .hero-banner h1 {
      margin: 0 0 6px;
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
      min-height: 122px;
      box-sizing: border-box;
      border-radius: 20px;
      padding: 18px clamp(18px, 3vw, 30px);
      background: linear-gradient(115deg, #0a2877 0%, #113daf 60%, #1260da 100%);

      > div {
        max-width: 68%;
      }

      h1 {
        font-size: clamp(1.45rem, 2.8vw, 2.05rem);
      }

      &::before {
        content: '';
        position: absolute;
        z-index: -1;
        inset: -20% -5% -24% auto;
        width: min(46%, 380px);
        background: url('/assets/ai-assistant/robot-with-book.png') right center / contain no-repeat;
        opacity: .78;
        pointer-events: none;
      }
    }
    @media (max-width: 640px) {
      .ask-hero {
        min-height: 108px;
        > div { max-width: 88%; }
        &::before { width: 68%; opacity: .28; }
      }
    }
    .new-chat-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: auto;
      min-height: 36px;
      padding: 6px 14px;
      font-size: 0.84rem;
    }
    .chat-log-header {
      display: flex;
      justify-content: flex-end;
    }
    .starter-section {
      display: grid;
      gap: 12px;
    }
    .section-heading {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
      color: #0e1d44;
    }
    .starter-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }
    .starter-card {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      padding: 16px;
      border-radius: 16px;
      border: 1px solid #dbe8fb;
      background: #ffffff;
      color: #0e1d44;
      text-align: left;
      font: inherit;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(15, 35, 84, 0.04);
      transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
    }
    .starter-card:hover {
      border-color: #93c5fd;
      box-shadow: 0 8px 20px rgba(21, 94, 239, 0.09);
      transform: translateY(-1px);
    }
    .starter-card:focus-visible {
      outline: 2px solid #155eef;
      outline-offset: 2px;
    }
    .starter-card-top {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .starter-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .starter-icon.bio { background: #ecfdf3; color: #059669; }
    .starter-icon.chem { background: #f3e8ff; color: #7c3aed; }
    .starter-icon.math { background: #fef3c7; color: #d97706; }
    .starter-icon.phys { background: #eff6ff; color: #1d4ed8; }
    .starter-arrow {
      color: #64748b;
      flex-shrink: 0;
    }
    .starter-subject {
      font-size: 0.94rem;
      font-weight: 700;
      color: #0d2254;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }
    .starter-prompt {
      margin: 0;
      font-size: 0.84rem;
      color: #475569;
      line-height: 1.45;
      overflow-wrap: anywhere;
    }
    @media (max-width: 960px) {
      .starter-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 380px) {
      .starter-grid {
        grid-template-columns: 1fr;
      }
    }
    .chat-log {
      display: grid;
      gap: 12px;
      padding: clamp(14px, 2.2vw, 22px);
      border: 1px solid #cbdcf6;
      border-radius: 20px;
      background: #ffffff;
      box-shadow: 0 8px 20px rgba(27, 84, 162, .08);
      max-height: min(62vh, 600px);
      overflow-y: auto;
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
      max-width: min(84%, 740px);
      min-width: 0;
      padding: 13px 16px;
      border-radius: 16px;
      background: #f5f9ff;
      border: 1px solid #dbe8fb;
      color: #0e1d44;
    }
    .chat-row.student .chat-bubble {
      max-width: min(76%, 560px);
      background: #0d47ff;
      border-color: #0d47ff;
      color: #ffffff;
    }
    .bubble-author {
      display: block;
      font-size: 0.76rem;
      color: #1d4ed8;
      margin-bottom: 6px;
      letter-spacing: 0.02em;
    }
    .student-text {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.5;
    }
    .md-body {
      font-size: 0.93rem;
      line-height: 1.62;
      color: #0f172a;
      overflow-wrap: anywhere;
    }
    .md-body :first-child { margin-top: 0; }
    .md-body :last-child { margin-bottom: 0; }
    .md-body p { margin: 0 0 10px; }
    .md-body h1,
    .md-body h2,
    .md-body h3,
    .md-body h4 {
      margin: 14px 0 6px;
      font-weight: 700;
      color: #0d2254;
      line-height: 1.35;
    }
    .md-body h1 { font-size: 1.16rem; }
    .md-body h2 { font-size: 1.08rem; }
    .md-body h3 { font-size: 1rem; }
    .md-body h4 { font-size: 0.94rem; }
    .md-body ul,
    .md-body ol {
      margin: 6px 0 12px;
      padding-left: 22px;
    }
    .md-body li {
      margin-bottom: 5px;
    }
    .md-body strong {
      font-weight: 700;
      color: #0d2254;
    }
    .md-body blockquote {
      margin: 10px 0;
      padding: 8px 12px;
      border-left: 3px solid #155eef;
      background: #eff6ff;
      border-radius: 0 8px 8px 0;
      color: #1e3a8a;
    }
    .md-body hr {
      border: 0;
      border-top: 1px solid #cbdcf6;
      margin: 12px 0;
    }
    .md-body code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.85em;
      background: #e2e8f0;
      padding: 1px 5px;
      border-radius: 5px;
    }
    .md-body pre {
      margin: 10px 0;
      padding: 12px 14px;
      border-radius: 10px;
      background: #0f172a;
      color: #f8fafc;
      overflow-x: auto;
      max-width: 100%;
    }
    .md-body pre code {
      background: transparent;
      padding: 0;
      color: inherit;
    }
    .md-body .md-table-wrap {
      overflow-x: auto;
      max-width: 100%;
      margin: 10px 0;
    }
    .md-body table {
      border-collapse: collapse;
      width: 100%;
      font-size: 0.86rem;
    }
    .md-body th,
    .md-body td {
      border: 1px solid #cbd5e1;
      padding: 6px 10px;
      text-align: left;
    }
    .md-body th {
      background: #eff6ff;
      font-weight: 700;
      color: #0d2254;
    }
    .md-body a {
      color: #155eef;
      text-decoration: underline;
    }
    .thinking-bubble {
      background: #eff6ff;
      border-style: dashed;
    }
    .thinking-status {
      margin: 0;
      font-size: 0.88rem;
      color: #475569;
      font-weight: 600;
    }
    @media (max-width: 640px) {
      .chat-bubble,
      .chat-row.student .chat-bubble {
        max-width: 100%;
      }
    }
    .composer-shell {
      display: grid;
      gap: 8px;
    }
    .composer-card {
      background: #ffffff;
      border: 1px solid #cbdcf6;
      border-radius: 18px;
      padding: 12px 14px 10px;
      box-shadow: 0 6px 18px rgba(27, 84, 162, 0.06);
      display: grid;
      gap: 8px;
    }
    .composer-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 10px;
      align-items: end;
    }
    .composer-row textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 10px 12px;
      border: 1px solid #dbe8fb;
      border-radius: 12px;
      font: inherit;
      font-size: 0.92rem;
      line-height: 1.45;
      resize: vertical;
      min-height: 44px;
      max-height: 160px;
      background: #f8fbff;
      color: #0e1d44;
    }
    .composer-row textarea:focus {
      outline: 2px solid #155eef;
      outline-offset: 1px;
      background: #ffffff;
    }
    .send-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      padding: 10px 18px;
    }
    .composer-disclaimer {
      margin: 0;
      font-size: 0.78rem;
      color: #526487;
    }
    @media (max-width: 600px) {
      .composer-row {
        grid-template-columns: 1fr;
      }
      .send-btn {
        width: 100%;
      }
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
    .usage-note {
      margin: 0;
      color: #526487;
      font-size: 0.82rem;
    }
  `],
})
export class AiAssistantPageComponent {
  private readonly session = inject(SessionService);
  private readonly api = inject(ApiClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly sending = signal(false);
  readonly askComposer = viewChild<ElementRef<HTMLTextAreaElement>>('askComposer');
  readonly chatLogContainer = viewChild<ElementRef<HTMLElement>>('chatLogContainer');

  readonly starterCards: readonly StarterSubjectCard[] = [
    {
      subject: 'Biology',
      prompt: 'Explain how DNA replication works, step by step.',
      tone: 'bio',
      glyph: '🧬',
    },
    {
      subject: 'Chemistry',
      prompt: 'Explain electrophilic addition using ethene as the example.',
      tone: 'chem',
      glyph: '⚗️',
    },
    {
      subject: 'Combined Mathematics',
      prompt: 'Show me how to use integration by parts with a worked example.',
      tone: 'math',
      glyph: '∑',
    },
    {
      subject: 'Physics',
      prompt: 'Explain Lenz’s law using a magnet and a coil.',
      tone: 'phys',
      glyph: '🧲',
    },
  ];

  readonly chatTurns = signal<ChatTurn[]>([]);
  questionDraft = '';
  readonly chatError = signal<string>('');

  readonly initials = computed(() => {
    const full = this.session.current()?.user?.fullName?.trim();
    return full ? full.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase() : 'ST';
  });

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
    let history = this.chatTurns().slice(-18);
    while (history.reduce((size, turn) => size + turn.text.length, q.length) > 16000) {
      history = history.slice(2);
    }
    const messages = [...history, { role: 'student' as const, text: q }];
    const previousTurns = this.chatTurns();
    const shouldScroll = this.isChatNearBottom();
    this.chatTurns.set([...previousTurns, { role: 'student', text: q }]);
    this.questionDraft = '';
    this.chatError.set('');
    this.sending.set(true);
    if (shouldScroll) {
      this.scrollChatToBottom();
    }
    this.api.post<{ reply: string }>('/ai/chat', { messages })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.sending.set(false)))
      .subscribe({
        next: ({ reply }) => {
          const nearBottomAfterReply = this.isChatNearBottom();
          this.chatTurns.update(turns => [...turns, { role: 'assistant', text: reply }]);
          if (nearBottomAfterReply) {
            this.scrollChatToBottom();
          }
        },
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

  selectStarter(prompt: string): void {
    if (this.sending()) return;
    this.questionDraft = prompt;
    this.chatError.set('');
    const el = this.askComposer()?.nativeElement;
    if (el) {
      el.focus();
    }
  }

  onComposerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.sendQuestion();
    }
  }

  formatAssistantReply(markdown: string): string {
    return renderAssistantMarkdown(markdown);
  }

  private isChatNearBottom(): boolean {
    const el = this.chatLogContainer()?.nativeElement;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 96;
  }

  private scrollChatToBottom(): void {
    queueMicrotask(() => {
      const el = this.chatLogContainer()?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }

  newChat(): void {
    if (this.sending()) return;
    this.chatTurns.set([]);
    this.questionDraft = '';
    this.chatError.set('');
  }
}
