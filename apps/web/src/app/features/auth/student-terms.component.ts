import { AfterViewInit, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { StudentRegistrationDraftService } from './student-registration-draft.service';

interface TermsClause {
  number: string;
  id?: string;
  title: string;
  points: string[];
}

/**
 * Student Terms of Service & Privacy Policy Summary (`/student/register/terms`).
 *
 * Implementation notes & BRD v6.2.2 traceability (internal developer reference only):
 * Source: `UR-GURU-SECOND-BRAIN/02-BRD-AND-REQUIREMENTS/UR_GURU_Full_Corrected_BRD_v6.2.2.pdf`
 * (Version 6.2.2, Consolidated Corrected Edition, 19 November 2026 — controlled review baseline; pending stakeholder sign-off).
 * - Clause 01: BRD §§2–3 (p. 3), §6.1 (p. 5), §13 AC-01 & AC-32 (pp. 9–10)
 * - Clause 02: BRD §6.1 (p. 5), §13 AC-02 & AC-03 (p. 9), §14 OD-19 (p. 11)
 * - Clause 03 (Guardian Consent & Safeguarding): BRD §1 BO-08 (p. 2), §4 (p. 4), §5 BR-21 (p. 4),
 *   §6.1 (p. 5), §9 (p. 7), §12 SJ-15 & SJ-16 (p. 9), §13 AC-04 & AC-27 (pp. 9–10), §14 OD-15 (p. 10)
 * - Clause 04: BRD §4 (pp. 3–4), §6.5 BR-07 (p. 6), §13 AC-11 & AC-21 (pp. 9–10)
 * - Clause 05: BRD Exec Summary (p. 2), §6.3 BR-04 (p. 5), §6.4 BR-05 (pp. 5–6), §13 AC-07, AC-09 & AC-33 (pp. 9–10), §14 OD-02 & OD-06 (p. 10)
 * - Clause 06: BRD §6.4 (p. 6), §7 BR-06 (p. 6), §13 AC-08 & AC-12–AC-14 (p. 9), §14 OD-04, OD-05 & OD-13 (p. 10)
 * - Clause 07: BRD §3 (p. 3), §8.1–§8.3 (pp. 6–7), §13 AC-16–AC-20 (pp. 9–10), §14 OD-07 & OD-10 (p. 10)
 * - Clause 08 (Privacy & Retention): BRD §6.1 (p. 5), §9 (p. 7), §10 (pp. 7–8), §14 OD-02 & OD-15 (p. 10)
 */
@Component({
  selector: 'app-student-terms',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="terms-page">
      <div class="terms-layout">
        <!-- Left Brand Panel matching Student Registration (~34%) -->
        <aside class="brand-panel">
          <div class="brand-copy">
            <p class="brand-kicker">UR GURU STUDENT TERMS</p>
            <h2 class="brand-heading">Clear, safe rules<br>for A/L learners.</h2>
            <p class="brand-subtext">
              Review how student accounts, classes, XACT assessments, data protection, and guardian consent work on UR GURU.
            </p>
          </div>

          <div class="brand-highlights" aria-label="Key student protections">
            <div class="highlight-item">
              <span class="highlight-dot" aria-hidden="true"></span>
              <span>Built for Sri Lankan G.C.E. A/L learners in Tamil, Sinhala, and English</span>
            </div>
            <div class="highlight-item">
              <span class="highlight-dot" aria-hidden="true"></span>
              <span>Optional free demo videos — never required before class enrollment</span>
            </div>
            <div class="highlight-item">
              <span class="highlight-dot" aria-hidden="true"></span>
              <span>Dedicated child-safety controls and separate guardian consent where applicable</span>
            </div>
          </div>

          <p class="brand-footer">Built for the Sri Lankan curriculum</p>
        </aside>

        <!-- Right Content Panel (~66%) -->
        <section class="content-panel">
          <div class="top-bar">
            <button type="button" class="back-link" (click)="backToRegistration()">
              ← Back to registration
            </button>
          </div>

          <div class="content-shell">
            <header class="header-area">
              <h1 #pageHeading tabindex="-1" class="title">Terms of Service &amp; Privacy Policy</h1>
              <p class="subtitle">
                Please read these terms carefully before creating your UR GURU student account.
              </p>
            </header>

            <!-- Explicit Guardian Consent Requirement -->
            <section class="guardian-callout" aria-labelledby="guardian-heading">
              <div class="guardian-header">
                <span class="guardian-tag">IMPORTANT</span>
                <h2 id="guardian-heading" class="guardian-title">Guardian consent for eligible minors is a separate requirement</h2>
              </div>
              <p class="guardian-body">
                Accepting these Terms of Service records your agreement to UR GURU’s student platform rules, but it
                <strong>does not replace or waive parent/guardian consent</strong> where you are an eligible minor or where
                a feature requires guardian authorization. Where applicable, UR GURU requests and records separate, revocable,
                purpose-specific guardian consent before enabling restricted actions.
              </p>
            </section>

            <!-- Clauses List -->
            <div class="clauses-list">
              <article
                *ngFor="let clause of clauses"
                class="clause-card"
                [attr.id]="clause.id || null">
                <div class="clause-header">
                  <div class="clause-title-row">
                    <span class="clause-num">{{ clause.number }}</span>
                    <h2
                      class="clause-title"
                      [attr.tabindex]="clause.id === 'privacy' ? -1 : null">
                      {{ clause.title }}
                    </h2>
                  </div>
                </div>
                <ul class="clause-points">
                  <li *ngFor="let point of clause.points">{{ point }}</li>
                </ul>
              </article>
            </div>

            <!-- Action Bar -->
            <div class="actions-bar">
              <button
                type="button"
                class="btn-secondary"
                (click)="backToRegistration()">
                Back to registration
              </button>
              <button
                type="button"
                class="btn-accept"
                (click)="acceptAndReturn()">
                Accept and return to registration
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      min-height: 100dvh;
    }

    .terms-page {
      width: 100%;
      min-height: 100dvh;
      margin: 0;
      padding: 0;
      background: #ffffff;
      box-sizing: border-box;
      overflow-x: hidden;
      font-family: Inter, system-ui, -apple-system, sans-serif;
    }

    .terms-layout {
      display: grid;
      grid-template-columns: 34% 66%;
      min-height: 100dvh;
      width: 100%;
      box-sizing: border-box;
    }

    .brand-panel {
      position: sticky;
      top: 0;
      height: 100dvh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: clamp(28px, 5dvh, 48px) clamp(24px, 3vw, 44px) 28px;
      background: linear-gradient(165deg, #0b51df 0%, #0d47c2 52%, #08329e 100%);
      color: #ffffff;
      box-sizing: border-box;
    }

    .brand-kicker {
      margin: 0 0 14px;
      font-size: 12.5px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.88);
    }

    .brand-heading {
      margin: 0 0 16px;
      font-size: clamp(1.9rem, 2.8vw, 2.55rem);
      font-weight: 850;
      line-height: 1.1;
      letter-spacing: -0.025em;
      color: #ffffff;
    }

    .brand-subtext {
      margin: 0;
      max-width: 36ch;
      font-size: 15px;
      line-height: 1.55;
      color: rgba(255, 255, 255, 0.9);
    }

    .brand-highlights {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin: auto 0;
      padding: 20px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.18);
    }

    .highlight-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 13.5px;
      line-height: 1.45;
      color: rgba(255, 255, 255, 0.95);
    }

    .highlight-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #fbbf24;
      margin-top: 6px;
      flex-shrink: 0;
    }

    .brand-footer {
      margin: 0;
      font-size: 12px;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.88);
    }

    .content-panel {
      background: #ffffff;
      display: flex;
      flex-direction: column;
      min-width: 0;
      padding: clamp(20px, 3.5dvh, 32px) clamp(24px, 4.5vw, 56px) 40px;
      box-sizing: border-box;
    }

    .top-bar {
      display: flex;
      justify-content: flex-start;
      align-items: center;
      margin-bottom: 20px;
    }

    .back-link {
      background: #f1f6fd;
      border: 1px solid #dbeafe;
      border-radius: 8px;
      padding: 8px 14px;
      color: #1d4ed8;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .back-link:hover {
      background: #e0edff;
      border-color: #93c5fd;
    }

    .back-link:focus-visible,
    .btn-secondary:focus-visible,
    .btn-accept:focus-visible {
      outline: 3px solid #2563eb;
      outline-offset: 2px;
    }

    .content-shell {
      width: 100%;
      max-width: 820px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .header-area {
      margin-bottom: 2px;
    }

    .title {
      font-size: clamp(1.6rem, 2.2vw, 2rem);
      font-weight: 850;
      color: #0b1940;
      margin: 0 0 6px;
      letter-spacing: -0.025em;
      line-height: 1.2;
      outline: none;
    }

    .subtitle {
      font-size: 14.5px;
      color: #475569;
      margin: 0;
      line-height: 1.5;
    }

    .guardian-callout {
      background: #eff6ff;
      border: 1.5px solid #bfdbfe;
      border-radius: 12px;
      padding: 16px 18px;
    }

    .guardian-header {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }

    .guardian-tag {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 3px 8px;
      border-radius: 6px;
      background: #1d4ed8;
      color: #ffffff;
    }

    .guardian-title {
      margin: 0;
      font-size: 15.5px;
      font-weight: 800;
      color: #0f172a;
    }

    .guardian-body {
      margin: 0;
      font-size: 13.5px;
      line-height: 1.55;
      color: #1e293b;
    }

    .clauses-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .clause-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 16px 18px;
      scroll-margin-top: 24px;
    }

    .clause-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding-bottom: 10px;
      margin-bottom: 10px;
      border-bottom: 1px solid #e2e8f0;
    }

    .clause-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .clause-num {
      font-size: 13px;
      font-weight: 800;
      color: #1d4ed8;
      background: #dbeafe;
      padding: 3px 8px;
      border-radius: 6px;
    }

    .clause-title {
      margin: 0;
      font-size: 15.5px;
      font-weight: 750;
      color: #0f172a;
      outline: none;
    }

    .clause-points {
      margin: 0;
      padding-left: 20px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      color: #334155;
      font-size: 13.8px;
      line-height: 1.55;
    }

    .actions-bar {
      position: sticky;
      bottom: 0;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 12px;
      padding: 14px 16px;
      margin-top: 6px;
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(6px);
      border-top: 1px solid #dbeafe;
      border-radius: 12px;
      box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.05);
    }

    .btn-secondary {
      min-height: 46px;
      padding: 11px 18px;
      border-radius: 10px;
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      color: #1e293b;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .btn-secondary:hover {
      background: #f1f5f9;
      border-color: #94a3b8;
    }

    .btn-accept {
      min-height: 46px;
      padding: 11px 22px;
      border-radius: 10px;
      background: #0b4fd8;
      border: none;
      color: #ffffff;
      font-size: 14.5px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(11, 79, 216, 0.22);
      transition: background-color 0.15s ease, box-shadow 0.15s ease;
    }

    .btn-accept:hover {
      background: #0941b5;
      box-shadow: 0 6px 16px rgba(11, 79, 216, 0.3);
    }

    @media (max-width: 960px) {
      .terms-layout {
        grid-template-columns: minmax(0, 1fr);
      }

      .brand-panel {
        position: static;
        height: auto;
        padding: 24px 20px;
        gap: 16px;
      }

      .brand-highlights {
        display: none;
      }

      .content-panel {
        padding: 22px 20px 32px;
      }
    }

    @media (max-width: 640px) {
      .content-panel {
        padding: 18px 16px 28px;
      }

      .actions-bar {
        flex-direction: column-reverse;
        align-items: stretch;
      }

      .btn-secondary,
      .btn-accept {
        width: 100%;
      }
    }
  `]
})
export class StudentTermsComponent implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly draftService = inject(StudentRegistrationDraftService);

  @ViewChild('pageHeading') pageHeading?: ElementRef<HTMLHeadingElement>;

  readonly clauses: TermsClause[] = [
    {
      number: '01',
      title: 'Eligibility, Curricular Scope & Subject Selection',
      points: [
        'UR GURU serves Sri Lankan G.C.E. Advanced Level learners in supported Biological Science and Physical Science (Combined Mathematics) streams across Tamil, Sinhala, and English where approved curriculum content is available.',
        'Selecting subjects in your academic profile records your study preferences for the academic year only; subject selection alone is not a paid class enrollment and does not grant paid class access.'
      ]
    },
    {
      number: '02',
      title: 'Account Verification, Security & Identity',
      points: [
        'You agree to provide accurate personal and academic details during registration, keep your password confidential, and verify your email address to activate full student access.',
        'Accounts may be placed in pending verification, locked, suspended, or closed states if security or platform rules are violated. Password resets and logouts invalidate active sessions where applicable.',
        'National Identity Card (NIC) details are not required from every minor by default, and format checks alone are not treated as government-verified identity.'
      ]
    },
    {
      number: '03',
      title: 'Guardian Consent & Student Safeguarding',
      points: [
        'Where you are an eligible minor or where a platform feature requires parent/guardian authorization, separate purpose-specific guardian consent is requested and recorded.',
        'Guardian contact information is used strictly for applicable consent and authorized safety or account communications.',
        'Guardian consent may be revoked; if required consent is declined, unavailable, or withdrawn, gated actions remain restricted with clear guidance and support options.',
        'Unapproved private teacher–student contact channels and unauthorized session recordings are prohibited. Safety concerns can be reported confidentially through UR GURU Help & Safety.'
      ]
    },
    {
      number: '04',
      title: 'Permitted Use & Protected Learning Materials',
      points: [
        'Your student account is personal to you and authorizes access only to your own profile, subject selections, enrolled classes, authorized live sessions, learning materials, and XACT assessment attempts.',
        'You must not share your login credentials or attempt to access other learners’ information, payment records, assessment results, or private class resources.',
        'Class PDFs, slides, notes, and learning media are protected and accessible only to enrolled students with active class entitlement.'
      ]
    },
    {
      number: '05',
      title: 'Optional Free Demo Videos, Classes & Live Sessions',
      points: [
        'Teacher demo videos on UR GURU are free, optional, prerecorded previews. Watching a demo video is never required before enrolling in a class and does not reserve a class seat.',
        'Live session access is granted only to enrolled students during scheduled join windows, and session join/leave attendance is recorded.'
      ]
    },
    {
      number: '06',
      title: 'Enrollments, Payments & Refunds',
      points: [
        'Class batch seats are reserved upon valid checkout, and duplicate enrollments or overbooking are prevented.',
        'Total fees, currency, applicable charges, access duration, and cancellation or refund conditions are displayed before purchase. Paid access activates once payment confirmation is verified.',
        'If a class is cancelled or rescheduled, enrolled students are notified and applicable credit or refund rules apply.'
      ]
    },
    {
      number: '07',
      title: 'XACT Assessments & Academic Integrity',
      points: [
        'XACT past-paper practice, custom mock exams, and teacher-assigned papers use server-managed timers, autosave, deadlines, and verified answer keys.',
        'You must complete all assessments honestly and must not copy, redistribute, or republish protected questions, answer keys, or explanation videos.'
      ]
    },
    {
      number: '08',
      id: 'privacy',
      title: 'Privacy Policy & Data Protection Summary',
      points: [
        'UR GURU collects and processes the minimum personal and academic information required to provide your student account, subject preferences, class enrollments, payments, assessments, and safeguarding support.',
        'Service, class, and verification notifications are sent to keep you informed while minimizing personal details in email or SMS messages.',
        'Payment transaction records, assessment results, consent records, and safety records are retained and protected in accordance with platform retention and applicable Sri Lankan data protection requirements.'
      ]
    }
  ];

  ngAfterViewInit(): void {
    const fragment = this.route.snapshot.fragment;
    if (fragment === 'privacy') {
      const privacyEl = document.getElementById('privacy');
      if (privacyEl) {
        privacyEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const heading = privacyEl.querySelector('h2') as HTMLElement | null;
        heading?.focus({ preventScroll: true });
        return;
      }
    }
    if (typeof document !== 'undefined') {
      document.documentElement.scrollTop = 0;
    }
    this.pageHeading?.nativeElement.focus({ preventScroll: true });
  }

  backToRegistration(): void {
    void this.router.navigate(['/student/register']);
  }

  acceptAndReturn(): void {
    this.draftService.acceptTerms();
    void this.router.navigate(['/student/register']);
  }
}
