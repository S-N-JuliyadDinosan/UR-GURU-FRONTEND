import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';

/**
 * Live API layer for the exact-prototype admin workspace.
 *
 * The prototype screens are static captures. This service upgrades selected screens in place once an admin has
 * signed in against the real backend: the login form calls POST /auth/login, and the Students and Tutors screens are
 * rendered from the admin API using the prototype's own markup classes. Without a backend session everything keeps
 * its original prototype behaviour. Tokens live only in memory (SessionService), never in browser storage.
 */

interface Paged<T> { items: T[]; page: number; pageSize: number; totalCount: number; totalPages: number; }
interface History { atUtc: string; actionType: string; description: string; actorName: string | null; }
interface StudentRow {
  studentId: string; userId: string; studentCode: string; fullName: string; email: string | null; grade: number;
  medium: string; streamId: string; streamName: string; school: string; district: string; status: string;
  guardianLinked: boolean; subjects: string[]; createdAtUtc: string; updatedAtUtc: string;
}
interface StudentStats { total: number; active: number; suspended: number; invitationPending: number; needsAttention: number; guardianLinked: number; }
interface Consent { id: string; purposeCode: string; policyVersion: string; status: string; }
interface Guardian {
  id: string; fullName: string; relationship: string; phone: string | null; email: string | null; preferredContactMethod: string;
  isPrimary: boolean; verified: boolean; consentStatus: string; consents: Consent[];
}
interface StudentDetail {
  student: StudentRow; passwordSet: boolean; suspensionReason: string | null;
  subjectDetails: { id: string; name: string }[]; guardians: Guardian[];
  enrollments: { classTitle: string; batchName: string; status: string; enrolledAtUtc: string }[];
  payments: unknown[]; pendingRefunds: number; openSupportCases: number;
  xact: { attempts: number; averageScore: number | null }; history: History[];
}
interface TutorRow {
  tutorId: string; userId: string; tutorCode: string; fullName: string; email: string | null; subjects: string[];
  teachingMedium: string; status: string; verificationStage: string; verified: boolean; publiclyListed: boolean;
  students: number; classes: number; joinedAtUtc: string; updatedAtUtc: string;
}
interface TutorStats { total: number; active: number; pendingVerification: number; suspended: number; hidden: number; needsAttention: number; }
interface TutorDetail {
  tutor: TutorRow; nicMasked: string; nicCheckStatus: string; possibleNicDuplicate: boolean; contactNumber: string;
  districtCity: string; headline: string; bio: string; currentOccupation: string; experienceMonths: number | null;
  applicationSubmittedAtUtc: string | null; passwordSet: boolean; suspensionReason: string | null;
  subjectDetails: { id: string; name: string }[]; classList: { title: string; status: string; batches: number; activeStudents: number }[];
  demosApproved: number; demosPending: number;
  earnings: { netAmount: number; eligibleNetAmount: number; paidOutAmount: number; availableBalance: number; completedHours: number };
  history: History[];
}
interface Option { id: string; name: string; }
interface ApplicationDetail {
  stage: string; nicNumber: string; dateOfBirth: string | null; informationRequest: string | null;
  images: { documentId: string; slot: string; uploadedAtUtc: string }[];
  history: { decision: string; reason: string; reviewedAtUtc: string }[];
}
interface StaffInterview { id: string; scheduledAtUtc: string; meetLink: string; result: string; reason: string;
  createdAtUtc: string; resultAtUtc: string | null; }
interface FinalReview { id: string; decision: string; reason: string; reviewedAtUtc: string; }
interface ClassRow {
  classId: string; classCode: string; title: string; subjects: string[]; grade: number; medium: string; tutorId: string;
  tutorCode: string; tutorName: string; tutorApproved: boolean; status: string; batches: number; activeStudents: number;
  createdAtUtc: string; updatedAtUtc: string;
}
interface ClassDetail {
  class: ClassRow; description: string; hourlyRate: number | null; demosApproved: number; demosPending: number;
  publishBlockers: string[]; history: History[]; changesRequested: string | null; changesRequestedAtUtc: string | null;
  batchList: { batchId: string; batchName: string; status: string; startsOn: string; endsOn: string; capacity: number; occupiedSeats: number;
    schedule: string[]; billableHours: number; calculatedFee: number | null; upcomingSessions: number }[];
}
interface CatalogSubject extends Option { streamIds: string[]; }
interface ListState { page: number; pageSize: number; search: string; status: string; sort: string;
  data: Paged<unknown> | null; stats: unknown; error: string; }
