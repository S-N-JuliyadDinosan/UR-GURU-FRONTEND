import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { SessionService } from '@ur/core/auth/session.service';
import {
  AdminApiService,
  XactPaperSummary,
  XactQuestionPreview,
  XactSourceHealth,
  XactTopicSummary,
} from '../../shared/admin-api.service';
import {
  AdminPageHeaderComponent,
  AdminStatePanelComponent,
  AdminStatusBadgeComponent,
} from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-question-bank',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminPageHeaderComponent,
    AdminStatePanelComponent,
    AdminStatusBadgeComponent,
    ColomboTimePipe,
  ],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="Question Bank &amp; External Source"
        subtitle="Inspect Exam Munnodi source rights/connectivity (/api/v1/xact/catalog/status) and approved read-only papers &amp; topics."
      >
        <button type="button" class="adm-btn" (click)="load()" [disabled]="loading()">Refresh</button>
      </ur-admin-page-header>

      <div class="info-note" role="note">
        <strong>External source boundary:</strong> UR GURU consumes verified Exam Munnodi content and does not author source questions locally. Admin source-approval/translation-editing write endpoints are not exposed in the current backend release.
      </div>

      @if (stateMode() !== 'ready') {
        <ur-admin-state-panel
          [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'"
          [heading]="stateHeading()"
          [message]="errorMsg()"
          [showRetry]="stateMode() === 'error'"
          (retry)="load()"
        />
      } @else {
        @if (health(); as h) {
          <section class="adm-card health-card" aria-label="External question source health">
            <div class="health-head">
              <div>
                <span class="eyebrow">{{ h.providerCode }}</span>
                <h2>{{ h.displayName }}</h2>
              </div>
              <div class="badges">
                <ur-admin-status-badge [label]="'Permission: ' + h.permissionStatus" [tone]="h.permissionStatus === 'Approved' ? 'success' : 'warning'" />
                <ur-admin-status-badge [label]="h.isExternalServiceReachable ? 'Service Reachable' : 'Service Unreachable'" [tone]="h.isExternalServiceReachable ? 'success' : 'warning'" />
              </div>
            </div>
            <p class="health-msg">{{ h.message }}</p>
            <dl class="kv-list">
              <dt>Service Status</dt><dd>{{ h.serviceStatus }}</dd>
              <dt>Caching Policy</dt><dd>{{ h.allowedCachingPolicy }}</dd>
              <dt>Permission Ref</dt><dd>{{ h.permissionReference || '—' }}</dd>
              <dt>Checked (Asia/Colombo)</dt><dd>{{ h.checkedAtUtc | colomboTime }}</dd>
            </dl>
          </section>
        }

        <div class="qb-grid">
          <section class="adm-card stack">
            <h2>Approved Past Papers ({{ papers().length }})</h2>
            @if (papers().length > 0) {
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <thead>
                    <tr>
                      <th>Paper</th>
                      <th>Subject / Medium</th>
                      <th>Year</th>
                      <th>Questions</th>
                      <th>Rights</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (p of papers(); track p.paperId) {
                      <tr>
                        <td><strong>{{ p.title }}</strong><div class="sub">{{ p.paperCode }}</div></td>
                        <td>{{ p.subjectName }} · {{ p.medium }}</td>
                        <td>{{ p.year }}</td>
                        <td>{{ p.availableQuestions }}</td>
                        <td><ur-admin-status-badge [label]="p.contentRightsStatus" tone="success" /></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="muted">No approved past papers returned by the catalog.</p>
            }
          </section>

          <section class="adm-card stack">
            <h2>Approved Topics ({{ topics().length }})</h2>
            @if (topics().length > 0) {
              <div class="topic-list">
                @for (t of topics(); track t.topicId + t.medium) {
                  <button type="button" class="topic-btn" [class.selected]="selectedTopicKey() === t.topicId + ':' + t.medium" (click)="previewQuestions(t)">
                    <div>
                      <strong>{{ t.name }}</strong>
                      <div class="sub">{{ t.subjectName }} · {{ t.medium }} · {{ t.availableQuestionCount }} Qs</div>
                    </div>
                    <span class="link-hint">Preview →</span>
                  </button>
                }
              </div>
            } @else {
              <p class="muted">No approved topics returned by the catalog.</p>
            }
          </section>
        </div>

        @if (previews().length > 0 || previewTopicLabel()) {
          <section class="adm-card stack" style="margin-top: 16px;">
            <h2>Question Previews (Answer Keys Withheld): {{ previewTopicLabel() }}</h2>
            @for (q of previews(); track q.questionId) {
              <article class="q-card">
                <div class="q-stem">{{ q.stem }}</div>
                <ul class="q-opts">
                  @for (opt of q.options; track opt.optionId) {
                    <li><code>{{ opt.optionId }}</code> {{ opt.text }}</li>
                  }
                </ul>
                <small class="sub">Source: {{ q.sourceProvider }} {{ q.sourcePaperYear ? '· ' + q.sourcePaperYear : '' }} · Explanation available: {{ q.hasExplanationAvailable ? 'Yes' : 'No' }}</small>
              </article>
            } @empty {
              <p class="muted">No question previews available for this topic and medium.</p>
            }
          </section>
        }
      }
    </div>
  `,
  styles: [`
    .info-note { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; padding: 12px 16px; border-radius: 12px; font-size: 13px; margin-bottom: 16px; }
    .health-card { display: grid; gap: 10px; margin-bottom: 16px; }
    .health-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .health-head h2 { margin: 2px 0 0; font-size: 18px; }
    .eyebrow { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; }
    .badges { display: flex; gap: 8px; flex-wrap: wrap; }
    .health-msg { margin: 0; font-size: 14px; color: #334155; }
    .kv-list { display: grid; grid-template-columns: 170px 1fr; gap: 6px 12px; margin: 0; font-size: 13px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; }
    .qb-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; align-items: start; }
    .stack { display: grid; gap: 12px; }
    .stack h2 { margin: 0; font-size: 17px; }
    .topic-list { display: grid; gap: 8px; max-height: 420px; overflow-y: auto; }
    .topic-btn { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 10px 12px; border-radius: 10px; border: 1px solid #e2e8f0; background: #fff; cursor: pointer; font-family: inherit; }
    .topic-btn.selected { border-color: #0d47ff; background: #eff6ff; }
    .link-hint { font-size: 12px; font-weight: 600; color: #0d47ff; }
    .q-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #f8fafc; display: grid; gap: 8px; }
    .q-stem { font-weight: 600; font-size: 14px; color: #0f172a; }
    .q-opts { margin: 0; padding-left: 18px; display: grid; gap: 4px; font-size: 13px; color: #334155; }
    .sub { font-size: 12px; color: #64748b; }
    .muted { margin: 0; font-size: 14px; color: #64748b; }
  `],
})
export class QuestionBankPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly loading = signal(false);
  readonly health = signal<XactSourceHealth | null>(null);
  readonly papers = signal<XactPaperSummary[]>([]);
  readonly topics = signal<XactTopicSummary[]>([]);
  readonly previews = signal<XactQuestionPreview[]>([]);
  readonly selectedTopicKey = signal('');
  readonly previewTopicLabel = signal('');

  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  readonly isLiveAdmin = computed(() => !this.session.previewRole() && this.session.hasRole(['admin']));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || !this.session.current()) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Unavailable in preview mode');
      this.errorMsg.set('Sign in with a live Admin account to inspect Exam Munnodi source health and catalog.');
      return;
    }

    this.loading.set(true);
    this.stateMode.set('loading');
    forkJoin({
      health: this.isLiveAdmin() ? this.api.getXactSourceStatus().pipe(catchError(() => of(null))) : of(null),
      papers: this.api.listXactPapers().pipe(catchError(() => of(null))),
      topics: this.api.listXactTopics().pipe(catchError(() => of(null))),
    }).subscribe((res) => {
      this.loading.set(false);
      if (!res.health && !res.papers && !res.topics) {
        this.stateMode.set('error');
        this.stateHeading.set('Unable to load Question Bank');
        this.errorMsg.set('Please retry.');
        return;
      }
      this.health.set(res.health);
      this.papers.set(res.papers ?? []);
      this.topics.set(res.topics ?? []);
      this.stateMode.set('ready');
    });
  }

  previewQuestions(topic: XactTopicSummary): void {
    this.selectedTopicKey.set(`${topic.topicId}:${topic.medium}`);
    this.previewTopicLabel.set(`${topic.name} (${topic.medium})`);
    this.api.listXactQuestionPreviews(topic.topicId, topic.medium, 5).subscribe({
      next: (qs) => this.previews.set(qs),
      error: () => this.previews.set([]),
    });
  }
}
