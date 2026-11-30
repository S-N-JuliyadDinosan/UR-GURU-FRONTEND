import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

type SupportView = 'SP-01' | 'SP-02' | 'FB-02' | 'SP-03';
type TopicCat = 'Account' | 'Payments' | 'Classes' | 'Safety';

interface HelpTopic {
  readonly titleKey: string;
  readonly route: string;
}

const TOPICS: readonly HelpTopic[] = [
  { titleKey: 'support.topic1', route: '/student/live-class' },
  { titleKey: 'support.topic2', route: '/student/payments' },
  { titleKey: 'support.topic3', route: '/student/demo-videos' },
  { titleKey: 'support.topic4', route: '/student/classes' },
];

@Component({
  selector: 'ur-student-support',
  imports: [RouterLink, TranslocoPipe],
  styleUrl: '../support.styles.scss',
  template: `
    <div class="support-page">
      <div class="a-kicker">{{ 'support.kicker' | transloco }} · {{ view() }}</div>

      @switch (view()) {
        @case ('SP-01') {
          <h2 class="a-title">{{ 'support.title' | transloco }}</h2>
          <p class="a-sub">{{ 'support.subtitle' | transloco }}</p>

          <div class="searchbar">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
              [placeholder]="'support.searchPlaceholder' | transloco"
            />
          </div>

          <div class="a-sec">{{ 'support.popularTopics' | transloco }}</div>
          @for (topic of visibleTopics(); track topic.titleKey) {
            <a class="option" [routerLink]="topic.route">
              <strong style="font-size: 13px;">{{ topic.titleKey | transloco }}</strong>
              <span aria-hidden="true">›</span>
            </a>
          }

          <div class="a-sec">{{ 'support.needMoreHelp' | transloco }}</div>
          <div class="actions">
            <button type="button" class="btn" (click)="view.set('SP-02')">
              {{ 'support.createRequestBtn' | transloco }}
            </button>
            <button type="button" class="btn secondary" (click)="view.set('FB-02')">
              {{ 'support.reportSafetyBtn' | transloco }}
            </button>
          </div>
        }

        @case ('SP-02') {
          <h2 class="a-title">{{ 'support.contactTitle' | transloco }}</h2>
          <p class="a-sub">{{ 'support.contactSub' | transloco }}</p>

          <div class="a-sec">{{ 'support.topicLabel' | transloco }}</div>
          <div class="chips">
            <button type="button" class="chip" [class.on]="selectedCat() === 'Account'" (click)="selectedCat.set('Account')">
              {{ 'support.catAccount' | transloco }}
            </button>
            <button type="button" class="chip" [class.on]="selectedCat() === 'Payments'" (click)="selectedCat.set('Payments')">
              {{ 'support.catPayments' | transloco }}
            </button>
            <button type="button" class="chip" [class.on]="selectedCat() === 'Classes'" (click)="selectedCat.set('Classes')">
              {{ 'support.catClasses' | transloco }}
            </button>
            <button type="button" class="chip" [class.on]="selectedCat() === 'Safety'" (click)="selectedCat.set('Safety')">
              {{ 'support.catSafety' | transloco }}
            </button>
          </div>

          <label class="label" for="sup-ref">{{ 'support.refLabel' | transloco }}</label>
          <div class="field">
            <input id="sup-ref" type="text" [placeholder]="'support.refPlaceholder' | transloco" />
          </div>

          <label class="label" for="sup-issue">{{ 'support.issueLabel' | transloco }}</label>
          <div class="field">
            <textarea id="sup-issue" [placeholder]="'support.issuePlaceholder' | transloco"></textarea>
          </div>

          <div class="actions">
            <button type="button" class="btn" (click)="view.set('SP-03')">
              {{ 'support.sendRequestBtn' | transloco }}
            </button>
            <button type="button" class="btn secondary" (click)="view.set('SP-01')">
              {{ 'support.backToHelp' | transloco }}
            </button>
          </div>
        }

        @case ('FB-02') {
          <h2 class="a-title">{{ 'support.reportTitle' | transloco }}</h2>
          <p class="a-sub">{{ 'support.reportSub' | transloco }}</p>

          <div class="a-sec">{{ 'support.concernQuestion' | transloco }}</div>
          <button type="button" class="option" [class.on]="concern() === 1" (click)="concern.set(1)">
            <div style="display: flex; align-items: center; gap: 12px;">
              <span class="radio"></span>
              <div>
                <strong style="display: block; font-size: 13px;">{{ 'support.concern1Title' | transloco }}</strong>
                <small style="color: #536784;">{{ 'support.concern1Desc' | transloco }}</small>
              </div>
            </div>
          </button>
          <button type="button" class="option" [class.on]="concern() === 2" (click)="concern.set(2)">
            <div style="display: flex; align-items: center; gap: 12px;">
              <span class="radio"></span>
              <div>
                <strong style="display: block; font-size: 13px;">{{ 'support.concern2Title' | transloco }}</strong>
                <small style="color: #536784;">{{ 'support.concern2Desc' | transloco }}</small>
              </div>
            </div>
          </button>
          <button type="button" class="option" [class.on]="concern() === 3" (click)="concern.set(3)">
            <div style="display: flex; align-items: center; gap: 12px;">
              <span class="radio"></span>
              <div>
                <strong style="display: block; font-size: 13px;">{{ 'support.concern3Title' | transloco }}</strong>
                <small style="color: #536784;">{{ 'support.concern3Desc' | transloco }}</small>
              </div>
            </div>
          </button>

          <label class="label" for="rep-details">{{ 'support.detailsLabel' | transloco }}</label>
          <div class="field">
            <textarea id="rep-details" [placeholder]="'support.detailsPlaceholder' | transloco"></textarea>
          </div>

          <section class="card soft">
            <b>{{ 'support.privacyTitle' | transloco }}</b>
            <p>{{ 'support.privacyDesc' | transloco }}</p>
          </section>

          <div class="actions">
            <button type="button" class="btn" (click)="view.set('SP-03')">
              {{ 'support.sendReportBtn' | transloco }}
            </button>
            <button type="button" class="btn secondary" (click)="view.set('SP-01')">
              {{ 'support.backToHelp' | transloco }}
            </button>
          </div>
        }

        @case ('SP-03') {
          <section class="confirm-box">
            <div class="ok-icon" aria-hidden="true">✓</div>
            <h2 class="a-title">{{ 'support.submittedTitle' | transloco }}</h2>
            <p class="a-sub">{{ 'support.submittedSub' | transloco }}</p>
            <p style="font-size: 13px; margin: 0 0 18px;">
              <strong>{{ 'support.referenceLabel' | transloco }}:</strong> DEMO-SP-1042
            </p>
            <button type="button" class="btn" (click)="view.set('SP-01')">
              {{ 'support.backToHelp' | transloco }}
            </button>
          </section>
        }
      }
    </div>
  `,
})
export class SupportPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly view = signal<SupportView>('SP-01');
  readonly query = signal<string>('');
  readonly selectedCat = signal<TopicCat>('Classes');
  readonly concern = signal<1 | 2 | 3>(1);

  readonly visibleTopics = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return TOPICS;
    return TOPICS.filter((t) =>
      t.titleKey.toLowerCase().includes(q) || t.route.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const screen = params['screen'];
      if (screen && ['SP-01', 'SP-02', 'FB-02', 'SP-03'].includes(screen)) {
        this.view.set(screen as SupportView);
      }
    });
  }
}
