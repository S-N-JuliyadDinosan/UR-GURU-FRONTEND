import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminDemoDetail } from '../../shared/admin-api.service';
import { AdminConfirmDialogComponent, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-demo-review-case',
  standalone: true,
  imports: [CommonModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminConfirmDialogComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Demo Review Case"
      subtitle="Preview protected demo asset and approve or reject for public playback (MVP-13-007)."
      backRoute="/admin/demo-moderation"
      backLabel="Back to demo queue"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else if (demo(); as d) {
      <div class="adm-grid-2">
        <section class="adm-card stack">
          <div class="head-row">
            <h2>{{ d.title }}</h2>
            <ur-admin-status-badge [label]="d.moderationStatus" [tone]="d.moderationStatus === 'Approved' ? 'success' : d.moderationStatus === 'Rejected' ? 'danger' : 'warning'" />
          </div>
          <dl class="kv-list">
            <dt>Teacher</dt><dd>{{ d.teacherName }}</dd>
            <dt>Class</dt><dd>{{ d.classTitle }} ({{ d.classStatus }})</dd>
            <dt>Processing</dt><dd><ur-admin-status-badge [label]="d.processingStatus" [tone]="d.processingStatus === 'Ready' ? 'success' : 'warning'" /></dd>
            <dt>Rights Declared</dt><dd>{{ d.rightsDeclared ? 'Yes' : 'No' }}</dd>
            <dt>Rights Evidence</dt><dd>{{ d.rightsEvidence || 'Missing' }}</dd>
            <dt>Duration / Size</dt><dd>{{ d.durationSeconds }}s · {{ d.fileSizeBytes }} bytes</dd>
            <dt>Reviewed At</dt><dd>{{ d.reviewedAtUtc | colomboTime }}</dd>
            <dt>Public Visibility</dt><dd>{{ publicVisibilityText() }}</dd>
          </dl>

          @if (actionMsg()) {
            <p class="ok-msg" role="status">{{ actionMsg() }}</p>
          }

          <div class="action-row">
            @if (isLiveAdmin()) {
              <button type="button" class="adm-btn success" [disabled]="!canApprove()" (click)="openDecision('Approve')">Approve Demo</button>
              <button type="button" class="adm-btn danger" [disabled]="d.moderationStatus !== 'Pending'" (click)="openDecision('Reject')">Reject Demo</button>
            } @else {
              <p class="muted">Live Admin role required to approve or reject demos.</p>
            }
          </div>
          @if (!canApprove() && d.moderationStatus === 'Pending') {
            <p class="muted">Approval is disabled until ProcessingStatus is Ready and RightsDeclared is present.</p>
          }
        </section>

        <section class="adm-card stack">
          <h2>Protected Reviewer Preview</h2>
          @if (videoBlobUrl(); as url) {
            <video controls preload="metadata" [src]="url" style="width:100%; border-radius:10px; background:#000;"></video>
          } @else {
            <p class="muted">{{ videoErr() || 'Loading protected preview stream...' }}</p>
          }
        </section>
      </div>
    }

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      [title]="pendingDecision() === 'Approve' ? 'Approve Demo Video' : 'Reject Demo Video'"
      [summary]="pendingDecision() === 'Approve' ? 'Approve this demo for public playback on eligible classes.' : 'Reject this demo video. It will remain blocked from public playback.'"
      [confirmLabel]="pendingDecision()"
      [tone]="pendingDecision() === 'Reject' ? 'danger' : 'primary'"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submitDecision($event)"
    />
  `,
  styles: [`
    .stack { display: grid; gap: 12px; align-content: start; }
    .head-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .head-row h2 { margin: 0; font-size: 19px; }
    .kv-list { display: grid; grid-template-columns: 140px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; }
    .action-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .ok-msg { margin: 0; padding: 10px 12px; border-radius: 10px; background: #ecfdf5; color: #065f46; font-size: 13px; font-weight: 600; }
    .muted { margin: 0; font-size: 13px; color: #64748b; }
  `],
})
export class DemoReviewCaseComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly demo = signal<AdminDemoDetail | null>(null);
  readonly videoBlobUrl = signal<string | null>(null);
  readonly videoErr = signal('');
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');
  readonly actionMsg = signal('');

  readonly dialogOpen = signal(false);
  readonly pendingDecision = signal<'Approve' | 'Reject'>('Approve');
  readonly busy = signal(false);
  readonly dialogErr = signal('');

  readonly isLiveAdmin = computed(() => !this.session.previewRole() && this.session.hasRole(['admin']));

  readonly canApprove = computed(() => {
    const d = this.demo();
    return this.isLiveAdmin() && !!d && d.moderationStatus === 'Pending' && d.processingStatus === 'Ready' && d.rightsDeclared && !!d.rightsEvidence;
  });

  readonly publicVisibilityText = computed(() => {
    const d = this.demo();
    if (!d) return 'Hidden';
    return d.moderationStatus === 'Approved' && d.processingStatus === 'Ready' && d.rightsDeclared && d.classStatus === 'Published' && d.teacherApproved && d.teacherPublished
      ? 'Publicly playable'
      : 'Not publicly playable';
  });

  private demoId = '';

  ngOnInit(): void {
    this.demoId = this.route.snapshot.paramMap.get('demoId') ?? '';
    this.load();
  }

  ngOnDestroy(): void {
    this.revokeVideo();
    this.demo.set(null);
  }

  load(): void {
    this.revokeVideo();
    this.stateMode.set('loading');
    this.api.getDemoDetail(this.demoId).subscribe({
      next: (d) => {
        this.demo.set(d);
        this.stateMode.set('ready');
        this.api.fetchProtectedAssetBlob(d.streamPath).subscribe({
          next: (blob) => this.videoBlobUrl.set(URL.createObjectURL(blob)),
          error: () => this.videoErr.set('Protected video stream unavailable (storage may be offline or upload incomplete).'),
        });
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : 'error');
        this.stateHeading.set(err?.status === 404 ? 'Demo not found' : 'Unable to load demo');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  openDecision(decision: 'Approve' | 'Reject'): void {
    this.pendingDecision.set(decision);
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  submitDecision(reason: string): void {
    this.busy.set(true);
    this.dialogErr.set('');
    this.api.decideDemo(this.demoId, this.pendingDecision(), reason).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.dialogOpen.set(false);
        this.actionMsg.set(`Demo ${res.moderationStatus.toLowerCase()}.`);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.dialogErr.set(err?.error?.detail || 'Failed to record demo decision.');
      },
    });
  }

  private revokeVideo(): void {
    const url = this.videoBlobUrl();
    if (url) URL.revokeObjectURL(url);
    this.videoBlobUrl.set(null);
  }
}
