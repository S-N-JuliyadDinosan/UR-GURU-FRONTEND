import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Observable } from 'rxjs';

export interface XactOptionDto {
  readonly optionId: string;
  readonly text: string;
}

export interface XactPaperSummary {
  readonly paperId: string;
  readonly paperCode: string;
  readonly title: string;
  readonly subjectId: string;
  readonly subjectCode: string;
  readonly subjectName: string;
  readonly year: number;
  readonly medium: string;
  readonly availableQuestions: number;
  readonly sourceProvider: string;
  readonly attribution: string;
  readonly contentRightsStatus: string;
}

export interface XactTopicSummary {
  readonly topicId: string;
  readonly name: string;
  readonly subjectId: string;
  readonly subjectCode: string;
  readonly subjectName: string;
  readonly medium: string;
  readonly availableQuestionCount: number;
  readonly sourceProvider: string;
}

export interface XactAvailabilitySubjectDto {
  readonly subjectId: string;
  readonly code: string;
  readonly name: string;
}

export interface XactAvailabilityResponse {
  readonly policyConfigured: boolean;
  readonly policyBlockedReason: string | null;
  readonly policyVersion: string | null;
  readonly allowedQuestionCounts: readonly number[];
  readonly allowedDurationMinutes: readonly number[];
  readonly marksPerCorrect: number | null;
  readonly negativeMarksPerIncorrect: number | null;
  readonly maxAttemptsPerExam: number | null;
  readonly allowUnlimitedAttempts: boolean;
  readonly revealPolicy: string | null;
  readonly allowDifficultyFilter: boolean;
  readonly studentMedium: string;
  readonly eligibleSubjects: readonly XactAvailabilitySubjectDto[];
  readonly approvedPapers: readonly XactPaperSummary[];
  readonly approvedTopics: readonly XactTopicSummary[];
}

export interface CreateXactExamRequest {
  readonly mode: 'Practice' | 'Mock';
  readonly subjectId: string;
  readonly medium?: string | null;
  readonly paperId?: string | null;
  readonly topicIds?: readonly string[] | null;
  readonly difficulty?: string | null;
  readonly questionCount: number;
  readonly durationMinutes: number;
  readonly isTimed: boolean;
  readonly title?: string | null;
  readonly clientRequestId?: string | null;
}

export interface XactExamQuestionDto {
  readonly examQuestionId: string;
  readonly position: number;
  readonly externalQuestionId: string;
  readonly topicId: string;
  readonly topicName: string;
  readonly difficulty: string | null;
  readonly sourcePaperYear: number | null;
  readonly sourceAttribution: string;
  readonly stem: string;
  readonly options: readonly XactOptionDto[];
}

export interface XactExamSummaryResponse {
  readonly examId: string;
  readonly examType: string;
  readonly title: string;
  readonly subjectId: string;
  readonly subjectName: string;
  readonly medium: string;
  readonly questionCount: number;
  readonly durationMinutes: number;
  readonly isTimed: boolean;
  readonly marksPerCorrect: number;
  readonly negativeMarksPerIncorrect: number;
  readonly maxScore: number;
  readonly scoringPolicyVersion: string;
  readonly revealPolicy: string;
  readonly status: string;
  readonly createdAtUtc: string;
}

export interface XactExamDetailResponse extends XactExamSummaryResponse {
  readonly questions: readonly XactExamQuestionDto[];
}

export interface XactSavedAnswerDto {
  readonly examQuestionId: string;
  readonly selectedOptionId: string | null;
  readonly savedAtUtc: string;
  readonly clientSequence: number;
}

export interface XactAttemptStateResponse {
  readonly attemptId: string;
  readonly examId: string;
  readonly examTitle: string;
  readonly examType: string;
  readonly subjectId: string;
  readonly subjectName: string;
  readonly medium: string;
  readonly status: string;
  readonly resumed: boolean;
  readonly isTimed: boolean;
  readonly durationMinutes: number;
  readonly gracePeriodSeconds: number;
  readonly startedAtUtc: string;
  readonly deadlineAtUtc: string;
  readonly serverNowUtc: string;
  readonly remainingSeconds: number;
  readonly submittedAtUtc: string | null;
  readonly questions: readonly XactExamQuestionDto[];
  readonly savedAnswers: readonly XactSavedAnswerDto[];
}

export interface SaveXactAnswerRequest {
  readonly selectedOptionId: string | null;
  readonly clientSequence?: number | null;
  readonly idempotencyKey?: string | null;
}

export interface XactSaveAnswerResponse {
  readonly attemptId: string;
  readonly examQuestionId: string;
  readonly selectedOptionId: string | null;
  readonly savedAtUtc: string;
  readonly clientSequence: number;
  readonly ignoredStaleRetry: boolean;
}

export interface XactTopicBreakdownDto {
  readonly topicId: string;
  readonly topicName: string;
  readonly totalQuestions: number;
  readonly correctCount: number;
  readonly incorrectCount: number;
  readonly unansweredCount: number;
  readonly accuracyPercent: number | null;
  readonly insufficientSample: boolean;
}

