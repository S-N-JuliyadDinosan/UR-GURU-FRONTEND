import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'ur-student-xact',
  imports: [RouterLink, TranslocoPipe],
  styleUrl: '../xact.styles.scss',
  template: `
    <div class="xact-page">
      <div class="a-kicker">{{ 'xact.kicker' | transloco }}</div>

      <section class="xhero">
        <div class="xbrand">UR GURU<span>|</span><em>Xact</em></div>
        <h2>{{ 'xact.heroTitle' | transloco }}</h2>
        <p>{{ 'xact.heroTagline' | transloco }}</p>
        <small>{{ 'xact.heroBadge' | transloco }}</small>
      </section>

      <div class="xtile-grid">
        <button type="button" class="xtile" (click)="selectedStream.set('Physical Science')">
          <span aria-hidden="true">▤</span>
          <strong>{{ 'xact.tilePastPapers' | transloco }}</strong>
          <small>{{ 'xact.tilePastPapersSub' | transloco }}</small>
        </button>
        <button type="button" class="xtile" (click)="timed.set(true)">
          <span aria-hidden="true">⏱</span>
          <strong>{{ 'xact.tileMockExam' | transloco }}</strong>
          <small>{{ 'xact.tileMockExamSub' | transloco }}</small>
        </button>
        <a class="xtile" routerLink="/student/xact-attempt">
          <span aria-hidden="true">✎</span>
          <strong>{{ 'xact.tileAttempt' | transloco }}</strong>
          <small>{{ 'xact.tileAttemptSub' | transloco }}</small>
        </a>
        <a class="xtile" routerLink="/student/xact-results">
          <span aria-hidden="true">★</span>
          <strong>{{ 'xact.tileResults' | transloco }}</strong>
          <small>{{ 'xact.tileResultsSub' | transloco }}</small>
        </a>
      </div>

      <section class="xcard">
        <h3>{{ 'xact.configTitle' | transloco }}</h3>

        <span class="xlabel">{{ 'xact.streamLabel' | transloco }}</span>
        <div class="xseg">
          @for (s of streams; track s) {
            <button type="button" [class.on]="selectedStream() === s" (click)="selectedStream.set(s)">
              {{ s }}
            </button>
          }
        </div>

        <span class="xlabel">{{ 'xact.subjectLabel' | transloco }}</span>
        <div class="xseg">
          @for (sub of subjects; track sub) {
            <button type="button" [class.on]="selectedSubject() === sub" (click)="selectedSubject.set(sub)">
              {{ sub }}
            </button>
          }
        </div>

        <span class="xlabel">{{ 'xact.difficultyLabel' | transloco }}</span>
        <div class="xseg">
          <button type="button" [class.on]="difficulty() === 'Easy'" (click)="difficulty.set('Easy')">
            {{ 'xact.diffEasy' | transloco }}
          </button>
          <button type="button" [class.on]="difficulty() === 'Medium'" (click)="difficulty.set('Medium')">
            {{ 'xact.diffMedium' | transloco }}
          </button>
          <button type="button" [class.on]="difficulty() === 'Hard'" (click)="difficulty.set('Hard')">
            {{ 'xact.diffHard' | transloco }}
          </button>
        </div>

        <span class="xlabel">{{ 'xact.countLabel' | transloco }}</span>
        <div class="xseg">
          @for (c of [10, 20, 30]; track c) {
            <button type="button" [class.on]="questionCount() === c" (click)="questionCount.set(c)">
              {{ c }}
            </button>
          }
        </div>

        <label class="xcheck">
          <input type="checkbox" [checked]="timed()" (change)="timed.set($any($event.target).checked)" />
          <span>{{ 'xact.timedLabel' | transloco }}</span>
        </label>
      </section>

      <a class="xbtn primary" routerLink="/student/xact-attempt">
        {{ 'xact.startMockBtn' | transloco }}
      </a>

      <p class="xact-disclosure">{{ 'xact.disclosure' | transloco }}</p>
    </div>
  `,
})
export class XactPageComponent {
  readonly streams = ['Physical Science', 'Biological Science'];
  readonly subjects = ['Combined Mathematics', 'Physics', 'Chemistry', 'Biology'];

  readonly selectedStream = signal<string>('Physical Science');
  readonly selectedSubject = signal<string>('Combined Mathematics');
  readonly difficulty = signal<'Easy' | 'Medium' | 'Hard'>('Medium');
  readonly questionCount = signal<number>(10);
  readonly timed = signal<boolean>(true);
}
