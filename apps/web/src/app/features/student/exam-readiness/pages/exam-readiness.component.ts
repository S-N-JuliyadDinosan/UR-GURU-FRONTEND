import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

interface RevisionTask {
  id: string;
  title: string;
  subject: string;
  done: boolean;
}

const EXAM_DATE_STORAGE_KEY = 'urguru-exam-target-date';

@Component({
  selector: 'ur-student-exam-readiness',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="readiness-page">
      <div class="a-kicker">G.C.E. A/L REVISION PLANNER · EXAM READINESS</div>

      <section class="hero-card">
        <div class="hero-copy">
          <span class="pill">G.C.E. A/L · Grade {{ grade() }}</span>
          <h1>Stay on track for your A/L examination</h1>
          <p>
            Set your target examination date, track syllabus milestones, and focus revision on weak topics.
          </p>
        </div>

        <div class="countdown-box" role="status" aria-live="polite">
          <strong>{{ daysRemaining() }}</strong>
          <span>{{ daysRemaining() === 1 ? 'day remaining' : 'days remaining' }}</span>
          <small>Target: {{ examDate() }}</small>
        </div>
      </section>

      <div class="grid-two">
        <section class="card">
          <h2>Exam countdown setup</h2>
          <p class="sub">Choose your expected G.C.E. A/L sitting date to calculate your study pace.</p>

          <label class="field-label" for="examDateInput">Target examination date</label>
          <input
            id="examDateInput"
            type="date"
            [ngModel]="examDate()"
            (ngModelChange)="updateExamDate($event)"
          />

          <div class="readiness-meter">
            <div class="meter-row">
              <strong>Checklist readiness</strong>
              <span>{{ readinessPercent() }}%</span>
            </div>
            <div class="meter-track" role="progressbar" [attr.aria-valuenow]="readinessPercent()" aria-valuemin="0" aria-valuemax="100">
              <div [style.width.%]="readinessPercent()"></div>
            </div>
          </div>
        </section>

        <section class="card">
          <h2>Quick revision tools</h2>
          <p class="sub">Jump straight into past papers, topic analytics, or AI study summaries.</p>

          <div class="tool-links">
            <a routerLink="/student/xact" class="tool-link">
              <span class="tool-icon" aria-hidden="true">☑</span>
              <div>
                <strong>XACT Past Papers & Custom Mocks</strong>
                <small>Timed MCQ practice from the five-year bank</small>
              </div>
              <span aria-hidden="true">→</span>
            </a>

            <a routerLink="/student/progress" [queryParams]="{ screen: 'PR-02' }" class="tool-link">
              <span class="tool-icon" aria-hidden="true">▥</span>
              <div>
                <strong>Subject & Topic Analytics</strong>
                <small>Spot low-scoring topics that need revision</small>
              </div>
              <span aria-hidden="true">→</span>
            </a>

            <a routerLink="/student/ai-assistant" [queryParams]="{ screen: 'AI-02' }" class="tool-link">
              <span class="tool-icon" aria-hidden="true">✦</span>
              <div>
                <strong>AI Revision Summaries</strong>
                <small>Review teacher-verified lesson key ideas</small>
              </div>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>
      </div>

      <section class="card">
        <div class="checklist-head">
          <div>
            <h2>Weekly A/L revision checklist</h2>
            <p class="sub">Mark milestones as you complete your weekly study plan.</p>
          </div>
          <span class="count-pill">{{ completedCount() }} / {{ tasks().length }} completed</span>
        </div>

        <div class="task-list">
          @for (task of tasks(); track task.id) {
            <label class="task-item" [class.done]="task.done">
              <input
                type="checkbox"
                [checked]="task.done"
                (change)="toggleTask(task.id)"
              />
              <span class="task-title">{{ task.title }}</span>
              <span class="subj-tag">{{ task.subject }}</span>
            </label>
          }
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .readiness-page {
      max-width: 1020px;
      margin: 0 auto;
      padding: 28px clamp(16px, 4vw, 36px) 48px;
      display: grid;
      gap: 18px;
      color: #0e1d44;
    }
    .a-kicker {
      font-size: 0.74rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #465b83;
    }
    .hero-card {
      position: relative;
      overflow: hidden;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 24px;
      border-radius: 20px;
      background: linear-gradient(125deg, #0d2254 0%, #1d4ed8 62%, #0284c7 100%);
      color: #ffffff;
    }
    .hero-card::before {
      content: '';
      position: absolute;
      inset-block-start: 8px;
      inset-inline-end: 210px;
      width: clamp(150px, 22vw, 308px);
      height: clamp(120px, 15vw, 188px);
      background: url('/assets/exam-readiness/exam-planner-art.png') center / contain no-repeat;
      opacity: .34;
      pointer-events: none;
    }
    .hero-copy, .countdown-box {
      position: relative;
    }
    @media (max-width: 900px) {
      .hero-card::before {
        inset-inline-end: clamp(12px, 7vw, 64px);
        opacity: .22;
      }
    }
    .hero-copy {
      max-width: 600px;
    }
    .pill {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.18);
      font-size: 0.75rem;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .hero-copy h1 {
      margin: 0 0 8px;
      font-size: clamp(1.4rem, 3vw, 2rem);
      line-height: 1.2;
    }
    .hero-copy p {
      margin: 0;
      color: #dbeafe;
      font-size: 0.92rem;
    }
    .countdown-box {
      min-width: 170px;
      padding: 18px 20px;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.25);
      text-align: center;
      display: grid;
      gap: 2px;
    }
    .countdown-box strong {
      font-size: 2.2rem;
      line-height: 1.05;
    }
    .countdown-box span {
      font-size: 0.84rem;
      font-weight: 700;
    }
    .countdown-box small {
      color: #dbeafe;
      font-size: 0.75rem;
      margin-top: 4px;
    }
    .grid-two {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .card {
      background: #ffffff;
      border: 1px solid #d6e4f8;
      border-radius: 16px;
      padding: 20px;
    }
    .card h2 {
      margin: 0 0 6px;
      font-size: 1.08rem;
    }
    .sub {
      margin: 0 0 14px;
      color: #526487;
      font-size: 0.88rem;
    }
    .field-label {
      display: block;
      font-weight: 700;
      font-size: 0.85rem;
      margin-bottom: 6px;
    }
    input[type="date"] {
      width: 100%;
      box-sizing: border-box;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid #c8daf0;
      font: inherit;
      font-size: 0.92rem;
    }
    .readiness-meter {
      margin-top: 18px;
    }
    .meter-row, .checklist-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 0.88rem;
    }
    .meter-track {
      height: 10px;
      border-radius: 999px;
      background: #e8effa;
      overflow: hidden;
      margin-top: 8px;
    }
    .meter-track > div {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #0d47ff, #06b6d4);
    }
    .tool-links {
      display: grid;
      gap: 10px;
    }
    .tool-link {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid #dbe8fb;
      background: #f8fbff;
      color: inherit;
      text-decoration: none;
    }
    .tool-link:hover {
      border-color: #60a5fa;
      background: #eef5ff;
    }
    .tool-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: #dbeafe;
      color: #1d4ed8;
      display: grid;
      place-items: center;
      font-weight: 800;
      flex-shrink: 0;
    }
    .tool-link div {
      flex: 1;
      display: grid;
      gap: 2px;
    }
    .tool-link small {
      color: #526487;
      font-size: 0.78rem;
    }
    .count-pill {
      padding: 4px 12px;
      border-radius: 999px;
      background: #eef4ff;
      color: #1d4ed8;
      font-size: 0.78rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .task-list {
      display: grid;
      gap: 8px;
      margin-top: 8px;
    }
    .task-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid #e2ecf9;
      background: #fafcff;
      cursor: pointer;
    }
    .task-item.done .task-title {
      text-decoration: line-through;
      color: #64748b;
    }
    .task-title {
      flex: 1;
      font-size: 0.9rem;
      font-weight: 600;
    }
    .subj-tag {
      padding: 3px 9px;
      border-radius: 999px;
      background: #eaf2ff;
      color: #164cce;
      font-size: 0.74rem;
      font-weight: 700;
    }
    @media (max-width: 760px) {
      .grid-two {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class ExamReadinessPageComponent {
  private readonly session = inject(SessionService);

  readonly grade = computed(() => this.session.current()?.user?.grade ?? 12);
  readonly examDate = signal<string>(this.loadExamDate());

  readonly tasks = signal<RevisionTask[]>([
    { id: 't1', title: 'Complete 20 past-paper MCQs on Quadratic & Polynomial functions', subject: 'Mathematics', done: true },
    { id: 't2', title: 'Review rotational equilibrium & linear motion summary notes', subject: 'Physics', done: true },
    { id: 't3', title: 'Attempt timed XACT mock paper and check topic accuracy', subject: 'XACT Mock', done: false },
    { id: 't4', title: 'Summarize redox & stoichiometry equations from class library', subject: 'Chemistry', done: false },
  ]);

  readonly daysRemaining = computed(() => {
    const target = new Date(`${this.examDate()}T00:00:00`);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, Number.isFinite(diff) ? diff : 0);
  });

  readonly completedCount = computed(() => this.tasks().filter((t) => t.done).length);
  readonly readinessPercent = computed(() =>
    Math.round((this.completedCount() / this.tasks().length) * 100),
  );

  updateExamDate(nextDate: string): void {
    if (!nextDate) return;
    this.examDate.set(nextDate);
    try {
      localStorage.setItem(EXAM_DATE_STORAGE_KEY, nextDate);
    } catch {
      // Keep in memory
    }
  }

  toggleTask(id: string): void {
    this.tasks.update((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  private loadExamDate(): string {
    try {
      const saved = localStorage.getItem(EXAM_DATE_STORAGE_KEY);
      if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved)) return saved;
    } catch {
      // Fall back to default target sitting
    }
    return '2027-08-15';
  }
}
