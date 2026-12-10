import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_SETTINGS } from '@ur/core/config/app-settings';

export interface AdminPagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PendingTeacherVerificationItem {
  teacherProfileId: string;
  userId: string;
  fullName: string;
  applicationStage: string;
  verificationStatus: string;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
  applicationSubmittedAtUtc: string | null;
  createdAtUtc: string;
}

export interface AdminVerificationDocument {
  documentId: string;
  documentType: string;
  contentType: string;
  fileSizeBytes: number;
  uploadedAtUtc: string;
  secureImagePath: string;
}

export interface AdminTeacherPrecheckRecord {
  id: string;
  decision: string;
  reason: string;
  reviewedByAdminId: string;
  reviewedAtUtc: string;
}

export interface AdminTeacherInterviewRecord {
  id: string;
  scheduledAtUtc: string;
  result: string;
  reason: string;
  scheduledByHrId: string;
  resultByHrId: string | null;
  resultAtUtc: string | null;
}

export interface AdminTeacherFinalReviewRecord {
  id: string;
  decision: string;
  reason: string;
  reviewedByAdminId: string;
  reviewedAtUtc: string;
  notificationStatus: string;
}

export interface TeacherVerificationEvidence {
  teacherProfileId: string;
  userId: string;
  fullName: string;
  applicationStage: string;
  verificationStatus: string;
  isPublished: boolean;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
  maskedNic: string;
  dateOfBirth: string | null;
  districtCity: string;
  currentOccupation: string;
  experienceMonths: number | null;
  teachingMedium: string;
  subjectIds: string[];
  applicationSubmittedAtUtc: string | null;
  informationRequest: string | null;
  applicationVersion: number;
  documents: AdminVerificationDocument[];
  precheckHistory: AdminTeacherPrecheckRecord[];
  interviewHistory: AdminTeacherInterviewRecord[];
  finalReviewHistory: AdminTeacherFinalReviewRecord[];
}

export interface PrecheckQueueItem {
  teacherProfileId: string;
  fullName: string;
  submittedAtUtc: string;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
}

export interface PrecheckDetail {
  teacherProfileId: string;
  stage: string;
  fullName: string;
  email: string;
  nicNumber: string;
  dateOfBirth: string | null;
  contactNumber: string;
  districtCity: string;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
  currentOccupation: string;
  experienceMonths: number | null;
  teachingMedium: string;
  subjectIds: string[];
  images: { documentId: string; slot: string; uploadedAtUtc: string }[];
  history: { decision: string; reason: string; reviewedByAdminId: string; reviewedAtUtc: string }[];
  informationRequest: string | null;
}

export interface HrQueueItem {
  teacherProfileId: string;
  fullName: string;
  stage: string;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
  precheckedAtUtc: string;
}

export interface StaffInterview {
  id: string;
  scheduledAtUtc: string;
  meetLink: string;
  result: string;
  reason: string;
  scheduledByHrId: string;
  resultByHrId: string | null;
  resultAtUtc: string | null;
  notificationStatus: string;
}

export interface AdminTeacherDirectoryItem {
  teacherProfileId: string;
  userId: string;
  fullName: string;
  headline: string;
  verificationStatus: string;
  isPublished: boolean;
  userIsActive: boolean;
  suspendedAtUtc: string | null;
  teachingMedium: string;
  subjects: string[];
  createdAtUtc: string;
}

export interface AdminTeacherDetail {
  teacherProfileId: string;
  userId: string;
  fullName: string;
  email: string;
  headline: string;
  bio: string;
  districtCity: string;
  currentOccupation: string;
  experienceMonths: number | null;
  teachingMedium: string;
  applicationStage: string;
  verificationStatus: string;
  isPublished: boolean;
  publishedAtUtc: string | null;
  userIsActive: boolean;
  suspendedAtUtc: string | null;
  subjects: string[];
  classCount: number;
  publishedClassCount: number;
  createdAtUtc: string;
}