interface ListPage {
  endpoint: string; addLabel?: string; searchPlaceholder: string; description: string; exportName: string;
  statuses: { value: string; label: string }[];
  cards: (stats: any) => [string, string | number, string][];
  row: (item: any) => string;
  id: (item: any) => string;
  open: (id: string) => void;
  /** false hides the A–Z toggle (list is newest-first only). */
  sortable?: boolean;
  /** Client-side CSV columns for lists without a server-side /export.csv endpoint. */
  csv?: { headers: string[]; row: (item: any) => unknown[] };
  add?: () => void;
}

const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const date = (iso: string | null | undefined) => iso
  ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const dateTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const money = (n: number) => `LKR ${n.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const STATUS_LABEL: Record<string, string> = { Active: 'Active', Suspended: 'Suspended', InvitationPending: 'Invitation pending',
  PendingVerification: 'Pending verification', Hidden: 'Hidden from search', Rejected: 'Rejected', Closed: 'Closed' };
const STATUS_PILL: Record<string, string> = { Active: 'success', Suspended: 'danger', InvitationPending: 'warning',
  PendingVerification: 'warning', Hidden: '', Rejected: 'danger', Closed: 'danger' };
const pill = (status: string) => `<span class="pill ${STATUS_PILL[status] ?? ''}">${esc(STATUS_LABEL[status] ?? status)}</span>`;
const ICON_EYE = '<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
const ICON_CLOSE = '<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>';
const ICON_PLUS = '<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>';
const MEDIUMS = ['Tamil', 'Sinhala', 'English'];
const RELATIONSHIPS = ['Mother', 'Father', 'Guardian', 'Parent', 'Other'];
const LIVE_SCREENS = ['students', 'teachers', 'teacher-applications', 'courses',
  'refunds', 'support', 'content', 'audit', 'guardians', 'payments', 'payouts',
  'live-classes', 'enrollments', 'assessments', 'announcements', 'trial-classes', 'roles', 'analytics', 'tutor-messages'];
const STAGE: Record<string, [string, string]> = {
  Incomplete: ['Application not started', ''], Draft: ['Application in progress', ''],
  Submitted: ['Awaiting pre-check', 'warning'], MoreInformation: ['More information requested', ''],
  Prechecked: ['Pre-check passed · schedule interview', 'warning'], InterviewScheduled: ['Interview scheduled', 'warning'],
  InterviewMoreInformation: ['Interview · more information', ''], InterviewPassed: ['Interview passed · final review', 'success'],
  InterviewFailed: ['Interview failed · final review', 'danger'], FinalMoreInformation: ['More information requested', ''],
  Reopened: ['Reopened · tutor to resubmit', ''], Rejected: ['Rejected', 'danger'], Approved: ['Approved', 'success'],
};
const classPill = (status: string) => `<span class="pill ${status === 'Published' ? 'success' : status === 'Draft' ? 'warning' : ''}">${esc(status === 'Draft' ? 'Draft · awaiting publication' : status)}</span>`;
const stagePill = (stage: string) => `<span class="pill ${STAGE[stage]?.[1] ?? ''}">${esc(STAGE[stage]?.[0] ?? stage)}</span>`;
const viewButton = (attr: string, id: string) =>
  `<button class="btn btn-sm" data-live-open="${esc(id)}" ${attr}>${ICON_EYE} View details</button>`;
const timeline = (history: History[]) => history.length ? history.map(h => `<div class="timeline-item">
    <strong>${esc(h.actionType.replace(/([a-z])([A-Z])/g, '$1 $2'))}</strong>
    <small>${esc(dateTime(h.atUtc))}${h.actorName ? ' · ' + esc(h.actorName) : ''}</small>
    <p style="margin:5px 0 0">${esc(h.description)}</p></div>`).join('')
  : '<div class="timeline-item"><strong>No admin decisions recorded yet.</strong></div>';

@Injectable({ providedIn: 'root' })
export class LiveAdminService {
  private readonly api = inject(ApiClient);
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly apiBase = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');

  private frame: HTMLElement | null = null;
  private navigate: (id: string) => void = () => undefined;
  private email = '';
  private roles: string[] = [];
  private userId = '';
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private streams: Option[] | null = null;
  private allSubjects: CatalogSubject[] | null = null;
  private lists: Record<string, ListState> = {};
  private openStudent: StudentDetail | null = null;
  private openTutor: TutorDetail | null = null;

  private readonly pages: Record<string, ListPage> = {
    students: {
      endpoint: '/admin/students', addLabel: 'Add student', exportName: 'students',
      description: 'Manage student accounts and access requests · live data',
      searchPlaceholder: 'Search names, emails, IDs, schools, subjects...',
      statuses: [{ value: '', label: 'All statuses' }, { value: 'Active', label: 'Active' },
        { value: 'InvitationPending', label: 'Invitation pending' }, { value: 'Suspended', label: 'Suspended' }],
      cards: (s: StudentStats | null) => [
        ['Total students', s?.total ?? '…', `${s?.guardianLinked ?? 0} with a linked guardian`],
        ['Needs attention', s?.needsAttention ?? '…', 'Suspended / invitation pending / open cases / refunds'],
        ['Active', s?.active ?? '…', `${s?.invitationPending ?? 0} invitation pending · ${s?.suspended ?? 0} suspended`]],
      row: (s: StudentRow) => `<tr><td><strong>${esc(s.fullName)}</strong><small>${esc(s.studentCode)}</small></td>
        <td>Grade ${esc(s.grade)} · ${esc(s.medium)} medium<small>${esc(s.streamName)}${s.subjects.length ? ' · ' + esc(s.subjects.join(', ')) : ''}</small></td>
        <td>${pill(s.status)}</td><td>${esc(date(s.updatedAtUtc))}</td><td>${viewButton('', s.studentId)}</td></tr>`,
      id: (s: StudentRow) => s.studentId,
      open: id => void this.openStudentDetail(id),
      add: () => void this.studentForm(null),
    },
    teachers: {
      endpoint: '/admin/tutors', addLabel: 'Add tutor', exportName: 'tutors',
      description: 'Manage verified educators and teaching access · live data',
      searchPlaceholder: 'Search names, emails, IDs, districts, subjects...',
      statuses: [{ value: '', label: 'All statuses' }, { value: 'Active', label: 'Active' },
        { value: 'PendingVerification', label: 'Pending verification' }, { value: 'InvitationPending', label: 'Invitation pending' },
        { value: 'Hidden', label: 'Hidden from search' }, { value: 'Suspended', label: 'Suspended' }, { value: 'Rejected', label: 'Rejected' },
        { value: 'Closed', label: 'Closed' }],
      cards: (s: TutorStats | null) => [
        ['Total tutors', s?.total ?? '…', `${s?.hidden ?? 0} hidden from public search`],
        ['Needs attention', s?.needsAttention ?? '…', 'Suspended / awaiting review / NIC duplicates'],
        ['Active', s?.active ?? '…', `${s?.pendingVerification ?? 0} pending verification · ${s?.suspended ?? 0} suspended`]],
      row: (t: TutorRow) => `<tr><td><strong>${esc(t.fullName)}</strong><small>${esc(t.tutorCode)}</small></td>
        <td>${esc(t.subjects.join(', ') || 'No subjects yet')} · ${esc(t.teachingMedium || '—')} medium
        <small>${esc(t.students)} active students · ${esc(t.classes)} classes</small></td>
        <td>${pill(t.status)}</td><td>${esc(date(t.updatedAtUtc))}</td><td>${viewButton('', t.tutorId)}</td></tr>`,
      id: (t: TutorRow) => t.tutorId,
      open: id => void this.openTutorDetail(id),
      add: () => void this.tutorForm(null),
    },
  };

  private readonly verificationPage: ListPage = {
    endpoint: '/admin/tutor-verification', exportName: 'tutor-verification',
    description: 'Review tutor applications, evidence and eligibility · live data',
    searchPlaceholder: 'Search names, emails, IDs, districts, subjects...',
    statuses: [{ value: '', label: 'All stages' }, { value: 'AwaitingPrecheck', label: 'Awaiting pre-check' },
      { value: 'Interview', label: 'Interview stage' }, { value: 'AwaitingFinal', label: 'Awaiting final review' },
      { value: 'WaitingOnTutor', label: 'Waiting on tutor' }, { value: 'Rejected', label: 'Rejected' }],
    cards: (s: { total: number; awaitingPrecheck: number; interview: number; awaitingFinal: number; waitingOnTutor: number; rejected: number } | null) => [
      ['Applications in review', s?.total ?? '…', `${s?.waitingOnTutor ?? 0} waiting on the tutor · ${s?.rejected ?? 0} rejected`],
      ['Needs admin action', s ? s.awaitingPrecheck + s.awaitingFinal : '…', `${s?.awaitingPrecheck ?? 0} pre-check · ${s?.awaitingFinal ?? 0} final review`],
      ['Interview stage', s?.interview ?? '…', 'Scheduled or awaiting HR interview']],
    row: (t: TutorRow) => `<tr><td><strong>${esc(t.fullName)}</strong><small>${esc(t.tutorCode)}</small></td>
      <td>${esc(t.subjects.join(', ') || 'No subjects yet')} · ${esc(t.teachingMedium || '—')}<small>${esc(t.email ?? '')}</small></td>
      <td>${stagePill(t.verificationStage)}</td><td>${esc(date(t.updatedAtUtc))}</td><td>${viewButton('', t.tutorId)}</td></tr>`,
    id: (t: TutorRow) => t.tutorId,
    open: id => void this.openReview(id),
  };

  get signedIn(): boolean { return !!this.session.current(); }

  /** Called by the prototype screen after every render. */
  afterRender(screenId: string, frame: HTMLElement, navigate: (id: string) => void): void {
    this.frame = frame;
    this.navigate = navigate;
    if (screenId === 'AD-LOGIN') this.wireLogin(frame);
    const signOut = frame.querySelector<HTMLElement>('#sign-out');
    signOut?.addEventListener('click', () => { this.session.clear(); this.reset(); });
    if (!this.signedIn) {
      if (LIVE_SCREENS.includes(screenId)) this.showSignInBanner(frame);
      return;
    }
    const role = frame.querySelector('.sidebar-footer small');
    if (role) role.textContent = `Live API · ${this.email || 'signed in'}`;
    void this.updateBadges(frame);
    if (screenId === 'roles') void this.renderRoles();
    else if (screenId === 'analytics') void this.renderAnalytics();
    else if (screenId === 'tutor-messages') void this.renderTutorMessages();
    else if (LIVE_SCREENS.includes(screenId)) this.renderListPage(screenId);
    if (screenId === 'courses') this.addCatalogueButton();
    if (screenId === 'overview') void this.renderOverview();
    if (screenId === 'settings') void this.renderSettings();
  }

  /** Live screens show sample data until an admin signs in (tokens are memory-only, so a refresh signs out). */
  private showSignInBanner(frame: HTMLElement) {
    const head = frame.querySelector('#content .page-head');
    if (!head || frame.querySelector('[data-live=signin-banner]')) return;
    const banner = document.createElement('div');
    banner.className = 'notice warning';
    banner.dataset['live'] = 'signin-banner';
    banner.style.margin = '0 0 18px';
    banner.innerHTML = `<strong>Showing sample data.</strong> Sign in with your admin account to manage real records
      (add, edit, reset passwords). Refreshing the page signs you out.
      <button class="btn btn-primary btn-sm" style="margin-left:10px">Sign in</button>`;
    banner.querySelector('button')!.addEventListener('click', e => { e.stopPropagation(); this.navigate('AD-LOGIN'); });
    head.insertAdjacentElement('afterend', banner);
  }

  private reset() {
    this.email = '';
    this.roles = [];
    this.openStudent = null;
    this.openTutor = null;
    this.lists = {};
  }

  private $<T extends Element = HTMLElement>(selector: string): T | null { return this.frame?.querySelector<T>(selector) ?? null; }

  private message(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { detail?: string; title?: string; error?: string } | null;
      if (error.status === 0 || error.status === 502 || error.status === 504) return 'The API is not reachable.';
      if (error.status === 401) return 'Your session expired. Please sign in again.';
      if (error.status === 403) return 'You do not have permission for this action.';
      if (error.status === 409 && !body?.detail && !body?.error)
        return 'This action is not allowed at the record’s current stage (it may have changed). Refresh and try again.';
      return body?.detail || body?.error || body?.title || `Request failed (${error.status}).`;
    }
    return 'Unexpected error.';
  }

  private toast(text: string, kind: 'success' | 'danger' = 'success') {
    const wrap = this.$('#toasts');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = `<span>${esc(text)}</span><button class="btn btn-ghost btn-sm" aria-label="Dismiss">×</button>`;
    el.querySelector('button')!.addEventListener('click', e => { e.stopPropagation(); el.remove(); });
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }

  // ----------------------------------------------------------------------------------------------- login

  private wireLogin(frame: HTMLElement) {
    const submit = frame.querySelector<HTMLButtonElement>('#login-screen button[type=submit], form button[type=submit]');
    submit?.addEventListener('click', event => {
      const emailInput = frame.querySelector<HTMLInputElement>('#demo-email');
      const passwordInput = frame.querySelector<HTMLInputElement>('#demo-password');
      if (!emailInput || !passwordInput) return;
      event.preventDefault();
      event.stopPropagation();
      void this.login(emailInput.value.trim(), passwordInput.value, submit);
    });
  }

  private async login(email: string, password: string, button: HTMLButtonElement) {
    const errorBox = this.$('#password-error');
    if (errorBox) errorBox.textContent = '';
    if (!email || !password) { if (errorBox) errorBox.textContent = 'Enter your email and password.'; return; }
    button.disabled = true;
    try {
      const token = await firstValueFrom(this.api.post<{ accessToken: string }>('/auth/login', { email, password }));
      const roles = this.rolesOf(token.accessToken);
      if (!roles.includes('Admin')) {
        if (errorBox) errorBox.textContent = 'This account does not have admin access.';
        return;
      }
      this.session.acceptBackendSession({ role: 'admin', accessToken: token.accessToken });
      this.reset();
      this.roles = roles; // after reset(), which clears per-session state
      this.userId = this.subjectOf(token.accessToken);
      this.email = email;
      this.navigate('overview');
    } catch (error) {
      if (error instanceof HttpErrorResponse && [0, 502, 503, 504].includes(error.status)) {
        this.navigate('overview'); // backend not running: keep the original prototype demo usable
        return;
      }
      if (errorBox) errorBox.textContent = error instanceof HttpErrorResponse && error.status === 401
        ? 'Incorrect email or password, or the account is locked.' : this.message(error);
    } finally {
      button.disabled = false;
    }
  }

  private subjectOf(jwt: string): string {
    try { return String(JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub ?? ''); }
    catch { return ''; }
  }

  private rolesOf(jwt: string): string[] {
    try {
      const role = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role;
      return Array.isArray(role) ? role : role ? [role] : [];
    } catch { return []; }
  }

}

interface RefundRow { id: string; orderId: string; paymentId: string; studentName: string; classTitle: string; amount: number;
  paidAmount: number; reason: string; status: string; createdAtUtc: string; reviewedAtUtc: string | null; processedAtUtc: string | null;
  externalReference: string | null; informationRequest: string | null; }
interface CaseRow { id: string; caseType: string; priority: string; status: string; subject: string; reporterUserId: string;
  reporterName: string; assignedAdminId: string | null; createdAtUtc: string; updatedAtUtc: string | null; }
interface CaseDetail extends CaseRow { description: string; reporterEmail: string | null; resolvedAtUtc: string | null;
  actions: { actorName: string; actionType: string; notes: string; createdAtUtc: string }[]; }
interface ReportRow { id: string; postId: string | null; commentId: string | null; contentPreview: string; contentStatus: string;
  reason: string; reportedBy: string; status: string; createdAtUtc: string; }
interface AuditRow { id: string; actorUserId: string | null; actorName: string | null; actionType: string; entityType: string;
  entityId: string; description: string; beforeData: string | null; afterData: string | null; createdAtUtc: string; }
interface GuardianRow { id: string; studentId: string; studentCode: string; studentName: string; fullName: string; relationship: string;
  phone: string | null; email: string | null; isPrimary: boolean; verified: boolean; consentStatus: string; createdAtUtc: string;
  suspendedAtUtc: string | null; suspensionReason: string | null; }
interface PaymentRow { id: string; orderId: string; studentName: string; classTitle: string; batchName: string; amount: number;
  currency: string; provider: string; status: string; createdAtUtc: string; verifiedAtUtc: string | null;
  flaggedAtUtc: string | null; flagReason: string | null; reconciledAtUtc: string | null; }
interface PayoutRow { id: string; teacherProfileId: string; teacherName: string; amount: number; currency: string; status: string;
  bankReference: string | null; processedAtUtc: string | null; createdAtUtc: string; }
interface Dashboard { students: number; teachers: number; pendingTeacherApplications: number; pendingDemos: number; publishedClasses: number;
  activeEnrollments: number; openSupportCases: number; openSafeguardingCases: number; pendingRefunds: number; pendingForumReports: number;
  paymentsLast30Days: number; enrollmentTrend?: { month: string; count: number }[];
  latestRefunds?: { id: string; studentName: string; classTitle: string; amount: number; reason: string; status: string }[];
  recentActivity?: AuditRow[]; }
interface Policy { id: string; hourlyRate: number; commissionPercentage: number; maximumBatchCapacity: number; effectiveFromUtc: string;
  effectiveToUtc: string | null; isActive: boolean; }
interface SystemStatus { paymentGateway: string; liveClassroom: string; questionSource: string; email: string; fileStorage: string; }

const REFUND_STATUS: Record<string, [string, string]> = { Requested: ['Requested', 'warning'], Approved: ['Approved · to refund', 'warning'],
  InformationRequested: ['Waiting on student', ''],
  Processed: ['Refunded', 'success'], Rejected: ['Rejected', 'danger'] };
const CASE_STATUS: Record<string, [string, string]> = { Open: ['Open', 'warning'], UnderReview: ['Under review', 'warning'],
  Escalated: ['Escalated', 'danger'], Resolved: ['Resolved', 'success'], Closed: ['Closed', ''] };
const CASE_TYPE: Record<string, string> = { HelpRequest: 'Help request', Complaint: 'Complaint', Safeguarding: 'Safeguarding' };
const REPORT_STATUS: Record<string, [string, string]> = { Pending: ['Pending review', 'warning'], Reviewed: ['Reviewed', ''],
  Actioned: ['Content removed', 'danger'], Dismissed: ['Dismissed', 'success'] };
const CONSENT_STATUS: Record<string, [string, string]> = { Granted: ['Consent granted', 'success'], Revoked: ['Consent revoked', 'danger'],
  NotRecorded: ['Consent not recorded', 'warning'] };
const PAYMENT_STATUS: Record<string, [string, string]> = { Completed: ['Settled', 'success'], Pending: ['Pending', 'warning'],
  Failed: ['Failed', 'danger'], Refunded: ['Refunded', ''] };
const PAYOUT_STATUS: Record<string, [string, string]> = { Processed: ['Paid', 'success'], Draft: ['Draft', ''], Approved: ['Approved', 'warning'],
  Cancelled: ['Cancelled', 'danger'] };
const BATCH_ACTIONS: Record<string, [string, string][]> = {
  Draft: [['Scheduled', 'Schedule batch']],
  Scheduled: [['Ongoing', 'Start now'], ['Completed', 'Complete batch']],
  Ongoing: [['Completed', 'Complete batch']] };
const BATCH_LABEL: Record<string, string> = { Scheduled: 'Schedule batch', Ongoing: 'Start batch', Completed: 'Complete batch' };
const opsPill = (status: string, map: Record<string, [string, string]>) =>
  `<span class="pill ${map[status]?.[1] ?? ''}">${esc(map[status]?.[0] ?? status)}</span>`;
const shortId = (prefix: string, id: string) => `${prefix}-${id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
const spaced = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2');
const localNow = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };

