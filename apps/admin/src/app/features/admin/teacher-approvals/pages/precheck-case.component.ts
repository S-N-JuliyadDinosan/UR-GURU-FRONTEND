import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService, PrecheckDetail } from '../../shared/admin-api.service';
import { AdminConfirmDialogComponent, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminTimelineComponent, TimelineEntry } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-precheck-case',
  standalone: true,
  imports: [CommonModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminConfirmDialogComponent, AdminTimelineComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Administrative Precheck Case"
      subtitle="Verify identity evidence and NIC consistency before HR interview."
      backRoute="/admin/teacher-approvals"
      backLabel="Back to teacher queue"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : stateMode() === 'forbidden' ? 'forbidden' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else if (detail(); as d) {
      <div class="adm-grid-2">
        <section class="adm-card case-panel">
          <div class="case-head">
            <h2>{{ d.fullName }}</h2>
            <ur-admin-status-badge [label]="d.stage" tone="info" />
          </div>
          <dl class="kv-list">
            <dt>Email</dt><dd>{{ d.email }}</dd>
            <dt>NIC Check</dt>
            <dd>
              <ur-admin-status-badge [label]="d.nicCheckStatus" [tone]="d.nicCheckStatus === 'Matched' ? 'success' : 'warning'" />
              @if (d.possibleNicDuplicate) {
                <ur-admin-status-badge label="Possible Duplicate NIC" tone="danger" />
              }
            </dd>
            <dt>Date of Birth</dt><dd>{{ d.dateOfBirth || '—' }}</dd>
            <dt>District / City</dt><dd>{{ d.districtCity }}</dd>
            <dt>Occupation</dt><dd>{{ d.currentOccupation }}</dd>
            <dt>Experience</dt><dd>{{ d.experienceMonths ?? 0 }} months</dd>
            <dt>Teaching Medium</dt><dd>{{ d.teachingMedium }}</dd>
          </dl>

          @if (actionMsg()) {
            <p class="ok-msg" role="status">{{ actionMsg() }}</p>
          }

          <div class="action-row">
            <button type="button" class="adm-btn primary" [disabled]="d.stage !== 'Submitted'" (click)="openDecision('Prechecked')">
              Mark Prechecked
            </button>
            <button type="button" class="adm-btn" [disabled]="d.stage !== 'Submitted'" (click)="openDecision('MoreInformation')">
              Request More Information
            </button>
          </div>
        </section>

        <section class="adm-card case-panel">
          <h2>Protected Identity Images</h2>
          <p class="note">Loaded via authenticated no-store blob requests. Never stored in browser storage.</p>
          <div class="img-grid">
            @for (img of d.images; track img.documentId) {
              <figure class="img-card">
                <figcaption>{{ img.slot }} · {{ img.uploadedAtUtc | colomboTime }}</figcaption>
                @if (imageUrls()[img.documentId]; as url) {
                  <img [src]="url" [alt]="img.slot" />
                } @else {
                  <div class="img-placeholder">Loading protected image...</div>
                }
              </figure>
            }
          </div>
        </section>
      </div>

      <section class="adm-card" style="margin-top: 16px;">
        <h2>Precheck History</h2>
        <ur-admin-timeline [items]="timeline()" />
      </section>
    }

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      [title]="pendingDecision() === 'Prechecked' ? 'Confirm Precheck Pass' : 'Request More Information'"
      [summary]="pendingDecision() === 'Prechecked' ? 'Advance this teacher application to the HR interview queue.' : 'Return this application to the teacher for corrections.'"
      [confirmLabel]="pendingDecision() === 'Prechecked' ? 'Confirm Precheck' : 'Send Request'"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submitDecision($event)"
    />
  `,
  styles: [`
    .case-panel { display: grid; gap: 14px; align-content: start; }
    .case-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .case-head h2 { margin: 0; font-size: 19px; }
    .kv-list { display: grid; grid-template-columns: 140px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; color: #0f172a; }
    .action-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .ok-msg { margin: 0; padding: 10px 12px; border-radius: 10px; background: #ecfdf5; color: #065f46; font-size: 13px; font-weight: 600; }
    .note { margin: 0; font-size: 12px; color: #64748b; }
    .img-grid { display: grid; gap: 12px; }
    .img-card { margin: 0; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; background: #f8fafc; }
    .img-card figcaption { font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 8px; }
    .img-card img { width: 100%; max-height: 220px; object-fit: contain; border-radius: 8px; background: #fff; }
    .img-placeholder { padding: 24px; text-align: center; font-size: 13px; color: #64748b; }
  `],
})
export class PrecheckCaseComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);

  readonly detail = signal<PrecheckDetail | null>(null);
  readonly timeline = signal<TimelineEntry[]>([]);
  readonly imageUrls = signal<Record<string, string>>({});
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'forbidden' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');
  readonly actionMsg = signal('');

  readonly dialogOpen = signal(false);
  readonly pendingDecision = signal<'Prechecked' | 'MoreInformation'>('Prechecked');
  readonly busy = signal(false);
  readonly dialogErr = signal('');

  private teacherId = '';

  ngOnInit(): void {
    this.teacherId = this.route.snapshot.paramMap.get('teacherId') ?? '';
    this.load();
  }

  ngOnDestroy(): void {
    this.revokeImages();
    this.detail.set(null);
  }

  load(): void {
    this.revokeImages();
    this.stateMode.set('loading');
    this.api.getPrecheckDetail(this.teacherId).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.timeline.set(
          d.history.map((h) => ({
            title: h.decision,
            actor: h.reviewedByAdminId,
            atUtc: h.reviewedAtUtc,
            detail: h.reason,
          }))
        );
        this.stateMode.set('ready');
        for (const img of d.images) {
          this.api.fetchProtectedAssetBlob(`/api/v1/admin/teacher-applications/${this.teacherId}/images/${img.documentId}`).subscribe({
            next: (blob) => {
              const objUrl = URL.createObjectURL(blob);
              this.imageUrls.update((map) => ({ ...map, [img.documentId]: objUrl }));
            },
          });
        }
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : err?.status === 403 ? 'forbidden' : 'error');
        this.stateHeading.set(err?.status === 404 ? 'Application not found' : 'Unable to load precheck case');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  openDecision(decision: 'Prechecked' | 'MoreInformation'): void {
    this.pendingDecision.set(decision);
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  submitDecision(reason: string): void {
    this.busy.set(true);
    this.dialogErr.set('');
    this.api.decidePrecheck(this.teacherId, this.pendingDecision(), reason).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.dialogOpen.set(false);
        this.actionMsg.set(`Precheck updated to ${res.stage}.`);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.dialogErr.set(err?.error?.detail || (err?.status === 409 ? 'Stale state conflict. Refresh and review.' : 'Failed to record precheck decision.'));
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