export interface AdminClassListItem {
  classId: string;
  teacherProfileId: string;
  teacherName: string;
  title: string;
  grade: number;
  medium: string;
  status: string;
  teacherApproved: boolean;
  teacherPublished: boolean;
  teacherActive: boolean;
  batchCount: number;
  subjects: string[];
  createdAtUtc: string;
}

export interface AdminBatchDetail {
  batchId: string;
  batchName: string;
  capacity: number;
  confirmedSeats: number;
  activeReservations: number;
  remainingSeats: number;
  status: string;
  startsOn: string;
  endsOn: string;
  updatedAtUtc: string | null;
}

export interface AdminClassDetail {
  proposedHourlyRate: number | null;
  classId: string;
  teacherProfileId: string;
  teacherName: string;
  title: string;
  description: string;
  grade: number;
  medium: string;
  status: string;
  teacherApproved: boolean;
  teacherPublished: boolean;
  teacherActive: boolean;
  subjects: string[];
  totalActiveEnrollments: number;
  batches: AdminBatchDetail[];
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface PendingDemoItem {
  demoId: string;
  classOfferingId: string;
  classTitle: string;
  teacherProfileId: string;
  teacherName: string;
  title: string;
  description: string;
  contentType: string;
  fileSizeBytes: number;
  durationSeconds: number;
  processingStatus: string;
  moderationStatus: string;
  rightsDeclared: boolean;
  createdAtUtc: string;
  uploadedAtUtc: string | null;
}

export interface AdminDemoDetail {
  demoId: string;
  classOfferingId: string;
  classTitle: string;
  classStatus: string;
  teacherProfileId: string;
  teacherName: string;
  teacherApproved: boolean;
  teacherPublished: boolean;
  title: string;
  description: string;
  contentType: string;
  fileSizeBytes: number;
  durationSeconds: number;
  processingStatus: string;
  moderationStatus: string;
  rightsDeclared: boolean;
  rightsEvidence: string | null;
  reviewedByAdminId: string | null;
  reviewedAtUtc: string | null;
  rejectionReason: string | null;
  publishedAtUtc: string | null;
  createdAtUtc: string;
  uploadedAtUtc: string | null;
  streamPath: string;
}

export interface AdminRefundListItem {
  refundId: string;
  orderId: string;
  paymentId: string;
  studentName: string;
  amount: number;
  paymentAmount: number;
  currencyCode: string;
  status: string;
  reason: string;
  createdAtUtc: string;
  reviewedAtUtc: string | null;
  processedAtUtc: string | null;
}

export interface AdminRefundDetail {
  refundId: string;
  orderId: string;
  orderStatus: string;
  orderAmount: number;
  paymentId: string;
  paymentStatus: string;
  paymentAmount: number;
  paymentCurrencyCode: string;
  providerName: string;
  providerTransactionId: string;
  requestedByUserId: string;
  studentName: string;
  reason: string;
  amount: number;
  status: string;
  reviewedByAdminId: string | null;
  reviewedAtUtc: string | null;
  reviewReason: string | null;
  externalReference: string | null;
  actualRefundedAmount: number | null;
  currencyCode: string | null;
  completedAtUtc: string | null;
  completedByAdminId: string | null;
  processedAtUtc: string | null;
  createdAtUtc: string;
}

export interface AdminPayoutListItem {
  payoutId: string;
  teacherProfileId: string;
  teacherName: string;
  amount: number;
  currencyCode: string;
  status: string;
  reference: string | null;
  reason: string | null;
  approvedByAdminId: string | null;
  createdAtUtc: string;
  processedAtUtc: string | null;
}

export interface AdminTeacherPayoutEligibility {
  teacherProfileId: string;
  teacherName: string;
  teacherActive: boolean;
  eligibleUnheldEarnings: number;
  refundHeldEarnings: number;
  pendingPayoutInstructions: number;
  availableForInstruction: number;
  currencyCode: string;
}

export interface AdminUserListItem {
  userId: string;
  fullName: string;
  email: string;
  roles: string[];
  isActive: boolean;
  emailConfirmed: boolean;
  suspendedAtUtc: string | null;
  createdAtUtc: string;
}

export interface AdminUserDetail {
  userId: string;
  fullName: string;
  email: string;
  roles: string[];
  isActive: boolean;
  emailConfirmed: boolean;
  suspendedAtUtc: string | null;
  suspensionReason: string | null;
  createdAtUtc: string;
  teacherProfileId: string | null;
  teacherVerificationStatus: string | null;
  teacherIsPublished: boolean | null;
}

export interface AdminAuditLogItem {
  id: string;
  actorUserId: string | null;
  actorName: string;
  actionType: string;
  entityType: string;
  entityId: string;
  description: string;
  correlationId: string | null;
  createdAtUtc: string;
}

export interface AdminAuditLogDetail extends AdminAuditLogItem {
  beforeData: string | null;
  afterData: string | null;
}

export interface StaffNotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  isRead: boolean;
  createdAtUtc: string;
  readAtUtc: string | null;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly settings = inject(APP_SETTINGS);

