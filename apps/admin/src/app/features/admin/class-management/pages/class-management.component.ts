import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminClassListItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-class-management',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent],
  template: `
    <ur-admin-page-header
      title="Class Offerings"
      subtitle="Inspect A/L class offerings, teacher eligibility, publication status, and batch capacities (MVP-13-005, MVP-13-008)."
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    <section class="adm-card filter-row">
      <label>
        <span>Search title or teacher</span>
        <input class="adm-input" [(ngModel)]="search" name="search" placeholder="Search..." (keyup.enter)="page.set(1); load()" />
      </label>
      <label>
        <span>Status</span>
        <select class="adm-select" [(ngModel)]="status" name="status" (change)="page.set(1); load()">
          <option value="">All</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
          <option value="Archived">Archived</option>
        </select>
      </label>
      <label>
        <span>Grade</span>
        <select class="adm-select" [(ngModel)]="grade" name="grade" (change)="page.set(1); load()">
          <option value="">All A/L</option>
          <option value="12">Grade 12</option>
          <option value="13">Grade 13</option>
        </select>
      </label>
      <label>
        <span>Medium</span>
        <select class="adm-select" [(ngModel)]="medium" name="medium" (change)="page.set(1); load()">
          <option value="">All</option>
          <option value="English">English</option>
          <option value="Tamil">Tamil</option>
          <option value="Sinhala">Sinhala</option>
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
                <th>Class</th>
                <th>Teacher</th>
                <th>Grade / Medium</th>
                <th>Status</th>
                <th>Batches</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (c of items(); track c.classId) {
                <tr>
                  <td><strong>{{ c.title }}</strong><div class="sub">{{ c.subjects.join(', ') || 'No subjects' }}</div></td>
                  <td>{{ c.teacherName }}</td>
                  <td>Grade {{ c.grade }} · {{ c.medium }}</td>
                  <td><ur-admin-status-badge [label]="c.status" [tone]="c.status === 'Published' ? 'success' : c.status === 'Archived' ? 'neutral' : 'warning'" /></td>
                  <td>{{ c.batchCount }}</td>
                  <td><a class="adm-btn" [routerLink]="['/admin/class-management', c.classId]">Open class</a></td>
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
    .filter-row label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; min-width: 150px; flex: 1; }
    .sub { font-size: 12px; color: #64748b; }
  `],
})
export class ClassManagementPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  search = '';
  status = '';
  grade = '';
  medium = '';
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly items = signal<AdminClassListItem[]>([]);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin'])) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Class management unavailable');
      this.errorMsg.set('Sign in with a live Admin account to view class offerings.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listClasses({
      search: this.search.trim() || undefined,
      status: this.status || undefined,
      grade: this.grade || undefined,
      medium: this.medium || undefined,
      page: this.page(),
      pageSize: 20,
    }).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No classes found');
          this.errorMsg.set('No class offerings match your filters.');
        }
      },
      error: (err) => {
        this.stateMode.set('error');
        this.stateHeading.set('Failed to load classes');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }
}
