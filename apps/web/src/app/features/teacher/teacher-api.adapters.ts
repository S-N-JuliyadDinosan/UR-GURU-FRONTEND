import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEventType, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, filter, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { teachingStreams } from './teaching-streams';
import {
  ConfirmedLesson,
  ProfileChanges,
  TeacherDashboardPort,
  TeacherDashboardSnapshot,
  TeacherProfilePort,
  TeacherProfileSnapshot,
} from './teacher-account.model';
import {
  ApplicationDraftInput,
  ApplicationSnapshot,
  ApplicationState,
  TeacherApplicationPort,
} from './teacher-application.model';
import { ConfirmedClass, TeacherClassReadPort } from './class-management.model';
import { RosterSnapshot, TeacherRosterPort } from './roster.model';
import { BankContext, BankFilter, BankPage, TeacherQuestionBankPort } from './xact-question-bank.model';
import { ChangeCommand, ChangeContext, ChangeTarget, TeacherClassChangePort } from './class-change.model';
import { DemoContext, DemoInput, DemoRecord, DemoTransferEvent, DemoUploadGrant, DemoVideoPort } from './demo-video.model';
import { LearningMaterial, MaterialAccessGrant, MaterialContext, MaterialInput, MaterialTransferEvent, MaterialUploadGrant, TeacherMaterialPort } from './learning-material.model';
import { PaperInput, PaperPolicy, RemotePaper, TeacherPaperPort } from './xact-paper.model';

const ALLOWED_SUBJECTS = new Set(teachingStreams.flatMap((s) => s.subjects));
const ALLOWED_MEDIA = new Set(['English', 'Sinhala', 'Tamil']);

interface UserMeApiDto {
  id: string;
  fullName?: string;
  phoneNumber?: string;
  teacherProfile?: {
    id: string;
    headline?: string | null;
    bio?: string | null;
    qualification?: string | null;
    experienceYears?: number;
    teachingMedium?: string | null;
    subjects?: { name: string }[];
  } | null;
}

export interface TeacherApplicationApiDto {
  stage: string;
  currentOccupation: string;
  experienceYears: number;
  experienceAdditionalMonths: number;
  subjectIds: string[];
  subjectNames?: string[] | null;
  streamCode?: string | null;
  teachingGrades?: number[] | null;
  teachingMedium: string;
  bio?: string | null;
  fullName?: string | null;
  email?: string | null;
  contactNumber?: string | null;
  districtCity?: string | null;
  nicFrontUploaded: boolean;
  nicBackUploaded: boolean;
  facialImageUploaded: boolean;
  nicCheckStatus: string;
  nicWarning?: string | null;
  submittedAtUtc?: string | null;
  informationRequest?: string | null;
}