interface SessionRow { id: string; title: string; classId: string; classCode: string; classTitle: string; batchId: string; batchName: string;
  tutorId: string; tutorName: string; scheduledStartAtUtc: string; scheduledEndAtUtc: string; status: string; actualStartAtUtc: string | null;
  actualEndAtUtc: string | null; attendees: number; enrolledStudents: number; trialBookings: number; flaggedAtUtc: string | null;
  flagReason: string | null; cancellationReason: string | null; }
interface EnrollmentRow { id: string; studentId: string; studentCode: string; studentName: string; classId: string; classCode: string;
  classTitle: string; batchId: string; batchName: string; batchStatus: string; status: string; enrolledAtUtc: string; accessStartsAtUtc: string;
  accessEndsAtUtc: string | null; orderId: string | null; amountPaid: number | null; onHoldAtUtc: string | null; holdReason: string | null; }
interface PaperRow { id: string; title: string; subjectName: string; medium: string; tutorId: string | null; tutorCode: string; tutorName: string;
  questionCount: number; durationMinutes: number; status: string; createdAtUtc: string; assignedStudents: number; submittedAttempts: number;
  averageScore: number | null; }
interface AnnouncementRow { id: string; title: string; body: string; audience: string; status: string; createdBy: string; createdAtUtc: string;
  updatedAtUtc: string | null; publishedAtUtc: string | null; recipientCount: number; }
