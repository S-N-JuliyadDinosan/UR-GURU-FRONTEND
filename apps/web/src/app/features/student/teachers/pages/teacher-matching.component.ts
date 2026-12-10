import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-teacher-matching',
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="matching-container">
      <!-- Tabs for DS-06, DS-07, DS-08 -->
      <nav class="nav-tabs">
        <button [class.active]="activeTab === 'preferences'" (click)="activeTab = 'preferences'" class="tab-btn">
          1. Matching Preferences (DS-07)
        </button>
        <button [class.active]="activeTab === 'suggested'" (click)="activeTab = 'suggested'" class="tab-btn">
          2. Suggested Teachers (DS-08)
        </button>
        <button [class.active]="activeTab === 'compare'" (click)="activeTab = 'compare'" class="tab-btn">
          3. Compare Teachers (DS-06)
        </button>
      </nav>

      <!-- TAB 1: DS-07 Matching Preferences -->
      <div *ngIf="activeTab === 'preferences'" class="tab-content">
        <header class="tab-header">
          <h2 class="title">Find your teacher match</h2>
          <p class="subtitle">Tell us what matters most in your A/L class (DS-07).</p>
        </header>

        <div class="form-card">
          <!-- District -->
          <div class="form-group">
            <label class="form-label">Your District</label>
            <select [(ngModel)]="preferences.district" class="form-select">
              <option *ngFor="let d of districts" [value]="d">{{ d }}</option>
            </select>
          </div>

          <!-- Goal -->
          <div class="form-group">
            <label class="form-label">Main learning goal</label>
            <div class="chips-row">
              <button *ngFor="let g of goals" type="button" [class.selected]="preferences.goal === g" (click)="preferences.goal = g" class="chip">
                {{ g }}
              </button>
            </div>
          </div>

          <!-- Time -->
          <div class="form-group">
            <label class="form-label">Preferred class time</label>
            <div class="chips-row">
              <button *ngFor="let t of timeSlots" type="button" [class.selected]="preferences.time === t" (click)="preferences.time = t" class="chip">
                {{ t }}
              </button>
            </div>
          </div>

          <!-- Medium -->
          <div class="form-group">
            <label class="form-label">Teaching medium</label>
            <div class="chips-row">
              <button *ngFor="let m of mediums" type="button" [class.selected]="preferences.medium === m" (click)="preferences.medium = m" class="chip">
                {{ m }}
              </button>
            </div>
          </div>

          <!-- Budget -->
          <div class="form-group">
            <label class="form-label">Monthly tuition budget (LKR)</label>
            <input type="number" [(ngModel)]="preferences.budget" placeholder="e.g. 2000" class="form-input" />
          </div>

          <div class="info-box">
            <span class="info-icon">ℹ</span>
            <div>
              <strong>How matching works</strong>
              <p class="info-text">Matches use available subject, medium, schedule, and fee data. AI ranking requires separate review.</p>
            </div>
          </div>

          <button (click)="findMatches()" class="btn btn-primary btn-block">
            View suggested teachers →
          </button>
        </div>
      </div>

      <!-- TAB 2: DS-08 Suggested Teachers -->
      <div *ngIf="activeTab === 'suggested'" class="tab-content">
        <header class="tab-header">
          <h2 class="title">Suggested teachers</h2>
          <p class="subtitle">Recommendations based on your selected preferences (DS-08).</p>
        </header>

        <div class="match-banner">
          <span class="sparkle">✦</span>
          <div>
            <strong>High preference match</strong>
            <p class="banner-sub">Medium ({{ preferences.medium }}), budget (~LKR {{ preferences.budget }}) and {{ preferences.time }} time align with these educators.</p>
          </div>
        </div>

        <div class="suggestions-list">
          <div *ngFor="let t of suggestedList; let i = index" class="suggestion-card">
            <div class="match-rank">#{{ i + 1 }} Recommended</div>
            <div class="suggestion-body">
              <div class="avatar" [style.background]="t.color">{{ t.initials }}</div>
              <div class="info">
                <div class="info-head">
                  <h3 class="name">{{ t.name }}</h3>
                  <span class="match-score">{{ t.matchPercentage }}% Match</span>
                </div>
                <p class="subject">{{ t.subject }} · {{ t.medium }} · {{ t.experience }}</p>
                <div class="match-reasons">
                  <span *ngFor="let r of t.reasons" class="reason-tag">✓ {{ r }}</span>
                </div>
                <div class="suggestion-footer">
                  <span class="fee">LKR {{ t.fee.toLocaleString() }} <small>/ month</small></span>
                  <div class="btn-group">
                    <button (click)="selectForCompare(t)" class="btn btn-outline btn-sm">Add to Compare</button>
                    <a [routerLink]="['/student/enrollment']" class="btn btn-primary btn-sm">Enroll Now</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="action-footer">
          <button (click)="activeTab = 'preferences'" class="btn btn-secondary">← Adjust preferences</button>
          <button (click)="activeTab = 'compare'" class="btn btn-primary">Compare selected ({{ compareList.length }}) →</button>
        </div>
      </div>

      <!-- TAB 3: DS-06 Compare Teachers -->
      <div *ngIf="activeTab === 'compare'" class="tab-content">
        <header class="tab-header">
          <h2 class="title">Compare teachers</h2>
          <p class="subtitle">Choose a teacher based on the details that matter side-by-side (DS-06).</p>
        </header>

        <div *ngIf="compareList.length < 2" class="compare-alert">
          <p>Please select at least 2 teachers from the suggested list to view comparison.</p>
          <button (click)="activeTab = 'suggested'" class="btn btn-primary btn-sm">Select from suggestions</button>
        </div>

        <div *ngIf="compareList.length >= 2" class="compare-table-wrapper">
          <table class="compare-table">
            <thead>
              <tr>
                <th class="feature-col">Feature</th>
                <th *ngFor="let t of compareList" class="teacher-col">
                  <div class="th-avatar" [style.background]="t.color">{{ t.initials }}</div>
                  <div class="th-name">{{ t.name }}</div>
                  <div class="th-rating">★ {{ t.rating }}</div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="feature-name">Subject & Stream</td>
                <td *ngFor="let t of compareList">{{ t.subject }}</td>
              </tr>
              <tr>
                <td class="feature-name">Teaching Medium</td>
                <td *ngFor="let t of compareList">{{ t.medium }}</td>
              </tr>
              <tr>
                <td class="feature-name">Experience</td>
                <td *ngFor="let t of compareList">{{ t.experience }}</td>
              </tr>
              <tr>
                <td class="feature-name">Class Type</td>
                <td *ngFor="let t of compareList">Interactive Live Online</td>
              </tr>
              <tr>
                <td class="feature-name">Monthly Tuition</td>
                <td *ngFor="let t of compareList" class="font-bold">LKR {{ t.fee.toLocaleString() }}</td>
              </tr>
              <tr>
                <td class="feature-name">Teaching Preview</td>
                <td *ngFor="let t of compareList">
                  <a routerLink="/student/demo-videos" class="text-link">Watch 3-min preview →</a>
                </td>
              </tr>
              <tr>
                <td class="feature-name">Action</td>
                <td *ngFor="let t of compareList">
                  <a routerLink="/student/enrollment" class="btn btn-primary btn-sm btn-block">Enroll in Batch</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .matching-container { max-width: 960px; margin: 0 auto; padding: 24px 16px; font-family: inherit; }
    .nav-tabs { display: flex; gap: 8px; border-bottom: 2px solid #e2e8f0; margin-bottom: 24px; overflow-x: auto; }
    .tab-btn { padding: 10px 16px; border: none; background: transparent; font-weight: 500; font-size: 14px; color: #64748b; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -2px; white-space: nowrap; }
    .tab-btn.active { color: #4f46e5; border-bottom-color: #4f46e5; font-weight: 600; }
    .tab-header { margin-bottom: 20px; }
    .title { font-size: 22px; font-weight: 700; color: #1e293b; margin: 0 0 4px; }
    .subtitle { color: #64748b; font-size: 14px; margin: 0; }
    .form-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; max-width: 600px; }
    .form-group { margin-bottom: 18px; }
    .form-label { display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px; }
    .form-select, .form-input { width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; box-sizing: border-box; }
    .chips-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip { padding: 6px 14px; border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 999px; font-size: 13px; color: #475569; cursor: pointer; transition: all 0.2s; }
    .chip.selected { background: #e0e7ff; color: #4338ca; border-color: #818cf8; font-weight: 600; }
    .info-box { display: flex; gap: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin: 18px 0; font-size: 13px; }
    .info-icon { color: #6366f1; font-weight: bold; }
    .info-text { margin: 2px 0 0; color: #64748b; font-size: 12px; }
    .btn { display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; text-decoration: none; font-size: 13px; font-weight: 500; cursor: pointer; border: none; padding: 8px 16px; }
    .btn-sm { padding: 6px 12px; font-size: 12px; }
    .btn-block { width: 100%; box-sizing: border-box; }
    .btn-primary { background: #4f46e5; color: #fff; }
    .btn-secondary { background: #f1f5f9; color: #334155; }
    .btn-outline { border: 1px solid #cbd5e1; background: transparent; color: #334155; }
    .match-banner { display: flex; gap: 12px; background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 10px; padding: 14px; margin-bottom: 20px; }
    .sparkle { color: #6366f1; font-size: 18px; }
    .banner-sub { margin: 2px 0 0; color: #4338ca; font-size: 12px; }
    .suggestions-list { display: flex; flex-direction: column; gap: 14px; margin-bottom: 24px; }
    .suggestion-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; position: relative; }
    .match-rank { position: absolute; top: 12px; right: 16px; font-size: 11px; font-weight: 600; color: #059669; background: #d1fae5; padding: 2px 8px; border-radius: 4px; }
    .suggestion-body { display: flex; gap: 16px; }
    .avatar { width: 50px; height: 50px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; }
    .info { flex: 1; }
    .info-head { display: flex; align-items: baseline; gap: 10px; }
    .name { font-size: 15px; font-weight: 600; margin: 0; color: #0f172a; }
    .match-score { font-size: 12px; color: #4338ca; font-weight: 700; }
    .subject { font-size: 13px; color: #64748b; margin: 3px 0 8px; }
    .match-reasons { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
    .reason-tag { font-size: 11px; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; padding: 2px 8px; border-radius: 4px; }
    .suggestion-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 10px; }
    .fee { font-size: 14px; font-weight: 700; color: #1e293b; }
    .btn-group { display: flex; gap: 8px; }
    .action-footer { display: flex; justify-content: space-between; align-items: center; }
    .compare-alert { background: #fff; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 32px; text-align: center; color: #64748b; }
    .compare-table-wrapper { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow-x: auto; }
    .compare-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .compare-table th, .compare-table td { padding: 12px 16px; border-bottom: 1px solid #f1f5f9; text-align: left; }
    .feature-col { width: 220px; font-weight: 600; color: #475569; background: #f8fafc; }
    .teacher-col { text-align: center; }
    .th-avatar { width: 40px; height: 40px; border-radius: 50%; color: #fff; display: inline-flex; align-items: center; justify-content: center; font-weight: 600; margin-bottom: 6px; }
    .th-name { font-weight: 600; font-size: 14px; color: #0f172a; }
    .th-rating { font-size: 12px; color: #d97706; font-weight: 600; }
    .text-link { color: #4f46e5; text-decoration: none; font-size: 12px; font-weight: 500; }
    .font-bold { font-weight: 700; color: #0f172a; }
  `]
})
export class TeacherMatchingComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);

  activeTab: 'preferences' | 'suggested' | 'compare' = 'preferences';

  districts = ['Colombo', 'Gampaha', 'Kandy', 'Jaffna', 'Batticaloa', 'Galle', 'Matara', 'Kurunegala'];
  goals = ['Improve exam marks', 'Understand concepts', 'Homework support', 'Full syllabus coverage'];
  timeSlots = ['Evening', 'Weekend', 'Flexible'];
  mediums = ['Tamil', 'Sinhala', 'English'];

  preferences = {
    district: 'Colombo',
    goal: 'Improve exam marks',
    time: 'Evening',
    medium: 'Tamil',
    budget: 2000
  };

  suggestedList = [
    {
      id: 'T01',
      name: 'Dr. Arul Kumaran',
      initials: 'AK',
      color: '#6366f1',
      subject: 'Combined Mathematics',
      medium: 'Tamil Medium',
      experience: '12+ years experience',
      matchPercentage: 98,
      rating: 4.9,
      fee: 2000,
      reasons: ['Matches Tamil medium', 'Weekend & evening batches', 'Budget aligned (LKR 2,000)']
    },
    {
      id: 'T02',
      name: 'Mrs. Priyanthi Silva',
      initials: 'PS',
      color: '#8b5cf6',
      subject: 'Biology',
      medium: 'Tamil Medium',
      experience: '8+ years experience',
      matchPercentage: 92,
      rating: 4.8,
      fee: 1800,
      reasons: ['Strong conceptual teaching', 'Within budget limit', 'Active Q&A support']
    }
  ];

  compareList: any[] = [];

  constructor() {
    this.compareList = [...this.suggestedList];
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen');
      if (sc === 'DS-06') this.activeTab = 'compare';
      else if (sc === 'DS-07') this.activeTab = 'preferences';
      else if (sc === 'DS-08') this.activeTab = 'suggested';
    });
  }

  findMatches() {
    this.activeTab = 'suggested';
  }

  selectForCompare(teacher: any) {
    if (!this.compareList.find(t => t.id === teacher.id)) {
      this.compareList.push(teacher);
    }
    this.activeTab = 'compare';
  }
}
