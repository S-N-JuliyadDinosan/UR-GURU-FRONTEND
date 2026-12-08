import { TranslocoPipe } from '@jsverse/transloco';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-student-dashboard',
  imports: [RouterLink, TranslocoPipe],
  template: `
    <div class="home">
      <div class="home-main">
        <section class="hero">
          <div class="hero-copy">
            <h1>{{ 'welcomeBack' | transloco: { name: firstName() } }}&#160;<span class="wave-emoji" aria-hidden="true">👋</span></h1>
            <p>{{ 'learningGoal' | transloco }}</p>
            <div class="hero-badges">
              @if (student()?.grade && student()?.medium) {
                <span class="grade">{{ 'gradeAndMedium' | transloco: { grade: student()?.grade, medium: ((student()?.medium || '').toLowerCase() | transloco) } }}</span>
              } @else {
                <a class="grade" routerLink="/student/onboarding">{{ 'setupAcademic' | transloco }}</a>
              }
              <span class="grade syllabus">{{ 'syllabus' | transloco }}</span>
            </div>
          </div>
          <img src="/assets/student-hero-blue-cutout.png" alt="" fetchpriority="high">
        </section>

        <section class="dash-section" aria-labelledby="quick-actions">
          <div class="section-heading feature-title">
            <h2 id="quick-actions"><span class="section-icon" aria-hidden="true">ϟ</span> {{ 'quickActions' | transloco }}</h2>
            <a routerLink="/student/subjects">{{ 'exploreMore' | transloco }}</a>
          </div>
          <nav class="shortcuts" [attr.aria-label]="'learningShortcuts' | transloco">
            @for (item of shortcuts; track item.label) {
              @if (item.path) {
                <a [routerLink]="item.path" [class]="'shortcut-card ' + item.color">
                  <span
                    class="shortcut-icon"
                    [class.wordmark]="item.icon === 'Xact'"
                    aria-hidden="true"
                  >{{ item.icon }}</span>
                  <span class="shortcut-label">{{ item.label }}</span>
                </a>
              } @else {
                <div [class]="'shortcut-card ' + item.color">
                  <span
                    class="shortcut-icon"
                    [class.wordmark]="item.icon === 'Xact'"
                    aria-hidden="true"
                  >{{ item.icon }}</span>
                  <span class="shortcut-label">{{ item.label }}</span>
                  <small>{{ 'unavailable' | transloco }}</small>
                </div>
              }
            }
          </nav>
        </section>

        <section class="dash-section" aria-labelledby="performance">
          <div class="section-heading feature-title">
            <h2 id="performance"><span class="section-icon" aria-hidden="true">▥</span> {{ 'performance' | transloco }}</h2>
            <a routerLink="/student/progress">View Analytics →</a>
          </div>
          <div class="performance-panel">
            <div class="accuracy" [class.sample]="preview()">
              <div><strong>{{ preview() ? '82%' : (liveAccuracy() ?? '—') }}</strong><small>{{ 'accuracy' | transloco }}</small></div>
            </div>
            <ul>
              @for (stat of stats(); track stat.label) {
                <li><span aria-hidden="true">{{ stat.icon }}</span><strong>{{ preview() ? stat.sample : (stat.live ?? '—') }}</strong>{{ stat.label }}</li>
              }
            </ul>
          </div>
          <p class="caption">{{ (preview() ? 'sampleStatistics' : 'performanceUnavailable') | transloco }}</p>
        </section>

        <section class="dash-section" aria-labelledby="courses">
          <div class="section-heading">
            <h2 id="courses">{{ 'courses' | transloco }}</h2>
            <a routerLink="/student/classes">{{ (preview() ? 'samplePreview' : 'myClasses') | transloco }}</a>
          </div>
          @if (preview()) {
            <div class="courses">
              @for (course of courses; track course.name) {
                <article>
                  <div class="course-banner">
                    <small>GRADE 12 · Tamil MEDIUM</small>
                    <strong>{{ course.name }}</strong>
                    <span>{{ 'coursePreview' | transloco }}</span>
                  </div>
                  <div class="course-details">
                    <strong>{{ 'grade12' | transloco }} {{ course.name }}</strong>
                    <small>{{ 'courseConfirmation' | transloco }}</small>
                  </div>
                </article>
              }
            </div>
          } @else if (liveCourses().length > 0) {
            <div class="courses">
              @for (course of liveCourses(); track course.id) {
                <article>
                  <div class="course-banner">
                    <small>GRADE {{ course.grade }} · {{ course.medium }} MEDIUM</small>
                    <strong>{{ course.title }}</strong>
                    <span>{{ course.teacherName }}</span>
                  </div>
                  <div class="course-details">
                    <strong>{{ course.batchName }}</strong>
                    <small><a [routerLink]="['/student/classes', course.id]">Open class →</a></small>
                  </div>
                </article>
              }
            </div>
          } @else {
            <p class="course-empty">{{ 'openCourses' | transloco }}</p>
          }
        </section>

        <div class="home-bottom">
          <section class="panel">
            <div class="section-heading">
              <h2>{{ 'upcomingLive' | transloco }}</h2>
              <a routerLink="/student/classes">{{ 'viewSchedule' | transloco }}</a>
            </div>
            @if (preview()) {
              <p>Mathematics · Algebra</p><small>10:00 AM – 11:00 AM · Sample timetable</small>
            } @else {
              <p>{{ 'openSchedule' | transloco }}</p>
            }
          </section>
          <section class="panel">
            <div class="section-heading">
              <h2>{{ 'myProgress' | transloco }}</h2>
              <a routerLink="/student/progress">View progress →</a>
            </div>
            <p>{{ (preview() ? 'sampleProgress' : 'progressUnavailable') | transloco }}</p>
          </section>
        </div>
      </div>

      <aside class="overview-cards" [attr.aria-label]="'learningOverview' | transloco">
        <section class="panel highlight">
          <h2>{{ 'examReadiness' | transloco }}</h2>
          <h3>{{ 'stayOnTrack' | transloco }}</h3>
          <p>{{ 'planRevision' | transloco }}</p>
          <a class="panel-action" routerLink="/student/exam-readiness">Open Exam Readiness →</a>
        </section>
        <section class="panel">
          <div class="section-heading">
            <h2>{{ 'myTasks' | transloco }}</h2>
            <a routerLink="/student/assignments">{{ 'viewAll' | transloco }}</a>
          </div>
          @if (preview()) {
            @for (task of tasks; track task) {
              <label class="task"><input type="checkbox"> {{ task }}</label>
            }
            <small>{{ 'sampleChecklist' | transloco }}</small>
          } @else {
            <p>{{ 'openAssignments' | transloco }}</p>
          }
        </section>
        <section class="panel assistant">
          <h2>{{ 'aiAssistant' | transloco }}</h2>
          <p>{{ 'askQuestions' | transloco }}</p>
          <a class="panel-action" routerLink="/student/ai-assistant">Ask a question →</a>
        </section>
        <section class="panel">
          <div class="section-heading">
            <h2>{{ 'recommendedTeachers' | transloco }}</h2>
            <a routerLink="/student/teachers">{{ 'findTeachers' | transloco }}</a>
          </div>
          @if (preview()) { <p>Ms. Nirmala S. · Sample mathematics teacher</p> }
          @else { <p>{{ 'exploreTeachers' | transloco }}</p> }
        </section>
      </aside>

      <section class="forum-banner" aria-labelledby="forum-cta-heading">
        <div class="forum-copy">
          <span class="forum-kicker">LEARN TOGETHER</span>
          <h2 id="forum-cta-heading">Stuck on a question?</h2>
          <p>Ask the anonymous student community and get help from fellow A/L learners.</p>
        </div>
        <a class="forum-cta" routerLink="/student/forum">Open Student Forum →</a>
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }

    .home {
      --dashboard-indigo-surface: linear-gradient(135deg, #e1e7ff, #b8c9ff);
      --dashboard-indigo-border: #8a9fe8;
      --dashboard-indigo-text: #25378c;
      position: relative;
      isolation: isolate;
      container: dashboard / inline-size;
      width: 100%;
      min-width: 0;
      margin: 0;
      padding: 16px 14px 28px;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
      box-sizing: border-box;
    }

    .home-main,
    .overview-cards,
    .forum-banner {
      position: relative;
      z-index: 1;
    }

    .home-main,
    .overview-cards,
    .home-bottom,
    .dash-section {
      display: grid;
      align-content: start;
      gap: 16px;
      min-width: 0;
    }

    .dash-section {
      gap: 0;
    }

    h1, h2, h3, p {
      margin: 0;
    }

    /* Welcome Banner */
    .hero {
      min-height: 132px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      overflow: hidden;
      border-radius: 16px;
      color: #ffffff;
      background: var(--dev3-gradient);
      box-shadow: 0 10px 26px rgba(13, 62, 178, 0.16);
      min-width: 0;
    }

    .hero-copy {
      flex: 1 1 auto;
      min-width: 0;
      padding: 16px 8px 16px 18px;
      display: grid;
      gap: 6px;
      align-content: center;
    }

    .hero h1 {
      font-size: clamp(1.18rem, 2.1vw, 1.62rem);
      font-weight: 800;
      line-height: 1.24;
      letter-spacing: -0.02em;
      color: #ffffff;
      overflow-wrap: break-word;
      word-break: break-word;
    }

    .wave-emoji {
      display: inline-block;
    }

    .hero p {
      font-size: 0.88rem;
      line-height: 1.45;
      color: rgba(255, 255, 255, 0.92);
      margin: 0 0 4px;
    }

    .hero-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .grade {
      display: inline-flex;
      align-items: center;
      padding: 5px 12px;
      color: #1243aa;
      background: #ffffff;
      border-radius: 999px;
      font-size: 0.73rem;
      font-weight: 750;
      line-height: 1.25;
      text-decoration: none;
    }

    .syllabus {
      display: none;
      background: rgba(255, 255, 255, 0.18);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.28);
    }

    .hero img {
      align-self: flex-end;
      flex-shrink: 0;
      width: auto;
      max-width: min(35%, 184px);
      height: clamp(106px, 13vw, 152px);
      object-fit: contain;
      object-position: bottom right;
      display: block;
      margin-inline-end: 8px;
    }

    /* Section Headings */
    .section-heading {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
      min-width: 0;
    }

    .section-heading h2 {
      margin: 0;
      font-size: 1rem;
      font-weight: 800;
      line-height: 1.25;
      color: #0b1b45;
      min-width: 0;
    }

    .section-heading a {
      color: var(--dev3-blue);
      font-size: 0.82rem;
      font-weight: 750;
      text-decoration: none;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .section-heading a:hover {
      text-decoration: underline;
    }

    .feature-title h2 {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: clamp(1rem, 1.4vw, 1.16rem);
      font-weight: 800;
    }

    .section-icon {
      display: grid;
      place-items: center;
      flex: none;
      width: 32px;
      height: 32px;
      border-radius: 10px;
      background: var(--dev3-action-gradient);
      color: #ffffff;
      font-size: 0.95rem;
    }

    /* Quick Actions */
    .shortcuts {
      display: grid;
      gap: 16px 12px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      min-width: 0;
    }

    .shortcut-card {
      min-height: 108px;
      padding: 18px 10px;
      border: 1px solid #cbe4ff;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-align: center;
      text-decoration: none;
      box-sizing: border-box;
      min-width: 0;
      box-shadow: 0 3px 10px rgba(12, 58, 137, 0.04);
      transition: transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease;
    }

    .shortcut-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 18px rgba(12, 58, 137, 0.09);
      border-color: #96c5ff;
    }

    .shortcut-icon {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 11px;
      background: rgba(255, 255, 255, 0.68);
      font-size: 1.25rem;
      line-height: 1;
      flex-shrink: 0;
    }

    .shortcut-icon.wordmark {
      width: auto;
      min-width: 44px;
      padding: 0 8px;
      background: rgba(255, 255, 255, 0.18);
      font-size: 0.82rem;
      font-weight: 900;
      letter-spacing: -0.02em;
    }

    .shortcut-label {
      font-size: 0.82rem;
      font-weight: 750;
      line-height: 1.25;
      overflow-wrap: break-word;
    }

    .shortcut-card small {
      font-size: 0.65rem;
    }

    .indigo {
      background: var(--dashboard-indigo-surface);
      border-color: var(--dashboard-indigo-border);
      color: var(--dashboard-indigo-text);
    }

    .blue {
      background: var(--dev3-action-gradient);
      border-color: #1643d7;
      color: #ffffff;
    }

    .green {
      background: linear-gradient(135deg, #e6fbf5, #cff5ea);
      border-color: #b7ebd9;
      color: #087456;
    }

    .orange {
      background: linear-gradient(135deg, #fff4ea, #ffe8d4);
      border-color: #fdd8b8;
      color: #a5441c;
    }

    .pink {
      background: linear-gradient(135deg, #f0efff, #e3e6ff);
      border-color: #cfd5ff;
      color: #1e42b8;
    }

    /* Performance Panel */
    .performance-panel {
      display: grid;
      grid-template-columns: minmax(92px, 148px) minmax(0, 1fr);
      align-items: center;
      gap: clamp(12px, 2vw, 22px);
      padding: clamp(14px, 2vw, 20px);
      border: 1px solid #bacdea;
      border-radius: 16px;
      background: #ffffff;
      min-width: 0;
      box-sizing: border-box;
    }

    .accuracy {
      width: min(100%, 132px);
      aspect-ratio: 1;
      border-radius: 50%;
      margin: auto;
      background: #d7e9f7;
      display: grid;
      place-items: center;
      padding: 10%;
      box-sizing: border-box;
    }

    .accuracy.sample {
      background: conic-gradient(#104cd5 35%, #00a2e8 82%, #d7e9f7 82%);
    }

    .accuracy > div {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      background: #ffffff;
      display: grid;
      place-content: center;
      text-align: center;
    }

    .accuracy strong {
      font-size: clamp(1.1rem, 2.2vw, 1.65rem);
      line-height: 1.1;
      color: #0b1b45;
    }

    .accuracy small {
      font-size: 0.72rem;
      color: #526487;
    }

    .performance-panel ul {
      list-style: none;
      border-left: 1px solid #63a9f5;
      margin: 0;
      padding: 0 0 0 12px;
      display: grid;
      gap: 8px;
      min-width: 0;
    }

    .performance-panel li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      background: var(--dashboard-indigo-surface);
      border-radius: 999px;
      padding: 7px 12px;
      font-size: 0.82rem;
      color: #0e1d44;
      min-width: 0;
    }

    .performance-panel li span {
      color: var(--dashboard-indigo-text);
      font-weight: 800;
    }

    .caption {
      margin-top: 8px;
      color: #526487;
      font-size: 0.76rem;
    }

    /* Courses */
    .courses {
      display: grid;
      gap: 12px;
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
    }

    .courses article,
    .course-empty {
      overflow: hidden;
      border: 1px solid #d6e4f7;
      border-radius: 16px;
      background: #ffffff;
      box-shadow: 0 3px 12px rgba(12, 58, 137, 0.04);
      min-width: 0;
    }

    .course-banner,
    .course-details {
      display: grid;
      gap: 5px;
      padding: 12px 14px;
      font-size: 0.82rem;
    }

    .course-banner {
      color: #ffffff;
      background: linear-gradient(105deg, #265db5, #4882cc);
    }

    article:nth-child(2) .course-banner {
      background: linear-gradient(105deg, #415cb0, #667fd0);
    }

    .course-details small,
    .course-empty {
      color: #526487;
    }

    .course-empty {
      padding: 16px 18px;
      font-size: 0.86rem;
      line-height: 1.5;
    }

    /* Override the global panel margin so the dashboard grids control spacing. */
    .panel {
      margin: 0;
      background: #ffffff;
      border: 1px solid #d6e4f7;
      border-radius: 16px;
      padding: 18px;
      box-shadow: 0 3px 12px rgba(12, 58, 137, 0.04);
      min-width: 0;
      box-sizing: border-box;
    }

    .panel h2 {
      margin: 0 0 8px;
      font-size: 0.96rem;
      font-weight: 800;
      line-height: 1.3;
      color: #0b1b45;
    }

    .panel .section-heading {
      margin-bottom: 8px;
    }

    .panel .section-heading h2 {
      margin: 0;
      font-size: 0.96rem;
    }

    .panel h3 {
      margin: 0 0 6px;
      font-size: 1.05rem;
      font-weight: 800;
      color: #1243aa;
    }

    .panel p,
    .panel small {
      color: #33476b;
      font-size: 0.86rem;
      line-height: 1.5;
      overflow-wrap: break-word;
    }

    .highlight,
    .assistant {
      background: var(--dashboard-indigo-surface);
      border-color: var(--dashboard-indigo-border);
    }

    .panel-action {
      display: inline-flex;
      align-items: center;
      margin-top: 12px;
      color: var(--dev3-blue);
      font-size: 0.82rem;
      font-weight: 800;
      text-decoration: none;
    }

    .panel-action:hover {
      text-decoration: underline;
    }

    /* Forum CTA Banner */
    .forum-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 18px 20px;
      border-radius: 16px;
      background: linear-gradient(125deg, #1e3a8a, #2563eb);
      color: #ffffff;
      min-width: 0;
      box-sizing: border-box;
    }

    .forum-copy {
      flex: 1 1 240px;
      min-width: 0;
    }

    .forum-kicker {
      display: inline-block;
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.09em;
      opacity: 0.88;
      margin-bottom: 4px;
    }

    .forum-banner h2 {
      margin: 0 0 4px;
      font-size: 1.08rem;
      font-weight: 800;
      color: #ffffff;
    }

    .forum-banner p {
      margin: 0;
      font-size: 0.85rem;
      line-height: 1.45;
      color: #dbeafe;
    }

    .forum-cta {
      display: inline-flex;
      align-items: center;
      padding: 9px 16px;
      border-radius: 11px;
      background: #ffffff;
      color: #1d4ed8;
      font-size: 0.84rem;
      font-weight: 800;
      text-decoration: none;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .task {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 0;
      font-size: 0.84rem;
      color: #0e1d44;
    }

    @container dashboard (min-width: 450px) {
      .shortcuts {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .courses {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @container dashboard (min-width: 600px) {
      .home-bottom,
      .overview-cards {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (min-width: 761px) {
      /* Match .student-header horizontal padding (24px) so search box, hero, and sections share the exact left & right edges */
      .home {
        padding: 24px 24px 32px;
        gap: 20px;
      }

      .home-main,
      .overview-cards,
      .home-bottom {
        gap: 20px;
      }

      .hero {
        min-height: 146px;
      }

      .hero-copy {
        padding: 20px 16px 20px 24px;
      }

      .hero img {
        height: clamp(120px, 12.5vw, 150px);
        margin-inline-end: 14px;
      }

      .syllabus {
        display: inline-flex;
      }
    }

    @container dashboard (min-width: 1080px) {
      .overview-cards {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
  `],
})
export class DashboardPageComponent implements OnInit {
  private readonly session = inject(SessionService);
  private readonly api = inject(ApiClient, { optional: true });
  readonly student = computed(() => this.session.current()?.user);
  readonly firstName = computed(() => this.student()?.fullName?.trim().split(/\s+/)[0] || 'learner');
  readonly preview = computed(() => this.session.previewRole() === 'student');
  readonly liveAccuracy = signal<string | null>(null);
  readonly liveAttemptsCount = signal<string | null>(null);
  readonly liveUnreadCount = signal<string | null>(null);
  readonly liveCourses = signal<readonly { id: string; title: string; grade: number; medium: string; teacherName: string; batchName: string }[]>([]);
  readonly stats = computed(() => [
    { label: 'Mock Exams Taken', sample: '12', live: this.liveAttemptsCount(), icon: '☑' },
    { label: 'Enrolled Classes', sample: '2', live: String(this.liveCourses().length), icon: '▤' },
    { label: 'Unread Alerts', sample: '3', live: this.liveUnreadCount(), icon: '♨' },
  ]);
  readonly shortcuts = [
    { label: 'Find Teachers', icon: '⌕', color: 'indigo', path: '/student/teachers' },
    { label: 'MCQ Practice', icon: 'Xact', color: 'blue', path: '/student/xact' },
    { label: 'Browse Courses', icon: '▧', color: 'green', path: '/student/subjects' },
    { label: 'Assessments', icon: '☑', color: 'orange', path: '/student/assignments' },
    { label: 'Ask AI', icon: '✧', color: 'indigo', path: '/student/ai-assistant' },
    { label: 'My Progress', icon: '▦', color: 'pink', path: '/student/progress' },
  ];
  readonly courses = [{ name: 'Combined Mathematics' }, { name: 'Physics' }];
  readonly tasks = ['Complete Mathematics revision', 'Submit Science assignment', 'Take English practice test', 'Revise past papers'];

