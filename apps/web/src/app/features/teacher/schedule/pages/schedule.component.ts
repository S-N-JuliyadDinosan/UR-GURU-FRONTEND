import { ClassChangeComponent } from '../../class-change.component';
import {
  Component,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TeacherClasses } from '../../class-management.service';
import { LocalSchedule, batchSchedules, validBatchFields } from '../../class-management.model';
import { TutorActivity } from '../../tutor-activity.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { DraftConfirmation, DraftConfirmationComponent } from '../../draft-confirmation.component';
import { endTime, overlaps, sameDayDuration, scheduleInstant } from '../../schedule-time';
@Component({
  selector: 'ur-teacher-schedule',
  providers: [DraftConfirmation],
  imports: [
    ClassChangeComponent,
    FormsModule,
    RouterLink,
    TutorTextPipe,
    DraftConfirmationComponent,
  ],
  templateUrl: './schedule.component.html',
  styleUrls: ['../../workspace.css', './schedule.component.css'],
})
export class ScheduleComponent {
  readonly classes = inject(TeacherClasses);
  readonly activity = inject(TutorActivity);
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  private readonly confirmation = inject(DraftConfirmation);
  readonly parent = computed(() =>
    this.classes.offerings().find((c) => c.localId === this.params().get('classId')),
  );
  readonly batch = computed(() =>
    this.classes
      .batches()
      .find(
        (b) => b.localId === this.params().get('batchId') && b.parentId === this.parent()?.localId,
      ),
  );
  readonly batches = computed(() =>
    this.classes.batches().filter((b) => b.parentId === this.parent()?.localId),
  );
  readonly step = computed(() => this.params().get('step'));
  readonly selected = computed(() =>
    this.batch()
      ? batchSchedules(this.batch()!).find((s) => s.localId === this.params().get('id'))
      : undefined,
  );
  readonly period = signal('all');
  readonly confirmedPeriod = signal('upcoming');
  readonly confirmedRows = computed(() =>
    (this.classes.account.dashboard()?.sessions ?? [])
      .filter((row) => {
        if (this.confirmedPeriod() === 'history')
          return ['cancelled', 'completed'].includes(row.state);
        if (!['scheduled', 'completed'].includes(row.state)) return false;
        const start = Date.parse(row.startsAt),
          now = this.classes.account.clock.now();
        return this.confirmedPeriod() === 'past'
          ? start < now
          : row.state === 'scheduled' && start >= now;
      })
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
  );
  readonly error = signal('');
  readonly rows = computed(() =>
    this.activity
      .schedule()
      .filter(
        (row) =>
          (!this.params().get('classId') || row.classId === this.parent()?.localId) &&
          (!this.params().get('batchId') || row.batchId === this.batch()?.localId),
      )
      .filter((row) => {
        const start = scheduleInstant(row.date, row.time, row.timezone),
          now = this.classes.account.clock.now();
        return (
          this.period() === 'all' ||
          (this.period() === 'unknown'
            ? start === null
            : start !== null && (this.period() === 'upcoming' ? start >= now : start < now))
        );
      }),
  );
  draft = this.empty();
  private baseline = '';
  private owner = '';
  private revision = 0;
  saving = false;
  readonly endTime = endTime;
  private empty(): Omit<LocalSchedule, 'localId' | 'batchId'> {
    return { date: '', time: '', duration: null, timezone: null };
  }
  constructor() {
    effect(() => {
      const params = this.params(),
        owner = this.classes.ownerKey();
      untracked(() => {
        const row = this.step() === 'edit' ? this.selected() : undefined;
        this.draft = row
          ? { date: row.date, time: row.time, duration: row.duration, timezone: row.timezone }
          : this.empty();
        this.owner = owner;
        this.revision = this.batch()?.revision ?? 0;
        this.baseline = JSON.stringify(this.draft);
        this.error.set('');
      });
    });
  }
  ngOnInit(): void {
    this.classes.account.refreshDashboard();
  }
  dirty(): boolean {
    return (
      ['create', 'edit'].includes(this.step() ?? '') &&
      this.owner === this.classes.ownerKey() &&
      JSON.stringify(this.draft) !== this.baseline
    );
  }
  confirmLeave(): boolean | Promise<boolean> {
    return (
      !this.dirty() || !this.classes.account.canEditLocal() || this.confirmation.ask('unsaved')
    );
  }
  select(classId: string, batchId = ''): void {
    void this.router.navigate(['/teacher/schedule'], {
      queryParams: { classId: classId || null, batchId: batchId || null },
    });
  }
  conflicts(): { count: number; incomplete: boolean } {
    let count = 0,
      incomplete =
        this.draft.duration === null ||
        !this.draft.timezone ||
        !this.classes.account.dashboard()?.sessions;
    for (const row of this.activity.schedule()) {
      if (row.id === this.selected()?.localId) continue;
      const result = overlaps(this.draft, { ...row, duration: row.minutes });
      if (
        row.date === this.draft.date &&
        row.time === this.draft.time &&
        row.timezone === this.draft.timezone
      )
        count++;
      else if (result) count++;
      if (result === null) incomplete = true;
    }
    const start = scheduleInstant(this.draft.date, this.draft.time, this.draft.timezone);
    for (const row of this.classes.account.dashboard()?.sessions ?? []) {
      if (row.state !== 'scheduled') continue;
      if (
        start !== null &&
        this.draft.duration !== null &&
        start < Date.parse(row.startsAt) + row.durationMinutes * 60000 &&
        Date.parse(row.startsAt) < start + this.draft.duration * 60000
      )
        count++;
    }
    return { count, incomplete };
  }
  async save(): Promise<void> {
    const batch = this.batch();
    if (
      this.saving ||
      !batch ||
      !['create', 'edit'].includes(this.step() ?? '') ||
      (this.step() === 'edit' && !this.selected()) ||
      this.owner !== this.classes.ownerKey()
    )
      return;
    if (
      !validBatchFields({ ...this.draft, name: batch.name, capacity: batch.capacity }) ||
      !sameDayDuration(this.draft.time, this.draft.duration) ||
      (this.draft.timezone !== null &&
        scheduleInstant(this.draft.date, this.draft.time, this.draft.timezone) === null)
    ) {
      this.error.set(
        'Enter a valid date, start time, positive duration and timezone. Overnight drafts are unavailable.',
      );
      return;
    }
    this.saving = true;
    const id = this.classes.saveSchedule(
      batch.localId,
      this.draft,
      this.revision,
      this.step() === 'edit' ? this.selected()?.localId : undefined,
    );
    if (!id) {
      this.error.set('Schedule could not be saved. Reopen the current batch and check its fields.');
      this.saving = false;
      return;
    }
    this.baseline = JSON.stringify(this.draft);
    try {
      await this.router.navigate(['/teacher/schedule'], {
        queryParams: { classId: batch.parentId, batchId: batch.localId },
      });
    } finally {
      this.saving = false;
    }
  }
  async cancel(): Promise<void> {
    if (!(await this.confirmLeave())) return;
    this.baseline = JSON.stringify(this.draft);
    this.select(this.parent()?.localId ?? '', this.batch()?.localId ?? '');
  }
  async discard(id: string, batchId: string): Promise<void> {
    const batch = this.classes.batches().find((b) => b.localId === batchId),
      owner = this.classes.ownerKey();
    if (
      !batch ||
      !(await this.confirmation.ask('schedule', 0, 1)) ||
      owner !== this.classes.ownerKey()
    )
      return;
    if (!this.classes.discardSchedule(batchId, id, batch.revision))
      this.error.set('Schedule could not be saved. Reopen the current batch and check its fields.');
  }
  @HostListener('window:beforeunload', ['$event']) beforeUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
}
