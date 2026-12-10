import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

export type ProgressScreen = 'PR-01' | 'PR-02';

interface SubjectProgressItem {
  id: string;
  name: string;
  completion: number;
  status: 'On track' | 'In progress';
  topics: { name: string; score: number }[];
  recommendation: string;
}

const DEFAULT_SUBJECT_PROGRESS: SubjectProgressItem[] = [
  {
    id: 'math',
    name: 'Combined Mathematics',
    completion: 70,
    status: 'On track',
    topics: [
      { name: 'Linear & Simultaneous Equations', score: 84 },
      { name: 'Factorization & Polynomials', score: 48 },
      { name: 'Quadratic Equations & Discriminant', score: 69 },
    ],
    recommendation: 'Spend more time on Factorization & Polynomials and review related revision notes.',
  },
  {
    id: 'physics',
    name: 'Physics',
    completion: 52,
    status: 'In progress',
    topics: [
      { name: 'Measurement & Units', score: 88 },
      { name: 'Linear Motion & Graphs', score: 64 },
      { name: 'Rotational Equilibrium', score: 44 },
    ],
    recommendation: 'Practice past-paper MCQs on Rotational Equilibrium to strengthen problem speed.',
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    completion: 45,
    status: 'In progress',
    topics: [
      { name: 'Atomic Structure', score: 79 },
      { name: 'Chemical Bonding', score: 62 },
      { name: 'Redox & Stoichiometry', score: 46 },
    ],
    recommendation: 'Revisit Redox & Stoichiometry worked examples before attempting timed mocks.',
  },
];

