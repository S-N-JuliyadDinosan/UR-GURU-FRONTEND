import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LoadState } from '@ur/models/load-state';
import { StatePanelComponent } from '@ur/ui/components/state-panel.component';
import {
  DevPreviewScenario,
  EnrolledClassSummary,
  EnrollmentStatus,
} from '../models/student-classes.model';
import { StudentClassesService } from '../services/student-classes.service';

type StatusFilter = 'all' | EnrollmentStatus;

interface EnrollmentGroup {
  readonly status: EnrollmentStatus;
  readonly headingKey: string;
  readonly descKey: string;
  readonly items: readonly EnrolledClassSummary[];
}

const STATUS_KEYS: Record<EnrollmentStatus, { headingKey: string; descKey: string; pillKey: string }> = {
  active: {
    headingKey: 'classes.activeEnrollments',
    descKey: 'classes.activeDesc',
    pillKey: 'common.active',
  },
  upcoming: {
    headingKey: 'classes.upcomingEnrollments',
    descKey: 'classes.upcomingDesc',
    pillKey: 'common.upcoming',
  },
  past: {
    headingKey: 'classes.pastEnrollments',
    descKey: 'classes.pastDesc',
    pillKey: 'common.past',
  },
};

@Component({
  selector: 'ur-student-classes',
  imports: [RouterLink, StatePanelComponent, TranslocoPipe],
  styleUrl: '../classes.styles.scss',
  template: `
    <div class="classes-page">
      <header class="page-header">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="a-kicker">DEV 4 · R1 · BR-05 · CL-01</div>
            <h2 class="a-title">{{ 'classes.title' | transloco }}</h2>
            <p class="a-sub">{{ 'classes.subtitle' | transloco }}</p>
          </div>
          <div class="nav-actions">
            <a class="btn secondary medium" routerLink="/student/classes/calendar">
              {{ 'classes.calendarBtn' | transloco }} →
            </a>
          </div>
        </div>
      </header>

      <!-- Academic Summary Card matching prototype academicSummary() -->
      <section class="card soft academic-summary">
        <div>
          <b>{{ 'classes.academicSummaryTitle' | transloco }}</b>
          <p class="hint">{{ 'classes.academicSummarySub' | transloco }}</p>
        </div>
        <span class="badge">{{ 'classes.academicYearBadge' | transloco }}</span>
      </section>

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
            <div style="font-size: 32px; margin-bottom: 8px;">▤</div>
            <h3 style="margin: 0 0 6px; font-size: 18px; color: #07173f;">{{ 'classes.noEnrolled' | transloco }}</h3>
            <p class="a-sub" style="max-width: 480px; margin: 0 auto 16px;">
              {{ 'classes.noEnrolledDesc' | transloco }}
            </p>
            <div style="display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
              <a class="btn" routerLink="/student/teachers">{{ 'classes.exploreTeachers' | transloco }} →</a>
              <a class="btn secondary" routerLink="/student/classes/calendar">{{ 'classes.viewCalendar' | transloco }}</a>
            </div>
          </section>
        }
        @case ('success') {
          <nav class="filter-tabs" aria-label="Filter enrollments by status" role="tablist">
            <button
              type="button"
              class="filter-tab"
              role="tab"
              [attr.aria-selected]="activeFilter() === 'all'"
              (click)="setFilter('all')"
            >
              {{ 'common.all' | transloco }} ({{ allCount() }})
            </button>
            <button
              type="button"
              class="filter-tab"
              role="tab"
              [attr.aria-selected]="activeFilter() === 'active'"
              (click)="setFilter('active')"
            >
              {{ 'common.active' | transloco }} ({{ activeCount() }})
            </button>
            <button
              type="button"
              class="filter-tab"
              role="tab"
              [attr.aria-selected]="activeFilter() === 'upcoming'"
              (click)="setFilter('upcoming')"
            >
              {{ 'common.upcoming' | transloco }} ({{ upcomingCount() }})
            </button>
            <button
              type="button"
              class="filter-tab"
              role="tab"
              [attr.aria-selected]="activeFilter() === 'past'"
              (click)="setFilter('past')"
            >
              {{ 'common.past' | transloco }} ({{ pastCount() }})
            </button>
          </nav>

          @for (group of visibleGroups(); track group.status) {
            <section class="section-group" [attr.aria-labelledby]="'heading-' + group.status">
              <header class="section-group-header">
                <h3 class="section-group-title" [id]="'heading-' + group.status">
                  {{ group.headingKey | transloco }}
                </h3>
                <p class="section-group-description">{{ group.descKey | transloco }}</p>
              </header>

              <div class="class-grid">
                @for (item of group.items; track item.batchId) {
                  <article class="card class-card" [attr.data-class-id]="item.classId">
                    <div class="classitem">
                      <div class="subjecticon" aria-hidden="true">
                        {{ getSubjectIcon(item.subject) }}
                      </div>
                      <div class="classitem-body">
                        <div class="classitem-top">
                          <h4>{{ item.title }}</h4>
                          <span class="badge" [class]="'status-' + item.enrollmentStatus">
                            {{ getShortStatusKey(item.enrollmentStatus) | transloco }}
                          </span>
                        </div>
                        <p>{{ item.medium }} medium · {{ item.scheduleSummary }}</p>
                      </div>
                    </div>

                    <div class="class-meta-rows">
                      <div><strong>{{ 'classes.accessStatus' | transloco }}:</strong> {{ item.accessStatusLabel }}</div>
                      <div><strong>{{ 'classes.teacher' | transloco }}:</strong> {{ item.teacherName }}</div>
                      <div>
                        <strong>{{ 'classes.nextSession' | transloco }}:</strong>
                        {{ item.nextSession ? (item.nextSession.displayDate + ' · ' + item.nextSession.startTime) : ('classes.noUpcomingSession' | transloco) }}
                      </div>
                    </div>

                    <div style="display: flex; justify-content: flex-end;">
                      <a
                        class="btn medium"
                        [routerLink]="['/student/classes', item.classId]"
                        [queryParams]="{ batchId: item.batchId }"
                        [attr.aria-label]="('classes.viewClassDetail' | transloco) + ' ' + item.title"
                      >
                        {{ 'classes.viewClassDetail' | transloco }}
                      </a>
                    </div>
                  </article>
                }
              </div>
            </section>
          }
        }
      }
    </div>
  `,
})
export class ClassesPageComponent implements OnInit {
  protected readonly classesService = inject(StudentClassesService);

