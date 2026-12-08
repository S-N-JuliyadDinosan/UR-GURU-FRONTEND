import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { authInterceptor } from '@ur/core/interceptors/auth.interceptor';
import { routes as appRoutes } from '../../app.routes';
import { ForgotPasswordComponent } from '../auth/forgot-password.component';
import { LoginComponent } from '../auth/login.component';
import { routes } from './admin.routes';
import { ADMIN_NAV_GROUPS } from './navigation';
import { AdminApiService } from './shared/admin-api.service';
import { TeacherApprovalsPageComponent } from './teacher-approvals/pages/teacher-approvals.component';
import { FinalTeacherCaseComponent } from './teacher-approvals/pages/final-teacher-case.component';
import { RefundCaseComponent } from './payments-refunds/pages/refund-case.component';
import { NewPayoutComponent } from './payouts/pages/new-payout.component';
import { UserDetailComponent } from './users/pages/user-detail.component';
import { SupportPageComponent } from './support/pages/support.component';
import { SettingsPageComponent } from './settings/pages/settings.component';
import { LayoutComponent } from './layout.component';
import { AdminThemeService, ADMIN_THEME_STORAGE_KEY } from './shared/admin-theme.service';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TranslocoService } from '@jsverse/transloco';

describe('Admin Portal', () => {
  const testSettings = {
    appName: 'UR GURU Admin',
    apiBaseUrl: 'http://localhost:5051/api/v1',
    defaultLocale: 'en',
    allowDevRolePreview: true,
    enableDemoMode: false,
  };

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('registers all required Admin portal routes', () => {
    const paths = routes.map((r) => r.path);
    const expected = [
      'dashboard',
      'notifications',
      'teacher-approvals',
      'teacher-approvals/precheck/:teacherId',
      'teacher-approvals/hr/:teacherId',
      'teacher-approvals/final/:teacherId',
      'teachers',
      'teachers/:teacherId',
      'class-management',
      'class-management/:classId',
      'class-management/:classId/batches/:batchId',
      'demo-moderation',
      'demo-moderation/:demoId',
      'payments-refunds',
      'payments-refunds/:refundId',
      'payouts',
      'payouts/new',
      'payouts/:payoutId',
      'users',
      'users/:userId',
      'audit-logs',
      'account',
      'curriculum',
      'question-bank',
      'xact-review',
      'safety-reports',
      'support',
      'settings',
    ];
    for (const p of expected) {
      expect(paths).toContain(p);
    }
  });

  it('filters grouped navigation items by role', () => {
    const financeVisible = ADMIN_NAV_GROUPS.flatMap((g) => g.items)
      .filter((i) => i.roles.includes('finance-reviewer'))
      .map((i) => i.path);
    expect(financeVisible).toContain('payments-refunds');
    expect(financeVisible).toContain('payouts');
    expect(financeVisible).not.toContain('users');
    expect(financeVisible).not.toContain('audit-logs');
  });

  it('calls backend endpoints for MVP-13-001 through MVP-13-012 via AdminApiService', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_SETTINGS, useValue: testSettings },
        AdminApiService,
      ],
    });
    const api = TestBed.inject(AdminApiService);
    const httpMock = TestBed.inject(HttpTestingController);

    api.listPendingTeachers(1, 20, 'InterviewPassed').subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/teachers/pending') && r.params.get('stage') === 'InterviewPassed').flush({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 });

    api.getTeacherVerification('t1').subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/teachers/t1/verification')).flush({});

    api.recordHrOutcome('t1', 'i1', 'Passed', 'Interview completed').subscribe();
    const outcomeReq = httpMock.expectOne((r) => r.url.endsWith('/hr/teacher-applications/t1/interviews/i1/outcome') && r.method === 'POST');
    expect(outcomeReq.request.body).toEqual({ outcome: 'Passed', reason: 'Interview completed' });
    outcomeReq.flush({});

    api.decideTeacher('t1', 'Approve', 'Verified').subscribe();
    const req3 = httpMock.expectOne((r) => r.url.endsWith('/admin/teachers/t1/decision') && r.method === 'POST');
    expect(req3.request.body).toEqual({ decision: 'Approve', reason: 'Verified' });
    req3.flush({});

    api.setTeacherPublication('t1', true, 'Ready').subscribe();
    const req4 = httpMock.expectOne((r) => r.url.endsWith('/admin/teachers/t1/publication') && r.method === 'PATCH');
    expect(req4.request.body).toEqual({ isPublished: true, reason: 'Ready' });
    req4.flush({});

    api.setClassPublication('c1', false, 'Hold').subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/classes/c1/publication') && r.method === 'PATCH').flush({});

    api.listPendingDemos(1, 10).subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/demos/pending')).flush({ items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0 });

    api.decideDemo('d1', 'Approve', 'Clear audio').subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/demos/d1/decision') && r.method === 'POST').flush({});

    api.adjustBatchCapacity('b1', 45, 'Room upgrade').subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/batches/b1/capacity') && r.method === 'PATCH').flush({});

    api.decideRefund('r1', 'Reject', 'Partial not allowed').subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/refunds/r1/decision') && r.method === 'POST').flush({});

    api.recordRefundCompletion('r1', { externalReference: 'REF-1', actualAmount: 100, currencyCode: 'LKR', completedAtUtc: '2026-11-30T00:00:00Z', reason: 'Done' }).subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/refunds/r1/record-completion') && r.method === 'POST').flush({});

    api.createManualPayout({ teacherProfileId: 't1', amount: 5000, currencyCode: 'LKR', reason: 'Monthly', idempotencyKey: 'k1' }).subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/payouts') && r.method === 'POST').flush({});

    api.changeUserStatus('u1', 'Suspend', 'Policy').subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/users/u1/status') && r.method === 'PATCH').flush({});

    api.getFinanceSummary().subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/finance/summary') && r.method === 'GET').flush({});

    api.getFinanceLedger({ page: 1, accountCode: 'CASH_CLEARING', sourceType: 'Payment' }).subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/finance/ledger') && r.params.get('accountCode') === 'CASH_CLEARING').flush({ items: [], page: 1, pageSize: 25, totalCount: 0, totalPages: 0, totalDebitsInFilter: 0, totalCreditsInFilter: 0, isBalanced: true });

    httpMock.verify();
  });

  it('handles loading, pagination, and error state in TeacherApprovalsPageComponent', () => {
    const apiStub = {
      listPendingTeachers: vi.fn().mockReturnValueOnce(throwError(() => ({ status: 500, error: { detail: 'DB timeout' } }))).mockReturnValueOnce(
        of({
          items: [
            {
              teacherProfileId: 't-1',
              userId: 'u-1',
              fullName: 'Nimali Perera',
              applicationStage: 'InterviewPassed',
              verificationStatus: 'Pending',
              nicCheckStatus: 'Matched',
              possibleNicDuplicate: false,
              applicationSubmittedAtUtc: '2026-11-29T10:00:00Z',
              createdAtUtc: '2026-11-28T10:00:00Z',
            },
          ],
          page: 1,
          pageSize: 20,
          totalCount: 1,
          totalPages: 1,
        }),
      ),
      listPrecheckQueue: vi.fn().mockReturnValue(of([])),
      listHrQueue: vi.fn().mockReturnValue(of([])),
    };

    TestBed.configureTestingModule({
      imports: [TeacherApprovalsPageComponent],
      providers: [
        provideRouter([]),
        { provide: AdminApiService, useValue: apiStub },
        { provide: SessionService, useValue: { previewRole: () => null, hasRole: (roles: string[]) => roles.includes('admin'), current: () => ({ role: 'admin' }) } },
      ],
    });

    const fixture = TestBed.createComponent(TeacherApprovalsPageComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.stateMode()).toBe('error');
    expect(fixture.nativeElement.textContent).toContain('DB timeout');

    fixture.componentInstance.loadPending();
    fixture.detectChanges();
    expect(fixture.componentInstance.stateMode()).toBe('ready');
    expect(fixture.nativeElement.textContent).toContain('Nimali Perera');

    fixture.componentInstance.switchTab('hr');
    expect(apiStub.listHrQueue).toHaveBeenCalledWith(1, 20);
    expect(fixture.componentInstance.stateMode()).toBe('empty');
  });

  it('enforces approval prerequisites and live admin role in FinalTeacherCaseComponent', () => {
    const apiStub = {
      getTeacherVerification: vi.fn().mockReturnValue(
        of({
          teacherProfileId: 't-1',
          userId: 'u-1',
          fullName: 'Kasun Silva',
          applicationStage: 'Submitted',
          verificationStatus: 'Pending',
          isPublished: false,
          nicCheckStatus: 'Matched',
          possibleNicDuplicate: false,
          maskedNic: '1995****1234',
          dateOfBirth: '1995-05-01',
          districtCity: 'Colombo',
          currentOccupation: 'Lecturer',
          experienceMonths: 36,
          teachingMedium: 'English',
          subjectIds: [],
          applicationSubmittedAtUtc: '2026-11-29T08:00:00Z',
          informationRequest: null,
          applicationVersion: 1,
          documents: [],
          precheckHistory: [],
          interviewHistory: [],
          finalReviewHistory: [],
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [FinalTeacherCaseComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['teacherId', 't-1']]) } } },
        { provide: AdminApiService, useValue: apiStub },
        { provide: SessionService, useValue: { previewRole: () => null, hasRole: () => true } },
      ],
    });

    const fixture = TestBed.createComponent(FinalTeacherCaseComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.canApprove()).toBe(false);
    const approveBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Approve') as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);
  });

  it('blocks partial refund approval while allowing rejection in RefundCaseComponent', () => {
    const apiStub = {
      getRefundDetail: vi.fn().mockReturnValue(
        of({
          refundId: 'r-50',
          paymentId: 'p-100',
          orderId: 'o-100',
          studentUserId: 's-1',
          studentName: 'Amaya Fernando',
          amount: 50,
          paymentAmount: 100,
          orderAmount: 100,
          paymentCurrencyCode: 'LKR',
          paymentStatus: 'Succeeded',
          orderStatus: 'Paid',
          providerName: 'PayHere',
          providerTransactionId: 'PH-123',
          status: 'Requested',
          reason: 'Partial request',
          createdAtUtc: '2026-11-29T09:00:00Z',
          reviewedAtUtc: null,
          reviewReason: null,
          externalReference: null,
          actualRefundedAmount: null,
          currencyCode: null,
          completedAtUtc: null,
          completionReason: null,
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [RefundCaseComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['refundId', 'r-50']]) } } },
        { provide: AdminApiService, useValue: apiStub },
      ],
    });

    const fixture = TestBed.createComponent(RefundCaseComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.isPartial()).toBe(true);
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const approveBtn = buttons.find((b) => b.textContent?.includes('Approve Manual Refund'))!;
    const rejectBtn = buttons.find((b) => b.textContent?.includes('Reject Refund'))!;
    expect(approveBtn.disabled).toBe(true);
    expect(rejectBtn.disabled).toBe(false);
  });

  it('keeps idempotency key internal to request handling in NewPayoutComponent', () => {
    const apiStub = {
      listTeachers: vi.fn().mockReturnValue(of({ items: [], page: 1, pageSize: 100, totalCount: 0, totalPages: 0 })),
      getTeacherPayoutEligibility: vi.fn().mockReturnValue(of({ teacherProfileId: 't-1', currencyCode: 'LKR', eligibleUnheldEarnings: 5000, refundHeldEarnings: 0, pendingPayoutInstructions: 0, availableForInstruction: 5000 })),
      createManualPayout: vi.fn().mockReturnValue(of({ payoutId: 'po-1', status: 'InstructionRecorded', amount: 2500, currencyCode: 'LKR', createdAtUtc: '2026-11-30T09:00:00Z' })),
    };

    TestBed.configureTestingModule({
      imports: [NewPayoutComponent],
      providers: [provideRouter([]), { provide: AdminApiService, useValue: apiStub }],
    });

    const fixture = TestBed.createComponent(NewPayoutComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('Idempotency Key');
    expect(fixture.componentInstance.idempotencyKey().length).toBeGreaterThan(10);

    fixture.componentInstance.teacherProfileId = 't-1';
    fixture.componentInstance.amount = 2500;
    fixture.componentInstance.reason = 'Monthly settlement';
    fixture.componentInstance.submit();
    expect(apiStub.createManualPayout).toHaveBeenCalledWith(
      expect.objectContaining({
        teacherProfileId: 't-1',
        amount: 2500,
        idempotencyKey: fixture.componentInstance.idempotencyKey(),
      }),
    );
  });

  it('prevents self-suspension in UserDetailComponent', () => {
    const apiStub = {
      getUserDetail: vi.fn().mockReturnValue(
        of({
          userId: 'admin-self',
          email: 'admin@urguru.lk',
          fullName: 'Root Admin',
          roles: ['Admin'],
          isActive: true,
          emailConfirmed: true,
          createdAtUtc: '2026-01-01T00:00:00Z',
          suspendedAtUtc: null,
          suspensionReason: null,
          teacherProfileId: null,
          teacherVerificationStatus: null,
          teacherIsPublished: null,
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [UserDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['userId', 'admin-self']]) } } },
        { provide: AdminApiService, useValue: apiStub },
        { provide: SessionService, useValue: { previewRole: () => null, hasRole: () => true, current: () => ({ role: 'admin', user: { email: 'admin@urguru.lk' } }) } },
      ],
    });

    const fixture = TestBed.createComponent(UserDetailComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.isSelf()).toBe(true);
    const suspendBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Suspend Account')) as HTMLButtonElement;
    expect(suspendBtn.disabled).toBe(true);
  });

  it('exposes /forgot-password without public Admin registration and uses generic non-leaky recovery flow', () => {
    const rootPaths = appRoutes.map((r) => r.path);
    expect(rootPaths).toContain('forgot-password');
    expect(rootPaths).not.toContain('register');

    const authStub = {
      forgotPassword: vi.fn().mockReturnValueOnce(throwError(() => ({ status: 503 }))).mockReturnValueOnce(of({})),
      resetPassword: vi.fn().mockReturnValue(of({})),
    };

    TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authStub }],
    });

    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    fixture.detectChanges();
    fixture.componentInstance.email = 'staff@urguru.lk';

    // 503 SMTP unavailable shows operator CLI guidance without leaking role
    fixture.componentInstance.requestReset();
    fixture.detectChanges();
    expect(fixture.componentInstance.errorMessage()).toContain('Email delivery is currently unavailable');
    expect(fixture.componentInstance.step()).toBe('request');

    // 202 Accepted transitions to token entry with generic non-leaky message
    fixture.componentInstance.requestReset();
    fixture.detectChanges();
    expect(fixture.componentInstance.step()).toBe('reset');
    expect(fixture.nativeElement.textContent).toContain('If an active, email-confirmed account exists');

    fixture.componentInstance.token = 'reset-tok';
    fixture.componentInstance.newPassword = 'New!StrongPassword123';
    fixture.componentInstance.submitReset();
    fixture.detectChanges();
    expect(authStub.resetPassword).toHaveBeenCalledWith({
      email: 'staff@urguru.lk',
      token: 'reset-tok',
      newPassword: 'New!StrongPassword123',
    });
    expect(fixture.componentInstance.step()).toBe('done');
  });

  it('attaches Bearer token to authenticated /auth/* endpoints only on own origin', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: APP_SETTINGS, useValue: testSettings },
        {
          provide: SessionService,
          useValue: {
            current: () => ({ role: 'admin', accessToken: 'adm-jwt-123' }),
            hasRole: () => true,
            expire: vi.fn(),
          },
        },
      ],
    });
    const http = TestBed.inject(HttpClient);
    const httpMock = TestBed.inject(HttpTestingController);

    http.post('http://localhost:5051/api/v1/auth/change-password', {}).subscribe();
    const pwReq = httpMock.expectOne('http://localhost:5051/api/v1/auth/change-password');
    expect(pwReq.request.headers.get('Authorization')).toBe('Bearer adm-jwt-123');
    pwReq.flush({});

    http.post('http://localhost:5051/api/v1/auth/logout-all', {}).subscribe();
    const logoutAllReq = httpMock.expectOne('http://localhost:5051/api/v1/auth/logout-all');
    expect(logoutAllReq.request.headers.get('Authorization')).toBe('Bearer adm-jwt-123');
    logoutAllReq.flush({});

    http.post('http://localhost:5051/api/v1/auth/login', {}).subscribe();
    const loginReq = httpMock.expectOne('http://localhost:5051/api/v1/auth/login');
    expect(loginReq.request.headers.has('Authorization')).toBe(false);
    loginReq.flush({});

    http.get('https://evil.example/api/v1/auth/change-password').subscribe();
    const extReq = httpMock.expectOne('https://evil.example/api/v1/auth/change-password');
    expect(extReq.request.headers.has('Authorization')).toBe(false);
    extReq.flush({});

    httpMock.verify();
  });

  it('uses PATCH for notifications/{id}/read and supports Support, Community, Curriculum, and XACT endpoints', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_SETTINGS, useValue: testSettings },
        AdminApiService,
      ],
    });
    const api = TestBed.inject(AdminApiService);
    const httpMock = TestBed.inject(HttpTestingController);

    api.markNotificationRead('n-1').subscribe();
    const notifReq = httpMock.expectOne((r) => r.url.endsWith('/notifications/n-1/read') && r.method === 'PATCH');
    notifReq.flush(null);

    api.listSupportCases({ status: 'Open', caseType: 'Safeguarding', page: 1, pageSize: 20 }).subscribe();
    const supListReq = httpMock.expectOne((r) => r.url.endsWith('/admin/support/cases') && r.params.get('caseType') === 'Safeguarding');
    supListReq.flush({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 });

    api.updateSupportCase('c-1', { status: 'Escalated', priority: 'Critical', notes: 'Escalated' }).subscribe();
    const supPatchReq = httpMock.expectOne((r) => r.url.endsWith('/admin/support/cases/c-1') && r.method === 'PATCH');
    expect(supPatchReq.request.body).toEqual({ status: 'Escalated', priority: 'Critical', notes: 'Escalated' });
    supPatchReq.flush({});

    api.listCommunityReports({ status: 'Pending' }).subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/admin/community/reports') && r.params.get('status') === 'Pending').flush({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 });

    api.getXactSourceStatus().subscribe();
    httpMock.expectOne((r) => r.url.endsWith('/xact/catalog/status')).flush({});

    httpMock.verify();
  });

  it('aligns HR role navigation and TeacherApprovalsPageComponent without calling AdminOnly endpoints', () => {
    const hrNav = ADMIN_NAV_GROUPS.flatMap((g) => g.items)
      .filter((i) => i.roles.includes('hr'))
      .map((i) => i.path);
    expect(hrNav).toContain('teacher-approvals');
    expect(hrNav).toContain('notifications');
    expect(hrNav).not.toContain('users');
    expect(hrNav).not.toContain('audit-logs');
    expect(hrNav).not.toContain('support');

    const apiStub = {
      listHrQueue: vi.fn().mockReturnValue(of([])),
      listPendingTeachers: vi.fn().mockReturnValue(of({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 })),
      listPrecheckQueue: vi.fn().mockReturnValue(of([])),
    };
    TestBed.configureTestingModule({
      imports: [TeacherApprovalsPageComponent],
      providers: [
        provideRouter([]),
        { provide: AdminApiService, useValue: apiStub },
        { provide: SessionService, useValue: { previewRole: () => null, hasRole: (r: string[]) => r.includes('hr') } },
      ],
    });
    const fixture = TestBed.createComponent(TeacherApprovalsPageComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.tab()).toBe('hr');
    expect(apiStub.listHrQueue).toHaveBeenCalledTimes(1);
    expect(apiStub.listPendingTeachers).not.toHaveBeenCalled();
    expect(apiStub.listPrecheckQueue).not.toHaveBeenCalled();
  });

  it('loads and updates support cases in SupportPageComponent', () => {
    const sampleCase = {
      case: {
        id: 'case-1',
        caseType: 'Safeguarding',
        priority: 'High',
        subject: 'Urgent safety report',
        description: 'Details',
        status: 'Open',
        createdAtUtc: '2026-12-01T00:00:00Z',
        updatedAtUtc: null,
        resolvedAtUtc: null,
      },
      reporterUserId: 'user-1',
      assignedAdminId: null,
      actions: [],
    };
    const apiStub = {
      listSupportCases: vi.fn().mockReturnValue(of({ items: [sampleCase], page: 1, pageSize: 20, totalCount: 1, totalPages: 1 })),
      updateSupportCase: vi.fn().mockReturnValue(of({ ...sampleCase, case: { ...sampleCase.case, status: 'Escalated', priority: 'Critical' } })),
    };
    TestBed.configureTestingModule({
      imports: [SupportPageComponent],
      providers: [
        provideRouter([]),
        { provide: AdminApiService, useValue: apiStub },
        { provide: AuthService, useValue: { getMe: () => of({ userId: 'admin-1' }) } },
        { provide: SessionService, useValue: { previewRole: () => null, hasRole: () => true, current: () => ({ role: 'admin', user: { userId: 'admin-1' } }) } },
      ],
    });
    const fixture = TestBed.createComponent(SupportPageComponent);
    fixture.detectChanges();
    expect(apiStub.listSupportCases).toHaveBeenCalled();
    expect(fixture.componentInstance.selectedCase()?.case.id).toBe('case-1');

    fixture.componentInstance.editStatus = 'Escalated';
    fixture.componentInstance.editPriority = 'Critical';
    fixture.componentInstance.editNotes = 'Escalating for immediate admin review.';
    fixture.componentInstance.submitUpdate();
    expect(apiStub.updateSupportCase).toHaveBeenCalledWith('case-1', {
      status: 'Escalated',
      priority: 'Critical',
      assignedAdminId: undefined,
      notes: 'Escalating for immediate admin review.',
    });
  });

  it('renders Editorial Cover LoginComponent, validates empty submit, handles 401, and routes on sign-in', () => {
    const authStub = {
      login: vi.fn().mockReturnValueOnce(throwError(() => ({ status: 401 }))).mockReturnValueOnce(of({})),
    };
    const sessionStub = {
      current: vi.fn().mockReturnValue({ role: 'admin', accessToken: 'jwt' }),
      clear: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([{ path: 'admin/dashboard', component: LoginComponent }]),
        { provide: APP_SETTINGS, useValue: { ...testSettings, production: false, previewEnabled: true } },
        { provide: AuthService, useValue: authStub },
        { provide: SessionService, useValue: sessionStub },
      ],
    });

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('UR GURU / ADMIN');
    expect(text).toContain('OPERATIONS PORTAL');
    expect(text).toContain('Work that keeps learning moving.');
    expect(text).toContain('Welcome back');
    expect(text).toContain('Sign in to workspace');
    expect(text).not.toContain('View read-only preview');
    expect(text).not.toContain('Authorized staff access only');

    // Empty submit shows validation message without calling AuthService
    fixture.componentInstance.signIn();
    fixture.detectChanges();
    expect(fixture.componentInstance.errorMessage()).toContain('Enter your work email and password');
    expect(authStub.login).not.toHaveBeenCalled();

    // 401 error message
    fixture.componentInstance.email = 'staff@urguru.lk';
    fixture.componentInstance.password = 'WrongPass!1';
    fixture.componentInstance.signIn();
    fixture.detectChanges();
    expect(fixture.componentInstance.errorMessage()).toContain('Invalid credentials');

    // Successful sign-in
    fixture.componentInstance.password = 'ValidPass!1';
    fixture.componentInstance.signIn();
    expect(authStub.login).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.loading()).toBe(false);
  });

  it('exposes Settings nav item for all staff roles and removes duplicate language/sign-out from top bar', () => {
    const settingsItem = ADMIN_NAV_GROUPS.flatMap((g) => g.items).find((i) => i.path === 'settings');
    expect(settingsItem).toBeDefined();
    expect(settingsItem?.roles).toEqual(
      expect.arrayContaining(['admin', 'hr', 'operations', 'academic-reviewer', 'finance-reviewer']),
    );

    TestBed.configureTestingModule({
      imports: [LayoutComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_SETTINGS, useValue: { production: false, apiBaseUrl: '/api/v1', previewEnabled: true } },
        provideRouter([]),
        {
          provide: SessionService,
          useValue: {
            previewRole: () => null,
            hasRole: () => true,
            current: () => ({ role: 'admin', accessToken: 'jwt' }),
          },
        },
        { provide: LanguagePreference, useValue: { current: () => 'en' } },
        { provide: TranslocoService, useValue: { setActiveLang: vi.fn(), translate: (k: string) => k, config: { reRenderOnLangChange: false }, langChanges$: of('en') } },
      ],
    });

    const fixture = TestBed.createComponent(LayoutComponent);
    fixture.detectChanges();
    const topbar = fixture.nativeElement.querySelector('.adm-topbar') as HTMLElement;
    expect(topbar.querySelector('select')).toBeNull();
    expect(topbar.textContent).not.toContain('Sign out');
  });

  it('persists Light, Dark, and System themes in AdminThemeService and follows OS changes in System mode', () => {
    localStorage.removeItem(ADMIN_THEME_STORAGE_KEY);
    let listener: ((e: MediaQueryListEvent) => void) | undefined;
    const origMatchMedia = window.matchMedia;
    let systemMatches = false;
    window.matchMedia = vi.fn().mockImplementation(() => ({
      get matches() {
        return systemMatches;
      },
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        listener = cb;
      },
      removeEventListener: vi.fn(),
    }));

    try {
      TestBed.configureTestingModule({ providers: [AdminThemeService] });
      const theme = TestBed.inject(AdminThemeService);
      expect(theme.preference()).toBe('system');
      expect(theme.resolvedTheme()).toBe('light');
      expect(document.documentElement.dataset['adminTheme']).toBe('light');

      // OS switches to dark while in System mode
      systemMatches = true;
      listener?.({ matches: true } as MediaQueryListEvent);
      expect(theme.resolvedTheme()).toBe('dark');
      expect(document.documentElement.dataset['adminTheme']).toBe('dark');

      // Explicit Light overrides OS
      theme.setPreference('light');
      expect(localStorage.getItem(ADMIN_THEME_STORAGE_KEY)).toBe('light');
      expect(document.documentElement.dataset['adminTheme']).toBe('light');

      // Explicit Dark persists
      theme.setPreference('dark');
      expect(localStorage.getItem(ADMIN_THEME_STORAGE_KEY)).toBe('dark');
      expect(document.documentElement.dataset['adminTheme']).toBe('dark');
    } finally {
      window.matchMedia = origMatchMedia;
      localStorage.removeItem(ADMIN_THEME_STORAGE_KEY);
      delete document.documentElement.dataset['adminTheme'];
    }
  });

  it('switches language, appearance, and performs single-session sign out in SettingsPageComponent', () => {
    const langSet = vi.fn();
    const setActiveLang = vi.fn();
    const clearSession = vi.fn();
    const setTheme = vi.fn();

    TestBed.configureTestingModule({
      imports: [SettingsPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_SETTINGS, useValue: { production: false, apiBaseUrl: '/api/v1', previewEnabled: true } },
        provideRouter([{ path: 'login', component: SettingsPageComponent }]),
        { provide: LanguagePreference, useValue: { current: () => 'en', set: langSet } },
        {
          provide: AdminThemeService,
          useValue: { preference: () => 'system', resolvedTheme: () => 'light', systemTheme: () => 'light', setPreference: setTheme },
        },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: () => ({ role: 'admin' }), clear: clearSession },
        },
        { provide: TranslocoService, useValue: { setActiveLang, translate: (k: string) => k, config: { reRenderOnLangChange: false }, langChanges$: of('en') } },
      ],
    });

    const fixture = TestBed.createComponent(SettingsPageComponent);
    fixture.detectChanges();

    fixture.componentInstance.setLanguage('ta');
    expect(langSet).toHaveBeenCalledWith('ta');
    expect(setActiveLang).toHaveBeenCalledWith('ta');

    const darkBtn = fixture.nativeElement.querySelectorAll('button[role="radio"]')[4] as HTMLButtonElement;
    expect(darkBtn).toBeTruthy();
    darkBtn.click();
    expect(setTheme).toHaveBeenCalledWith('dark');

    expect(fixture.nativeElement.querySelector('a[href="/admin/account"]')).toBeTruthy();
    const signOutBtn = fixture.nativeElement.querySelector('.signout-row button.adm-btn.danger') as HTMLButtonElement;
    expect(signOutBtn).toBeTruthy();
    signOutBtn.click();
    expect(clearSession).toHaveBeenCalledTimes(1);
  });

  it('persists and restores admin staff sessions across reloads while clearing on sign out', () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: APP_SETTINGS, useValue: testSettings }],
    });

    const initial = TestBed.inject(SessionService);
    initial.acceptBackendSession({
      role: 'admin',
      accessToken: 'jwt.admin.token',
      refreshToken: 'refresh-token',
      expiresAtUtc: '2099-01-01T00:00:00Z',
      user: { userId: 'u-1', email: 'admin@urguru.lk', roles: ['Admin'] },
    });

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: APP_SETTINGS, useValue: testSettings }],
    });

    const restored = TestBed.inject(SessionService);
    expect(restored.current()?.role).toBe('admin');
    expect(restored.current()?.accessToken).toBe('jwt.admin.token');
    expect(restored.hasRole(['admin'])).toBe(true);

    restored.clear();
    expect(restored.current()).toBeNull();
    expect(localStorage.getItem('ur_guru_access_token')).toBeNull();
  });
});