  private get base(): string {
    return this.settings.apiBaseUrl.replace(/\/$/, '');
  }

  private get rootOrigin(): string {
    return this.base.replace(/\/api\/v1$/, '');
  }

  // MVP-13-001
  listPendingTeachers(page = 1, pageSize = 20, stage?: string): Observable<AdminPagedResult<PendingTeacherVerificationItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (stage) params = params.set('stage', stage);
    return this.http.get<AdminPagedResult<PendingTeacherVerificationItem>>(`${this.base}/admin/teachers/pending`, { params });
  }

  // MVP-13-002
  getTeacherVerification(teacherId: string): Observable<TeacherVerificationEvidence> {
    return this.http.get<TeacherVerificationEvidence>(`${this.base}/admin/teachers/${teacherId}/verification`);
  }

  // MVP-13-003
  decideTeacher(teacherId: string, decision: 'Approve' | 'Reject' | 'MoreInformation' | 'Reopen', reason: string): Observable<AdminTeacherFinalReviewRecord> {
    return this.http.post<AdminTeacherFinalReviewRecord>(`${this.base}/admin/teachers/${teacherId}/decision`, { decision, reason });
  }

  retryFinalReviewNotification(teacherId: string, reviewId: string): Observable<AdminTeacherFinalReviewRecord> {
    return this.http.post<AdminTeacherFinalReviewRecord>(`${this.base}/admin/teacher-applications/${teacherId}/final-reviews/${reviewId}/retry-notification`, {});
  }

  // Precheck & HR
  listPrecheckQueue(page = 1, pageSize = 20): Observable<PrecheckQueueItem[]> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PrecheckQueueItem[]>(`${this.base}/admin/teacher-applications`, { params });
  }

  getPrecheckDetail(teacherId: string): Observable<PrecheckDetail> {
    return this.http.get<PrecheckDetail>(`${this.base}/admin/teacher-applications/${teacherId}`);
  }

  decidePrecheck(teacherId: string, decision: 'Prechecked' | 'MoreInformation', reason: string): Observable<{ stage: string }> {
    return this.http.post<{ stage: string }>(`${this.base}/admin/teacher-applications/${teacherId}/precheck`, { decision, reason });
  }

  fetchProtectedAssetBlob(apiRelativePath: string): Observable<Blob> {
    const url = apiRelativePath.startsWith('http') ? apiRelativePath : `${this.rootOrigin}${apiRelativePath}`;
    return this.http.get(url, { responseType: 'blob' });
  }

  listHrQueue(page = 1, pageSize = 20): Observable<HrQueueItem[]> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<HrQueueItem[]>(`${this.base}/hr/teacher-applications`, { params });
  }

  listHrInterviews(teacherId: string): Observable<StaffInterview[]> {
    return this.http.get<StaffInterview[]>(`${this.base}/hr/teacher-applications/${teacherId}/interviews`);
  }

  scheduleHrInterview(teacherId: string, scheduledAtUtc: string, meetLink: string): Observable<StaffInterview> {
    return this.http.post<StaffInterview>(`${this.base}/hr/teacher-applications/${teacherId}/interviews`, { scheduledAtUtc, meetLink });
  }

  recordHrOutcome(teacherId: string, interviewId: string, outcome: 'Passed' | 'Failed' | 'MoreInformation', reason: string): Observable<StaffInterview> {
    return this.http.post<StaffInterview>(`${this.base}/hr/teacher-applications/${teacherId}/interviews/${interviewId}/outcome`, { outcome, reason });
  }

  retryHrInterviewNotification(teacherId: string, interviewId: string): Observable<StaffInterview> {
    return this.http.post<StaffInterview>(`${this.base}/hr/teacher-applications/${teacherId}/interviews/${interviewId}/retry-notification`, {});
  }

  // MVP-13-004 & Teacher Directory
  listTeachers(filters: { search?: string; verificationStatus?: string; isPublished?: string; page?: number; pageSize?: number }): Observable<AdminPagedResult<AdminTeacherDirectoryItem>> {
    let params = new HttpParams().set('page', filters.page ?? 1).set('pageSize', filters.pageSize ?? 20);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.verificationStatus) params = params.set('verificationStatus', filters.verificationStatus);
    if (filters.isPublished === 'true' || filters.isPublished === 'false') params = params.set('isPublished', filters.isPublished);
    return this.http.get<AdminPagedResult<AdminTeacherDirectoryItem>>(`${this.base}/admin/teachers`, { params });
  }

  getTeacherDetail(teacherId: string): Observable<AdminTeacherDetail> {
    return this.http.get<AdminTeacherDetail>(`${this.base}/admin/teachers/${teacherId}`);
  }

  setTeacherPublication(teacherId: string, isPublished: boolean, reason: string): Observable<{ teacherProfileId: string; isPublished: boolean; publishedAtUtc: string | null }> {
    return this.http.patch<{ teacherProfileId: string; isPublished: boolean; publishedAtUtc: string | null }>(
      `${this.base}/admin/teachers/${teacherId}/publication`, { isPublished, reason }
    );
  }

  // MVP-13-005 & MVP-13-008 & Classes
  listClasses(filters: { search?: string; status?: string; grade?: string; medium?: string; page?: number; pageSize?: number }): Observable<AdminPagedResult<AdminClassListItem>> {
    let params = new HttpParams().set('page', filters.page ?? 1).set('pageSize', filters.pageSize ?? 20);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.grade) params = params.set('grade', filters.grade);
    if (filters.medium) params = params.set('medium', filters.medium);
    return this.http.get<AdminPagedResult<AdminClassListItem>>(`${this.base}/admin/classes`, { params });
  }

  getClassDetail(classId: string): Observable<AdminClassDetail> {
    return this.http.get<AdminClassDetail>(`${this.base}/admin/classes/${classId}`);
  }

  setClassPublication(classId: string, isPublished: boolean, reason: string, reviewedHourlyRate?: number): Observable<{ classId: string; status: string; isPublished: boolean }> {
    return this.http.patch<{ classId: string; status: string; isPublished: boolean }>(
      `${this.base}/admin/classes/${classId}/publication`,
      isPublished ? { isPublished, reason, reviewedHourlyRate } : { isPublished, reason }
    );
  }

  adjustBatchCapacity(batchId: string, capacity: number, reason: string): Observable<{ batchId: string; previousCapacity: number; capacity: number; confirmedSeats: number }> {
    return this.http.patch<{ batchId: string; previousCapacity: number; capacity: number; confirmedSeats: number }>(
      `${this.base}/admin/batches/${batchId}/capacity`, { capacity, reason }
    );
  }

  // MVP-13-006 & MVP-13-007
  listPendingDemos(page = 1, pageSize = 20): Observable<AdminPagedResult<PendingDemoItem>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<AdminPagedResult<PendingDemoItem>>(`${this.base}/admin/demos/pending`, { params });
  }

  getDemoDetail(demoId: string): Observable<AdminDemoDetail> {
    return this.http.get<AdminDemoDetail>(`${this.base}/admin/demos/${demoId}`);
  }

  decideDemo(demoId: string, decision: 'Approve' | 'Reject', reason: string): Observable<{ demoId: string; moderationStatus: string; rejectionReason: string | null }> {
    return this.http.post<{ demoId: string; moderationStatus: string; rejectionReason: string | null }>(
      `${this.base}/admin/demos/${demoId}/decision`, { decision, reason }
    );
  }

  // MVP-13-009 & MVP-13-010
  listRefunds(status?: string, page = 1, pageSize = 20): Observable<AdminPagedResult<AdminRefundListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status) params = params.set('status', status);
    return this.http.get<AdminPagedResult<AdminRefundListItem>>(`${this.base}/admin/refunds`, { params });
  }

  getRefundDetail(refundId: string): Observable<AdminRefundDetail> {
    return this.http.get<AdminRefundDetail>(`${this.base}/admin/refunds/${refundId}`);
  }

  decideRefund(refundId: string, decision: 'Approve' | 'Reject', reason: string): Observable<AdminRefundDetail> {
    return this.http.post<AdminRefundDetail>(`${this.base}/admin/refunds/${refundId}/decision`, { decision, reason });
  }

  recordRefundCompletion(refundId: string, payload: { externalReference: string; actualAmount: number; currencyCode: string; completedAtUtc: string; reason: string }): Observable<AdminRefundDetail> {
    return this.http.post<AdminRefundDetail>(`${this.base}/admin/refunds/${refundId}/record-completion`, payload);
  }

  // MVP-13-011
  listPayouts(teacherId?: string, page = 1, pageSize = 20): Observable<AdminPagedResult<AdminPayoutListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (teacherId) params = params.set('teacherId', teacherId);
    return this.http.get<AdminPagedResult<AdminPayoutListItem>>(`${this.base}/admin/payouts`, { params });
  }

  getPayoutDetail(payoutId: string): Observable<AdminPayoutListItem> {
    return this.http.get<AdminPayoutListItem>(`${this.base}/admin/payouts/${payoutId}`);
  }

  getTeacherPayoutEligibility(teacherId: string): Observable<AdminTeacherPayoutEligibility> {
    return this.http.get<AdminTeacherPayoutEligibility>(`${this.base}/admin/teachers/${teacherId}/payout-eligibility`);
  }

  createManualPayout(payload: { teacherProfileId: string; amount: number; currencyCode: string; reference?: string; reason: string; idempotencyKey?: string }): Observable<{ payoutId: string; status: string; amount: number; currencyCode: string; createdAtUtc: string }> {
    return this.http.post<{ payoutId: string; status: string; amount: number; currencyCode: string; createdAtUtc: string }>(
      `${this.base}/admin/payouts`, payload
    );
  }

  // MVP-13-012 & Users
  listUsers(filters: { search?: string; role?: string; isActive?: string; page?: number; pageSize?: number }): Observable<AdminPagedResult<AdminUserListItem>> {
    let params = new HttpParams().set('page', filters.page ?? 1).set('pageSize', filters.pageSize ?? 20);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.role) params = params.set('role', filters.role);
    if (filters.isActive === 'true' || filters.isActive === 'false') params = params.set('isActive', filters.isActive);
    return this.http.get<AdminPagedResult<AdminUserListItem>>(`${this.base}/admin/users`, { params });
  }

  getUserDetail(userId: string): Observable<AdminUserDetail> {
    return this.http.get<AdminUserDetail>(`${this.base}/admin/users/${userId}`);
  }

  changeUserStatus(userId: string, action: 'Suspend' | 'Reactivate', reason: string): Observable<{ userId: string; isActive: boolean; suspendedAtUtc: string | null; revokedSessionCount: number }> {
    return this.http.patch<{ userId: string; isActive: boolean; suspendedAtUtc: string | null; revokedSessionCount: number }>(
      `${this.base}/admin/users/${userId}/status`, { action, reason }
    );
  }

  // Audit
  listAuditLogs(filters: { entityType?: string; actionType?: string; page?: number; pageSize?: number }): Observable<AdminPagedResult<AdminAuditLogItem>> {
    let params = new HttpParams().set('page', filters.page ?? 1).set('pageSize', filters.pageSize ?? 20);
    if (filters.entityType) params = params.set('entityType', filters.entityType);
    if (filters.actionType) params = params.set('actionType', filters.actionType);
    return this.http.get<AdminPagedResult<AdminAuditLogItem>>(`${this.base}/admin/audit-logs`, { params });
  }

  getAuditLogDetail(auditLogId: string): Observable<AdminAuditLogDetail> {
    return this.http.get<AdminAuditLogDetail>(`${this.base}/admin/audit-logs/${auditLogId}`);
  }

  // Notifications & Account
  listNotifications(page = 1, pageSize = 20, isRead?: boolean): Observable<AdminPagedResult<StaffNotificationItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (isRead !== undefined) params = params.set('isRead', String(isRead));
    return this.http.get<AdminPagedResult<StaffNotificationItem>>(`${this.base}/notifications`, { params });
  }

  getUnreadNotificationCount(): Observable<{ unreadCount: number }> {
    return this.http.get<{ unreadCount: number }>(`${this.base}/notifications/unread-count`);
  }

  markNotificationRead(notificationId: string): Observable<unknown> {
    return this.http.patch(`${this.base}/notifications/${notificationId}/read`, {});
  }

  changePassword(currentPassword: string, newPassword: string): Observable<unknown> {
    return this.http.post(`${this.base}/auth/change-password`, { currentPassword, newPassword });
  }

  logoutAll(): Observable<unknown> {
    return this.http.post(`${this.base}/auth/logout-all`, {});
  }

  // Support & Safeguarding Cases
  listSupportCases(filters: {
    page?: number;
    pageSize?: number;
    status?: string;
    caseType?: string;
    priority?: string;
  }): Observable<AdminPagedResult<AdminSupportCaseItem>> {
    let params = new HttpParams().set('page', filters.page ?? 1).set('pageSize', filters.pageSize ?? 20);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.caseType) params = params.set('caseType', filters.caseType);
    if (filters.priority) params = params.set('priority', filters.priority);
    return this.http.get<AdminPagedResult<AdminSupportCaseItem>>(`${this.base}/admin/support/cases`, { params });
  }

  updateSupportCase(
    caseId: string,
    payload: { status?: string; priority?: string; assignedAdminId?: string; notes: string },
  ): Observable<AdminSupportCaseItem> {
    return this.http.patch<AdminSupportCaseItem>(`${this.base}/admin/support/cases/${caseId}`, payload);
  }

  // Community Reports & Content Moderation (MVP-15-006)
  listCommunityReports(filters: { status?: string; page?: number; pageSize?: number }): Observable<AdminPagedResult<AdminCommunityReportItem>> {
    let params = new HttpParams().set('page', filters.page ?? 1).set('pageSize', filters.pageSize ?? 20);
    if (filters.status) params = params.set('status', filters.status);
    return this.http.get<AdminPagedResult<AdminCommunityReportItem>>(`${this.base}/admin/community/reports`, { params });
  }

  moderateCommunityContent(
    contentId: string,
    contentType: 'post' | 'comment',
    status: 'Hidden' | 'Deleted',
    reason: string,
  ): Observable<ModerateCommunityContentResponse> {
    const params = new HttpParams().set('contentType', contentType);
    return this.http.patch<ModerateCommunityContentResponse>(
      `${this.base}/admin/community/content/${contentId}/status`,
      { status, reason },
      { params },
    );
  }

  // Curriculum Catalogue (Read-Only)
  listCurriculumStreams(): Observable<CurriculumStreamItem[]> {
    return this.http.get<CurriculumStreamItem[]>(`${this.base}/curriculum/streams`);
  }

  listCurriculumSubjects(streamId: string, grade = 12, medium = 'English'): Observable<CurriculumSubjectItem[]> {
    const params = new HttpParams().set('streamId', streamId).set('grade', grade).set('medium', medium);
    return this.http.get<CurriculumSubjectItem[]>(`${this.base}/curriculum/subjects`, { params });
  }

  listCurriculumSyllabuses(subjectId: string): Observable<CurriculumSyllabusItem[]> {
    const params = new HttpParams().set('subjectId', subjectId);
    return this.http.get<CurriculumSyllabusItem[]>(`${this.base}/curriculum/syllabuses`, { params });
  }

  listCurriculumTopics(subjectId: string, syllabusVersionId: string): Observable<CurriculumTopicItem[]> {
    const params = new HttpParams().set('subjectId', subjectId).set('syllabusVersionId', syllabusVersionId);
    return this.http.get<CurriculumTopicItem[]>(`${this.base}/curriculum/topics`, { params });
  }

  // XACT Source Catalogue & Health (MVP-09-001..004)
  getXactSourceStatus(): Observable<XactSourceHealth> {
    return this.http.get<XactSourceHealth>(`${this.base}/xact/catalog/status`);
  }

  listXactPapers(filters?: { subject?: string; year?: number; medium?: string }): Observable<XactPaperSummary[]> {
    let params = new HttpParams();
    if (filters?.subject) params = params.set('subject', filters.subject);
    if (filters?.year) params = params.set('year', filters.year);
    if (filters?.medium) params = params.set('medium', filters.medium);
    return this.http.get<XactPaperSummary[]>(`${this.base}/xact/catalog/papers`, { params });
  }

  listXactTopics(filters?: { subject?: string; medium?: string }): Observable<XactTopicSummary[]> {
    let params = new HttpParams();
    if (filters?.subject) params = params.set('subject', filters.subject);
    if (filters?.medium) params = params.set('medium', filters.medium);
    return this.http.get<XactTopicSummary[]>(`${this.base}/xact/catalog/topics`, { params });
  }

  listXactQuestionPreviews(topicId: string, medium: string, limit = 10): Observable<XactQuestionPreview[]> {
    const params = new HttpParams().set('topicId', topicId).set('medium', medium).set('limit', limit);
    return this.http.get<XactQuestionPreview[]>(`${this.base}/xact/catalog/questions`, { params });
  }

  // MVP-07-012 & MVP-07-013 Finance Oversight & Immutable Ledger
  getFinanceSummary(): Observable<AdminFinanceSummary> {
    return this.http.get<AdminFinanceSummary>(`${this.base}/admin/finance/summary`);
  }

  getFinanceLedger(filters: {
    page?: number;
    pageSize?: number;
    accountCode?: string;
    sourceType?: string;
    entryType?: string;
    orderId?: string;
  }): Observable<AdminFinanceLedgerPage> {
    let params = new HttpParams().set('page', filters.page ?? 1).set('pageSize', filters.pageSize ?? 25);
    if (filters.accountCode) params = params.set('accountCode', filters.accountCode);
    if (filters.sourceType) params = params.set('sourceType', filters.sourceType);
    if (filters.entryType) params = params.set('entryType', filters.entryType);
    if (filters.orderId) params = params.set('orderId', filters.orderId);
    return this.http.get<AdminFinanceLedgerPage>(`${this.base}/admin/finance/ledger`, { params });
  }
}