  ngOnInit(): void {
    if (this.preview() || !this.api || !this.session.current()?.accessToken) return;
    forkJoin({
      enrollments: this.api
        .get<{ items: { class: { id: string; title: string; grade: number; medium: string }; batch: { batchName: string }; teacher: { name: string } }[] }>('/students/me/enrollments?page=1&pageSize=6')
        .pipe(catchError(() => of(null))),
      attempts: this.api
        .get<{ items: { scorePercent?: number | null }[]; totalCount?: number }>('/xact/me/attempts?page=1&pageSize=10')
        .pipe(catchError(() => of(null))),
      unread: this.api
        .get<{ unreadCount: number }>('/notifications/unread-count')
        .pipe(catchError(() => of(null))),
    }).subscribe(({ enrollments, attempts, unread }) => {
      if (enrollments?.items) {
        this.liveCourses.set(
          enrollments.items.map((e) => ({
            id: e.class.id,
            title: e.class.title,
            grade: e.class.grade,
            medium: e.class.medium,
            teacherName: e.teacher?.name ?? 'Tutor',
            batchName: e.batch?.batchName ?? 'Batch',
          })),
        );
      }
      if (attempts) {
        const count = attempts.totalCount ?? attempts.items?.length ?? 0;
        this.liveAttemptsCount.set(String(count));
        const scored = (attempts.items ?? []).filter((a) => typeof a.scorePercent === 'number');
        if (scored.length > 0) {
          const avg = Math.round(scored.reduce((acc, a) => acc + (a.scorePercent ?? 0), 0) / scored.length);
          this.liveAccuracy.set(`${avg}%`);
        }
      }
      if (unread && typeof unread.unreadCount === 'number') {
        this.liveUnreadCount.set(String(unread.unreadCount));
      }
    });
  }
}
