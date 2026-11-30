import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

interface SampleQuestion {
  readonly prompt: string;
  readonly options: readonly string[];
}

const SAMPLE_QUESTIONS: readonly SampleQuestion[] = [
  {
    prompt: 'Solve x² − 5x + 6 = 0. What are its roots?',
    options: ['x = 2 and x = 3', 'x = −2 and x = −3', 'x = 1 and x = 6', 'x = 0 and x = 5'],
  },
  {
    prompt: 'What is the discriminant Δ of 2x² − 4x + 2 = 0?',
    options: ['Δ = 0 (equal real roots)', 'Δ = 16', 'Δ = −8', 'Δ = 4'],
  },
  {
    prompt: 'If α and β are roots of x² − 7x + 10 = 0, what is α + β?',
    options: ['7', '10', '−7', '3'],
  },
];

@Component({
  selector: 'ur-student-xact-attempt',
  imports: [RouterLink, TranslocoPipe],
  styleUrl: '../../xact/xact.styles.scss',
  template: `
    <div class="xact-page">
      <div class="a-kicker">{{ 'xact.attemptKicker' | transloco }}</div>
      <h2 style="margin: 0 0 12px; font-size: 22px; font-weight: 820;">
        {{ 'xact.attemptTitle' | transloco }}
      </h2>

      <div class="xexam-top">
        <span>{{ 'xact.questionProgress' | transloco: { current: index() + 1, total: questions.length } }}</span>
        <span style="color: #0b5bdb;">{{ 'xact.timerLabel' | transloco }}</span>
      </div>

      <div class="xprogress">
        <span [style.width.%]="progressPercent()"></span>
      </div>

      <div class="xseg" aria-label="Question navigator">
        @for (q of questions; track q.prompt; let qi = $index) {
          <button type="button" [class.on]="index() === qi" (click)="index.set(qi)">
            {{ qi + 1 }}
          </button>
        }
      </div>

      <section class="xcard">
        <h3 style="font-size: 16px; line-height: 1.45; margin-bottom: 14px;">
          {{ currentQuestion().prompt }}
        </h3>

        @for (opt of currentQuestion().options; track opt; let i = $index) {
          <button
            type="button"
            class="xanswer"
            [class.selected]="selectedAnswers()[index()] === i"
            (click)="selectOption(i)"
          >
            <i>{{ letters[i] }}</i>
            <span>{{ opt }}</span>
          </button>
        }

        <button type="button" class="xbookmark" (click)="toggleBookmark()">
          {{ (bookmarked()[index()] ? 'xact.bookmarkedBtn' : 'xact.bookmarkBtn') | transloco }}
        </button>
      </section>

      <div class="xactions">
        <button type="button" class="xbtn" [disabled]="index() === 0" (click)="prev()">
          {{ 'xact.prevBtn' | transloco }}
        </button>
        @if (index() < questions.length - 1) {
          <button type="button" class="xbtn primary" (click)="next()">
            {{ 'xact.nextBtn' | transloco }}
          </button>
        } @else {
          <a class="xbtn primary" routerLink="/student/xact-results">
            {{ 'xact.submitBtn' | transloco }}
          </a>
        }
      </div>

      <a class="xbtn" routerLink="/student/xact" style="margin-top: 4px;">
        {{ 'xact.backToPractice' | transloco }}
      </a>
    </div>
  `,
})
export class XactAttemptPageComponent {
  readonly questions = SAMPLE_QUESTIONS;
  readonly letters = ['A', 'B', 'C', 'D'];
  readonly index = signal<number>(0);
  readonly selectedAnswers = signal<Record<number, number>>({ 0: 0 });
  readonly bookmarked = signal<Record<number, boolean>>({});

  readonly currentQuestion = computed(() => this.questions[this.index()]);
  readonly progressPercent = computed(() => ((this.index() + 1) / this.questions.length) * 100);

  selectOption(optionIndex: number): void {
    this.selectedAnswers.update((curr) => ({ ...curr, [this.index()]: optionIndex }));
  }

  toggleBookmark(): void {
    const idx = this.index();
    this.bookmarked.update((curr) => ({ ...curr, [idx]: !curr[idx] }));
  }

  prev(): void {
    this.index.update((i) => Math.max(0, i - 1));
  }

  next(): void {
    this.index.update((i) => Math.min(this.questions.length - 1, i + 1));
  }
}
