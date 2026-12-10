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
        { provide: PAYHERE_FORM_SUBMITTER, useValue: (s: PayHereHostedFormSubmission) => submissions.push(s) },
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
          useValue: { previewRole: () => null, current: () => ({ role: 'student' }) },
        },
        { provide: PAYHERE_FORM_SUBMITTER, useValue: (s: PayHereHostedFormSubmission) => submissions.push(s) },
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

  it('loads live teacher earnings & manual payouts and shows Pending Policy when OD-03 is unconfigured', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'teacher/earnings', component: EarningsPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: () => ({ role: 'teacher' }) },
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/teacher/earnings', EarningsPageComponent);

    http.expectOne('/api/v1/teacher/me/earnings').flush({
      teacherProfileId: 'tp-1',
      currencyCode: 'LKR',
      commissionPolicyConfigured: false,
      configuredCommissionPercentage: null,
      policyStatusNote: 'Commission, tax, and payout reserve rules are pending stakeholder approval (OD-03 / OD-04).',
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

    http.expectOne(req => req.url === '/api/v1/teacher/me/payouts').flush({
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

    harness.detectChanges();
    const content = harness.routeNativeElement?.textContent ?? '';
    expect(content).toContain('12,000.00');
    expect(content).toContain('Pending Policy');
    expect(content).toContain('BOC-009');
  });

  it('hides local simulation UI when localSimulationAvailable is false', async () => {
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/payments', component: PaymentsPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: () => ({ role: 'student' }) },
        },
        { provide: PAYHERE_FORM_SUBMITTER, useValue: () => undefined },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/student/payments?screen=PY-01&batchId=batch-chem-1', PaymentsPageComponent);

    const createReq = http.expectOne({ method: 'POST', url: '/api/v1/checkout/orders' });
    createReq.flush({
      orderId: 'ord-chem-off',
      studentId: 'stu-1',
      classOfferingId: 'cls-chem',
      classTitle: 'Chemm',
      grade: 12,
      medium: 'English',
      teacherName: 'Mr. Perera',
      batchId: 'batch-chem-1',
      batchName: 'Revision',
      lineItems: [],
      subtotalAmount: 1250,
      platformFeeAmount: 0,
      taxAmount: 0,
      totalAmount: 1250,
      currencyCode: 'LKR',
      accessStartsOn: '2026-12-05',
      accessEndsOn: '2026-12-19',
      refundPolicyApproved: false,
      refundTerms: 'Manual full-refund requests require Finance/Operations review (OD-04).',
      seatReservationId: 'res-chem-1',
      seatReservationStatus: 'Pending',
      reservationExpiresAtUtc: new Date(Date.now() + 900_000).toISOString(),
      remainingReservationSeconds: 900,
      status: 'Pending',
      reconciliationReason: null,
      resumedExistingOrder: false,
      latestPaymentId: null,
      latestPaymentStatus: null,
      localSimulationAvailable: false,
      createdAtUtc: new Date().toISOString(),
      paidAtUtc: null,
    });

    harness.detectChanges();
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(text).toContain('Chemm');
    expect(text).not.toContain('Simulate successful payment');
  });

  it('completes local simulated payment in PY-01, shows Simulated (Demo) status in PY-02 and receipt in PY-04, and handles 409 errors', async () => {
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'student/payments', component: PaymentsPageComponent },
          { path: 'student/classes', component: PaymentsPageComponent },
        ]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: { previewRole: () => null, current: () => ({ role: 'student' }) },
        },
        { provide: PAYHERE_FORM_SUBMITTER, useValue: () => undefined },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl(
      '/student/payments?screen=PY-01&batchId=batch-chem-1',
      PaymentsPageComponent,
    );

    const createReq = http.expectOne({ method: 'POST', url: '/api/v1/checkout/orders' });
    createReq.flush({
      orderId: 'ord-chem-1',
      studentId: 'stu-1',
      classOfferingId: 'cls-chem',
      classTitle: 'Chemm',
      grade: 12,
      medium: 'English',
      teacherName: 'Mr. Perera',
      batchId: 'batch-chem-1',
      batchName: 'Revision',
      lineItems: [],
      subtotalAmount: 1250,
      platformFeeAmount: 0,
      taxAmount: 0,
      totalAmount: 1250,
      currencyCode: 'LKR',
      accessStartsOn: '2026-12-05',
      accessEndsOn: '2026-12-19',
      refundPolicyApproved: false,
      refundTerms: 'Manual full-refund requests require Finance/Operations review (OD-04).',
      seatReservationId: 'res-chem-1',
      seatReservationStatus: 'Pending',
      reservationExpiresAtUtc: new Date(Date.now() + 900_000).toISOString(),
      remainingReservationSeconds: 900,
      status: 'Pending',
      reconciliationReason: null,
      resumedExistingOrder: false,
      latestPaymentId: null,
      latestPaymentStatus: null,
      localSimulationAvailable: true,
      createdAtUtc: new Date().toISOString(),
      paidAtUtc: null,
    });

    harness.detectChanges();
    const initialText = harness.routeNativeElement?.textContent ?? '';
    expect(initialText).toContain('Demo payment');
    expect(initialText).toContain('4242');
    expect(initialText).toContain('Simulate successful payment');

    // First attempt returns 409 Conflict -> surfaces error and re-enables button
    page.simulateLocalPayment();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent ?? '').toContain('Simulating payment...');
    const failSimReq = http.expectOne({ method: 'POST', url: '/api/v1/payments/ord-chem-1/simulate' });
    failSimReq.flush({ detail: 'Seat reservation expired before payment.' }, { status: 409, statusText: 'Conflict' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent ?? '').toContain('Seat reservation expired before payment.');
    expect(page.simulatingPayment()).toBe(false);

    // Second attempt succeeds -> moves to PY-02 with Simulated (Demo) badge and Go to My Classes
    page.simulateLocalPayment();
    const simReq = http.expectOne({ method: 'POST', url: '/api/v1/payments/ord-chem-1/simulate' });
    simReq.flush({
      paymentId: 'pay-demo-1',
      orderId: 'ord-chem-1',
      batchId: 'batch-chem-1',
      classOfferingId: 'cls-chem',
      classTitle: 'Chemm',
      batchName: 'Revision',
      providerName: 'LocalDemoSimulator',
      providerTransactionId: 'DEMO-123456',
      providerMethod: 'SimulatedCard',
      amount: 1250,
      currencyCode: 'LKR',
      paymentStatus: 'Completed',
      orderStatus: 'Paid',
      enrollmentActive: true,
      enrollmentId: 'enr-demo-1',
      reconciliationRequired: false,
      reconciliationReason: null,
      isSimulated: true,
      paidAtUtc: new Date().toISOString(),
    });

    harness.detectChanges();
    const statusText = harness.routeNativeElement?.textContent ?? '';
    expect(statusText).toContain('Simulated Payment & Enrollment Confirmed');
    expect(statusText).toContain('Go to My Classes');

    // Open receipt (PY-04) and verify Simulated (Demo) badge
    page.openReceipt('pay-demo-1');
    const receiptReq = http.expectOne({ method: 'GET', url: '/api/v1/payments/pay-demo-1/receipt' });
    receiptReq.flush({
      receiptNumber: 'RCP-DEMO-1',
      paymentId: 'pay-demo-1',
      orderId: 'ord-chem-1',
      orderNumber: 'ORD-CHEM-1',
      studentName: 'Demo Student',
      studentEmail: 'demo@student.test',
      classTitle: 'Chemm',
      batchName: 'Revision',
      accessStartsOn: '2026-12-05',
      accessEndsOn: '2026-12-19',
      amount: 1250,
      currencyCode: 'LKR',
      providerName: 'LocalDemoSimulator',
      providerPaymentId: 'DEMO-123456',
      isSimulated: true,
      issuedAtUtc: new Date().toISOString(),
    });

    harness.detectChanges();
    const receiptText = harness.routeNativeElement?.textContent ?? '';
    expect(receiptText).toContain('RCP-DEMO-1');
    expect(receiptText).toContain('Simulated (Demo)');
  });
});
