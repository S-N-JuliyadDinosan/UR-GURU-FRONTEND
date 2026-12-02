import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { SessionService } from '@ur/core/auth/session.service';
import { LiveContext, LiveGrant, TeacherLivePort } from './live-classroom.model';
import { LiveSessionDto, LiveSessionsApiService, mapJoinDtoToGrant } from './live-sessions-api.service';

@Injectable({ providedIn: 'root' })
export class TeacherLiveApiAdapter implements TeacherLivePort {
  private readonly liveApi = inject(LiveSessionsApiService);
  private readonly session = inject(SessionService);
  private readonly cache = new Map<string, { session: LiveSessionDto; classId: string; classTitle: string; batchTitle: string }>();

  readSession(reference: string): Observable<LiveContext | null> {
    const ownerId = this.currentOwnerId();
    const cached = this.cache.get(reference);
    if (cached) {
      return of(this.toContext(cached.session, ownerId, cached.classId, cached.classTitle, cached.batchTitle));
    }

    return this.liveApi.listTeacherClasses().pipe(
      switchMap((classesRes) => {
        const classes = classesRes.items ?? [];
        if (!classes.length) return of(null);
        const firstClass = classes[0];
        return this.liveApi.listClassBatches(firstClass.id).pipe(
          switchMap((batches) => {
            const firstBatch = batches?.[0];
            if (!firstBatch) return of(null);
            return this.liveApi.listBatchSessions(firstBatch.id).pipe(
              map((sessionsRes) => {
                const match = (sessionsRes.items ?? []).find((s) => s.id === reference);
                if (!match) return null;
                this.cache.set(reference, {
                  session: match,
                  classId: firstClass.id,
                  classTitle: firstClass.title,
                  batchTitle: firstBatch.batchName,
                });
                return this.toContext(match, ownerId, firstClass.id, firstClass.title, firstBatch.batchName);
              }),
            );
          }),
        );
      }),
      catchError(() => of(null)),
    );
  }

  authorize(reference: string, version: string, _mode: 'start' | 'join'): Observable<LiveGrant> {
    const ownerId = this.currentOwnerId();
    const cached = this.cache.get(reference);
    const classId = cached?.classId ?? reference;
    const batchId = cached?.session.batchId ?? reference;

    return this.liveApi.joinSession(reference).pipe(
      map((res) => mapJoinDtoToGrant(res, ownerId, classId, batchId, version)),
    );
  }

  endSession(reference: string, _version: string): Observable<LiveSessionDto> {
    return this.liveApi.endSession(reference);
  }

  private currentOwnerId(): string {
    const cur = this.session.current();
    return cur?.identity?.id ?? '';
  }

  private toContext(
    s: LiveSessionDto,
    ownerId: string,
    classId: string,
    classTitle: string,
    batchTitle: string,
  ): LiveContext {
    const startMs = Date.parse(s.scheduledStartAtUtc);
    const endMs = Date.parse(s.scheduledEndAtUtc);
    const duration =
      Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs
        ? Math.round((endMs - startMs) / 60000)
        : null;
    const status = s.status.toLowerCase();
    return {
      ownerId,
      sessionReference: s.id,
      classReference: classId,
      batchReference: s.batchId,
      version: s.updatedAtUtc ?? s.createdAtUtc,
      title: s.title,
      classTitle,
      batchTitle,
      statusLabel: s.status,
      scheduledAt: s.scheduledStartAtUtc,
      duration,
      timezone: 'Asia/Colombo',
      canJoin: s.canJoinNow,
      canStart: s.canJoinNow && status === 'scheduled',
      canEnd: status === 'active',
      publish: { camera: true, microphone: true, screenShare: true },
    };
  }
}