@Component({
  selector: 'ur-student-progress',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="progress-page">
      <div class="top-row">
        <div class="a-kicker">LEARNING ANALYTICS · {{ screen() }}</div>
        <div class="screen-pills" role="tablist" aria-label="Progress views">
          <button
            type="button"
            role="tab"
            [class.active]="screen() === 'PR-01'"
            [attr.aria-selected]="screen() === 'PR-01'"
            (click)="screen.set('PR-01')"
          >
            PR-01 Progress Overview
          </button>
          <button
            type="button"
            role="tab"
            [class.active]="screen() === 'PR-02'"
            [attr.aria-selected]="screen() === 'PR-02'"
            (click)="screen.set('PR-02')"
          >
            PR-02 Subject Analytics
          </button>
        </div>
      </div>

      @switch (screen()) {
        @case ('PR-01') {
          <header class="page-head overview-head">
            <h1>Your learning progress</h1>
            <p>See how far you’ve come across your G.C.E. A/L subjects and what comes next.</p>
          </header>

          <section class="stat-grid" aria-label="Overall metrics">
            <article class="stat-card">
              <svg class="stat-icon" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="4" width="20" height="18" rx="2"/><path d="M7 2v5m10-5v5M2 10h20m-14 6 3 3 5-5"/>
              </svg>
              <div class="stat-copy"><strong>82%</strong><span>Attendance</span></div>
            </article>
            <article class="stat-card">
              <svg class="stat-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 6C9 3 5 3 2 4v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 2Zm0 0v14"/>
              </svg>
              <div class="stat-copy"><strong>7 / 10</strong><span>Lessons done</span></div>
            </article>
            <article class="stat-card">
              <svg class="stat-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/><path d="m7 12 3 3 7-7"/>
              </svg>
              <div class="stat-copy"><strong>80%</strong><span>Quiz average</span></div>
            </article>
          </section>

          <section class="card">
            <div class="card-head">
              <h2>Weekly learning activity</h2>
              <span class="demo-pill">Sample preview</span>
            </div>
            <div class="bar-chart" role="img" aria-label="Weekly learning activity from Monday to Sunday">
              @for (day of weeklyBars; track day.label) {
                <div class="bar-col">
                  <div class="bar-track">
                    <div class="bar-fill" [class.peak]="day.peak" [style.height.%]="day.value"></div>
                  </div>
                  <small>{{ day.label }}</small>
                </div>
              }
            </div>
            <p class="hint">Illustrative weekly chart; live attendance and lesson minutes sync once classes begin.</p>
          </section>

          <section class="subjects-section">
            <h2>Your subjects</h2>
            <div class="subject-cards">
              @for (subj of subjects; track subj.id) {
                <article class="card subject-card">
                  <div class="card-head">
                    <strong>{{ subj.name }}</strong>
                    <span class="status-badge" [class.good]="subj.status === 'On track'">
                      {{ subj.status }}
                    </span>
                  </div>
                  <div class="progress-bar" role="progressbar" [attr.aria-valuenow]="subj.completion" aria-valuemin="0" aria-valuemax="100">
                    <div [style.width.%]="subj.completion"></div>
                  </div>
                  <div class="card-foot">
                    <span class="hint">{{ subj.completion }}% sample completion</span>
                    <button type="button" class="link-btn" (click)="openSubjectInsights(subj.id)">
                      Details →
                    </button>
                  </div>
                </article>
              }
            </div>
          </section>
        }

        @case ('PR-02') {
          <button type="button" class="back-btn" (click)="screen.set('PR-01')">
            ← Back to progress overview
          </button>

          <header class="page-head">
            <h1>{{ activeSubject().name }} insights</h1>
            <p>Topic-by-topic performance and targeted A/L revision.</p>
          </header>

          <div class="subject-switcher" role="group" aria-label="Select subject">
            @for (subj of subjects; track subj.id) {
              <button
                type="button"
                class="subj-chip"
                [class.active]="activeSubject().id === subj.id"
                (click)="selectedSubjectId.set(subj.id)"
              >
                {{ subj.name }}
              </button>
            }
          </div>

          <section class="card">
            <div class="card-head">
              <h2>Topic performance</h2>
              <span class="demo-pill">Sample analytics</span>
            </div>

            <div class="topics-list">
              @for (topic of activeSubject().topics; track topic.name) {
                <div class="topic-row">
                  <div class="card-head">
                    <strong>{{ topic.name }}</strong>
                    <span>{{ topic.score }}%</span>
                  </div>
                  <div class="progress-bar" [class.warn]="topic.score < 55">
                    <div [style.width.%]="topic.score"></div>
                  </div>
                </div>
              }
            </div>
          </section>

          <section class="card soft-recommend">
            <span class="rec-icon" aria-hidden="true">◎</span>
            <div>
              <strong>Recommended revision</strong>
              <p>{{ activeSubject().recommendation }}</p>
            </div>
          </section>

          <div class="actions-row">
            <a class="btn" routerLink="/student/ai-assistant" [queryParams]="{ screen: 'AI-02' }">
              Revise weak topics with AI notes →
            </a>
            <a class="btn secondary" routerLink="/student/xact">
              Practice in XACT →
            </a>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    :host { display: block; isolation: isolate; }
    .progress-page {
      max-width: 980px;
      margin: 0 auto;
      padding: 28px clamp(16px, 4vw, 36px) 48px;
      display: grid;
      gap: 16px;
      color: #0e1d44;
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
    .screen-pills, .subject-switcher {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .screen-pills button, .subj-chip {
      padding: 6px 14px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334a73;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
    }
    .screen-pills button.active, .subj-chip.active {
      background: #0d47ff;
      border-color: #0d47ff;
      color: #ffffff;
    }
    .page-head h1 {
      margin: 0 0 6px;
      font-size: clamp(1.5rem, 3vw, 2.1rem);
    }
    .page-head p {
      margin: 0;
      color: #465b83;
    }
    .overview-head {
      align-content: center;
      min-height: clamp(94px, 9vw, 126px);
    }
    .overview-head::after {
      content: '';
      position: fixed;
      z-index: -1;
      inset-inline-end: clamp(24px, 13vw, 200px);
      inset-block-start: 110px;
      width: clamp(190px, 24vw, 300px);
      height: clamp(94px, 12vw, 144px);
      background: url('/assets/progress/progress-trophy.png') center / contain no-repeat;
      opacity: .46;
      pointer-events: none;
    }
    @media (min-width: 901px) {
      .overview-head {
        max-inline-size: 62%;
      }
    }
    @media (max-width: 900px) {
      .overview-head::after {
        inset-block-start: auto;
        inset-block-end: calc(80px + env(safe-area-inset-bottom));
        inset-inline-end: 12px;
        width: clamp(130px, 24vw, 200px);
        opacity: .30;
      }
    }
    .stat-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    .stat-card {
      background: #ffffff;
      border: 1px solid #d6e4f8;
      border-radius: 16px;
      padding: clamp(12px, 2vw, 22px);
      min-height: 100px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: clamp(8px, 1.5vw, 20px);
    }
    .stat-icon {
      width: clamp(24px, 3.2vw, 40px);
      height: auto;
      flex-shrink: 0;
      fill: none;
      stroke: #8aa8d8;
      stroke-width: 1.65;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .stat-copy {
      display: grid;
      gap: 4px;
      border-inline-start: 1px solid #d6e4f8;
      padding-inline-start: clamp(8px, 1.5vw, 20px);
    }
    .stat-card strong {
      font-size: clamp(1.3rem, 3vw, 1.85rem);
      color: #0d47ff;
      line-height: 1.1;
    }
    .stat-card span {
      font-size: 0.82rem;
      color: #526487;
      font-weight: 600;
    }
    .card {
      background: #ffffff;
      border: 1px solid #d6e4f8;
      border-radius: 16px;
      padding: 20px;
    }
    .card-head, .card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .card h2, .subjects-section h2 {
      margin: 0;
      font-size: 1.05rem;
    }
    .subjects-section {
      display: grid;
      gap: 12px;
    }
    .subject-cards {
      display: grid;
      gap: 12px;
    }
    .demo-pill {
      padding: 3px 10px;
      border-radius: 999px;
      background: #eef4ff;
      color: #1d4ed8;
      font-size: 0.74rem;
      font-weight: 700;
    }
    .bar-chart {
      height: 156px;
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
      padding: 18px 4px 8px;
    }
    .bar-col {
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .bar-track {
      flex: 1;
      width: 100%;
      max-width: 44px;
      background: #edf4ff;
      border-radius: 10px;
      display: flex;
      align-items: flex-end;
      overflow: hidden;
    }
    .bar-fill {
      width: 100%;
      border-radius: 10px;
      background: linear-gradient(180deg, #3b82f6, #1d4ed8);
    }
    .bar-fill.peak {
      background: linear-gradient(180deg, #06b6d4, #0d47ff);
    }
    .bar-col small {
      color: #526487;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .progress-bar {
      height: 9px;
      border-radius: 999px;
      background: #e8effa;
      overflow: hidden;
      margin: 12px 0 10px;
    }
    .progress-bar > div {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #2563eb, #0ea5e9);
    }
    .progress-bar.warn > div {
      background: linear-gradient(90deg, #f59e0b, #ea580c);
    }
    .status-badge {
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      background: #f1f5f9;
      color: #475569;
    }
    .status-badge.good {
      background: #dcfce7;
      color: #15803d;
    }
    .hint {
      margin: 0;
      color: #526487;
      font-size: 0.8rem;
    }
    .link-btn, .back-btn {
      background: none;
      border: 0;
      padding: 0;
      color: #0d47ff;
      font-weight: 700;
      font-size: 0.86rem;
      cursor: pointer;
      justify-self: start;
    }
    .topics-list {
      display: grid;
      gap: 14px;
      margin-top: 14px;
    }
    .soft-recommend {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      background: #eef5ff;
      border-color: #cfe0fb;
    }
    .rec-icon {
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
    .soft-recommend p {
      margin: 4px 0 0;
      color: #334a73;
      font-size: 0.9rem;
    }
    .actions-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 10px 18px;
      border-radius: 12px;
      background: #0d47ff;
      color: #ffffff;
      font-weight: 700;
      font-size: 0.9rem;
      text-decoration: none;
      border: 1px solid transparent;
    }
    .btn.secondary {
      background: #ffffff;
      color: #164cce;
      border-color: #bfd5f6;
    }
    @media (max-width: 560px) {
      .stat-grid {
        grid-template-columns: 1fr;
      }
      .stat-card {
        justify-content: flex-start;
        min-height: 76px;
      }
    }
  `],
})
export class ProgressPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly session = inject(SessionService);

  readonly screen = signal<ProgressScreen>('PR-01');
  readonly subjects = DEFAULT_SUBJECT_PROGRESS;
  readonly selectedSubjectId = signal<string>('math');

  readonly weeklyBars = [
    { label: 'Mon', value: 35, peak: false },
    { label: 'Tue', value: 65, peak: false },
    { label: 'Wed', value: 52, peak: false },
    { label: 'Thu', value: 88, peak: false },
    { label: 'Fri', value: 72, peak: false },
    { label: 'Sat', value: 93, peak: true },
    { label: 'Sun', value: 62, peak: false },
  ];

  readonly activeSubject = computed(
    () => this.subjects.find((s) => s.id === this.selectedSubjectId()) ?? this.subjects[0],
  );

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen');
      if (sc === 'PR-01' || sc === 'PR-02') {
        this.screen.set(sc);
      }
    });
  }

  openSubjectInsights(subjectId: string): void {
    this.selectedSubjectId.set(subjectId);
    this.screen.set('PR-02');
  }
}
