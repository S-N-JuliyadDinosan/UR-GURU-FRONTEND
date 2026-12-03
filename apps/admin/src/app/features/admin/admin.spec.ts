import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { routes as appRoutes } from '../../app.routes';
import { ForgotPasswordComponent } from '../auth/forgot-password.component';
import { routes } from './admin.routes';
import { ADMIN_NAV_GROUPS } from './navigation';
import { AdminApiService } from './shared/admin-api.service';
import { TeacherApprovalsPageComponent } from './teacher-approvals/pages/teacher-approvals.component';
import { FinalTeacherCaseComponent } from './teacher-approvals/pages/final-teacher-case.component';
import { RefundCaseComponent } from './payments-refunds/pages/refund-case.component';
import { NewPayoutComponent } from './payouts/pages/new-payout.component';
import { UserDetailComponent } from './users/pages/user-detail.component';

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
        { provide: SessionService, useValue: { previewRole: () => null, hasRole: () => true, current: () => ({ role: 'admin' }) } },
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
});
