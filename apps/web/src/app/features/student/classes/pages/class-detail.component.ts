import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { StatePanelComponent } from '@ur/ui/components/state-panel.component';
import {
  DevPreviewScenario,
  EnrolledClassDetail,
} from '../models/student-classes.model';
import { StudentClassesService } from '../services/student-classes.service';

type ClassDetailState =
  | { status: 'loading' }
  | { status: 'success'; data: EnrolledClassDetail }
  | { status: 'not-found'; classId: string }
  | { status: 'error'; message: string };

@Component({
  selector: 'ur-student-class-detail',
  imports: [RouterLink, StatePanelComponent, TranslocoPipe],
  styleUrl: '../classes.styles.scss',
  template: `
    <div class="classes-page">
      <nav class="nav-actions" aria-label="Class detail navigation">
        <a class="btn secondary medium" routerLink="/student/classes">
          {{ 'classes.backToClasses' | transloco }}
        </a>
        <a class="btn secondary medium" routerLink="/student/classes/calendar">
          {{ 'classes.calendarForward' | transloco }}
        </a>
      </nav>

      @if (classesService.isPreviewMode) {
        <section class="preview-bar" aria-label="Development preview controls">
          <span class="meta">{{ 'common.devPreviewData' | transloco }} · Class ID: {{ currentClassId() || 'none' }}</span>
          <div class="preview-actions" role="group" aria-label="Preview state">
            <button
              type="button"
              class="tab-btn"
              [attr.aria-pressed]="scenario() === 'default'"
              (click)="reload('default')"
            >
              {{ 'common.sampleData' | transloco }}
            </button>
            <button
              type="button"
              class="tab-btn"
              [attr.aria-pressed]="scenario() === 'loading'"
              (click)="reload('loading')"
            >
              {{ 'common.loading' | transloco }}
            </button>
            <button
              type="button"
              class="tab-btn"
              [attr.aria-pressed]="scenario() === 'error'"
              (click)="reload('error')"
            >
              {{ 'common.error' | transloco }}
            </button>
          </div>
        </section>
      }

      @switch (state().status) {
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
        @case ('not-found') {
          <section class="card soft" role="status" style="text-align: center; padding: 32px 16px;">
            <div class="a-kicker">DEV 4 · R1 · BR-05 · CL-02</div>
            <h2 class="a-title">{{ 'classes.classNotFound' | transloco }}</h2>
            <p class="a-sub">
              {{ 'classes.classNotFoundDesc' | transloco: { classId: currentClassId() } }}
            </p>
            <div style="display: flex; justify-content: center; gap: 10px;">
              <a class="btn" routerLink="/student/classes">{{ 'classes.backToClasses' | transloco }}</a>
              <a class="btn secondary" routerLink="/student/classes/calendar">{{ 'classes.calendarBtn' | transloco }}</a>
            </div>
          </section>
        }
        @case ('success') {
          @if (detail(); as cls) {
            <!-- Hero banner matching prototype .ec-hero with book & cap art -->
            <section class="ec-hero">
              <div>
                <div class="a-kicker">DEV 4 · R1 · BR-05 · CL-02 · {{ cls.stream }}</div>
                <h2>{{ cls.title }}</h2>
                <p>{{ cls.syllabusVersion }} · {{ cls.syllabusFocus }}</p>
              </div>
              <svg class="ec-hero-art" viewBox="0 0 120 100" aria-hidden="true">
                <defs>
                  <linearGradient id="ecBook" x2="1" y2="1">
                    <stop stop-color="#e8f5ff"/>
                    <stop offset="1" stop-color="#8cbcff"/>
                  </linearGradient>
                  <linearGradient id="ecCap" x2="1" y2="1">
                    <stop stop-color="#72b5ff"/>
                    <stop offset="1" stop-color="#1965e8"/>
                  </linearGradient>
                </defs>
                <path d="M25 72h73l-9 14H17l8-14Z" fill="#c4e0ff" stroke="#4c91f1" stroke-width="2"/>
                <path d="M19 72h73l6-13H25L19 72Z" fill="#fff" stroke="#4c91f1" stroke-width="2"/>
                <path d="M33 55h64l-7 13H26l7-13Z" fill="#d8ebff" stroke="#5a9bef" stroke-width="2"/>
                <path d="M26 55h65l6-12H32L26 55Z" fill="url(#ecBook)" stroke="#5a9bef" stroke-width="2"/>
                <path d="M43 33h42v19H43z" fill="#2679ee"/>
                <path d="m26 33 38-16 38 16-38 16-38-16Z" fill="url(#ecCap)" stroke="#1a65df" stroke-width="2"/>
                <path d="M102 34v23" fill="none" stroke="#bd8936" stroke-width="3"/>
                <circle cx="102" cy="59" r="4" fill="#d69b41"/>
              </svg>
            </section>

            <!-- Grade Card matching prototype .ec-grade-card -->
            <section class="ec-grade-card">
              <span class="ec-grade-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 6.5c-2.7-1.8-5.8-2-9-1v13c3.2-1 6.3-.8 9 1 2.7-1.8 5.8-2 9-1v-13c-3.2-1-6.3-.8-9 1Z"/>
                  <path d="M12 6.5v13"/>
                </svg>
              </span>
              <div>
                <h3>{{ cls.grade }} · {{ cls.subject }}</h3>
                <p>{{ cls.medium }} medium · {{ cls.scheduleSummary }} ({{ cls.timezone }})</p>
              </div>
            </section>

            <!-- Upcoming Session / Join Action matching prototype .ec-upcoming -->
            <section class="ec-upcoming">
              <span class="ec-upcoming-badge">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2"/>
                  <path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h3"/>
                </svg>
                {{ 'classes.upcomingEnrollments' | transloco }}
              </span>
              @if (cls.nextSession; as next) {
                <p>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2"/>
                    <path d="M7 3v4m10-4v4M3 10h18m-11 5h5"/>
                  </svg>
                  <span>{{ next.displayDate }} · {{ next.startTime }} – {{ next.endTime }}</span>
                </p>
                <div style="font-size: 13px; color: #536784;">
                  <strong>{{ 'classes.lessonTopic' | transloco }}:</strong> {{ next.topic }}
                </div>
              } @else {
                <p>{{ 'classes.noUpcomingSessionScheduled' | transloco }}</p>
              }
              <div class="join-btn-container">
                <button
                  type="button"
                  class="btn"
                  [disabled]="true"
                  [attr.aria-disabled]="true"
                  [title]="'classes.joinLiveClass' | transloco"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z"/></svg>
                  {{ 'classes.joinLiveClass' | transloco }}
                </button>
                <p class="join-status-note">{{ cls.joinStatusText }}</p>
              </div>
            </section>

            <!-- Tools Grid matching prototype .ec-tools -->
            <h2 class="ec-tools-heading">{{ 'classes.yourClassTools' | transloco }}</h2>
            <div class="ec-tools">
              <button type="button" class="ec-tool" routerLink="/student/classes/calendar">
                <span class="ec-tool-icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2"/>
                    <path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h3"/>
                  </svg>
                </span>
                <span class="ec-tool-arrow">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
                </span>
                <strong>{{ 'classes.toolScheduleTitle' | transloco }}</strong>
                <span class="ec-tool-desc">{{ 'classes.toolScheduleDesc' | transloco }}</span>
              </button>

              <button type="button" class="ec-tool" routerLink="/student/materials">
                <span class="ec-tool-icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="5" y="3" width="14" height="18" rx="2"/>
                    <path d="M8 7h8M8 11h8M8 15h5"/>
                  </svg>
                </span>
                <span class="ec-tool-arrow">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
                </span>
                <strong>{{ 'classes.toolMaterialsTitle' | transloco }}</strong>
                <span class="ec-tool-desc">{{ 'classes.toolMaterialsDesc' | transloco }}</span>
              </button>

              <button type="button" class="ec-tool" routerLink="/student/materials">
                <span class="ec-tool-icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>
                  </svg>
                </span>
                <span class="ec-tool-arrow">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
                </span>
                <strong>{{ 'classes.toolAiNotesTitle' | transloco }}</strong>
                <span class="ec-tool-desc">{{ 'classes.toolAiNotesDesc' | transloco }}</span>
              </button>

              <button type="button" class="ec-tool" routerLink="/student/assignments">
                <span class="ec-tool-icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>
                  </svg>
                </span>
                <span class="ec-tool-arrow">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
                </span>
                <strong>{{ 'classes.toolAssignmentsTitle' | transloco }}</strong>
                <span class="ec-tool-desc">{{ 'classes.toolAssignmentsDesc' | transloco }}</span>
              </button>
            </div>

            <!-- Two detail cards: Class & Teacher and Access & Enrollment Specs -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-top: 10px;">
              <section class="card">
                <h3 style="margin: 0 0 12px; font-size: 16px; font-weight: 700; color: #07173f;">
                  {{ 'classes.classAndTeacher' | transloco }}
                </h3>
                <div class="detail-specs">
                  <div class="spec-row">
                    <span class="label">{{ 'classes.subject' | transloco }}</span>
                    <span class="value">{{ cls.subject }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.teacher' | transloco }}</span>
                    <span class="value">{{ cls.teacherName }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.credential' | transloco }}</span>
                    <span class="value">{{ cls.teacherCredential }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.schedule' | transloco }}</span>
                    <span class="value">{{ cls.scheduleSummary }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.timezone' | transloco }}</span>
                    <span class="value">{{ cls.timezone }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.batchWindow' | transloco }}</span>
                    <span class="value">{{ cls.batchWindow }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.capacity' | transloco }}</span>
                    <span class="value">{{ cls.capacityLabel }}</span>
                  </div>
                </div>
              </section>

              <section class="card">
                <h3 style="margin: 0 0 12px; font-size: 16px; font-weight: 700; color: #07173f;">
                  {{ 'classes.accessAndNext' | transloco }}
                </h3>
                <div class="detail-specs">
                  <div class="spec-row">
                    <span class="label">{{ 'classes.accessStatus' | transloco }}</span>
                    <span class="value">
                      <span class="badge" [class]="'status-' + cls.enrollmentStatus">
                        {{ cls.accessStatusLabel }}
                      </span>
                    </span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.enrollmentNote' | transloco }}</span>
                    <span class="value">{{ cls.accessNote }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.batchReference' | transloco }}</span>
                    <span class="value"><code>{{ cls.batchId }}</code></span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.nextSession' | transloco }}</span>
                    <span class="value">
                      {{ cls.nextSession ? (cls.nextSession.displayDate + ' · ' + cls.nextSession.startTime + ' – ' + cls.nextSession.endTime) : ('classes.none' | transloco) }}
                    </span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.lessonTopic' | transloco }}</span>
                    <span class="value">{{ cls.nextSession ? cls.nextSession.topic : ('classes.none' | transloco) }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="label">{{ 'classes.sessionStatus' | transloco }}</span>
                    <span class="value">{{ cls.nextSession ? cls.nextSession.statusLabel : ('classes.none' | transloco) }}</span>
                  </div>
                </div>
              </section>
            </div>
          }
        }
      }
    </div>
  `,
})
export class ClassDetailPageComponent implements OnInit {
  protected readonly classesService = inject(StudentClassesService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly scenario = signal<DevPreviewScenario>('default');
  readonly currentClassId = signal<string>('');
  readonly state = signal<ClassDetailState>({ status: 'loading' });

  readonly detail = computed<EnrolledClassDetail | null>(() => {
    const s = this.state();
    return s.status === 'success' ? s.data : null;
  });

  readonly errorMessage = computed(() => {
    const s = this.state();
    return s.status === 'error' ? s.message : 'Failed to load class details.';
  });

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = params.get('classId') ?? '';
        this.currentClassId.set(id);
        void this.fetch(id, this.scenario());
      });
  }

  reload(scenario: DevPreviewScenario): void {
    this.scenario.set(scenario);
    void this.fetch(this.currentClassId(), scenario);
  }

  retry(): void {
    void this.fetch(this.currentClassId(), this.scenario());
  }

  private async fetch(classId: string, scenario: DevPreviewScenario): Promise<void> {
    if (!classId) {
      this.state.set({ status: 'not-found', classId: '' });
      return;
    }

    this.state.set({ status: 'loading' });
    try {
      const data = await this.classesService.getClassDetail(classId, scenario);
      if (!data) {
        this.state.set({ status: 'not-found', classId });
      } else {
        this.state.set({ status: 'success', data });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach the classes service. Please try again.';
      this.state.set({ status: 'error', message });
    }
  }
}
export { ClassDetailPageComponent as ClassDetailComponent };