@Injectable({ providedIn: 'root' })
export class TeacherProfileApiAdapter implements TeacherProfilePort {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readCurrent(): Observable<TeacherProfileSnapshot> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api.get<UserMeApiDto>('/users/me').pipe(
      map((me) => {
        const tp = me.teacherProfile;
        const rawSubjects = (tp?.subjects ?? []).map((s) => s.name).filter((n) => ALLOWED_SUBJECTS.has(n));
        const rawMedia = tp?.teachingMedium && ALLOWED_MEDIA.has(tp.teachingMedium) ? [tp.teachingMedium] : [];
        return {
          ownerId,
          version: tp?.id ?? 'v1',
          displayName: me.fullName?.trim() || 'Tutor',
          bio: tp?.bio ?? '',
          phone: me.phoneNumber ?? '',
          subjects: Array.from(new Set(rawSubjects)),
          media: rawMedia,
          qualification: tp?.qualification ?? '',
          experience: tp?.experienceYears ? `${tp.experienceYears} years` : '',
          editableFields: ['bio'],
          canUpdate: true,
        };
      }),
    );
  }

  updateCurrent(_version: string, changes: ProfileChanges): Observable<TeacherProfileSnapshot> {
    return this.api
      .patch('/teachers/me/profile', {
        ...(changes.displayName !== undefined ? { headline: changes.displayName } : {}),
        ...(changes.bio !== undefined ? { bio: changes.bio } : {}),
      })
      .pipe(switchMap(() => this.readCurrent()));
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherDashboardApiAdapter implements TeacherDashboardPort {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readCurrent(): Observable<TeacherDashboardSnapshot> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return forkJoin({
      classes: this.api
        .get<{ items: { id: string; title: string; status: string }[] }>('/teacher/classes?page=1&pageSize=50')
        .pipe(catchError(() => of({ items: [] as { id: string; title: string; status: string }[] }))),
      earnings: this.api
        .get<{ availableBalance?: number; totalEarned?: number; currencyCode?: string }>('/teacher/me/earnings')
        .pipe(catchError(() => of(null))),
    }).pipe(
      switchMap(({ classes, earnings }) => {
        const classItems = classes.items ?? [];
        const activeOfferings = classItems.filter((c) => c.status?.toLowerCase() === 'published').length;
        const firstClass = classItems[0];
        const sessions$: Observable<ConfirmedLesson[]> = firstClass
          ? this.api.get<{ id: string }[]>(`/teacher/classes/${encodeURIComponent(firstClass.id)}/batches`).pipe(
              catchError(() => of([])),
              switchMap((batches) => {
                const firstBatch = batches?.[0];
                if (!firstBatch) return of([]);
                return this.api
                  .get<{
                    items: {
                      id: string;
                      title: string;
                      scheduledStartAtUtc: string;
                      scheduledEndAtUtc: string;
                      status: string;
                    }[];
                  }>(`/batches/${encodeURIComponent(firstBatch.id)}/sessions?page=1&pageSize=20`)
                  .pipe(
                    catchError(() => of({ items: [] })),
                    map((res) =>
                      (res.items ?? []).map((s) => {
                        const startMs = Date.parse(s.scheduledStartAtUtc);
                        const endMs = Date.parse(s.scheduledEndAtUtc);
                        const lower = (s.status || '').toLowerCase();
                        return {
                          reference: s.id,
                          title: s.title,
                          subject: firstClass.title,
                          startsAt: s.scheduledStartAtUtc,
                          timezone: 'Asia/Colombo',
                          durationMinutes: Number.isFinite(startMs) && Number.isFinite(endMs)
                            ? Math.max(15, Math.round((endMs - startMs) / 60000))
                            : 60,
                          state: lower === 'cancelled'
                            ? 'cancelled'
                            : lower === 'completed'
                              ? 'completed'
                              : 'scheduled',
                        } as ConfirmedLesson;
                      }),
                    ),
                  );
              }),
            )
          : of([]);

        return sessions$.pipe(
          map((sessions) => ({
            ownerId,
            activeOfferings,
            enrolledStudents: null,
            earnings: earnings
              ? {
                  amount: earnings.totalEarned ?? earnings.availableBalance ?? 0,
                  currency: earnings.currencyCode ?? 'LKR',
                }
              : null,
            sessions,
          })),
        );
      }),
    );
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherApplicationApiAdapter implements TeacherApplicationPort {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  private mapState(stage: string): ApplicationState {
    switch ((stage || '').toLowerCase()) {
      case 'approved':
        return 'approved';
      case 'rejected':
        return 'rejected';
      case 'needsinformation':
      case 'needs_information':
      case 'moreinformation':
      case 'finalmoreinformation':
        return 'needs-information';
      case 'suspended':
        return 'suspended';
      case 'draft':
      case 'incomplete':
      case 'reopened':
        return 'draft';
      default:
        return 'pending';
    }
  }

  private toSnapshot(dto: TeacherApplicationApiDto, ownerId: string): ApplicationSnapshot {
    const state = this.mapState(dto.stage);
    const evidence = [
      ...(dto.nicFrontUploaded
        ? [{ category: 'NIC Front' as const, reference: 'nic-front', ownerId, applicationReference: ownerId, review: 'uploaded' as const }]
        : []),
      ...(dto.nicBackUploaded
        ? [{ category: 'NIC Back' as const, reference: 'nic-back', ownerId, applicationReference: ownerId, review: 'uploaded' as const }]
        : []),
      ...(dto.facialImageUploaded
        ? [{ category: 'Facial Photograph' as const, reference: 'face', ownerId, applicationReference: ownerId, review: 'uploaded' as const }]
        : []),
    ];
    return {
      ownerId,
      state,
      reference: ownerId,
      version: dto.submittedAtUtc ?? dto.stage ?? 'v1',
      submittedAt: dto.submittedAtUtc ?? undefined,
      teacherMessage: dto.informationRequest ?? dto.nicWarning ?? undefined,
      requiredDocuments: ['NIC Front', 'NIC Back', 'Facial Photograph'],
      requestedDocuments: [],
      correctionsComplete: true,
      requiredFields: ['occupation', 'subjects', 'medium', 'experience'],
      evidence,
      declarationsSatisfied: true,
      canSubmit: state === 'draft',
      canCorrect: state === 'draft' || state === 'needs-information',
      canResubmit: state === 'needs-information',
      publicationEligible: state === 'approved',
      savedApplication: {
        occupation: dto.currentOccupation ?? '',
        experienceYears: dto.experienceYears ?? 0,
        experienceAdditionalMonths: dto.experienceAdditionalMonths ?? 0,
        medium: dto.teachingMedium ?? '',
        subjectIds: dto.subjectIds ?? [],
        subjectNames: dto.subjectNames ?? [],
      },
    };
  }

  readCurrent(): Observable<ApplicationSnapshot> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<TeacherApplicationApiDto>('/teachers/me/application')
      .pipe(map((dto) => this.toSnapshot(dto, ownerId)));
  }

  submitCurrent(draft: ApplicationDraftInput): Observable<ApplicationSnapshot> {
    const years = Number.parseInt(draft.experience, 10);
    const additionalMonths = Number.parseInt(draft.additionalMonths ?? '0', 10);
    const medium = draft.medium.includes(draft.primaryMedium) ? draft.primaryMedium : draft.medium[0];
    const streamCode = teachingStreams.find((stream) => stream.name === draft.stream)?.code;
    const savedSubjectIds = !streamCode && draft.savedSubjectIds?.length ? draft.savedSubjectIds : null;
    const ownerId = this.session.current()?.identity?.id ?? '';
    if ((!streamCode && !savedSubjectIds) || !medium || !draft.subjects.length ||
        !draft.occupation.trim() || !Number.isInteger(years) || years < 0 || years > 60 ||
        !Number.isInteger(additionalMonths) || additionalMonths < 0 || additionalMonths > 11) {
      return throwError(() => new Error('Complete the teaching and occupation details before submitting.'));
    }
    return (savedSubjectIds
      ? of(savedSubjectIds.map((id, index) => ({ id, name: draft.subjects[index] ?? '' })))
      : this.api.get<{ id: string; name: string }[]>(`/teachers/me/application/subjects?streamCode=${encodeURIComponent(streamCode!)}`))
      .pipe(
        switchMap((catalogue) => {
          const subjects = new Map(catalogue.map(({ id, name }) => [name.toLowerCase(), id]));
          const subjectIds = draft.subjects.map((name) => subjects.get(name.toLowerCase()));
          if (subjectIds.some((id) => !id)) throw new Error('A selected subject is unavailable for this grade and medium.');
          return this.api.put('/teachers/me/application', {
            currentOccupation: draft.occupation.trim(),
            experienceYears: years,
            experienceAdditionalMonths: additionalMonths,
            teachingMedium: medium,
            subjectIds,
          });
        }),
        switchMap(() => this.api.post<TeacherApplicationApiDto>('/teachers/me/application/submit', {})),
        map((dto) => this.toSnapshot(dto, ownerId)),
      );
  }

  resubmitCurrent(_revision: { reference: string; version: string }, draft: ApplicationDraftInput): Observable<ApplicationSnapshot> {
    return this.submitCurrent(draft);
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherClassReadApiAdapter implements TeacherClassReadPort {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readCurrent(): Observable<ConfirmedClass[]> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ items: { id: string; title: string; status: string; updatedAtUtc?: string | null; createdAtUtc: string }[] }>(
        '/teacher/classes?page=1&pageSize=50',
      )
      .pipe(
        switchMap((res) => {
          const items = res.items ?? [];
          if (!items.length) return of([] as ConfirmedClass[]);
          return forkJoin(
            items.map((cls) =>
              this.api
                .get<{ id: string; batchName: string; capacity: number; availableSeats?: number | null }[]>(
                  `/teacher/classes/${encodeURIComponent(cls.id)}/batches`,
                )
                .pipe(
                  catchError(() => of([])),
                  map((batches) => ({
                    ownerId,
                    serverReference: cls.id,
                    version: cls.updatedAtUtc ?? cls.createdAtUtc ?? 'v1',
                    title: cls.title,
                    statusLabel: cls.status || 'Draft',
                    pricingText: null,
                    batches: (batches ?? []).map((b) => ({
                      serverReference: b.id,
                      parentReference: cls.id,
                      name: b.batchName,
                      capacity: Math.min(20, Math.max(1, b.capacity || 20)),
                      availableSeats: b.availableSeats ?? null,
                    })),
                  })),
                ),
            ),
          );
        }),
      );
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherRosterApiAdapter implements TeacherRosterPort {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readBatch(classReference: string, batchReference: string, _cursor: string | null): Observable<RosterSnapshot> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return forkJoin({
      batch: this.api
        .get<{ capacity?: number; confirmedSeats?: number; availableSeats?: number }>(`/batches/${encodeURIComponent(batchReference)}`)
        .pipe(catchError(() => of({ capacity: 20 } as { capacity?: number; confirmedSeats?: number; availableSeats?: number }))),
      students: this.api.get<{
        items: { studentId?: string; id?: string; studentName?: string; fullName?: string; status?: string }[];
        totalCount?: number;
      }>(`/teacher/batches/${encodeURIComponent(batchReference)}/students?page=1&pageSize=50`),
    }).pipe(
      map(({ batch, students }) => {
        const capacity = Math.min(20, Math.max(1, batch.capacity ?? 20));
        const rows = (students.items ?? []).map((s, idx) => ({
          reference: s.studentId ?? s.id ?? `student-${idx}`,
          displayName: (s.studentName ?? s.fullName ?? 'Student').trim() || 'Student',
          enrollmentLabel: (s.status ?? 'Active').trim() || 'Active',
        }));
        return {
          ownerId,
          classReference,
          batchReference,
          capacity,
          enrolledCount: students.totalCount ?? rows.length,
          reservedCount: null,
          availableSeats: batch.availableSeats ?? Math.max(0, capacity - rows.length),
          students: rows,
          nextCursor: null,
        };
      }),
    );
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherQuestionBankApiAdapter implements TeacherQuestionBankPort {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readContext(): Observable<BankContext> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return forkJoin({
      papers: this.api
        .get<{ id: string; title?: string; subjectName?: string; year?: number; medium?: string; syllabusVersion?: string }[]>(
          '/xact/catalog/papers',
        )
        .pipe(catchError(() => of([]))),
      topics: this.api
        .get<{ id: string; name?: string; subjectName?: string }[]>('/xact/catalog/topics')
        .pipe(catchError(() => of([]))),
    }).pipe(
      map(({ papers, topics }) => ({
        ownerId,
        revision: 'v1',
        state: 'available',
        subjects: [],
        papers: (papers ?? []).map((p) => ({
          id: p.id,
          subject: p.subjectName ?? 'Subject',
          year: p.year ?? 2024,
          medium: p.medium ?? 'English',
          syllabus: p.syllabusVersion ?? 'Current',
          label: p.title ?? 'Past Paper',
          attribution: 'Exam Munnodi',
          rightsRevision: 'v1',
        })),
        topics: (topics ?? []).map((t) => ({
          id: t.id,
          subject: t.subjectName ?? 'Subject',
          label: t.name ?? 'Topic',
        })),
        difficulties: [],
        difficultySupported: false,
      })),
    );
  }

  readQuestions(_contextRevision: string, filter: Readonly<BankFilter>, _cursor: string | null): Observable<BankPage> {
    const params = new URLSearchParams();
    if (filter.subject) params.set('subject', filter.subject);
    if (filter.paper) params.set('paperId', filter.paper);
    if (filter.topic) params.set('topicId', filter.topic);
    if (filter.medium) params.set('medium', filter.medium);
    const qs = params.toString();
    return this.api
      .get<{ items?: unknown[] } | unknown[]>(`/xact/catalog/questions${qs ? `?${qs}` : ''}`)
      .pipe(
        map((res) => {
          const list = Array.isArray(res) ? res : (res?.items ?? []);
          return {
            items: list as BankPage['items'],
            nextCursor: null,
            total: list.length,
          };
        }),
      );
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherClassChangeApiAdapter implements TeacherClassChangePort {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readTarget(target: ChangeTarget): Observable<ChangeContext> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ items: { id: string; title: string; status: string }[] }>('/teacher/classes?page=1&pageSize=50')
      .pipe(
        map((res) => {
          const first = (res.items ?? [])[0];
          const classRef = target.kind === 'class' ? target.reference : (first?.id ?? target.reference);
          return {
            ownerId,
            target,
            classReference: classRef,
            batchReference: target.kind === 'class' ? null : target.reference,
            version: 'v1',
            scopeDescription: first?.title || `${target.kind} ${target.reference}`,
            statusLabel: first?.status || 'Scheduled',
            original: null,
            permissions: {
              cancel: { allowed: target.kind !== 'class', reasonRequired: true },
              reschedule: { allowed: target.kind !== 'class', reasonRequired: true },
            },
            affectedEnrollmentCount: null,
            notificationGuidance: 'Enrolled students will be notified automatically.',
            financialGuidance: null,
            notificationStatus: null,
          };
        }),
      );
  }

  execute(command: ChangeCommand): Observable<unknown> {
    if (command.target.kind === 'session') {
      if (command.action === 'cancel') {
        return this.api.post(`/teacher/sessions/${encodeURIComponent(command.target.reference)}/cancel`, {
          reason: command.reason,
        });
      }
      const startIso = command.proposed
        ? new Date(`${command.proposed.date}T${command.proposed.time}:00`).toISOString()
        : undefined;
      return this.api.patch(`/teacher/sessions/${encodeURIComponent(command.target.reference)}`, {
        scheduledStartAtUtc: startIso,
        reason: command.reason,
      });
    }
    if (command.action === 'cancel') {
      return this.api.patch(`/teacher/batches/${encodeURIComponent(command.target.reference)}`, {
        status: 'Cancelled',
      });
    }
    return this.api.post(`/teacher/batches/${encodeURIComponent(command.target.reference)}/reschedule`, {
      reason: command.reason,
      startsOn: command.proposed?.date,
    });
  }

  reconcile(command: Pick<ChangeCommand, 'target' | 'version' | 'action'>): Observable<ChangeContext> {
    return this.readTarget(command.target);
  }
}

interface TeacherDemoDto {
  id: string;
  classOfferingId: string;
  title: string;
  durationSeconds: number;
  processingStatus: 'Uploading' | 'Processing' | 'Ready' | 'Failed';
  moderationStatus: 'Pending' | 'Approved' | 'Rejected' | 'Withdrawn';
  rejectionReason: string | null;
  publishedAtUtc: string | null;
  reviewedAtUtc: string | null;
  createdAtUtc: string;
}

function teacherDemoRecord(demo: TeacherDemoDto, ownerId: string, subject: string, medium: string): DemoRecord {
  const processing = { Uploading: 'queued', Processing: 'processing', Ready: 'ready', Failed: 'failed' } as const;
  const review = { Pending: 'pending', Approved: 'approved', Rejected: 'rejected', Withdrawn: 'pending' } as const;
  const withdrawn = demo.moderationStatus === 'Withdrawn';
  const published = demo.moderationStatus === 'Approved' && !!demo.publishedAtUtc;
  return {
    ownerId,
    reference: demo.id,
    version: demo.createdAtUtc,
    classReference: demo.classOfferingId,
    title: demo.title,
    subject,
    medium,
    mediaReference: demo.id,
    durationSeconds: demo.durationSeconds,
    processing: processing[demo.processingStatus],
    review: review[demo.moderationStatus],
    publication: withdrawn ? 'withdrawn' : published ? 'published' : 'unpublished',
    active: !withdrawn,
    creatorLabel: 'You',
    submittedAt: demo.processingStatus === 'Uploading' ? null : demo.createdAtUtc,
    feedback: demo.rejectionReason,
    reviewedAt: demo.reviewedAtUtc,
    auditReference: null,
    permissions: { submit: false, resubmit: false, replace: false, playback: published && demo.processingStatus === 'Ready', editable: [] },
  };
}

@Injectable({ providedIn: 'root' })
export class TeacherDemoApiAdapter implements DemoVideoPort {
  private readonly api = inject(ApiClient);
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');

  readContext(): Observable<DemoContext> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ items: { id: string; title: string; medium: string; status: string; updatedAtUtc?: string | null; createdAtUtc: string }[] }>('/teacher/classes?page=1&pageSize=50')
      .pipe(
        map((res) => ({
          ownerId,
          version: 'v1',
          classes: (res.items ?? []).map((c) => ({
            reference: c.id,
            classVersion: c.updatedAtUtc ?? c.createdAtUtc ?? 'v1',
            subject: c.title,
            media: [c.medium || 'English'],
            canCreate: c.status !== 'Archived',
          })),
          policy: {
            version: 'v1',
            types: [{ extension: '.mp4', mime: 'video/mp4' }],
            maxBytes: 250 * 1024 * 1024,
            minSeconds: 1,
            maxSeconds: 7200,
          },
          rights: {
            version: 'v1',
            text: 'I confirm I own or have rights to publish this demonstration video.',
          },
        })),
      );
  }

  list(_cursor: string | null): Observable<{ items: DemoRecord[]; nextCursor: string | null }> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ items: { id: string; title: string; medium: string }[] }>('/teacher/classes?page=1&pageSize=50')
      .pipe(
        switchMap((res) => {
          const classes = res.items ?? [];
          if (!classes.length) return of({ items: [] as DemoRecord[], nextCursor: null });
          return forkJoin(
            classes.map((cls) =>
              this.api
                .get<TeacherDemoDto[]>(`/teacher/classes/${encodeURIComponent(cls.id)}/demos`)
                .pipe(map((demos) => demos.map((demo) => teacherDemoRecord(demo, ownerId, cls.title, cls.medium)))),
            ),
          ).pipe(map((lists) => ({ items: lists.flat(), nextCursor: null })));
        }),
      );
  }

  authorizeUpload(
    input: DemoInput,
    file: { name: string; type: string; size: number; durationSeconds: number },
  ): Observable<DemoUploadGrant> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .post<{ id: string; uploadExpiresAtUtc: string }>(
        `/teacher/classes/${encodeURIComponent(input.classReference)}/demos`,
        {
          title: input.title,
          description: '',
          durationSeconds: Math.max(1, Math.round(file.durationSeconds || 60)),
          fileSizeBytes: file.size,
          contentType: 'video/mp4',
          rightsDeclared: true,
          rightsEvidence: 'Declared via UR GURU Teacher Portal',
        },
      )
      .pipe(
        map((res) => ({
          ownerId,
          classReference: input.classReference,
          targetVersion: null,
          demoReference: res.id,
          mediaReference: res.id,
          operationReference: res.id,
          destination: `${this.base}/teacher/demos/${encodeURIComponent(res.id)}/upload`,
          expiresAt: Date.parse(res.uploadExpiresAtUtc),
        })),
      );
  }

  transfer(grant: DemoUploadGrant, file: File): Observable<DemoTransferEvent> {
    return this.http
      .put(grant.destination, file, {
        headers: new HttpHeaders({ 'Content-Type': 'video/mp4' }),
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        filter((ev) => ev.type === HttpEventType.UploadProgress || ev.type === HttpEventType.Response),
        map((ev): DemoTransferEvent =>
          ev.type === HttpEventType.UploadProgress
            ? { kind: 'progress', loaded: ev.loaded, total: ev.total ?? file.size }
            : { kind: 'transferred' },
        ),
      );
  }

  completeUpload(operationReference: string, context: Pick<DemoRecord, 'subject' | 'medium'>): Observable<DemoRecord> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .post<{ demo: TeacherDemoDto }>(`/teacher/demos/${encodeURIComponent(operationReference)}/complete-upload`, {})
      .pipe(map(({ demo }) => teacherDemoRecord(demo, ownerId, context.subject, context.medium)));
  }

  submitReview(): Observable<unknown> {
    return throwError(() => new Error('Demo review submission is unavailable.'));
  }

  update(): Observable<unknown> {
    return throwError(() => new Error('Demo editing is unavailable.'));
  }

  playback(reference: string, version: string): Observable<unknown> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ url: string; expiresAtUtc: string }>(`/demos/${encodeURIComponent(reference)}/playback`)
      .pipe(map((r) => ({ ownerId, demoReference: reference, version, url: r.url, expiresAt: Date.parse(r.expiresAtUtc) })));
  }
}

