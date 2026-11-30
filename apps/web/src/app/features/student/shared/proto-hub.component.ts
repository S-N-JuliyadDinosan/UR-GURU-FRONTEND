import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'ur-proto-hub',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="hub-container">
      <header class="hub-header">
        <div class="logo-title">
          <img src="/assets/ur-guru-logo-clean.png" alt="UR GURU Logo" class="brand-logo" />
          <div>
            <h1 class="main-title">UR GURU Student Web</h1>
            <p class="subtitle">53 Dev 3 prototype screens</p>
            <a routerLink="/dev3-designs">Open the latest mobile and desktop designs →</a>
          </div>
        </div>
      </header>

      <div class="columns-grid">
        <!-- Column 1: Authentication & launch -->
        <div class="hub-card">
          <h2 class="card-title">Authentication & launch</h2>
          <ul class="screen-list">
            <li><a routerLink="/auth/splash">ST-01 Splash</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/auth/language">ST-02 Language</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/auth/welcome">ST-03 Welcome & role</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/auth/choice">AU-01 Authentication choice</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/register">AU-02 Student registration</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/verify-email">AU-03 Verification</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/login">AU-04 Sign in</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/auth/recovery">AU-05 Account recovery</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/auth/guardian">AU-06 Parent/guardian details</a><span class="badge scope">Confirm scope</span></li>
          </ul>
        </div>

        <!-- Column 2: Profile & account -->
        <div class="hub-card">
          <h2 class="card-title">Profile & account</h2>
          <ul class="screen-list">
            <li><a routerLink="/student/onboarding">PF-01 Academic setup & interests</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/profile">PF-03 Profile details</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/account-settings" [queryParams]="{screen: 'AC-01'}">AC-01 Account settings</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/account-settings" [queryParams]="{screen: 'AC-02'}">AC-02 Language & accessibility</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/account-settings" [queryParams]="{screen: 'AC-03'}">AC-03 Security & privacy</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/account-settings" [queryParams]="{screen: 'AC-04'}">AC-04 Account closure</a><span class="badge core">Core candidate</span></li>
          </ul>
        </div>

        <!-- Column 3: Home & discovery -->
        <div class="hub-card">
          <h2 class="card-title">Home & discovery</h2>
          <ul class="screen-list">
            <li><a routerLink="/student/dashboard">HO-01 Student home</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/subjects" [queryParams]="{screen: 'HO-02'}">HO-02 Global search</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/saved">HO-04 Saved list</a><span class="badge scope">Confirm scope</span></li>
            <li><a routerLink="/student/subjects" [queryParams]="{screen: 'DS-01'}">DS-01 Subject catalog</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/subjects" [queryParams]="{screen: 'DS-02'}">DS-02 Class results</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/teachers" [queryParams]="{screen: 'DS-03'}">DS-03 Filter & sort sheet</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/teachers" [queryParams]="{screen: 'DS-04'}">DS-04 Teacher results</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/teachers" [queryParams]="{screen: 'DS-05'}">DS-05 Teacher profile</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/matching" [queryParams]="{screen: 'DS-06'}">DS-06 Compare teachers</a><span class="badge scope">Confirm scope</span></li>
            <li><a routerLink="/student/matching" [queryParams]="{screen: 'DS-07'}">DS-07 Matching preferences</a><span class="badge scope">Confirm scope</span></li>
            <li><a routerLink="/student/matching" [queryParams]="{screen: 'DS-08'}">DS-08 Suggested teachers</a><span class="badge scope">Confirm scope</span></li>
          </ul>
        </div>

        <!-- Column 4: Preview & enrollment -->
        <div class="hub-card">
          <h2 class="card-title">Preview & enrollment</h2>
          <ul class="screen-list">
            <li><a routerLink="/student/demo-videos">TR-01 Teaching Preview</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/extended-services" [queryParams]="{screen: 'TR-02'}">TR-02 Request a Class</a><span class="badge defer">Revise / defer</span></li>
            <li><a routerLink="/student/extended-services" [queryParams]="{screen: 'TR-03'}">TR-03 Class Request Preview</a><span class="badge defer">Revise / defer</span></li>
            <li><a routerLink="/student/extended-services" [queryParams]="{screen: 'TR-04'}">TR-04 After the Preview</a><span class="badge defer">Revise / defer</span></li>
            <li><a routerLink="/student/enrollment" [queryParams]="{screen: 'EN-01'}">EN-01 Batch / class detail</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/enrollment" [queryParams]="{screen: 'EN-02'}">EN-02 Enrollment review</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/enrollment" [queryParams]="{screen: 'EN-03'}">EN-03 Enrollment result</a><span class="badge core">Core candidate</span></li>
          </ul>
        </div>

        <!-- Column 5: Payments & refunds -->
        <div class="hub-card">
          <h2 class="card-title">Payments & refunds</h2>
          <ul class="screen-list">
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'PY-01'}">PY-01 Payment method</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'PY-02'}">PY-02 Payment status</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'PY-03'}">PY-03 Payment result</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'PY-04'}">PY-04 Receipt detail</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'PY-05'}">PY-05 Payment history</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'PY-06'}">PY-06 Enrollment billing</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'RG-01'}">RG-01 Change / cancel request</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'RG-02'}">RG-02 Refund request</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/payments" [queryParams]="{screen: 'RG-03'}">RG-03 Request tracking</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/continuation" [queryParams]="{screen: 'CM-01'}">CM-01 Renewal / continuation</a><span class="badge scope">Confirm scope</span></li>
            <li><a routerLink="/student/continuation" [queryParams]="{screen: 'CM-02'}">CM-02 Next-grade discovery</a><span class="badge scope">Confirm scope</span></li>
          </ul>
        </div>

        <!-- Column 6: Support & notifications -->
        <div class="hub-card">
          <h2 class="card-title">Support & notifications</h2>
          <ul class="screen-list">
            <li><a routerLink="/student/notifications">HO-03 Notification inbox</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/continuation" [queryParams]="{screen: 'FB-01'}">FB-01 Class feedback</a><span class="badge scope">Confirm scope</span></li>
            <li><a routerLink="/student/support" [queryParams]="{screen: 'FB-02'}">FB-02 Report teacher / class</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/support" [queryParams]="{screen: 'SP-01'}">SP-01 Help & support</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/support" [queryParams]="{screen: 'SP-02'}">SP-02 New support request</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/support" [queryParams]="{screen: 'SP-03'}">SP-03 Support request status</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/extended-services" [queryParams]="{screen: 'CN-01'}">CN-01 Academic guidance overview</a><span class="badge later">Later</span></li>
            <li><a routerLink="/student/extended-services" [queryParams]="{screen: 'CN-02'}">CN-02 Academic guidance booking</a><span class="badge later">Later</span></li>
            <li><a routerLink="/student/extended-services" [queryParams]="{screen: 'CN-03'}">CN-03 Academic guidance confirmation</a><span class="badge later">Later</span></li>
          </ul>
        </div>

        <!-- Column 7: Community, AI, Progress & XACT -->
        <div class="hub-card">
          <h2 class="card-title">Community, AI & progress</h2>
          <ul class="screen-list">
            <li><a routerLink="/student/forum" [queryParams]="{screen: 'SF-01'}">SF-01 Student Forum</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/forum" [queryParams]="{screen: 'SF-02'}">SF-02 Forum Discussion</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/forum" [queryParams]="{screen: 'SF-03'}">SF-03 Ask a Doubt</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/ai-assistant" [queryParams]="{screen: 'AI-01'}">AI-01 Class transcripts</a><span class="badge later">Later</span></li>
            <li><a routerLink="/student/ai-assistant" [queryParams]="{screen: 'AI-02'}">AI-02 AI study notes</a><span class="badge later">Later</span></li>
            <li><a routerLink="/student/ai-assistant" [queryParams]="{screen: 'AI-03'}">AI-03 Ask AI</a><span class="badge later">Later</span></li>
            <li><a routerLink="/student/ai-assistant" [queryParams]="{screen: 'AI-04'}">AI-04 Flag AI issue</a><span class="badge later">Later</span></li>
            <li><a routerLink="/student/progress" [queryParams]="{screen: 'PR-01'}">PR-01 Progress overview</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/progress" [queryParams]="{screen: 'PR-02'}">PR-02 Subject analytics</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/exam-readiness">ER-01 Exam readiness planner</a><span class="badge core">Core candidate</span></li>
            <li><a routerLink="/student/xact">XA-01..27 XACT Practice</a><span class="badge core">Core candidate</span></li>
          </ul>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .hub-container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 32px 24px 60px;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      min-height: 100vh;
    }
    .hub-header {
      margin-bottom: 28px;
    }
    .logo-title {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .brand-logo {
      width: 44px;
      height: 44px;
      object-fit: contain;
    }
    .main-title {
      font-size: 26px;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
      letter-spacing: -0.5px;
    }
    .subtitle {
      font-size: 13px;
      color: #64748b;
      margin: 2px 0 0;
      font-weight: 500;
    }
    .columns-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 20px;
    }
    .hub-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 20px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04);
    }
    .card-title {
      font-size: 16px;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 16px;
      padding-bottom: 10px;
      border-bottom: 2px solid #f1f5f9;
    }
    .screen-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .screen-list li {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      padding: 4px 0;
    }
    .screen-list a {
      color: #2563eb;
      text-decoration: underline;
      font-weight: 500;
      transition: color 0.15s;
    }
    .screen-list a:hover {
      color: #1d4ed8;
    }
    .badge {
      font-size: 10px;
      font-weight: 500;
      padding: 2px 6px;
      border-radius: 4px;
      white-space: nowrap;
    }
    .badge.core {
      color: #64748b;
    }
    .badge.scope {
      color: #64748b;
    }
    .badge.defer {
      color: #64748b;
    }
    .badge.later {
      color: #94a3b8;
    }
  `]
})
export class ProtoHubComponent {}
