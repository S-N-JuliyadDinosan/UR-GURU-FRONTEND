import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  XactAttemptStateResponse,
  XactExamQuestionDto,
  XactExamsApiService,
  extractXactErrorMessage,
} from '../../xact/services/xact-exams-api.service';

type AutosaveState = 'idle' | 'saving' | 'saved' | 'failed';

@Component({
  standalone: true,
  selector: 'ur-student-xact-attempt',
  imports: [CommonModule, RouterLink, TranslocoPipe],
  styleUrl: '../../xact/xact.styles.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="xact-page">
      <div class="a-kicker">{{ 'xact.attemptKicker' | transloco }}</div>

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
          <a class="xbtn secondary" routerLink="/student/xact">{{ 'xact.backToPractice' | transloco }}</a>
        </div>
      } @else {
        @let att = attempt();
        @if (att) {
          <header class="xattempt-bar">
            <div class="xattempt-title">
              <h2>{{ att.examTitle }}</h2>
              <small>{{ att.subjectName }} · {{ att.medium }}</small>
            </div>
            <div class="xattempt-badges">
              <span class="xprogress" [class.danger]="att.isTimed && remainingSeconds() <= 60">
                @if (!att.isTimed) {
                  {{ 'xact.timerUntimed' | transloco }}
                } @else if (isLocked() || remainingSeconds() <= 0) {
                  {{ 'xact.timerExpired' | transloco }}
                } @else {
                  {{ 'xact.timerRemaining' | transloco: { time: formattedRemaining() } }}
                }
              </span>
              <span
                class="xsave-pill"
                [class.saving]="autosaveState() === 'saving'"
                [class.failed]="autosaveState() === 'failed'"
                role="status"
                aria-live="polite"
              >
                {{ autosaveKey() | transloco }}
              </span>
            </div>
          </header>

          @if (saveError()) {
            <div class="xinline-error" role="alert">{{ saveError() }}</div>
          }

          @if (isLocked()) {
            <div class="xcard xalert warn" role="status">
              <p>{{ 'xact.expiredBanner' | transloco }}</p>
              <a class="xbtn primary" [routerLink]="['/student/xact-results', att.attemptId]">
                {{ 'xact.viewFinalResultBtn' | transloco }}
              </a>
            </div>
          }

          <div class="xrunner-layout">
            @let q = activeQuestion();
            @if (q) {
              <section class="xcard xquestion-card">
                <div class="xquestion-meta">
                  <span>{{ 'xact.questionProgress' | transloco: { current: activeIndex() + 1, total: att.questions.length } }}</span>
                  <span class="xpill">{{ q.topicName }}</span>
                </div>

                <h3 class="xstem">{{ q.stem }}</h3>

                <div class="xoptions" role="radiogroup" [attr.aria-label]="q.stem">
                  @for (opt of q.options; track opt.optionId) {
                    <button
                      type="button"
                      class="xoption"
                      role="radio"
                      [attr.aria-checked]="selectedOptionFor(q.examQuestionId) === opt.optionId"
                      [class.selected]="selectedOptionFor(q.examQuestionId) === opt.optionId"
                      [disabled]="isLocked() || submitting()"
                      (click)="selectOption(q, opt.optionId)"
                    >
                      <span class="xopt-marker"></span>
                      <span>{{ opt.text }}</span>
                    </button>
                  }
                </div>

                <div class="xattribution">{{ q.sourceAttribution }}</div>

                <div class="xnav-row">
                  <button
                    type="button"
                    class="xbtn secondary"
                    [disabled]="activeIndex() === 0"
                    (click)="goTo(activeIndex() - 1)"
                  >
                    {{ 'xact.prevBtn' | transloco }}
                  </button>

                  <div class="xnav-right">
                    @if (activeIndex() < att.questions.length - 1) {
                      <button type="button" class="xbtn secondary" (click)="goTo(activeIndex() + 1)">
                        {{ 'xact.nextBtn' | transloco }}
                      </button>
                    }

                    @if (!isLocked()) {
                      <button
                        type="button"
                        class="xbtn primary"
                        [disabled]="submitting()"
                        (click)="confirmSubmitOpen.set(true)"
                      >
                        {{ 'xact.submitBtn' | transloco }}
                      </button>
                    }
                  </div>
                </div>
              </section>
            }

            <aside class="xcard xnavigator-card">
              <div class="xcard-head">
                <strong>{{ 'xact.navigatorLabel' | transloco }}</strong>
                <small>{{ 'xact.answeredCountLabel' | transloco: { answered: answeredCount(), total: att.questions.length } }}</small>
              </div>
              <div class="xnav-grid">
                @for (item of att.questions; track item.examQuestionId; let idx = $index) {
                  <button
                    type="button"
                    class="xnav-cell"
                    [class.current]="idx === activeIndex()"
                    [class.answered]="selectedOptionFor(item.examQuestionId) !== null"
                    (click)="goTo(idx)"
                  >
                    {{ idx + 1 }}
                  </button>
                }
              </div>
            </aside>
          </div>

          @if (confirmSubmitOpen()) {
            <div class="xcard xconfirm-panel" role="dialog" aria-modal="true">
              <h3>{{ 'xact.submitConfirmTitle' | transloco }}</h3>
              <p>{{ 'xact.submitConfirmBody' | transloco: { answered: answeredCount(), total: att.questions.length } }}</p>
              @if (submitError()) {
                <div class="xinline-error" role="alert">{{ submitError() }}</div>
              }
              <div class="xactions">
                <button type="button" class="xbtn secondary" [disabled]="submitting()" (click)="confirmSubmitOpen.set(false)">
                  {{ 'xact.cancelBtn' | transloco }}
                </button>
                <button type="button" class="xbtn primary" [disabled]="submitting()" (click)="confirmSubmit()">
                  {{ submitting() ? ('xact.submittingBtn' | transloco) : ('xact.confirmSubmitBtn' | transloco) }}
                </button>
              </div>
            </div>
          }
        }
      }
    </div>
  `,
})
export class XactAttemptPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(XactExamsApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly noAttemptSelected = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly attempt = signal<XactAttemptStateResponse | null>(null);
  readonly activeIndex = signal(0);
  readonly answers = signal<Readonly<Record<string, string | null>>>({});
  readonly autosaveState = signal<AutosaveState>('idle');
  readonly saveError = signal<string | null>(null);
  readonly confirmSubmitOpen = signal(false);
  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);
  readonly remainingSeconds = signal(0);

  private clientSequence = 1;
  private clockSkewMs = 0;
  private timerHandle: ReturnType<typeof setInterval> | null = null;
  private deadlineExpiredTriggered = false;

  readonly activeQuestion = computed<XactExamQuestionDto | null>(() => {
    const att = this.attempt();
    if (!att || att.questions.length === 0) return null;
    return att.questions[this.activeIndex()] ?? att.questions[0];
  });

  readonly answeredCount = computed(() => {
    const map = this.answers();
    return Object.values(map).filter(v => typeof v === 'string' && v.length > 0).length;
  });

  readonly isLocked = computed(() => {
    const att = this.attempt();
    if (!att) return true;
    return att.status !== 'InProgress' || (att.isTimed && this.remainingSeconds() <= 0);
  });

  readonly formattedRemaining = computed(() => {
    const total = Math.max(0, this.remainingSeconds());
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.timerHandle !== null) {
        clearInterval(this.timerHandle);
        this.timerHandle = null;
      }
    });
  }

  ngOnInit(): void {
    const attemptId =
      this.route.snapshot.paramMap.get('attemptId') ??
      this.route.snapshot.queryParamMap.get('attemptId');
    const examId = this.route.snapshot.queryParamMap.get('examId');

    if (attemptId) {
      this.api.getAttemptState(attemptId).subscribe({
        next: (state) => this.applyAttemptState(state),
        error: (err) => {
          this.loadError.set(extractXactErrorMessage(err, 'Could not load attempt.'));
          this.loading.set(false);
        },
      });
      return;
    }

    if (examId) {
      this.api.startOrResumeAttempt(examId).subscribe({
        next: (state) => this.applyAttemptState(state),
        error: (err) => {
          this.loadError.set(extractXactErrorMessage(err, 'Could not start or resume attempt.'));
          this.loading.set(false);
        },
      });
      return;
    }

    this.noAttemptSelected.set(true);
    this.loading.set(false);
  }

  private applyAttemptState(state: XactAttemptStateResponse): void {
    this.attempt.set(state);
    const restored: Record<string, string | null> = {};
    let maxSeq = 1;
    for (const saved of state.savedAnswers) {
      restored[saved.examQuestionId] = saved.selectedOptionId;
      if (saved.clientSequence >= maxSeq) {
        maxSeq = saved.clientSequence + 1;
      }
    }
    this.clientSequence = maxSeq;
    this.answers.set(restored);

    const serverNow = Date.parse(state.serverNowUtc);
    const deadlineMs = Date.parse(state.deadlineAtUtc);
    if (!Number.isNaN(serverNow)) {
      this.clockSkewMs = Date.now() - serverNow;
    }
    this.remainingSeconds.set(Math.max(0, state.remainingSeconds));
    this.loading.set(false);

    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }

    if (state.status === 'InProgress' && state.isTimed && !Number.isNaN(deadlineMs)) {
      this.timerHandle = setInterval(() => {
        const estimatedServerNow = Date.now() - this.clockSkewMs;
        const left = Math.max(0, Math.floor((deadlineMs - estimatedServerNow) / 1000));
        this.remainingSeconds.set(left);
        if (left <= 0 && !this.deadlineExpiredTriggered) {
          this.deadlineExpiredTriggered = true;
          this.refreshAfterDeadline(state.attemptId);
        }
      }, 1000);
    }
  }

  private refreshAfterDeadline(attemptId: string): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
    this.api.getAttemptState(attemptId).subscribe({
      next: (state) => {
        this.attempt.set(state);
        this.remainingSeconds.set(Math.max(0, state.remainingSeconds));
      },
    });
  }

  selectedOptionFor(questionId: string): string | null {
    return this.answers()[questionId] ?? null;
  }

  selectOption(question: XactExamQuestionDto, optionId: string): void {
    const att = this.attempt();
    if (!att || this.isLocked() || this.submitting()) return;

    this.answers.set({ ...this.answers(), [question.examQuestionId]: optionId });
    this.saveError.set(null);
    this.autosaveState.set('saving');

    const seq = ++this.clientSequence;
    const idempotencyKey = `ans-${att.attemptId}-${question.examQuestionId}-${seq}`;

    this.api.saveAnswer(att.attemptId, question.examQuestionId, {
      selectedOptionId: optionId,
      clientSequence: seq,
      idempotencyKey,
    }).subscribe({
      next: (res) => {
        if (!res.ignoredStaleRetry) {
          this.answers.set({ ...this.answers(), [res.examQuestionId]: res.selectedOptionId });
        }
        this.autosaveState.set('saved');
      },
      error: (err) => {
        this.autosaveState.set('failed');
        this.saveError.set(extractXactErrorMessage(err, 'Could not save answer.'));
        if (err?.status === 409) {
          this.refreshAfterDeadline(att.attemptId);
        }
      },
    });
  }

  goTo(index: number): void {
    const att = this.attempt();
    if (!att) return;
    const clamped = Math.max(0, Math.min(index, att.questions.length - 1));
    this.activeIndex.set(clamped);
  }

  confirmSubmit(): void {
    const att = this.attempt();
    if (!att || this.submitting()) return;
    this.submitting.set(true);
    this.submitError.set(null);

    this.api.submitAttempt(att.attemptId).subscribe({
      next: () => {
        this.submitting.set(false);
        this.confirmSubmitOpen.set(false);
        void this.router.navigate(['/student/xact-results', att.attemptId]);
      },
      error: (err) => {
        this.submitting.set(false);
        this.submitError.set(extractXactErrorMessage(err, 'Could not submit exam attempt.'));
      },
    });
  }

  autosaveKey(): string {
    switch (this.autosaveState()) {
      case 'saving':
        return 'xact.autosaveSaving';
      case 'saved':
        return 'xact.autosaveSaved';
      case 'failed':
        return 'xact.autosaveFailed';
      default:
        return 'xact.autosaveIdle';
    }
  }
}
