import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

export type ForumScreen = 'SF-01' | 'SF-02' | 'SF-03';
export type ForumFilter = 'All' | 'Unanswered' | 'Solved';

export interface ForumReply {
  author: string;
  body: string;
}

export interface ForumPost {
  id: string;
  subject: string;
  author: string;
  title: string;
  body: string;
  solved: boolean;
  mine?: boolean;
  replies: ForumReply[];
}

const FORUM_STORAGE_KEY = 'urguru-forum-v1';

const SEED_POSTS: ForumPost[] = [
  {
    id: 'f1',
    subject: 'Mathematics',
    author: 'Anonymous Owl',
    title: 'Why does the sign change when moving a term?',
    body: 'In 2x + 5 = 13, why do we subtract 5 on both sides? I can follow the steps but want to understand the reason.',
    solved: false,
    replies: [
      {
        author: 'Anonymous Fox',
        body: 'Think of an equation as a balanced scale. Subtracting 5 from both sides keeps it balanced: 2x + 5 − 5 = 13 − 5, so 2x = 8.',
      },
    ],
  },
  {
    id: 'f2',
    subject: 'Physics',
    author: 'Anonymous Panda',
    title: 'How are mass and weight different in A/L mechanics?',
    body: 'Could someone explain this with a simple example and SI units?',
    solved: true,
    replies: [
      {
        author: 'Anonymous Finch',
        body: 'Mass is the amount of matter, measured in kg. Weight is gravitational force (W = mg), measured in N. Your mass stays the same on the Moon, while weight changes.',
      },
    ],
  },
  {
    id: 'f3',
    subject: 'Chemistry',
    author: 'Anonymous Koala',
    title: 'How to quickly identify oxidation states in redox equations?',
    body: 'I get confused when oxygen is in peroxides versus normal oxides. Any quick rule to remember?',
    solved: false,
    replies: [],
  },
];

