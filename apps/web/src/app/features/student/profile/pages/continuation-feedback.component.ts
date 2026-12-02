import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-continuation-feedback',
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="continuation-container">
      <!-- Nav Tabs for CM-01, CM-02, FB-01 -->
      <nav class="nav-tabs">
        <button [class.active]="activeTab === 'renewal'" (click)="activeTab = 'renewal'" class="tab-btn">
          Renewal & Continuation (CM-01)
        </button>
        <button [class.active]="activeTab === 'next-grade'" (click)="activeTab = 'next-grade'" class="tab-btn">
          Next-Grade Discovery (CM-02)
        </button>
        <button [class.active]="activeTab === 'feedback'" (click)="activeTab = 'feedback'" class="tab-btn">
          Class Feedback (FB-01)
        </button>
      </nav>

      <!-- TAB 1: CM-01 Renewal / Continuation -->
      <div *ngIf="activeTab === 'renewal'" class="tab-content">
        <header class="tab-header">
          <h2 class="title">Continue your learning</h2>
          <p class="subtitle">Renew a monthly class or choose your next learning step (CM-01).</p>
        </header>

        <div class="card card-summary">
          <div class="course-header">
            <span class="badge badge-purple">Active Enrolled Course</span>
            <h3 class="course-title">Combined Mathematics · Grade 12</h3>
            <p class="course-teacher">Instructor: Dr. Arul Kumaran (Tamil Medium)</p>
          </div>
          <div class="divider"></div>
          <div class="details-rows">
            <div class="detail-row">
              <span class="label">Current status:</span>
              <span class="val font-semibold text-green">Access expires in 4 days</span>
            </div>
            <div class="detail-row">
              <span class="label">Renewal action:</span>
              <span class="val">Explicit student confirmation required</span>
            </div>
            <div class="detail-row">
              <span class="label">Next month fee:</span>
              <span class="val font-bold text-indigo">LKR 2,000</span>
            </div>
          </div>
        </div>

        <div class="options-card mt-6">
          <h4 class="options-title">Choose next step</h4>
          <label class="radio-option">
            <input type="radio" name="renewalOption" [(ngModel)]="renewalChoice" value="renew" />
            <div>
              <strong class="option-name">Renew the same course</strong>
              <p class="option-desc">Continue uninterrupted access to weekly live classes, recordings, and revision sheets.</p>
            </div>
          </label>
          <label class="radio-option">
            <input type="radio" name="renewalOption" [(ngModel)]="renewalChoice" value="switch" />
            <div>
              <strong class="option-name">Find another teacher or subject</strong>
              <p class="option-desc">Explore different batches or add supplementary subject preparation.</p>
            </div>
          </label>
        </div>

        <div class="actions-row mt-6">
          <a routerLink="/student/subjects" class="btn btn-secondary">Explore Other Subjects</a>
          <a [routerLink]="['/student/payments']" class="btn btn-primary">Review renewal & Pay →</a>
        </div>
      </div>

      <!-- TAB 2: CM-02 Next-Grade Discovery -->
      <div *ngIf="activeTab === 'next-grade'" class="tab-content">
        <header class="tab-header">
          <h2 class="title">Moving to the next grade?</h2>
          <p class="subtitle">Update your learning goals as you progress through A/L (CM-02).</p>
        </header>

        <div class="banner-gradient">
          <div class="banner-icon">★</div>
          <div>
            <h3 class="banner-title">Your next chapter starts here.</h3>
            <p class="banner-sub">Explore next-grade syllabus subjects, unit schedules, and top A/L qualified teachers.</p>
          </div>
        </div>

        <section class="stage-section mt-6">
          <h4 class="section-heading">Your next academic stage</h4>
          <div class="chips-row">
            <button *ngFor="let g of ['Grade 12', 'Grade 13']" type="button" [class.selected]="selectedGrade === g" (click)="selectedGrade = g" class="chip">
              {{ g }}
            </button>
          </div>
        </section>

        <section class="subjects-section mt-6">
          <h4 class="section-heading">Subjects to explore for {{ selectedGrade }}</h4>
          <div class="subjects-grid">
            <div *ngFor="let s of nextGradeSubjects" class="subject-card" routerLink="/student/subjects">
              <span class="s-icon">{{ s.icon }}</span>
              <h4 class="s-name">{{ s.name }}</h4>
              <p class="s-link">Explore teachers →</p>
            </div>
          </div>
        </section>

        <div class="actions-row mt-6">
          <a routerLink="/student/onboarding" class="btn btn-primary">Update grade & preferences in Profile →</a>
        </div>
      </div>

      <!-- TAB 3: FB-01 Class Feedback -->
      <div *ngIf="activeTab === 'feedback'" class="tab-content">
        <header class="tab-header">
          <h2 class="title">Rate your class</h2>
          <p class="subtitle">Feedback helps other students make informed choices (FB-01).</p>
        </header>

        <div class="feedback-card">
          <div class="teacher-mini">
            <div class="mini-avatar">AK</div>
            <div>
              <h4 class="mini-name">Dr. Arul Kumaran</h4>
              <p class="mini-sub">Combined Mathematics · Tamil Medium</p>
            </div>
          </div>

          <div class="rating-section mt-6">
            <label class="rating-label">Your star rating</label>
            <div class="stars-group">
              <button *ngFor="let star of [1,2,3,4,5]" type="button" (click)="selectedRating = star" [class.filled]="selectedRating >= star" class="star-btn">
                ★
              </button>
            </div>
            <p class="rating-text" *ngIf="selectedRating > 0">{{ selectedRating }} of 5 stars selected</p>
          </div>

          <div class="tags-section mt-4">
            <label class="rating-label">What went well? (Optional tags)</label>
            <div class="chips-row">
              <button *ngFor="let tag of feedbackTags" type="button" [class.selected]="isSelectedTag(tag)" (click)="toggleTag(tag)" class="chip">
                {{ tag }}
              </button>
            </div>
          </div>

          <div class="form-group mt-4">
            <label class="rating-label">Write your feedback</label>
            <textarea [(ngModel)]="feedbackComment" rows="4" placeholder="Share what worked well and what could improve…" class="form-textarea"></textarea>
            <p class="hint">Only enrolled students may publish reviews; all reviews adhere to UR GURU community standards.</p>
          </div>

          <div *ngIf="feedbackSubmitted" class="success-alert mt-4">
            ✓ Thank you! Your review has been submitted for moderation.
          </div>

          <button *ngIf="!feedbackSubmitted" (click)="submitFeedback()" [disabled]="selectedRating === 0" class="btn btn-primary btn-block mt-4">
            Submit feedback →
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .continuation-container { max-width: 960px; margin: 0 auto; padding: 24px 16px; font-family: inherit; }
    .nav-tabs { display: flex; gap: 8px; border-bottom: 2px solid #e2e8f0; margin-bottom: 24px; overflow-x: auto; }
    .tab-btn { padding: 10px 16px; border: none; background: transparent; font-weight: 500; font-size: 14px; color: #64748b; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -2px; white-space: nowrap; }
    .tab-btn.active { color: #4f46e5; border-bottom-color: #4f46e5; font-weight: 600; }
    .tab-header { margin-bottom: 20px; }
    .title { font-size: 22px; font-weight: 700; color: #1e293b; margin: 0 0 4px; }
    .subtitle { color: #64748b; font-size: 14px; margin: 0; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
    .badge-purple { background: #ede9fe; color: #6d28d9; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .course-title { font-size: 16px; font-weight: 700; color: #0f172a; margin: 6px 0 2px; }
    .course-teacher { font-size: 13px; color: #64748b; margin: 0; }
    .divider { height: 1px; background: #f1f5f9; margin: 14px 0; }
    .details-rows { display: flex; flex-direction: column; gap: 8px; font-size: 13px; }
    .detail-row { display: flex; justify-content: space-between; }
    .label { color: #64748b; }
    .val { color: #1e293b; }
    .text-green { color: #15803d; }
    .text-indigo { color: #4338ca; }
    .font-semibold { font-weight: 600; }
    .font-bold { font-weight: 700; }
    .options-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
    .options-title { font-size: 14px; font-weight: 600; margin: 0 0 12px; color: #0f172a; }
    .radio-option { display: flex; gap: 12px; padding: 12px; border: 1px solid #f1f5f9; border-radius: 8px; margin-bottom: 8px; cursor: pointer; transition: background 0.15s; }
    .radio-option:hover { background: #f8fafc; }
    .option-name { font-size: 13px; color: #0f172a; }
    .option-desc { font-size: 12px; color: #64748b; margin: 2px 0 0; }
    .actions-row { display: flex; gap: 12px; justify-content: flex-end; }
    .btn { display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; text-decoration: none; font-size: 13px; font-weight: 500; cursor: pointer; border: none; padding: 8px 16px; }
    .btn-block { width: 100%; box-sizing: border-box; }
    .btn-primary { background: #4f46e5; color: #fff; }
    .btn-secondary { background: #f1f5f9; color: #334155; }
    .banner-gradient { display: flex; gap: 14px; background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; border-radius: 12px; padding: 20px; align-items: center; }
    .banner-icon { width: 36px; height: 36px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; }
    .banner-title { font-size: 16px; font-weight: 700; margin: 0 0 4px; }
    .banner-sub { font-size: 13px; opacity: 0.9; margin: 0; }
    .section-heading { font-size: 14px; font-weight: 600; margin: 0 0 10px; color: #1e293b; }
    .chips-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip { padding: 6px 14px; border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 999px; font-size: 13px; color: #475569; cursor: pointer; }
    .chip.selected { background: #e0e7ff; color: #4338ca; border-color: #818cf8; font-weight: 600; }
    .subjects-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
    .subject-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; text-align: center; cursor: pointer; transition: transform 0.2s; }
    .subject-card:hover { transform: translateY(-2px); border-color: #6366f1; }
    .s-icon { font-size: 24px; display: block; margin-bottom: 6px; }
    .s-name { font-size: 14px; font-weight: 600; color: #0f172a; margin: 0 0 4px; }
    .s-link { font-size: 12px; color: #4f46e5; margin: 0; font-weight: 500; }
    .feedback-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; max-width: 600px; }
    .teacher-mini { display: flex; gap: 12px; align-items: center; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9; }
    .mini-avatar { width: 44px; height: 44px; border-radius: 50%; background: #6366f1; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; }
    .mini-name { font-size: 14px; font-weight: 600; margin: 0; color: #0f172a; }
    .mini-sub { font-size: 12px; color: #64748b; margin: 2px 0 0; }
    .rating-label { display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px; }
    .stars-group { display: flex; gap: 6px; }
    .star-btn { font-size: 28px; background: none; border: none; color: #cbd5e1; cursor: pointer; padding: 0 4px; transition: color 0.15s; }
    .star-btn.filled { color: #f59e0b; }
    .rating-text { font-size: 12px; color: #d97706; margin-top: 4px; font-weight: 500; }
    .form-textarea { width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; font-size: 13px; box-sizing: border-box; font-family: inherit; }
    .hint { font-size: 11px; color: #94a3b8; margin-top: 4px; }
    .success-alert { background: #dcfce7; color: #15803d; padding: 12px; border-radius: 6px; font-size: 13px; font-weight: 500; }
    .mt-4 { margin-top: 16px; }
    .mt-6 { margin-top: 24px; }
  `]
})
export class ContinuationFeedbackComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);

  activeTab: 'renewal' | 'next-grade' | 'feedback' = 'renewal';
  renewalChoice = 'renew';

  selectedGrade = 'Grade 13';
  nextGradeSubjects = [
    { icon: '⚗', name: 'Biology' },
    { icon: '∑', name: 'Combined Maths' },
    { icon: '◈', name: 'Commerce & Accounting' },
    { icon: '▣', name: 'Engineering Technology' }
  ];

  selectedRating = 5;
  feedbackTags = ['Clear teaching', 'Good pace', 'Helpful notes', 'Active Q&A'];
  selectedTags: string[] = ['Clear teaching'];
  feedbackComment = '';
  feedbackSubmitted = false;

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen');
      if (sc === 'CM-01') this.activeTab = 'renewal';
      else if (sc === 'CM-02') this.activeTab = 'next-grade';
      else if (sc === 'FB-01') this.activeTab = 'feedback';
    });
  }

  isSelectedTag(tag: string): boolean {
    return this.selectedTags.includes(tag);
  }

  toggleTag(tag: string) {
    if (this.isSelectedTag(tag)) {
      this.selectedTags = this.selectedTags.filter(t => t !== tag);
    } else {
      this.selectedTags.push(tag);
    }
  }

  submitFeedback() {
    this.feedbackSubmitted = true;
  }
}