  readonly scenario = signal<DevPreviewScenario>('default');
  readonly activeFilter = signal<StatusFilter>('all');
  readonly state = signal<LoadState<readonly EnrolledClassSummary[]>>({
    status: 'idle',
  });

  private readonly enrollments = computed<readonly EnrolledClassSummary[]>(() => {
    const current = this.state();
    return current.status === 'success' ? current.data : [];
  });

  readonly allCount = computed(() => this.enrollments().length);
  readonly activeCount = computed(
    () => this.enrollments().filter((c) => c.enrollmentStatus === 'active').length,
  );
  readonly upcomingCount = computed(
    () => this.enrollments().filter((c) => c.enrollmentStatus === 'upcoming').length,
  );
  readonly pastCount = computed(
    () => this.enrollments().filter((c) => c.enrollmentStatus === 'past').length,
  );

  readonly visibleGroups = computed<readonly EnrollmentGroup[]>(() => {
    const list = this.enrollments();
    const filter = this.activeFilter();
    const statuses: EnrollmentStatus[] =
      filter === 'all'
        ? ['active', 'upcoming', 'past']
        : [filter];

    return statuses
      .map((status) => {
        const meta = STATUS_KEYS[status];
        return {
          status,
          headingKey: meta.headingKey,
          descKey: meta.descKey,
          items: list.filter((c) => c.enrollmentStatus === status),
        };
      })
      .filter((g) => g.items.length > 0);
  });

  readonly errorMessage = computed(() => {
    const current = this.state();
    return current.status === 'error'
      ? current.message
      : 'Failed to load enrolled classes.';
  });

  ngOnInit(): void {
    void this.load('default');
  }

  async load(scenario: DevPreviewScenario): Promise<void> {
    this.scenario.set(scenario);
    this.state.set({ status: 'loading' });
    try {
      const data = await this.classesService.getEnrollments(scenario);
      if (data.length === 0) {
        this.state.set({ status: 'empty' });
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

  retry(): void {
    void this.load('default');
  }

  setFilter(filter: StatusFilter): void {
    this.activeFilter.set(filter);
  }

  getSubjectIcon(subject: string): string {
    if (subject.toLowerCase().includes('math')) return '∑';
    if (subject.toLowerCase().includes('science') || subject.toLowerCase().includes('bio')) return '⚗';
    if (subject.toLowerCase().includes('physic')) return '⚛';
    if (subject.toLowerCase().includes('chem')) return '🧪';
    return '▤';
  }

  getShortStatusKey(status: EnrollmentStatus): string {
    return STATUS_KEYS[status].pillKey;
  }
}
export { ClassesPageComponent as ClassesComponent };