interface TeacherMaterialDto {
  id: string;
  classId: string;
  title: string;
  fileName: string;
  fileSizeBytes: number;
  createdAtUtc: string;
  status: 'Active' | 'Archived' | 'Withdrawn';
}

function teacherMaterialRecord(material: TeacherMaterialDto, ownerId: string, subject: string, medium: string): LearningMaterial {
  const status = { Active: 'published', Archived: 'archived', Withdrawn: 'withdrawn' } as const;
  return {
    ownerId,
    reference: material.id,
    revision: material.createdAtUtc,
    classReference: material.classId,
    title: material.title,
    subject,
    medium,
    type: 'pdf',
    visibilityKey: 'enrolled',
    visibilityLabel: 'Enrolled Students',
    status: status[material.status],
    currentVersion: material.id,
    publishedVersion: material.id,
    versions: [{
      reference: material.id,
      label: 'v1',
      fileName: material.fileName,
      mime: 'application/pdf',
      size: material.fileSizeBytes,
      createdAt: material.createdAtUtc,
      creatorLabel: 'You',
      scan: 'unavailable',
      parentVersion: null,
    }],
    permissions: { replace: false, publish: [], access: [], archive: material.status === 'Active' },
    archivePolicy: { reasonRequired: false, min: 0, max: 0 },
  };
}

