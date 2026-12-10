import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';

type AssessmentTab = 'To do' | 'Submitted' | 'Results';

interface StudentAssignmentItem {
  assignmentId: string;
  paperId: string;
  paperTitle: string;
  subjectName: string;
  medium: string;
  durationMinutes: number;
  questionCount: number;
  teacherName: string;
  dueAtUtc?: string | null;
  attemptId?: string | null;
  attemptStatus: string;
  completedAtUtc?: string | null;
  score?: number | null;
}

@Component({
  selector: 'ur-student-assignments',
  imports: [DatePipe, RouterLink, TranslocoPipe],
  styleUrl: '../assignments.styles.scss',
  template: `
    <div class="assignments-shell">
      @if (!showSubmitView()) {
        <header class="assignments-hero">
          <h1 class="a-title">{{ 'assignments.title' | transloco }}</h1>
          <p class="a-sub">{{ 'assignments.subtitle' | transloco }}</p>
        </header>

        <div class="assessment-tabs" role="tablist" aria-label="Assessment status">
          <button
            type="button"
            role="tab"
            class="tab-pill"
            [class.on]="activeTab() === 'To do'"
            [attr.aria-selected]="activeTab() === 'To do'"
            (click)="activeTab.set('To do')"
          >
            {{ 'assignments.tabTodo' | transloco }}
          </button>
          <button
            type="button"
            role="tab"
            class="tab-pill"
            [class.on]="activeTab() === 'Submitted'"
            [attr.aria-selected]="activeTab() === 'Submitted'"
            (click)="activeTab.set('Submitted')"
          >
            {{ 'assignments.tabSubmitted' | transloco }}
          </button>
          <button
            type="button"
            role="tab"
            class="tab-pill"
            [class.on]="activeTab() === 'Results'"
            [attr.aria-selected]="activeTab() === 'Results'"
            (click)="activeTab.set('Results')"
          >
            {{ 'assignments.tabResults' | transloco }}
          </button>
        </div>

        <section class="content-panel" [attr.aria-label]="activeTab()">
          @if (isLiveStudent()) {
            @if (loadingLive()) {
              <div class="state-box" role="status" aria-busy="true">
                <p class="state-title">Loading assigned papers...</p>
                <p class="state-copy">Fetching your latest quizzes, submissions, and released results.</p>
              </div>
            } @else if (liveError()) {
              <div class="state-box error-box" role="alert">
                <p class="state-title">Unable to load assignments</p>
                <p class="state-copy">{{ liveError() }}</p>
                <button type="button" class="btn secondary" (click)="loadLiveAssignments()">Retry</button>
              </div>
            } @else {
              @switch (activeTab()) {
                @case ('To do') {
                  <div class="panel-header">
                    <h2 class="panel-heading">{{ 'assignments.tabTodo' | transloco }}</h2>
                    @if (todoItems().length > 0) {
                      <span class="count-pill">{{ todoItems().length }}</span>
                    }
                  </div>
                  @if (todoItems().length > 0) {
                    <div class="items-list">
                      @for (item of todoItems(); track item.assignmentId) {
                        <article class="item-card">
                          <div class="item-main">
                            <div class="item-top">
                              <h3 class="item-title">{{ item.paperTitle }}</h3>
                              <span class="badge info">{{ item.attemptId ? 'In progress' : 'Pending' }}</span>
                            </div>
                            <p class="item-meta">
                              {{ item.subjectName }} · {{ item.medium }} · {{ item.questionCount }} MCQs · {{ item.durationMinutes }} min · {{ item.teacherName }}
                            </p>
                            @if (item.dueAtUtc) {
                              <p class="item-date">Due {{ item.dueAtUtc | date: 'mediumDate' }}</p>
                            }
                          </div>
                          <div class="item-actions">
                            <a
                              class="btn"
                              [routerLink]="item.attemptId ? ['/student/xact-attempt', item.attemptId] : ['/student/xact']"
                            >
                              {{ item.attemptId ? 'Resume Paper' : 'Open in XACT' }}
                            </a>
                          </div>
                        </article>
                      }
                    </div>
                  } @else {
                    <div class="empty-state">
                      <div class="empty-icon" aria-hidden="true">✓</div>
                      <h3 class="empty-title">You’re all caught up</h3>
                      <p class="empty-copy">New quizzes and tutor-assigned papers will appear here when assigned to your classes.</p>
                    </div>
                  }
                }

                @case ('Submitted') {
                  <div class="panel-header">
                    <h2 class="panel-heading">{{ 'assignments.tabSubmitted' | transloco }}</h2>
                    @if (submittedItems().length > 0) {
                      <span class="count-pill">{{ submittedItems().length }}</span>
                    }
                  </div>
                  @if (submittedItems().length > 0) {
                    <div class="items-list">
                      @for (item of submittedItems(); track item.assignmentId) {
                        <article class="item-card">
                          <div class="item-main">
                            <div class="item-top">
                              <h3 class="item-title">{{ item.paperTitle }}</h3>
                              <span class="badge warn">{{ item.attemptStatus || 'Submitted' }}</span>
                            </div>
                            <p class="item-meta">{{ item.subjectName }} · {{ item.medium }} · {{ item.teacherName }}</p>
                            @if (item.completedAtUtc) {
                              <p class="item-date">Submitted {{ item.completedAtUtc | date: 'medium' }}</p>
                            }
                          </div>
                        </article>
                      }
                    </div>
                  } @else {
                    <div class="empty-state">
                      <div class="empty-icon" aria-hidden="true">↗</div>
                      <h3 class="empty-title">No submissions yet</h3>
                      <p class="empty-copy">Work you submit will appear here while it is awaiting review or grading.</p>
                    </div>
                  }
                }

                @case ('Results') {
                  <div class="panel-header">
                    <h2 class="panel-heading">{{ 'assignments.tabResults' | transloco }}</h2>
                    @if (resultItems().length > 0) {
                      <span class="count-pill">{{ resultItems().length }}</span>
                    }
                  </div>
                  @if (resultItems().length > 0) {
                    <div class="items-list">
                      @for (item of resultItems(); track item.assignmentId) {
                        <article class="item-card">
                          <div class="item-main">
                            <div class="item-top">
                              <h3 class="item-title">{{ item.paperTitle }}</h3>
                              @if (item.score !== null && item.score !== undefined) {
                                <span class="badge green">{{ item.score }}%</span>
                              } @else {
                                <span class="badge info">Completed</span>
                              }
                            </div>
                            <p class="item-meta">{{ item.subjectName }} · {{ item.medium }} · {{ item.teacherName }}</p>
                            @if (item.completedAtUtc) {
                              <p class="item-date">Completed {{ item.completedAtUtc | date: 'mediumDate' }}</p>
                            }
                          </div>
                          @if (item.attemptId) {
                            <div class="item-actions">
                              <a class="btn secondary" [routerLink]="['/student/xact-results', item.attemptId]">
                                {{ 'assignments.viewResultsBtn' | transloco }}
                              </a>
                            </div>
                          }
                        </article>
                      }
                    </div>
                  } @else {
                    <div class="empty-state">
                      <div class="empty-icon" aria-hidden="true">★</div>
                      <h3 class="empty-title">No results yet</h3>
                      <p class="empty-copy">Your graded scores and feedback will appear here once results are released.</p>
                    </div>
                  }
                }
              }
            }
          } @else {
            @switch (activeTab()) {
              @case ('To do') {
                <div class="panel-header">
                  <h2 class="panel-heading">{{ 'assignments.tabTodo' | transloco }}</h2>
                </div>
                <div class="items-list">
                  <article class="item-card">
                    <div class="item-main">
                      <div class="item-top">
                        <h3 class="item-title">{{ 'assignments.quizTitle' | transloco }}</h3>
                        <span class="badge info">Pending</span>
                      </div>
                      <p class="item-meta">{{ 'assignments.quizMeta' | transloco }}</p>
                    </div>
                    <div class="item-actions">
                      <a class="btn" routerLink="/student/xact-attempt">
                        {{ 'assignments.startQuizBtn' | transloco }}
                      </a>
                    </div>
                  </article>

                  @if (!worksheetSubmitted()) {
                    <article class="item-card">
                      <div class="item-main">
                        <div class="item-top">
                          <h3 class="item-title">{{ 'assignments.worksheetTitle' | transloco }}</h3>
                          <span class="badge info">Pending</span>
                        </div>
                        <p class="item-meta">{{ 'assignments.worksheetMeta' | transloco }}</p>
                      </div>
                      <div class="item-actions">
                        <button type="button" class="btn secondary" (click)="showSubmitView.set(true)">
                          {{ 'assignments.viewAssignmentBtn' | transloco }}
                        </button>
                      </div>
                    </article>
                  } @else {
                    <div class="empty-state compact">
                      <p class="empty-copy">{{ 'assignments.allDoneMsg' | transloco }}</p>
                    </div>
                  }
                </div>
              }

              @case ('Submitted') {
                <div class="panel-header">
                  <h2 class="panel-heading">{{ 'assignments.tabSubmitted' | transloco }}</h2>
                </div>
                @if (worksheetSubmitted()) {
                  <div class="items-list">
                    <article class="item-card">
                      <div class="item-main">
                        <div class="item-top">
                          <h3 class="item-title">{{ 'assignments.worksheetTitle' | transloco }}</h3>
                          <span class="badge warn">{{ 'assignments.underReview' | transloco }}</span>
                        </div>
                        <p class="item-meta">{{ 'assignments.submittedHint' | transloco }}</p>
                      </div>
                    </article>
                  </div>
                } @else {
                  <div class="empty-state">
                    <div class="empty-icon" aria-hidden="true">↗</div>
                    <h3 class="empty-title">No submissions yet</h3>
                    <p class="empty-copy">Work you submit will appear here while it is awaiting review or grading.</p>
                  </div>
                }
              }

              @case ('Results') {
                <div class="panel-header">
                  <h2 class="panel-heading">{{ 'assignments.tabResults' | transloco }}</h2>
                </div>
                <div class="items-list">
                  <article class="item-card">
                    <div class="item-main">
                      <div class="item-top">
                        <h3 class="item-title">{{ 'assignments.releasedResultTitle' | transloco }}</h3>
                        <span class="badge green">80%</span>
                      </div>
                      <p class="item-meta">{{ 'assignments.releasedResultMeta' | transloco }}</p>
                    </div>
                    <div class="item-actions">
                      <a class="btn secondary" routerLink="/student/xact-results">
                        {{ 'assignments.viewResultsBtn' | transloco }}
                      </a>
                    </div>
                  </article>
                </div>
              }
            }
            <p class="preview-note">{{ 'assignments.disclaimer' | transloco }}</p>
          }
        </section>
      } @else {
        <header class="assignments-hero">
          <h1 class="a-title">{{ 'assignments.submitTitle' | transloco }}</h1>
          <p class="a-sub">{{ 'assignments.submitSub' | transloco }}</p>
        </header>

        <section class="content-panel">
          <h2 class="panel-heading">{{ 'assignments.worksheetTitle' | transloco }}</h2>
          <div class="detail-rows">
            <div class="rowline">
              <span class="left">{{ 'assignments.subjectLabel' | transloco }}</span>
              <span class="right">{{ 'assignments.subjectValue' | transloco }}</span>
            </div>
            <div class="rowline">
              <span class="left">{{ 'assignments.dueLabel' | transloco }}</span>
              <span class="right">{{ 'assignments.dueValue' | transloco }}</span>
            </div>
            <div class="rowline">
              <span class="left">{{ 'assignments.formatLabel' | transloco }}</span>
              <span class="right">{{ 'assignments.formatValue' | transloco }}</span>
            </div>
          </div>

          <div class="submit-actions">
            <button type="button" class="btn" (click)="submitWorksheet()">
              {{ 'assignments.submitDemoBtn' | transloco }}
            </button>
            <button type="button" class="btn secondary" (click)="showSubmitView.set(false)">
              {{ 'assignments.backToListBtn' | transloco }}
            </button>
          </div>
        </section>
      }
    </div>
  `,
})
export class AssignmentsPageComponent implements OnInit {
  private readonly api = inject(ApiClient, { optional: true });
  private readonly session = inject(SessionService, { optional: true });