interface TrialRow { id: string; studentId: string; studentCode: string; studentName: string; classId: string; classCode: string; classTitle: string;
  batchId: string; batchName: string; liveSessionId: string; sessionTitle: string; sessionStartAtUtc: string; tutorName: string; status: string;
  note: string | null; createdAtUtc: string; }
interface PaperQuestion { position: number; stem: string; options: string[]; correctOption: number | null; explanation: string | null }
interface StaffRow { userId: string; fullName: string; email: string; roles: string[]; status: string; createdAtUtc: string; }
interface ThreadRow { tutorId: string; tutorCode: string; tutorName: string; lastMessage: string | null; lastFromAdmin: boolean;
  lastAtUtc: string | null; unread: number; total: number; }
interface Thread { tutorId: string; tutorCode: string; tutorName: string;
  messages: { id: string; fromAdmin: boolean; senderName: string; body: string; createdAtUtc: string; readAtUtc: string | null }[]; }
interface Report { fromUtc: string; toUtc: string; revenue: number; refundsPaid: number; netRevenue: number; payments: number; newEnrollments: number;
  newStudents: number; tutorsApproved: number; sessionsDelivered: number; sessionsCancelled: number; attendanceRate: number; trialsBooked: number;
  trialsCompleted: number; supportCasesOpened: number; payoutsProcessed: number;
  daily: { date: string; revenue: number; enrollments: number; sessionsDelivered: number }[];
  topClasses: { classId: string; classCode: string; title: string; tutorName: string; enrollments: number; revenue: number }[]; }

