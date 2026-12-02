import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminTeacherDetail } from '../../shared/admin-api.service';
import { AdminConfirmDialogComponent, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-teacher-detail',
  standalone: true,
  imports: [CommonModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminConfirmDialogComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Teacher Detail & Publication"
      subtitle="Control public discovery visibility independently of verification approval (MVP-13-004)."
      backRoute="/admin/teachers"
      backLabel="Back to teacher directory"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else if (teacher(); as t) {
      <div class="adm-grid-2">
        <section class="adm-card panel-stack">
          <div class="head-row">
            <h2>{{ t.fullName }}</h2>
            <div class="badges">
              <ur-admin-status-badge [label]="t.verificationStatus" [tone]="t.verificationStatus === 'Approved' ? 'success' : 'warning'" />
              <ur-admin-status-badge [label]="t.isPublished ? 'Published' : 'Hidden'" [tone]="t.isPublished ? 'info' : 'neutral'" />
            </div>
          </div>

          <dl class="kv-list">
            <dt>Email</dt><dd>{{ t.email }}</dd>
            <dt>Account</dt><dd>{{ t.userIsActive && !t.suspendedAtUtc ? 'Active' : 'Suspended' }}</dd>
            <dt>Medium</dt><dd>{{ t.teachingMedium || '—' }}</dd>
            <dt>Subjects</dt><dd>{{ t.subjects.join(', ') || '—' }}</dd>
            <dt>Classes</dt><dd>{{ t.publishedClassCount }} published / {{ t.classCount }} total</dd>
            <dt>Published At</dt><dd>{{ t.publishedAtUtc | colomboTime }}</dd>
          </dl>

          @if (!canPublish() && !t.isPublished) {
            <p class="warn-note">Publishing is blocked: teacher must be Approved, Active, and Unsuspended.</p>
          }
          @if (actionMsg()) {
            <p class="ok-msg" role="status">{{ actionMsg() }}</p>
          }

          @if (isLiveAdmin()) {
            <div class="action-row">
              @if (t.isPublished) {
                <button type="button" class="adm-btn danger" (click)="openPublishDialog(false)">Hide Teacher</button>
              } @else {
                <button type="button" class="adm-btn primary" [disabled]="!canPublish()" (click)="openPublishDialog(true)">Publish Teacher</button>
              }
            </div>
          }
        </section>

        <section class="adm-card panel-stack">
          <h2>Student-Facing Visibility Preview</h2>
          <p class="muted">
            @if (t.isPublished && t.verificationStatus === 'Approved' && t.userIsActive && !t.suspendedAtUtc) {
              Visible in public teacher discovery and class listings (when at least one compliant class is published).
            } @else {
              Hidden from public teacher discovery, public class browse, and demo playback.
            }
          </p>
          <div class="preview-card">
            <strong>{{ t.fullName }}</strong>
            <p>{{ t.headline || 'No headline set.' }}</p>
            <p class="meta">{{ t.bio || 'No bio set.' }}</p>
          </div>
        </section>
      </div>
    }

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      [title]="targetPublish() ? 'Publish Teacher Profile' : 'Hide Teacher Profile'"
      [summary]="targetPublish() ? 'Make this approved teacher eligible for public discovery.' : 'Immediately hide this teacher and their classes/demos from public discovery.'"
      [confirmLabel]="targetPublish() ? 'Publish' : 'Hide'"
      [tone]="targetPublish() ? 'primary' : 'danger'"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submitPublication($event)"
    />
  `,
  styles: [`
    .panel-stack { display: grid; gap: 14px; align-content: start; }
    .head-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .head-row h2 { margin: 0; font-size: 19px; }
    .badges { display: flex; gap: 6px; }
    .kv-list { display: grid; grid-template-columns: 120px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; }
    .warn-note { margin: 0; padding: 10px 12px; border-radius: 10px; background: #fff7ed; color: #9a3412; font-size: 13px; }
    .ok-msg { margin: 0; padding: 10px 12px; border-radius: 10px; background: #ecfdf5; color: #065f46; font-size: 13px; font-weight: 600; }
    .preview-card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; background: #f8fafc; }
    .preview-card p { margin: 6px 0 0; font-size: 14px; }
    .meta { font-size: 13px; color: #475569; }
    .muted { margin: 0; font-size: 13px; color: #475569; }
  `],
})
export class TeacherDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly teacher = signal<AdminTeacherDetail | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');
  readonly actionMsg = signal('');

  readonly dialogOpen = signal(false);
  readonly targetPublish = signal(false);
  readonly busy = signal(false);
  readonly dialogErr = signal('');

  readonly isLiveAdmin = computed(() => !this.session.previewRole() && this.session.hasRole(['admin']));
  readonly canPublish = computed(() => {
    const t = this.teacher();
    return !!t && t.verificationStatus === 'Approved' && t.userIsActive && !t.suspendedAtUtc;
  });

  private teacherId = '';

  ngOnInit(): void {
    this.teacherId = this.route.snapshot.paramMap.get('teacherId') ?? '';
    this.load();
  }

  load(): void {
    this.stateMode.set('loading');
    this.api.getTeacherDetail(this.teacherId).subscribe({
      next: (t) => {
        this.teacher.set(t);
        this.stateMode.set('ready');
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : 'error');
        this.stateHeading.set(err?.status === 404 ? 'Teacher not found' : 'Unable to load teacher');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  openPublishDialog(publish: boolean): void {
    this.targetPublish.set(publish);
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  submitPublication(reason: string): void {
    this.busy.set(true);
    this.dialogErr.set('');
    this.api.setTeacherPublication(this.teacherId, this.targetPublish(), reason).subscribe({
      next: () => {
        this.busy.set(false);
        this.dialogOpen.set(false);
        this.actionMsg.set(this.targetPublish() ? 'Teacher published.' : 'Teacher hidden from public discovery.');
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.dialogErr.set(err?.error?.detail || 'Failed to update publication status.');
      },
    });
  }
}