export interface XactResultQuestionReviewDto {
  readonly examQuestionId: string;
  readonly position: number;
  readonly topicId: string;
  readonly topicName: string;
  readonly sourcePaperYear: number | null;
  readonly sourceAttribution: string;
  readonly stem: string;
  readonly options: readonly XactOptionDto[];
  readonly selectedOptionId: string | null;
  readonly correctOptionId: string | null;
  readonly isCorrect: boolean | null;
  readonly writtenExplanation: string | null;
}

export interface XactAttemptResultResponse {
  readonly attemptId: string;
  readonly examId: string;
  readonly examTitle: string;
  readonly examType: string;
  readonly subjectId: string;
  readonly subjectName: string;
  readonly medium: string;
  readonly status: string;
  readonly score: number | null;
  readonly maxScore: number;
  readonly accuracyPercent: number | null;
  readonly totalQuestions: number;
  readonly correctCount: number;
  readonly incorrectCount: number;
  readonly unansweredCount: number;
  readonly durationTakenSeconds: number;
  readonly startedAtUtc: string;
  readonly deadlineAtUtc: string;
  readonly submittedAtUtc: string | null;
  readonly scoringPolicyVersion: string;
  readonly revealPolicy: string;
  readonly explanationsRevealed: boolean;
  readonly topicBreakdown: readonly XactTopicBreakdownDto[];
  readonly questions: readonly XactResultQuestionReviewDto[];
}

export interface XactAttemptHistoryItemResponse {
  readonly attemptId: string;
  readonly examId: string;
  readonly examTitle: string;
  readonly examType: string;
  readonly subjectId: string;
  readonly subjectName: string;
  readonly medium: string;
  readonly status: string;
  readonly score: number | null;
  readonly maxScore: number;
  readonly questionCount: number;
  readonly correctCount: number;
  readonly incorrectCount: number;
  readonly unansweredCount: number;
  readonly startedAtUtc: string;
  readonly deadlineAtUtc: string;
  readonly submittedAtUtc: string | null;
}

export interface XactPagedResult<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class XactExamsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');

  getAvailability(subjectId?: string | null, medium?: string | null): Observable<XactAvailabilityResponse> {
    let params = new HttpParams();
    if (subjectId) params = params.set('subjectId', subjectId);
    if (medium) params = params.set('medium', medium);
    return this.http.get<XactAvailabilityResponse>(`${this.base}/xact/availability`, { params });
  }

  createExam(request: CreateXactExamRequest): Observable<XactExamSummaryResponse> {
    return this.http.post<XactExamSummaryResponse>(`${this.base}/xact/exams`, request);
  }

  getExam(examId: string): Observable<XactExamDetailResponse> {
    return this.http.get<XactExamDetailResponse>(`${this.base}/xact/exams/${encodeURIComponent(examId)}`);
  }

  startOrResumeAttempt(examId: string): Observable<XactAttemptStateResponse> {
    return this.http.post<XactAttemptStateResponse>(`${this.base}/xact/exams/${encodeURIComponent(examId)}/attempts`, {});
  }

  getAttemptState(attemptId: string): Observable<XactAttemptStateResponse> {
    return this.http.get<XactAttemptStateResponse>(`${this.base}/xact/attempts/${encodeURIComponent(attemptId)}`);
  }

  saveAnswer(
    attemptId: string,
    questionId: string,
    request: SaveXactAnswerRequest,
  ): Observable<XactSaveAnswerResponse> {
    return this.http.put<XactSaveAnswerResponse>(
      `${this.base}/xact/attempts/${encodeURIComponent(attemptId)}/answers/${encodeURIComponent(questionId)}`,
      request,
    );
  }

  submitAttempt(attemptId: string): Observable<XactAttemptResultResponse> {
    return this.http.post<XactAttemptResultResponse>(
      `${this.base}/xact/attempts/${encodeURIComponent(attemptId)}/submit`,
      {},
    );
  }

  getAttemptResult(attemptId: string): Observable<XactAttemptResultResponse> {
    return this.http.get<XactAttemptResultResponse>(
      `${this.base}/xact/attempts/${encodeURIComponent(attemptId)}/result`,
    );
  }

  listMyAttempts(options?: {
    page?: number;
    pageSize?: number;
    status?: string | null;
    subjectId?: string | null;
  }): Observable<XactPagedResult<XactAttemptHistoryItemResponse>> {
    let params = new HttpParams()
      .set('page', String(options?.page ?? 1))
      .set('pageSize', String(options?.pageSize ?? 20));
    if (options?.status) params = params.set('status', options.status);
    if (options?.subjectId) params = params.set('subjectId', options.subjectId);
    return this.http.get<XactPagedResult<XactAttemptHistoryItemResponse>>(`${this.base}/xact/me/attempts`, { params });
  }
}

export function extractXactErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error;
    if (body && typeof body === 'object') {
      const record = body as Record<string, unknown>;
      if (typeof record['detail'] === 'string' && record['detail'].trim()) {
        return record['detail'];
      }
      if (typeof record['title'] === 'string' && record['title'].trim()) {
        return record['title'];
      }
      if (typeof record['error'] === 'string' && record['error'].trim()) {
        return record['error'];
      }
    }
    if (err.status === 0) {
      return fallback;
    }
  }
  return fallback;
}
