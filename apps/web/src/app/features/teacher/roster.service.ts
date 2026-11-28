import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Subscription, take } from 'rxjs';
import { TeacherClasses } from './class-management.service';
import { RosterSnapshot, TEACHER_ROSTER_PORT, rosterSnapshot } from './roster.model';
@Injectable()
export class TeacherRoster {
  readonly classes = inject(TeacherClasses);
  private readonly account = this.classes.account;
  private readonly port = inject(TEACHER_ROSTER_PORT);
  private readonly destroyRef = inject(DestroyRef);
  readonly available = !!this.port;
  readonly classId = signal('');
  readonly batchId = signal('');
  readonly busy = signal(false);
  readonly error = signal('');
  private readonly data = signal<RosterSnapshot | null>(null);
  private readonly owner = signal<ReturnType<typeof this.account.currentSession>>(null);
  private epoch = 0;
  private request?: Subscription;
  readonly parent = computed(() =>
    this.classes.confirmed()?.find((c) => c.serverReference === this.classId()),
  );
  readonly batch = computed(() =>
    this.parent()?.batches.find((b) => b.serverReference === this.batchId()),
  );
  readonly snapshot = computed(() =>
    this.account.identity() &&
    this.owner() === this.account.currentSession() &&
    this.batch() &&
    this.data()?.batchReference === this.batchId() &&
    this.data()?.classReference === this.classId()
      ? this.data()
      : null,
  );
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    effect(() => {
      this.account.currentSession();
      this.classId();
      this.batchId();
      this.batch();
      untracked(() => this.clear());
    });
  }
  private clear(): void {
    this.epoch++;
    this.request?.unsubscribe();
    this.data.set(null);
    this.busy.set(false);
    this.error.set('');
  }
  select(classId: string, batchId: string): void {
    if (classId === this.classId() && batchId === this.batchId()) return;
    this.clear();
    this.classId.set(classId);
    this.batchId.set(batchId);
  }
  load(cursor: string | null = null): void {
    if (!this.port || !this.account.identity() || !this.batch() || this.busy()) return;
    if (cursor !== null && cursor !== this.snapshot()?.nextCursor) return;
    const owner = this.account.currentSession()!,
      parent = this.parent()!,
      batch = this.batch()!,
      epoch = this.epoch;
    const current = () =>
      !this.destroyRef.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      parent.serverReference === this.classId() &&
      batch.serverReference === this.batch()?.serverReference;
    this.busy.set(true);
    this.error.set('');
    this.data.set(null);
    let responded = false;
    const fail = () => {
      this.data.set(null);
      this.error.set('Roster could not be retrieved. Retry when available.');
      this.busy.set(false);
    };
    try {
      this.request = this.port
        .readBatch(parent.serverReference, batch.serverReference, cursor)
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const data = rosterSnapshot(
              value,
              owner.identity!.id,
              parent.serverReference,
              batch.serverReference,
              batch.capacity,
            );
            if (!data) {
              fail();
              return;
            }
            this.owner.set(owner);
            this.data.set(data);
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current()) {
              this.busy.set(false);
              if (!responded) fail();
            }
          },
        });
    } catch {
      if (current()) fail();
    }
  }
}