export interface AdminFinanceSummary {
  currencyCode: string;
  grossMerchandiseVolumeGmv: number;
  completedPaymentsCount: number;
  completedPaymentsTotal: number;
  pendingPaymentsCount: number;
  failedOrCancelledPaymentsCount: number;
  reconciliationRequiredCount: number;
  reconciliationRequiredTotal: number;
  chargedbackCount: number;
  chargedbackTotal: number;
  requestedRefundsCount: number;
  requestedRefundsTotal: number;
  approvedRefundsPendingCompletionCount: number;
  approvedRefundsPendingCompletionTotal: number;
  processedRefundsCount: number;
  processedRefundsTotal: number;
  netCashCollectedAfterRefundsAndChargebacks: number;
  commissionPolicyConfigured: boolean;
  recognizedPlatformCommissionRevenue: number | null;
  unallocatedCustodialGmvLiability: number;
  unallocatedReconciliationLiability: number;
  policyStatusNote: string;
  accruedTeacherEarningsNet: number;
  eligibleUnheldTeacherEarningsNet: number;
  refundHeldTeacherEarningsNet: number;
  voidedTeacherEarningsNet: number;
  recordedPayoutInstructionsCount: number;
  recordedPayoutInstructionsTotal: number;
  processedPayoutsCount: number;
  processedPayoutsTotal: number;
}

