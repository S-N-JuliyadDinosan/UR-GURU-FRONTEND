import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Subscription, take } from 'rxjs';
import { TeacherClasses } from './class-management.service';
import { TeacherRoster } from './roster.service';
import { TutorActivity } from './tutor-activity.service';
import {
  ChangeAction,
  ChangeCommand,
  ChangeContext,
  ChangeResult,
  ChangeTarget,
  ChangeTiming,
  TEACHER_CLASS_CHANGE_PORT,
  changeContext,
  sameTarget,
  validChangeTiming,
} from './class-change.model';
import { overlaps, scheduleInstant } from './schedule-time';
/** Component-lived operation coordinator. No competing class/schedule store, HTTP client or runtime mock. */
@Injectable()
export class TeacherClassChanges {
  readonly classes = inject(TeacherClasses);
  readonly account = this.classes.account;
  readonly roster = inject(TeacherRoster);
  private readonly activity = inject(TutorActivity);
  private readonly port = inject(TEACHER_CLASS_CHANGE_PORT);
  private readonly destroyRef = inject(DestroyRef);
  readonly available = !!this.port;
  readonly target = signal<ChangeTarget | null>(null);
  readonly action = signal<ChangeAction>('cancel');
  readonly reason = signal('');
  readonly proposed = signal<ChangeTiming>({ date: '', time: '', duration: null, timezone: null });
  readonly phase = signal<
    | 'editing'
    | 'loading'
    | 'confirmation'
    | 'submitting'
    | 'unavailable'
    | 'failed'
    | 'unconfirmed'
    | 'confirmed'
    | 'rejected'
  >('editing');
  readonly message = signal('');
  readonly dialog = signal(false);
  private readonly data = signal<ChangeContext | null>(null);
  private readonly sourceStamp = signal('');
  private readonly owner = signal<ReturnType<typeof this.account.currentSession>>(null);
  private readonly unresolved = new Map<string, Omit<ChangeCommand, 'reason'>>();
  private request?: Subscription;
  private epoch = 0;
  private reviewed = '';
  private pending: ChangeCommand | null = null;
  readonly choices = computed(() => {
    if (!this.account.identity()) return [];
    return [
      ...(this.classes.confirmed() ?? []).flatMap((c) => [
        { target: { kind: 'class' as const, reference: c.serverReference }, label: c.title },
        ...c.batches.map((b) => ({
          target: { kind: 'batch' as const, reference: b.serverReference },
          label: c.title + ' · ' + b.name,
        })),
      ]),
      ...(this.account.dashboard()?.sessions ?? [])
        .filter((s) => s.state !== 'draft')
        .map((s) => ({
          target: { kind: 'session' as const, reference: s.reference },
          label: s.title + ' · ' + s.startsAt,
        })),
    ];
  });
  readonly known = computed(() => this.choices().find((c) => sameTarget(c.target, this.target())));
  private sourceFingerprint(): string {
    const target = this.target();
    if (!target) return '';
    if (target.kind === 'session')
      return JSON.stringify(
        this.account.dashboard()?.sessions?.find((row) => row.reference === target.reference),
      );
    return JSON.stringify(
      this.classes
        .confirmed()
        ?.find((row) =>
          target.kind === 'class'
            ? row.serverReference === target.reference
            : row.batches.some((b) => b.serverReference === target.reference),
        ),
    );
  }
  readonly context = computed(() =>
    this.account.identity() &&
    this.owner() === this.account.currentSession() &&
    this.known() &&
    (this.phase() === 'confirmed' || this.sourceStamp() === this.sourceFingerprint()) &&
    sameTarget(this.data()?.target ?? null, this.target())
      ? this.data()
      : null,
  );
  readonly impact = computed(() => this.context()?.affectedEnrollmentCount ?? null);
  readonly busy = computed(() => ['loading', 'submitting'].includes(this.phase()));
  readonly canSubmit = computed(
    () =>
      !!this.port &&
      !!this.context() &&
      !!this.account.identity() &&
      this.dialog() &&
      this.phase() === 'confirmation' &&
      this.reviewed === this.signature() &&
      this.eligible() &&
      !this.validation(),
  );
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.reset(true));
    let previous = this.account.currentSession();
    effect(() => {
      const current = this.account.currentSession(),
        known = this.known();
      const source = this.sourceFingerprint();
      if (this.phase() === 'loading' && this.sourceStamp() !== source) {
        untracked(() => this.reset());
        return;
      }
      if (this.dialog() && this.data() && this.sourceStamp() !== source)
        untracked(() => this.dismiss());
      if (current !== previous || (this.target() && !known)) {
        const replaced = current !== previous;
        previous = current;
        untracked(() => this.reset(replaced));
      }
    });
  }
  private reset(clearUnresolved = false): void {
    if (clearUnresolved) this.unresolved.clear();
    this.epoch++;
    this.request?.unsubscribe();
    this.data.set(null);
    this.owner.set(null);
    this.target.set(null);
    this.reason.set('');
    this.proposed.set({ date: '', time: '', duration: null, timezone: null });
    this.dialog.set(false);
    this.reviewed = '';
    this.pending = null;
    this.message.set('');
    this.phase.set('editing');
    this.roster.select('', '');
  }
  select(target: ChangeTarget | null): void {
    this.reset();
    if (target && this.choices().some((c) => sameTarget(c.target, target))) {
      this.target.set({ ...target });
      const pending = this.unresolved.get(JSON.stringify(target));
      if (pending) {
        this.pending = { ...structuredClone(pending), reason: '' };
        this.action.set(pending.action);
        this.phase.set('unconfirmed');
        this.message.set(
          'Outcome unconfirmed. Do not submit again; reconcile the operation status.',
        );
      }
    }
  }
  setAction(action: ChangeAction): void {
    if (this.busy() || this.pending) return;
    this.action.set(action);
    this.dialog.set(false);
    this.reviewed = '';
    this.message.set('');
    this.phase.set(this.context() ? 'editing' : 'unavailable');
  }
  private owned(context: ChangeContext): boolean {
    const parent = this.classes
      .confirmed()
      ?.find((c) => c.serverReference === context.classReference);
    return (
      !!parent &&
      (context.batchReference === null ||
        parent.batches.some((b) => b.serverReference === context.batchReference))
    );
  }
  eligible(): boolean {
    const c = this.context();
    return (
      !!c &&
      c.permissions[this.action()].allowed &&
      this.owned(c) &&
      (this.action() !== 'reschedule' || (!!c.original && c.original.duration !== null))
    );
  }
  validation(): string {
    const c = this.context();
    if (c?.permissions[this.action()].reasonRequired && !this.reason().trim())
      return 'Enter the required operation reason.';
    if (this.action() === 'reschedule' && c) {
      const proposed = this.proposed();
      if (!validChangeTiming(proposed) || proposed.duration === null)
        return 'Enter a valid date, time, timezone and positive duration. Overnight changes are unavailable.';
      if (!c.original || proposed.duration !== c.original.duration)
        return 'Duration changes require an approved financial policy and are unavailable.';
      if (JSON.stringify(proposed) === JSON.stringify(c.original))
        return 'Choose a new schedule before requesting rescheduling.';
    }
    return '';
  }
  conflicts(): { count: number; incomplete: boolean } {
    const proposed = this.proposed(),
      original = this.context()?.original;
    let count = 0,
      incomplete =
        !this.account.dashboard()?.sessions || !proposed.timezone || proposed.duration === null;
    for (const row of this.activity.schedule()) {
      const result = overlaps(proposed, {
        date: row.date,
        time: row.time,
        timezone: row.timezone,
        duration: row.minutes,
      });
      if (result) count++;
      if (result === null) incomplete = true;
    }
    const start = scheduleInstant(proposed.date, proposed.time, proposed.timezone);
    for (const row of this.account.dashboard()?.sessions ?? []) {
      if (
        row.state !== 'scheduled' ||
        (this.target()?.kind === 'session' && row.reference === this.target()?.reference)
      )
        continue;
      // Batch/class source intervals cannot be identified safely without approved schedule links.
      if (this.target()?.kind !== 'session' && original) incomplete = true;
      if (
        start !== null &&
        proposed.duration !== null &&
        start < Date.parse(row.startsAt) + row.durationMinutes * 60000 &&
        Date.parse(row.startsAt) < start + proposed.duration * 60000
      )
        count++;
    }
    return { count, incomplete };
  }
  private signature(): string {
    return JSON.stringify({
      target: this.target(),
      version: this.context()?.version,
      action: this.action(),
      reason: this.reason(),
      proposed: this.proposed(),
      source: this.sourceFingerprint(),
    });
  }
  review(): void {
    if (this.busy() || this.pending || ['confirmed', 'unconfirmed'].includes(this.phase())) return;
    const error = this.validation();
    if (error) {
      this.message.set(error);
      return;
    }
    this.reviewed = this.signature();
    this.message.set('');
    this.phase.set(this.eligible() && this.port ? 'confirmation' : 'unavailable');
    this.dialog.set(true);
  }
  dismiss(): void {
    if (this.phase() === 'submitting') return;
    this.dialog.set(false);
    if (this.phase() === 'confirmation') this.phase.set('editing');
  }
  load(): void {
    if (!this.port || !this.account.identity() || !this.known() || this.busy()) return;
    const target = { ...this.target()! },
      owner = this.account.currentSession()!,
      epoch = ++this.epoch,
      source = this.sourceFingerprint();
    this.request?.unsubscribe();
    this.sourceStamp.set(source);
    this.phase.set('loading');
    this.message.set('');
    this.dialog.set(false);
    this.data.set(null);
    let responded = false;
    const current = () =>
      !this.destroyRef.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      sameTarget(target, this.target()) &&
      source === this.sourceFingerprint();
    const fail = () => {
      this.phase.set('failed');
      this.message.set('Operation details could not be retrieved. Refresh when available.');
    };
    try {
      this.request = this.port
        .readTarget(target)
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const context = changeContext(value, owner.identity!.id, target);
            if (!context || !this.owned(context)) {
              fail();
              return;
            }
            this.owner.set(owner);
            this.sourceStamp.set(source);
            this.data.set(context);
            this.proposed.set(
              context.original
                ? { ...context.original }
                : { date: '', time: '', duration: null, timezone: null },
            );
            this.roster.select(context.classReference, context.batchReference ?? '');
            this.phase.set(this.pending ? 'unconfirmed' : 'editing');
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current() && !responded) fail();
          },
        });
    } catch {
      if (current()) fail();
    }
  }
  submit(): void {
    if (!this.canSubmit()) return;
    const context = this.context()!;
    const command: ChangeCommand = {
      target: { ...context.target },
      version: context.version,
      action: this.action(),
      reason: this.reason().trim(),
      proposed: this.action() === 'reschedule' ? { ...this.proposed() } : null,
    };
    this.pending = command;
    this.unresolved.set(JSON.stringify(command.target), {
      target: { ...command.target },
      version: command.version,
      action: command.action,
      proposed: command.proposed ? { ...command.proposed } : null,
    });
    this.run(command, false);
  }
  reconcile(): void {
    if (
      !this.port ||
      !this.pending ||
      this.busy() ||
      this.phase() !== 'unconfirmed' ||
      !this.context()
    )
      return;
    this.run(this.pending, true);
  }
  private run(command: ChangeCommand, reconcile: boolean): void {
    const owner = this.account.currentSession()!,
      epoch = ++this.epoch,
      target = { ...command.target },
      previous = this.context()!;
    this.phase.set('submitting');
    this.dialog.set(false);
    this.message.set('');
    let responded = false;
    const current = () =>
      !this.destroyRef.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      sameTarget(target, this.target());
    const unknown = () => {
      this.phase.set('unconfirmed');
      this.message.set('Outcome unconfirmed. Do not submit again; reconcile the operation status.');
    };
    try {
      this.request = (
        reconcile
          ? this.port!.reconcile({ target, version: command.version, action: command.action })
          : this.port!.execute(structuredClone(command))
      )
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const v = value as ChangeResult;
            if (
              !v ||
              v.ownerId !== owner.identity!.id ||
              !sameTarget(v.target, target) ||
              v.baseVersion !== command.version ||
              v.action !== command.action ||
              !['confirmed', 'rejected', 'unconfirmed'].includes(v.outcome)
            ) {
              unknown();
              return;
            }
            if (v.outcome === 'unconfirmed') {
              unknown();
              return;
            }
            const context = changeContext(v.current, owner.identity!.id, target);
            if (
              !context ||
              !this.owned(context) ||
              context.classReference !== previous.classReference ||
              context.batchReference !== previous.batchReference ||
              (v.outcome === 'confirmed' &&
                (context.version === command.version ||
                  (command.action === 'reschedule' &&
                    (!context.original ||
                      !command.proposed ||
                      scheduleInstant(
                        context.original.date,
                        context.original.time,
                        context.original.timezone,
                      ) !==
                        scheduleInstant(
                          command.proposed.date,
                          command.proposed.time,
                          command.proposed.timezone,
                        ) ||
                      context.original.duration !== command.proposed.duration))))
            ) {
              unknown();
              return;
            }
            this.data.set(context);
            this.owner.set(owner);
            this.pending = null;
            this.unresolved.delete(JSON.stringify(command.target));
            this.reason.set('');
            this.phase.set(v.outcome);
            this.message.set(
              v.outcome === 'confirmed'
                ? 'Operation confirmed by the backend. Refresh confirmed views for the latest schedules.'
                : 'Operation was not applied. Review the refreshed restrictions before trying again.',
            );
            if (v.outcome === 'confirmed') {
              this.classes.refresh();
              this.account.refreshDashboard();
            }
          },
          error: () => {
            if (current()) unknown();
          },
          complete: () => {
            if (current() && !responded) unknown();
          },
        });
    } catch {
      if (current()) unknown();
    }
  }
}
