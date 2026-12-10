import { ClassChangeComponent } from '../../class-change.component';
import { DecimalPipe } from '@angular/common';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, HostListener, computed, effect, inject, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NgModel } from '@angular/forms';
import { TeacherClasses } from '../../class-management.service';
import {
  BatchFields,
  LocalBatch,
  validCapacity,
  validBatchFields,
  batchSchedules,
} from '../../class-management.model';
import { DraftConfirmation, DraftConfirmationComponent } from '../../draft-confirmation.component';
@Component({
  selector: 'ur-teacher-batches',
  providers: [DraftConfirmation],
  imports: [
    ClassChangeComponent,
    TutorTextPipe,
    RouterLink,
    FormsModule,
    DecimalPipe,
    DraftConfirmationComponent,
  ],
  templateUrl: './batches.component.html',
  styleUrls: ['../../workspace.css', './batches.component.css'],
})
export class BatchesPageComponent {
  readonly batchSchedules = batchSchedules;
  protected readonly classes = inject(TeacherClasses);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly confirmation = inject(DraftConfirmation);
  protected readonly parent = computed(() => {
    const key = this.params().get('classId');
    return this.classes.offerings().find((row) => row.localId === key || row.serverReference === key);
  });
  protected readonly serverClass = computed(() => {
    const reference = this.parent()?.serverReference ?? this.params().get('classId');
    return this.classes.confirmed()?.find((row) => row.serverReference === reference);
  });
  protected readonly classKey = computed(() =>
    this.serverClass()?.serverReference ?? this.parent()?.localId ?? '',
  );
  protected readonly localClasses = computed(() =>
    this.classes.offerings().filter((row) =>
      !this.classes.confirmed()?.some((confirmed) => confirmed.serverReference === row.serverReference),
    ),
  );
  protected readonly serverReference = computed(() =>
    this.serverClass()?.serverReference ?? this.parent()?.serverReference,
  );
  protected readonly selected = computed(() =>
    this.classes
      .batches()
      .find((b) => b.localId === this.params().get('id') && b.parentId === this.parent()?.localId),
  );
  protected readonly rows = computed(() =>
    this.classes.batches().filter((b) => b.parentId === this.parent()?.localId && (!this.serverReference() || !b.serverReference)),
  );
  protected readonly step = computed(() => this.params().get('step'));
  protected draft: BatchFields = this.empty();
  protected sessionCount: number | null = null;
  protected additionalDates: string[] = [];
  protected reviewing = false;
  protected reviewError = '';
  private reviewedRate: number | undefined;
  protected readonly hourlyRate = computed(() =>
    this.serverClass()?.proposedHourlyRate ?? this.parent()?.proposedHourlyRate,
  );

  protected get endDate(): string {
    const start = new Date(`${this.draft.date}T00:00:00Z`);
    if (!Number.isFinite(start.getTime())) return '';
    const end = new Date(start);
    end.setUTCMonth(start.getUTCMonth() + 1, 0);
    return end.toISOString().slice(0, 10);
  }

  protected get sessionDates(): string[] {
    return [this.draft.date, ...this.additionalDates].sort();
  }

  protected setSessionCount(count: number | null): void {
    this.sessionCount = count;
    const length = count !== null && Number.isInteger(count) && count >= 1 && count <= 31 ? count - 1 : 0;
    this.additionalDates = Array.from({ length }, (_, index) => this.additionalDates[index] ?? '');
  }

  protected review(): void {
    if (!this.serverReference() || this.step() !== 'create' || !this.classes.account.canEditLocal()) return;
    this.reviewError = '';
    const dates = this.sessionDates;
    const duration = this.draft.duration;
    const [hour, minute] = this.draft.time.split(':').map(Number);
    if (!validBatchFields(this.draft) || !duration || !Number.isInteger(duration) || hour * 60 + minute + duration >= 1440) {
      this.reviewError = 'Enter valid batch details and a session that ends before midnight.';
      return;
    }
    if (!this.endDate || dates.length !== this.sessionCount || new Set(dates).size !== dates.length ||
        dates.some(date => date < this.draft.date || date > this.endDate)) {
      this.reviewError = 'Choose a different date for each session within the start date’s calendar month.';
      return;
    }
    this.reviewedRate = this.hourlyRate();
    this.reviewing = true;
  }

