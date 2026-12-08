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
  standalone: true,
  imports: [RouterLink, StatePanelComponent, TranslocoPipe],
  template: `
    <div class="classes-shell">
      <header class="classes-header">
        <div class="header-intro">
          <div class="header-row">
            <div class="header-copy">
              <h1 class="classes-title">{{ 'classes.title' | transloco }}</h1>
              <p class="classes-subtitle">{{ 'classes.subtitle' | transloco }}</p>
            </div>
            <div class="header-actions">
              <a class="btn-calendar" routerLink="/student/classes/calendar">
                {{ 'classes.calendarBtn' | transloco }} →
              </a>
            </div>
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
          <section class="empty-state-card" role="status">
            <h2>{{ 'classes.noEnrolled' | transloco }}</h2>
            <p>{{ 'classes.noEnrolledDesc' | transloco }}</p>
            <div class="empty-actions">
              <a class="btn-primary" routerLink="/student/subjects">
                {{ 'classes.exploreClasses' | transloco }} →
              </a>
              <a class="btn-secondary" routerLink="/student/classes/calendar">
                {{ 'classes.viewCalendar' | transloco }}
              </a>
            </div>
          </section>
        }
        @case ('success') {
          <nav class="filter-chips" aria-label="Filter enrollments by status" role="tablist">
            <button
              type="button"
              class="filter-chip"
              role="tab"
              [class.active]="activeFilter() === 'all'"
              [attr.aria-selected]="activeFilter() === 'all'"
              (click)="setFilter('all')"
            >
              {{ 'common.all' | transloco }} ({{ allCount() }})
            </button>
            <button
              type="button"
              class="filter-chip"
              role="tab"
              [class.active]="activeFilter() === 'active'"
              [attr.aria-selected]="activeFilter() === 'active'"
              (click)="setFilter('active')"
            >
              {{ 'common.active' | transloco }} ({{ activeCount() }})
            </button>
            <button
              type="button"
              class="filter-chip"
              role="tab"
              [class.active]="activeFilter() === 'upcoming'"
              [attr.aria-selected]="activeFilter() === 'upcoming'"
              (click)="setFilter('upcoming')"
            >
              {{ 'common.upcoming' | transloco }} ({{ upcomingCount() }})
            </button>
            <button
              type="button"
              class="filter-chip"
              role="tab"
              [class.active]="activeFilter() === 'past'"
              [attr.aria-selected]="activeFilter() === 'past'"
              (click)="setFilter('past')"
            >
              {{ 'common.past' | transloco }} ({{ pastCount() }})
            </button>
          </nav>

          @if (visibleGroups().length === 0) {
            <section class="empty-state-card" role="status">
              <p>{{ 'classes.noFilterMatches' | transloco }}</p>
              <button type="button" class="btn-secondary" (click)="setFilter('all')">
                {{ 'classes.showAll' | transloco }}
              </button>
            </section>
          } @else {
            @for (group of visibleGroups(); track group.status) {
              <section class="section-group" [attr.aria-labelledby]="'heading-' + group.status">
                <header class="section-group-header">
                  <h2 class="section-group-title" [id]="'heading-' + group.status">
                    {{ group.headingKey | transloco }}
                  </h2>
                  <p class="section-group-description">{{ group.descKey | transloco }}</p>
                </header>

                <div class="class-grid">
                  @for (item of group.items; track item.batchId) {
                    <article class="class-card" [attr.data-class-id]="item.classId">
                      <div class="card-badges">
                        @if (item.subject) {
                          <span class="subject-pill" [attr.data-tone]="subjectTone(item.subject)">
                            {{ item.subject }}
                          </span>
                        }
                        @if (item.grade || item.medium) {
                          <span class="meta-pill">
                            @if (item.grade) {
                              <span>{{ item.grade }}</span>
                            }
                            @if (item.grade && item.medium) {
                              <span aria-hidden="true"> · </span>
                            }
                            @if (item.medium) {
                              <span>{{ item.medium.toLowerCase() | transloco }}</span>
                            }
                          </span>
                        }
                        <span class="status-pill" [attr.data-status]="item.enrollmentStatus">
                          {{ getShortStatusKey(item.enrollmentStatus) | transloco }}
                        </span>
                      </div>

                      <h3 class="card-title">{{ item.title }}</h3>

                      @if (item.batchWindow) {
                        <p class="card-batch">{{ item.batchWindow }}</p>
                      }

                      <p class="card-schedule">
                        @if (item.nextSession) {
                          {{ item.nextSession.displayDate }} · {{ item.nextSession.startTime }}
                        } @else {
                          {{ item.scheduleSummary }}
                        }
                      </p>

                      <div class="card-footer">
                        <div class="teacher-row">
                          <span class="teacher-avatar" aria-hidden="true">{{ teacherInitials(item.teacherName) }}</span>
                          <span class="teacher-name">{{ item.teacherName }}</span>
                        </div>
                        <a
                          class="btn-view-class"
                          [routerLink]="['/student/classes', item.classId]"
                          [queryParams]="{ batchId: item.batchId }"
                          [attr.aria-label]="('classes.viewClass' | transloco) + ' ' + item.title"
                        >
                          {{ 'classes.viewClass' | transloco }}
                        </a>
                      </div>
                    </article>
                  }
                </div>
              </section>
            }
          }
        }
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100%;
      background: linear-gradient(180deg, #eaf2ff 0%, #f5f8fd 320px, #f8fafc 100%);
      color: #0f172a;
      overflow-x: clip;
    }

    .classes-shell {
      width: min(100%, 1200px);
      margin: 0 auto;
      padding: 24px clamp(16px, 4vw, 36px) 40px;
      display: grid;
      gap: 20px;
    }

    .classes-header {
      display: grid;
      gap: 8px;
    }

    .header-intro {
      display: grid;
      gap: 8px;
    }

    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }

    .header-copy {
      display: grid;
      gap: 4px;
    }

    .classes-title {
      margin: 0;
      font-size: clamp(1.7rem, 3.2vw, 2.3rem);
      font-weight: 800;
      color: #0d2254;
      line-height: 1.18;
    }

    .classes-subtitle {
      margin: 0;
      font-size: 14.5px;
      color: #475569;
      line-height: 1.45;
    }

    .btn-calendar,
    .btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #ffffff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
      border-radius: 10px;
      padding: 9px 16px;
      font-size: 13.5px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      min-height: 40px;
    }

    .btn-calendar:hover,
    .btn-secondary:hover {
      background: #eff6ff;
      border-color: #93c5fd;
    }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #0d47ff;
      color: #ffffff;
      border: none;
      border-radius: 10px;
      padding: 9px 18px;
      font-size: 13.5px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      min-height: 40px;
    }

    .btn-primary:hover {
      background: #1d4ed8;
    }

    .preview-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      background: #ffffff;
      border: 1px dashed #cbd5e1;
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 12px;
      color: #475569;
    }

    .preview-actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .tab-btn {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #1e293b;
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .tab-btn[aria-pressed='true'] {
      background: #0d47ff;
      border-color: #0d47ff;
      color: #ffffff;
    }

    .filter-chips {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .filter-chip {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1e293b;
      border-radius: 999px;
      padding: 7px 15px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      min-height: 36px;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }

    .filter-chip:hover {
      border-color: #93c5fd;
      background: #eff6ff;
    }

    .filter-chip.active {
      background: #0d47ff;
      border-color: #0d47ff;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(13, 71, 255, 0.25);
    }

    .section-group {
      display: grid;
      gap: 12px;
    }

    .section-group-header {
      display: grid;
      gap: 2px;
    }

    .section-group-title {
      margin: 0;
      font-size: 18px;
      font-weight: 750;
      color: #0f172a;
    }

    .section-group-description {
      margin: 0;
      font-size: 13px;
      color: #64748b;
    }

    .class-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      align-items: stretch;
    }

    .class-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
      min-width: 0;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .class-card:hover {
      border-color: #93c5fd;
      box-shadow: 0 8px 20px rgba(13, 71, 255, 0.08);
    }

    .card-badges {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .subject-pill,
    .meta-pill,
    .status-pill {
      font-size: 11.5px;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 999px;
    }

    .subject-pill {
      background: #eff6ff;
      color: #1d4ed8;
    }
    .subject-pill[data-tone='chem'] { background: #f5f3ff; color: #6d28d9; }
    .subject-pill[data-tone='bio'] { background: #f0fdf4; color: #15803d; }
    .subject-pill[data-tone='maths'] { background: #fffbeb; color: #b45309; }

    .meta-pill {
      background: #f1f5f9;
      color: #475569;
    }

    .status-pill {
      margin-left: auto;
      background: #f1f5f9;
      color: #334155;
    }
    .status-pill[data-status='active'] { background: #dcfce7; color: #166534; }
    .status-pill[data-status='upcoming'] { background: #dbeafe; color: #1e40af; }
    .status-pill[data-status='past'] { background: #f1f5f9; color: #475569; }

    .card-title {
      margin: 0;
      font-size: 16px;
      font-weight: 750;
      color: #0f172a;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }

    .card-batch,
    .card-schedule {
      margin: 0;
      font-size: 13px;
      color: #475569;
      line-height: 1.45;
      overflow-wrap: anywhere;
    }

    .card-batch {
      font-weight: 600;
      color: #334155;
    }

    .card-footer {
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid #f1f5f9;
      display: grid;
      gap: 10px;
    }

    .teacher-row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .teacher-avatar {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      background: #e0e7ff;
      color: #1e3a8a;
      font-size: 11px;
      font-weight: 700;
      display: inline-grid;
      place-items: center;
      flex-shrink: 0;
    }

    .teacher-name {
      font-size: 13px;
      font-weight: 600;
      color: #1e293b;
      overflow-wrap: anywhere;
    }

    .btn-view-class {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #0d47ff;
      color: #ffffff;
      border-radius: 10px;
      padding: 9px 14px;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
      min-height: 40px;
    }

    .btn-view-class:hover {
      background: #1d4ed8;
    }

    .empty-state-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 24px;
      display: grid;
      gap: 10px;
      justify-items: start;
    }

    .empty-state-card h2 {
      margin: 0;
      font-size: 18px;
      color: #0f172a;
    }

    .empty-state-card p {
      margin: 0;
      font-size: 14px;
      color: #475569;
    }

    .empty-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 4px;
    }

    button:focus-visible,
    a:focus-visible {
      outline: 2px solid #0d47ff;
      outline-offset: 2px;
    }

    @media (max-width: 1024px) {
      .class-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .class-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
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

  subjectTone(subject: string): 'bio' | 'chem' | 'phys' | 'maths' | 'default' {
    const lower = subject.toLowerCase();
    if (lower.includes('bio')) return 'bio';
    if (lower.includes('chem')) return 'chem';
    if (lower.includes('phys')) return 'phys';
    if (lower.includes('math')) return 'maths';
    return 'default';
  }

  teacherInitials(name: string): string {
    const parts = (name || 'T').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'T';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  getShortStatusKey(status: EnrollmentStatus): string {
    return STATUS_KEYS[status].pillKey;
  }
}
