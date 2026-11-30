import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

type SupportView = 'SP-01' | 'SP-02' | 'FB-02' | 'SP-03';
type TopicCat = 'Account' | 'Payments' | 'Classes' | 'Safety';

interface HelpTopic {
  readonly titleKey: string;
  readonly keywords: string;
  readonly route: string;
  readonly queryParams?: Record<string, string>;
}

const TOPICS: readonly HelpTopic[] = [
  { titleKey: 'support.topic1', keywords: 'join live class waiting room audio video', route: '/student/live-class' },
  { titleKey: 'support.topic2', keywords: 'payment pending receipt gateway fee refund', route: '/student/payments', queryParams: { screen: 'PY-02' } },
  { titleKey: 'support.topic3', keywords: 'teaching preview demo video clip trial', route: '/student/demo-videos' },
  { titleKey: 'support.topic4', keywords: 'change teacher cancel batch schedule class', route: '/student/payments', queryParams: { screen: 'RG-01' } },
];

@Component({
  selector: 'ur-student-support',
  imports: [FormsModule, RouterLink, TranslocoPipe],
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
            <a class="option" [routerLink]="topic.route" [queryParams]="topic.queryParams">
              <strong style="font-size: 13px;">{{ topic.titleKey | transloco }}</strong>
              <span aria-hidden="true">›</span>
            </a>
          } @empty {
            <div class="card soft">
              <p style="margin: 0; font-size: 13px;">No matching help topics. Create a support request below.</p>
            </div>
          }

          <div class="a-sec">{{ 'support.needMoreHelp' | transloco }}</div>
          <div class="actions">
            <button type="button" class="btn" (click)="openView('SP-02')">
              {{ 'support.createRequestBtn' | transloco }}
            </button>
            <button type="button" class="btn secondary" (click)="openView('FB-02')">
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
            <input id="sup-ref" type="text" [(ngModel)]="referenceText" [placeholder]="'support.refPlaceholder' | transloco" />
          </div>

          <label class="label" for="sup-issue">{{ 'support.issueLabel' | transloco }} *</label>
          <div class="field">
            <textarea
              id="sup-issue"
              [(ngModel)]="issueText"
              (ngModelChange)="formError.set('')"
              [placeholder]="'support.issuePlaceholder' | transloco"
            ></textarea>
          </div>

          @if (formError()) {
            <p role="alert" style="color: #b91c1c; font-size: 12px; font-weight: 700; margin: 6px 0 10px;">
              {{ formError() }}
            </p>
          }

          <div class="actions">
            <button type="button" class="btn" (click)="submitSupportRequest()">
              {{ 'support.sendRequestBtn' | transloco }}
            </button>
            <button type="button" class="btn secondary" (click)="openView('SP-01')">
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

          <label class="label" for="rep-details">{{ 'support.detailsLabel' | transloco }} *</label>
          <div class="field">
            <textarea
              id="rep-details"
              [(ngModel)]="reportDetails"
              (ngModelChange)="formError.set('')"
              [placeholder]="'support.detailsPlaceholder' | transloco"
            ></textarea>
          </div>

          @if (formError()) {
            <p role="alert" style="color: #b91c1c; font-size: 12px; font-weight: 700; margin: 6px 0 10px;">
              {{ formError() }}
            </p>
          }

          <section class="card soft">
            <b>{{ 'support.privacyTitle' | transloco }}</b>
            <p>{{ 'support.privacyDesc' | transloco }}</p>
          </section>

          <div class="actions">
            <button type="button" class="btn" (click)="submitSafetyReport()">
              {{ 'support.sendReportBtn' | transloco }}
            </button>
            <button type="button" class="btn secondary" (click)="openView('SP-01')">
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
            <button type="button" class="btn" (click)="openView('SP-01')">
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
  readonly formError = signal<string>('');

  referenceText = '';
  issueText = '';
  reportDetails = '';

  readonly visibleTopics = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return TOPICS;
    return TOPICS.filter((t) => t.keywords.includes(q));
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen');
      if (sc === 'SP-01' || sc === 'SP-02' || sc === 'SP-03' || sc === 'FB-02') {
        this.openView(sc);
      }
    });
  }

  openView(next: SupportView): void {
    this.formError.set('');
    this.view.set(next);
  }

  submitSupportRequest(): void {
    if (this.issueText.trim().length < 10) {
      this.formError.set('Please describe your issue (at least 10 characters).');
      return;
    }
    this.formError.set('');
    this.view.set('SP-03');
  }

  submitSafetyReport(): void {
    if (this.reportDetails.trim().length < 10) {
      this.formError.set('Please tell us what happened (at least 10 characters).');
      return;
    }
    this.formError.set('');
    this.view.set('SP-03');
  }
}