  readonly activeTab = signal<AssessmentTab>('To do');
  readonly showSubmitView = signal<boolean>(false);
  readonly worksheetSubmitted = signal<boolean>(false);
  readonly loadingLive = signal(false);
  readonly liveError = signal('');
  readonly liveAssignments = signal<readonly StudentAssignmentItem[]>([]);

  readonly todoItems = computed(() =>
    this.liveAssignments().filter((a) => !a.completedAtUtc && a.attemptStatus?.toLowerCase() !== 'submitted'),
  );
  readonly submittedItems = computed(() =>
    this.liveAssignments().filter((a) => a.attemptStatus?.toLowerCase() === 'submitted' && a.score == null),
  );
  readonly resultItems = computed(() =>
    this.liveAssignments().filter((a) => a.completedAtUtc != null || a.score != null),
  );

  isLiveStudent(): boolean {
    return Boolean(this.session?.current()?.accessToken) && !this.session?.previewRole();
  }

  ngOnInit(): void {
    if (this.isLiveStudent()) {
      this.loadLiveAssignments();
    }
  }

  loadLiveAssignments(): void {
    if (!this.api || this.loadingLive()) return;
    this.loadingLive.set(true);
    this.liveError.set('');
    this.api.get<{ items: StudentAssignmentItem[] }>('/xact/me/assignments?page=1&pageSize=20').subscribe({
      next: (res) => {
        this.loadingLive.set(false);
        this.liveAssignments.set(res?.items ?? []);
      },
      error: (err) => {
        this.loadingLive.set(false);
        this.liveError.set(err?.error?.detail || 'Could not load assigned papers.');
      },
    });
  }

  submitWorksheet(): void {
    this.worksheetSubmitted.set(true);
    this.showSubmitView.set(false);
    this.activeTab.set('Submitted');
  }
}
