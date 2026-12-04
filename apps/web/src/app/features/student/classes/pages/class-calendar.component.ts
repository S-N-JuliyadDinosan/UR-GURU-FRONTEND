import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LoadState } from '@ur/models/load-state';
import { StatePanelComponent } from '@ur/ui/components/state-panel.component';
import {
  ClassSessionItem,
  DevPreviewScenario,
} from '../models/student-classes.model';
import { StudentClassesService } from '../services/student-classes.service';

type CalendarTab = 'Week' | 'Month' | 'List';
type ViewMode = 'upcoming' | 'by-date';

@Component({
  selector: 'ur-student-class-calendar',
  imports: [RouterLink, StatePanelComponent, TranslocoPipe],
  styleUrl: '../classes.styles.scss',
  template: `
    <div class="classes-page">
      <header class="page-header">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="a-kicker">DEV 4 · R1 · BR-05 · CL-03</div>
            <h2 class="a-title">{{ 'calendar.title' | transloco }}</h2>
            <p class="a-sub">{{ 'calendar.subtitle' | transloco }}</p>
          </div>
          <div class="nav-actions">
            <a class="btn secondary medium" routerLink="/student/classes">
              {{ 'classes.backToClasses' | transloco }}
            </a>
          </div>
        </div>
      </header>

      @if (classesService.isPreviewMode) {
        <section class="preview-bar" aria-label="Development preview controls">
          <span class="meta">{{ 'common.devPreviewData' | transloco }}</span>
          <div class="preview-actions" role="group" aria-label="Preview state">
            <button
              type="button"
              class="tab-btn"
              [attr.aria-pressed]="scenario() === 'default'"
              (click)="load('default')"
            >
              {{ 'common.sampleData' | transloco }}
            </button>
            <button
              type="button"
              class="tab-btn"
              [attr.aria-pressed]="scenario() === 'loading'"
              (click)="load('loading')"
            >
              {{ 'common.loading' | transloco }}
            </button>
            <button
              type="button"
              class="tab-btn"
              [attr.aria-pressed]="scenario() === 'empty'"
              (click)="load('empty')"
            >
              {{ 'common.empty' | transloco }}
            </button>
            <button
              type="button"
              class="tab-btn"
              [attr.aria-pressed]="scenario() === 'error'"
              (click)="load('error')"
            >
              {{ 'common.error' | transloco }}
            </button>
          </div>
        </section>
      }

      @switch (state().status) {
        @case ('idle') {
          <ur-state-panel state="loading" [message]="'common.loading' | transloco" />
        }
        @case ('loading') {
          <ur-state-panel state="loading" [message]="'common.loading' | transloco" />
        }
        @case ('error') {
          <ur-state-panel
            state="error"
            [message]="errorMessage()"
            (retry)="retry()"
          />
        }
        @case ('empty') {
          <section class="card soft" role="status" style="text-align: center; padding: 32px 16px;">
            <div style="font-size: 32px; margin-bottom: 8px;">⌕</div>
            <h3 style="margin: 0 0 6px; font-size: 18px; color: #07173f;">{{ 'calendar.noSessions' | transloco }}</h3>
            <p class="a-sub" style="max-width: 480px; margin: 0 auto 16px;">
              {{ 'calendar.noSessionsDesc' | transloco }}
            </p>
            <div style="display: flex; justify-content: center; gap: 10px;">
              <a class="btn" routerLink="/student/classes">{{ 'classes.backToClasses' | transloco }}</a>
            </div>
          </section>
        }
        @case ('success') {
          <!-- View tabs matching prototype calendarTabs() -->
          <div class="calendar-tabs" role="tablist" aria-label="Calendar view">
            <button
              type="button"
              role="tab"
              [class.on]="currentTab() === 'Week'"
              [attr.aria-selected]="currentTab() === 'Week'"
              (click)="setTab('Week')"
            >
              {{ 'calendar.weekTab' | transloco }}
            </button>
            <button
              type="button"
              role="tab"
              [class.on]="currentTab() === 'Month'"
              [attr.aria-selected]="currentTab() === 'Month'"
              (click)="setTab('Month')"
            >
              {{ 'calendar.monthTab' | transloco }}
            </button>
            <button
              type="button"
              role="tab"
              [class.on]="currentTab() === 'List'"
              [attr.aria-selected]="currentTab() === 'List'"
              (click)="setTab('List')"
            >
              {{ 'calendar.listTab' | transloco }}
            </button>
          </div>

          <!-- Main calendar card matching prototype classCalendar() -->
          <section class="card timetable-card">
            @if (currentTab() === 'List') {
              <div style="display: grid; gap: 8px;">
                @for (session of sessions(); track session.sessionId) {
                  <button
                    type="button"
                    class="calendar-session"
                    [class.on]="selectedSession()?.sessionId === session.sessionId"
                    (click)="selectSession(session)"
                  >
                    <div>
                      <b>{{ session.displayDate }} · {{ session.classTitle }}</b>
                      <small>{{ session.startTime }} – {{ session.endTime }} ({{ session.timezone }}) · {{ session.teacherName }}</small>
                    </div>
                    <span class="badge" [class]="'status-' + session.status">
                      {{ session.statusLabel }}
                    </span>
                  </button>
                }
              </div>
            } @else {
              <p class="hint" style="margin-top: 0; margin-bottom: 8px;">
                {{ currentTab() === 'Week' ? ('calendar.weekOfNovember' | transloco: { day: weekStartDay() }) : ('calendar.novemberMonth' | transloco) }} · {{ 'calendar.sampleTimetable' | transloco }}
              </p>

              <div class="calendar">
                <div class="head">S</div>
                <div class="head">M</div>
                <div class="head">T</div>
                <div class="head">W</div>
                <div class="head">T</div>
                <div class="head">F</div>
                <div class="head">S</div>

                @for (day of calendarDays(); track $index) {
                  @if (day > 0 && day <= 30) {
                    <button
                      type="button"
                      class="day"
                      [class.selected]="selectedDay() === day"
                      [attr.aria-label]="'November ' + day + ', ' + getSessionsForDay(day).length + ' classes'"
                      [attr.aria-pressed]="selectedDay() === day"
                      (click)="selectDay(day)"
                    >
                      <span>{{ day }}</span>
                      @if (getSessionsForDay(day).length > 0) {
                        <span class="dot-row" aria-hidden="true">
                          @for (dot of [1, 2].slice(0, getSessionsForDay(day).length); track $index) {
                            <i class="class-dot"></i>
                          }
                        </span>
                      }
                    </button>
                  } @else {
                    <span></span>
                  }
                }
              </div>
            }
          </section>

          <!-- Selected Day Sessions and Details matching prototype calendarDetails() -->
          <div class="a-sec">
            {{ 'calendar.dayClassesHeading' | transloco: { day: selectedDay() } }}
            <span>{{ 'calendar.scheduledCount' | transloco: { count: daySessions().length } }}</span>
          </div>

          @if (daySessions().length === 0) {
            <section class="card soft">
              <p class="hint" style="margin: 0;">{{ 'calendar.noSampleClassesOnDate' | transloco }}</p>
            </section>
          } @else {
            <div style="display: grid; gap: 8px;">
              @for (sess of daySessions(); track sess.sessionId) {
                <div style="display: flex; gap: 8px; align-items: center;">
                  <button
                    type="button"
                    class="calendar-session"
                    style="flex: 1; margin-bottom: 0;"
                    [class.on]="selectedSession()?.sessionId === sess.sessionId"
                    (click)="selectSession(sess)"
                  >
                    <div>
                      <b>{{ sess.classTitle }}</b>
                      <small>{{ sess.startTime }} – {{ sess.endTime }} ({{ sess.timezone }}) · {{ sess.teacherName }}</small>
                    </div>
                    <span class="badge" [class]="'status-' + sess.status">
                      {{ sess.statusLabel }}
                    </span>
                  </button>
                  <a
                    class="session-card btn secondary medium"
                    [routerLink]="['/student/classes', sess.classId]"
                    [attr.aria-label]="'Open ' + sess.classTitle"
                  >
                    {{ 'calendar.viewAction' | transloco }}
                  </a>
                </div>
              }
            </div>
          }

          <!-- Selected Session Detail Card -->
          @if (selectedSession(); as s) {
            <section class="card session-detail-card">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 10px; margin-bottom: 12px;">
                <div>
                  <h4 style="margin: 0 0 4px;">{{ s.classTitle }}</h4>
                  <p class="hint" style="margin: 0;">{{ s.topic }}</p>
                </div>
                <a class="session-card btn medium" [routerLink]="['/student/classes', s.classId]">
                  {{ 'calendar.openClassDetail' | transloco }}
                </a>
              </div>

              <div class="detail-specs">
                <div class="spec-row">
                  <span class="label">{{ 'calendar.date' | transloco }}</span>
                  <span class="value">{{ s.displayDate }}</span>
                </div>
                <div class="spec-row">
                  <span class="label">{{ 'calendar.time' | transloco }}</span>
                  <span class="value">{{ s.startTime }} – {{ s.endTime }}</span>
                </div>
                <div class="spec-row">
                  <span class="label">{{ 'calendar.timezone' | transloco }}</span>
                  <span class="value">{{ s.timezone }}</span>
                </div>
                <div class="spec-row">
                  <span class="label">{{ 'calendar.teacher' | transloco }}</span>
                  <span class="value">{{ s.teacherName }}</span>
                </div>
                <div class="spec-row">
                  <span class="label">{{ 'calendar.status' | transloco }}</span>
                  <span class="value">
                    <span class="badge" [class]="'status-' + s.status">{{ s.statusLabel }}</span>
                  </span>
                </div>
                <div class="spec-row">
                  <span class="label">{{ 'calendar.format' | transloco }}</span>
                  <span class="value">{{ 'calendar.formatOnlineSample' | transloco }}</span>
                </div>
              </div>
            </section>
          }

          <!-- Extra sessions list for 'by-date' view -->
          @if (viewMode() === 'by-date') {
            <section class="card" style="margin-top: 14px;">
              <h4 style="margin: 0 0 10px; font-size: 15px; color: #07173f;">{{ 'calendar.allSessionsByDate' | transloco }}</h4>
              <div style="display: grid; gap: 8px;">
                @for (item of sessions(); track item.sessionId) {
                  <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 13px;">
                    <div>
                      <strong>{{ item.displayDate }}</strong> · {{ item.classTitle }}
                      <div class="hint">{{ item.startTime }} – {{ item.endTime }} ({{ item.timezone }})</div>
                    </div>
                    <a class="session-card btn secondary medium" [routerLink]="['/student/classes', item.classId]">
                      {{ 'calendar.viewClassAction' | transloco }}
                    </a>
                  </div>
                }
              </div>
            </section>
          }

          <p class="hint" style="margin-top: 14px;">
            {{ 'calendar.sampleDataDisclaimer' | transloco }}
          </p>
        }
      }
    </div>
  `,
})
export class ClassCalendarPageComponent implements OnInit {
  protected readonly classesService = inject(StudentClassesService);

