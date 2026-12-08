import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-extended-services',
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="services-container">
      <!-- Nav Tabs for CN-01/02/03 & TR-02/03/04 -->
      <nav class="nav-tabs">
        <button [class.active]="activeTab === 'counselling'" (click)="activeTab = 'counselling'" class="tab-btn">
          Academic Guidance (CN-01/02/03)
        </button>
        <button [class.active]="activeTab === 'trial'" (click)="activeTab = 'trial'" class="tab-btn">
          Class Request & Preview Follow-up (TR-02/03/04)
        </button>
      </nav>

      <!-- SECTION 1: Class Request & Trial (TR-02, TR-03, TR-04) -->
      <div *ngIf="activeTab === 'trial'" class="tab-content class-request-view">
        <header class="tab-header">
          <div class="tag-row">
            <span class="badge badge-amber">Demo & Post-MVP Scope</span>
            <span class="brd-pill">BRD Rule: Teaching previews must never create trial bookings</span>
          </div>
          <h2 class="title">Request a Class / Sample Session</h2>
          <p class="subtitle">Share your preferred topics and time slots for regular or sample sessions (TR-02/03/04).</p>
        </header>

        <!-- Sub-step: TR-02 Request Form -->
        <div *ngIf="trialStep === 'request'" class="step-card">
          <div class="teacher-box">
            <h4 class="t-name">Ms. Nirmala S. · Grade 12 Mathematics</h4>
            <p class="t-sub">Tamil medium · Online classroom · Subject to teacher slot availability</p>
          </div>

          <div class="form-group mt-4">
            <label class="form-label">Preferred Session Date</label>
            <input type="date" [(ngModel)]="trialForm.date" class="form-input" />
          </div>

          <div class="form-group mt-4">
            <label class="form-label">Available times (Sample slots)</label>
            <div class="chips-row">
              <button *ngFor="let s of sampleSlots" type="button" [class.selected]="trialForm.slot === s" (click)="trialForm.slot = s" class="chip">
                {{ s }}
              </button>
            </div>
          </div>

          <div class="info-card mt-4">
            <div class="info-row">
              <span class="lbl">Trial fee:</span>
              <span class="val text-green font-bold">Free if eligible</span>
            </div>
            <div class="info-row">
              <span class="lbl">Booking status:</span>
              <span class="val text-amber">Pending teacher confirmation</span>
            </div>
          </div>

          <button (click)="submitTrialRequest()" class="btn btn-primary btn-block mt-6">
            Request class session (TR-02) →
          </button>
        </div>

        <!-- Sub-step: TR-03 Request Confirmation -->
        <div *ngIf="trialStep === 'confirmed'" class="step-card text-center">
          <div class="success-icon">✓</div>
          <h3 class="success-title">Class request received (TR-03)</h3>
          <p class="success-sub">Your request will be confirmed after eligibility and teacher seat checks.</p>

          <div class="receipt-card mt-4 text-left">
            <div class="badge badge-amber mb-2">Pending Teacher Verification</div>
            <div class="receipt-row"><span>Teacher:</span><strong>Ms. Nirmala S.</strong></div>
            <div class="receipt-row"><span>Class:</span><strong>Grade 12 Mathematics</strong></div>
            <div class="receipt-row"><span>Booking Ref:</span><strong>DEMO-TR-1042</strong></div>
            <div class="receipt-row"><span>Slot:</span><strong>{{ trialForm.slot }} on {{ trialForm.date }}</strong></div>
          </div>

          <div class="dual-actions mt-6">
            <button (click)="trialStep = 'feedback'" class="btn btn-secondary">Simulate Session Feedback (TR-04) →</button>
            <a routerLink="/student/enrollment" class="btn btn-primary">Enroll in Regular Batch →</a>
          </div>
        </div>

        <!-- Sub-step: TR-04 After the Session / Review -->
        <div *ngIf="trialStep === 'feedback'" class="step-card">
          <h3 class="step-title">How was your session? (TR-04)</h3>
          <p class="subtitle">Your feedback helps you make the right learning choice.</p>

          <div class="form-group mt-4">
            <label class="form-label">Was the teaching explanation clear?</label>
            <div class="chips-row">
              <button *ngFor="let a of ['Yes, very clear', 'Somewhat', 'Need more practice']" type="button" [class.selected]="trialFeedback.clarity === a" (click)="trialFeedback.clarity = a" class="chip">
                {{ a }}
              </button>
            </div>
          </div>

          <div class="form-group mt-4">
            <label class="form-label">What did you like or need?</label>
            <textarea [(ngModel)]="trialFeedback.note" rows="3" placeholder="Write an optional note..." class="form-textarea"></textarea>
          </div>

          <div class="dual-actions mt-6">
            <a routerLink="/student/teachers" class="btn btn-secondary">Explore More Teachers</a>
            <a routerLink="/student/enrollment" class="btn btn-primary">Enroll in this class →</a>
          </div>
        </div>
      </div>

      <!-- SECTION 2: Academic Guidance (CN-01, CN-02, CN-03) -->
      <div *ngIf="activeTab === 'counselling'" class="tab-content academic-guidance-view">
        <header class="tab-header">
          <div class="tag-row">
            <span class="badge badge-amber">Future Scope / Proposed Service</span>
          </div>
          <h2 class="title">Academic Guidance</h2>
          <p class="subtitle">Get 1-on-1 guidance about A/L learning pathways and university streams (CN-01/02/03).</p>
        </header>

        <!-- Sub-step: CN-01 Overview -->
        <div *ngIf="counselStep === 'overview'" class="step-card">
          <div class="banner-counsel">
            <span class="c-sparkle">✦</span>
            <div>
              <h3 class="c-title">Plan your next academic step</h3>
              <p class="c-sub">Counselling availability and eligibility remain future-scope platform decisions.</p>
            </div>
          </div>

          <div class="card mt-4">
            <h4 class="card-heading">Available Guidance Topics</h4>
            <ul class="guidance-list">
              <li>• A/L stream selection (Physical Science, Bio Science, Commerce, Technology, Arts)</li>
              <li>• Balancing school syllabus with exam revision</li>
              <li>• University admission criteria (Z-score trends)</li>
              <li>• Study schedule and exam stress management</li>
            </ul>
          </div>

          <div class="card card-warn mt-4">
            <span class="badge badge-amber">Proposed Feature</span>
            <p class="warn-text mt-1">Free introductory counselling is proposed for verified students and is subject to counselor onboarding.</p>
          </div>

          <button (click)="counselStep = 'booking'" class="btn btn-primary btn-block mt-6">
            View Sample Booking (CN-02) →
          </button>
        </div>

        <!-- Sub-step: CN-02 Booking -->
        <div *ngIf="counselStep === 'booking'" class="step-card">
          <h3 class="step-title">Book a counselling session (CN-02)</h3>
          <p class="subtitle">Select a topic, language, and illustrative appointment slot.</p>

          <div class="form-group mt-4">
            <label class="form-label">Guidance Topic</label>
            <div class="chips-row">
              <button *ngFor="let t of ['A/L stream guidance', 'Study timetable planning', 'University pathways']" type="button" [class.selected]="counselForm.topic === t" (click)="counselForm.topic = t" class="chip">
                {{ t }}
              </button>
            </div>
          </div>

          <div class="form-group mt-4">
            <label class="form-label">Preferred Language</label>
            <div class="chips-row">
              <button *ngFor="let l of ['Tamil', 'Sinhala', 'English']" type="button" [class.selected]="counselForm.language === l" (click)="counselForm.language = l" class="chip">
                {{ l }}
              </button>
            </div>
          </div>

          <div class="form-group mt-4">
            <label class="form-label">Illustrative slot</label>
            <div class="chips-row">
              <button *ngFor="let slot of ['10:30 AM', '2:00 PM', '4:00 PM']" type="button" [class.selected]="counselForm.time === slot" (click)="counselForm.time = slot" class="chip">
                {{ slot }}
              </button>
            </div>
          </div>

          <div class="dual-actions mt-6">
            <button (click)="counselStep = 'overview'" class="btn btn-secondary">← Back</button>
            <button (click)="counselStep = 'confirmed'" class="btn btn-primary">Request session (Demo) →</button>
          </div>
        </div>

        <!-- Sub-step: CN-03 Confirmation -->
        <div *ngIf="counselStep === 'confirmed'" class="step-card text-center">
          <div class="success-icon">✓</div>
          <h3 class="success-title">Counselling Requested (CN-03)</h3>
          <p class="success-sub">Actual booking requires verified advisor and slot availability.</p>

          <div class="receipt-card mt-4 text-left">
            <div class="badge badge-gray mb-2">Demo Booking Only</div>
            <div class="receipt-row"><span>Topic:</span><strong>{{ counselForm.topic }}</strong></div>
            <div class="receipt-row"><span>Language:</span><strong>{{ counselForm.language }}</strong></div>
            <div class="receipt-row"><span>Time Slot:</span><strong>{{ counselForm.time }}</strong></div>
            <div class="receipt-row"><span>Channel:</span><strong>UR GURU Secure Meeting Link</strong></div>
          </div>

          <div class="mt-6">
            <a routerLink="/student/dashboard" class="btn btn-primary">Return to Dashboard</a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .services-container { max-width: 960px; margin: 0 auto; padding: 24px 16px; font-family: inherit; }
    .nav-tabs { display: flex; flex-wrap: wrap; gap: 8px; border-bottom: 2px solid #e2e8f0; margin-bottom: 24px; }
    .tab-btn { max-inline-size: 100%; padding: 10px 16px; border: none; background: transparent; font-weight: 500; font-size: 14px; color: #64748b; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -2px; white-space: normal; }
    .tab-btn.active { color: #4f46e5; border-bottom-color: #4f46e5; font-weight: 600; }
    .tab-header { margin-bottom: 20px; }
    .tag-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; align-items: center; }
    .badge-amber { background: #fef3c7; color: #92400e; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px; }
    .badge-gray { background: #f1f5f9; color: #475569; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px; }
    .brd-pill { font-size: 11px; background: #fee2e2; color: #991b1b; padding: 3px 8px; border-radius: 4px; font-weight: 500; }
    .title { font-size: 22px; font-weight: 700; color: #1e293b; margin: 0 0 4px; }
    .subtitle { color: #64748b; font-size: 14px; margin: 0; }
    .step-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; max-width: 620px; }
    .teacher-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; }
    .t-name { font-size: 14px; font-weight: 600; margin: 0 0 4px; color: #0f172a; }
    .t-sub { font-size: 12px; color: #64748b; margin: 0; }
    .form-group { margin-bottom: 16px; }
    .form-label { display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px; }
    .form-input, .form-textarea { width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; font-size: 13px; box-sizing: border-box; font-family: inherit; }
    .chips-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip { padding: 6px 14px; border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 999px; font-size: 13px; color: #475569; cursor: pointer; }
    .chip.selected { background: #e0e7ff; color: #4338ca; border-color: #818cf8; font-weight: 600; }
    .info-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
    .info-row, .receipt-row { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px; }
    .lbl { color: #64748b; }
    .val { color: #0f172a; }
    .text-green { color: #15803d; }
    .text-amber { color: #d97706; }
    .font-bold { font-weight: 700; }
    .btn { display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; text-decoration: none; font-size: 13px; font-weight: 500; cursor: pointer; border: none; padding: 8px 16px; }
    .btn-block { width: 100%; box-sizing: border-box; }
    .btn-primary { background: #4f46e5; color: #fff; }
    .btn-secondary { background: #f1f5f9; color: #334155; }
    .text-center { text-align: center; }
    .text-left { text-align: left; }
    .success-icon { width: 48px; height: 48px; border-radius: 50%; background: #dcfce7; color: #15803d; display: inline-flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 700; margin-bottom: 12px; }
    .success-title { font-size: 18px; font-weight: 700; margin: 0 0 4px; color: #0f172a; }
    .success-sub { font-size: 13px; color: #64748b; margin: 0; }
    .receipt-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; }
    .dual-actions { display: flex; gap: 10px; justify-content: center; }
    .banner-counsel { display: flex; gap: 12px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 14px; }
    .c-sparkle { color: #2563eb; font-size: 18px; }
    .c-title { font-size: 15px; font-weight: 600; margin: 0 0 2px; color: #1e3a8a; }
    .c-sub { font-size: 12px; margin: 0; color: #1d4ed8; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; }
    .card-warn { background: #fffbeb; border-color: #fde68a; }
    .warn-text { font-size: 12px; color: #92400e; margin: 0; }
    .card-heading { font-size: 13px; font-weight: 600; margin: 0 0 8px; color: #1e293b; }
    .guidance-list { margin: 0; padding-left: 14px; font-size: 13px; color: #475569; list-style: none; }
    .guidance-list li { margin-bottom: 4px; }
    .mt-1 { margin-top: 4px; }
    .mt-4 { margin-top: 16px; }
    .mt-6 { margin-top: 24px; }
    .mb-2 { margin-bottom: 8px; }
  `]
})
export class ExtendedServicesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);

  activeTab: 'trial' | 'counselling' = 'counselling';

  // Trial (TR-02, TR-03, TR-04)
  trialStep: 'request' | 'confirmed' | 'feedback' = 'request';
  sampleSlots = ['10:00 AM', '11:30 AM', '3:00 PM', '5:00 PM'];
  trialForm = {
    date: '2026-12-01',
    slot: '11:30 AM'
  };
  trialFeedback = {
    clarity: 'Yes, very clear',
    note: ''
  };

  // Academic Guidance (CN-01, CN-02, CN-03)
  counselStep: 'overview' | 'booking' | 'confirmed' = 'overview';
  counselForm = {
    topic: 'A/L stream guidance',
    language: 'Tamil',
    time: '2:00 PM'
  };

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen');
      if (sc === 'TR-02') {
        this.activeTab = 'trial';
        this.trialStep = 'request';
      } else if (sc === 'TR-03') {
        this.activeTab = 'trial';
        this.trialStep = 'confirmed';
      } else if (sc === 'TR-04') {
        this.activeTab = 'trial';
        this.trialStep = 'feedback';
      } else if (sc === 'CN-01') {
        this.activeTab = 'counselling';
        this.counselStep = 'overview';
      } else if (sc === 'CN-02') {
        this.activeTab = 'counselling';
        this.counselStep = 'booking';
      } else if (sc === 'CN-03') {
        this.activeTab = 'counselling';
        this.counselStep = 'confirmed';
      }
    });
  }

  submitTrialRequest() {
    this.trialStep = 'confirmed';
  }
}
