import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { forkJoin } from 'rxjs';
import {
  XactAttemptHistoryItemResponse,
  XactAvailabilityResponse,
  XactExamsApiService,
  XactPaperSummary,
  XactTopicSummary,
  extractXactErrorMessage,
} from '../services/xact-exams-api.service';

@Component({
  standalone: true,
  selector: 'ur-student-xact',
  imports: [CommonModule, RouterLink, TranslocoPipe],
  styleUrl: '../xact.styles.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="xact-page">
      <div class="a-kicker">{{ 'xact.kicker' | transloco }}</div>

      <section class="xhero">
        <div class="xbrand">UR GURU<span>|</span><em>Xact</em></div>
        <h2>{{ 'xact.heroTitle' | transloco }}</h2>
        <p>{{ 'xact.heroTagline' | transloco }}</p>
        <small>{{ 'xact.heroBadge' | transloco }}</small>
      </section>

      @if (loading()) {
        <div class="xcard xstate" role="status" aria-live="polite">
          <p>{{ 'xact.loading' | transloco }}</p>
        </div>
      } @else if (loadError()) {
        <div class="xcard xalert error" role="alert">
          <h3>{{ 'xact.loadErrorTitle' | transloco }}</h3>
          <p>{{ loadError() }}</p>
          <button type="button" class="xbtn secondary" (click)="loadInitial()">
            {{ 'xact.retryBtn' | transloco }}
          </button>
        </div>
      } @else {
        @let av = availability();
        @if (av && !av.policyConfigured) {
          <div class="xcard xalert warn" role="status">
            <h3>{{ 'xact.unavailableTitle' | transloco }}</h3>
            <p>{{ av.policyBlockedReason || ('xact.unavailableBody' | transloco) }}</p>
          </div>
        }

        @if (av && av.policyConfigured) {
          <section class="xcard">
            <div class="xcard-head">
              <h3>{{ 'xact.configTitle' | transloco }}</h3>
              <span class="xpill">{{ av.studentMedium }}</span>
            </div>

            <div class="xmode-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                class="xtab"
                [class.active]="mode() === 'Practice'"
                [attr.aria-selected]="mode() === 'Practice'"
                (click)="setMode('Practice')"
              >
                {{ 'xact.modePractice' | transloco }}
              </button>
              <button
                type="button"
                role="tab"
                class="xtab"
                [class.active]="mode() === 'Mock'"
                [attr.aria-selected]="mode() === 'Mock'"
                (click)="setMode('Mock')"
              >
                {{ 'xact.modeMock' | transloco }}
              </button>
            </div>

            <div class="xform-grid">
              <div class="xfield">
                <span class="xlabel">{{ 'xact.subjectLabel' | transloco }}</span>
                <div class="xchips">
                  @for (sub of av.eligibleSubjects; track sub.subjectId) {
                    <button
                      type="button"
                      class="xchip"
                      [class.active]="selectedSubjectId() === sub.subjectId"
                      (click)="selectSubject(sub.subjectId)"
                    >
                      {{ sub.name }}
                    </button>
                  }
                </div>
              </div>

              @if (mode() === 'Practice') {
                <div class="xfield">
                  <span class="xlabel">{{ 'xact.paperLabel' | transloco }}</span>
                  @if (filteredPapers().length === 0) {
                    <p class="xmute">{{ 'xact.noPapersForSubject' | transloco }}</p>
                  } @else {
                    <div class="xchips">
                      @for (paper of filteredPapers(); track paper.paperId) {
                        <button
                          type="button"
                          class="xchip"
                          [class.active]="selectedPaperId() === paper.paperId"
                          (click)="selectedPaperId.set(paper.paperId)"
                        >
                          {{ paper.title }} · {{ paper.availableQuestions }} Qs
                        </button>
                      }
                    </div>
                  }
                </div>
              } @else {
                <div class="xfield">
                  <span class="xlabel">{{ 'xact.topicsLabel' | transloco }}</span>
                  @if (filteredTopics().length === 0) {
                    <p class="xmute">{{ 'xact.noTopicsForSubject' | transloco }}</p>
                  } @else {
                    <div class="xchips">
                      @for (topic of filteredTopics(); track topic.topicId) {
                        <button
                          type="button"
                          class="xchip"
                          [class.active]="isTopicSelected(topic.topicId)"
                          (click)="toggleTopic(topic.topicId)"
                        >
                          {{ topic.name }} ({{ topic.availableQuestionCount }})
                        </button>
                      }
                    </div>
                  }
                </div>

                @if (av.allowDifficultyFilter) {
                  <div class="xfield">
                    <span class="xlabel">{{ 'xact.difficultyLabel' | transloco }}</span>
                    <div class="xchips">
                      <button type="button" class="xchip" [class.active]="selectedDifficulty() === null" (click)="selectedDifficulty.set(null)">
                        {{ 'xact.diffAny' | transloco }}
                      </button>
                      <button type="button" class="xchip" [class.active]="selectedDifficulty() === 'Easy'" (click)="selectedDifficulty.set('Easy')">
                        {{ 'xact.diffEasy' | transloco }}
                      </button>
                      <button type="button" class="xchip" [class.active]="selectedDifficulty() === 'Medium'" (click)="selectedDifficulty.set('Medium')">
                        {{ 'xact.diffMedium' | transloco }}
                      </button>
                      <button type="button" class="xchip" [class.active]="selectedDifficulty() === 'Hard'" (click)="selectedDifficulty.set('Hard')">
                        {{ 'xact.diffHard' | transloco }}
                      </button>
                    </div>
                  </div>
                }
              }

              <div class="xfield">
                <span class="xlabel">{{ 'xact.countLabel' | transloco }}</span>
                <div class="xchips">
                  @for (cnt of av.allowedQuestionCounts; track cnt) {
                    <button
                      type="button"
                      class="xchip"
                      [class.active]="selectedQuestionCount() === cnt"
                      (click)="selectedQuestionCount.set(cnt)"
                    >
                      {{ cnt }}
                    </button>
                  }
                </div>
              </div>

              <div class="xfield">
                <span class="xlabel">{{ 'xact.durationLabel' | transloco }}</span>
                <div class="xchips">
                  @for (dur of av.allowedDurationMinutes; track dur) {
                    <button
                      type="button"
                      class="xchip"
                      [class.active]="selectedDurationMinutes() === dur"
                      (click)="selectedDurationMinutes.set(dur)"
                    >
                      {{ dur }}m
                    </button>
                  }
                </div>
              </div>

              <label class="xtoggle">
                <input type="checkbox" [checked]="isTimed()" (change)="isTimed.set(!isTimed())" />
                <span>{{ isTimed() ? ('xact.timedLabel' | transloco) : ('xact.untimedLabel' | transloco) }}</span>
              </label>
            </div>

            @if (actionError()) {
              <div class="xinline-error" role="alert">{{ actionError() }}</div>
            }

            <div class="xactions">
              <button
                type="button"
                class="xbtn primary"
                [disabled]="!canStart() || starting()"
                (click)="startExam()"
              >
                {{ starting() ? ('xact.creatingBtn' | transloco) : ('xact.startExamBtn' | transloco) }}
              </button>
            </div>
          </section>
        }

        <section class="xcard">
          <div class="xcard-head">
            <h3>{{ 'xact.historyTitle' | transloco }}</h3>
          </div>

          @if (attempts().length === 0) {
            <p class="xmute">{{ 'xact.historyEmpty' | transloco }}</p>
          } @else {
            <div class="xhistory-list">
              @for (item of attempts(); track item.attemptId) {
                <article class="xhistory-item">
                  <div class="xhistory-meta">
                    <div class="xhistory-title-row">
                      <strong>{{ item.examTitle }}</strong>
                      <span class="xstatus" [class.done]="item.status === 'Submitted' || item.status === 'AutoSubmitted'" [class.expired]="item.status === 'Expired'">
                        {{ statusKey(item.status) | transloco }}
                      </span>
                    </div>
                    <small>
                      {{ item.subjectName }} · {{ item.medium }} · {{ item.examType }} · {{ item.questionCount }} Qs
                      @if (item.score !== null) {
                        · {{ item.score }} / {{ item.maxScore }}
                      }
                    </small>
                  </div>
                  <div class="xhistory-cta">
                    @if (item.status === 'InProgress') {
                      <a class="xbtn primary small" [routerLink]="['/student/xact-attempt', item.attemptId]">
                        {{ 'xact.resumeAttemptBtn' | transloco }}
                      </a>
                    } @else if (item.status === 'Submitted' || item.status === 'AutoSubmitted') {
                      <a class="xbtn secondary small" [routerLink]="['/student/xact-results', item.attemptId]">
                        {{ 'xact.viewResultBtn' | transloco }}
                      </a>
                    }
                  </div>
                </article>
              }
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class XactPageComponent implements OnInit {
  private readonly api = inject(XactExamsApiService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly starting = signal(false);

  readonly availability = signal<XactAvailabilityResponse | null>(null);
  readonly attempts = signal<readonly XactAttemptHistoryItemResponse[]>([]);

  readonly mode = signal<'Practice' | 'Mock'>('Practice');
  readonly selectedSubjectId = signal<string | null>(null);
  readonly selectedPaperId = signal<string | null>(null);
  readonly selectedTopicIds = signal<readonly string[]>([]);
  readonly selectedDifficulty = signal<string | null>(null);
  readonly selectedQuestionCount = signal<number | null>(null);
  readonly selectedDurationMinutes = signal<number | null>(null);
  readonly isTimed = signal(true);

  private pendingClientRequestId: string | null = null;

  readonly filteredPapers = computed<readonly XactPaperSummary[]>(() => {
    const av = this.availability();
    const subId = this.selectedSubjectId();
    if (!av || !subId) return [];
    return av.approvedPapers.filter(p => p.subjectId === subId);
  });

  readonly filteredTopics = computed<readonly XactTopicSummary[]>(() => {
    const av = this.availability();
    const subId = this.selectedSubjectId();
    if (!av || !subId) return [];
    return av.approvedTopics.filter(t => t.subjectId === subId);
  });

  readonly canStart = computed(() => {
    const av = this.availability();
    if (!av?.policyConfigured) return false;
    if (!this.selectedSubjectId() || !this.selectedQuestionCount() || !this.selectedDurationMinutes()) return false;
    if (this.mode() === 'Practice') return this.selectedPaperId() !== null;
    return this.selectedTopicIds().length > 0;
  });

  ngOnInit(): void {
    this.loadInitial();
  }

  loadInitial(): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      availability: this.api.getAvailability(),
      history: this.api.listMyAttempts({ page: 1, pageSize: 15 }),
    }).subscribe({
      next: ({ availability, history }) => {
        this.availability.set(availability);
        this.attempts.set(history.items);

        if (availability.allowedQuestionCounts.length > 0) {
          this.selectedQuestionCount.set(availability.allowedQuestionCounts[0]);
        }
        if (availability.allowedDurationMinutes.length > 0) {
          this.selectedDurationMinutes.set(availability.allowedDurationMinutes[0]);
        }
        const preferredSubject =
          availability.approvedPapers[0]?.subjectId ??
          availability.approvedTopics[0]?.subjectId ??
          availability.eligibleSubjects[0]?.subjectId ??
          null;
        if (preferredSubject) {
          this.selectSubject(preferredSubject);
        }
        if (availability.approvedPapers.length === 0 && availability.approvedTopics.length > 0) {
          this.mode.set('Mock');
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(extractXactErrorMessage(err, 'Could not load XACT availability.'));
        this.loading.set(false);
      },
    });
  }

  setMode(mode: 'Practice' | 'Mock'): void {
    this.mode.set(mode);
    this.actionError.set(null);
    this.pendingClientRequestId = null;
  }

  selectSubject(subjectId: string): void {
    this.selectedSubjectId.set(subjectId);
    this.actionError.set(null);
    this.pendingClientRequestId = null;

    const papers = this.filteredPapers();
    this.selectedPaperId.set(papers[0]?.paperId ?? null);

    const topics = this.filteredTopics();
    this.selectedTopicIds.set(topics[0] ? [topics[0].topicId] : []);
  }

  isTopicSelected(topicId: string): boolean {
    return this.selectedTopicIds().includes(topicId);
  }

  toggleTopic(topicId: string): void {
    this.actionError.set(null);
    this.pendingClientRequestId = null;
    const current = this.selectedTopicIds();
    this.selectedTopicIds.set(
      current.includes(topicId) ? current.filter(id => id !== topicId) : [...current, topicId],
    );
  }

  startExam(): void {
    const av = this.availability();
    const subjectId = this.selectedSubjectId();
    const count = this.selectedQuestionCount();
    const duration = this.selectedDurationMinutes();
    if (!av || !subjectId || !count || !duration) return;

    this.starting.set(true);
    this.actionError.set(null);
    if (!this.pendingClientRequestId) {
      this.pendingClientRequestId = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `xact-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    this.api.createExam({
      mode: this.mode(),
      subjectId,
      medium: av.studentMedium,
      paperId: this.mode() === 'Practice' ? this.selectedPaperId() : null,
      topicIds: this.mode() === 'Mock' ? this.selectedTopicIds() : null,
      difficulty: this.mode() === 'Mock' ? this.selectedDifficulty() : null,
      questionCount: count,
      durationMinutes: duration,
      isTimed: this.isTimed(),
      clientRequestId: this.pendingClientRequestId,
    }).subscribe({
      next: (exam) => {
        this.api.startOrResumeAttempt(exam.examId).subscribe({
          next: (attempt) => {
            this.starting.set(false);
            this.pendingClientRequestId = null;
            void this.router.navigate(['/student/xact-attempt', attempt.attemptId]);
          },
          error: (err) => {
            this.starting.set(false);
            this.actionError.set(extractXactErrorMessage(err, 'Could not start exam attempt.'));
          },
        });
      },
      error: (err) => {
        this.starting.set(false);
        this.actionError.set(extractXactErrorMessage(err, 'Could not create exam with selected options.'));
      },
    });
  }

  statusKey(status: string): string {
    switch (status) {
      case 'InProgress':
        return 'xact.statusInProgress';
      case 'Submitted':
        return 'xact.statusSubmitted';
      case 'AutoSubmitted':
        return 'xact.statusAutoSubmitted';
      default:
        return 'xact.statusExpired';
    }
  }
}