export interface AdminFinanceLedgerEntry {
  entryId: string;
  transactionGroupId: string;
  relatedTransactionGroupId: string | null;
  relatedOrderId: string | null;
  entryType: string;
  accountCode: string;
  debitAmount: number;
  creditAmount: number;
  currencyCode: string;
  sourceType: string;
  sourceId: string;
  description: string | null;
  createdAtUtc: string;
}

export interface AdminFinanceLedgerPage {
  items: AdminFinanceLedgerEntry[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  totalDebitsInFilter: number;
  totalCreditsInFilter: number;
  isBalanced: boolean;
}

export interface SupportCaseDetail {
  id: string;
  caseType: 'HelpRequest' | 'Complaint' | 'Safeguarding' | string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical' | string;
  subject: string;
  description: string;
  status: 'Open' | 'UnderReview' | 'Escalated' | 'Resolved' | 'Closed' | string;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  resolvedAtUtc: string | null;
}

export interface SupportCaseActionItem {
  id: string;
  actorUserId: string;
  actionType: string;
  notes: string;
  createdAtUtc: string;
}

export interface AdminSupportCaseItem {
  case: SupportCaseDetail;
  reporterUserId: string;
  assignedAdminId: string | null;
  actions: SupportCaseActionItem[];
}

export interface AdminCommunityReportItem {
  reportId: string;
  contentType: 'Post' | 'Comment';
  contentId: string;
  postId: string;
  subjectId: string;
  contentTitle: string | null;
  contentPreview: string;
  contentStatus: string;
  reportReason: string;
  reportStatus: string;
  reportedByUserId: string;
  reviewedByAdminId: string | null;
  reviewedAtUtc: string | null;
  createdAtUtc: string;
}

export interface ModerateCommunityContentResponse {
  contentId: string;
  contentType: string;
  status: string;
  actionedReportsCount: number;
  moderatedAtUtc: string;
}

export interface CurriculumStreamItem {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface CurriculumSubjectItem {
  id: string;
  code: string;
  name: string;
  isMandatory: boolean;
}

export interface CurriculumSyllabusItem {
  id: string;
  subjectId: string;
  versionName: string;
  effectiveYear: number;
  isCurrent: boolean;
}

export interface CurriculumTopicItem {
  id: string;
  syllabusVersionId: string;
  unitNumber: number;
  name: string;
  orderIndex: number;
}

export interface XactSourceHealth {
  providerCode: string;
  displayName: string;
  isActive: boolean;
  permissionStatus: string;
  permissionReference: string | null;
  allowedCachingPolicy: string;
  isExternalServiceReachable: boolean;
  serviceStatus: string;
  message: string;
  checkedAtUtc: string;
}

export interface XactPaperSummary {
  paperId: string;
  paperCode: string;
  title: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  year: number;
  medium: string;
  availableQuestions: number;
  sourceProvider: string;
  attribution: string;
  contentRightsStatus: string;
}

export interface XactTopicSummary {
  topicId: string;
  name: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  medium: string;
  availableQuestionCount: number;
  sourceProvider: string;
}

export interface XactQuestionPreview {
  questionId: string;
  topicId: string;
  topicName: string;
  medium: string;
  stem: string;
  options: { optionId: string; text: string }[];
  optionCount: number;
  sourcePaperYear: number | null;
  sourceProvider: string;
  attribution: string;
  hasExplanationAvailable: boolean;
}
