import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Observable } from 'rxjs';

export interface CheckoutOrderLineItemDto {
  readonly description: string;
  readonly billableHours: number;
  readonly hourlyRate: number;
  readonly totalSessions: number;
  readonly lineAmount: number;
  readonly currencyCode: string;
}

export interface CheckoutOrderDetailResponse {
  readonly orderId: string;
  readonly studentId: string;
  readonly classOfferingId: string;
  readonly classTitle: string;
  readonly grade: number;
  readonly medium: string;
  readonly teacherName: string;
  readonly batchId: string;
  readonly batchName: string;
  readonly lineItems: readonly CheckoutOrderLineItemDto[];
  readonly subtotalAmount: number;
  readonly platformFeeAmount: number;
  readonly taxAmount: number;
  readonly totalAmount: number;
  readonly currencyCode: string;
  readonly accessStartsOn: string | null;
  readonly accessEndsOn: string | null;
  readonly refundPolicyApproved: boolean;
  readonly refundTerms: string;
  readonly seatReservationId: string | null;
  readonly seatReservationStatus: string;
  readonly reservationExpiresAtUtc: string | null;
  readonly remainingReservationSeconds: number;
  readonly status: string;
  readonly reconciliationReason: string | null;
  readonly resumedExistingOrder: boolean;
  readonly latestPaymentId: string | null;
  readonly latestPaymentStatus: string | null;
  readonly createdAtUtc: string;
  readonly paidAtUtc: string | null;
  readonly localSimulationAvailable?: boolean;
}

export interface PaymentInitiationResponse {
  readonly paymentId: string;
  readonly orderId: string;
  readonly providerName: string;
  readonly isSandbox: boolean;
  readonly checkoutUrl: string;
  readonly httpMethod: string;
  readonly formFields: Readonly<Record<string, string>>;
  readonly amount: number;
  readonly currencyCode: string;
  readonly reservationExpiresAtUtc: string | null;
}

export interface PaymentStatusResponse {
  readonly paymentId: string;
  readonly orderId: string;
  readonly batchId: string;
  readonly classOfferingId: string;
  readonly classTitle: string;
  readonly batchName: string;
  readonly providerName: string;
  readonly providerTransactionId: string;
  readonly providerMethod: string | null;
  readonly amount: number;
  readonly currencyCode: string;
  readonly paymentStatus: string;
  readonly orderStatus: string;
  readonly enrollmentActive: boolean;
  readonly enrollmentId: string | null;
  readonly reconciliationRequired: boolean;
  readonly reconciliationReason: string | null;
  readonly statusMessage: string | null;
  readonly createdAtUtc: string;
  readonly verifiedAtUtc: string | null;
  readonly reservationExpiresAtUtc: string | null;
  readonly isSimulated?: boolean;
}

export interface StudentPaymentHistoryItemDto {
  readonly orderId: string;
  readonly paymentId: string | null;
  readonly classOfferingId: string;
  readonly classTitle: string;
  readonly batchId: string;
  readonly batchName: string;
  readonly amount: number;
  readonly currencyCode: string;
  readonly orderStatus: string;
  readonly paymentStatus: string | null;
  readonly providerName: string | null;
  readonly providerTransactionId: string | null;
  readonly enrollmentActive: boolean;
  readonly receiptAvailable: boolean;
  readonly canRequestRefund: boolean;
  readonly activeRefundStatus: string | null;
  readonly createdAtUtc: string;
  readonly paidAtUtc: string | null;
  readonly reservationExpiresAtUtc: string | null;
}

export interface PaymentReceiptResponse {
  readonly receiptNumber: string;
  readonly paymentId: string;
  readonly orderId: string;
  readonly providerName: string;
  readonly providerTransactionId: string;
  readonly providerMethod: string | null;
  readonly studentName: string;
  readonly studentEmail: string;
  readonly classOfferingId: string;
  readonly classTitle: string;
  readonly batchId: string;
  readonly batchName: string;
  readonly accessStartsOn: string | null;
  readonly accessEndsOn: string | null;
  readonly billableHours: number;
  readonly hourlyRate: number;
  readonly subtotalAmount: number;
  readonly platformFeeAmount: number;
  readonly taxAmount: number;
  readonly totalAmount: number;
  readonly currencyCode: string;
  readonly paymentStatus: string;
  readonly orderStatus: string;
  readonly paidAtUtc: string;
  readonly issuedAtUtc: string;
  readonly isSimulated?: boolean;
}

