import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, PendingDemoItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-demo-moderation',
  standalone: true,
  imports: [CommonModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Pending Demo Queue"
      subtitle="Moderate uploaded teacher demo videos before public playback (MVP-13-006)."
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else {
      <div class="adm-card">
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>Title &amp; Class</th>
                <th>Teacher</th>
                <th>Processing</th>
                <th>Rights</th>
                <th>Uploaded (Asia/Colombo)</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (d of items(); track d.demoId) {
                <tr>
                  <td><strong>{{ d.title }}</strong><div class="sub">{{ d.classTitle }} · {{ d.durationSeconds }}s</div></td>
                  <td>{{ d.teacherName }}</td>
                  <td><ur-admin-status-badge [label]="d.processingStatus" [tone]="d.processingStatus === 'Ready' ? 'success' : d.processingStatus === 'Failed' ? 'danger' : 'warning'" /></td>
                  <td><ur-admin-status-badge [label]="d.rightsDeclared ? 'Declared' : 'Missing'" [tone]="d.rightsDeclared ? 'success' : 'danger'" /></td>
                  <td>{{ (d.uploadedAtUtc || d.createdAtUtc) | colomboTime }}</td>
                  <td><a class="adm-btn primary" [routerLink]="['/admin/demo-moderation', d.demoId]">Review demo</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <ur-admin-pagination [page]="page()" [totalPages]="totalPages()" [totalCount]="totalCount()" (pageChange)="page.set($event); load()" />
      </div>
    }
  `,
  styles: [`.sub { font-size: 12px; color: #64748b; }`],
})
export class DemoModerationPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly items = signal<PendingDemoItem[]>([]);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin'])) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Demo queue unavailable');
      this.errorMsg.set('Sign in with a live Admin account to review pending demos.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listPendingDemos(this.page(), 20).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No pending demos');
          this.errorMsg.set('All uploaded demos have been reviewed.');
        }
      },
      error: (err) => {
        this.stateMode.set('error');
        this.stateHeading.set('Failed to load demos');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }
}
