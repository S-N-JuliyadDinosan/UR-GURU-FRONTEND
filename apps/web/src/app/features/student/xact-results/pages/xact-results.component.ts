import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  XactAttemptResultResponse,
  XactExamsApiService,
  XactResultQuestionReviewDto,
  extractXactErrorMessage,
} from '../../xact/services/xact-exams-api.service';

@Component({
  standalone: true,
  selector: 'ur-student-xact-results',
  imports: [CommonModule, RouterLink, TranslocoPipe],
  styleUrl: '../../xact/xact.styles.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="xact-page">
      <div class="a-kicker">{{ 'xact.resultsKicker' | transloco }}</div>

      @if (loading()) {
        <div class="xcard xstate" role="status" aria-live="polite">
          <p>{{ 'xact.loading' | transloco }}</p>
        </div>
      } @else if (noAttemptSelected()) {
        <div class="xcard xstate">
          <h3>{{ 'xact.noAttemptTitle' | transloco }}</h3>
          <p>{{ 'xact.noAttemptBody' | transloco }}</p>
          <a class="xbtn primary" routerLink="/student/xact">{{ 'xact.backToPractice' | transloco }}</a>
        </div>
      } @else if (loadError()) {
        <div class="xcard xalert error" role="alert">
          <h3>{{ 'xact.loadErrorTitle' | transloco }}</h3>
          <p>{{ loadError() }}</p>
          <div class="xactions">
            @if (pendingAttemptId()) {
              <a class="xbtn primary" [routerLink]="['/student/xact-attempt', pendingAttemptId()]">
                {{ 'xact.resumeAttemptBtn' | transloco }}
              </a>
            }
            <a class="xbtn secondary" routerLink="/student/xact">{{ 'xact.backToPractice' | transloco }}</a>
          </div>
        </div>
      } @else {
        @let res = result();
        @if (res) {
          <section class="xcard xscore">
            <h2>{{ 'xact.resultsTitle' | transloco }}</h2>
            <div class="xscore-big">
              {{ 'xact.scoreHeadline' | transloco: { score: res.score ?? 0, maxScore: res.maxScore } }}
            </div>
            <p>{{ 'xact.scoreSub' | transloco: { accuracy: res.accuracyPercent ?? 0, subject: res.subjectName, medium: res.medium } }}</p>

            <div class="xmetrics">
              <div class="xmetric">
                <small>{{ 'xact.metricAccuracy' | transloco }}</small>
                <strong>{{ res.accuracyPercent ?? 0 }}%</strong>
              </div>
              <div class="xmetric">
                <small>{{ 'xact.metricTime' | transloco }}</small>
                <strong>{{ formatDuration(res.durationTakenSeconds) }}</strong>
              </div>
              <div class="xmetric">
                <small>{{ 'xact.metricStatus' | transloco }}</small>
                <strong>{{ res.status }}</strong>
              </div>
            </div>

            <div class="xcounts-row">
              <span class="xcount ok">{{ 'xact.correctLabel' | transloco }}: {{ res.correctCount }}</span>
              <span class="xcount bad">{{ 'xact.incorrectLabel' | transloco }}: {{ res.incorrectCount }}</span>
              <span class="xcount mute">{{ 'xact.unansweredLabel' | transloco }}: {{ res.unansweredCount }}</span>
            </div>
          </section>

          <section class="xcard">
            <h3>{{ 'xact.breakdownTitle' | transloco }}</h3>
            <div class="xbreakdown">
              @for (topic of res.topicBreakdown; track topic.topicId) {
                <div class="xbreak-row">
                  <div class="xbreak-name">
                    <span>{{ topic.topicName }}</span>
                    @if (topic.insufficientSample) {
                      <span class="xpill">{{ 'xact.lowSampleWarning' | transloco }}</span>
                    }
                  </div>
                  <strong>
                    {{ topic.correctCount }} / {{ topic.totalQuestions }}
                    @if (topic.accuracyPercent !== null) {
                      ({{ topic.accuracyPercent }}%)
                    }
                  </strong>
                </div>
              }
            </div>
          </section>

          @if (!res.explanationsRevealed) {
            <div class="xcard xalert warn" role="status">
              <p>{{ 'xact.explanationsHiddenNotice' | transloco }}</p>
            </div>
          } @else {
            <section class="xcard">
              <h3>{{ 'xact.reviewTitle' | transloco }}</h3>
              <div class="xreview-list">
                @for (q of res.questions; track q.examQuestionId) {
                  <article class="xreview-item" [class.correct]="q.isCorrect === true" [class.incorrect]="q.isCorrect === false">
                    <div class="xquestion-meta">
                      <strong>#{{ q.position }} · {{ q.topicName }}</strong>
                      <small>{{ q.sourceAttribution }}</small>
                    </div>
                    <p class="xstem-small">{{ q.stem }}</p>
                    <div class="xreview-answers">
                      <span>
                        {{ 'xact.yourAnswerLabel' | transloco }}:
                        <strong>{{ optionText(q, q.selectedOptionId) || ('xact.unansweredValue' | transloco) }}</strong>
                      </span>
                      @if (q.correctOptionId) {
                        <span>
                          {{ 'xact.correctAnswerLabel' | transloco }}:
                          <strong>{{ optionText(q, q.correctOptionId) }}</strong>
                        </span>
                      }
                    </div>
                    @if (q.writtenExplanation) {
                      <div class="xexplain">
                        <strong>{{ 'xact.explanationTitle' | transloco }}</strong>
                        <p>{{ q.writtenExplanation }}</p>
                      </div>
                    }
                  </article>
                }
              </div>
            </section>
          }

          <div class="xactions">
            <a class="xbtn primary" routerLink="/student/xact">{{ 'xact.practiceAgainBtn' | transloco }}</a>
          </div>
        }
      }
    </div>
  `,
})
export class XactResultsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(XactExamsApiService);

  readonly loading = signal(true);
  readonly noAttemptSelected = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly pendingAttemptId = signal<string | null>(null);
  readonly result = signal<XactAttemptResultResponse | null>(null);

  ngOnInit(): void {
    const attemptId =
      this.route.snapshot.paramMap.get('attemptId') ??
      this.route.snapshot.queryParamMap.get('attemptId');

    if (!attemptId) {
      this.noAttemptSelected.set(true);
      this.loading.set(false);
      return;
    }

    this.api.getAttemptResult(attemptId).subscribe({
      next: (res) => {
        this.result.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        if (err?.status === 409) {
          this.pendingAttemptId.set(attemptId);
        }
        this.loadError.set(extractXactErrorMessage(err, 'Could not load exam results.'));
        this.loading.set(false);
      },
    });
  }

  optionText(question: XactResultQuestionReviewDto, optionId: string | null): string | null {
    if (!optionId) return null;
    const match = question.options.find(o => o.optionId === optionId);
    return match ? match.text : optionId;
  }

  formatDuration(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
}
