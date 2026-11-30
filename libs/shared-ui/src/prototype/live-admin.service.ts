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

  // ----------------------------------------------------------------------------------------------- generic list page

  private page(key: string): ListPage {
    return this.opsPages[key] ??
      (key === 'teacher-applications' ? this.verificationPage : key === 'courses' ? this.coursesPage : this.pages[key]);
  }

  private readonly coursesPage: ListPage = {
    endpoint: '/admin/classes', exportName: 'classes', addLabel: 'Add course', add: () => void this.courseModal(),
    description: 'Subject catalog, curriculum and publishing reviews · live data',
    searchPlaceholder: 'Search titles, IDs, tutors, subjects...',
    statuses: [{ value: '', label: 'All statuses' }, { value: 'Draft', label: 'Draft · awaiting publication' },
      { value: 'Published', label: 'Published' }, { value: 'Archived', label: 'Archived' }],
    cards: (s: { total: number; draft: number; published: number; archived: number; needsAttention: number } | null) => [
      ['Total classes', s?.total ?? '…', `${s?.archived ?? 0} archived`],
      ['Awaiting publication', s?.draft ?? '…', `${s?.needsAttention ?? 0} drafts already have a batch`],
      ['Published', s?.published ?? '…', 'Visible to students in search']],
    row: (c: ClassRow) => `<tr><td><strong>${esc(c.title)}</strong><small>${esc(c.classCode)}</small></td>
      <td>Grade ${esc(c.grade)} · ${esc(c.medium)} · ${esc(c.tutorName)}<small>${esc(c.subjects.join(', ') || 'No subject')} ·
        ${esc(c.batches)} batches · ${esc(c.activeStudents)} active students</small></td>
      <td>${classPill(c.status)}</td><td>${esc(date(c.updatedAtUtc))}</td><td>${viewButton('', c.classId)}</td></tr>`,
    id: (c: ClassRow) => c.classId,
    open: id => void this.openClass(id),
  };

  private openClassId: string | null = null;

  private async openClass(classId: string) {
    this.openClassId = classId;
    this.overlay(`<section class="drawer" role="dialog" aria-modal="true"><div class="drawer-body"><p class="muted">Loading class…</p></div></section>`, 'drawer');
    try { this.paintClass(await firstValueFrom(this.api.get<ClassDetail>(`/admin/classes/${classId}`))); }
    catch (error) { this.drawerError(error, 'Subjects'); }
  }

  private paintClass(d: ClassDetail) {
    const c = d.class;
    const canPublish = c.status === 'Draft';
    const action = c.status === 'Published'
      ? '<button class="btn btn-danger" data-class-action="unpublish">Unpublish (hide)</button>'
      : canPublish ? `<button class="btn btn-primary" data-class-action="publish" ${d.publishBlockers.length ? 'disabled' : ''}>Publish class</button>` : '';
    const layer = this.overlay(`<section class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-head"><div class="row space"><span class="eyebrow">Subjects · ${esc(c.classCode)}</span>
        <button class="btn btn-ghost btn-icon" data-live-close aria-label="Close details">${ICON_CLOSE}</button></div>
        <h2 id="drawer-title" style="margin-top:14px">${esc(c.title)}</h2>
        <p>Grade ${esc(c.grade)} · ${esc(c.medium)} · ${esc(c.tutorName)}</p>
        <div style="margin-top:12px">${classPill(c.status)}</div></div>
      <div class="drawer-body">
        ${d.changesRequested ? `<div class="notice warning"><strong>Changes requested ${esc(d.changesRequestedAtUtc ? dateTime(d.changesRequestedAtUtc) : '')}.</strong>
          ${esc(d.changesRequested)}</div><div class="divider"></div>` : ''}
        ${canPublish && d.publishBlockers.length ? `<div class="notice warning"><strong>Cannot publish yet.</strong> ${d.publishBlockers.map(esc).join(' ')}</div><div class="divider"></div>` : ''}
        <h3>Record information</h3>
        <dl class="detail-grid" style="margin:17px 0 0">
          <div><dt>Reference ID</dt><dd>${esc(c.classCode)}</dd></div>
          <div><dt>Subject</dt><dd>${esc(c.subjects.join(', ') || '—')}</dd></div>
          <div><dt>Grade</dt><dd>${esc(c.grade)}</dd></div>
          <div><dt>Medium</dt><dd>${esc(c.medium)}</dd></div>
          <div><dt>Tutor</dt><dd>${esc(c.tutorName)} <small>${esc(c.tutorCode)}${c.tutorApproved ? '' : ' · not approved'}</small></dd></div>
          <div><dt>Hourly rate</dt><dd>${d.hourlyRate === null ? 'No pricing policy' : esc(money(d.hourlyRate)) + ' / hour'}</dd></div>
          <div><dt>Active students</dt><dd>${esc(c.activeStudents)}</dd></div>
          <div><dt>Demo videos</dt><dd>${esc(d.demosApproved)} approved · ${esc(d.demosPending)} pending</dd></div>
          <div><dt>Created</dt><dd>${esc(date(c.createdAtUtc))}</dd></div>
          <div><dt>Last updated</dt><dd>${esc(date(c.updatedAtUtc))}</dd></div>
        </dl>
        ${d.description ? `<p style="margin-top:14px">${esc(d.description)}</p>` : ''}
        <div class="divider"></div>
        <h3>Batches &amp; fees</h3>
        <div style="margin-top:10px">${c.status !== 'Archived' ? `<button class="btn btn-sm" data-class-action="add-batch">${ICON_PLUS} Add batch</button>` : ''}</div>
        ${d.batchList.length ? `<div class="timeline" style="margin-top:14px">${d.batchList.map(b => `<div class="timeline-item">
          <strong>${esc(b.batchName)}</strong> <small>${esc(b.status)} · ${esc(b.startsOn)} → ${esc(b.endsOn)}</small>
          <p style="margin:5px 0 0">${esc(b.schedule.join(', ') || 'No weekly schedule')} · ${esc(b.occupiedSeats)}/${esc(b.capacity)} seats ·
          ${esc(b.upcomingSessions)} upcoming live sessions</p>
          <p style="margin:5px 0 0"><small>${esc(b.billableHours)} billable hours${b.calculatedFee === null ? '' : ' · fee ' + esc(money(b.calculatedFee))}</small></p>
          <div class="row" style="gap:8px;margin-top:8px">${BATCH_ACTIONS[b.status]?.map(([target, label]) =>
            `<button class="btn btn-sm" data-batch-status="${esc(target)}" data-batch-id="${esc(b.batchId)}" data-batch-name="${esc(b.batchName)}">${esc(label)}</button>`).join('') ?? ''}
            ${b.status === 'Scheduled' || b.status === 'Ongoing' ? `<button class="btn btn-sm" data-batch-session="${esc(b.batchId)}" data-batch-name="${esc(b.batchName)}">Schedule live session</button>` : ''}</div></div>`).join('')}</div>`
          : '<p class="muted">No batches yet.</p>'}
        <div class="divider"></div>
        <h3>Decision history</h3><div class="timeline" style="margin-top:18px">${timeline(d.history)}</div>
      </div>
      <div class="drawer-footer" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
        ${c.status !== 'Archived' ? '<button class="btn" data-class-action="changes">Request changes</button>' : ''}
        ${action || '<small class="muted">No publishing action for archived classes.</small>'}</div></section>`, 'drawer');
    if (!layer) return;
    const publish = (published: boolean) => this.modal(published ? 'Publish class' : 'Unpublish class', 'CONFIRM DECISION',
      `<p><strong>${esc(c.title)}</strong> · ${esc(c.classCode)}</p>
       <div class="notice warning">${published ? 'The class becomes visible to students in search and can take enrollments.'
         : 'The class is hidden from search and new enrollments. Students already enrolled keep their access.'}</div>${this.reasonField()}`,
      'Confirm decision', !published, async form => {
        const reason = LiveAdminService.reason(form);
        if (!reason) return 'Enter a reason of 10–500 characters.';
        await firstValueFrom(this.api.patch(`/admin/classes/${c.classId}/publication`, { published, reason }));
        this.toast(published ? 'Class published.' : 'Class hidden from students.');
        if (this.openClassId === c.classId) await this.openClass(c.classId);
        void this.loadList('courses');
        return null;
      });
    layer.querySelectorAll<HTMLElement>('[data-batch-status]').forEach(btn => btn.addEventListener('click', () => {
      const target = btn.dataset['batchStatus']!;
      const name = btn.dataset['batchName']!;
      const completing = target === 'Completed';
      this.modal(`${BATCH_LABEL[target]} · ${name}`, 'BATCH STATUS', `<p><strong>${esc(c.title)}</strong> · ${esc(name)}</p>
        <div class="notice warning">${completing
          ? 'Completing ends the batch: remaining future live sessions are cancelled and the tutor’s earnings become eligible for payout. This cannot be undone.'
          : target === 'Scheduled' ? 'The batch becomes visible for enrolment once the class is published.'
            : 'Marks the batch as running now (normally automatic on its start date).'}</div>${this.reasonField()}`,
        'Confirm', completing, async form => {
          const reason = LiveAdminService.reason(form);
          if (!reason) return 'Enter a reason of 10–500 characters.';
          const r = await firstValueFrom(this.api.patch<{ status: string; cancelledFutureSessions: number; earningsMadeEligible: number }>(
            `/admin/batches/${btn.dataset['batchId']}/status`, { status: target, reason }));
          this.toast(completing ? `Batch completed · ${r.earningsMadeEligible} earnings now payable · ${r.cancelledFutureSessions} future sessions cancelled.`
            : `Batch is now ${r.status.toLowerCase()}.`);
          await this.openClass(c.classId);
          void this.loadList('courses');
          return null;
        });
    }));
    this.wire(layer, '[data-class-action=add-batch]', () => this.batchModal(c.classId, c.title));
    layer.querySelectorAll<HTMLElement>('[data-batch-session]').forEach(btn => btn.addEventListener('click', () =>
      this.sessionModal(c.classId, btn.dataset['batchSession']!, btn.dataset['batchName']!, c.tutorName)));
    this.wire(layer, '[data-class-action=changes]', () => this.modal('Request changes', 'COURSE REVIEW', `<p><strong>${esc(c.title)}</strong> · ${esc(c.tutorName)}</p>
      ${this.field('live-reason', 'What should the tutor change? <span style="color:#be123c">*</span>', `<textarea class="textarea" id="live-reason" name="live-reason"
        maxlength="1000" placeholder="e.g. Add a full syllabus outline and the exam paper pattern to the description."></textarea>`,
        'Sent to the tutor (10–1000 characters). Cleared automatically when the course is published.')}`, 'Send to tutor', false, async form => {
        const reason = LiveAdminService.value(form, 'live-reason');
        if (reason.length < 10) return 'Enter at least 10 characters.';
        await firstValueFrom(this.api.post(`/admin/classes/${c.classId}/request-changes`, { reason }));
        this.toast('Feedback sent to the tutor.');
        await this.openClass(c.classId);
        return null;
      }));
    this.wire(layer, '[data-class-action=publish]', () => publish(true));
    this.wire(layer, '[data-class-action=unpublish]', () => publish(false));
  }

  private state(key: string): ListState {
    return this.lists[key] ??= { page: 1, pageSize: 10, search: '', status: '', sort: 'name', data: null, stats: null, error: '' };
  }

  private renderListPage(key: string) {
    const page = this.page(key);
    const state = this.state(key);
    const main = this.$('#content');
    if (!main) return;
    const head = main.querySelector('.head-actions');
    if (head && page.addLabel && page.add && !head.querySelector('[data-live=add]')) {
      const add = document.createElement('button');
      add.className = 'btn btn-primary';
      add.dataset['live'] = 'add';
      add.innerHTML = `${ICON_PLUS} ${esc(page.addLabel)}`;
      head.appendChild(add);
      add.addEventListener('click', e => { e.stopPropagation(); page.add!(); });
    }
    head?.querySelector<HTMLElement>('[data-action=export-current]')?.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation(); void this.exportList(key);
    });
    const desc = main.querySelector('.page-head p');
    if (desc) desc.textContent = page.description;
    main.setAttribute('data-live-page-key', key);

    const search = main.querySelector<HTMLInputElement>('#record-search');
    if (search) {
      search.value = state.search;
      search.placeholder = page.searchPlaceholder;
      search.addEventListener('input', () => {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => { state.search = search.value.trim(); state.page = 1; void this.loadList(key); }, 300);
      });
      search.addEventListener('click', e => e.stopPropagation());
    }
    const filter = main.querySelector<HTMLSelectElement>('#status-filter');
    if (filter) {
      filter.innerHTML = page.statuses.map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('');
      filter.value = state.status;
      filter.removeAttribute('data-ux');
      filter.addEventListener('change', e => { e.stopPropagation(); state.status = filter.value; state.page = 1; void this.loadList(key); });
    }
    const sort = main.querySelector<HTMLButtonElement>('[data-action=sort-toggle]');
    if (sort && page.sortable === false) sort.style.display = 'none'; // newest-first lists: no A–Z
    else if (sort) {
      const label = () => { sort.innerHTML = `${sort.querySelector('svg')?.outerHTML ?? ''} ${state.sort === 'name' ? 'A–Z' : 'Z–A'}`; };
      label();
      sort.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        state.sort = state.sort === 'name' ? '-name' : 'name';
        label();
        void this.loadList(key);
      });
    }
    this.paintList(key);
    void this.loadList(key);
  }

  private query(state: ListState, paging: boolean) {
    const q = new URLSearchParams({ sort: state.sort });
    if (paging) { q.set('page', String(state.page)); q.set('pageSize', String(state.pageSize)); }
    if (state.search) q.set('search', state.search);
    if (state.status) q.set('status', state.status);
    return q;
  }

  private async loadList(key: string) {
    const page = this.page(key);
    const state = this.state(key);
    try {
      const [data, stats] = await Promise.all([
        firstValueFrom(this.api.get<Paged<unknown>>(`${page.endpoint}?${this.query(state, true)}`)),
        firstValueFrom(this.api.get<unknown>(`${page.endpoint}/stats`)),
      ]);
      state.data = data;
      state.stats = stats;
      state.error = '';
    } catch (error) {
      state.error = this.message(error);
      if (!this.signedIn) { this.navigate('AD-LOGIN'); return; }
    }
    // Only repaint if the user is still on this page (they may have navigated away while loading).
    if (this.$(`#content[data-live-page-key="${key}"]`)) this.paintList(key);
  }

  private paintList(key: string) {
    const page = this.page(key);
    const { data, stats, error } = this.state(key);
    const main = this.$('#content');
    if (!main) return;
    const cards = page.cards(stats);
    main.querySelectorAll('.metric-row .mini-metric').forEach((card, i) => {
      if (cards[i]) card.innerHTML = `<span class="label">${esc(cards[i][0])}</span><b>${esc(cards[i][1])}</b><span class="hint">${esc(cards[i][2])}</span>`;
    });
    const table = main.querySelector('#table-content');
    if (!table) return;
    if (error) { table.innerHTML = `<div class="notice warning" style="margin:16px">${esc(error)}</div>`; return; }
    if (!data) { table.innerHTML = `<p class="muted" style="padding:24px">Loading…</p>`; return; }
    const from = data.totalCount === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
    const to = Math.min(data.page * data.pageSize, data.totalCount);
    const pages = Math.max(1, data.totalPages);
    const pageButtons = Array.from({ length: Math.min(pages, 7) }, (_, i) => {
      const n = pages <= 7 ? i + 1 : Math.min(Math.max(1, data.page - 3), pages - 6) + i;
      return `<button class="btn btn-sm ${n === data.page ? 'active' : ''}" data-live-page="${n}">${n}</button>`;
    }).join('');
    table.innerHTML = `<div class="table-wrap"><table><thead><tr><th scope="col">Record / ID</th><th scope="col">Details</th>
      <th scope="col">Status</th><th scope="col">Updated</th><th scope="col">Action</th></tr></thead>
      <tbody>${data.items.map(page.row).join('') || `<tr><td colspan="5"><p class="muted" style="padding:12px 0">No records match these filters.</p></td></tr>`}</tbody></table></div>
      <div class="table-footer"><small>Showing ${from}–${to} of ${data.totalCount} records</small><div class="pagination">
      <button class="btn btn-sm" data-live-page="${data.page - 1}" ${data.page <= 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>
      ${pageButtons}
      <button class="btn btn-sm" data-live-page="${data.page + 1}" ${data.page >= pages ? 'disabled' : ''} aria-label="Next page">›</button></div></div>`;
    table.querySelectorAll<HTMLElement>('[data-live-open]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); page.open(b.dataset['liveOpen']!);
    }));
    table.querySelectorAll<HTMLButtonElement>('[data-live-page]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      if (b.disabled) return;
      this.state(key).page = Number(b.dataset['livePage']);
      void this.loadList(key);
    }));
  }

  /** Builds a CSV from every matching record (all pages) for lists without a server-side export. */
  private async clientCsv(key: string, page: ListPage): Promise<Blob> {
    const q = this.query(this.state(key), false);
    q.set('pageSize', '100');
    const items: unknown[] = [];
    for (let n = 1; n <= 100; n++) {
      q.set('page', String(n));
      const chunk = await firstValueFrom(this.api.get<Paged<unknown>>(`${page.endpoint}?${q}`));
      items.push(...chunk.items);
      if (n >= chunk.totalPages) break;
    }
    const cell = (v: unknown) => {
      let s = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formulas
      return /[",\n']/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [page.csv!.headers.map(cell).join(','), ...items.map(i => page.csv!.row(i).map(cell).join(','))];
    return new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }

  private async exportList(key: string) {
    const page = this.page(key);
    try {
      const blob = page.csv ? await this.clientCsv(key, page)
        : await firstValueFrom(this.http.get(`${this.apiBase}${page.endpoint}/export.csv?${this.query(this.state(key), false)}`,
          { responseType: 'blob' }));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `ur-guru-${page.exportName}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      this.toast('Export downloaded.');
    } catch (error) { this.toast(this.message(error), 'danger'); }
  }

  // ----------------------------------------------------------------------------------------------- overlays & forms

  private overlay(html: string, kind: 'drawer' | 'modal'): HTMLElement | null {
    const root = this.$('#overlay-root');
    if (!root) return null;
    if (kind === 'drawer') root.innerHTML = '';
    else root.querySelector('[data-live-layer=modal]')?.remove();
    const layer = document.createElement('div');
    layer.dataset['liveLayer'] = kind;
    layer.innerHTML = `<div class="backdrop" data-live-close></div>${html}`;
    root.appendChild(layer);
    layer.addEventListener('click', e => e.stopPropagation());
    layer.querySelectorAll<HTMLElement>('[data-live-close]').forEach(el => el.addEventListener('click', () => layer.remove()));
    layer.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); layer.remove(); } });
    setTimeout(() => layer.querySelector<HTMLElement>('input,select,textarea,button:not([data-live-close])')?.focus(), 0);
    return layer;
  }

  private drawerError(error: unknown, eyebrow: string) {
    this.overlay(`<section class="drawer" role="dialog" aria-modal="true"><div class="drawer-head"><div class="row space"><span class="eyebrow">${esc(eyebrow)}</span>
      <button class="btn btn-ghost btn-icon" data-live-close aria-label="Close details">${ICON_CLOSE}</button></div></div>
      <div class="drawer-body"><div class="notice warning">${esc(this.message(error))}</div></div></section>`, 'drawer');
  }

  /** Generic modal form. `submit` returns an error message to show, or null on success. */
  private modal(title: string, subtitle: string, body: string, confirm: string, danger: boolean,
                submit: (form: HTMLFormElement) => Promise<string | null>): HTMLElement | null {
    const layer = this.overlay(`<section class="modal" role="dialog" aria-modal="true" aria-labelledby="live-modal-title" style="max-height:90%;overflow:auto">
      <div class="row space"><span class="eyebrow">${esc(subtitle)}</span>
      <button class="btn btn-ghost btn-icon" data-live-close aria-label="Cancel">${ICON_CLOSE}</button></div>
      <h2 id="live-modal-title" style="margin:12px 0">${esc(title)}</h2>
      <form novalidate>${body}<div class="field-error" data-live-error aria-live="polite"></div>
      <div class="modal-footer"><button class="btn" type="button" data-live-close>Cancel</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="submit">${esc(confirm)}</button></div></form></section>`, 'modal');
    const form = layer?.querySelector('form');
    if (!layer || !form) return null;
    layer.querySelectorAll<HTMLElement>('form [data-live-close]').forEach(el => el.addEventListener('click', () => layer.remove()));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      e.stopPropagation();
      const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
      const errorBox = form.querySelector<HTMLElement>('[data-live-error]')!;
      button.disabled = true;
      errorBox.textContent = '';
      try {
        const error = await submit(form);
        if (error) errorBox.textContent = error; else layer.remove();
      } catch (err) { errorBox.textContent = this.message(err); }
      finally { button.disabled = false; }
    });
    return layer;
  }

  private field(id: string, label: string, control: string, hint = '') {
    return `<div class="field" style="flex:1"><label for="${id}">${label}</label>${control}${hint ? `<small>${hint}</small>` : ''}</div>`;
  }
  private input(id: string, value = '', type = 'text', attrs = '') {
    return `<input class="input" id="${id}" name="${id}" type="${type}" value="${esc(value)}" ${attrs}>`;
  }
  private select(id: string, options: { value: string; label: string }[], selected = '') {
    return `<select class="select" id="${id}" name="${id}">${options.map(o =>
      `<option value="${esc(o.value)}" ${o.value === selected ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
  }
  private reasonField(hint = 'Required for the audit trail (10–500 characters).') {
    return this.field('live-reason', 'Reason for decision <span style="color:#be123c">*</span>',
      `<textarea class="textarea" id="live-reason" name="live-reason" maxlength="500" minlength="10" required
        placeholder="Enter at least 10 characters explaining this decision..."></textarea>`, hint);
  }
  private static value(form: HTMLFormElement, name: string): string {
    return (form.elements.namedItem(name) as HTMLInputElement | null)?.value.trim() ?? '';
  }
  private static checked(form: HTMLFormElement, name: string): boolean {
    return (form.elements.namedItem(name) as HTMLInputElement | null)?.checked ?? false;
  }
  private static reason(form: HTMLFormElement): string | null {
    const r = LiveAdminService.value(form, 'live-reason');
    return r.length < 10 || r.length > 500 ? null : r;
  }
  private static subjectBoxes(subjects: Option[], chosen: Set<string>) {
    return subjects.map(x => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" name="live-subject"
      value="${esc(x.id)}" ${chosen.has(x.id) ? 'checked' : ''}> ${esc(x.name)}</label>`).join('') ||
      '<small class="muted">No subjects available.</small>';
  }
  private static chosenSubjects(form: HTMLFormElement) {
    return [...form.querySelectorAll<HTMLInputElement>('input[name=live-subject]:checked')].map(c => c.value);
  }

  // ----------------------------------------------------------------------------------------------- shared account actions

  private statusModal(name: string, code: string, userId: string, target: 'Suspended' | 'Active', noun: string,
                      after: () => Promise<void>) {
    const suspend = target === 'Suspended';
    this.modal(`${suspend ? 'Suspend' : 'Reactivate'} ${noun}`, 'CONFIRM DECISION',
      `<p><strong>${esc(name)}</strong> · ${esc(code)}</p>
       <div class="notice warning">${suspend ? `The ${noun} is signed out immediately and cannot sign in until reactivated.`
         : `The ${noun} can sign in again with their existing password.`}</div>${this.reasonField()}`,
      'Confirm decision', suspend, async form => {
        const reason = LiveAdminService.reason(form);
        if (!reason) return 'Enter a reason of 10–500 characters.';
        await firstValueFrom(this.api.patch(`/admin/users/${userId}/status`, { status: target, reason }));
        this.toast(suspend ? `${noun[0].toUpperCase() + noun.slice(1)} suspended.` : `${noun[0].toUpperCase() + noun.slice(1)} reactivated.`);
        await after();
        return null;
      });
  }

  private resetModal(name: string, email: string | null, endpoint: string, noun: string, after: () => Promise<void>) {
    this.modal('Send password reset link', 'FORGOTTEN PASSWORD',
      `<p><strong>${esc(name)}</strong> · ${esc(email ?? '')}</p>
       <div class="notice warning">A reset link is emailed to the ${noun}. Admins never see or choose the password.</div>
       <label style="display:flex;gap:8px;align-items:center;margin:12px 0"><input type="checkbox" name="live-signout" checked>
       Sign the ${noun} out of all devices now</label>${this.reasonField()}`,
      'Send reset link', false, async form => {
        const reason = LiveAdminService.reason(form);
        if (!reason) return 'Enter a reason of 10–500 characters.';
        await firstValueFrom(this.api.post(`${endpoint}/password-reset`, { reason, signOutEverywhere: LiveAdminService.checked(form, 'live-signout') }));
        this.toast('Password reset link sent.');
        await after();
        return null;
      });
  }

  private async resendInvite(endpoint: string, after: () => Promise<void>) {
    try {
      await firstValueFrom(this.api.post(`${endpoint}/invitation`, {}));
      this.toast('Invitation sent again.');
      await after();
    } catch (error) { this.toast(this.message(error), 'danger'); }
  }

  private wire(layer: HTMLElement, selector: string, fn: (el: HTMLElement) => void) {
    layer.querySelectorAll<HTMLElement>(selector).forEach(el => el.addEventListener('click', () => fn(el)));
  }

  // ----------------------------------------------------------------------------------------------- students

  private async openStudentDetail(studentId: string) {
    this.overlay(`<section class="drawer" role="dialog" aria-modal="true"><div class="drawer-body"><p class="muted">Loading student…</p></div></section>`, 'drawer');
    try {
      this.openStudent = await firstValueFrom(this.api.get<StudentDetail>(`/admin/students/${studentId}`));
      this.paintStudent();
    } catch (error) { this.drawerError(error, 'Students'); }
  }

  private readonly refreshStudent = async () => {
    if (!this.openStudent) return;
    this.openStudent = await firstValueFrom(this.api.get<StudentDetail>(`/admin/students/${this.openStudent.student.studentId}`));
    this.paintStudent();
    void this.loadList('students');
  };

  private paintStudent() {
    const d = this.openStudent;
    if (!d) return;
    const s = d.student;
    const endpoint = `/admin/students/${s.studentId}`;
    const guardians = d.guardians.length ? d.guardians.map(g => `<div class="timeline-item">
        <strong>${esc(g.fullName)}</strong> <small>${esc(g.relationship)}${g.isPrimary ? ' · Primary' : ''}${g.verified ? ' · Verified' : ''}</small>
        <p style="margin:5px 0 0">${esc(g.phone ?? '')}${g.phone && g.email ? ' · ' : ''}${esc(g.email ?? '')} <small>(prefers ${esc(g.preferredContactMethod)})</small></p>
        <p style="margin:5px 0 0">Consent: <span class="pill ${g.consentStatus === 'Granted' ? 'success' : g.consentStatus === 'Revoked' ? 'danger' : ''}">${esc(g.consentStatus)}</span>
        ${g.consents.filter(c => c.status === 'Granted').map(c => `<small>${esc(c.purposeCode)} v${esc(c.policyVersion)}</small>
          <button class="btn btn-ghost btn-sm" data-live-revoke="${esc(c.id)}">Revoke</button>`).join(' ')}</p>
        <div class="row" style="gap:8px;margin-top:8px">
          <button class="btn btn-sm" data-live-consent="${esc(g.id)}">Record consent</button>
          <button class="btn btn-sm" data-live-unlink="${esc(g.id)}">Unlink</button></div></div>`).join('')
      : '<p class="muted">No guardian linked yet.</p>';
    const passwordAction = s.status === 'InvitationPending'
      ? '<button class="btn" data-live-action="invite">Resend invitation</button>'
      : s.status === 'Active' ? '<button class="btn" data-live-action="reset">Send password reset</button>' : '';
    const statusAction = s.status === 'Suspended'
      ? '<button class="btn btn-primary" data-live-action="reactivate">Reactivate student</button>'
      : '<button class="btn btn-danger" data-live-action="suspend">Suspend student</button>';
    const layer = this.overlay(`<section class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-head"><div class="row space"><span class="eyebrow">Students · ${esc(s.studentCode)}</span>
        <button class="btn btn-ghost btn-icon" data-live-close aria-label="Close details">${ICON_CLOSE}</button></div>
        <h2 id="drawer-title" style="margin-top:14px">${esc(s.fullName)}</h2><p>Grade ${esc(s.grade)} · ${esc(s.medium)} medium</p>
        <div style="margin-top:12px">${pill(s.status)}</div></div>
      <div class="drawer-body">
        ${d.suspensionReason ? `<div class="notice warning"><strong>Suspended.</strong> ${esc(d.suspensionReason)}</div><div class="divider"></div>` : ''}
        <h3>Record information</h3>
        <dl class="detail-grid" style="margin:17px 0 0">
          <div><dt>Reference ID</dt><dd>${esc(s.studentCode)}</dd></div>
          <div><dt>Email</dt><dd>${esc(s.email ?? '—')}</dd></div>
          <div><dt>Stream</dt><dd>${esc(s.streamName)}</dd></div>
          <div><dt>Subjects</dt><dd>${esc(d.subjectDetails.map(x => x.name).join(', ') || '—')}</dd></div>
          <div><dt>School</dt><dd>${esc(s.school || '—')}</dd></div>
          <div><dt>District</dt><dd>${esc(s.district || '—')}</dd></div>
          <div><dt>Guardian linked</dt><dd>${s.guardianLinked ? 'Yes' : 'No'}</dd></div>
          <div><dt>Password</dt><dd>${d.passwordSet ? 'Set by student' : 'Invitation pending'}</dd></div>
          <div><dt>Registered</dt><dd>${esc(date(s.createdAtUtc))}</dd></div>
          <div><dt>Last updated</dt><dd>${esc(date(s.updatedAtUtc))}</dd></div>
        </dl>
        <div class="divider"></div>
        <h3>Learning &amp; payments</h3>
        <dl class="detail-grid" style="margin:17px 0 0">
          <div><dt>Enrollments</dt><dd>${d.enrollments.length}</dd></div>
          <div><dt>Orders</dt><dd>${d.payments.length}</dd></div>
          <div><dt>Pending refunds</dt><dd>${d.pendingRefunds}</dd></div>
          <div><dt>Open support cases</dt><dd>${d.openSupportCases}</dd></div>
          <div><dt>XACT attempts</dt><dd>${d.xact.attempts}</dd></div>
          <div><dt>XACT average</dt><dd>${d.xact.averageScore === null ? '—' : esc(d.xact.averageScore) + '%'}</dd></div>
        </dl>
        ${d.enrollments.length ? `<div class="timeline" style="margin-top:14px">${d.enrollments.map(e => `<div class="timeline-item"><strong>${esc(e.classTitle)}</strong>
          <small>${esc(e.batchName)} · ${esc(e.status)} · ${esc(date(e.enrolledAtUtc))}</small></div>`).join('')}</div>` : ''}
        <div class="divider"></div>
        <div class="row space"><h3>Parents &amp; guardians</h3><button class="btn btn-sm" data-live-action="guardian">${ICON_PLUS} Add guardian</button></div>
        <div class="timeline" style="margin-top:14px">${guardians}</div>
        <div class="divider"></div>
        <h3>Decision history</h3><div class="timeline" style="margin-top:18px">${timeline(d.history)}</div>
      </div>
      <div class="drawer-footer" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-live-action="edit">Edit details</button>${passwordAction}${statusAction}</div></section>`, 'drawer');
    if (!layer) return;
    this.wire(layer, '[data-live-action=edit]', () => void this.studentForm(d));
    this.wire(layer, '[data-live-action=suspend]', () => this.statusModal(s.fullName, s.studentCode, s.userId, 'Suspended', 'student', this.refreshStudent));
    this.wire(layer, '[data-live-action=reactivate]', () => this.statusModal(s.fullName, s.studentCode, s.userId, 'Active', 'student', this.refreshStudent));
    this.wire(layer, '[data-live-action=reset]', () => this.resetModal(s.fullName, s.email, endpoint, 'student', this.refreshStudent));
    this.wire(layer, '[data-live-action=invite]', () => void this.resendInvite(endpoint, this.refreshStudent));
    this.wire(layer, '[data-live-action=guardian]', () => this.guardianModal(d));
    this.wire(layer, '[data-live-consent]', el => this.consentModal(el.dataset['liveConsent']!));
    this.wire(layer, '[data-live-revoke]', el => this.revokeModal(el.dataset['liveRevoke']!));
    this.wire(layer, '[data-live-unlink]', el => this.unlinkModal(el.dataset['liveUnlink']!));
  }

  private async loadStreams(): Promise<Option[]> {
    this.streams ??= await firstValueFrom(this.api.get<Option[]>('/curriculum/streams'));
    return this.streams;
  }

  private async studentForm(existing: StudentDetail | null) {
    let streams: Option[];
    try { streams = await this.loadStreams(); } catch (error) { this.toast(this.message(error), 'danger'); return; }
    const s = existing?.student;
    const chosen = new Set(existing?.subjectDetails.map(x => x.id) ?? []);
    const body = `
      ${this.field('live-name', 'Full name <span style="color:#be123c">*</span>', this.input('live-name', s?.fullName ?? '', 'text', 'maxlength="200" required'))}
      ${existing ? '' : this.field('live-email', 'Email <span style="color:#be123c">*</span>', this.input('live-email', '', 'email', 'maxlength="256" required autocomplete="off"'),
        'The student receives a link to set their own password.')}
      <div class="row" style="gap:12px">
        ${this.field('live-grade', 'Grade', this.select('live-grade', [{ value: '12', label: 'Grade 12' }, { value: '13', label: 'Grade 13' }], String(s?.grade ?? 12)))}
        ${this.field('live-medium', 'Medium', this.select('live-medium', MEDIUMS.map(m => ({ value: m, label: m })), s?.medium ?? 'Tamil'))}
      </div>
      ${this.field('live-stream', 'Stream', this.select('live-stream', streams.map(x => ({ value: x.id, label: x.name })), s?.streamId ?? streams[0]?.id))}
      <div class="field"><label>Subjects</label><div data-live-subjects class="row" style="gap:12px;flex-wrap:wrap"><small class="muted">Loading…</small></div></div>
      <div class="row" style="gap:12px">
        ${this.field('live-school', 'School', this.input('live-school', s?.school ?? '', 'text', 'maxlength="200"'))}
        ${this.field('live-district', 'District', this.input('live-district', s?.district ?? '', 'text', 'maxlength="100"'))}
      </div>
      ${existing ? this.reasonField() : ''}`;
    const layer = this.modal(existing ? 'Edit student details' : 'Add student', existing ? `STUDENTS · ${s!.studentCode}` : 'NEW STUDENT', body,
      existing ? 'Save changes' : 'Create & send invitation', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        if (!v('live-name')) return 'Full name is required.';
        const payload = { fullName: v('live-name'), grade: Number(v('live-grade')), medium: v('live-medium'), streamId: v('live-stream'),
          school: v('live-school'), district: v('live-district'), subjectIds: LiveAdminService.chosenSubjects(form) };
        if (existing) {
          const reason = LiveAdminService.reason(form);
          if (!reason) return 'Enter a reason of 10–500 characters.';
          this.openStudent = await firstValueFrom(this.api.patch<StudentDetail>(`/admin/students/${existing.student.studentId}`, { ...payload, reason }));
          this.paintStudent();
          void this.loadList('students');
          this.toast('Student details updated.');
        } else {
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('live-email'))) return 'Enter a valid email address.';
          const result = await firstValueFrom(this.api.post<{ studentId: string; emailSent: boolean; message: string }>('/admin/students', { ...payload, email: v('live-email') }));
          this.toast(result.message, result.emailSent ? 'success' : 'danger');
          void this.loadList('students');
          void this.openStudentDetail(result.studentId);
        }
        return null;
      });
    const refreshSubjects = async () => {
      const box = layer?.querySelector('[data-live-subjects]');
      const form = layer?.querySelector('form');
      if (!box || !form) return;
      const stream = LiveAdminService.value(form, 'live-stream');
      try {
        const subjects = (await this.loadAllSubjects()).filter(x => x.streamIds.includes(stream));
        box.innerHTML = LiveAdminService.subjectBoxes(subjects, chosen);
      } catch { box.innerHTML = '<small class="muted">Subjects could not be loaded.</small>'; }
    };
    layer?.querySelectorAll('#live-stream').forEach(el => el.addEventListener('change', () => {
      layer.querySelectorAll<HTMLInputElement>('input[name=live-subject]:checked').forEach(c => chosen.add(c.value));
      void refreshSubjects();
    }));
    void refreshSubjects();
  }

  private guardianModal(d: StudentDetail) {
    this.modal('Add parent / guardian', `STUDENTS · ${d.student.studentCode}`, `
      ${this.field('live-gname', 'Full name <span style="color:#be123c">*</span>', this.input('live-gname', '', 'text', 'maxlength="200" required'))}
      ${this.field('live-rel', 'Relationship', this.select('live-rel', RELATIONSHIPS.map(r => ({ value: r, label: r })), 'Mother'))}
      <div class="row" style="gap:12px">
        ${this.field('live-phone', 'Phone', this.input('live-phone', '', 'tel', 'placeholder="+94 77 123 4567"'))}
        ${this.field('live-gemail', 'Email', this.input('live-gemail', '', 'email'))}
      </div>
      ${this.field('live-method', 'Preferred contact', this.select('live-method', [{ value: 'Phone', label: 'Phone' }, { value: 'Email', label: 'Email' }]))}
      <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" name="live-primary" ${d.guardians.length ? '' : 'checked'}> Primary contact</label>
      <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" name="live-verified"> Contact details verified</label>
      <small class="muted">Contact details are stored encrypted.</small>`, 'Link guardian', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        if (!v('live-gname')) return 'Full name is required.';
        if (!v('live-phone') && !v('live-gemail')) return 'Enter a phone number or email.';
        await firstValueFrom(this.api.post(`/admin/students/${d.student.studentId}/guardians`, {
          fullName: v('live-gname'), relationship: v('live-rel'), phone: v('live-phone') || null, email: v('live-gemail') || null,
          preferredContactMethod: v('live-method'), isPrimary: LiveAdminService.checked(form, 'live-primary'),
          verified: LiveAdminService.checked(form, 'live-verified'),
        }));
        this.toast('Guardian linked.');
        await this.refreshStudent();
        return null;
      });
  }

  private consentModal(guardianId: string) {
    this.modal('Record guardian consent', 'CONSENT', `
      ${this.field('live-purpose', 'Purpose', this.select('live-purpose', ['PlatformUse', 'LiveClasses', 'Communications', 'DataProcessing'].map(p => ({ value: p, label: p }))))}
      ${this.field('live-version', 'Policy version', this.input('live-version', '2026.1', 'text', 'maxlength="32"'))}
      ${this.field('live-capture', 'Captured by', this.select('live-capture', ['Paper', 'Phone', 'Online', 'Admin'].map(p => ({ value: p, label: p }))))}
      ${this.field('live-evidence', 'Evidence reference', this.input('live-evidence', '', 'text', 'maxlength="256" placeholder="e.g. signed form number"'))}`,
      'Record consent', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        if (!v('live-version')) return 'Policy version is required.';
        await firstValueFrom(this.api.post(`/admin/guardians/${guardianId}/consents`, {
          purposeCode: v('live-purpose'), policyVersion: v('live-version'), capturedByMethod: v('live-capture'), evidenceRef: v('live-evidence') || null,
        }));
        this.toast('Consent recorded.');
        await this.refreshStudent();
        return null;
      });
  }

  private revokeModal(consentId: string) {
    this.modal('Revoke consent', 'CONSENT', this.reasonField(), 'Revoke consent', true, async form => {
      const reason = LiveAdminService.reason(form);
      if (!reason) return 'Enter a reason of 10–500 characters.';
      await firstValueFrom(this.api.post(`/admin/consents/${consentId}/revoke`, { reason }));
      this.toast('Consent revoked.');
      await this.refreshStudent();
      return null;
    });
  }

  private unlinkModal(guardianId: string) {
    this.modal('Unlink guardian', 'CONFIRM DECISION', `<div class="notice warning">The contact is hidden from this student. Consent evidence is kept for the audit trail.</div>${this.reasonField()}`,
      'Unlink guardian', true, async form => {
        const reason = LiveAdminService.reason(form);
        if (!reason) return 'Enter a reason of 10–500 characters.';
        await firstValueFrom(this.api.delete(`/admin/guardians/${guardianId}?reason=${encodeURIComponent(reason)}`));
        this.toast('Guardian unlinked.');
        await this.refreshStudent();
        return null;
      });
  }

  // ----------------------------------------------------------------------------------------------- tutors

  private async openTutorDetail(tutorId: string) {
    this.overlay(`<section class="drawer" role="dialog" aria-modal="true"><div class="drawer-body"><p class="muted">Loading tutor…</p></div></section>`, 'drawer');
    try {
      this.openTutor = await firstValueFrom(this.api.get<TutorDetail>(`/admin/tutors/${tutorId}`));
      this.paintTutor();
    } catch (error) { this.drawerError(error, 'Tutors'); }
  }

  private readonly refreshTutor = async () => {
    if (!this.openTutor) return;
    this.openTutor = await firstValueFrom(this.api.get<TutorDetail>(`/admin/tutors/${this.openTutor.tutor.tutorId}`));
    this.paintTutor();
    void this.loadList('teachers');
  };

  private paintTutor() {
    const d = this.openTutor;
    if (!d) return;
    const t = d.tutor;
    const endpoint = `/admin/tutors/${t.tutorId}`;
    const verificationNote = t.verified ? '' : `<div class="notice warning"><strong>Not yet approved.</strong>
      ${t.status === 'InvitationPending' ? 'The tutor has not set a password yet.'
        : `Application stage: <strong>${esc(t.verificationStage)}</strong>.`}
      The tutor must upload NIC images and submit the application; approval happens in <strong>Tutor Verification</strong>
      (pre-check → interview → final review). Unapproved tutors cannot teach.</div><div class="divider"></div>`;
    const passwordAction = t.status === 'InvitationPending'
      ? '<button class="btn" data-live-action="invite">Resend invitation</button>'
      : t.status !== 'Suspended' ? '<button class="btn" data-live-action="reset">Send password reset</button>' : '';
    const publication = t.verified && t.status !== 'Suspended'
      ? `<button class="btn" data-live-action="publication">${t.publiclyListed ? 'Hide from search' : 'Show in search'}</button>` : '';
    const statusAction = t.status === 'Closed' ? ''
      : (t.status === 'Suspended'
        ? '<button class="btn btn-primary" data-live-action="reactivate">Reactivate tutor</button>'
        : '<button class="btn btn-danger" data-live-action="suspend">Suspend tutor</button>') +
        '<button class="btn btn-danger" data-live-action="close">Close account</button>';
    const layer = this.overlay(`<section class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-head"><div class="row space"><span class="eyebrow">Tutors · ${esc(t.tutorCode)}</span>
        <button class="btn btn-ghost btn-icon" data-live-close aria-label="Close details">${ICON_CLOSE}</button></div>
        <h2 id="drawer-title" style="margin-top:14px">${esc(t.fullName)}</h2>
        <p>${esc(t.subjects.join(', ') || 'No subjects yet')} · ${esc(t.teachingMedium || '—')} medium</p>
        <div style="margin-top:12px">${pill(t.status)}</div></div>
      <div class="drawer-body">
        ${d.suspensionReason ? `<div class="notice warning"><strong>Suspended.</strong> ${esc(d.suspensionReason)}</div><div class="divider"></div>` : ''}
        ${verificationNote}
        <h3>Record information</h3>
        <dl class="detail-grid" style="margin:17px 0 0">
          <div><dt>Reference ID</dt><dd>${esc(t.tutorCode)}</dd></div>
          <div><dt>Email</dt><dd>${esc(t.email ?? '—')}</dd></div>
          <div><dt>Phone</dt><dd>${esc(d.contactNumber || '—')}</dd></div>
          <div><dt>District / city</dt><dd>${esc(d.districtCity || '—')}</dd></div>
          <div><dt>NIC</dt><dd>${esc(d.nicMasked)} <small>(${esc(d.nicCheckStatus)})</small></dd></div>
          <div><dt>Possible NIC duplicate</dt><dd>${d.possibleNicDuplicate ? '<span class="pill danger">Yes – review</span>' : 'No'}</dd></div>
          <div><dt>Occupation</dt><dd>${esc(d.currentOccupation || '—')}</dd></div>
          <div><dt>Experience</dt><dd>${d.experienceMonths === null ? '—' : esc(Math.floor(d.experienceMonths / 12)) + ' years'}</dd></div>
          <div><dt>Verified</dt><dd>${t.verified ? 'Yes' : 'No'}</dd></div>
          <div><dt>Public search</dt><dd>${t.publiclyListed ? 'Visible' : 'Hidden'}</dd></div>
          <div><dt>Students</dt><dd>${esc(t.students)}</dd></div>
          <div><dt>Joined</dt><dd>${esc(date(t.joinedAtUtc))}</dd></div>
        </dl>
        <div class="divider"></div>
        <h3>Classes &amp; demos</h3>
        ${d.classList.length ? `<div class="timeline" style="margin-top:14px">${d.classList.map(c => `<div class="timeline-item"><strong>${esc(c.title)}</strong>
          <small>${esc(c.status)} · ${esc(c.batches)} batches · ${esc(c.activeStudents)} active students</small></div>`).join('')}</div>`
          : '<p class="muted">No classes yet.</p>'}
        <p style="margin-top:10px"><small>Demo videos: ${esc(d.demosApproved)} approved · ${esc(d.demosPending)} awaiting moderation</small></p>
        <div class="divider"></div>
        <h3>Earnings &amp; payouts</h3>
        <dl class="detail-grid" style="margin:17px 0 0">
          <div><dt>Net earnings</dt><dd>${esc(money(d.earnings.netAmount))}</dd></div>
          <div><dt>Eligible for payout</dt><dd>${esc(money(d.earnings.eligibleNetAmount))}</dd></div>
          <div><dt>Paid out</dt><dd>${esc(money(d.earnings.paidOutAmount))}</dd></div>
          <div><dt>Available balance</dt><dd>${esc(money(d.earnings.availableBalance))}</dd></div>
          <div><dt>Hours delivered</dt><dd>${esc(d.earnings.completedHours)}</dd></div>
        </dl>
        <div class="divider"></div>
        <h3>Decision history</h3><div class="timeline" style="margin-top:18px">${timeline(d.history)}</div>
      </div>
      <div class="drawer-footer" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-live-action="edit">Edit details</button>${passwordAction}${publication}${statusAction}</div></section>`, 'drawer');
    if (!layer) return;
    this.wire(layer, '[data-live-action=edit]', () => void this.tutorForm(d));
    this.wire(layer, '[data-live-action=suspend]', () => this.statusModal(t.fullName, t.tutorCode, t.userId, 'Suspended', 'tutor', this.refreshTutor));
    this.wire(layer, '[data-live-action=reactivate]', () => this.statusModal(t.fullName, t.tutorCode, t.userId, 'Active', 'tutor', this.refreshTutor));
    this.wire(layer, '[data-live-action=reset]', () => this.resetModal(t.fullName, t.email, endpoint, 'tutor', this.refreshTutor));
    this.wire(layer, '[data-live-action=invite]', () => void this.resendInvite(endpoint, this.refreshTutor));
    this.wire(layer, '[data-live-action=publication]', () => this.publicationModal(d));
    this.wire(layer, '[data-live-action=close]', () => this.closeTutorModal(d));
  }

  private publicationModal(d: TutorDetail) {
    const show = !d.tutor.publiclyListed;
    this.modal(show ? 'Show tutor in search' : 'Hide tutor from search', 'CONFIRM DECISION',
      `<p><strong>${esc(d.tutor.fullName)}</strong> · ${esc(d.tutor.tutorCode)}</p>
       <div class="notice warning">${show ? 'The tutor profile and published classes become visible to students again.'
         : 'The tutor profile and classes disappear from public search. Enrolled students keep their access.'}</div>${this.reasonField()}`,
      'Confirm decision', !show, async form => {
        const reason = LiveAdminService.reason(form);
        if (!reason) return 'Enter a reason of 10–500 characters.';
        await firstValueFrom(this.api.patch(`/admin/teachers/${d.tutor.tutorId}/publication`, { isPubliclyListed: show, reason }));
        this.toast(show ? 'Tutor is visible in search.' : 'Tutor hidden from search.');
        await this.refreshTutor();
        return null;
      });
  }

  /** Active A/L subjects with their streams (admin catalogue; independent of syllabus data). */
  private async loadAllSubjects(): Promise<CatalogSubject[]> {
    this.allSubjects ??= await firstValueFrom(this.api.get<CatalogSubject[]>('/admin/catalog/subjects'));
    return this.allSubjects;
  }

  private async tutorForm(existing: TutorDetail | null) {
    let subjects: Option[];
    try { subjects = await this.loadAllSubjects(); } catch (error) { this.toast(this.message(error), 'danger'); return; }
    const t = existing?.tutor;
    const chosen = new Set(existing?.subjectDetails.map(x => x.id) ?? []);
    const identityLocked = !!t?.verified;
    const body = `
      ${existing ? '' : `<div class="notice warning" style="margin-bottom:14px">The tutor is <strong>not approved automatically</strong>. They receive an email
        to set a password, upload NIC images and submit the application, which then goes through Tutor Verification
        (pre-check, interview, final review).</div>`}
      ${this.field('live-name', 'Full name <span style="color:#be123c">*</span>', this.input('live-name', t?.fullName ?? '', 'text', 'maxlength="200" required'))}
      ${existing ? '' : this.field('live-email', 'Email <span style="color:#be123c">*</span>', this.input('live-email', '', 'email', 'maxlength="256" required autocomplete="off"'))}
      ${identityLocked ? '<p class="muted"><small>NIC and date of birth are locked after verification.</small></p>' : `<div class="row" style="gap:12px">
        ${this.field('live-nic', `NIC number${existing ? '' : ' <span style="color:#be123c">*</span>'}`, this.input('live-nic', '', 'text',
          `maxlength="20" autocomplete="off" placeholder="${existing ? 'Leave blank to keep ' + esc(existing.nicMasked) : '199012345678 or 901234567V'}"`))}
        ${this.field('live-dob', `Date of birth${existing ? '' : ' <span style="color:#be123c">*</span>'}`, this.input('live-dob', '', 'date'))}
      </div>`}
      <div class="row" style="gap:12px">
        ${this.field('live-phone', 'Phone <span style="color:#be123c">*</span>', this.input('live-phone', existing?.contactNumber ?? '', 'tel', 'placeholder="+94 77 123 4567"'))}
        ${this.field('live-district', 'District / city <span style="color:#be123c">*</span>', this.input('live-district', existing?.districtCity ?? '', 'text', 'maxlength="100"'))}
      </div>
      <div class="row" style="gap:12px">
        ${this.field('live-medium', 'Teaching medium', this.select('live-medium', MEDIUMS.map(m => ({ value: m, label: m })), t?.teachingMedium || 'Tamil'))}
        ${this.field('live-exp', 'Experience (years)', this.input('live-exp', existing?.experienceMonths != null ? String(Math.floor(existing.experienceMonths / 12)) : '', 'number', 'min="0" max="60"'))}
      </div>
      <div class="field"><label>Subjects</label><div class="row" style="gap:12px;flex-wrap:wrap">${LiveAdminService.subjectBoxes(subjects, chosen)}</div></div>
      ${this.field('live-occupation', 'Current occupation', this.input('live-occupation', existing?.currentOccupation ?? '', 'text', 'maxlength="200"'))}
      ${this.field('live-headline', 'Headline', this.input('live-headline', existing?.headline ?? '', 'text', 'maxlength="200" placeholder="e.g. A/L Chemistry teacher"'))}
      ${existing ? this.reasonField() : ''}`;
    this.modal(existing ? 'Edit tutor details' : 'Add tutor', existing ? `TUTORS · ${t!.tutorCode}` : 'NEW TUTOR', body,
      existing ? 'Save changes' : 'Create & send invitation', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        if (!v('live-name') || !v('live-phone') || !v('live-district')) return 'Full name, phone and district/city are required.';
        const exp = v('live-exp');
        const common = { fullName: v('live-name'), contactNumber: v('live-phone'), districtCity: v('live-district'),
          teachingMedium: v('live-medium'), subjectIds: LiveAdminService.chosenSubjects(form),
          currentOccupation: v('live-occupation'), experienceYears: exp === '' ? null : Number(exp), headline: v('live-headline') };
        if (existing) {
          const reason = LiveAdminService.reason(form);
          if (!reason) return 'Enter a reason of 10–500 characters.';
          this.openTutor = await firstValueFrom(this.api.patch<TutorDetail>(`/admin/tutors/${existing.tutor.tutorId}`, {
            ...common, nicNumber: v('live-nic') || null, dateOfBirth: v('live-dob') || null, reason }));
          this.paintTutor();
          void this.loadList('teachers');
          this.toast('Tutor details updated.');
        } else {
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('live-email'))) return 'Enter a valid email address.';
          if (!v('live-nic') || !v('live-dob')) return 'NIC number and date of birth are required.';
          const result = await firstValueFrom(this.api.post<{ tutorId: string; emailSent: boolean; message: string; nicCheckStatus: string; possibleNicDuplicate: boolean }>(
            '/admin/tutors', { ...common, email: v('live-email'), nicNumber: v('live-nic'), dateOfBirth: v('live-dob') }));
          this.toast(result.message, result.emailSent ? 'success' : 'danger');
          if (result.possibleNicDuplicate || result.nicCheckStatus !== 'Matched')
            this.toast(`NIC check: ${result.nicCheckStatus}${result.possibleNicDuplicate ? ' · possible duplicate NIC' : ''}. Review before approval.`, 'danger');
          void this.loadList('teachers');
          void this.openTutorDetail(result.tutorId);
        }
        return null;
      });
  }

  // ----------------------------------------------------------------------------------------------- tutor verification

  private review: { tutor: TutorDetail; application: ApplicationDetail | null; interviews: StaffInterview[];
    finals: FinalReview[] } | null = null;

  private async openReview(tutorId: string) {
    this.overlay(`<section class="drawer" role="dialog" aria-modal="true"><div class="drawer-body"><p class="muted">Loading application…</p></div></section>`, 'drawer');
    try { await this.loadReview(tutorId); this.paintReview(); }
    catch (error) { this.drawerError(error, 'Tutor verification'); }
  }

  private async loadReview(tutorId: string) {
    const optional = <T>(path: string, fallback: T) => firstValueFrom(this.api.get<T>(path)).catch(() => fallback);
    const tutor = await firstValueFrom(this.api.get<TutorDetail>(`/admin/tutors/${tutorId}`));
    const base = `/admin/teacher-applications/${tutorId}`;
    // Stage-specific endpoints return 404 outside their stage; treat that as "nothing yet".
    const [application, interviews, finals] = await Promise.all([
      optional<ApplicationDetail | null>(base, null), optional<StaffInterview[]>(`${base}/interviews`, []),
      optional<FinalReview[]>(`${base}/final-reviews`, [])]);
    this.review = { tutor, application, interviews, finals };
  }

  private readonly refreshReview = async () => {
    if (!this.review) return;
    await this.loadReview(this.review.tutor.tutor.tutorId);
    this.paintReview();
    void this.loadList('teacher-applications');
  };

  private paintReview() {
    const r = this.review;
    if (!r) return;
    const t = r.tutor.tutor;
    const a = r.application;
    const stage = a?.stage ?? t.verificationStage;
    const hr = this.roles.includes('HR');
    const scheduled = r.interviews.find(i => i.result === 'Scheduled');
    const waiting = ['Incomplete', 'Draft', 'MoreInformation', 'FinalMoreInformation', 'Reopened'].includes(stage);
    const interviewStage = ['Prechecked', 'InterviewMoreInformation', 'InterviewScheduled'].includes(stage);
    const actions: string[] = [];
    if (stage === 'Submitted')
      actions.push('<button class="btn" data-review="precheck-more">Request more information</button>',
        '<button class="btn btn-primary" data-review="precheck-ok">Approve pre-check</button>');
    if (interviewStage && hr)
      actions.push(`<button class="btn${scheduled ? '' : ' btn-primary'}" data-review="schedule">${scheduled ? 'Reschedule interview' : 'Schedule interview'}</button>`);
    if (stage === 'InterviewScheduled' && scheduled && hr)
      actions.push('<button class="btn btn-primary" data-review="outcome">Record interview outcome</button>');
    if (stage === 'InterviewPassed')
      actions.push('<button class="btn" data-review="final-more">Request more information</button>',
        '<button class="btn btn-danger" data-review="final-reject">Reject</button>',
        '<button class="btn btn-primary" data-review="final-approve">Approve tutor</button>');
    if (stage === 'InterviewFailed')
      actions.push('<button class="btn" data-review="final-more">Request more information</button>',
        '<button class="btn btn-danger" data-review="final-reject">Reject</button>');
    if (stage === 'Rejected') actions.push('<button class="btn btn-primary" data-review="reopen">Reopen application</button>');
    const guidance = waiting
      ? `<div class="notice warning"><strong>Waiting for the tutor.</strong> ${a?.informationRequest ? 'Requested: ' + esc(a.informationRequest) + '. ' : ''}
          The tutor must complete the application (NIC front, NIC back, face photo) and submit it before review can continue.</div>`
      : interviewStage && !hr
        ? '<div class="notice warning"><strong>HR interview step.</strong> An HR interviewer schedules the Google Meet interview and records the outcome.</div>'
        : '';
    const images = a?.images.length ? `<div class="row" style="gap:12px;flex-wrap:wrap;margin-top:12px">${a.images.map(i => `
        <figure style="margin:0;text-align:center"><img data-review-img="${esc(i.documentId)}" alt="${esc(i.slot)}"
          style="width:180px;height:115px;object-fit:cover;border-radius:10px;border:1px solid #dbe3f4;background:#f3f6fc">
        <figcaption><small>${esc(i.slot.replace('Application_', '').replace('_', ' '))}</small></figcaption></figure>`).join('')}</div>`
      : '<p class="muted">No identity images uploaded yet.</p>';
    const steps = [
      ...(a?.history ?? []).map(h => ({ at: h.reviewedAtUtc, title: `Pre-check: ${h.decision}`, text: h.reason })),
      ...r.interviews.map(i => ({ at: i.resultAtUtc ?? i.createdAtUtc,
        title: i.result === 'Scheduled' ? `Interview scheduled for ${dateTime(i.scheduledAtUtc)}` : `Interview: ${i.result}`,
        text: i.result === 'Scheduled' ? i.meetLink : i.reason })),
      ...r.finals.map(f => ({ at: f.reviewedAtUtc, title: `Final review: ${f.decision}`, text: f.reason })),
    ].sort((x, y) => y.at.localeCompare(x.at));
    const layer = this.overlay(`<section class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-head"><div class="row space"><span class="eyebrow">Tutor verification · ${esc(t.tutorCode)}</span>
        <button class="btn btn-ghost btn-icon" data-live-close aria-label="Close details">${ICON_CLOSE}</button></div>
        <h2 id="drawer-title" style="margin-top:14px">${esc(t.fullName)}</h2>
        <p>${esc(t.subjects.join(', ') || 'No subjects yet')} · ${esc(t.teachingMedium || '—')} medium</p>
        <div style="margin-top:12px">${stagePill(stage)}</div></div>
      <div class="drawer-body">${guidance ? guidance + '<div class="divider"></div>' : ''}
        <h3>Applicant</h3>
        <dl class="detail-grid" style="margin:17px 0 0">
          <div><dt>Email</dt><dd>${esc(t.email ?? '—')}</dd></div>
          <div><dt>Phone</dt><dd>${esc(r.tutor.contactNumber || '—')}</dd></div>
          <div><dt>NIC</dt><dd>${esc(a?.nicNumber ?? r.tutor.nicMasked)}</dd></div>
          <div><dt>Date of birth</dt><dd>${esc(a?.dateOfBirth ?? '—')}</dd></div>
          <div><dt>NIC check</dt><dd><span class="pill ${r.tutor.nicCheckStatus === 'Matched' ? 'success' : 'danger'}">${esc(r.tutor.nicCheckStatus)}</span></dd></div>
          <div><dt>Possible NIC duplicate</dt><dd>${r.tutor.possibleNicDuplicate ? '<span class="pill danger">Yes – check</span>' : 'No'}</dd></div>
          <div><dt>District / city</dt><dd>${esc(r.tutor.districtCity || '—')}</dd></div>
          <div><dt>Occupation</dt><dd>${esc(r.tutor.currentOccupation || '—')}</dd></div>
          <div><dt>Experience</dt><dd>${r.tutor.experienceMonths === null ? '—' : esc(Math.floor(r.tutor.experienceMonths / 12)) + ' years'}</dd></div>
          <div><dt>Submitted</dt><dd>${esc(date(r.tutor.applicationSubmittedAtUtc))}</dd></div>
        </dl>
        <div class="divider"></div>
        <h3>Identity evidence</h3>${images}
        <div class="divider"></div>
        <h3>Review history</h3><div class="timeline" style="margin-top:18px">${steps.length ? steps.map(x => `<div class="timeline-item">
          <strong>${esc(x.title)}</strong><small>${esc(dateTime(x.at))}</small><p style="margin:5px 0 0">${esc(x.text)}</p></div>`).join('')
          : '<div class="timeline-item"><strong>No review decisions yet.</strong></div>'}</div>
      </div>
      <div class="drawer-footer" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
        ${actions.join('') || '<small class="muted">No admin action is available at this stage.</small>'}</div></section>`, 'drawer');
    if (!layer) return;
    layer.querySelectorAll<HTMLImageElement>('[data-review-img]').forEach(img => void this.loadImage(img, t.tutorId, img.dataset['reviewImg']!));
    const base = `/admin/teacher-applications/${t.tutorId}`;
    const decide = (title: string, path: string, decision: string, confirm: string, danger: boolean, done: string) =>
      this.modal(title, 'CONFIRM DECISION', `<p><strong>${esc(t.fullName)}</strong> · ${esc(t.tutorCode)}</p>${this.reasonField()}`,
        confirm, danger, async form => {
          const reason = LiveAdminService.reason(form);
          if (!reason) return 'Enter a reason of 10–500 characters.';
          await firstValueFrom(this.api.post(path, { decision, reason }));
          this.toast(done);
          await this.refreshReview();
          return null;
        });
    this.wire(layer, '[data-review=precheck-ok]', () => decide('Approve pre-check', `${base}/precheck`, 'Prechecked',
      'Confirm decision', false, 'Pre-check approved. Next step: HR interview.'));
    this.wire(layer, '[data-review=precheck-more]', () => decide('Request more information', `${base}/precheck`, 'MoreInformation',
      'Send request', false, 'More information requested from the tutor.'));
    this.wire(layer, '[data-review=final-approve]', () => decide('Approve tutor', `${base}/final-review`, 'Approve',
      'Approve tutor', false, 'Tutor approved. They can now create classes.'));
    this.wire(layer, '[data-review=final-reject]', () => decide('Reject application', `${base}/final-review`, 'Reject',
      'Reject', true, 'Application rejected.'));
    this.wire(layer, '[data-review=final-more]', () => decide('Request more information', `${base}/final-review`, 'MoreInformation',
      'Send request', false, 'More information requested from the tutor.'));
    this.wire(layer, '[data-review=reopen]', () => decide('Reopen application', `${base}/final-review`, 'Reopen',
      'Reopen', false, 'Application reopened for the tutor.'));
    this.wire(layer, '[data-review=schedule]', () => this.scheduleModal(t));
    if (scheduled) this.wire(layer, '[data-review=outcome]', () => this.outcomeModal(t, scheduled));
  }

  private async loadImage(img: HTMLImageElement, tutorId: string, documentId: string) {
    try {
      const blob = await firstValueFrom(this.http.get(`${this.apiBase}/admin/teacher-applications/${tutorId}/images/${documentId}`,
        { responseType: 'blob' }));
      img.src = URL.createObjectURL(blob);
    } catch { img.alt = 'Image unavailable'; }
  }

  private scheduleModal(t: TutorRow) {
    const local = new Date(Date.now() + 86_400_000);
    local.setMinutes(0, 0, 0);
    const value = new Date(local.getTime() - local.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    this.modal('Schedule interview', 'HR INTERVIEW', `<p><strong>${esc(t.fullName)}</strong> · ${esc(t.tutorCode)}</p>
      ${this.field('live-when', 'Date &amp; time (your local time)', this.input('live-when', value, 'datetime-local'))}
      ${this.field('live-meet', 'Google Meet link', this.input('live-meet', '', 'url', 'placeholder="https://meet.google.com/abc-defg-hij"'),
        'The tutor receives the appointment by email.')}`, 'Schedule interview', false, async form => {
        const when = LiveAdminService.value(form, 'live-when');
        const meet = LiveAdminService.value(form, 'live-meet');
        if (!when) return 'Choose a date and time.';
        if (!/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(meet))
          return 'Use a Google Meet link like https://meet.google.com/abc-defg-hij';
        await firstValueFrom(this.api.post(`/hr/teacher-applications/${t.tutorId}/interviews`,
          { scheduledAtUtc: new Date(when).toISOString(), meetLink: meet }));
        this.toast('Interview scheduled and emailed to the tutor.');
        await this.refreshReview();
        return null;
      });
  }

  private outcomeModal(t: TutorRow, interview: StaffInterview) {
    this.modal('Record interview outcome', 'HR INTERVIEW', `<p><strong>${esc(t.fullName)}</strong> · interview on ${esc(dateTime(interview.scheduledAtUtc))}</p>
      ${this.field('live-outcome', 'Outcome', this.select('live-outcome', [{ value: 'Passed', label: 'Passed' },
        { value: 'Failed', label: 'Failed' }, { value: 'MoreInformation', label: 'More information needed' }]))}
      ${this.reasonField()}`, 'Save outcome', false, async form => {
        const reason = LiveAdminService.reason(form);
        if (!reason) return 'Enter a reason of 10–500 characters.';
        await firstValueFrom(this.api.post(`/hr/teacher-applications/${t.tutorId}/interviews/${interview.id}/outcome`,
          { outcome: LiveAdminService.value(form, 'live-outcome'), reason }));
        this.toast('Interview outcome recorded.');
        await this.refreshReview();
        return null;
      });
  }

  // =============================================================================================== operations screens

  private readonly opsPages: Record<string, ListPage> = {
    refunds: {
      endpoint: '/admin/refunds', exportName: 'refunds', sortable: false,
      description: 'Refund requests, decisions and manual refund records · live data',
      searchPlaceholder: 'Search students, classes, reasons, references...',
      statuses: [{ value: '', label: 'All statuses' }, { value: 'Requested', label: 'Requested' },
        { value: 'InformationRequested', label: 'Waiting on student' }, { value: 'Approved', label: 'Approved · to refund' },
        { value: 'Processed', label: 'Refunded' }, { value: 'Rejected', label: 'Rejected' }],
      cards: (s: { total: number; requested: number; approved: number; processed: number; rejected: number; openAmount: number; informationRequested: number } | null) => [
        ['Refund requests', s?.total ?? '…', `${s?.processed ?? 0} refunded · ${s?.rejected ?? 0} rejected`],
        ['Needs attention', s ? s.requested + s.approved : '…', `${s?.requested ?? 0} to decide · ${s?.approved ?? 0} to pay out · ${s?.informationRequested ?? 0} waiting on student`],
        ['Open amount', s ? money(s.openAmount) : '…', 'Requested or approved, not yet refunded']],
      row: (r: RefundRow) => `<tr><td><strong>${esc(r.studentName)}</strong><small>${esc(shortId('RF', r.id))}</small></td>
        <td>${esc(r.classTitle)} · ${esc(money(r.amount))}<small>${esc(r.reason)}</small></td>
        <td>${opsPill(r.status, REFUND_STATUS)}</td><td>${esc(date(r.createdAtUtc))}</td><td>${viewButton('', r.id)}</td></tr>`,
      id: (r: RefundRow) => r.id,
      open: id => void this.openRefund(id),
      csv: { headers: ['Refund ID', 'Student', 'Class', 'Amount', 'Paid amount', 'Reason', 'Status', 'Requested', 'Reviewed', 'Refunded', 'External reference'],
        row: (r: RefundRow) => [r.id, r.studentName, r.classTitle, r.amount, r.paidAmount, r.reason, r.status, r.createdAtUtc,
          r.reviewedAtUtc ?? '', r.processedAtUtc ?? '', r.externalReference ?? ''] },
    },
    support: {
      endpoint: '/admin/support/cases', exportName: 'support-cases', sortable: false, addLabel: 'New case',
      add: () => this.newCaseModal(),
      description: 'Help requests, complaints and safeguarding reports · live data',
      searchPlaceholder: 'Search subjects or reporters...',
      statuses: [{ value: '', label: 'All statuses' }, { value: 'Open', label: 'Open' }, { value: 'UnderReview', label: 'Under review' },
        { value: 'Escalated', label: 'Escalated' }, { value: 'Resolved', label: 'Resolved' }, { value: 'Closed', label: 'Closed' }],
      cards: (s: { total: number; open: number; underReview: number; escalated: number; closed: number; safeguardingOpen: number } | null) => [
        ['Total cases', s?.total ?? '…', `${s?.closed ?? 0} resolved or closed`],
        ['Needs attention', s ? s.open + s.underReview + s.escalated : '…', `${s?.escalated ?? 0} escalated · ${s?.open ?? 0} unassigned/open`],
        ['Open safeguarding', s?.safeguardingOpen ?? '…', 'Confidential – restricted to admins']],
      row: (c: CaseRow) => `<tr><td><strong>${esc(c.subject)}</strong><small>${esc(shortId('SC', c.id))}</small></td>
        <td>${esc(CASE_TYPE[c.caseType] ?? c.caseType)} · ${esc(c.priority)} priority<small>Reported by ${esc(c.reporterName)}${c.assignedAdminId ? '' : ' · unassigned'}</small></td>
        <td>${opsPill(c.status, CASE_STATUS)}</td><td>${esc(date(c.updatedAtUtc ?? c.createdAtUtc))}</td><td>${viewButton('', c.id)}</td></tr>`,
      id: (c: CaseRow) => c.id,
      open: id => void this.openCase(id),
      csv: { headers: ['Case ID', 'Type', 'Priority', 'Status', 'Subject', 'Reporter', 'Assigned', 'Created', 'Updated'],
        row: (c: CaseRow) => [c.id, c.caseType, c.priority, c.status, c.subject, c.reporterName, c.assignedAdminId ? 'Yes' : 'No',
          c.createdAtUtc, c.updatedAtUtc ?? ''] },
    },
    content: {
      endpoint: '/admin/community/reports', exportName: 'content-reports', sortable: false,
      description: 'Reported community posts and comments · live data',
      searchPlaceholder: 'Search reasons, reporters, content...',
      statuses: [{ value: '', label: 'All reports' }, { value: 'Pending', label: 'Pending review' },
        { value: 'Actioned', label: 'Content removed' }, { value: 'Dismissed', label: 'Dismissed' }],
      cards: (s: { total: number; pending: number; actioned: number; dismissed: number; flaggedContent: number } | null) => [
        ['Reports', s?.total ?? '…', `${s?.actioned ?? 0} actioned · ${s?.dismissed ?? 0} dismissed`],
        ['Pending review', s?.pending ?? '…', 'Reports waiting for a moderator'],
        ['Auto-flagged content', s?.flaggedContent ?? '…', 'Posts/comments with 3+ reports']],
      row: (r: ReportRow) => `<tr><td><strong>${esc(r.contentPreview)}</strong><small>${esc(r.postId ? 'Post' : 'Comment')} · ${esc(shortId('CR', r.id))}</small></td>
        <td>${esc(r.reason)}<small>Reported by ${esc(r.reportedBy)} · content ${esc(r.contentStatus.toLowerCase())}</small></td>
        <td>${opsPill(r.status, REPORT_STATUS)}</td><td>${esc(date(r.createdAtUtc))}</td><td>${viewButton('', r.id)}</td></tr>`,
      id: (r: ReportRow) => r.id,
      open: id => this.openReport(id),
      csv: { headers: ['Report ID', 'Content type', 'Content', 'Content status', 'Reason', 'Reported by', 'Report status', 'Reported'],
        row: (r: ReportRow) => [r.id, r.postId ? 'Post' : 'Comment', r.contentPreview, r.contentStatus, r.reason, r.reportedBy, r.status, r.createdAtUtc] },
    },
    audit: {
      endpoint: '/admin/audit-logs', exportName: 'audit-logs', sortable: false,
      description: 'Every admin decision and sensitive change, newest first · live data',
      searchPlaceholder: 'Search actions, descriptions, IDs, people...',
      statuses: [{ value: '', label: 'All record types' }, ...['User', 'StudentProfile', 'TeacherProfile', 'ClassOffering', 'LiveSession',
        'Refund', 'Payment', 'TeacherPayout', 'PricingPolicy', 'SupportCase', 'DemoVideo', 'ForumPost', 'ForumComment']
        .map(t => ({ value: t, label: t.replace(/([a-z])([A-Z])/g, '$1 $2') }))],
      cards: (s: { total: number; last24Hours: number; last7Days: number; actors: number } | null) => [
        ['Audit entries', s?.total ?? '…', 'Append-only history'],
        ['Last 24 hours', s?.last24Hours ?? '…', `${s?.last7Days ?? 0} in the last 7 days`],
        ['People acting', s?.actors ?? '…', 'Distinct admins/users recorded']],
      row: (a: AuditRow) => `<tr><td><strong>${esc(spaced(a.actionType))}</strong><small>${esc(a.actorName ?? 'System')}</small></td>
        <td>${esc(a.description)}<small>${esc(spaced(a.entityType))} · ${esc(a.entityId.slice(0, 13))}</small></td>
        <td><span class="pill">${esc(spaced(a.entityType))}</span></td><td>${esc(dateTime(a.createdAtUtc))}</td><td>${viewButton('', a.id)}</td></tr>`,
      id: (a: AuditRow) => a.id,
      open: id => this.openAudit(id),
      csv: { headers: ['When (UTC)', 'Action', 'Record type', 'Record ID', 'Description', 'Actor'],
        row: (a: AuditRow) => [a.createdAtUtc, a.actionType, a.entityType, a.entityId, a.description, a.actorName ?? 'System'] },
    },
    guardians: {
      endpoint: '/admin/guardians', exportName: 'guardians', sortable: false,
      description: 'Parent and guardian contacts with consent records · live data',
      searchPlaceholder: 'Search by student name or ID...',
      statuses: [{ value: '', label: 'All consent states' }, { value: 'Granted', label: 'Consent granted' },
        { value: 'NotRecorded', label: 'Consent not recorded' }, { value: 'Revoked', label: 'Consent revoked' }],
      cards: (s: { total: number; consentGranted: number; consentRevoked: number; consentNotRecorded: number; unverified: number; studentsCovered: number } | null) => [
        ['Guardian contacts', s?.total ?? '…', `${s?.studentsCovered ?? 0} students covered`],
        ['Needs attention', s ? s.consentNotRecorded + s.unverified : '…', `${s?.consentNotRecorded ?? 0} without consent · ${s?.unverified ?? 0} unverified`],
        ['Consent granted', s?.consentGranted ?? '…', `${s?.consentRevoked ?? 0} revoked`]],
      row: (g: GuardianRow) => `<tr><td><strong>${esc(g.fullName)}</strong><small>${esc(g.relationship)}${g.isPrimary ? ' · primary' : ''}${g.verified ? ' · verified' : ''}</small></td>
        <td>${esc(g.studentName)} · ${esc(g.studentCode)}<small>${esc([g.phone, g.email].filter(Boolean).join(' · '))}</small></td>
        <td>${opsPill(g.consentStatus, CONSENT_STATUS)}${g.suspendedAtUtc ? ' <span class="pill danger">Suspended</span>' : ''}</td><td>${esc(date(g.createdAtUtc))}</td>
        <td>${viewButton('', g.id)}</td></tr>`,
      id: (g: GuardianRow) => g.id,
      open: id => this.openGuardian(id),
      csv: { headers: ['Guardian', 'Relationship', 'Phone', 'Email', 'Primary', 'Verified', 'Consent', 'Student', 'Student ID'],
        row: (g: GuardianRow) => [g.fullName, g.relationship, g.phone ?? '', g.email ?? '', g.isPrimary ? 'Yes' : 'No', g.verified ? 'Yes' : 'No',
          g.consentStatus, g.studentName, g.studentCode] },
    },
    payments: {
      endpoint: '/admin/payments', exportName: 'payments', sortable: false,
      description: 'Gateway payments and verification status · live data',
      searchPlaceholder: 'Search students, classes, transaction IDs...',
      statuses: [{ value: '', label: 'All statuses' }, { value: 'Completed', label: 'Settled' }, { value: 'Pending', label: 'Pending' },
        { value: 'Failed', label: 'Failed' }, { value: 'Refunded', label: 'Refunded' }, { value: 'Flagged', label: 'Flagged for review' },
        { value: 'Unreconciled', label: 'Settled · not reconciled' }],
      cards: (s: { total: number; completed: number; pending: number; failed: number; refunded: number; completedAmount: number; flagged: number; unreconciled: number } | null) => [
        ['Payments', s?.total ?? '…', `${s?.refunded ?? 0} refunded · ${s?.unreconciled ?? 0} not reconciled`],
        ['Needs attention', s ? s.pending + s.failed + s.flagged : '…', `${s?.flagged ?? 0} flagged · ${s?.pending ?? 0} pending · ${s?.failed ?? 0} failed`],
        ['Settled', s ? money(s.completedAmount) : '…', `${s?.completed ?? 0} verified payments`]],
      row: (p: PaymentRow) => `<tr><td><strong>${esc(p.studentName)}</strong><small>${esc(shortId('PY', p.id))}</small></td>
        <td>${esc(p.classTitle)} · ${esc(p.batchName)}<small>${esc(money(p.amount))} via ${esc(p.provider)}</small></td>
        <td>${opsPill(p.status, PAYMENT_STATUS)}${p.flaggedAtUtc ? ' <span class="pill danger">Flagged</span>' : p.reconciledAtUtc ? ' <span class="pill">Reconciled</span>' : ''}</td>
        <td>${esc(date(p.verifiedAtUtc ?? p.createdAtUtc))}</td><td>${viewButton('', p.id)}</td></tr>`,
      id: (p: PaymentRow) => p.id,
      open: id => void this.openPayment(id),
      csv: { headers: ['Payment ID', 'Order ID', 'Student', 'Class', 'Batch', 'Amount', 'Currency', 'Provider', 'Status', 'Created', 'Verified'],
        row: (p: PaymentRow) => [p.id, p.orderId, p.studentName, p.classTitle, p.batchName, p.amount, p.currency, p.provider, p.status,
          p.createdAtUtc, p.verifiedAtUtc ?? ''] },
    },
    payouts: {
      endpoint: '/admin/payouts', exportName: 'payouts', sortable: false, addLabel: 'Record payout',
      add: () => void this.payoutModal(),
      description: 'Manual bank payouts against tutors’ eligible earnings · live data',
      searchPlaceholder: 'Search tutors, tutor IDs, bank references...',
      statuses: [{ value: '', label: 'All payouts' }],
      cards: (s: { processed: number; processedAmount: number; tutorsWithBalance: number; outstandingBalance: number } | null) => [
        ['Payouts recorded', s?.processed ?? '…', 'Manual bank transfers'],
        ['Tutors awaiting payout', s?.tutorsWithBalance ?? '…', s ? `${money(s.outstandingBalance)} eligible and unpaid` : '…'],
        ['Paid out', s ? money(s.processedAmount) : '…', 'Total processed']],
      row: (p: PayoutRow) => `<tr><td><strong>${esc(p.teacherName)}</strong><small>${esc(shortId('PO', p.id))}</small></td>
        <td>${esc(money(p.amount))}<small>Bank reference ${esc(p.bankReference ?? '—')}</small></td>
        <td>${opsPill(p.status, PAYOUT_STATUS)}</td><td>${esc(date(p.processedAtUtc ?? p.createdAtUtc))}</td><td>${viewButton('', p.id)}</td></tr>`,
      id: (p: PayoutRow) => p.id,
      open: id => void this.openPayout(id),
      csv: { headers: ['Payout ID', 'Tutor', 'Amount', 'Currency', 'Status', 'Bank reference', 'Processed', 'Recorded'],
        row: (p: PayoutRow) => [p.id, p.teacherName, p.amount, p.currency, p.status, p.bankReference ?? '', p.processedAtUtc ?? '', p.createdAtUtc] },
    },
    'live-classes': {
      endpoint: '/admin/live-sessions', exportName: 'live-sessions', sortable: false,
      description: 'Every scheduled, live and past class session across tutors · live data',
      searchPlaceholder: 'Search sessions, classes, batches, tutors...',
      statuses: [{ value: '', label: 'All sessions' }, { value: 'Upcoming', label: 'Upcoming' }, { value: 'Today', label: 'Today' },
        { value: 'Live', label: 'Live now' }, { value: 'Completed', label: 'Completed' }, { value: 'Cancelled', label: 'Cancelled' },
        { value: 'Flagged', label: 'Flagged for review' }],
      cards: (s: { total: number; upcoming: number; today: number; live: number; completed: number; cancelled: number; flagged: number; completedLast7Days: number } | null) => [
        ['Upcoming sessions', s?.upcoming ?? '…', `${s?.today ?? 0} today · ${s?.live ?? 0} live now`],
        ['Needs attention', s?.flagged ?? '…', `${s?.flagged ?? 0} flagged · ${s?.cancelled ?? 0} cancelled in total`],
        ['Delivered', s?.completed ?? '…', `${s?.completedLast7Days ?? 0} in the last 7 days`]],
      row: (s: SessionRow) => `<tr><td><strong>${esc(s.title)}</strong><small>${esc(s.classCode)} · ${esc(shortId('LS', s.id))}</small></td>
        <td>${esc(s.classTitle)} · ${esc(s.batchName)}<small>${esc(dateTime(s.scheduledStartAtUtc))} · ${esc(s.tutorName)} ·
          ${esc(s.attendees)}/${esc(s.enrolledStudents)} attended${s.trialBookings ? ` · ${esc(s.trialBookings)} trial` : ''}</small></td>
        <td>${opsPill(s.status, SESSION_STATUS)}${s.flaggedAtUtc ? ' <span class="pill danger">Flagged</span>' : ''}</td>
        <td>${esc(date(s.scheduledStartAtUtc))}</td><td>${viewButton('', s.id)}</td></tr>`,
      id: (s: SessionRow) => s.id,
      open: id => void this.openSession(id),
      csv: { headers: ['Session ID', 'Title', 'Class code', 'Class', 'Batch', 'Tutor', 'Starts (UTC)', 'Ends (UTC)', 'Status', 'Attended', 'Enrolled', 'Flag'],
        row: (s: SessionRow) => [s.id, s.title, s.classCode, s.classTitle, s.batchName, s.tutorName, s.scheduledStartAtUtc, s.scheduledEndAtUtc,
          s.status, s.attendees, s.enrolledStudents, s.flagReason ?? ''] },
    },
    enrollments: {
      endpoint: '/admin/enrollments', exportName: 'enrollments', sortable: false,
      description: 'Student enrollments, access windows and holds · live data',
      searchPlaceholder: 'Search students, IDs, classes, batches...',
      statuses: [{ value: '', label: 'All enrollments' }, { value: 'Active', label: 'Active' }, { value: 'OnHold', label: 'On hold' },
        { value: 'Pending', label: 'Pending payment' }, { value: 'Completed', label: 'Completed' }, { value: 'Cancelled', label: 'Cancelled' },
        { value: 'Refunded', label: 'Refunded' }],
      cards: (s: { total: number; active: number; onHold: number; pending: number; ended: number } | null) => [
        ['Enrollments', s?.total ?? '…', `${s?.ended ?? 0} completed, cancelled or refunded`],
        ['Needs attention', s ? s.onHold + s.pending : '…', `${s?.onHold ?? 0} on hold · ${s?.pending ?? 0} pending payment`],
        ['Active', s?.active ?? '…', 'Paid with current access']],
      row: (e: EnrollmentRow) => `<tr><td><strong>${esc(e.studentName)}</strong><small>${esc(e.studentCode)}</small></td>
        <td>${esc(e.classTitle)} · ${esc(e.batchName)}<small>${esc(e.classCode)}${e.amountPaid !== null ? ' · ' + esc(money(e.amountPaid)) : ''}</small></td>
        <td>${opsPill(e.status, ENROLL_STATUS)}</td><td>${esc(date(e.enrolledAtUtc))}</td><td>${viewButton('', e.id)}</td></tr>`,
      id: (e: EnrollmentRow) => e.id,
      open: id => void this.openEnrollment(id),
      csv: { headers: ['Enrollment ID', 'Student ID', 'Student', 'Class code', 'Class', 'Batch', 'Status', 'Enrolled', 'Access ends', 'Paid', 'Hold reason'],
        row: (e: EnrollmentRow) => [e.id, e.studentCode, e.studentName, e.classCode, e.classTitle, e.batchName, e.status, e.enrolledAtUtc,
          e.accessEndsAtUtc ?? '', e.amountPaid ?? '', e.holdReason ?? ''] },
    },
    assessments: {
      endpoint: '/admin/assessments', exportName: 'assessments', sortable: false,
      description: 'Tutor-authored XACT papers: quality review and withdrawal · live data',
      searchPlaceholder: 'Search paper titles, tutors, tutor IDs...',
      statuses: [{ value: '', label: 'All papers' }, { value: 'Published', label: 'Available to assign' },
        { value: 'Draft', label: 'Corrections requested' }, { value: 'Archived', label: 'Withdrawn' }],
      cards: (s: { total: number; published: number; correctionsRequested: number; archived: number; assignedStudents: number } | null) => [
        ['Tutor papers', s?.total ?? '…', `${s?.archived ?? 0} withdrawn`],
        ['Corrections requested', s?.correctionsRequested ?? '…', 'Cannot be assigned until fixed'],
        ['Students assigned', s?.assignedStudents ?? '…', `${s?.published ?? 0} papers available`]],
      row: (p: PaperRow) => `<tr><td><strong>${esc(p.title)}</strong><small>${esc(shortId('XP', p.id))}</small></td>
        <td>${esc(p.subjectName || 'Subject')} · ${esc(p.medium)} · ${esc(p.tutorName || '—')}<small>${esc(p.questionCount)} questions ·
          ${esc(p.durationMinutes)} min · ${esc(p.assignedStudents)} assigned · ${esc(p.submittedAttempts)} submitted${p.averageScore !== null ? ` · avg ${esc(p.averageScore)}%` : ''}</small></td>
        <td>${opsPill(p.status, PAPER_STATUS)}</td><td>${esc(date(p.createdAtUtc))}</td><td>${viewButton('', p.id)}</td></tr>`,
      id: (p: PaperRow) => p.id,
      open: id => void this.openPaper(id),
      csv: { headers: ['Paper ID', 'Title', 'Subject', 'Medium', 'Tutor', 'Questions', 'Minutes', 'Status', 'Assigned', 'Submitted', 'Average score'],
        row: (p: PaperRow) => [p.id, p.title, p.subjectName, p.medium, p.tutorName, p.questionCount, p.durationMinutes, p.status,
          p.assignedStudents, p.submittedAttempts, p.averageScore ?? ''] },
    },
    announcements: {
      endpoint: '/admin/announcements', exportName: 'announcements', sortable: false, addLabel: 'New announcement',
      add: () => this.announcementModal(null),
      description: 'Platform announcements sent as in-app notifications · live data',
      searchPlaceholder: 'Search titles and messages...',
      statuses: [{ value: '', label: 'All announcements' }, { value: 'Draft', label: 'Draft' }, { value: 'Published', label: 'Published' },
        { value: 'Archived', label: 'Archived' }],
      cards: (s: { total: number; draft: number; published: number; archived: number; recipientsReached: number } | null) => [
        ['Announcements', s?.total ?? '…', `${s?.archived ?? 0} archived`],
        ['Drafts', s?.draft ?? '…', 'Not sent yet'],
        ['Published', s?.published ?? '…', `${s?.recipientsReached ?? 0} notifications delivered`]],
      row: (a: AnnouncementRow) => `<tr><td><strong>${esc(a.title)}</strong><small>${esc(AUDIENCE[a.audience] ?? a.audience)}</small></td>
        <td>${esc(a.body.length > 110 ? a.body.slice(0, 110) + '…' : a.body)}<small>By ${esc(a.createdBy)}${a.status === 'Published' ? ` · ${esc(a.recipientCount)} recipients` : ''}</small></td>
        <td>${opsPill(a.status, ANN_STATUS)}</td><td>${esc(date(a.publishedAtUtc ?? a.updatedAtUtc ?? a.createdAtUtc))}</td><td>${viewButton('', a.id)}</td></tr>`,
      id: (a: AnnouncementRow) => a.id,
      open: id => this.openAnnouncement(id),
      csv: { headers: ['Announcement ID', 'Title', 'Audience', 'Status', 'Message', 'Created by', 'Published', 'Recipients'],
        row: (a: AnnouncementRow) => [a.id, a.title, a.audience, a.status, a.body, a.createdBy, a.publishedAtUtc ?? '', a.recipientCount] },
    },
    'trial-classes': {
      endpoint: '/admin/trials', exportName: 'free-trials', sortable: false, addLabel: 'Book trial',
      add: () => void this.trialModal(),
      description: 'Free trial live classes booked by or for students · live data',
      searchPlaceholder: 'Search students, IDs, classes, tutors...',
      statuses: [{ value: '', label: 'All trials' }, { value: 'Upcoming', label: 'Upcoming' }, { value: 'Booked', label: 'Awaiting confirmation' },
        { value: 'Confirmed', label: 'Confirmed' }, { value: 'Completed', label: 'Completed' }, { value: 'Cancelled', label: 'Cancelled' }],
      cards: (s: { total: number; booked: number; confirmed: number; completed: number; cancelled: number; allowance: number } | null) => [
        ['Trial bookings', s?.total ?? '…', `${s?.cancelled ?? 0} cancelled`],
        ['Awaiting confirmation', s?.booked ?? '…', `${s?.confirmed ?? 0} confirmed and upcoming`],
        ['Completed', s?.completed ?? '…', `Allowance: ${s?.allowance ?? 1} trial(s) per student`]],
      row: (t: TrialRow) => `<tr><td><strong>${esc(t.studentName)}</strong><small>${esc(t.studentCode)}</small></td>
        <td>${esc(t.classTitle)} · ${esc(t.sessionTitle)}<small>${esc(dateTime(t.sessionStartAtUtc))} · ${esc(t.tutorName)}</small></td>
        <td>${opsPill(t.status, TRIAL_STATUS)}</td><td>${esc(date(t.createdAtUtc))}</td><td>${viewButton('', t.id)}</td></tr>`,
      id: (t: TrialRow) => t.id,
      open: id => this.openTrial(id),
      csv: { headers: ['Trial ID', 'Student ID', 'Student', 'Class', 'Session', 'Session start (UTC)', 'Tutor', 'Status', 'Note', 'Booked'],
        row: (t: TrialRow) => [t.id, t.studentCode, t.studentName, t.classTitle, t.sessionTitle, t.sessionStartAtUtc, t.tutorName, t.status,
          t.note ?? '', t.createdAtUtc] },
    },
  };

  /** Rows of the currently loaded page for a list (used by drawers that have no detail endpoint). */
  private loadedRow<T>(key: string, id: string, idOf: (row: T) => string): T | undefined {
    return (this.state(key).data?.items as T[] | undefined)?.find(r => idOf(r) === id);
  }

  private drawer(eyebrow: string, title: string, subtitle: string, statusPill: string, body: string, footer: string) {
    return this.overlay(`<section class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-head"><div class="row space"><span class="eyebrow">${esc(eyebrow)}</span>
        <button class="btn btn-ghost btn-icon" data-live-close aria-label="Close details">${ICON_CLOSE}</button></div>
        <h2 id="drawer-title" style="margin-top:14px">${esc(title)}</h2><p>${esc(subtitle)}</p>
        <div style="margin-top:12px">${statusPill}</div></div>
      <div class="drawer-body">${body}</div>
      <div class="drawer-footer" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">${footer}</div></section>`, 'drawer');
  }

  private grid(pairs: [string, string][]) {
    return `<dl class="detail-grid" style="margin:17px 0 0">${pairs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  }

  // ------------------------------------------------------------------ refunds

  private async refundById(id: string, fresh: boolean): Promise<RefundRow | undefined> {
    const cached = fresh ? undefined : this.loadedRow<RefundRow>('refunds', id, r => r.id);
    if (cached) return cached;
    // Opened from Overview or after a decision: read the current state from the API.
    const latest = await firstValueFrom(this.api.get<Paged<RefundRow>>('/admin/refunds?pageSize=100'));
    return latest.items.find(r => r.id === id);
  }

  private async openRefund(id: string, fresh = false) {
    const r = await this.refundById(id, fresh).catch(() => undefined);
    if (!r) { this.toast('Refund not found.', 'danger'); return; }
    const footer = r.status === 'Requested' || r.status === 'InformationRequested'
      ? `${r.status === 'Requested' ? '<button class="btn" data-refund="info">Request information</button>' : ''}<button class="btn btn-danger" data-refund="reject">Reject refund</button><button class="btn btn-primary" data-refund="approve">Approve for processing</button>`
      : r.status === 'Approved' ? '<button class="btn btn-primary" data-refund="complete">Record completed refund</button>'
        : '<small class="muted">No further action for this refund.</small>';
    const layer = this.drawer(`Refunds · ${shortId('RF', r.id)}`, r.studentName, `${r.classTitle} · ${money(r.amount)}`,
      opsPill(r.status, REFUND_STATUS), `
        <h3>Refund request</h3>${this.grid([
          ['Requested amount', esc(money(r.amount))], ['Amount paid', esc(money(r.paidAmount))],
          ['Class', esc(r.classTitle)], ['Requested', esc(dateTime(r.createdAtUtc))],
          ['Reviewed', esc(r.reviewedAtUtc ? dateTime(r.reviewedAtUtc) : '—')], ['Refunded', esc(r.processedAtUtc ? dateTime(r.processedAtUtc) : '—')],
          ['External reference', esc(r.externalReference ?? '—')], ['Order', esc(shortId('OR', r.orderId))]])}
        <div class="divider"></div><h3>Student's reason</h3><p>${esc(r.reason)}</p>
        ${r.informationRequest ? `<div class="divider"></div><h3>${r.status === 'InformationRequested' ? 'Waiting on student' : 'Information requested'}</h3>
          <p style="white-space:pre-wrap">${esc(r.informationRequest)}</p>` : ''}
        <div class="divider"></div><div class="notice warning">Refunds are paid manually outside UR GURU. Approve first, transfer the money,
          then record the bank/gateway reference. Recording the refund reverses the ledger and, for a full refund, ends the student's access.</div>`,
      footer);
    if (!layer) return;
    // Reload the list first so the drawer re-opens with the refund's new status (not the cached row).
    const after = async (msg: string) => { this.toast(msg); await this.loadList('refunds'); await this.openRefund(r.id, true).catch(() => undefined); };
    this.wire(layer, '[data-refund=approve]', () => this.modal('Approve refund', 'CONFIRM DECISION', `
      <p><strong>${esc(r.studentName)}</strong> · ${esc(money(r.amount))} requested</p>
      ${this.field('live-amount', 'Approved amount (LKR)', this.input('live-amount', String(r.amount), 'number', `min="0.01" max="${r.amount}" step="0.01"`),
        'Lower this for a partial refund.')}${this.reasonField()}`, 'Approve for processing', false, async form => {
        const reason = LiveAdminService.reason(form);
        if (!reason) return 'Enter a reason of 10–500 characters.';
        const approvedAmount = Number(LiveAdminService.value(form, 'live-amount'));
        if (!(approvedAmount > 0 && approvedAmount <= r.amount)) return `Amount must be between 0.01 and ${r.amount}.`;
        await firstValueFrom(this.api.post(`/admin/refunds/${r.id}/decision`, { decision: 'Approve', reason, approvedAmount }));
        await after('Refund approved. Record it once the money has been returned.');
        return null;
      }));
    this.wire(layer, '[data-refund=info]', () => this.modal('Request more information', 'REFUNDS', `
      <p><strong>${esc(r.studentName)}</strong> · ${esc(money(r.amount))}</p>
      ${this.field('live-message', 'What do you need from the student? <span style="color:#be123c">*</span>', `<textarea class="textarea" id="live-message"
        name="live-message" maxlength="400" placeholder="e.g. Please share the dates you could not attend."></textarea>`, 'Sent as a notification (10–400 characters). The student replies from their refunds page.')}`,
      'Send request', false, async form => {
        const message = LiveAdminService.value(form, 'live-message');
        if (message.length < 10) return 'Enter at least 10 characters.';
        await firstValueFrom(this.api.post(`/admin/refunds/${r.id}/request-information`, { message }));
        await after('Information requested. The refund waits for the student.');
        return null;
      }));
    this.wire(layer, '[data-refund=reject]', () => this.modal('Reject refund', 'CONFIRM DECISION',
      `<p><strong>${esc(r.studentName)}</strong> · ${esc(money(r.amount))}</p>${this.reasonField('Shown to the student. 10–500 characters.')}`,
      'Reject refund', true, async form => {
        const reason = LiveAdminService.reason(form);
        if (!reason) return 'Enter a reason of 10–500 characters.';
        await firstValueFrom(this.api.post(`/admin/refunds/${r.id}/decision`, { decision: 'Reject', reason }));
        await after('Refund rejected. The student has been notified.');
        return null;
      }));
    this.wire(layer, '[data-refund=complete]', () => this.modal('Record completed refund', 'MANUAL REFUND', `
      <p><strong>${esc(r.studentName)}</strong> · approved ${esc(money(r.amount))}</p>
      ${this.field('live-ref', 'Bank / gateway reference <span style="color:#be123c">*</span>', this.input('live-ref', '', 'text', 'maxlength="200"'))}
      <div class="row" style="gap:12px">
        ${this.field('live-amount', 'Amount refunded (LKR)', this.input('live-amount', String(r.amount), 'number', `min="0.01" max="${r.amount}" step="0.01"`))}
        ${this.field('live-when', 'Refunded on', this.input('live-when', localNow(), 'datetime-local'))}
      </div>`, 'Record refund', false, async form => {
        const ref = LiveAdminService.value(form, 'live-ref');
        const amount = Number(LiveAdminService.value(form, 'live-amount'));
        const when = LiveAdminService.value(form, 'live-when');
        if (!ref) return 'Enter the bank or gateway reference.';
        if (!(amount > 0 && amount <= r.amount)) return `Amount must be between 0.01 and ${r.amount}.`;
        await firstValueFrom(this.api.post(`/admin/refunds/${r.id}/record-completion`,
          { externalReference: ref, amount, refundedAtUtc: new Date(when || Date.now()).toISOString() }));
        await after('Refund recorded.');
        return null;
      }));
  }

  // ------------------------------------------------------------------ support & safety

  private async openCase(id: string) {
    this.overlay(`<section class="drawer" role="dialog" aria-modal="true"><div class="drawer-body"><p class="muted">Loading case…</p></div></section>`, 'drawer');
    let c: CaseDetail;
    try { c = await firstValueFrom(this.api.get<CaseDetail>(`/admin/support/cases/${id}`)); }
    catch (error) { this.drawerError(error, 'Support & Safety'); return; }
    const closed = c.status === 'Closed';
    const footer = closed ? '<small class="muted">Closed cases cannot be reopened; open a new case instead.</small>' : [
      c.assignedAdminId !== this.userId ? '<button class="btn" data-case="assign">Assign to me</button>' : '',
      '<button class="btn" data-case="note">Add note</button>',
      c.status !== 'Escalated' && c.status !== 'Resolved' ? '<button class="btn btn-danger" data-case="escalate">Escalate</button>' : '',
      c.status !== 'Resolved' ? '<button class="btn btn-primary" data-case="resolve">Resolve</button>'
        : '<button class="btn btn-primary" data-case="close">Close case</button>'].join('');
    const layer = this.drawer(`Support & Safety · ${shortId('SC', c.id)}`, c.subject,
      `${CASE_TYPE[c.caseType] ?? c.caseType} · ${c.priority} priority`, opsPill(c.status, CASE_STATUS), `
        ${c.caseType === 'Safeguarding' ? '<div class="notice warning"><strong>Confidential safeguarding report.</strong> Opening this case is recorded in the audit log.</div><div class="divider"></div>' : ''}
        <h3>Report</h3>${this.grid([
          ['Reporter', esc(c.reporterName)], ['Reporter email', esc(c.reporterEmail ?? '—')],
          ['Assigned', esc(c.assignedAdminId ? (c.assignedAdminId === this.userId ? 'You' : 'Another admin') : 'Unassigned')],
          ['Opened', esc(dateTime(c.createdAtUtc))], ['Resolved', esc(c.resolvedAtUtc ? dateTime(c.resolvedAtUtc) : '—')]])}
        <p style="margin-top:14px;white-space:pre-wrap">${esc(c.description)}</p>
        <div class="divider"></div><h3>Case activity</h3><div class="timeline" style="margin-top:18px">${c.actions.slice().reverse().map(a => `
          <div class="timeline-item"><strong>${esc(spaced(a.actionType))}</strong><small>${esc(dateTime(a.createdAtUtc))} · ${esc(a.actorName)}</small>
          <p style="margin:5px 0 0">${esc(a.notes)}</p></div>`).join('')}</div>`, footer);
    if (!layer) return;
    const update = (title: string, extra: string, confirm: string, danger: boolean, body: (form: HTMLFormElement) => Record<string, unknown>,
                    done: string) => this.modal(title, 'SUPPORT CASE', `<p><strong>${esc(c.subject)}</strong></p>${extra}
        ${this.field('live-reason', 'Internal note <span style="color:#be123c">*</span>', `<textarea class="textarea" id="live-reason" name="live-reason"
          maxlength="500" placeholder="What was done and why (10–500 characters)..."></textarea>`, 'Visible to admins only.')}`,
      confirm, danger, async form => {
        const notes = LiveAdminService.reason(form);
        if (!notes) return 'Enter an internal note of 10–500 characters.';
        await firstValueFrom(this.api.patch(`/admin/support/cases/${c.id}`, { notes, ...body(form) }));
        this.toast(done);
        void this.loadList('support');
        await this.openCase(c.id);
        return null;
      });
    this.wire(layer, '[data-case=assign]', () => update('Assign case to me', '', 'Assign to me', false,
      () => ({ assignedAdminId: this.userId, status: c.status === 'Open' ? 'UnderReview' : null }), 'Case assigned to you.'));
    this.wire(layer, '[data-case=note]', () => update('Add internal note', '', 'Add note', false, () => ({}), 'Note added.'));
    this.wire(layer, '[data-case=escalate]', () => update('Escalate case',
      this.field('live-priority', 'Priority', this.select('live-priority', [{ value: 'High', label: 'High' }, { value: 'Critical', label: 'Critical' }], 'Critical')),
      'Escalate', true, form => ({ status: 'Escalated', priority: LiveAdminService.value(form, 'live-priority') }), 'Case escalated.'));
    this.wire(layer, '[data-case=resolve]', () => update('Resolve case',
      this.field('live-message', 'Message to the reporter (optional)', `<textarea class="textarea" id="live-message" name="live-message" maxlength="1000"
        placeholder="e.g. We have reviewed your report and taken action."></textarea>`, 'Sent as an in-app notification.'),
      'Resolve', false, form => ({ status: 'Resolved', reporterMessage: LiveAdminService.value(form, 'live-message') || null }), 'Case resolved.'));
    this.wire(layer, '[data-case=close]', () => update('Close case', '', 'Close case', false, () => ({ status: 'Closed' }), 'Case closed.'));
  }

  private newCaseModal() {
    this.modal('New support case', 'SUPPORT & SAFETY', `
      ${this.field('live-type', 'Type', this.select('live-type', [{ value: 'HelpRequest', label: 'Help request' },
        { value: 'Complaint', label: 'Complaint' }, { value: 'Safeguarding', label: 'Safeguarding (confidential)' }]))}
      ${this.field('live-subject', 'Subject <span style="color:#be123c">*</span>', this.input('live-subject', '', 'text', 'maxlength="200"'))}
      ${this.field('live-description', 'Description <span style="color:#be123c">*</span>', `<textarea class="textarea" id="live-description" name="live-description"
        maxlength="4000" placeholder="What happened, who is involved, any references..."></textarea>`)}
      <small class="muted">Recorded with you as the reporter, e.g. for issues raised by phone or email.</small>`,
      'Create case', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        if (!v('live-subject') || !v('live-description')) return 'Subject and description are required.';
        const created = await firstValueFrom(this.api.post<{ id: string }>('/support/cases',
          { caseType: v('live-type'), subject: v('live-subject'), description: v('live-description') }));
        this.toast('Case created.');
        void this.loadList('support');
        void this.openCase(created.id);
        return null;
      });
  }

  // ------------------------------------------------------------------ content moderation

  private openReport(id: string) {
    const r = this.loadedRow<ReportRow>('content', id, x => x.id);
    if (!r) return;
    const type = r.postId ? 'Post' : 'Comment';
    const contentId = r.postId ?? r.commentId!;
    const pending = r.status === 'Pending';
    const footer = [
      r.contentStatus !== 'Active' || pending ? '<button class="btn" data-mod="Active">Keep / restore content</button>' : '',
      r.contentStatus !== 'Hidden' ? '<button class="btn btn-danger" data-mod="Hidden">Hide content</button>' : '',
      r.contentStatus !== 'Deleted' ? '<button class="btn btn-danger" data-mod="Deleted">Remove content</button>' : '',
      '<button class="btn" data-mod-escalate>Escalate to case</button>'].join('');
    const layer = this.drawer(`Content Moderation · ${shortId('CR', r.id)}`, `Reported ${type.toLowerCase()}`, `Reported by ${r.reportedBy}`,
      opsPill(r.status, REPORT_STATUS), `
        <h3>Reported content</h3><blockquote style="margin:12px 0;padding:12px 14px;border-left:3px solid #c7d2fe;background:#f6f8ff;border-radius:8px">
          ${esc(r.contentPreview)}</blockquote>
        ${this.grid([['Content type', esc(type)], ['Content status', esc(r.contentStatus)], ['Reported', esc(dateTime(r.createdAtUtc))],
          ['Report status', esc(REPORT_STATUS[r.status]?.[0] ?? r.status)]])}
        <div class="divider"></div><h3>Reason given</h3><p>${esc(r.reason)}</p>
        <div class="divider"></div><div class="notice warning">Your decision applies to the content and resolves <strong>all</strong> pending reports on it.
          Hiding or removing notifies the author.</div>`, footer);
    if (!layer) return;
    this.wire(layer, '[data-mod-escalate]', () => this.reasonPost<{ supportCaseId: string }>('Escalate report', 'CONTENT MODERATION', `
      <p>${esc(type)} reported for: ${esc(r.reason)}</p>
      <div class="notice warning">Creates an escalated case in <strong>Support &amp; Safety</strong> assigned to you. Hide or remove the content separately if needed.</div>`,
      'Create case', true, `/admin/community/reports/${r.id}/escalate`, 'Support case created.', () => { void this.loadList('content'); },
      `<label style="display:flex;gap:8px;align-items:center;margin:12px 0"><input type="checkbox" name="live-safeguarding"> Safeguarding concern (confidential, critical priority)</label>`,
      form => ({ safeguarding: LiveAdminService.checked(form, 'live-safeguarding') })));
    const label: Record<string, [string, string, boolean]> = {
      Active: ['Keep content (dismiss reports)', 'Reports dismissed; content stays visible.', false],
      Hidden: ['Hide content', 'Content hidden from the community.', true],
      Deleted: ['Remove content', 'Content removed.', true] };
    layer.querySelectorAll<HTMLElement>('[data-mod]').forEach(btn => btn.addEventListener('click', () => {
      const target = btn.dataset['mod']!;
      this.modal(label[target][0], 'CONFIRM DECISION', `<p>${esc(type)} reported for: ${esc(r.reason)}</p>${this.reasonField()}`,
        'Confirm decision', label[target][2], async form => {
          const reason = LiveAdminService.reason(form);
          if (!reason) return 'Enter a reason of 10–500 characters.';
          await firstValueFrom(this.api.patch(`/admin/community/content/${contentId}/status`, { contentType: type, status: target, reason }));
          this.toast(label[target][1]);
          this.$('[data-live-layer=drawer]')?.remove();
          void this.loadList('content');
          return null;
        });
    }));
  }

  // ------------------------------------------------------------------ audit

  private openAudit(id: string) {
    const a = this.loadedRow<AuditRow>('audit', id, x => x.id);
    if (!a) return;
    const pretty = (json: string | null) => {
      if (!json) return '<p class="muted">—</p>';
      try { json = JSON.stringify(JSON.parse(json), null, 2); } catch { /* keep raw */ }
      return `<pre style="white-space:pre-wrap;word-break:break-word;background:#f6f8ff;border-radius:8px;padding:12px;font-size:12px;max-height:260px;overflow:auto">${esc(json)}</pre>`;
    };
    this.drawer('Audit Logs', spaced(a.actionType), dateTime(a.createdAtUtc), `<span class="pill">${esc(spaced(a.entityType))}</span>`, `
      ${this.grid([['Actor', esc(a.actorName ?? 'System')], ['Record type', esc(spaced(a.entityType))], ['Record ID', esc(a.entityId)],
        ['When', esc(dateTime(a.createdAtUtc))]])}
      <div class="divider"></div><h3>Description</h3><p>${esc(a.description)}</p>
      <div class="divider"></div><h3>Before</h3>${pretty(a.beforeData)}<h3 style="margin-top:14px">After</h3>${pretty(a.afterData)}`,
      '<small class="muted">Audit entries are read-only.</small>');
  }

  // ------------------------------------------------------------------ payments

  private async openPayment(id: string, fresh = false) {
    const p = fresh ? (await firstValueFrom(this.api.get<Paged<PaymentRow>>('/admin/payments?pageSize=100')).catch(() => null))?.items.find(x => x.id === id)
      : this.loadedRow<PaymentRow>('payments', id, x => x.id);
    if (!p) return;
    let receipt = '';
    if (p.status === 'Completed' || p.status === 'Refunded') {
      try {
        const r = await firstValueFrom(this.api.get<{ receiptNumber: string; providerTransactionId: string; hourlyRate: number;
          billableHours: number; refundedAmount: number }>(`/payments/${p.id}/receipt`));
        receipt = `<div class="divider"></div><h3>Receipt</h3>${this.grid([['Receipt number', esc(r.receiptNumber)],
          ['Gateway transaction', esc(r.providerTransactionId)], ['Hourly rate', esc(money(r.hourlyRate))],
          ['Billable hours', esc(r.billableHours)], ['Refunded so far', esc(money(r.refundedAmount))]])}`;
      } catch { receipt = ''; }
    }
    const settled = p.status === 'Completed' || p.status === 'Refunded';
    const footer = [p.flaggedAtUtc ? '<button class="btn" data-pay="clear">Clear flag</button>' : '<button class="btn btn-danger" data-pay="flag">Flag for review</button>',
      settled && !p.reconciledAtUtc && !p.flaggedAtUtc ? '<button class="btn btn-primary" data-pay="reconcile">Mark reconciled</button>' : ''].join('');
    const layer = this.drawer(`Payments · ${shortId('PY', p.id)}`, p.studentName, `${p.classTitle} · ${p.batchName}`,
      opsPill(p.status, PAYMENT_STATUS) + (p.flaggedAtUtc ? ' <span class="pill danger">Flagged</span>' : ''), `
      ${p.flaggedAtUtc ? `<div class="notice warning"><strong>Flagged ${esc(dateTime(p.flaggedAtUtc))}.</strong> ${esc(p.flagReason ?? '')}</div><div class="divider"></div>` : ''}
      <h3>Payment</h3>${this.grid([['Amount', esc(money(p.amount))], ['Provider', esc(p.provider)], ['Created', esc(dateTime(p.createdAtUtc))],
        ['Verified', esc(p.verifiedAtUtc ? dateTime(p.verifiedAtUtc) : '—')], ['Order', esc(shortId('OR', p.orderId))],
        ['Reconciled', esc(p.reconciledAtUtc ? dateTime(p.reconciledAtUtc) : 'Not yet')]])}${receipt}
      <div class="divider"></div><div class="notice">Payments are verified by the gateway webhook. Flag anything that does not match the gateway
        or bank statement; mark settled payments as reconciled once checked. Refunds are handled under <strong>Refunds &amp; Disputes</strong>.</div>`,
      footer);
    if (!layer) return;
    const after = async () => { await this.loadList('payments'); await this.openPayment(p.id, true); };
    const intro = `<p><strong>${esc(p.studentName)}</strong> · ${esc(money(p.amount))}</p>`;
    this.wire(layer, '[data-pay=flag]', () => this.reasonPost('Flag payment', 'FINANCE REVIEW', intro, 'Flag payment', true,
      `/admin/payments/${p.id}/flag`, 'Payment flagged for review.', after));
    this.wire(layer, '[data-pay=clear]', () => this.reasonPost('Clear payment flag', 'FINANCE REVIEW', intro, 'Clear flag', false,
      `/admin/payments/${p.id}/clear-flag`, 'Flag cleared.', after));
    this.wire(layer, '[data-pay=reconcile]', () => this.modal('Mark payment reconciled', 'FINANCE REVIEW', `${intro}
      <div class="notice">Confirms this payment matches the gateway statement. Recorded in the audit log.</div>`, 'Mark reconciled', false, async () => {
        await firstValueFrom(this.api.post(`/admin/payments/${p.id}/reconcile`, {}));
        this.toast('Payment reconciled.');
        await after();
        return null;
      }));
  }

  // ------------------------------------------------------------------ payouts

  private async openPayout(id: string) {
    const p = this.loadedRow<PayoutRow>('payouts', id, x => x.id);
    if (!p) return;
    let earnings = '';
    try {
      const e = await firstValueFrom(this.api.get<TutorDetail['earnings']>(`/admin/teachers/${p.teacherProfileId}/earnings`));
      earnings = `<div class="divider"></div><h3>Tutor balance now</h3>${this.grid([['Eligible earnings', esc(money(e.eligibleNetAmount))],
        ['Paid out', esc(money(e.paidOutAmount))], ['Available balance', esc(money(e.availableBalance))], ['Hours delivered', esc(e.completedHours)]])}`;
    } catch { earnings = ''; }
    this.drawer(`Tutor Payouts · ${shortId('PO', p.id)}`, p.teacherName, money(p.amount), opsPill(p.status, PAYOUT_STATUS), `
      <h3>Payout</h3>${this.grid([['Amount', esc(money(p.amount))], ['Bank reference', esc(p.bankReference ?? '—')],
        ['Transferred', esc(p.processedAtUtc ? dateTime(p.processedAtUtc) : '—')], ['Recorded', esc(dateTime(p.createdAtUtc))]])}${earnings}`,
      '<small class="muted">Recorded payouts are final; correct mistakes with an audited follow-up entry.</small>');
  }

  private async payoutModal() {
    let balances: { tutorId: string; tutorCode: string; tutorName: string; availableBalance: number }[];
    try { balances = await firstValueFrom(this.api.get<typeof balances>('/admin/payouts/balances')); }
    catch (error) { this.toast(this.message(error), 'danger'); return; }
    if (!balances.length) {
      this.toast('No tutor has an eligible unpaid balance. Earnings become eligible when a batch is completed.', 'danger');
      return;
    }
    const layer = this.modal('Record tutor payout', 'MANUAL BANK PAYOUT', `
      ${this.field('live-tutor', 'Tutor', this.select('live-tutor', balances.map(b => ({ value: b.tutorId,
        label: `${b.tutorName} (${b.tutorCode}) · ${money(b.availableBalance)} available` }))))}
      <div class="row" style="gap:12px">
        ${this.field('live-amount', 'Amount (LKR)', this.input('live-amount', String(balances[0].availableBalance), 'number', 'min="0.01" step="0.01"'))}
        ${this.field('live-when', 'Transferred on', this.input('live-when', localNow(), 'datetime-local'))}
      </div>
      ${this.field('live-ref', 'Bank reference <span style="color:#be123c">*</span>', this.input('live-ref', '', 'text', 'maxlength="200"'))}
      ${this.field('live-notes', 'Notes (optional)', this.input('live-notes', '', 'text', 'maxlength="500"'))}
      <div class="notice warning">Record the payout only after the bank transfer is done. It cannot exceed the tutor's eligible unpaid balance.</div>`,
      'Record payout', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        const amount = Number(v('live-amount'));
        const tutor = balances.find(b => b.tutorId === v('live-tutor'))!;
        if (!v('live-ref')) return 'Enter the bank reference.';
        if (!(amount > 0 && amount <= tutor.availableBalance)) return `Amount must be between 0.01 and ${tutor.availableBalance}.`;
        await firstValueFrom(this.api.post('/admin/payouts', { teacherProfileId: tutor.tutorId, amount, bankReference: v('live-ref'),
          processedAtUtc: new Date(v('live-when') || Date.now()).toISOString(), notes: v('live-notes') || null }));
        this.toast('Payout recorded. The tutor has been notified.');
        void this.loadList('payouts');
        return null;
      });
    const select = layer?.querySelector<HTMLSelectElement>('#live-tutor');
    select?.addEventListener('change', () => {
      const amount = layer!.querySelector<HTMLInputElement>('#live-amount');
      const b = balances.find(x => x.tutorId === select.value);
      if (amount && b) amount.value = String(b.availableBalance);
    });
  }

  // ------------------------------------------------------------------ overview

  private async renderOverview() {
    const main = this.$('#content');
    if (!main) return;
    let d: Dashboard;
    try { d = await firstValueFrom(this.api.get<Dashboard>('/admin/dashboard/summary')); }
    catch (error) { this.toast(this.message(error), 'danger'); return; }
    if (!this.$('#content .kpis')) return; // navigated away
    const eyebrow = main.querySelector('.hero .eyebrow');
    if (eyebrow) eyebrow.textContent = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase();
    const kpis: [string, string][] = [
      [String(d.pendingTeacherApplications), 'Awaiting review'], [String(d.teachers), `${d.students} students registered`],
      [String(d.openSupportCases), `${d.openSafeguardingCases} safeguarding`], [money(d.paymentsLast30Days), 'Verified in the last 30 days']];
    main.querySelectorAll('.kpis .kpi').forEach((kpi, i) => {
      const n = kpi.querySelector('.number'); const foot = kpi.querySelector('.foot span');
      if (kpis[i] && n) n.textContent = kpis[i][0];
      if (kpis[i] && foot) foot.textContent = kpis[i][1];
    });
    const trend = d.enrollmentTrend ?? [];
    const max = Math.max(1, ...trend.map(t => t.count));
    const bars = main.querySelector('.chart-bars');
    if (bars && trend.length) {
      bars.innerHTML = trend.map(t => { const h = Math.max(2, (t.count / max) * 100).toFixed(1);
        return `<div class="chart-col" style="--bar-height:${h}%"><div class="tip">${t.count} enrollments</div>
          <div class="chart-bar" style="height:${h}%" title="${esc(t.month)}: ${t.count} enrollments"></div></div>`; }).join('');
      const labels = main.querySelector('.chart-labels');
      if (labels) labels.innerHTML = trend.map(t => `<span>${esc(t.month)}</span>`).join('');
      const sub = bars.closest('section')?.querySelector('.section-head p');
      if (sub) sub.textContent = 'New enrollments per month (live)';
    }
    const queues: Record<string, number> = { refunds: d.pendingRefunds, support: d.openSupportCases, content: d.pendingForumReports };
    main.querySelectorAll<HTMLElement>('.queue-item').forEach(item => {
      const nav = item.querySelector<HTMLElement>('[data-nav]')?.dataset['nav'];
      const small = item.querySelector('small');
      if (nav && small && nav in queues) small.textContent = `${queues[nav]} records in queue`;
    });
    const refundCard = [...main.querySelectorAll('section.card')].find(s => s.querySelector('h2')?.textContent?.includes('Refund requests'));
    const refundList = refundCard?.querySelector('.queue-list');
    if (refundCard && refundList) {
      const p = refundCard.querySelector('.section-head p');
      if (p) p.textContent = 'Latest requests needing a decision or payout';
      refundList.innerHTML = (d.latestRefunds ?? []).map(r => `<div class="queue-item"><div class="bubble"></div><div style="min-width:0">
          <strong>${esc(r.reason)}</strong><small>${esc(r.studentName)} · ${esc(money(r.amount))} · ${esc(REFUND_STATUS[r.status]?.[0] ?? r.status)}</small></div>
          <button class="btn btn-sm" data-live-refund="${esc(r.id)}">Review</button></div>`).join('')
        || '<div class="queue-item"><div><strong>No open refund requests</strong><small>Nothing needs a decision.</small></div></div>';
      refundList.querySelectorAll<HTMLElement>('[data-live-refund]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation(); void this.openRefund(b.dataset['liveRefund']!); }));
    }
    const activity = main.querySelector('.activity');
    if (activity) activity.innerHTML = (d.recentActivity ?? []).map(a => `<div class="activity-line"><span class="activity-dot"></span><div>
        <p><strong>${esc(spaced(a.actionType))}</strong> · ${esc(a.description)}</p><small>${esc(a.actorName ?? 'System')} · ${esc(dateTime(a.createdAtUtc))}</small></div></div>`).join('')
      || '<p class="muted">No admin activity yet.</p>';
    const exportBtn = main.querySelector<HTMLElement>('[data-action=export-overview]');
    exportBtn?.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const rows = [['Metric', 'Value'], ['Students', d.students], ['Approved tutors', d.teachers], ['Tutor applications awaiting review', d.pendingTeacherApplications],
        ['Demos awaiting moderation', d.pendingDemos], ['Published classes', d.publishedClasses], ['Active enrollments', d.activeEnrollments],
        ['Open support cases', d.openSupportCases], ['Open safeguarding cases', d.openSafeguardingCases], ['Open refunds', d.pendingRefunds],
        ['Pending content reports', d.pendingForumReports], ['Payments last 30 days (LKR)', d.paymentsLast30Days],
        ...trend.map(t => [`Enrollments ${t.month}`, t.count])];
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      link.download = `ur-guru-overview-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
  }

  // ------------------------------------------------------------------ A4: courses, batches, sessions, subject catalogue

  private addCatalogueButton() {
    const head = this.$('#content .head-actions');
    if (!head || head.querySelector('[data-live=catalogue]')) return;
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.dataset['live'] = 'catalogue';
    btn.textContent = 'Subject catalogue';
    btn.addEventListener('click', e => { e.stopPropagation(); void this.openCatalogue(); });
    head.insertBefore(btn, head.firstChild);
  }

  private async approvedTutors(): Promise<TutorRow[]> {
    const rows = await firstValueFrom(this.api.get<Paged<TutorRow>>('/admin/tutors?pageSize=100&sort=name'));
    return rows.items.filter(t => t.verified && t.status !== 'Suspended');
  }

  private async courseModal() {
    let tutors: TutorRow[]; let subjects: CatalogSubject[];
    try { [tutors, subjects] = await Promise.all([this.approvedTutors(), this.loadAllSubjects()]); }
    catch (error) { this.toast(this.message(error), 'danger'); return; }
    if (!tutors.length) { this.toast('No approved tutor yet. Approve a tutor in Tutor Verification first.', 'danger'); return; }
    this.modal('Add course', 'NEW COURSE', `
      ${this.field('live-tutor', 'Tutor (teaches the course)', this.select('live-tutor', tutors.map(t => ({ value: t.tutorId,
        label: `${t.fullName} (${t.tutorCode}) · ${t.subjects.join(', ') || 'no subjects'}` }))))}
      ${this.field('live-title', 'Title <span style="color:#be123c">*</span>', this.input('live-title', '', 'text', 'maxlength="200" placeholder="e.g. A/L Chemistry Paper Class"'))}
      ${this.field('live-desc', 'Description', `<textarea class="textarea" id="live-desc" name="live-desc" maxlength="2000"></textarea>`)}
      <div class="row" style="gap:12px">
        ${this.field('live-grade', 'Grade', this.select('live-grade', [{ value: '12', label: 'Grade 12' }, { value: '13', label: 'Grade 13' }]))}
        ${this.field('live-medium', 'Medium', this.select('live-medium', MEDIUMS.map(m => ({ value: m, label: m }))))}
      </div>
      <div class="field"><label>Subjects (1–3)</label><div class="row" style="gap:12px;flex-wrap:wrap">${LiveAdminService.subjectBoxes(subjects, new Set())}</div></div>
      <small class="muted">Created as Draft. Price = platform hourly rate × scheduled hours. Add a batch, then publish.</small>`,
      'Create course', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        const subjectIds = LiveAdminService.chosenSubjects(form);
        if (!v('live-title')) return 'Title is required.';
        if (subjectIds.length < 1 || subjectIds.length > 3) return 'Choose 1–3 subjects.';
        const r = await firstValueFrom(this.api.post<{ id: string; message: string }>('/admin/classes', { teacherProfileId: v('live-tutor'),
          title: v('live-title'), description: v('live-desc') || null, grade: Number(v('live-grade')), medium: v('live-medium'), subjectIds }));
        this.toast(r.message);
        void this.loadList('courses');
        void this.openClass(r.id);
        return null;
      });
  }

  private batchModal(classId: string, title: string) {
    const today = new Date();
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const slot = (i: number) => `<div class="row" style="gap:8px;align-items:flex-end">
      ${this.field(`live-day${i}`, i === 0 ? 'Day' : '', this.select(`live-day${i}`, [{ value: '', label: i === 0 ? 'Choose day' : '— none —' },
        ...['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => ({ value: d, label: d }))], i === 0 ? 'Saturday' : ''))}
      ${this.field(`live-from${i}`, i === 0 ? 'From' : '', this.input(`live-from${i}`, i === 0 ? '09:00' : '', 'time'))}
      ${this.field(`live-to${i}`, i === 0 ? 'To' : '', this.input(`live-to${i}`, i === 0 ? '11:00' : '', 'time'))}</div>`;
    this.modal('Add batch', `COURSE · ${title}`, `
      <div class="row" style="gap:12px">
        ${this.field('live-bname', 'Batch name <span style="color:#be123c">*</span>', this.input('live-bname', 'Weekend Batch', 'text', 'maxlength="100"'))}
        ${this.field('live-cap', 'Capacity (max 20)', this.input('live-cap', '20', 'number', 'min="1" max="20"'))}
      </div>
      <div class="row" style="gap:12px">
        ${this.field('live-start', 'Starts on', this.input('live-start', iso(new Date(today.getTime() + 86_400_000)), 'date'))}
        ${this.field('live-end', 'Ends on', this.input('live-end', iso(new Date(today.getTime() + 60 * 86_400_000)), 'date'))}
      </div>
      <label style="font-weight:700;margin-top:6px;display:block">Weekly schedule (Sri Lanka time)</label>${slot(0)}${slot(1)}${slot(2)}
      <small class="muted">Created as Draft. Use “Schedule batch” to open it for enrolment.</small>`, 'Create batch', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        const schedules = [0, 1, 2].filter(i => v(`live-day${i}`)).map(i => ({ dayOfWeek: v(`live-day${i}`), startTime: v(`live-from${i}`), endTime: v(`live-to${i}`) }));
        if (!v('live-bname')) return 'Batch name is required.';
        if (!schedules.length) return 'Add at least one weekly time slot.';
        if (schedules.some(s => !s.startTime || !s.endTime || s.endTime <= s.startTime)) return 'Each slot needs a start and a later end time.';
        const r = await firstValueFrom(this.api.post<{ message: string }>(`/admin/classes/${classId}/batches`, { batchName: v('live-bname'),
          capacity: Number(v('live-cap')), startsOn: v('live-start'), endsOn: v('live-end'), schedules }));
        this.toast(r.message);
        await this.openClass(classId);
        void this.loadList('courses');
        return null;
      });
  }

  private sessionModal(classId: string, batchId: string, batchName: string, tutorName: string) {
    const start = new Date(Date.now() + 86_400_000);
    start.setMinutes(0, 0, 0);
    this.modal('Schedule live session', `BATCH · ${batchName}`, `
      <p>Host: <strong>${esc(tutorName)}</strong> (the batch's tutor). Enrolled students are notified.</p>
      ${this.field('live-stitle', 'Title <span style="color:#be123c">*</span>', this.input('live-stitle', '', 'text', 'maxlength="200" placeholder="e.g. Organic reactions revision"'))}
      <div class="row" style="gap:12px">
        ${this.field('live-when', 'Starts (your local time)', this.input('live-when',
          new Date(start.getTime() - start.getTimezoneOffset() * 60_000).toISOString().slice(0, 16), 'datetime-local'))}
        ${this.field('live-dur', 'Duration', this.select('live-dur', [60, 90, 120, 180].map(m => ({ value: String(m), label: `${m} minutes` })), '120'))}
      </div>
      ${this.field('live-sdesc', 'Description', `<textarea class="textarea" id="live-sdesc" name="live-sdesc" maxlength="2000"></textarea>`)}`,
      'Schedule session', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        if (!v('live-stitle') || !v('live-when')) return 'Title and start time are required.';
        const begins = new Date(v('live-when'));
        const ends = new Date(begins.getTime() + Number(v('live-dur')) * 60_000);
        await firstValueFrom(this.api.post(`/admin/batches/${batchId}/sessions`, { title: v('live-stitle'),
          description: v('live-sdesc') || null, scheduledStartAtUtc: begins.toISOString(), scheduledEndAtUtc: ends.toISOString() }));
        this.toast(`Live session scheduled. ${tutorName} and enrolled students were notified.`);
        await this.openClass(classId);
        return null;
      });
  }

  private async openCatalogue() {
    let rows: { id: string; code: string; name: string; isActive: boolean; streamIds: string[]; streamNames: string[]; classes: number; students: number }[];
    let streams: Option[];
    try { [rows, streams] = await Promise.all([firstValueFrom(this.api.get<typeof rows>('/admin/catalog/subject-list')), this.loadStreams()]); }
    catch (error) { this.toast(this.message(error), 'danger'); return; }
    const layer = this.drawer('Subjects · catalogue', 'Subject catalogue', `${rows.length} subjects`, '', `
      <div class="timeline">${rows.map(s => `<div class="timeline-item">
        <strong>${esc(s.name)}</strong> <small>${esc(s.code)} · ${esc(s.streamNames.join(', ') || 'no stream')}</small>
        <p style="margin:5px 0 0">${s.isActive ? '<span class="pill success">Active</span>' : '<span class="pill">Inactive</span>'}
          <small>${esc(s.classes)} courses · ${esc(s.students)} students</small></p>
        <div class="row" style="gap:8px;margin-top:8px"><button class="btn btn-sm" data-subject-edit="${esc(s.id)}">Edit</button>
          <button class="btn btn-sm" data-subject-toggle="${esc(s.id)}">${s.isActive ? 'Deactivate' : 'Activate'}</button></div></div>`).join('')}</div>`,
      `<button class="btn btn-primary" data-subject-add>${ICON_PLUS} Add subject</button>`);
    if (!layer) return;
    const streamBoxes = (chosen: string[]) => streams.map(s => `<label style="display:flex;gap:6px;align-items:center">
      <input type="checkbox" name="live-stream" value="${esc(s.id)}" ${chosen.includes(s.id) ? 'checked' : ''}> ${esc(s.name)}</label>`).join('');
    const chosenStreams = (form: HTMLFormElement) => [...form.querySelectorAll<HTMLInputElement>('input[name=live-stream]:checked')].map(c => c.value);
    const done = async (msg: string) => { this.toast(msg); this.allSubjects = null; await this.openCatalogue(); };
    this.wire(layer, '[data-subject-add]', () => this.modal('Add subject', 'SUBJECT CATALOGUE', `
      <div class="row" style="gap:12px">
        ${this.field('live-code', 'Code <span style="color:#be123c">*</span>', this.input('live-code', '', 'text', 'maxlength="20" placeholder="e.g. ICT"'))}
        ${this.field('live-sname', 'Name <span style="color:#be123c">*</span>', this.input('live-sname', '', 'text', 'maxlength="100" placeholder="e.g. Information & Communication Technology"'))}
      </div>
      <div class="field"><label>Streams</label><div class="row" style="gap:12px;flex-wrap:wrap">${streamBoxes([])}</div></div>
      <small class="muted">A current syllabus version is created so tutors can use the subject right away.</small>`, 'Add subject', false, async form => {
        const streamIds = chosenStreams(form);
        if (!LiveAdminService.value(form, 'live-code') || !LiveAdminService.value(form, 'live-sname')) return 'Code and name are required.';
        if (!streamIds.length) return 'Choose at least one stream.';
        await firstValueFrom(this.api.post('/admin/catalog/subjects', { code: LiveAdminService.value(form, 'live-code'),
          name: LiveAdminService.value(form, 'live-sname'), streamIds, isActive: true, reason: null }));
        await done('Subject added.');
        return null;
      }));
    layer.querySelectorAll<HTMLElement>('[data-subject-edit]').forEach(btn => btn.addEventListener('click', () => {
      const s = rows.find(r => r.id === btn.dataset['subjectEdit'])!;
      this.modal(`Edit ${s.name}`, 'SUBJECT CATALOGUE', `
        ${this.field('live-sname', 'Name', this.input('live-sname', s.name, 'text', 'maxlength="100"'))}
        <div class="field"><label>Streams</label><div class="row" style="gap:12px;flex-wrap:wrap">${streamBoxes(s.streamIds)}</div></div>
        ${this.reasonField()}`, 'Save', false, async form => {
          const reason = LiveAdminService.reason(form);
          if (!reason) return 'Enter a reason of 10–500 characters.';
          const streamIds = chosenStreams(form);
          if (!streamIds.length) return 'Choose at least one stream.';
          await firstValueFrom(this.api.patch(`/admin/catalog/subjects/${s.id}`, { name: LiveAdminService.value(form, 'live-sname'), streamIds, reason }));
          await done('Subject updated.');
          return null;
        });
    }));
    layer.querySelectorAll<HTMLElement>('[data-subject-toggle]').forEach(btn => btn.addEventListener('click', () => {
      const s = rows.find(r => r.id === btn.dataset['subjectToggle'])!;
      this.modal(`${s.isActive ? 'Deactivate' : 'Activate'} ${s.name}`, 'SUBJECT CATALOGUE',
        `<div class="notice warning">${s.isActive ? 'Inactive subjects cannot be chosen for new courses or student profiles. Existing courses and students keep it.'
          : 'The subject becomes available for new courses and student profiles.'}</div>${this.reasonField()}`,
        s.isActive ? 'Deactivate' : 'Activate', s.isActive, async form => {
          const reason = LiveAdminService.reason(form);
          if (!reason) return 'Enter a reason of 10–500 characters.';
          await firstValueFrom(this.api.patch(`/admin/catalog/subjects/${s.id}`, { isActive: !s.isActive, reason }));
          await done(s.isActive ? 'Subject deactivated.' : 'Subject activated.');
          return null;
        });
    }));
  }

  // ------------------------------------------------------------------ settings

  private async renderSettings() {
    const main = this.$('#content');
    const form = main?.querySelector<HTMLFormElement>('#settings-form');
    if (!main || !form) return;
    main.querySelector<HTMLElement>('[data-action=reset-demo]')?.style.setProperty('display', 'none');
    let policies: Policy[] = [];
    let status: SystemStatus | null = null;
    try {
      [policies, status] = await Promise.all([firstValueFrom(this.api.get<Policy[]>('/admin/pricing-policies')),
        firstValueFrom(this.api.get<SystemStatus>('/admin/system/status'))]);
    } catch (error) { this.toast(this.message(error), 'danger'); }
    if (!this.$('#settings-form')) return;
    const now = Date.now();
    const current = policies.find(p => p.isActive && Date.parse(p.effectiveFromUtc) <= now &&
      (!p.effectiveToUtc || Date.parse(p.effectiveToUtc) > now));
    const group = form.closest('.setting-group');
    group?.querySelector('h2')?.replaceChildren('Platform pricing');
    const intro = group?.querySelector('p');
    if (intro) intro.textContent = 'Fixed platform hourly rate and commission (tutors cannot set prices). Saving creates a new policy; existing orders keep their price.';
    form.innerHTML = `<div class="form-row">
        ${this.field('live-rate', 'Hourly rate (LKR)', this.input('live-rate', String(current?.hourlyRate ?? ''), 'number', 'min="1" step="0.01" required'))}
        ${this.field('live-commission', 'Platform commission (%)', this.input('live-commission', String(current?.commissionPercentage ?? 15), 'number', 'min="0" max="100" step="0.5" required'))}
      </div>
      ${this.field('live-capacity', 'Maximum batch capacity', this.input('live-capacity', String(current?.maximumBatchCapacity ?? 20), 'number', 'min="1" max="20" step="1"'),
        'Platform hard limit is 20 students per batch.')}
      <p class="muted"><small>${current ? `Current policy since ${esc(dateTime(current.effectiveFromUtc))}.` : 'No active pricing policy – checkout is blocked until one is saved.'}</small></p>
      <div class="field-error" id="settings-error" aria-live="polite"></div>
      <button class="btn btn-primary" type="submit">Save pricing</button>

      ${policies.length > 1 ? `<h3 style="margin-top:12px">Policy history</h3><div class="timeline" style="margin-top:10px">${policies.slice(0, 5).map(p => `
        <div class="timeline-item"><strong>${esc(money(p.hourlyRate))}/hour · ${esc(p.commissionPercentage)}%</strong>
        <small>from ${esc(dateTime(p.effectiveFromUtc))}${p.effectiveToUtc ? ' to ' + esc(dateTime(p.effectiveToUtc)) : ''}${p.isActive ? '' : ' · inactive'}</small></div>`).join('')}</div>` : ''}`;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      e.stopPropagation();
      const err = form.querySelector('#settings-error')!;
      const rate = Number(LiveAdminService.value(form, 'live-rate'));
      const commission = Number(LiveAdminService.value(form, 'live-commission'));
      const capacity = Number(LiveAdminService.value(form, 'live-capacity'));
      if (!(rate > 0) || !(commission >= 0 && commission <= 100) || !(capacity >= 1 && capacity <= 20)) {
        err.textContent = 'Enter a positive hourly rate, commission 0–100% and capacity 1–20.'; return;
      }
      try {
        await firstValueFrom(this.api.post('/admin/pricing-policies', { hourlyRate: rate, commissionPercentage: commission,
          maximumBatchCapacity: capacity, effectiveFromUtc: null }));
        this.toast('Pricing saved. New orders use the new rate.');
        void this.renderSettings();
      } catch (error) { err.textContent = this.message(error); }
    }, { once: true });
    void this.renderPlatformSettings(main);
    // Platform controls: no backend switches yet – show them as read-only facts.
    main.querySelectorAll<HTMLButtonElement>('.switch').forEach(s => {
      s.disabled = true;
      s.title = 'Enforced by the backend; not configurable here.';
      s.closest('.switch-row')?.querySelector('small')?.append(' · always on (enforced by the backend)');
    });
    if (status) {
      const card = [...main.querySelectorAll('.card.pad')].find(c => c.querySelector('h2')?.textContent?.includes('Security'));
      if (card) card.innerHTML = `<h2>Security &amp; integrations</h2>
        <div class="notice warning" style="margin:12px 0">Values reflect the running API. Sandbox providers are for development only.</div>
        ${([['Payment gateway', status.paymentGateway], ['Live classroom', status.liveClassroom], ['XACT question source', status.questionSource],
          ['OTP / Email provider', status.email], ['File storage', status.fileStorage]] as [string, string][]).map(([k, v], i) => `
          ${i ? '<div class="divider"></div>' : ''}<div class="row space"><span>${esc(k)}</span>
          <span class="pill ${v === 'Not connected' ? 'neutral' : 'success'}">${esc(v)}</span></div>`).join('')}
        <div class="divider"></div>
        <div class="row space"><span>Background jobs <small class="muted">(every 5 minutes: expire unpaid checkouts, live-class
          reminders, email retries, batch dates)</small></span><button class="btn btn-sm" data-live="run-jobs">Run now</button></div>`;
      card?.querySelector<HTMLButtonElement>('[data-live=run-jobs]')?.addEventListener('click', async e => {
        e.stopPropagation();
        const btn = e.currentTarget as HTMLButtonElement;
        btn.disabled = true;
        try {
          const r = await firstValueFrom(this.api.post<{ expiredOrders: number; releasedSeatHolds: number; remindersSent: number;
            emailsRetried: number; batchesUpdated: number }>('/admin/system/run-jobs', {}));
          this.toast(`Jobs done · ${r.expiredOrders} checkouts expired · ${r.remindersSent} reminders · ${r.emailsRetried} emails retried · ${r.batchesUpdated} batches updated.`);
        } catch (error) { this.toast(this.message(error), 'danger'); }
        finally { btn.disabled = false; }
      });
    }
  }
  // =============================================================================================== B: added admin screens

  /** Reason modal posting `{ reason, ...extra }`; `after` receives the API response. */
  private reasonPost<T>(title: string, eyebrow: string, intro: string, confirm: string, danger: boolean, url: string,
                        done: string, after: (r: T) => void | Promise<void>, extra = '',
                        body: (form: HTMLFormElement) => Record<string, unknown> = () => ({})) {
    this.modal(title, eyebrow, `${intro}${extra}${this.reasonField()}`, confirm, danger, async form => {
      const reason = LiveAdminService.reason(form);
      if (!reason) return 'Enter a reason of 10–500 characters.';
      const r = await firstValueFrom(this.api.post<T>(url, { reason, ...body(form) }));
      this.toast(done);
      await after(r);
      return null;
    });
  }

  /** Sidebar counters that should reflect live data (prototype shows fixed numbers). */
  private async updateBadges(frame: HTMLElement) {
    const badge = frame.querySelector<HTMLElement>('[data-nav=teacher-applications] .nav-count');
    if (!badge) return;
    try {
      const s = await firstValueFrom(this.api.get<{ awaitingPrecheck: number; awaitingFinal: number }>('/admin/tutor-verification/stats'));
      const n = s.awaitingPrecheck + s.awaitingFinal;
      badge.textContent = String(n);
      badge.style.display = n ? '' : 'none';
      badge.title = 'Applications waiting for an admin decision';
    } catch { /* keep the prototype value */ }
  }

  // ------------------------------------------------------------------ live classes

  private async openSession(id: string) {
    let s = this.loadedRow<SessionRow>('live-classes', id, x => x.id);
    if (!s) s = (await firstValueFrom(this.api.get<Paged<SessionRow>>('/admin/live-sessions?pageSize=100')).catch(() => null))?.items.find(x => x.id === id);
    if (!s) { this.toast('Session not found.', 'danger'); return; }
    this.paintSession(s);
  }

  private paintSession(s: SessionRow) {
    const footer = [
      s.flaggedAtUtc ? '<button class="btn" data-session="clear">Clear flag</button>' : '<button class="btn" data-session="flag">Flag for review</button>',
      s.status === 'Scheduled' ? '<button class="btn btn-danger" data-session="cancel">Cancel session</button>' : ''].join('');
    const layer = this.drawer(`Live Classes · ${shortId('LS', s.id)}`, s.title, `${s.classTitle} · ${s.batchName}`,
      opsPill(s.status, SESSION_STATUS) + (s.flaggedAtUtc ? ' <span class="pill danger">Flagged</span>' : ''), `
        ${s.flaggedAtUtc ? `<div class="notice warning"><strong>Flagged ${esc(dateTime(s.flaggedAtUtc))}.</strong> ${esc(s.flagReason ?? '')}</div><div class="divider"></div>` : ''}
        ${s.cancellationReason ? `<div class="notice warning"><strong>Cancelled.</strong> ${esc(s.cancellationReason)}</div><div class="divider"></div>` : ''}
        <h3>Session</h3>${this.grid([
          ['Class', `${esc(s.classTitle)} <small>${esc(s.classCode)}</small>`], ['Batch', esc(s.batchName)], ['Tutor', esc(s.tutorName)],
          ['Scheduled', `${esc(dateTime(s.scheduledStartAtUtc))} – ${esc(new Date(s.scheduledEndAtUtc).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))}`],
          ['Started', esc(s.actualStartAtUtc ? dateTime(s.actualStartAtUtc) : '—')], ['Ended', esc(s.actualEndAtUtc ? dateTime(s.actualEndAtUtc) : '—')],
          ['Attendance', `${esc(s.attendees)} of ${esc(s.enrolledStudents)} enrolled`], ['Free trial bookings', esc(s.trialBookings)]])}
        <div class="divider"></div><div class="notice">Cancelling notifies enrolled students, the tutor and any free-trial students.
          Flags are internal review markers and do not change the session.</div>`,
      footer || '<small class="muted">No actions for this session.</small>');
    if (!layer) return;
    const after = async (r: SessionRow) => { void this.loadList('live-classes'); this.paintSession(r); };
    const intro = `<p><strong>${esc(s.title)}</strong> · ${esc(dateTime(s.scheduledStartAtUtc))}</p>`;
    this.wire(layer, '[data-session=flag]', () => this.reasonPost<SessionRow>('Flag session for review', 'LIVE CLASSES', intro,
      'Flag session', false, `/admin/live-sessions/${s.id}/flag`, 'Session flagged.', after));
    this.wire(layer, '[data-session=clear]', () => this.reasonPost<SessionRow>('Clear review flag', 'LIVE CLASSES', intro,
      'Clear flag', false, `/admin/live-sessions/${s.id}/clear-flag`, 'Flag cleared.', after));
    this.wire(layer, '[data-session=cancel]', () => this.reasonPost<SessionRow>('Cancel live session', 'CONFIRM DECISION',
      `${intro}<div class="notice warning">Students and the tutor are notified with your reason. This cannot be undone.</div>`,
      'Cancel session', true, `/admin/live-sessions/${s.id}/cancel`, 'Session cancelled and participants notified.', after));
  }

  // ------------------------------------------------------------------ enrollments

  private async openEnrollment(id: string) {
    let e = this.loadedRow<EnrollmentRow>('enrollments', id, x => x.id);
    if (!e) e = (await firstValueFrom(this.api.get<Paged<EnrollmentRow>>('/admin/enrollments?pageSize=100')).catch(() => null))?.items.find(x => x.id === id);
    if (!e) { this.toast('Enrollment not found.', 'danger'); return; }
    this.paintEnrollment(e);
  }

  private paintEnrollment(e: EnrollmentRow) {
    const footer = e.status === 'OnHold' ? '<button class="btn btn-primary" data-enrol="release">Release hold</button>'
      : e.status === 'Active' ? '<button class="btn btn-danger" data-enrol="hold">Put on hold</button>' : '';
    const layer = this.drawer(`Enrollments · ${shortId('EN', e.id)}`, e.studentName, `${e.classTitle} · ${e.batchName}`,
      opsPill(e.status, ENROLL_STATUS), `
        ${e.onHoldAtUtc ? `<div class="notice warning"><strong>On hold since ${esc(dateTime(e.onHoldAtUtc))}.</strong> ${esc(e.holdReason ?? '')}</div><div class="divider"></div>` : ''}
        <h3>Enrollment</h3>${this.grid([
          ['Student', `${esc(e.studentName)} <small>${esc(e.studentCode)}</small>`], ['Class', `${esc(e.classTitle)} <small>${esc(e.classCode)}</small>`],
          ['Batch', `${esc(e.batchName)} <small>${esc(e.batchStatus)}</small>`], ['Enrolled', esc(dateTime(e.enrolledAtUtc))],
          ['Access from', esc(dateTime(e.accessStartsAtUtc))], ['Access until', esc(e.accessEndsAtUtc ? dateTime(e.accessEndsAtUtc) : 'End of batch')],
          ['Amount paid', esc(e.amountPaid === null ? '—' : money(e.amountPaid))], ['Order', esc(e.orderId ? shortId('OR', e.orderId) : '—')]])}
        <div class="divider"></div><div class="notice">A hold pauses live classes, materials and XACT papers for this enrollment
          (for example during a payment dispute). Releasing it restores access; the student is notified both times.</div>`,
      `<button class="btn" data-enrol="student">Open student</button>${footer}`);
    if (!layer) return;
    const after = async (r: EnrollmentRow) => { void this.loadList('enrollments'); this.paintEnrollment(r); };
    const intro = `<p><strong>${esc(e.studentName)}</strong> · ${esc(e.classTitle)} · ${esc(e.batchName)}</p>`;
    this.wire(layer, '[data-enrol=student]', () => void this.openStudentDetail(e.studentId));
    this.wire(layer, '[data-enrol=hold]', () => this.reasonPost<EnrollmentRow>('Put enrollment on hold', 'CONFIRM DECISION',
      `${intro}<div class="notice warning">The student loses access until the hold is released.</div>`, 'Put on hold', true,
      `/admin/enrollments/${e.id}/hold`, 'Enrollment on hold.', after));
    this.wire(layer, '[data-enrol=release]', () => this.reasonPost<EnrollmentRow>('Release hold', 'CONFIRM DECISION', intro,
      'Release hold', false, `/admin/enrollments/${e.id}/release`, 'Access restored.', after));
  }

  // ------------------------------------------------------------------ assessments

  private async openPaper(id: string) {
    const row = this.loadedRow<PaperRow>('assessments', id, x => x.id);
    this.overlay(`<section class="drawer" role="dialog" aria-modal="true"><div class="drawer-body"><p class="muted">Loading paper…</p></div></section>`, 'drawer');
    const detail = await firstValueFrom(this.api.get<{ questions: PaperQuestion[] }>(`/admin/assessments/${id}`)).catch(() => null);
    const p = row ?? (await firstValueFrom(this.api.get<Paged<PaperRow>>('/admin/assessments?pageSize=100')).catch(() => null))?.items.find(x => x.id === id);
    if (!p) { this.drawerError(new Error('Paper not found'), 'Assessments'); return; }
    this.paintPaper(p, detail?.questions ?? null);
  }

  private paintPaper(p: PaperRow, questions: PaperQuestion[] | null) {
    const actions: [string, string, string, boolean][] = p.status === 'Published'
      ? [['Draft', 'Request corrections', 'Corrections requested. The tutor has been notified.', false],
         ['Archived', 'Withdraw paper', 'Paper withdrawn and open assignments closed.', true]]
      : p.status === 'Draft' ? [['Published', 'Approve again', 'Paper available to assign again.', false],
         ['Archived', 'Withdraw paper', 'Paper withdrawn.', true]] : [['Published', 'Restore paper', 'Paper restored.', false]];
    const layer = this.drawer(`Assessments · ${shortId('XP', p.id)}`, p.title, `${p.subjectName} · ${p.medium} · ${p.tutorName}`,
      opsPill(p.status, PAPER_STATUS), `
        <h3>Paper</h3>${this.grid([['Tutor', `${esc(p.tutorName)} <small>${esc(p.tutorCode)}</small>`], ['Questions', esc(p.questionCount)],
          ['Duration', `${esc(p.durationMinutes)} minutes`], ['Created', esc(dateTime(p.createdAtUtc))],
          ['Students assigned', esc(p.assignedStudents)], ['Submitted attempts', esc(p.submittedAttempts)],
          ['Average score', esc(p.averageScore === null ? '—' : p.averageScore + '%')]])}
        <div class="divider"></div><h3>Questions</h3>
        ${questions === null ? '<p class="muted">Question text is unavailable (XACT question source not connected).</p>'
          : questions.length ? `<ol style="margin:12px 0 0;padding-left:20px">${questions.map(q => `<li style="margin-bottom:12px">
            <p style="margin:0 0 6px">${esc(q.stem)}</p><ul style="margin:0;padding-left:18px">${q.options.map((o, i) =>
              `<li${q.correctOption === i ? ' style="font-weight:700;color:#047857"' : ''}>${esc(o)}${q.correctOption === i ? ' ✓' : ''}</li>`).join('')}</ul>
            ${q.explanation ? `<small class="muted">${esc(q.explanation)}</small>` : ''}</li>`).join('')}</ol>`
          : '<p class="muted">This paper has no questions.</p>'}`,
      actions.map(([s, label, , danger]) => `<button class="btn ${danger ? 'btn-danger' : s === 'Published' ? 'btn-primary' : ''}" data-paper="${s}">${esc(label)}</button>`).join(''));
    if (!layer) return;
    for (const [status, label, done, danger] of actions)
      this.wire(layer, `[data-paper=${status}]`, () => this.modal(label, 'ASSESSMENT REVIEW',
        `<p><strong>${esc(p.title)}</strong> · ${esc(p.tutorName)}</p>${status === 'Draft'
          ? '<div class="notice warning">The tutor is told what to fix and cannot assign the paper until an admin approves it again.</div>' : ''}
         ${this.reasonField(status === 'Draft' ? 'Sent to the tutor (10–500 characters).' : undefined)}`, label, danger, async form => {
          const reason = LiveAdminService.reason(form);
          if (!reason) return 'Enter a reason of 10–500 characters.';
          const r = await firstValueFrom(this.api.post<PaperRow>(`/admin/assessments/${p.id}/status`, { status, reason }));
          this.toast(done);
          void this.loadList('assessments');
          this.paintPaper(r, questions);
          return null;
        }));
  }

  // ------------------------------------------------------------------ announcements

  private openAnnouncement(id: string) {
    const a = this.loadedRow<AnnouncementRow>('announcements', id, x => x.id);
    if (a) this.paintAnnouncement(a);
  }

  private paintAnnouncement(a: AnnouncementRow) {
    const footer = a.status === 'Draft'
      ? '<button class="btn" data-ann="edit">Edit draft</button><button class="btn btn-primary" data-ann="publish">Publish now</button>'
      : a.status === 'Published' ? '<button class="btn" data-ann="archive">Archive</button>' : '<small class="muted">Archived announcements are read-only.</small>';
    const layer = this.drawer('Announcements', a.title, AUDIENCE[a.audience] ?? a.audience, opsPill(a.status, ANN_STATUS), `
      <p style="white-space:pre-wrap">${esc(a.body)}</p><div class="divider"></div>
      ${this.grid([['Audience', esc(AUDIENCE[a.audience] ?? a.audience)], ['Created by', esc(a.createdBy)], ['Created', esc(dateTime(a.createdAtUtc))],
        ['Published', esc(a.publishedAtUtc ? dateTime(a.publishedAtUtc) : '—')], ['Recipients', esc(a.status === 'Published' || a.status === 'Archived' ? a.recipientCount : '—')]])}
      ${a.status === 'Draft' ? '<div class="divider"></div><div class="notice warning">Publishing sends an in-app notification to every active user in the audience. Published announcements cannot be edited.</div>' : ''}`,
      footer);
    if (!layer) return;
    const act = async (verb: 'publish' | 'archive', done: string) => {
      try {
        const r = await firstValueFrom(this.api.post<AnnouncementRow>(`/admin/announcements/${a.id}/${verb}`, {}));
        this.toast(done);
        void this.loadList('announcements');
        this.paintAnnouncement(r);
      } catch (error) { this.toast(this.message(error), 'danger'); }
    };
    this.wire(layer, '[data-ann=edit]', () => this.announcementModal(a));
    this.wire(layer, '[data-ann=publish]', () => this.modal('Publish announcement', 'CONFIRM', `<p><strong>${esc(a.title)}</strong></p>
      <div class="notice warning">Sends now to: ${esc(AUDIENCE[a.audience] ?? a.audience)}.</div>`, 'Publish now', false, async () => {
        await act('publish', 'Announcement published.');
        return null;
      }));
    this.wire(layer, '[data-ann=archive]', () => void act('archive', 'Announcement archived.'));
  }

  private announcementModal(a: AnnouncementRow | null) {
    this.modal(a ? 'Edit announcement' : 'New announcement', 'ANNOUNCEMENTS', `
      ${this.field('live-title', 'Title <span style="color:#be123c">*</span>', this.input('live-title', a?.title ?? '', 'text', 'maxlength="200"'))}
      ${this.field('live-audience', 'Audience', this.select('live-audience', Object.entries(AUDIENCE).map(([value, label]) => ({ value, label })), a?.audience ?? 'All'))}
      ${this.field('live-body', 'Message <span style="color:#be123c">*</span>', `<textarea class="textarea" id="live-body" name="live-body" maxlength="4000"
        style="min-height:140px" placeholder="What should students and/or tutors know?">${esc(a?.body ?? '')}</textarea>`, '10–4000 characters. Saved as a draft; publish from the details panel.')}`,
      a ? 'Save draft' : 'Create draft', false, async form => {
        const v = (n: string) => LiveAdminService.value(form, n);
        if (v('live-title').length < 3 || v('live-body').length < 10) return 'Enter a title (3+ characters) and a message (10+ characters).';
        const body = { title: v('live-title'), body: v('live-body'), audience: v('live-audience') };
        const r = a ? await firstValueFrom(this.api.patch<AnnouncementRow>(`/admin/announcements/${a.id}`, body))
          : await firstValueFrom(this.api.post<AnnouncementRow>('/admin/announcements', body));
        this.toast(a ? 'Draft saved.' : 'Draft created. Review it and publish when ready.');
        void this.loadList('announcements');
        this.paintAnnouncement(r);
        return null;
      });
  }

  // ------------------------------------------------------------------ free trials

  private openTrial(id: string) {
    const t = this.loadedRow<TrialRow>('trial-classes', id, x => x.id);
    if (t) this.paintTrial(t);
  }

  private paintTrial(t: TrialRow) {
    const footer = t.status === 'Booked'
      ? '<button class="btn btn-danger" data-trial="Cancelled">Cancel</button><button class="btn btn-primary" data-trial="Confirmed">Confirm trial</button>'
      : t.status === 'Confirmed' ? '<button class="btn btn-danger" data-trial="Cancelled">Cancel</button><button class="btn btn-primary" data-trial="Completed">Mark completed</button>'
        : '<small class="muted">No further action.</small>';
    const layer = this.drawer(`Free Trials · ${shortId('TR', t.id)}`, t.studentName, `${t.classTitle} · ${t.sessionTitle}`,
      opsPill(t.status, TRIAL_STATUS), `
        ${this.grid([['Student', `${esc(t.studentName)} <small>${esc(t.studentCode)}</small>`], ['Class', `${esc(t.classTitle)} <small>${esc(t.classCode)}</small>`],
          ['Batch', esc(t.batchName)], ['Session', esc(t.sessionTitle)], ['Starts', esc(dateTime(t.sessionStartAtUtc))], ['Tutor', esc(t.tutorName)],
          ['Booked', esc(dateTime(t.createdAtUtc))], ['Note', esc(t.note ?? '—')]])}
        <div class="divider"></div><div class="notice">A confirmed trial lets the student join that one live session. Unconfirmed trials are
          cancelled automatically when the session starts; confirmed ones complete when the session ends.</div>`, footer);
    if (!layer) return;
    const labels: Record<string, [string, string, boolean]> = {
      Confirmed: ['Confirm trial', 'Trial confirmed. The student has been notified.', false],
      Completed: ['Mark trial completed', 'Trial marked completed.', false],
      Cancelled: ['Cancel trial', 'Trial cancelled. The student has been notified.', true] };
    layer.querySelectorAll<HTMLElement>('[data-trial]').forEach(btn => btn.addEventListener('click', () => {
      const status = btn.dataset['trial']!;
      const [title, done, danger] = labels[status];
      this.modal(title, 'FREE TRIAL', `<p><strong>${esc(t.studentName)}</strong> · ${esc(t.sessionTitle)}</p>
        ${this.field('live-note', status === 'Cancelled' ? 'Reason <span style="color:#be123c">*</span>' : 'Note (optional)',
          `<textarea class="textarea" id="live-note" name="live-note" maxlength="500"></textarea>`,
          status === 'Cancelled' ? 'Sent to the student (10–500 characters).' : '')}`, title, danger, async form => {
        const note = LiveAdminService.value(form, 'live-note');
        if (status === 'Cancelled' && note.length < 10) return 'Enter a reason of at least 10 characters.';
        const r = await firstValueFrom(this.api.patch<TrialRow>(`/admin/trials/${t.id}`, { status, note: note || null }));
        this.toast(done);
        void this.loadList('trial-classes');
        this.paintTrial(r);
        return null;
      });
    }));
  }

  private async trialModal() {
    let students: StudentRow[]; let sessions: SessionRow[];
    try {
      [students, sessions] = await Promise.all([
        firstValueFrom(this.api.get<Paged<StudentRow>>('/admin/students?pageSize=100&status=Active&sort=name')).then(p => p.items),
        firstValueFrom(this.api.get<Paged<SessionRow>>('/admin/live-sessions?pageSize=100&status=Upcoming')).then(p => p.items)]);
    } catch (error) { this.toast(this.message(error), 'danger'); return; }
    if (!students.length || !sessions.length) {
      this.toast(!students.length ? 'No active students to book for.' : 'No upcoming live sessions. Schedule one from Subjects first.', 'danger');
      return;
    }
    this.modal('Book a free trial', 'FREE TRIALS', `
      ${this.field('live-student', 'Student', this.select('live-student', students.map(s => ({ value: s.studentId, label: `${s.fullName} · ${s.studentCode}` }))))}
      ${this.field('live-session', 'Live session', this.select('live-session', sessions.map(s => ({ value: s.id,
        label: `${s.classTitle} · ${s.title} · ${dateTime(s.scheduledStartAtUtc)}` }))))}
      <small class="muted">Admin bookings are confirmed immediately. The student must not already be enrolled in the batch and must have
        trial allowance left (Settings).</small>`, 'Book trial', false, async form => {
        const r = await firstValueFrom(this.api.post<TrialRow>('/admin/trials',
          { studentId: LiveAdminService.value(form, 'live-student'), liveSessionId: LiveAdminService.value(form, 'live-session') }));
        this.toast('Free trial booked and confirmed.');
        void this.loadList('trial-classes');
        this.paintTrial(r);
        return null;
      });
  }

  // ------------------------------------------------------------------ custom screens: roles, analytics, tutor messages

  /** Replaces everything below the page head with live content (custom-layout screens). */
  private customBody(key: string, description: string, html: string): HTMLElement | null {
    const main = this.$('#content');
    const head = main?.querySelector('.page-head');
    if (!main || !head) return null;
    main.setAttribute('data-live-page-key', key);
    const desc = head.querySelector('p');
    if (desc) desc.textContent = description;
    while (head.nextElementSibling) head.nextElementSibling.remove();
    const body = document.createElement('div');
    body.dataset['liveBody'] = key;
    body.innerHTML = html;
    main.appendChild(body);
    body.addEventListener('click', e => e.stopPropagation());
    return body;
  }

  private headButton(label: string, attr: string, primary = true): HTMLButtonElement | null {
    const head = this.$('#content .head-actions');
    if (!head) return null;
    head.querySelectorAll(`[data-live=${attr}]`).forEach(b => b.remove());
    const b = document.createElement('button');
    b.className = `btn ${primary ? 'btn-primary' : ''}`;
    b.dataset['live'] = attr;
    b.innerHTML = label;
    head.appendChild(b);
    return b;
  }

  private async renderRoles() {
    const body = this.customBody('roles', 'Staff accounts and what each role can do · live data', '<p class="muted">Loading staff…</p>');
    if (!body) return;
    const add = this.headButton(`${ICON_PLUS} Invite staff`, 'add-staff');
    add?.addEventListener('click', e => { e.stopPropagation(); this.staffModal(); });
    let staff: StaffRow[]; let roles: { role: string; description: string; permissions: string[] }[];
    try {
      [staff, roles] = await Promise.all([
        firstValueFrom(this.api.get<Paged<StaffRow>>('/admin/staff?pageSize=100')).then(p => p.items),
        firstValueFrom(this.api.get<typeof roles>('/admin/roles'))]);
    } catch (error) { body.innerHTML = `<div class="notice warning">${esc(this.message(error))}</div>`; return; }
    if (!this.$('[data-live-body=roles]')) return;
    body.innerHTML = `<section class="card pad"><h2>Staff accounts</h2><p>Admins and HR reviewers. Role changes sign the person out so new permissions apply immediately.</p>
      <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Name</th><th>Roles</th><th>Status</th><th>Since</th><th>Action</th></tr></thead><tbody>
      ${staff.map(s => `<tr><td><strong>${esc(s.fullName)}</strong><small>${esc(s.email)}${s.userId === this.userId ? ' · you' : ''}</small></td>
        <td>${s.roles.map(r => `<span class="pill ${r === 'Admin' ? 'success' : ''}">${esc(r === 'HR' ? 'HR reviewer' : 'Administrator')}</span>`).join(' ')}</td>
        <td>${pill(s.status)}</td><td>${esc(date(s.createdAtUtc))}</td>
        <td><div class="row" style="gap:6px">${s.userId === this.userId ? '' : `<button class="btn btn-sm" data-staff-roles="${esc(s.userId)}">Change roles</button>
          <button class="btn btn-sm ${s.status === 'Suspended' ? '' : 'btn-danger'}" data-staff-status="${esc(s.userId)}">${s.status === 'Suspended' ? 'Reactivate' : 'Suspend'}</button>`}</div></td></tr>`).join('')}
      </tbody></table></div></section>
      <section class="card pad" style="margin-top:18px"><h2>Role permissions</h2><p>Enforced by the API on every request.</p>
      <div class="matrix"><table><thead><tr><th>Role</th><th>Can do</th></tr></thead><tbody>
      ${roles.map(r => `<tr><td><strong>${esc(r.role === 'HR' ? 'HR reviewer' : 'Administrator')}</strong><small>${esc(r.description)}</small></td>
        <td>${r.permissions.map(p => `<div>✓ ${esc(p)}</div>`).join('')}</td></tr>`).join('')}</tbody></table></div></section>`;
    body.querySelectorAll<HTMLElement>('[data-staff-roles]').forEach(b => b.addEventListener('click', () => {
      const s = staff.find(x => x.userId === b.dataset['staffRoles'])!;
      this.modal('Change roles', 'ROLES & PERMISSIONS', `<p><strong>${esc(s.fullName)}</strong> · ${esc(s.email)}</p>
        ${['Admin', 'HR'].map(r => `<label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" name="live-role" value="${r}"
          ${s.roles.includes(r) ? 'checked' : ''}> ${r === 'HR' ? 'HR reviewer (tutor interviews)' : 'Administrator (full access)'}</label>`).join('')}
        ${this.reasonField()}`, 'Save roles', false, async form => {
          const roles = [...form.querySelectorAll<HTMLInputElement>('input[name=live-role]:checked')].map(c => c.value);
          const reason = LiveAdminService.reason(form);
          if (!roles.length) return 'Choose at least one role (suspend the account to remove access).';
          if (!reason) return 'Enter a reason of 10–500 characters.';
          await firstValueFrom(this.api.put(`/admin/staff/${s.userId}/roles`, { roles, reason }));
          this.toast('Roles updated. The staff member has been signed out.');
          void this.renderRoles();
          return null;
        });
    }));
    body.querySelectorAll<HTMLElement>('[data-staff-status]').forEach(b => b.addEventListener('click', () => {
      const s = staff.find(x => x.userId === b.dataset['staffStatus'])!;
      this.statusModal(s.fullName, s.email, s.userId, s.status === 'Suspended' ? 'Active' : 'Suspended', 'staff member', () => this.renderRoles());
    }));
  }

  private staffModal() {
    this.modal('Invite staff member', 'ROLES & PERMISSIONS', `
      ${this.field('live-name', 'Full name <span style="color:#be123c">*</span>', this.input('live-name', '', 'text', 'maxlength="200"'))}
      ${this.field('live-email', 'Email <span style="color:#be123c">*</span>', this.input('live-email', '', 'email', 'maxlength="256"'))}
      <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" name="live-role" value="Admin"> Administrator (full access)</label>
      <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" name="live-role" value="HR" checked> HR reviewer (tutor interviews)</label>
      <small class="muted">An email invitation lets them set their own password.</small>`, 'Send invitation', false, async form => {
        const roles = [...form.querySelectorAll<HTMLInputElement>('input[name=live-role]:checked')].map(c => c.value);
        const fullName = LiveAdminService.value(form, 'live-name');
        const email = LiveAdminService.value(form, 'live-email');
        if (!fullName || !email) return 'Name and email are required.';
        if (!roles.length) return 'Choose at least one role.';
        await firstValueFrom(this.api.post('/admin/staff', { fullName, email, roles }));
        this.toast('Invitation sent.');
        void this.renderRoles();
        return null;
      });
  }

  private analyticsDays = 30;

  private async renderAnalytics() {
    const body = this.customBody('analytics', 'Platform performance from live data', '<p class="muted">Loading report…</p>');
    if (!body) return;
    const exportBtn = this.$<HTMLButtonElement>('#content [data-action=export-analytics]');
    let report: Report;
    try { report = await firstValueFrom(this.api.get<Report>(`/admin/reports/summary?days=${this.analyticsDays}`)); }
    catch (error) { body.innerHTML = `<div class="notice warning">${esc(this.message(error))}</div>`; return; }
    if (!this.$('[data-live-body=analytics]')) return;
    const max = Math.max(1, ...report.daily.map(d => d.revenue));
    const days = report.daily.length > 31 ? report.daily.filter((_, i) => i % Math.ceil(report.daily.length / 31) === 0) : report.daily;
    const kpi = (label: string, value: string, foot: string, color: string) => `<div class="card kpi"><div class="kpi-top"><span class="label">${esc(label)}</span>
      <div class="kpi-icon ${color}"></div></div><div class="number">${esc(value)}</div><div class="foot"><span>${esc(foot)}</span></div></div>`;
    body.innerHTML = `<div class="row" style="gap:8px;margin:0 0 14px">${[7, 30, 90, 365].map(d =>
        `<button class="btn btn-sm ${d === this.analyticsDays ? 'btn-primary' : ''}" data-days="${d}">Last ${d} days</button>`).join('')}</div>
      <div class="kpis">${kpi('Net revenue', money(report.netRevenue), `${money(report.revenue)} paid · ${money(report.refundsPaid)} refunded`, 'green')}
        ${kpi('New enrollments', String(report.newEnrollments), `${report.newStudents} new students`, 'violet')}
        ${kpi('Sessions delivered', String(report.sessionsDelivered), `${report.sessionsCancelled} cancelled · ${report.attendanceRate}% attendance`, 'amber')}
        ${kpi('Tutor payouts', money(report.payoutsProcessed), `${report.tutorsApproved} tutors approved`, '')}</div>
      <div class="analytics-grid"><section class="card"><div class="section-head"><div><h2>Daily revenue</h2>
        <p>Verified payments · ${esc(date(report.fromUtc))} – ${esc(date(report.toUtc))}</p></div></div>
        <div class="chart-pad"><div class="chart-bars">${days.map(d => `<div class="chart-col" style="--bar-height:${(d.revenue / max * 100).toFixed(1)}%">
          <div class="tip">${esc(money(d.revenue))} · ${esc(d.enrollments)} enrolments</div>
          <div class="chart-bar" style="height:${(d.revenue / max * 100).toFixed(1)}%" title="${esc(d.date)}: ${esc(money(d.revenue))}"></div></div>`).join('')}</div></div></section>
        <section class="card pad"><h2>Operations</h2>${this.grid([['Payments', esc(report.payments)], ['Free trials booked', esc(report.trialsBooked)],
          ['Free trials completed', esc(report.trialsCompleted)], ['Support cases opened', esc(report.supportCasesOpened)],
          ['Attendance rate', esc(report.attendanceRate + '%')], ['Refunds paid', esc(money(report.refundsPaid))]])}</section></div>
      <section class="card pad" style="margin-top:18px"><h2>Top classes</h2>
        ${report.topClasses.length ? `<div class="table-wrap"><table><thead><tr><th>Class</th><th>Tutor</th><th>Enrollments</th><th>Revenue</th></tr></thead><tbody>
        ${report.topClasses.map(c => `<tr><td><strong>${esc(c.title)}</strong><small>${esc(c.classCode)}</small></td><td>${esc(c.tutorName)}</td>
          <td>${esc(c.enrollments)}</td><td>${esc(money(c.revenue))}</td></tr>`).join('')}</tbody></table></div>`
          : '<p class="muted">No enrollments or payments in this period.</p>'}</section>`;
    body.querySelectorAll<HTMLElement>('[data-days]').forEach(b => b.addEventListener('click', () => {
      this.analyticsDays = Number(b.dataset['days']);
      void this.renderAnalytics();
    }));
    if (exportBtn) {
      const fresh = exportBtn.cloneNode(true) as HTMLButtonElement; // drop the prototype's handler
      exportBtn.replaceWith(fresh);
      fresh.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        const rows = [['Date', 'Revenue (LKR)', 'Enrollments', 'Sessions delivered'],
          ...report.daily.map(d => [d.date, d.revenue, d.enrollments, d.sessionsDelivered]),
          [], ['Summary', ''], ['Revenue', report.revenue], ['Refunds paid', report.refundsPaid], ['Net revenue', report.netRevenue],
          ['New enrollments', report.newEnrollments], ['New students', report.newStudents], ['Sessions delivered', report.sessionsDelivered],
          ['Attendance rate %', report.attendanceRate], ['Payouts processed', report.payoutsProcessed]];
        const csv = rows.map(r => r.map(v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v)).join(',')).join('\r\n');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
        link.download = `ur-guru-report-${this.analyticsDays}d-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        this.toast('Report downloaded.');
      });
    }
  }

  private openThreadId: string | null = null;

  private async renderTutorMessages() {
    const body = this.customBody('tutor-messages', 'Conversations with tutors · live data', '<p class="muted">Loading conversations…</p>');
    if (!body) return;
    let threads: ThreadRow[]; let tutors: TutorRow[];
    try {
      [threads, tutors] = await Promise.all([
        firstValueFrom(this.api.get<Paged<ThreadRow>>('/admin/tutor-messages?pageSize=100')).then(p => p.items),
        firstValueFrom(this.api.get<Paged<TutorRow>>('/admin/tutors?pageSize=100&sort=name')).then(p => p.items)]);
    } catch (error) { body.innerHTML = `<div class="notice warning">${esc(this.message(error))}</div>`; return; }
    if (!this.$('[data-live-body=tutor-messages]')) return;
    this.openThreadId ??= threads[0]?.tutorId ?? null;
    body.innerHTML = `<div style="display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:18px;align-items:start">
      <section class="card pad"><h2>Conversations</h2>
        ${this.field('live-new-thread', 'Message a tutor', this.select('live-new-thread', [{ value: '', label: 'Choose a tutor…' },
          ...tutors.map(t => ({ value: t.tutorId, label: `${t.fullName} · ${t.tutorCode}` }))]))}
        <div data-threads style="margin-top:10px">${threads.length ? threads.map(t => `<button class="btn" data-thread="${esc(t.tutorId)}"
          style="display:block;width:100%;text-align:left;margin-bottom:8px;${t.tutorId === this.openThreadId ? 'border-color:#4f46e5;background:#eef2ff' : ''}">
          <strong>${esc(t.tutorName)}</strong> ${t.unread ? `<span class="pill warning">${esc(t.unread)} new</span>` : ''}
          <small style="display:block" class="muted">${esc(t.lastFromAdmin ? 'You: ' : '')}${esc(t.lastMessage ?? '')}</small>
          <small class="muted">${esc(t.lastAtUtc ? dateTime(t.lastAtUtc) : '')}</small></button>`).join('')
          : '<p class="muted">No conversations yet.</p>'}</div></section>
      <section class="card setting-group" data-thread-pane><p class="muted">Choose a conversation.</p></section></div>`;
    body.querySelectorAll<HTMLElement>('[data-thread]').forEach(b => b.addEventListener('click', () => {
      this.openThreadId = b.dataset['thread']!;
      void this.renderTutorMessages();
    }));
    body.querySelector<HTMLSelectElement>('#live-new-thread')?.addEventListener('change', e => {
      const v = (e.target as HTMLSelectElement).value;
      if (v) { this.openThreadId = v; void this.renderTutorMessages(); }
    });
    if (this.openThreadId) void this.paintThread(this.openThreadId);
  }

  private async paintThread(tutorId: string) {
    const pane = this.$<HTMLElement>('[data-thread-pane]');
    if (!pane) return;
    let thread: Thread;
    try { thread = await firstValueFrom(this.api.get<Thread>(`/admin/tutor-messages/${tutorId}`)); }
    catch (error) { pane.innerHTML = `<div class="notice warning">${esc(this.message(error))}</div>`; return; }
    pane.innerHTML = `<h2>${esc(thread.tutorName)} <small class="muted">${esc(thread.tutorCode)}</small></h2>
      <div role="log" aria-label="Conversation with tutor" style="max-height:420px;overflow:auto;margin:12px 0">
      ${thread.messages.length ? thread.messages.map(m => `<div style="margin:8px 0;display:flex;justify-content:${m.fromAdmin ? 'flex-end' : 'flex-start'}">
        <div style="max-width:78%;padding:10px 12px;border-radius:12px;background:${m.fromAdmin ? '#eef2ff' : '#f3f4f6'}">
        <small class="muted">${esc(m.senderName)} · ${esc(dateTime(m.createdAtUtc))}${m.fromAdmin ? (m.readAtUtc ? ' · read' : ' · sent') : ''}</small>
        <p style="margin:4px 0 0;white-space:pre-wrap">${esc(m.body)}</p></div></div>`).join('') : '<p>No messages yet. Start the conversation below.</p>'}</div>
      <form data-live-reply novalidate><div class="field"><label for="tutor-reply">Message to tutor</label>
        <textarea class="textarea" id="tutor-reply" maxlength="4000" required></textarea></div>
        <div class="field-error" data-live-error aria-live="polite"></div>
        <button class="btn btn-primary" type="submit">Send message</button></form>`;
    const log = pane.querySelector('[role=log]');
    if (log) log.scrollTop = log.scrollHeight;
    const form = pane.querySelector<HTMLFormElement>('[data-live-reply]')!;
    form.addEventListener('submit', async e => {
      e.preventDefault(); e.stopPropagation();
      const text = form.querySelector<HTMLTextAreaElement>('#tutor-reply')!.value.trim();
      const err = form.querySelector<HTMLElement>('[data-live-error]')!;
      if (!text) { err.textContent = 'Write a message first.'; return; }
      const btn = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
      btn.disabled = true;
      try {
        await firstValueFrom(this.api.post(`/admin/tutor-messages/${tutorId}`, { body: text }));
        this.toast('Message sent. The tutor gets an in-app notification.');
        void this.renderTutorMessages();
      } catch (error) { err.textContent = this.message(error); btn.disabled = false; }
    });
  }

  // =============================================================================================== C: extra actions on existing screens

  private openGuardian(id: string) {
    const g = this.loadedRow<GuardianRow>('guardians', id, x => x.id);
    if (!g) return;
    const layer = this.drawer('Guardians', g.fullName, `${g.relationship} of ${g.studentName}`,
      opsPill(g.consentStatus, CONSENT_STATUS) + (g.suspendedAtUtc ? ' <span class="pill danger">Suspended</span>' : ''), `
        ${g.suspendedAtUtc ? `<div class="notice warning"><strong>Suspended ${esc(dateTime(g.suspendedAtUtc))}.</strong> ${esc(g.suspensionReason ?? '')}
          Do not contact this guardian.</div><div class="divider"></div>` : ''}
        ${this.grid([['Student', `${esc(g.studentName)} <small>${esc(g.studentCode)}</small>`], ['Relationship', esc(g.relationship)],
          ['Phone', esc(g.phone ?? '—')], ['Email', esc(g.email ?? '—')], ['Primary contact', g.isPrimary ? 'Yes' : 'No'],
          ['Verified', g.verified ? 'Yes' : 'No'], ['Added', esc(dateTime(g.createdAtUtc))]])}
        <div class="divider"></div><div class="notice">Edit contact details and consent from the student record.</div>`,
      `<button class="btn" data-guardian="student">Open student</button>${g.suspendedAtUtc
        ? '<button class="btn btn-primary" data-guardian="reactivate">Reactivate contact</button>'
        : '<button class="btn btn-danger" data-guardian="suspend">Suspend contact</button>'}`);
    if (!layer) return;
    const after = async () => { await this.loadList('guardians'); this.openGuardian(g.id); };
    this.wire(layer, '[data-guardian=student]', () => void this.openStudentDetail(g.studentId));
    this.wire(layer, '[data-guardian=suspend]', () => this.reasonPost('Suspend guardian contact', 'CONFIRM DECISION',
      `<p><strong>${esc(g.fullName)}</strong> · ${esc(g.studentName)}</p><div class="notice warning">Use this when a contact must not be reached
        (for example a safeguarding concern). The record is kept for audit.</div>`, 'Suspend contact', true,
      `/admin/guardians/${g.id}/suspend`, 'Guardian contact suspended.', after));
    this.wire(layer, '[data-guardian=reactivate]', () => this.reasonPost('Reactivate guardian contact', 'CONFIRM DECISION',
      `<p><strong>${esc(g.fullName)}</strong></p>`, 'Reactivate', false, `/admin/guardians/${g.id}/reactivate`, 'Guardian contact reactivated.', after));
  }

  private closeTutorModal(d: TutorDetail) {
    this.reasonPost('Close tutor account', 'PERMANENT ACTION', `<p><strong>${esc(d.tutor.fullName)}</strong> · ${esc(d.tutor.tutorCode)}</p>
      <div class="notice warning">Closing is permanent: the tutor is signed out and cannot sign in again, the profile is hidden, all classes are
        archived and draft/scheduled batches without students are cancelled. Batches with enrolled students must be completed or cancelled first.
        Use <strong>Suspend</strong> for a temporary block.</div>`, 'Close account', true, `/admin/tutors/${d.tutor.tutorId}/close`,
      'Tutor account closed.', async () => { await this.refreshTutor(); void this.loadList('teachers'); });
  }

  private async renderPlatformSettings(main: HTMLElement) {
    let s: { trialAllowance: number; defaultLanguage: string; maintenanceNotice: string | null; updatedAtUtc: string | null };
    try { s = await firstValueFrom(this.api.get<typeof s>('/admin/settings')); } catch { return; }
    main.querySelector('[data-live=platform-settings]')?.remove();
    const anchor = main.querySelector('#settings-form')?.closest('.setting-group');
    if (!anchor) return;
    const section = document.createElement('section');
    section.className = 'card setting-group';
    section.dataset['live'] = 'platform-settings';
    section.style.marginTop = '18px';
    section.innerHTML = `<h2>Platform settings</h2><p>Free-trial allowance, default language for new pages and a maintenance banner.</p>
      <form novalidate>
        <div class="form-row">
          ${this.field('live-trials', 'Free trials per student', this.input('live-trials', String(s.trialAllowance), 'number', 'min="0" max="5" step="1"'), '0 turns free trials off.')}
          ${this.field('live-language', 'Default language', this.select('live-language', ['English', 'Tamil', 'Sinhala'].map(l => ({ value: l, label: l })), s.defaultLanguage))}
        </div>
        ${this.field('live-notice', 'Maintenance notice', `<textarea class="textarea" id="live-notice" name="live-notice" maxlength="500"
          placeholder="Leave empty for no banner">${esc(s.maintenanceNotice ?? '')}</textarea>`, 'Shown to all users via GET /api/v1/platform/notice.')}
        <p class="muted"><small>${s.updatedAtUtc ? `Last changed ${esc(dateTime(s.updatedAtUtc))}.` : 'Using defaults.'}</small></p>
        <div class="field-error" data-live-error aria-live="polite"></div>
        <button class="btn btn-primary" type="submit">Save platform settings</button></form>`;
    anchor.insertAdjacentElement('afterend', section);
    const form = section.querySelector('form')!;
    section.addEventListener('click', e => e.stopPropagation());
    form.addEventListener('submit', async e => {
      e.preventDefault(); e.stopPropagation();
      const err = form.querySelector<HTMLElement>('[data-live-error]')!;
      const trialAllowance = Number(LiveAdminService.value(form, 'live-trials'));
      if (!(trialAllowance >= 0 && trialAllowance <= 5) || !Number.isInteger(trialAllowance)) { err.textContent = 'Free trials must be a whole number 0–5.'; return; }
      try {
        await firstValueFrom(this.api.put('/admin/settings', { trialAllowance, defaultLanguage: LiveAdminService.value(form, 'live-language'),
          maintenanceNotice: LiveAdminService.value(form, 'live-notice') || null, updatedAtUtc: null }));
        this.toast('Platform settings saved.');
        void this.renderPlatformSettings(main);
      } catch (error) { err.textContent = this.message(error); }
    });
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