  readonly scenario = signal<DevPreviewScenario>('default');
  readonly currentTab = signal<CalendarTab>('Month');
  readonly viewMode = signal<ViewMode>('upcoming');
  readonly selectedDay = signal<number>(28);
  readonly selectedSessionId = signal<string>('ses-math-12-01');

  readonly state = signal<LoadState<readonly ClassSessionItem[]>>({
    status: 'idle',
  });

  readonly sessions = computed<readonly ClassSessionItem[]>(() => {
    const s = this.state();
    return s.status === 'success' ? s.data : [];
  });

  readonly daySessions = computed<readonly ClassSessionItem[]>(() => {
    const day = this.selectedDay();
    return this.sessions().filter((s) => {
      const match = s.dateIso.match(/\d{4}-\d{2}-(\d{2})/);
      return match ? parseInt(match[1], 10) === day : false;
    });
  });

  readonly selectedSession = computed<ClassSessionItem | null>(() => {
    const id = this.selectedSessionId();
    const list = this.sessions();
    return list.find((s) => s.sessionId === id) ?? list[0] ?? null;
  });

  readonly weekStartDay = computed(() => {
    const day = this.selectedDay();
    const dayOfWeek = new Date(2026, 10, day).getDay();
    return Math.max(1, day - dayOfWeek);
  });

