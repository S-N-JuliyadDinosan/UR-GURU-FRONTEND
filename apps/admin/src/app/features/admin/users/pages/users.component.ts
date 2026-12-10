import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminUserListItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="User Directory"
      subtitle="Search Student, Teacher, and Admin accounts and manage account status (MVP-13-012)."
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    <section class="adm-card filter-row">
      <label>
        <span>Search name or email</span>
        <input class="adm-input" [(ngModel)]="search" name="search" placeholder="Search..." (keyup.enter)="page.set(1); load()" />
      </label>
      <label>
        <span>Role</span>
        <select class="adm-select" [(ngModel)]="role" name="role" (change)="page.set(1); load()">
          <option value="">All roles</option>
          <option value="Student">Student</option>
          <option value="Teacher">Teacher</option>
          <option value="Admin">Admin</option>
        </select>
      </label>
      <label>
        <span>Status</span>
        <select class="adm-select" [(ngModel)]="isActive" name="isActive" (change)="page.set(1); load()">
          <option value="">All</option>
          <option value="true">Active</option>
          <option value="false">Suspended</option>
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
                <th>User</th>
                <th>Roles</th>
                <th>Status</th>
                <th>Created (Asia/Colombo)</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (u of items(); track u.userId) {
                <tr>
                  <td><strong>{{ u.fullName }}</strong><div class="sub">{{ u.email }}</div></td>
                  <td>{{ u.roles.join(', ') || '—' }}</td>
                  <td><ur-admin-status-badge [label]="u.isActive && !u.suspendedAtUtc ? 'Active' : 'Suspended'" [tone]="u.isActive && !u.suspendedAtUtc ? 'success' : 'danger'" /></td>
                  <td>{{ u.createdAtUtc | colomboTime }}</td>
                  <td><a class="adm-btn" [routerLink]="['/admin/users', u.userId]">Manage</a></td>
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
export class UsersPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  search = '';
  role = '';
  isActive = '';
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly items = signal<AdminUserListItem[]>([]);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin'])) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('User directory unavailable');
      this.errorMsg.set('Sign in with a live Admin account to view users.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listUsers({
      search: this.search.trim() || undefined,
      role: this.role || undefined,
      isActive: this.isActive || undefined,
      page: this.page(),
      pageSize: 20,
    }).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No matching users');
          this.errorMsg.set('Try clearing filters.');
        }
      },
      error: (err) => {
        this.stateMode.set('error');
        this.stateHeading.set('Failed to load users');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }
}
