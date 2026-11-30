import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-saved-list',
  imports: [CommonModule, RouterModule],
  template: `
    <div class="saved-container">
      <header class="page-header">
        <h1 class="page-title">Saved teachers & classes</h1>
        <p class="page-subtitle">Quickly return to teachers and subjects you bookmarked (HO-04).</p>
      </header>

      <section class="section-block">
        <div class="section-header-row">
          <h2 class="section-title">Saved teachers ({{ savedTeachers.length }})</h2>
          <span class="badge badge-purple">Wishlist</span>
        </div>

        <div *ngIf="savedTeachers.length === 0" class="empty-state">
          <p>No saved teachers yet. Explore teachers and bookmark your favorites!</p>
          <a routerLink="/student/teachers" class="btn btn-outline">Explore Teachers</a>
        </div>

        <div class="teachers-grid">
          <div *ngFor="let t of savedTeachers" class="teacher-card">
            <div class="card-avatar" [style.background]="t.color">{{ t.initials }}</div>
            <div class="card-body">
              <div class="card-top">
                <h3 class="teacher-name">{{ t.name }}</h3>
                <span class="rating-pill">★ {{ t.rating }} ({{ t.reviews }})</span>
              </div>
              <p class="teacher-subject">{{ t.subject }} · {{ t.medium }}</p>
              <p class="teacher-fee">LKR {{ t.fee.toLocaleString() }} <span class="fee-period">/ month</span></p>
              <div class="card-actions">
                <a [routerLink]="['/student/enrollment']" [queryParams]="{ teacher: t.id }" class="btn btn-primary btn-sm">Enroll</a>
                <a [routerLink]="['/student/demo-videos']" class="btn btn-secondary btn-sm">Preview</a>
                <button (click)="removeTeacher(t.id)" class="btn btn-ghost btn-sm text-red" title="Remove">✕</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section-block mt-8">
        <div class="section-header-row">
          <h2 class="section-title">Saved classes ({{ savedClasses.length }})</h2>
          <span class="badge badge-gray">Upcoming Batches</span>
        </div>

        <div class="classes-grid">
          <div *ngFor="let c of savedClasses" class="class-card">
            <div class="class-badge">{{ c.stream }}</div>
            <h3 class="class-title">{{ c.title }}</h3>
            <p class="class-schedule">🕒 {{ c.schedule }}</p>
            <p class="class-teacher">Instructor: {{ c.teacher }}</p>
            <div class="card-footer">
              <span class="status-chip">{{ c.status }}</span>
              <a routerLink="/student/enrollment" class="btn btn-primary btn-sm">Join Batch</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .saved-container { max-width: 960px; margin: 0 auto; padding: 24px 16px; font-family: inherit; }
    .page-header { margin-bottom: 24px; }
    .page-title { font-size: 24px; font-weight: 700; color: #1e293b; margin: 0 0 4px; }
    .page-subtitle { color: #64748b; font-size: 14px; margin: 0; }
    .section-block { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
    .section-header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .section-title { font-size: 16px; font-weight: 600; color: #1e293b; margin: 0; }
    .badge-purple { background: #ede9fe; color: #6d28d9; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 500; }
    .badge-gray { background: #f1f5f9; color: #475569; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 500; }
    .teachers-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
    .teacher-card { display: flex; gap: 14px; padding: 14px; border: 1px solid #f1f5f9; border-radius: 10px; background: #fafafa; }
    .card-avatar { width: 44px; height: 44px; border-radius: 50%; color: #fff; font-weight: 600; display: flex; align-items: center; justify-content: center; font-size: 15px; flex-shrink: 0; }
    .card-body { flex: 1; }
    .card-top { display: flex; justify-content: space-between; align-items: flex-start; }
    .teacher-name { font-size: 14px; font-weight: 600; color: #0f172a; margin: 0; }
    .rating-pill { font-size: 11px; color: #d97706; font-weight: 600; }
    .teacher-subject { font-size: 12px; color: #64748b; margin: 2px 0 6px; }
    .teacher-fee { font-size: 13px; font-weight: 600; color: #4338ca; margin: 0 0 10px; }
    .fee-period { font-size: 11px; color: #94a3b8; font-weight: 400; }
    .card-actions { display: flex; gap: 6px; align-items: center; }
    .btn { display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; text-decoration: none; font-size: 12px; font-weight: 500; cursor: pointer; border: none; padding: 6px 12px; }
    .btn-sm { padding: 4px 10px; font-size: 12px; }
    .btn-primary { background: #4f46e5; color: #fff; }
    .btn-primary:hover { background: #4338ca; }
    .btn-secondary { background: #f1f5f9; color: #334155; }
    .btn-outline { border: 1px solid #cbd5e1; background: transparent; color: #334155; }
    .btn-ghost { background: transparent; color: #94a3b8; }
    .text-red { color: #ef4444 !important; }
    .classes-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
    .class-card { border: 1px solid #f1f5f9; border-radius: 10px; padding: 16px; background: #fafafa; }
    .class-badge { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #6366f1; background: #eef2ff; display: inline-block; padding: 2px 8px; border-radius: 4px; margin-bottom: 8px; }
    .class-title { font-size: 14px; font-weight: 600; margin: 0 0 4px; color: #0f172a; }
    .class-schedule, .class-teacher { font-size: 12px; color: #64748b; margin: 2px 0; }
    .card-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; }
    .status-chip { font-size: 11px; background: #dcfce7; color: #15803d; padding: 2px 8px; border-radius: 4px; font-weight: 500; }
    .mt-8 { margin-top: 24px; }
    .empty-state { text-align: center; padding: 32px; color: #64748b; font-size: 14px; }
  `]
})
export class SavedListComponent {
  savedTeachers = [
    { id: 'T01', name: 'Dr. Arul Kumaran', initials: 'AK', color: '#6366f1', subject: 'Combined Maths', medium: 'Tamil Medium', fee: 2000, rating: 4.9, reviews: 184 },
    { id: 'T02', name: 'Mrs. Priyanthi Silva', initials: 'PS', color: '#8b5cf6', subject: 'Biology', medium: 'English Medium', fee: 1800, rating: 4.8, reviews: 142 },
    { id: 'T03', name: 'Mr. K. Selvaratnam', initials: 'KS', color: '#0ea5e9', subject: 'Physics', medium: 'Tamil Medium', fee: 1750, rating: 4.7, reviews: 96 }
  ];

  savedClasses = [
    { title: 'Grade 12 Physics Theory', stream: 'Physical Science', schedule: 'Saturday · 4:00 PM – 6:30 PM', teacher: 'Mr. K. Selvaratnam', status: 'Admissions Open' },
    { title: 'Grade 13 Biology Paper Class', stream: 'Bio Science', schedule: 'Sunday · 8:30 AM – 11:00 AM', teacher: 'Mrs. Priyanthi Silva', status: 'Starting Next Week' }
  ];

  removeTeacher(id: string) {
    this.savedTeachers = this.savedTeachers.filter(t => t.id !== id);
  }
}