@Component({
  selector: 'ur-student-forum',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="forum-page">
      <div class="a-kicker">STUDENT COMMUNITY · {{ screen() }}</div>

      @switch (screen()) {
        @case ('SF-01') {
          <section class="forum-hero">
            <div>
              <span class="hero-kicker">STUDENT COMMUNITY</span>
              <h1>A little help.<br />A lot of possibilities.</h1>
              <p>Ask freely. Learn together. Your profile stays anonymous here.</p>
            </div>
            <button type="button" class="btn hero-cta" (click)="openCompose()">
              ＋ Ask a doubt
            </button>
          </section>

          <div class="forum-identity" role="note">
            <span class="identity-badge" aria-hidden="true">◈</span>
            <div>
              You’re <strong>Anonymous Turtle</strong>
              <small>No real names, profile photos or school details are shared.</small>
            </div>
          </div>

          <div class="forum-channels" role="group" aria-label="Subject channels">
            @for (ch of channels; track ch) {
              <button
                type="button"
                class="channel-chip"
                [class.active]="selectedChannel() === ch"
                [attr.aria-pressed]="selectedChannel() === ch"
                (click)="selectedChannel.set(ch)"
              >
                # {{ ch === 'All' ? 'all-subjects' : ch.toLowerCase() }}
              </button>
            }
          </div>

          <div class="toolbar-row">
            <label class="search-field">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                aria-label="Search student doubts"
                placeholder="Search doubts or topics…"
                [ngModel]="query()"
                (ngModelChange)="query.set($event)"
              />
            </label>

            <div class="forum-filters" role="group" aria-label="Filter doubts">
              @for (f of filters; track f) {
                <button
                  type="button"
                  class="filter-pill"
                  [class.active]="selectedFilter() === f"
                  [attr.aria-pressed]="selectedFilter() === f"
                  (click)="selectedFilter.set(f)"
                >
                  {{ f }}
                </button>
              }
            </div>
          </div>

          <div class="posts-list">
            @for (post of filteredPosts(); track post.id) {
              <button type="button" class="forum-card" (click)="openThread(post.id)">
                <div class="card-row">
                  <span class="forum-tag"># {{ post.subject }}</span>
                  <span class="status-pill" [class.solved]="post.solved">
                    {{ post.solved ? '✓ Solved' : 'Open doubt' }}
                  </span>
                </div>
                <h2>{{ post.title }}</h2>
                <p>{{ post.body }}</p>
                <div class="card-row footer-row">
                  <span class="author-meta">◈ {{ post.author }}{{ post.mine ? ' · You' : '' }}</span>
                  <span class="reply-count">
                    {{ post.replies.length }} {{ post.replies.length === 1 ? 'reply' : 'replies' }} →
                  </span>
                </div>
              </button>
            } @empty {
              <section class="empty-card">
                <h3>No doubts here yet</h3>
                <p>Try another search or start the conversation.</p>
                <button type="button" class="btn secondary" (click)="openCompose()">
                  Ask the first doubt
                </button>
              </section>
            }
          </div>

          <p class="safeguarding-note">
            Be kind, explain your reasoning, and keep personal contact details and school information private.
          </p>
        }

        @case ('SF-02') {
          <button type="button" class="back-btn" (click)="screen.set('SF-01')">
            ← All doubts
          </button>

          @if (activePost(); as post) {
            <article class="thread-card">
              <div class="card-row">
                <span class="forum-tag"># {{ post.subject }}</span>
                <span class="status-pill" [class.solved]="post.solved">
                  {{ post.solved ? '✓ Solved' : 'Open doubt' }}
                </span>
              </div>
              <h1 class="thread-title">{{ post.title }}</h1>
              <p class="author-meta">◈ {{ post.author }}{{ post.mine ? ' · You' : '' }}</p>
              <p class="thread-body">{{ post.body }}</p>

              @if (post.mine) {
                <button type="button" class="btn secondary small" (click)="toggleSolved(post.id)">
                  {{ post.solved ? 'Reopen doubt' : '✓ Mark as solved' }}
                </button>
              }
            </article>

            <div class="section-bar">
              <h2>Discussion</h2>
              <span>{{ post.replies.length }} {{ post.replies.length === 1 ? 'reply' : 'replies' }}</span>
            </div>

            <div class="replies-stack" aria-live="polite">
              @for (reply of post.replies; track $index) {
                <section class="reply-card">
                  <strong class="reply-author">◈ {{ reply.author }}</strong>
                  <p>{{ reply.body }}</p>
                </section>
              } @empty {
                <section class="reply-card muted">
                  <p>No replies yet. Know the answer? Help a fellow student.</p>
                </section>
              }
            </div>

            <form class="reply-form" (ngSubmit)="submitReply()">
              <label for="forumReply">Reply as Anonymous Turtle</label>
              <textarea
                id="forumReply"
                name="forumReply"
                rows="3"
                maxlength="3000"
                placeholder="Explain it in your own words…"
                [(ngModel)]="replyDraft"
                (ngModelChange)="replyError.set('')"
              ></textarea>
              @if (replyError()) {
                <p class="error-text" role="alert">{{ replyError() }}</p>
              } @else {
                <p class="hint-text">A thoughtful explanation goes a long way.</p>
              }
              <button type="submit" class="btn">Send anonymous reply ↑</button>
            </form>
          }
        }

        @case ('SF-03') {
          <button type="button" class="back-btn" (click)="screen.set('SF-01')">
            ← Back to forum
          </button>

          <header class="compose-header">
            <h1>Every question is welcome</h1>
            <p>Share what you’re stuck on. Another student may have just the explanation you need.</p>
          </header>

          <div class="forum-identity" role="note">
            <span class="identity-badge" aria-hidden="true">◈</span>
            <div>
              Posting as <strong>Anonymous Turtle</strong>
              <small>Your student profile is never shown in this forum.</small>
            </div>
          </div>

          <form class="compose-card" (ngSubmit)="submitPost()">
            <div class="field-group">
              <label for="forumSubject">Subject</label>
              <select id="forumSubject" name="forumSubject" [(ngModel)]="composeSubject">
                @for (subj of subjects; track subj) {
                  <option [value]="subj">{{ subj }}</option>
                }
              </select>
            </div>

            <div class="field-group">
              <label for="forumTitle">Your question <span class="req">*</span></label>
              <input
                id="forumTitle"
                name="forumTitle"
                type="text"
                maxlength="140"
                placeholder="What would you like to understand?"
                [(ngModel)]="composeTitle"
                (ngModelChange)="composeError.set('')"
              />
            </div>

            <div class="field-group">
              <label for="forumBody">A little more detail <span class="req">*</span></label>
              <textarea
                id="forumBody"
                name="forumBody"
                rows="5"
                maxlength="3000"
                placeholder="Include the problem and what you have tried…"
                [(ngModel)]="composeBody"
                (ngModelChange)="composeError.set('')"
              ></textarea>
            </div>

            <p class="hint-text">
              Please leave out names, phone numbers, social links, and school information.
            </p>

            @if (composeError()) {
              <p class="error-text" role="alert">{{ composeError() }}</p>
            }

            <div class="compose-actions">
              <button type="button" class="btn secondary" (click)="screen.set('SF-01')">
                Cancel
              </button>
              <button type="submit" class="btn">Post anonymously →</button>
            </div>
          </form>
        }
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
    .forum-page {
      max-width: 960px;
      margin: 0 auto;
      padding: 28px clamp(16px, 4vw, 36px) 48px;
      display: grid;
      gap: 16px;
      color: #0e1d44;
    }
    .a-kicker {
      font-size: 0.74rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #465b83;
    }
    .forum-hero {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 24px;
      border-radius: 20px;
      background: linear-gradient(125deg, #0d359d 0%, #2458dd 58%, #4b7bec 100%);
      color: #ffffff;
    }
    .hero-kicker {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.18);
      margin-bottom: 8px;
    }
    .forum-hero h1 {
      margin: 0 0 6px;
      font-size: clamp(1.45rem, 3vw, 2rem);
      line-height: 1.2;
    }
    .forum-hero p {
      margin: 0;
      color: #e2ecff;
      font-size: 0.92rem;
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
    .btn:hover {
      background: #1b42c4;
    }
    .btn.hero-cta {
      background: #ffffff;
      color: #0d359d;
    }
    .btn.hero-cta:hover {
      background: #eef4ff;
    }
    .btn.secondary {
      background: #ffffff;
      border-color: #bfd5f6;
      color: #164cce;
    }
    .btn.small {
      min-height: 36px;
      padding: 6px 12px;
      font-size: 0.82rem;
    }
    .forum-identity {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 14px;
      background: #eef5ff;
      border: 1px solid #cfe0fb;
      font-size: 0.88rem;
    }
    .identity-badge {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: #dbeafe;
      color: #1d4ed8;
      display: grid;
      place-items: center;
      font-weight: 800;
      flex-shrink: 0;
    }
    .forum-identity small {
      display: block;
      color: #526487;
      margin-top: 2px;
    }
    .forum-channels {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .channel-chip, .filter-pill {
      padding: 7px 14px;
      border-radius: 999px;
      border: 1px solid #d6e4f8;
      background: #ffffff;
      color: #334a73;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
    }
    .channel-chip.active, .filter-pill.active {
      background: #0d47ff;
      border-color: #0d47ff;
      color: #ffffff;
    }
    .toolbar-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
    }
    .search-field {
      flex: 1 1 260px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 14px;
      min-height: 44px;
      background: #ffffff;
      border: 1px solid #d6e4f8;
      border-radius: 12px;
    }
    .search-field input {
      border: 0;
      outline: 0;
      width: 100%;
      font: inherit;
      font-size: 0.9rem;
      background: transparent;
    }
    .forum-filters {
      display: flex;
      gap: 6px;
    }
    .posts-list {
      display: grid;
      gap: 12px;
    }
    .forum-card {
      width: 100%;
      text-align: left;
      padding: 18px;
      border-radius: 16px;
      border: 1px solid #d6e4f8;
      background: #ffffff;
      cursor: pointer;
      font: inherit;
      color: inherit;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .forum-card:hover {
      border-color: #60a5fa;
      box-shadow: 0 6px 18px rgba(13, 71, 255, 0.06);
    }
    .card-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .forum-tag {
      padding: 4px 10px;
      border-radius: 999px;
      background: #eaf2ff;
      color: #164cce;
      font-size: 0.76rem;
      font-weight: 700;
    }
    .status-pill {
      font-size: 0.76rem;
      font-weight: 700;
      color: #64748b;
    }
    .status-pill.solved {
      color: #15803d;
      background: #dcfce7;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .forum-card h2 {
      margin: 10px 0 6px;
      font-size: 1.05rem;
    }
    .forum-card p {
      margin: 0 0 12px;
      color: #465b83;
      font-size: 0.9rem;
      line-height: 1.5;
    }
    .footer-row {
      font-size: 0.8rem;
    }
    .author-meta {
      color: #526487;
      font-size: 0.82rem;
    }
    .reply-count {
      color: #0d47ff;
      font-weight: 700;
    }
    .empty-card, .thread-card, .reply-card, .reply-form, .compose-card {
      background: #ffffff;
      border: 1px solid #d6e4f8;
      border-radius: 16px;
      padding: 20px;
    }
    .empty-card {
      text-align: center;
    }
    .back-btn {
      justify-self: start;
      background: none;
      border: 0;
      padding: 4px 0;
      color: #164cce;
      font-weight: 700;
      font-size: 0.92rem;
      cursor: pointer;
    }
    .thread-title {
      margin: 12px 0 6px;
      font-size: clamp(1.25rem, 2.5vw, 1.6rem);
    }
    .thread-body {
      margin: 12px 0 14px;
      line-height: 1.6;
      color: #1e293b;
      white-space: pre-wrap;
    }
    .section-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.9rem;
      color: #465b83;
    }
    .section-bar h2 {
      margin: 0;
      font-size: 1rem;
      color: #0e1d44;
    }
    .replies-stack {
      display: grid;
      gap: 10px;
    }
    .reply-author {
      display: block;
      font-size: 0.82rem;
      color: #164cce;
      margin-bottom: 6px;
    }
    .reply-card p {
      margin: 0;
      line-height: 1.55;
      color: #1e293b;
      white-space: pre-wrap;
    }
    .reply-card.muted p {
      color: #526487;
    }
    .reply-form, .compose-card {
      display: grid;
      gap: 12px;
    }
    label {
      font-weight: 700;
      font-size: 0.88rem;
    }
    .field-group {
      display: grid;
      gap: 6px;
    }
    input[type="text"], select, textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 10px 12px;
      border: 1px solid #c8daf0;
      border-radius: 10px;
      font: inherit;
      font-size: 0.92rem;
      background: #ffffff;
    }
    .req {
      color: #dc2626;
    }
    .error-text {
      margin: 0;
      color: #b91c1c;
      font-size: 0.84rem;
      font-weight: 600;
    }
    .hint-text, .safeguarding-note {
      margin: 0;
      color: #526487;
      font-size: 0.8rem;
    }
    .compose-header h1 {
      margin: 0 0 4px;
      font-size: 1.5rem;
    }
    .compose-header p {
      margin: 0;
      color: #465b83;
    }
    .compose-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
  `],
})
export class ForumPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);

  readonly subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'ICT', 'English', 'Other'];
  readonly channels = ['All', ...this.subjects];
  readonly filters: ForumFilter[] = ['All', 'Unanswered', 'Solved'];

  readonly screen = signal<ForumScreen>('SF-01');
  readonly selectedChannel = signal<string>('All');
  readonly selectedFilter = signal<ForumFilter>('All');
  readonly query = signal<string>('');
  readonly posts = signal<ForumPost[]>(this.loadPosts());
  readonly selectedPostId = signal<string>('f1');

  composeSubject = 'Mathematics';
  composeTitle = '';
  composeBody = '';
  readonly composeError = signal<string>('');

  replyDraft = '';
  readonly replyError = signal<string>('');

  readonly filteredPosts = computed(() => {
    const ch = this.selectedChannel();
    const flt = this.selectedFilter();
    const q = this.query().trim().toLowerCase();
    return this.posts().filter((p) => {
      if (ch !== 'All' && p.subject !== ch) return false;
      if (flt === 'Unanswered' && p.replies.length > 0) return false;
      if (flt === 'Solved' && !p.solved) return false;
      if (q && !`${p.title} ${p.body} ${p.subject}`.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  readonly activePost = computed(
    () => this.posts().find((p) => p.id === this.selectedPostId()) ?? this.posts()[0],
  );

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen');
      if (sc === 'SF-01' || sc === 'SF-02' || sc === 'SF-03') {
        this.screen.set(sc);
      }
    });
  }

  openCompose(): void {
    if (this.selectedChannel() !== 'All') {
      this.composeSubject = this.selectedChannel();
    }
    this.composeError.set('');
    this.screen.set('SF-03');
  }

  openThread(id: string): void {
    this.selectedPostId.set(id);
    this.replyDraft = '';
    this.replyError.set('');
    this.screen.set('SF-02');
  }

  submitPost(): void {
    const title = this.composeTitle.trim();
    const body = this.composeBody.trim();
    if (!title || !body) {
      this.composeError.set('Add a question and some detail before posting.');
      return;
    }
    const created: ForumPost = {
      id: `f-${Date.now()}`,
      subject: this.composeSubject,
      author: 'Anonymous Turtle',
      title,
      body,
      solved: false,
      mine: true,
      replies: [],
    };
    const updated = [created, ...this.posts()];
    this.posts.set(updated);
    this.savePosts(updated);
    this.composeTitle = '';
    this.composeBody = '';
    this.composeError.set('');
    this.openThread(created.id);
  }

  submitReply(): void {
    const body = this.replyDraft.trim();
    if (!body) {
      this.replyError.set('Write a reply before sending.');
      return;
    }
    const target = this.activePost();
    if (!target) return;
    const updated = this.posts().map((p) =>
      p.id === target.id
        ? { ...p, replies: [...p.replies, { author: 'Anonymous Turtle', body }] }
        : p,
    );
    this.posts.set(updated);
    this.savePosts(updated);
    this.replyDraft = '';
    this.replyError.set('');
  }

  toggleSolved(id: string): void {
    const updated = this.posts().map((p) => (p.id === id && p.mine ? { ...p, solved: !p.solved } : p));
    this.posts.set(updated);
    this.savePosts(updated);
  }

  private loadPosts(): ForumPost[] {
    try {
      const raw = localStorage.getItem(FORUM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as ForumPost[];
        }
      }
    } catch {
      // Fall back to seed data when storage is unavailable
    }
    return SEED_POSTS;
  }

  private savePosts(posts: ForumPost[]): void {
    try {
      localStorage.setItem(FORUM_STORAGE_KEY, JSON.stringify(posts));
    } catch {
      // Keep in memory for current session
    }
  }
}
