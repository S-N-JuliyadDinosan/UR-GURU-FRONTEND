import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminUserDetail } from '../../shared/admin-api.service';
import { AdminConfirmDialogComponent, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-user-detail',
  standalone: true,
  imports: [CommonModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminConfirmDialogComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="User Account Detail"
      subtitle="Suspend or reactivate user accounts with immediate token revocation (MVP-13-012)."
      backRoute="/admin/users"
      backLabel="Back to user directory"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else if (user(); as u) {
      <section class="adm-card stack">
        <div class="head-row">
          <div>
            <h2>{{ u.fullName }}</h2>
            <p class="sub">{{ u.email }}</p>
          </div>
          <ur-admin-status-badge [label]="u.isActive && !u.suspendedAtUtc ? 'Active' : 'Suspended'" [tone]="u.isActive && !u.suspendedAtUtc ? 'success' : 'danger'" />
        </div>

        <dl class="kv-list">
          <dt>User ID</dt><dd><code>{{ u.userId }}</code></dd>
          <dt>Roles</dt><dd>{{ u.roles.join(', ') || '—' }}</dd>
          <dt>Email Confirmed</dt><dd>{{ u.emailConfirmed ? 'Yes' : 'No' }}</dd>
          <dt>Created At</dt><dd>{{ u.createdAtUtc | colomboTime }}</dd>
          @if (u.suspendedAtUtc) {
            <dt>Suspended At</dt><dd>{{ u.suspendedAtUtc | colomboTime }}</dd>
            <dt>Suspension Reason</dt><dd>{{ u.suspensionReason || '—' }}</dd>
          }
          @if (u.teacherProfileId) {
            <dt>Teacher Profile</dt><dd>{{ u.teacherVerificationStatus }} · Published: {{ u.teacherIsPublished ? 'Yes' : 'No' }}</dd>
          }
        </dl>

        @if (actionMsg()) {
          <p class="ok-msg" role="status">{{ actionMsg() }}</p>
        }

        @if (isSelf()) {
          <p class="warn-note">You cannot suspend your own administrator account.</p>
        }

        @if (isLiveAdmin()) {
          <div class="action-row">
            @if (u.isActive && !u.suspendedAtUtc) {
              <button type="button" class="adm-btn danger" [disabled]="isSelf()" (click)="openDialog('Suspend')">Suspend Account</button>
            } @else {
              <button type="button" class="adm-btn primary" (click)="openDialog('Reactivate')">Reactivate Account</button>
            }
          </div>
        }
      </section>
    }

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      [title]="targetAction() === 'Suspend' ? 'Suspend User Account' : 'Reactivate User Account'"
      [summary]="targetAction() === 'Suspend'
        ? 'Suspending revokes all active refresh sessions, immediately denies existing access tokens, and hides any linked teacher profile.'
        : 'Reactivating allows login again. It does NOT automatically restore teacher publication or verification approval.'"
      [confirmLabel]="targetAction()"
      [tone]="targetAction() === 'Suspend' ? 'danger' : 'primary'"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submitStatus($event)"
    />
  `,
  styles: [`
    .stack { display: grid; gap: 14px; max-width: 760px; }
    .head-row { display: flex; justify-content: space-between; align-items: start; gap: 12px; }
    .head-row h2 { margin: 0; font-size: 20px; }
    .sub { margin: 4px 0 0; font-size: 13px; color: #475569; }
    .kv-list { display: grid; grid-template-columns: 150px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; word-break: break-word; }
    .warn-note { margin: 0; padding: 10px 12px; border-radius: 10px; background: #fff7ed; color: #9a3412; font-size: 13px; }
    .ok-msg { margin: 0; padding: 10px 12px; border-radius: 10px; background: #ecfdf5; color: #065f46; font-size: 13px; font-weight: 600; }
  `],
})
export class UserDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly user = signal<AdminUserDetail | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');
  readonly actionMsg = signal('');

  readonly dialogOpen = signal(false);
  readonly targetAction = signal<'Suspend' | 'Reactivate'>('Suspend');
  readonly busy = signal(false);
  readonly dialogErr = signal('');

  readonly isLiveAdmin = computed(() => !this.session.previewRole() && this.session.hasRole(['admin']));
  readonly isSelf = computed(() => {
    const me = this.session.current()?.user?.email;
    const u = this.user();
    return !!me && !!u && me.toLowerCase() === u.email.toLowerCase();
  });

  private userId = '';

  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('userId') ?? '';
    this.load();
  }

  load(): void {
    this.stateMode.set('loading');
    this.api.getUserDetail(this.userId).subscribe({
      next: (u) => {
        this.user.set(u);
        this.stateMode.set('ready');
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : 'error');
        this.stateHeading.set(err?.status === 404 ? 'User not found' : 'Unable to load user');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  openDialog(action: 'Suspend' | 'Reactivate'): void {
    this.targetAction.set(action);
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  submitStatus(reason: string): void {
    this.busy.set(true);
    this.dialogErr.set('');
    this.api.changeUserStatus(this.userId, this.targetAction(), reason).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.dialogOpen.set(false);
        this.actionMsg.set(
          this.targetAction() === 'Suspend'
            ? `User suspended (${res.revokedSessionCount} active session(s) revoked).`
            : 'User account reactivated.'
        );
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.dialogErr.set(err?.error?.detail || 'Failed to change user status.');
      },
    });
  }
}
