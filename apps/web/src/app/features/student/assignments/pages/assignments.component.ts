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
  imports: [RouterLink, TranslocoPipe],
  styleUrl: '../assignments.styles.scss',
  template: `
    <div class="assignments-page">
      <div class="a-kicker">{{ 'assignments.kicker' | transloco }}</div>

      @if (!showSubmitView()) {
        <h2 class="a-title">{{ 'assignments.title' | transloco }}</h2>
        <p class="a-sub">{{ 'assignments.subtitle' | transloco }}</p>

        <div class="assessment-tabs" role="tablist" aria-label="Assessment status">
          <button
            type="button"
            role="tab"
            [class.on]="activeTab() === 'To do'"
            [attr.aria-selected]="activeTab() === 'To do'"
            (click)="activeTab.set('To do')"
          >
            {{ 'assignments.tabTodo' | transloco }}
          </button>
          <button
            type="button"
            role="tab"
            [class.on]="activeTab() === 'Submitted'"
            [attr.aria-selected]="activeTab() === 'Submitted'"
            (click)="activeTab.set('Submitted')"
          >
            {{ 'assignments.tabSubmitted' | transloco }}
          </button>
          <button
            type="button"
            role="tab"
            [class.on]="activeTab() === 'Results'"
            [attr.aria-selected]="activeTab() === 'Results'"
            (click)="activeTab.set('Results')"
          >
            {{ 'assignments.tabResults' | transloco }}
          </button>
        </div>

        @if (isLiveStudent()) {
          @if (loadingLive()) {
            <p class="card" role="status">Loading assigned papers...</p>
          } @else if (liveError()) {
            <div class="card" role="alert">
              <p>{{ liveError() }}</p>
              <button type="button" class="btn secondary" (click)="loadLiveAssignments()">Retry</button>
            </div>
          } @else {
            @switch (activeTab()) {
              @case ('To do') {
                @for (item of todoItems(); track item.assignmentId) {
                  <section class="card">
                    <b>{{ item.paperTitle }}</b>
                    <p class="hint">{{ item.subjectName }} · {{ item.medium }} · {{ item.questionCount }} MCQs · {{ item.durationMinutes }} min · {{ item.teacherName }}</p>
                    <a class="btn" [routerLink]="item.attemptId ? ['/student/xact-attempt', item.attemptId] : ['/student/xact']">
                      {{ item.attemptId ? 'Resume Paper' : 'Open in XACT' }}
                    </a>
                  </section>
                } @empty {
                  <section class="card soft">No pending assigned papers.</section>
                }
              }
              @case ('Submitted') {
                @for (item of submittedItems(); track item.assignmentId) {
                  <section class="card">
                    <b>{{ item.paperTitle }}</b>
                    <span class="badge warn">{{ item.attemptStatus }}</span>
                    <p class="hint" style="margin-bottom: 0;">{{ item.subjectName }} · {{ item.teacherName }}</p>
                  </section>
                } @empty {
                  <section class="card soft">{{ 'assignments.noSubmissionsMsg' | transloco }}</section>
                }
              }
              @case ('Results') {
                @for (item of resultItems(); track item.assignmentId) {
                  <section class="card">
                    <b>{{ item.paperTitle }}</b>
                    <p class="hint">{{ item.subjectName }} · {{ item.teacherName }}</p>
                    @if (item.score !== null && item.score !== undefined) {
                      <span class="badge green">{{ item.score }}%</span>
                    }
                    @if (item.attemptId) {
                      <a class="btn secondary" [routerLink]="['/student/xact-results', item.attemptId]">
                        {{ 'assignments.viewResultsBtn' | transloco }}
                      </a>
                    }
                  </section>
                } @empty {
                  <section class="card soft">No completed assignment results yet.</section>
                }
              }
            }
          }
        } @else {
          @switch (activeTab()) {
          @case ('To do') {
            <section class="card">
              <b>{{ 'assignments.quizTitle' | transloco }}</b>
              <p class="hint">{{ 'assignments.quizMeta' | transloco }}</p>
              <a class="btn" routerLink="/student/xact-attempt">
                {{ 'assignments.startQuizBtn' | transloco }}
              </a>
            </section>

            @if (!worksheetSubmitted()) {
              <section class="card">
                <b>{{ 'assignments.worksheetTitle' | transloco }}</b>
                <p class="hint">{{ 'assignments.worksheetMeta' | transloco }}</p>
                <button type="button" class="btn secondary" (click)="showSubmitView.set(true)">
                  {{ 'assignments.viewAssignmentBtn' | transloco }}
                </button>
              </section>
            } @else {
              <section class="card soft">
                {{ 'assignments.allDoneMsg' | transloco }}
              </section>
            }
          }

          @case ('Submitted') {
            @if (worksheetSubmitted()) {
              <section class="card">
                <b>{{ 'assignments.worksheetTitle' | transloco }}</b>
                <span class="badge warn">{{ 'assignments.underReview' | transloco }}</span>
                <p class="hint" style="margin-bottom: 0;">{{ 'assignments.submittedHint' | transloco }}</p>
              </section>
            } @else {
              <section class="card soft">
                {{ 'assignments.noSubmissionsMsg' | transloco }}
              </section>
            }
          }

          @case ('Results') {
            <section class="card">
              <b>{{ 'assignments.releasedResultTitle' | transloco }}</b>
              <p class="hint">{{ 'assignments.releasedResultMeta' | transloco }}</p>
              <span class="badge green">80%</span>
              <a class="btn secondary" routerLink="/student/xact-results">
                {{ 'assignments.viewResultsBtn' | transloco }}
              </a>
            </section>
          }
        }

        <p class="hint">{{ 'assignments.disclaimer' | transloco }}</p>
        }
      } @else {
        <h2 class="a-title">{{ 'assignments.submitTitle' | transloco }}</h2>
        <p class="a-sub">{{ 'assignments.submitSub' | transloco }}</p>

        <section class="card">
          <b>{{ 'assignments.worksheetTitle' | transloco }}</b>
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
        </section>

        <div style="display: grid; gap: 10px;">
          <button type="button" class="btn" (click)="submitWorksheet()">
            {{ 'assignments.submitDemoBtn' | transloco }}
          </button>
          <button type="button" class="btn secondary" (click)="showSubmitView.set(false)">
            {{ 'assignments.backToListBtn' | transloco }}
          </button>
        </div>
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
