import { Injectable, inject } from '@angular/core';
import { Observable, catchError, defaultIfEmpty, filter, from, map, mergeMap, of, switchMap, take, throwError } from 'rxjs';
import { SessionService } from '@ur/core/auth/session.service';
import { LiveContext, LiveGrant, TeacherLivePort } from './live-classroom.model';
import { LiveSessionDto, LiveSessionsApiService, mapJoinDtoToGrant } from './live-sessions-api.service';

@Injectable({ providedIn: 'root' })
export class TeacherLiveApiAdapter implements TeacherLivePort {
  private readonly liveApi = inject(LiveSessionsApiService);
  private readonly session = inject(SessionService);
  private readonly grants = new Map<string, Pick<LiveContext, 'classReference' | 'batchReference' | 'version'>>();
  private grantOwner = '';

  readSession(reference: string): Observable<LiveContext | null> {
    const ownerId = this.currentOwnerId();
    if (!ownerId) return of(null);
    this.grants.delete(reference);

    return this.liveApi.listTeacherClasses().pipe(
      switchMap((classesRes) => {
        const classes = classesRes.items ?? [];
        if (!classes.length) return of(null);
        return from(classes).pipe(
          mergeMap(
            (cls) =>
              this.liveApi.listClassBatches(cls.id).pipe(
                catchError(() => of([])),
                switchMap((batches) =>
                  from(batches ?? []).pipe(
                    mergeMap(
                      (batch) =>
                        this.liveApi.listBatchSessions(batch.id).pipe(
                          catchError(() => of({ items: [] as LiveSessionDto[] })),
                          map((sessionsRes) => {
                            const match = (sessionsRes.items ?? []).find((s) => s.id === reference);
                            if (!match || ownerId !== this.currentOwnerId()) return null;
                            const context = this.toContext(match, ownerId, cls.id, cls.title, batch.batchName);
                            this.grants.set(reference, {
                              classReference: context.classReference,
                              batchReference: context.batchReference,
                              version: context.version,
                            });
                            return context;
                          }),
                        ),
                      3,
                    ),
                  ),
                ),
              ),
            3,
          ),
          filter((ctx): ctx is LiveContext => ctx !== null),
          take(1),
          defaultIfEmpty(null),
        );
      }),
      catchError(() => of(null)),
    );
  }

  authorize(reference: string, version: string, _mode: 'start' | 'join'): Observable<LiveGrant> {
    const ownerId = this.currentOwnerId();
    const context = this.grants.get(reference);
    if (!ownerId || !context || context.version !== version) {
      return throwError(() => new Error('Reload the live session before joining.'));
    }

    return this.liveApi.joinSession(reference).pipe(
      map((res) => mapJoinDtoToGrant(res, ownerId, context.classReference, context.batchReference, version)),
    );
  }

  endSession(reference: string, version: string) {
    const ownerId = this.currentOwnerId();
    return this.liveApi.endSession(reference).pipe(
      map((res) => ({
        ownerId,
        sessionReference: reference,
        baseVersion: version,
        version: res.updatedAtUtc ?? version,
        ended: true as const,
      })),
    );
  }

  private currentOwnerId(): string {
    const ownerId = this.session.current()?.identity?.id ?? '';
    if (ownerId !== this.grantOwner) {
      this.grants.clear();
      this.grantOwner = ownerId;
    }
    return ownerId;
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
