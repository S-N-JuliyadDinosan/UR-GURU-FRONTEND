import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminTeacherDirectoryItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-teacher-directory',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent],
  template: `
    <ur-admin-page-header
      title="Teacher Directory"
      subtitle="Search teachers and manage public visibility (MVP-13-004)."
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    <section class="adm-card filter-row">
      <label>
        <span>Search name or headline</span>
        <input class="adm-input" [(ngModel)]="search" name="search" placeholder="Search..." (keyup.enter)="page.set(1); load()" />
      </label>
      <label>
        <span>Verification</span>
        <select class="adm-select" [(ngModel)]="verificationStatus" name="verificationStatus" (change)="page.set(1); load()">
          <option value="">All</option>
          <option value="Approved">Approved</option>
          <option value="Pending">Pending</option>
          <option value="Rejected">Rejected</option>
        </select>
      </label>
      <label>
        <span>Publication</span>
        <select class="adm-select" [(ngModel)]="isPublished" name="isPublished" (change)="page.set(1); load()">
          <option value="">All</option>
          <option value="true">Published</option>
          <option value="false">Hidden</option>
        </select>
      </label>
      <button type="button" class="adm-btn primary" (click)="page.set(1); load()">Apply</button>
    </section>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else {
      <div class="adm-card">
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>Verification</th>
                <th>Account</th>
                <th>Publication</th>
                <th>Medium &amp; Subjects</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (t of items(); track t.teacherProfileId) {
                <tr>
                  <td><strong>{{ t.fullName }}</strong><div class="sub">{{ t.headline }}</div></td>
                  <td><ur-admin-status-badge [label]="t.verificationStatus" [tone]="t.verificationStatus === 'Approved' ? 'success' : t.verificationStatus === 'Rejected' ? 'danger' : 'warning'" /></td>
                  <td><ur-admin-status-badge [label]="t.userIsActive && !t.suspendedAtUtc ? 'Active' : 'Suspended'" [tone]="t.userIsActive && !t.suspendedAtUtc ? 'success' : 'danger'" /></td>
                  <td><ur-admin-status-badge [label]="t.isPublished ? 'Published' : 'Hidden'" [tone]="t.isPublished ? 'info' : 'neutral'" /></td>
                  <td>{{ t.teachingMedium || '—' }} · {{ t.subjects.join(', ') || '—' }}</td>
                  <td><a class="adm-btn" [routerLink]="['/admin/teachers', t.teacherProfileId]">Manage</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <ur-admin-pagination [page]="page()" [totalPages]="totalPages()" [totalCount]="totalCount()" (pageChange)="page.set($event); load()" />
      </div>
    }
  `,
  styles: [`
    .filter-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: end; margin-bottom: 16px; }
    .filter-row label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; min-width: 170px; flex: 1; }
    .sub { font-size: 12px; color: #64748b; }
  `],
})
export class TeacherDirectoryComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  search = '';
  verificationStatus = '';
  isPublished = '';
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly items = signal<AdminTeacherDirectoryItem[]>([]);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin'])) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Teacher directory unavailable');
      this.errorMsg.set('Sign in with a live Admin account to view teachers.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listTeachers({
      search: this.search.trim() || undefined,
      verificationStatus: this.verificationStatus || undefined,
      isPublished: this.isPublished || undefined,
      page: this.page(),
      pageSize: 20,
    }).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No matching teachers');
          this.errorMsg.set('Try clearing filters.');
        }
      },
      error: (err) => {
        this.stateMode.set('error');
        this.stateHeading.set('Failed to load teachers');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }
}