@Injectable({ providedIn: 'root' })
export class TeacherMaterialApiAdapter implements TeacherMaterialPort {
  private readonly api = inject(ApiClient);
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');

  context(): Observable<MaterialContext> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ items: { id: string; title: string; medium: string; status: string; updatedAtUtc?: string | null; createdAtUtc: string }[] }>('/teacher/classes?page=1&pageSize=50')
      .pipe(
        map((res) => ({
          ownerId,
          revision: 'v1',
          canManage: true,
          classes: (res.items ?? []).map((c) => ({
            reference: c.id,
            classRevision: c.updatedAtUtc ?? c.createdAtUtc ?? 'v1',
            subject: c.title,
            media: [c.medium || 'English'],
            canCreate: c.status !== 'Archived',
            visibility: [{ key: 'enrolled', label: 'Enrolled Students' }],
          })),
          policy: { revision: 'v1', pdfAllowed: true, maxBytes: 20 * 1024 * 1024 },
        })),
      );
  }

  list(_cursor: string | null): Observable<{ items: unknown[]; nextCursor: string | null }> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ items: { id: string; title: string; medium: string; status: string }[] }>('/teacher/classes?page=1&pageSize=50')
      .pipe(
        switchMap((res) => {
          const classes = (res.items ?? []).filter((offering) => offering.status !== 'Archived');
          if (!classes.length) return of({ items: [], nextCursor: null });
          return forkJoin(
            classes.map((cls) =>
              this.api
                .get<TeacherMaterialDto[]>(`/classes/${encodeURIComponent(cls.id)}/materials`)
                .pipe(map((rows) => rows.map((material) => teacherMaterialRecord(material, ownerId, cls.title, cls.medium)))),
            ),
          ).pipe(map((lists) => ({ items: lists.flat(), nextCursor: null })));
        }),
      );
  }

  authorizeUpload(
    input: MaterialInput,
    file: { name: string; size: number; mime: 'application/pdf' },
  ): Observable<MaterialUploadGrant> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    const opId = crypto.randomUUID();
    const qs = new URLSearchParams({ title: input.title, fileName: file.name });
    return of({
      ownerId,
      classReference: input.classReference,
      resourceReference: opId,
      versionReference: opId,
      baseRevision: null,
      operationReference: opId,
      platformUpload: true,
      destination: `${this.base}/teacher/classes/${encodeURIComponent(input.classReference)}/materials?${qs.toString()}`,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });
  }

  transfer(grant: MaterialUploadGrant, file: File, context: Pick<LearningMaterial, 'subject' | 'medium'>): Observable<MaterialTransferEvent> {
    return this.http
      .post<TeacherMaterialDto>(grant.destination, file, {
        headers: new HttpHeaders({ 'Content-Type': 'application/pdf' }),
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        filter((ev) => ev.type === HttpEventType.UploadProgress || ev.type === HttpEventType.Response),
        map((ev): MaterialTransferEvent => {
          if (ev.type === HttpEventType.UploadProgress) {
            return { kind: 'progress', loaded: ev.loaded, total: ev.total ?? file.size };
          }
          if (!ev.body) throw new Error('Material upload response is missing the saved file.');
          return { kind: 'saved', record: teacherMaterialRecord(ev.body, grant.ownerId, context.subject, context.medium) };
        }),
      );
  }

  completeUpload(_operationReference: string): Observable<unknown> {
    return throwError(() => new Error('Material uploads are saved by the platform upload request.'));
  }

  publish(): Observable<unknown> {
    return throwError(() => new Error('Separate material publication is unavailable.'));
  }

  archive(reference: string, revision: string): Observable<unknown> {
    return this.api.patch<void>(`/teacher/materials/${encodeURIComponent(reference)}/status`, { status: 'Archived' })
      .pipe(map(() => ({ baseRevision: revision, archivedReference: reference })));
  }

  authorizeAccess(reference: string, revision: string, versionReference: string, purpose: 'preview' | 'download'): Observable<MaterialAccessGrant> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ url: string; expiresAtUtc: string }>(`/materials/${encodeURIComponent(reference)}/download`)
      .pipe(
        map((res) => ({
          ownerId,
          resourceReference: reference,
          revision,
          versionReference,
          purpose,
          url: res.url,
          expiresAt: Date.parse(res.expiresAtUtc),
        })),
      );
  }

  readAccess(grant: MaterialAccessGrant): Observable<Blob> {
    return this.http.get(grant.url, { responseType: 'blob' });
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherPaperApiAdapter implements TeacherPaperPort {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);
  private readonly bank = inject(TeacherQuestionBankApiAdapter);

  readPolicy(): Observable<PaperPolicy> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.bank.readContext().pipe(
      map((catalogue) => ({
        ownerId,
        revision: 'v1',
        catalogue,
        configurations: [],
        duration: { min: 5, max: 180, step: 5 },
        questionCount: { min: 1, max: 100 },
        scoring: null,
        canSave: true,
        canPreview: true,
        canPublish: true,
      })),
    );
  }

  list(): Observable<RemotePaper[]> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ items: { id: string; title: string; subjectName?: string; medium?: string; durationMinutes?: number; createdAtUtc?: string }[] }>(
        '/xact/teacher/papers?page=1&pageSize=50',
      )
      .pipe(
        map((res) =>
          (res.items ?? []).map((p) => ({
            ownerId,
            id: p.id,
            revision: p.createdAtUtc ?? 'v1',
            state: 'published' as const,
            version: 'v1',
            assignmentEligible: true,
            title: p.title,
            instructions: '',
            subject: p.subjectName ?? 'Subject',
            medium: p.medium ?? 'English',
            syllabus: 'Current',
            duration: p.durationMinutes ?? 60,
            references: [],
          })),
        ),
      );
  }

  read(paperId: string): Observable<RemotePaper> {
    const ownerId = this.session.current()?.identity?.id ?? '';
    return this.api
      .get<{ id: string; title: string; subjectName?: string; medium?: string; durationMinutes?: number }>(
        `/xact/teacher/papers/${encodeURIComponent(paperId)}`,
      )
      .pipe(
        map((p) => ({
          ownerId,
          id: p.id,
          revision: 'v1',
          state: 'published',
          version: 'v1',
          assignmentEligible: true,
          title: p.title,
          instructions: '',
          subject: p.subjectName ?? 'Subject',
          medium: p.medium ?? 'English',
          syllabus: 'Current',
          duration: p.durationMinutes ?? 60,
          references: [],
        })),
      );
  }

  saveDraft(input: PaperInput): Observable<unknown> {
    return this.api.post('/xact/teacher/papers', {
      title: input.title,
      instructions: input.instructions,
      durationMinutes: input.duration ?? 60,
      externalQuestionIds: input.references.map((r) => r.canonicalId),
    });
  }

  preview(): Observable<unknown> {
    return of({ ok: true });
  }

  publish(paperId: string): Observable<unknown> {
    return this.read(paperId);
  }

  reconcile(): Observable<unknown> {
    return of({ ok: true });
  }
}