  protected get earningsPreview() {
    const rate = this.hourlyRate();
    const duration = this.draft.duration;
    if (!rate || !this.endDate || !duration || !Number.isInteger(duration) || duration < 1) return null;
    const tuitionCents = Math.round(rate * duration * this.sessionCount! * 100 / 60);
    const commissionCents = Math.round(tuitionCents / 5);
    return {
      tuition: tuitionCents / 100,
      commission: commissionCents / 100,
      earnings: (tuitionCents - commissionCents) / 100,
    };
  }
  private baseline = '';
  private editOwner = '';
  private revision?: number;
  protected saving = false;
  capacityError = '';
  private empty(): BatchFields {
    return {
      name: '',
      capacity: this.parent?.()?.capacity ?? 20,
      date: '',
      time: '',
      duration: null,
      timezone: 'Asia/Colombo',
    };
  }
  constructor() {
    effect(() => {
      const classId = this.params().get('classId'),
        id = this.params().get('id'),
        step = this.step(),
        owner = this.classes.ownerKey();
      untracked(() => {
        const row =
          step === 'edit'
            ? this.classes.batches().find((b) => b.localId === id && b.parentId === classId)
            : undefined;
        this.draft = row
          ? {
              name: row.name,
              capacity: row.capacity,
              date: row.schedule.date,
              time: row.schedule.time,
              duration: row.schedule.duration,
              timezone: row.schedule.timezone,
            }
          : this.empty();
        this.sessionCount = null;
        this.additionalDates = [];
        this.reviewing = false;
        this.reviewError = '';
        this.revision = row?.revision;
        this.editOwner = owner;
        this.baseline = JSON.stringify(this.draft);
        this.capacityError = '';
      });
    });
  }
  ngOnInit(): void {
    this.classes.refresh();
  }
  protected dirty(): boolean {
    return (
      this.step() !== 'details' &&
      this.editOwner === this.classes.ownerKey() &&
      (JSON.stringify(this.draft) !== this.baseline || this.sessionCount !== null)
    );
  }
  validateCapacity(value: unknown = this.draft.capacity): boolean {
    const valid = validCapacity(value);
    this.capacityError = valid
      ? ''
      : 'Batch capacity must be a whole number between 1 and 20 students.';
    return valid;
  }
  protected async selectClass(id: string, picker: NgModel): Promise<void> {
    const moved = await this.router.navigate(['/teacher/batches'], {
      queryParams: id ? { classId: id } : {},
    });
    if (!moved)
      picker.control.setValue(this.classKey(), {
        emitEvent: false,
        emitViewToModelChange: false,
      });
  }
  protected async save(): Promise<void> {
    const parent = this.parent();
    const reference = this.serverReference();
    if (
      !['create', 'edit'].includes(this.step() ?? '') ||
      this.saving ||
      (!parent && !reference) ||
      this.editOwner !== this.classes.ownerKey() ||
      (this.step() === 'edit' && !this.selected()) ||
      !this.validateCapacity()
    )
      return;
    this.saving = true;
    try {
      if (reference && this.step() === 'create') {
        if (!this.reviewing || !this.classes.serverWritesAvailable) return;
        if (this.reviewedRate !== this.hourlyRate()) {
          this.reviewing = false;
          this.reviewError = 'The hourly rate changed. Review the updated estimate before creating the batch.';
          return;
        }
        if (!(await this.classes.saveBatchToServer(reference, this.draft, this.endDate, this.sessionDates))) return;
        this.sessionCount = null;
        this.baseline = JSON.stringify(this.draft);
        await this.router.navigate(['/teacher/batches'], { queryParams: { classId: reference } });
        return;
      }
      if (!parent || this.selected()?.serverReference) return;
      const id = this.classes.saveBatch(
        parent.localId,
        this.draft,
        this.step() === 'edit' ? (this.params().get('id') ?? undefined) : undefined,
        this.revision,
      );
      if (!id) return;
      this.baseline = JSON.stringify(this.draft);
      await this.router.navigate(['/teacher/batches'], {
        queryParams: { classId: parent.localId, step: 'details', id },
      });
    } finally {
      this.saving = false;
    }
  }
  protected async activate(batchId: string): Promise<void> {
    if (this.saving || this.classes.busy()) return;
    this.saving = true;
    try {
      await this.classes.scheduleBatch(batchId);
    } finally {
      this.saving = false;
    }
  }
  protected async reset(): Promise<void> {
    if (this.dirty() && !(await this.confirmation.ask('unsaved'))) return;
    this.baseline = JSON.stringify(this.draft);
    this.sessionCount = null;
    await this.router.navigate(['/teacher/batches'], {
      queryParams: this.classKey() ? { classId: this.classKey() } : {},
    });
    this.draft = this.empty();
    this.additionalDates = [];
    this.reviewing = false;
    this.reviewError = '';
    this.baseline = JSON.stringify(this.draft);
  }
  confirmLeave(): boolean | Promise<boolean> {
    return (
      !this.dirty() || !this.classes.account.canEditLocal() || this.confirmation.ask('unsaved')
    );
  }
  protected async discard(row: LocalBatch): Promise<void> {
    const owner = this.classes.ownerKey();
    if (
      !(await this.confirmation.ask('batch', 0, batchSchedules(row).length)) ||
      owner !== this.classes.ownerKey()
    )
      return;
    if (this.classes.discardBatch(row.localId, row.revision))
      await this.router.navigate(['/teacher/batches'], { queryParams: { classId: row.parentId } });
  }
  @HostListener('window:beforeunload', ['$event']) beforeUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
}
