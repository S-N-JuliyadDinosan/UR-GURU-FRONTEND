import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-student-dashboard',
  imports: [RouterLink, TranslocoPipe],
  template: `
    <div class="home">
      <div class="home-main">
      <section class="hero">
        <div>
          <h1>{{ 'welcomeBack' | transloco: { name: firstName() } }} <span aria-hidden="true">👋</span></h1>
          <p>{{ 'learningGoal' | transloco }}</p>
          @if (student()?.grade && student()?.medium) {
            <span class="grade">{{ 'gradeAndMedium' | transloco: { grade: student()?.grade, medium: ((student()?.medium || '').toLowerCase() | transloco) } }}</span>
          } @else {
            <a class="grade" routerLink="/student/onboarding">{{ 'setupAcademic' | transloco }}</a>
          }
          <span class="grade syllabus">{{ 'syllabus' | transloco }}</span>
        </div>
        <img src="/assets/student-hero-blue-cutout.png" alt="" fetchpriority="high">
      </section>

      <section aria-labelledby="quick-actions">
        <div class="section-heading feature-title">
          <h2 id="quick-actions"><span aria-hidden="true">ϟ</span> {{ 'quickActions' | transloco }}</h2>
          <a routerLink="/student/subjects">{{ 'exploreMore' | transloco }}</a>
        </div>
        <nav class="shortcuts" [attr.aria-label]="'learningShortcuts' | transloco">
        @for (item of shortcuts; track item.label) {
          @if (item.path) {
            <a [routerLink]="item.path" [class]="item.color">
              <span aria-hidden="true">{{ item.icon }}</span>{{ item.label }}
            </a>
          } @else {
            <div [class]="item.color">
              <span aria-hidden="true">{{ item.icon }}</span>{{ item.label }}
              <small>{{ 'unavailable' | transloco }}</small>
            </div>
          }
        }
        </nav>
      </section>

      <section aria-labelledby="performance">
        <div class="section-heading feature-title">
          <h2 id="performance"><span aria-hidden="true">▥</span> {{ 'performance' | transloco }}</h2>
          <a routerLink="/student/progress">View Analytics →</a>
        </div>
        <div class="performance-panel">
          <div class="accuracy" [class.sample]="preview()">
            <div><strong>{{ preview() ? '82%' : '—' }}</strong><small>{{ 'accuracy' | transloco }}</small></div>
          </div>
          <ul>
            @for (stat of stats; track stat.label) {
              <li><span aria-hidden="true">{{ stat.icon }}</span><strong>{{ preview() ? stat.sample : '—' }}</strong>{{ stat.label }}</li>
            }
          </ul>
        </div>
        <p class="caption">{{ (preview() ? 'sampleStatistics' : 'performanceUnavailable') | transloco }}</p>
      </section>

      <section aria-labelledby="courses">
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
        } @else {
          <p class="course-empty">{{ 'openCourses' | transloco }}</p>
        }
      </section>
      <div class="home-bottom">
        <section class="panel">
          <div class="section-heading"><h2>{{ 'upcomingLive' | transloco }}</h2><a routerLink="/student/classes">{{ 'viewSchedule' | transloco }}</a></div>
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

      <section class="forum-banner" aria-labelledby="forum-cta-heading">
        <div>
          <span class="forum-kicker">LEARN TOGETHER</span>
          <h2 id="forum-cta-heading">Stuck on a question?</h2>
          <p>Ask the anonymous student community and get help from fellow A/L learners.</p>
        </div>
        <a class="forum-cta" routerLink="/student/forum">Open Student Forum →</a>
      </section>
      </div>
      <aside class="home-side" [attr.aria-label]="'learningOverview' | transloco">
        <section class="panel highlight">
          <h2>{{ 'examReadiness' | transloco }}</h2>
          <h3>{{ 'stayOnTrack' | transloco }}</h3>
          <p>{{ 'planRevision' | transloco }}</p>
          <a class="panel-action" routerLink="/student/exam-readiness">Open Exam Readiness →</a>
        </section>
        <section class="panel">
          <div class="section-heading"><h2>{{ 'myTasks' | transloco }}</h2><a routerLink="/student/assignments">{{ 'viewAll' | transloco }}</a></div>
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
          <div class="section-heading"><h2>{{ 'recommendedTeachers' | transloco }}</h2><a routerLink="/student/teachers">{{ 'findTeachers' | transloco }}</a></div>
          @if (preview()) { <p>Ms. Nirmala S. · Sample mathematics teacher</p> }
          @else { <p>{{ 'exploreTeachers' | transloco }}</p> }
        </section>
      </aside>
    </div>
  `,
  styles: [`
    .home { max-width:1320px; margin:0 auto; padding:16px 16px 28px; display:grid; gap:16px; }
    .home-main, .home-side, .home-bottom { display:grid; align-content:start; gap:16px; min-width:0; }
    .home-side, .home-bottom, .syllabus { display:none; }
    h1,h2,p { margin:0; }
    h1 { font-size:clamp(1.15rem,3vw,2rem); line-height:1.25; }
    h2 { font-size:.98rem; margin-bottom:10px; }
    .hero { min-height:clamp(162px, 27vw, 220px); display:flex; align-items:center; justify-content:space-between;
      overflow:hidden; border-radius:24px; color:#fff; background:var(--dev3-gradient); }
    .hero div { padding:16px; }
    .hero p { font-size:.9rem; margin:8px 0 11px; }
    .hero img { align-self:end; width:36%; max-width:218px; height:clamp(130px,25vw,204px);
      object-fit:contain; object-position:bottom right; }
    .grade { display:inline-block; padding:6px 12px; color:#1243aa; background:#fff; border-radius:999px;
      font-size:.72rem; font-weight:700; }
    .shortcuts,.courses { display:grid; gap:10px; grid-template-columns:repeat(3,minmax(0,1fr)); }
    .caption { margin-top:6px; color:#526487; font-size:.72rem; }
    .shortcuts > * { min-height:clamp(86px, 15vw, 122px); border:1px solid #bce3ff; border-radius:20px; display:grid;
      justify-items:center; align-content:center; gap:5px; text-align:center; text-decoration:none;
      padding:6px; font-size:clamp(.72rem, 1.5vw, .93rem); font-weight:800; }
    .shortcuts span { font-size:clamp(1.35rem, 3vw, 2rem); }
    .shortcuts small { font-size:.59rem; }
    .indigo,.sky { background:linear-gradient(135deg,#e5f6ff,#d3effb); color:#064ebd; }
    .blue { background:var(--dev3-action-gradient); color:#fff; }
    .green { background:linear-gradient(135deg,#e3faf6,#c7f4ef); color:#087456; }
    .orange { background:#fff0e3; color:#a5441c; } .pink { background:#eeedff; color:#1948bc; }
    .section-heading { display:flex; justify-content:space-between; align-items:baseline; gap:8px; }
    .section-heading a { color:var(--dev3-blue); font-size:.8rem; font-weight:800; }
    .feature-title { align-items:center; margin-bottom:12px; }
    .feature-title h2 { display:flex; align-items:center; gap:10px; margin:0; font-size:clamp(1rem, 3vw, 1.4rem); font-weight:900; }
    .feature-title h2 span { display:grid; place-items:center; flex:none; width:36px; height:36px;
      border-radius:12px; background:var(--dev3-action-gradient); color:white; }
    .performance-panel { display:grid; grid-template-columns:minmax(82px,1fr) minmax(0,1.65fr); align-items:center;
      gap:clamp(8px, 2vw, 20px); padding:clamp(10px, 2.5vw, 22px); border:1px solid #a5dcff;
      border-radius:22px; background:linear-gradient(135deg,#fafdff,#b4eaff); }
    .accuracy { width:min(100%,150px); aspect-ratio:1; border-radius:50%; margin:auto;
      background:#d7e9f7; display:grid; place-items:center; padding:10%; box-sizing:border-box; }
    .accuracy.sample { background:conic-gradient(#104cd5 35%,#00a2e8 82%,#d7e9f7 82%); }
    .accuracy > div { width:100%; height:100%; border-radius:50%; background:#f4fbff;
      display:grid; place-content:center; text-align:center; }
    .accuracy strong { font-size:clamp(1rem,4vw,2rem); line-height:1.1; }
    .accuracy small { font-size:clamp(.54rem,1.5vw,.74rem); }
    .performance-panel ul { list-style:none; border-left:1px solid #2381eb; margin:0; padding:0 0 0 9px; display:grid; gap:6px; }
    .performance-panel li { display:flex; flex-wrap:wrap; align-items:center; gap:5px; background:#f8fcff;
      border-radius:999px; padding:7px 9px; font-size:clamp(.62rem,1.5vw,.82rem); }
    .performance-panel li span { color:#075bd0; font-weight:800; }
    .courses { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .courses article,.course-empty { overflow:hidden; border:1px solid #dce6f8; border-radius:14px; background:#fff; }
    .course-banner,.course-details { display:grid; gap:5px; padding:10px; font-size:.78rem; }
    .course-banner { color:#fff; background:linear-gradient(105deg,#265db5,#4882cc); }
    article:nth-child(2) .course-banner { background:linear-gradient(105deg,#415cb0,#667fd0); }
    .course-details small,.course-empty { color:#526487; }
    .course-empty { padding:16px; }
    .panel { background:#fff; border:1px solid #d6e4f7; border-radius:15px; padding:16px; }
    .panel p, .panel small { color:#526487; line-height:1.45; }
    .panel h3 { margin:0 0 8px; }
    .highlight { background:linear-gradient(140deg,#fff,#e5f4ff); }
    .assistant { background:linear-gradient(140deg,#f4efff,#eaf4ff); }
    .panel-action { display:inline-block; margin-top:10px; color:var(--dev3-blue); font-size:.82rem; font-weight:800; text-decoration:none; }
    .forum-banner { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:14px;
      padding:18px 20px; border-radius:18px; background:linear-gradient(125deg,#1e3a8a,#2563eb); color:#fff; }
    .forum-kicker { display:inline-block; font-size:.68rem; font-weight:800; letter-spacing:.09em; opacity:.88; margin-bottom:4px; }
    .forum-banner h2 { margin:0 0 4px; font-size:1.1rem; color:#fff; }
    .forum-banner p { margin:0; font-size:.85rem; color:#dbeafe; }
    .forum-cta { display:inline-flex; align-items:center; padding:9px 16px; border-radius:11px; background:#fff;
      color:#1d4ed8; font-size:.84rem; font-weight:800; text-decoration:none; white-space:nowrap; }
    .task { display:flex; align-items:center; gap:8px; padding:8px 0; font-size:.84rem; }
    @media (min-width:761px) {
      .home { padding:28px 32px; gap:20px; }
      .hero div { padding:24px; }
      .home-side, .home-bottom { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); }
      .syllabus { display:inline-block; margin-inline-start:6px; }
    }
    @media (min-width:1201px) {
      .home { grid-template-columns:minmax(0,1fr) minmax(230px,315px); }
      .home-side { grid-template-columns:1fr; }
    }
  `],
})
export class DashboardPageComponent {
  private readonly session = inject(SessionService);
  readonly student = computed(() => this.session.current()?.user);
  readonly firstName = computed(() => this.student()?.fullName?.trim().split(/\s+/)[0] || 'learner');
  readonly preview = computed(() => this.session.previewRole() === 'student');
  readonly stats = [
    { label: 'Mock Exams Taken', sample: '12', icon: '☑' },
    { label: 'Overall Streak', sample: '18 days', icon: '♨' },
    { label: 'Needs Revision', sample: '4 topics', icon: '▤' },
  ];
  readonly shortcuts = [
    { label: 'Find Teachers', icon: '⌕', color: 'indigo', path: '/student/teachers' },
    { label: 'MCQ Practice', icon: 'Xact', color: 'blue', path: '/student/xact' },
    { label: 'Browse Courses', icon: '▧', color: 'green', path: '/student/subjects' },
    { label: 'Assessments', icon: '☑', color: 'orange', path: '/student/assignments' },
    { label: 'Ask AI', icon: '✧', color: 'sky', path: '/student/ai-assistant' },
    { label: 'My Progress', icon: '▦', color: 'pink', path: '/student/progress' },
  ];
  readonly courses = [{ name: 'Combined Mathematics' }, { name: 'Physics' }];
  readonly tasks = ['Complete Mathematics revision', 'Submit Science assignment', 'Take English practice test', 'Revise past papers'];
}
