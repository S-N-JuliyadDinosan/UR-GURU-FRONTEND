import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import {
  PAYHERE_FORM_SUBMITTER,
  PayHereCheckoutService,
  PayHereHostedFormSubmission,
} from '@ur/integrations/payhere/payhere-checkout';
import { afterEach, describe, expect, it } from 'vitest';
import english from '../../../../../public/i18n/en.json';
import {
  TeacherEarningsApiService,
  TeacherEarningsSummaryResponse,
  TeacherPayoutsPage,
} from '../../teacher/earnings/services/teacher-earnings-api.service';
import { EarningsPageComponent } from '../../teacher/earnings/pages/earnings.component';
import { PaymentsPageComponent } from './pages/payments.component';

describe('Student Payments, PayHere Sandbox Checkout, and Live Teacher Earnings', () => {
  const translations = TranslocoTestingModule.forRoot({
    langs: { en: english },
    preloadLangs: true,
    translocoConfig: { availableLangs: ['en'] },
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('rejects untrusted PayHere URLs and any leaked merchant_secret on the client', () => {
    const submissions: PayHereHostedFormSubmission[] = [];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: PAYHERE_FORM_SUBMITTER,
          useValue: (s: PayHereHostedFormSubmission) => submissions.push(s),
        },
      ],
    });
    const service = TestBed.inject(PayHereCheckoutService);

    expect(() =>
      service.submitHostedCheckout('https://evil.example/pay/checkout', {
        merchant_id: '121',
        order_id: 'o1',
        amount: '1000.00',
        hash: 'ABC',
      }),
    ).toThrow(/Untrusted PayHere/);

    expect(() =>
      service.submitHostedCheckout('https://sandbox.payhere.lk/pay/checkout', {
        merchant_id: '121',
        order_id: 'o1',
        amount: '1000.00',
        hash: 'ABC',
        merchant_secret: 'LEAKED',
      }),
    ).toThrow(/merchant_secret/);

    service.submitHostedCheckout('https://sandbox.payhere.lk/pay/checkout', {
      merchant_id: '1218888',
      order_id: 'ord-1',
      amount: '4000.00',
      currency: 'LKR',
      hash: 'ABCD1234',
    });
    expect(submissions.length).toBe(1);
    expect(submissions[0].checkoutUrl).toBe('https://sandbox.payhere.lk/pay/checkout');
  });

  it('creates checkout order, discloses price & refund terms, submits signed PayHere sandbox form, and verifies return status on backend', async () => {
    const submissions: PayHereHostedFormSubmission[] = [];
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/payments', component: PaymentsPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: signal({ role: 'student' }) },
        },
        {
          provide: PAYHERE_FORM_SUBMITTER,
          useValue: (s: PayHereHostedFormSubmission) => submissions.push(s),
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl(
      '/student/payments?screen=PY-01&batchId=batch-bio-1',
      PaymentsPageComponent,
    );

    const createReq = http.expectOne({ method: 'POST', url: '/api/v1/checkout/orders' });
    expect(createReq.request.body.batchId).toBe('batch-bio-1');
    createReq.flush({
      orderId: 'ord-bio-1',
      studentId: 'stu-1',
      classOfferingId: 'cls-1',
      classTitle: 'A/L Biology Masterclass',
      grade: 12,
      medium: 'English',
      teacherName: 'Dr. Arjuna Perera',
      batchId: 'batch-bio-1',
      batchName: 'Batch 2027 Weekday',
      lineItems: [
        {
          description: 'A/L Biology Masterclass — Batch 2027 Weekday',
          billableHours: 4,
          hourlyRate: 1000,
          totalSessions: 2,
          lineAmount: 4000,
          currencyCode: 'LKR',
        },
      ],
      subtotalAmount: 4000,
      platformFeeAmount: 0,
      taxAmount: 0,
      totalAmount: 4000,
      currencyCode: 'LKR',
      accessStartsOn: '2026-12-05',
      accessEndsOn: '2026-12-19',
      refundPolicyApproved: false,
      refundTerms: 'Manual full-refund requests require Finance/Operations review (OD-04).',
      seatReservationId: 'res-1',
      seatReservationStatus: 'Pending',
      reservationExpiresAtUtc: new Date(Date.now() + 900_000).toISOString(),
      remainingReservationSeconds: 900,
      status: 'Pending',
      reconciliationReason: null,
      resumedExistingOrder: false,
      latestPaymentId: null,
      latestPaymentStatus: null,
      createdAtUtc: new Date().toISOString(),
      paidAtUtc: null,
    });

    harness.detectChanges();
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(text).toContain('A/L Biology Masterclass');
    expect(text).toContain('4,000.00');
    expect(text).toContain('OD-04');

    page.proceedToPayHere();
    const initReq = http.expectOne({ method: 'POST', url: '/api/v1/payments/ord-bio-1/initiate' });
    initReq.flush({
      paymentId: 'pay-999',
      orderId: 'ord-bio-1',
      providerName: 'PayHere',
      isSandbox: true,
      checkoutUrl: 'https://sandbox.payhere.lk/pay/checkout',
      httpMethod: 'POST',
      formFields: {
        merchant_id: '1218888',
        order_id: 'ord-bio-1',
        amount: '4000.00',
        currency: 'LKR',
        hash: 'SIGNEDHASH123',
      },
      amount: 4000,
      currencyCode: 'LKR',
      reservationExpiresAtUtc: new Date(Date.now() + 890_000).toISOString(),
    });

    expect(submissions.length).toBe(1);
    expect(submissions[0].formFields['hash']).toBe('SIGNEDHASH123');

    // Simulate browser return URL with spoofed ?paid=1&status=Completed: must query backend and respect Pending!
    await harness.navigateByUrl(
      '/student/payments?screen=PY-02&paymentId=pay-999&paid=1&status=Completed',
      PaymentsPageComponent,
    );
    const statusReq = http.expectOne('/api/v1/payments/pay-999/status');
    statusReq.flush({
      paymentId: 'pay-999',
      orderId: 'ord-bio-1',
      batchId: 'batch-bio-1',
      classOfferingId: 'cls-1',
      classTitle: 'A/L Biology Masterclass',
      batchName: 'Batch 2027 Weekday',
      providerName: 'PayHere',
      providerTransactionId: 'INIT-999',
      providerMethod: null,
      amount: 4000,
      currencyCode: 'LKR',
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
      enrollmentActive: false,
      enrollmentId: null,
      reconciliationRequired: false,
      reconciliationReason: null,
      statusMessage: null,
      createdAtUtc: new Date().toISOString(),
      verifiedAtUtc: null,
      reservationExpiresAtUtc: new Date(Date.now() + 800_000).toISOString(),
    });

    harness.detectChanges();
    const statusText = harness.routeNativeElement?.textContent ?? '';
    expect(statusText).toContain('Awaiting PayHere Webhook Verification');
    expect(statusText).toContain('No');
    expect(statusText).not.toContain('Verified Paid & Enrolled');
  });

  it('loads backend earnings and manual payouts without inventing amounts when OD-03 is unconfigured', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'teacher/earnings', component: EarningsPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: {
            previewRole: () => null, // SessionService.current is a signal: repeated reads must retain object identity.
            current: signal({
              role: 'teacher',
              accessToken: 'synthetic-test-token',
              identity: { id: 'tp-1', email: 'tutor@example.test' },
            }),
          },
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const api = TestBed.inject(TeacherEarningsApiService);
    let summary: TeacherEarningsSummaryResponse | undefined;
    let payouts: TeacherPayoutsPage | undefined;
    api.getMyEarnings().subscribe((value) => {
      summary = value;
    });
    api.listMyPayouts().subscribe((value) => {
      payouts = value;
    });

    http.expectOne('/api/v1/teacher/me/earnings').flush({
      teacherProfileId: 'tp-1',
      currencyCode: 'LKR',
      commissionPolicyConfigured: false,
      configuredCommissionPercentage: null,
      policyStatusNote:
        'Commission, tax, and payout reserve rules are pending stakeholder approval (OD-03 / OD-04).',
      activePaidEnrollmentsCount: 3,
      verifiedTuitionGmv: 12000,
      recordedGrossEarnings: null,
      recordedCommissionAmount: null,
      accruedNetEarnings: null,
      eligibleUnheldNetEarnings: null,
      refundHeldNetEarnings: null,
      paidOutTotal: 0,
      pendingPayoutInstructionsTotal: 2500,
      availableForPayoutInstruction: null,
      recentEarnings: [],
    });

    http
      .expectOne((req) => req.url === '/api/v1/teacher/me/payouts')
      .flush({
        items: [
          {
            payoutId: 'po-1',
            amount: 2500,
            currencyCode: 'LKR',
            status: 'InstructionRecorded',
            bankReference: 'BOC-009',
            reason: 'Manual settlement',
            createdAtUtc: '2026-12-01T10:00:00Z',
            processedAtUtc: null,
          },
        ],
        page: 1,
        pageSize: 20,
        totalCount: 1,
        totalPages: 1,
      });

    expect(summary?.verifiedTuitionGmv).toBe(12000);
    expect(summary?.commissionPolicyConfigured).toBe(false);
    expect(summary?.policyStatusNote).toContain('OD-03 / OD-04');
    expect(summary?.recordedGrossEarnings).toBeNull();
    expect(summary?.accruedNetEarnings).toBeNull();
    expect(summary?.availableForPayoutInstruction).toBeNull();
    expect(payouts?.items[0].bankReference).toBe('BOC-009');
    expect(payouts?.items[0].status).toBe('InstructionRecorded');
    expect(payouts?.items[0].amount).toBe(2500);
  });

  it('keeps the current earnings route unavailable without an approved finance adapter', async () => {
    const current = signal({
      role: 'teacher',
      accessToken: 'synthetic-test-token',
      identity: { id: 'tp-1', email: 'tutor@example.test' },
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'teacher/earnings', component: EarningsPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        { provide: SessionService, useValue: { previewRole: () => null, current } },
      ],
    });
    // A new object on every read continuously retriggers finance ownership effects.
    expect(current()).toBe(current());
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/teacher/earnings', EarningsPageComponent);
    harness.detectChanges();
    const content = harness.routeNativeElement?.textContent ?? '';
    expect(content).toContain('Financial integration is unavailable');
    expect(content).not.toContain('12,000.00');
    expect(content).not.toContain('BOC-009');
    TestBed.inject(HttpTestingController).expectNone(() => true);
  });
});
