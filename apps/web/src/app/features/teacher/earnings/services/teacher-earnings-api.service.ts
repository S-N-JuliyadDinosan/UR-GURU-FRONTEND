import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Observable } from 'rxjs';

export interface TeacherEarningItemDto {
  readonly earningId: string;
  readonly orderId: string | null;
  readonly batchId: string;
  readonly classTitle: string;
  readonly batchName: string;
  readonly eligibleCompletedHours: number;
  readonly grossAmount: number;
  readonly commissionAmount: number;
  readonly netAmount: number;
  readonly status: string;
  readonly heldByRefundOrDispute: boolean;
  readonly calculatedAtUtc: string;
}

export interface TeacherEarningsSummaryResponse {
  readonly teacherProfileId: string;
  readonly currencyCode: string;
  readonly commissionPolicyConfigured: boolean;
  readonly configuredCommissionPercentage: number | null;
  readonly policyStatusNote: string;
  readonly activePaidEnrollmentsCount: number;
  readonly verifiedTuitionGmv: number;
  readonly recordedGrossEarnings: number | null;
  readonly recordedCommissionAmount: number | null;
  readonly accruedNetEarnings: number | null;
  readonly eligibleUnheldNetEarnings: number | null;
  readonly refundHeldNetEarnings: number | null;
  readonly paidOutTotal: number;
  readonly pendingPayoutInstructionsTotal: number;
  readonly availableForPayoutInstruction: number | null;
  readonly recentEarnings: readonly TeacherEarningItemDto[];
}

export interface TeacherPayoutHistoryItemDto {
  readonly payoutId: string;
  readonly amount: number;
  readonly currencyCode: string;
  readonly status: string;
  readonly bankReference: string | null;
  readonly reason: string | null;
  readonly createdAtUtc: string;
  readonly processedAtUtc: string | null;
}

export interface TeacherPayoutsPage {
  readonly items: readonly TeacherPayoutHistoryItemDto[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class TeacherEarningsApiService {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly settings = inject(APP_SETTINGS, { optional: true });

  private get base(): string {
    return (this.settings?.apiBaseUrl ?? '/api/v1').replace(/\/$/, '');
  }

  get isAvailable(): boolean {
    return this.http !== null;
  }

  getMyEarnings(): Observable<TeacherEarningsSummaryResponse> {
    if (!this.http) throw new Error('HttpClient unavailable.');
    return this.http.get<TeacherEarningsSummaryResponse>(`${this.base}/teacher/me/earnings`);
  }

  listMyPayouts(page = 1, pageSize = 20, status?: string | null): Observable<TeacherPayoutsPage> {
    if (!this.http) throw new Error('HttpClient unavailable.');
    let params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    if (status) params = params.set('status', status);
    return this.http.get<TeacherPayoutsPage>(`${this.base}/teacher/me/payouts`, { params });
  }
}