const SESSION_STATUS: Record<string, [string, string]> = { Scheduled: ['Scheduled', 'warning'], Live: ['Live now', 'success'],
  Completed: ['Completed', ''], Cancelled: ['Cancelled', 'danger'] };
const ENROLL_STATUS: Record<string, [string, string]> = { Active: ['Active', 'success'], OnHold: ['On hold', 'danger'], Pending: ['Pending payment', 'warning'],
  Completed: ['Completed', ''], Cancelled: ['Cancelled', ''], Refunded: ['Refunded', ''] };
const PAPER_STATUS: Record<string, [string, string]> = { Published: ['Available', 'success'], Draft: ['Corrections requested', 'warning'],
  Archived: ['Withdrawn', 'danger'] };
const ANN_STATUS: Record<string, [string, string]> = { Draft: ['Draft', 'warning'], Published: ['Published', 'success'], Archived: ['Archived', ''] };
const TRIAL_STATUS: Record<string, [string, string]> = { Booked: ['Awaiting confirmation', 'warning'], Confirmed: ['Confirmed', 'success'],
  Completed: ['Completed', ''], Cancelled: ['Cancelled', 'danger'] };
const AUDIENCE: Record<string, string> = { All: 'Students and tutors', Students: 'Students only', Tutors: 'Tutors only' };
