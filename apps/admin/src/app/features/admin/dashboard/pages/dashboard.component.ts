import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminAuditLogItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Operations Dashboard"
      subtitle="Platform moderation queues and recent administrative activity (Asia/Colombo)."
    >
      <button type="button" class="adm-btn" (click)="load()" [disabled]="loading()">Refresh</button>
    </ur-admin-page-header>

    <section class="hero-card">
      <div>
        <span class="hero-eyebrow">UR GURU · Administration</span>
        <h2>Operations Control Center</h2>
        <p>{{ isAdminOnlyOrAdmin() ? 'Review teacher verification applications, demo uploads, manual refunds, support cases, and user account status from live backend records.' : 'Schedule Google Meet HR interviews and record live screening outcomes for prechecked teacher applicants.' }}</p>
      </div>
      <a class="adm-btn hero-cta" routerLink="/admin/teacher-approvals">Review applications →</a>
    </section>

    @if (loading()) {
      <ur-admin-state-panel mode="loading" />
    } @else {
      <section class="kpi-grid" aria-label="Needs attention">
        @if (isAdmin()) {
          <a class="adm-card kpi-card" routerLink="/admin/teacher-approvals">
            <span class="kpi-label">Pending Teacher Reviews</span>
            <strong class="kpi-val">{{ teacherCount() !== null ? teacherCount() : 'Unavailable' }}</strong>
            <span class="kpi-sub">MVP-13-001 queue</span>
          </a>
          <a class="adm-card kpi-card" routerLink="/admin/demo-moderation">
            <span class="kpi-label">Pending Demo Videos</span>
            <strong class="kpi-val">{{ demoCount() !== null ? demoCount() : 'Unavailable' }}</strong>
            <span class="kpi-sub">MVP-13-006 queue</span>
          </a>
          <a class="adm-card kpi-card" routerLink="/admin/payments-refunds">
            <span class="kpi-label">Requested Refunds</span>
            <strong class="kpi-val">{{ refundCount() !== null ? refundCount() : 'Unavailable' }}</strong>
            <span class="kpi-sub">Manual review required</span>
          </a>
          <a class="adm-card kpi-card" routerLink="/admin/support">
            <span class="kpi-label">Open Support Cases</span>
            <strong class="kpi-val">{{ supportCount() !== null ? supportCount() : 'Unavailable' }}</strong>
            <span class="kpi-sub">Support &amp; safeguarding</span>
          </a>
          <a class="adm-card kpi-card" routerLink="/admin/users">
            <span class="kpi-label">Registered Accounts</span>
            <strong class="kpi-val">{{ userCount() !== null ? userCount() : 'Unavailable' }}</strong>
            <span class="kpi-sub">Active &amp; suspended oversight</span>
          </a>
        }
        @if (isAdmin() || isHr()) {
          <a class="adm-card kpi-card" routerLink="/admin/teacher-approvals">
            <span class="kpi-label">HR Interview Queue</span>
            <strong class="kpi-val">{{ hrCount() !== null ? hrCount() : 'Unavailable' }}</strong>
            <span class="kpi-sub">Prechecked applicants</span>
          </a>
        }
        <a class="adm-card kpi-card" routerLink="/admin/notifications">
          <span class="kpi-label">Unread Notifications</span>
          <strong class="kpi-val">{{ unreadCount() !== null ? unreadCount() : 'Unavailable' }}</strong>
          <span class="kpi-sub">Staff inbox</span>
        </a>
      </section>

      @if (isAdmin()) {
        <section class="adm-card" style="margin-top: 20px;">
          <div class="section-head">
            <h2>Recent Administrative Decisions</h2>
            <a class="link-btn" routerLink="/admin/audit-logs">View all audit logs →</a>
          </div>

          @if (recentAudits().length > 0) {
            <div class="adm-table-wrap">
              <table class="adm-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Actor</th>
                    <th>Time (Asia/Colombo)</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of recentAudits(); track a.id) {
                    <tr>
                      <td><ur-admin-status-badge [label]="a.actionType" tone="info" /></td>
                      <td>{{ a.entityType }} · {{ a.entityId.slice(0, 8) }}</td>
                      <td>{{ a.actorName }}</td>
                      <td>{{ a.createdAtUtc | colomboTime }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="muted">{{ auditUnavailable() ? 'Audit activity unavailable in current session.' : 'No recent administrative decisions recorded.' }}</p>
          }
        </section>
      }
    }
  `,
  styles: [`
    .hero-card { background: linear-gradient(135deg, #0b1a3d 0%, #0d47ff 65%, #0284c7 100%); color: #fff; border-radius: 16px; padding: 24px; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
    .hero-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #67e8f9; }
    .hero-card h2 { margin: 4px 0; font-size: 22px; font-weight: 800; color: #fff; }
    .hero-card p { margin: 0; max-width: 620px; font-size: 14px; color: #e2e8f0; line-height: 1.5; }
    .hero-cta { background: #fff; color: #0b1a3d; border-color: #fff; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
    .kpi-card { text-decoration: none; color: inherit; display: grid; gap: 6px; transition: border-color 0.15s ease, transform 0.15s ease; }
    .kpi-card:hover { border-color: var(--adm-blue); transform: translateY(-1px); }
    .kpi-label { font-size: 13px; font-weight: 600; color: var(--adm-muted); }
    .kpi-val { font-size: 28px; font-weight: 800; color: var(--adm-text); }
    .kpi-sub { font-size: 12px; color: var(--adm-muted); }
    .section-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
    .section-head h2 { margin: 0; font-size: 17px; color: var(--adm-text); }
    .link-btn { font-size: 13px; font-weight: 600; color: var(--adm-link); text-decoration: none; }
    .muted { color: var(--adm-muted); font-size: 14px; margin: 0; }
  `],
})
export class DashboardPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly loading = signal(false);
  readonly teacherCount = signal<number | null>(null);
  readonly demoCount = signal<number | null>(null);
  readonly refundCount = signal<number | null>(null);
  readonly supportCount = signal<number | null>(null);
  readonly userCount = signal<number | null>(null);
  readonly hrCount = signal<number | null>(null);
  readonly unreadCount = signal<number | null>(null);
  readonly recentAudits = signal<AdminAuditLogItem[]>([]);
  readonly auditUnavailable = signal(false);

  isAdmin(): boolean {
    return this.session.hasRole(['admin']);
  }

  isHr(): boolean {
    return this.session.hasRole(['hr']);
  }

  isAdminOnlyOrAdmin(): boolean {
    return this.isAdmin() || !this.isHr();
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || (!this.isAdmin() && !this.isHr())) {
      this.teacherCount.set(null);
      this.demoCount.set(null);
      this.refundCount.set(null);
      this.supportCount.set(null);
      this.userCount.set(null);
      this.hrCount.set(null);
      this.unreadCount.set(null);
      this.recentAudits.set([]);
      this.auditUnavailable.set(true);
      return;
    }

    this.loading.set(true);
    forkJoin({
      teachers: this.isAdmin() ? this.api.listPendingTeachers(1, 1).pipe(catchError(() => of(null))) : of(null),
      demos: this.isAdmin() ? this.api.listPendingDemos(1, 1).pipe(catchError(() => of(null))) : of(null),
      refunds: this.isAdmin() ? this.api.listRefunds('Requested', 1, 1).pipe(catchError(() => of(null))) : of(null),
      support: this.isAdmin() ? this.api.listSupportCases({ status: 'Open', page: 1, pageSize: 1 }).pipe(catchError(() => of(null))) : of(null),
      users: this.isAdmin() ? this.api.listUsers({ page: 1, pageSize: 1 }).pipe(catchError(() => of(null))) : of(null),
      audits: this.isAdmin() ? this.api.listAuditLogs({ page: 1, pageSize: 8 }).pipe(catchError(() => of(null))) : of(null),
      hr: this.isAdmin() || this.isHr() ? this.api.listHrQueue(1, 50).pipe(catchError(() => of(null))) : of(null),
      unread: this.api.getUnreadNotificationCount().pipe(catchError(() => of(null))),
    }).subscribe((res) => {
      this.loading.set(false);
      this.teacherCount.set(res.teachers ? res.teachers.totalCount : null);
      this.demoCount.set(res.demos ? res.demos.totalCount : null);
      this.refundCount.set(res.refunds ? res.refunds.totalCount : null);
      this.supportCount.set(res.support ? res.support.totalCount : null);
      this.userCount.set(res.users ? res.users.totalCount : null);
      this.hrCount.set(res.hr ? res.hr.length : null);
      this.unreadCount.set(res.unread ? res.unread.unreadCount : null);
      if (res.audits) {
        this.recentAudits.set(res.audits.items);
        this.auditUnavailable.set(false);
      } else {
        this.recentAudits.set([]);
        this.auditUnavailable.set(true);
      }
    });
  }
}
