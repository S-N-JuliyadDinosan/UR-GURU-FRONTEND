import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

type AssessmentTab = 'To do' | 'Submitted' | 'Results';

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
export class AssignmentsPageComponent {
  readonly activeTab = signal<AssessmentTab>('To do');
  readonly showSubmitView = signal<boolean>(false);
  readonly worksheetSubmitted = signal<boolean>(false);

  submitWorksheet(): void {
    this.worksheetSubmitted.set(true);
    this.showSubmitView.set(false);
    this.activeTab.set('Submitted');
  }
}