export interface StudentRefundItemResponse {
  readonly refundId: string;
  readonly orderId: string;
  readonly paymentId: string;
  readonly classOfferingId: string;
  readonly classTitle: string;
  readonly batchId: string;
  readonly batchName: string;
  readonly amount: number;
  readonly currencyCode: string;
  readonly status: string;
  readonly reason: string;
  readonly reviewReason: string | null;
  readonly externalReference: string | null;
  readonly createdAtUtc: string;
  readonly reviewedAtUtc: string | null;
  readonly completedAtUtc: string | null;
  readonly processingNote: string;
}

export interface PaymentsPagedResult<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class StudentPaymentsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');

  createOrder(batchId: string, clientRequestId?: string | null): Observable<CheckoutOrderDetailResponse> {
    return this.http.post<CheckoutOrderDetailResponse>(`${this.base}/checkout/orders`, {
      batchId,
      clientRequestId: clientRequestId ?? null,
    });
  }

  getOrder(orderId: string): Observable<CheckoutOrderDetailResponse> {
    return this.http.get<CheckoutOrderDetailResponse>(
      `${this.base}/checkout/orders/${encodeURIComponent(orderId)}`,
    );
  }

  initiatePayment(
    orderId: string,
    payload?: { idempotencyKey?: string | null; customerPhone?: string | null; customerCity?: string | null },
  ): Observable<PaymentInitiationResponse> {
    return this.http.post<PaymentInitiationResponse>(
      `${this.base}/payments/${encodeURIComponent(orderId)}/initiate`,
      payload ?? {},
    );
  }

  simulateLocalPayment(orderId: string): Observable<PaymentStatusResponse> {
    return this.http.post<PaymentStatusResponse>(
      `${this.base}/payments/${encodeURIComponent(orderId)}/simulate`,
      {},
    );
  }

  getPaymentStatus(paymentId: string): Observable<PaymentStatusResponse> {
    return this.http.get<PaymentStatusResponse>(
      `${this.base}/payments/${encodeURIComponent(paymentId)}/status`,
    );
  }

  listMyPayments(page = 1, pageSize = 20, status?: string | null): Observable<PaymentsPagedResult<StudentPaymentHistoryItemDto>> {
    let params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    if (status) params = params.set('status', status);
    return this.http.get<PaymentsPagedResult<StudentPaymentHistoryItemDto>>(
      `${this.base}/students/me/payments`,
      { params },
    );
  }

  getReceipt(paymentId: string): Observable<PaymentReceiptResponse> {
    return this.http.get<PaymentReceiptResponse>(
      `${this.base}/payments/${encodeURIComponent(paymentId)}/receipt`,
    );
  }

  requestRefund(paymentId: string, reason: string): Observable<StudentRefundItemResponse> {
    return this.http.post<StudentRefundItemResponse>(`${this.base}/refunds`, {
      paymentId,
      reason,
    });
  }

  listMyRefunds(page = 1, pageSize = 20, status?: string | null): Observable<PaymentsPagedResult<StudentRefundItemResponse>> {
    let params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    if (status) params = params.set('status', status);
    return this.http.get<PaymentsPagedResult<StudentRefundItemResponse>>(
      `${this.base}/students/me/refunds`,
      { params },
    );
  }
}

export function extractPaymentApiError(err: unknown, fallback: string): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error;
    if (body && typeof body === 'object') {
      const rec = body as Record<string, unknown>;
      if (typeof rec['detail'] === 'string' && rec['detail'].trim()) return rec['detail'];
      if (typeof rec['title'] === 'string' && rec['title'].trim()) return rec['title'];
      if (typeof rec['error'] === 'string' && rec['error'].trim()) return rec['error'];
    }
  }
  return fallback;
}
