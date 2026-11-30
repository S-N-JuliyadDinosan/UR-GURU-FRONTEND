import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'ur-student-xact-results',
  imports: [RouterLink, TranslocoPipe],
  styleUrl: '../../xact/xact.styles.scss',
  template: `
    <div class="xact-page">
      <div class="a-kicker">{{ 'xact.resultsKicker' | transloco }}</div>

      <section class="xresult-hero">
        <div class="xresult-medal" aria-hidden="true">🏆</div>
        <h2>{{ 'xact.scoreHeadline' | transloco }}</h2>
        <p>{{ 'xact.scoreSub' | transloco }}</p>
      </section>

      <div class="xmetrics">
        <div class="xmetric">
          <b>80%</b>
          <span>{{ 'xact.metricAccuracy' | transloco }}</span>
        </div>
        <div class="xmetric">
          <b>18m 40s</b>
          <span>{{ 'xact.metricTime' | transloco }}</span>
        </div>
        <div class="xmetric">
          <b>✓</b>
          <span>{{ 'xact.metricStatusVal' | transloco }}</span>
        </div>
      </div>

      <section class="xcard">
        <h3>{{ 'xact.breakdownTitle' | transloco }}</h3>
        <div class="xrow">
          <span>{{ 'xact.topic1' | transloco }}</span>
          <strong>4 / 4 (100%)</strong>
        </div>
        <div class="xrow">
          <span>{{ 'xact.topic2' | transloco }}</span>
          <strong>2 / 3 (67%)</strong>
        </div>
        <div class="xrow">
          <span>{{ 'xact.topic3' | transloco }}</span>
          <strong>2 / 3 (67%)</strong>
        </div>
      </section>

      <section class="xcard">
        <h3>{{ 'xact.explanationTitle' | transloco }}</h3>
        <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #36425d;">
          {{ 'xact.explanationBody' | transloco }}
        </p>
      </section>

      <div class="xactions">
        <a class="xbtn" routerLink="/student/xact-attempt">
          {{ 'xact.reviewAttemptBtn' | transloco }}
        </a>
        <a class="xbtn primary" routerLink="/student/xact">
          {{ 'xact.practiceAgainBtn' | transloco }}
        </a>
      </div>
    </div>
  `,
})
export class XactResultsPageComponent {}