  readonly calendarDays = computed<number[]>(() => {
    const tab = this.currentTab();
    if (tab === 'Week') {
      const start = this.weekStartDay();
      return Array.from({ length: 7 }, (_, i) => start + i);
    }
    // Month: Nov 2026 starts on Sunday (day 0)
    return Array.from({ length: 35 }, (_, i) => (i < 30 ? i + 1 : 0));
  });

  readonly errorMessage = computed(() => {
    const s = this.state();
    return s.status === 'error' ? s.message : 'Failed to load class sessions.';
  });

  ngOnInit(): void {
    void this.load('default');
  }

  async load(scenario: DevPreviewScenario): Promise<void> {
    this.scenario.set(scenario);
    this.state.set({ status: 'loading' });
    try {
      const data = await this.classesService.getUpcomingSessions(scenario);
      if (data.length === 0) {
        this.state.set({ status: 'empty' });
      } else {
        this.state.set({ status: 'success', data });
        if (!this.selectedSessionId() && data.length > 0) {
          this.selectedSessionId.set(data[0].sessionId);
          const match = data[0].dateIso.match(/\d{4}-\d{2}-(\d{2})/);
          if (match) this.selectedDay.set(parseInt(match[1], 10));
        }
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach the classes service. Please try again.';
      this.state.set({ status: 'error', message });
    }
  }

  retry(): void {
    void this.load(this.scenario());
  }

  setTab(tab: CalendarTab): void {
    this.currentTab.set(tab);
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  selectDay(day: number): void {
    this.selectedDay.set(day);
    const dayMatches = this.getSessionsForDay(day);
    if (dayMatches.length > 0) {
      this.selectedSessionId.set(dayMatches[0].sessionId);
    }
  }

  selectSession(session: ClassSessionItem): void {
    this.selectedSessionId.set(session.sessionId);
    const match = session.dateIso.match(/\d{4}-\d{2}-(\d{2})/);
    if (match) this.selectedDay.set(parseInt(match[1], 10));
  }

  getSessionsForDay(day: number): ClassSessionItem[] {
    return this.sessions().filter((s) => {
      const match = s.dateIso.match(/\d{4}-\d{2}-(\d{2})/);
      return match ? parseInt(match[1], 10) === day : false;
    });
  }
}
export { ClassCalendarPageComponent as ClassCalendarComponent };
