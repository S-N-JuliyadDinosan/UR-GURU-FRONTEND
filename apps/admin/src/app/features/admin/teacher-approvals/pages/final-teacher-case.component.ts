import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, TeacherVerificationEvidence } from '../../shared/admin-api.service';
import { AdminConfirmDialogComponent, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminTimelineComponent, TimelineEntry } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-final-teacher-case',
  standalone: true,
  imports: [CommonModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminConfirmDialogComponent, AdminTimelineComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Final Teacher Verification"
      subtitle="Inspect verification evidence (MVP-13-002) and record final decision (MVP-13-003)."
      backRoute="/admin/teacher-approvals"
      backLabel="Back to teacher queue"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : stateMode() === 'forbidden' ? 'forbidden' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else if (evidence(); as ev) {
      <div class="adm-grid-2">
        <section class="adm-card case-panel">
          <div class="case-head">
            <h2>{{ ev.fullName }}</h2>
            <div class="badges">
              <ur-admin-status-badge [label]="ev.applicationStage" tone="info" />
              <ur-admin-status-badge [label]="ev.verificationStatus" [tone]="ev.verificationStatus === 'Approved' ? 'success' : ev.verificationStatus === 'Rejected' ? 'danger' : 'warning'" />
            </div>
          </div>

          <dl class="kv-list">
            <dt>Masked NIC</dt><dd>{{ ev.maskedNic || '—' }}</dd>
            <dt>NIC Check</dt>
            <dd>
              <ur-admin-status-badge [label]="ev.nicCheckStatus" [tone]="ev.nicCheckStatus === 'Matched' ? 'success' : 'warning'" />
              @if (ev.possibleNicDuplicate) {
                <ur-admin-status-badge label="Possible Duplicate NIC" tone="danger" />
              }
            </dd>
            <dt>Submitted</dt><dd>{{ ev.applicationSubmittedAtUtc | colomboTime }}</dd>
            <dt>App Version</dt><dd>v{{ ev.applicationVersion }}</dd>
            <dt>Occupation</dt><dd>{{ ev.currentOccupation || '—' }}</dd>
            <dt>Experience</dt><dd>{{ ev.experienceMonths ?? 0 }} months</dd>
            <dt>Medium</dt><dd>{{ ev.teachingMedium || '—' }}</dd>
          </dl>

          <div class="checklist">
            <h3>Approval Prerequisites</h3>
            <ul>
              <li [class.ok]="!!ev.applicationSubmittedAtUtc">Application submitted ({{ ev.documents.length }} protected documents)</li>
              <li [class.ok]="hasPrecheckPass()">Admin Precheck passed</li>
              <li [class.ok]="hasInterviewPass()">HR Interview passed</li>
            </ul>
          </div>

          @if (actionMsg()) {
            <p class="ok-msg" role="status">{{ actionMsg() }}</p>
          }
          @if (notifyFailId(); as reviewId) {
            <div class="warn-box" role="alert">
              <span>Decision saved, but email notification failed.</span>
              <button type="button" class="adm-btn" [disabled]="busy()" (click)="retryNotification(reviewId)">Retry Notification</button>
            </div>
          }

          <div class="action-row">
            @if (isLiveAdmin()) {
              <button type="button" class="adm-btn success" [disabled]="!canApprove()" (click)="openDecision('Approve')">Approve</button>
              <button type="button" class="adm-btn" [disabled]="!canDecidePending()" (click)="openDecision('MoreInformation')">Request More Info</button>
              <button type="button" class="adm-btn danger" [disabled]="!canDecidePending()" (click)="openDecision('Reject')">Reject</button>
              @if (ev.applicationStage === 'Rejected' && ev.verificationStatus === 'Rejected') {
                <button type="button" class="adm-btn primary" (click)="openDecision('Reopen')">Reopen</button>
              }
            } @else {
              <p class="muted">Live Admin role required to execute final verification decisions.</p>
            }
          </div>
        </section>

        <section class="adm-card case-panel">
          <h2>Protected Identity Evidence</h2>
          <p class="note">Authenticated no-store stream via backend document endpoint. Raw storage keys are never exposed.</p>
          <div class="img-grid">
            @for (doc of ev.documents; track doc.documentId) {
              <figure class="img-card">
                <figcaption>{{ doc.documentType }} · {{ doc.uploadedAtUtc | colomboTime }}</figcaption>
                @if (imageUrls()[doc.documentId]; as url) {
                  <img [src]="url" [alt]="doc.documentType" />
                } @else {
                  <div class="img-placeholder">Loading protected image...</div>
                }
              </figure>
            } @empty {
              <p class="muted">No identity documents uploaded.</p>
            }
          </div>
        </section>
      </div>

      <section class="adm-card" style="margin-top: 16px;">
        <h2>Full Verification Timeline</h2>
        <ur-admin-timeline [items]="timeline()" />
      </section>
    }

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      [title]="'Confirm Teacher Decision: ' + pendingDecision()"
      [summary]="'This records an immutable audit log and updates the teacher verification status.'"
      [confirmLabel]="pendingDecision()"
      [tone]="pendingDecision() === 'Reject' ? 'danger' : 'primary'"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submitDecision($event)"
    />
  `,
  styles: [`
    .case-panel { display: grid; gap: 14px; align-content: start; }
    .case-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .case-head h2 { margin: 0; font-size: 19px; }
    .badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .kv-list { display: grid; grid-template-columns: 140px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; color: #0f172a; }
    .checklist h3 { margin: 0 0 8px; font-size: 14px; color: #0f172a; }
    .checklist ul { margin: 0; padding-left: 18px; display: grid; gap: 4px; font-size: 13px; color: #64748b; }
    .checklist li.ok { color: #065f46; font-weight: 600; }
    .action-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .ok-msg { margin: 0; padding: 10px 12px; border-radius: 10px; background: #ecfdf5; color: #065f46; font-size: 13px; font-weight: 600; }
    .warn-box { padding: 10px 12px; border-radius: 10px; background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 13px; }
    .note, .muted { margin: 0; font-size: 13px; color: #64748b; }
    .img-grid { display: grid; gap: 12px; }
    .img-card { margin: 0; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; background: #f8fafc; }
    .img-card figcaption { font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 8px; }
    .img-card img { width: 100%; max-height: 220px; object-fit: contain; border-radius: 8px; background: #fff; }
    .img-placeholder { padding: 24px; text-align: center; font-size: 13px; color: #64748b; }
  `],
})
export class FinalTeacherCaseComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly evidence = signal<TeacherVerificationEvidence | null>(null);
  readonly imageUrls = signal<Record<string, string>>({});
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'forbidden' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');
  readonly actionMsg = signal('');
  readonly notifyFailId = signal<string | null>(null);

  readonly dialogOpen = signal(false);
  readonly pendingDecision = signal<'Approve' | 'Reject' | 'MoreInformation' | 'Reopen'>('Approve');
  readonly busy = signal(false);
  readonly dialogErr = signal('');

  readonly isLiveAdmin = computed(() => !this.session.previewRole() && this.session.hasRole(['admin']));
  readonly hasPrecheckPass = computed(() => this.evidence()?.precheckHistory.some((p) => p.decision === 'Prechecked') ?? false);
  readonly hasInterviewPass = computed(() => this.evidence()?.interviewHistory.some((i) => i.result === 'Passed') ?? false);
  readonly canApprove = computed(() => {
    const ev = this.evidence();
    return !!ev && ev.applicationStage === 'InterviewPassed' && ev.verificationStatus === 'Pending';
  });
  readonly canDecidePending = computed(() => {
    const ev = this.evidence();
    return !!ev && (ev.applicationStage === 'InterviewPassed' || ev.applicationStage === 'InterviewFailed') && ev.verificationStatus === 'Pending';
  });

  readonly timeline = computed<TimelineEntry[]>(() => {
    const ev = this.evidence();
    if (!ev) return [];
    const entries: TimelineEntry[] = [
      ...ev.precheckHistory.map((p) => ({ title: `Precheck: ${p.decision}`, actor: p.reviewedByAdminId, atUtc: p.reviewedAtUtc, detail: p.reason })),
      ...ev.interviewHistory.map((i) => ({ title: `HR Interview: ${i.result}`, actor: i.resultByHrId || i.scheduledByHrId, atUtc: i.resultAtUtc || i.scheduledAtUtc, detail: i.reason })),
      ...ev.finalReviewHistory.map((f) => ({ title: `Final Review: ${f.decision} (Email: ${f.notificationStatus})`, actor: f.reviewedByAdminId, atUtc: f.reviewedAtUtc, detail: f.reason })),
    ];
    return entries.sort((a, b) => new Date(a.atUtc).getTime() - new Date(b.atUtc).getTime());
  });

  private teacherId = '';

  ngOnInit(): void {
    this.teacherId = this.route.snapshot.paramMap.get('teacherId') ?? '';
    this.load();
  }

  ngOnDestroy(): void {
    this.revokeImages();
    this.evidence.set(null);
  }

  load(): void {
    this.revokeImages();
    this.stateMode.set('loading');
    this.api.getTeacherVerification(this.teacherId).subscribe({
      next: (ev) => {
        this.evidence.set(ev);
        const failedReview = [...ev.finalReviewHistory].reverse().find((r) => r.notificationStatus === 'Failed');
        this.notifyFailId.set(failedReview ? failedReview.id : null);
        this.stateMode.set('ready');
        for (const doc of ev.documents) {
          this.api.fetchProtectedAssetBlob(doc.secureImagePath).subscribe({
            next: (blob) => {
              const objUrl = URL.createObjectURL(blob);
              this.imageUrls.update((map) => ({ ...map, [doc.documentId]: objUrl }));
            },
          });
        }
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : err?.status === 403 ? 'forbidden' : 'error');
        this.stateHeading.set(err?.status === 404 ? 'Teacher not found' : 'Unable to load verification evidence');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  openDecision(decision: 'Approve' | 'Reject' | 'MoreInformation' | 'Reopen'): void {
    this.pendingDecision.set(decision);
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  submitDecision(reason: string): void {
    this.busy.set(true);
    this.dialogErr.set('');
    this.api.decideTeacher(this.teacherId, this.pendingDecision(), reason).subscribe({
      next: () => {
        this.busy.set(false);
        this.dialogOpen.set(false);
        this.actionMsg.set(`Decision '${this.pendingDecision()}' recorded.`);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        if (err?.status === 503) {
          this.dialogOpen.set(false);
          this.actionMsg.set('Decision saved; email notification failed.');
          this.load();
          return;
        }
        this.dialogErr.set(err?.error?.detail || (err?.status === 409 ? 'Prerequisites not met or stale application state. Refresh and review.' : 'Decision failed.'));
      },
    });
  }

  retryNotification(reviewId: string): void {
    this.busy.set(true);
    this.api.retryFinalReviewNotification(this.teacherId, reviewId).subscribe({
      next: () => {
        this.busy.set(false);
        this.actionMsg.set('Notification sent successfully.');
        this.load();
      },
      error: () => {
        this.busy.set(false);
        this.actionMsg.set('Notification retry failed.');
      },
    });
  }

  private revokeImages(): void {
    for (const url of Object.values(this.imageUrls())) {
      URL.revokeObjectURL(url);
    }
    this.imageUrls.set({});
  }
}
