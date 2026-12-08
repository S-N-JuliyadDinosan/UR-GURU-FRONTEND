import { ClassChangeComponent } from '../../class-change.component';
import { TeacherApplication } from '../../teacher-application.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { SessionAssets, SessionAsset } from '../../session-assets.service';
import { DocumentPreviewComponent } from '../../document-preview.component';
import { TutorDraftService } from '../../tutor-draft.service';
import { TeacherClasses } from '../../class-management.service';
import {
  ClassFields,
  batchSchedules,
  LocalOffering,
  validCapacity,
} from '../../class-management.model';
import { DraftConfirmation, DraftConfirmationComponent } from '../../draft-confirmation.component';
import {
  Component,
  HostListener,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BookOpen, CalendarDays, LucideAngularModule } from 'lucide-angular';
@Component({
  selector: 'ur-teacher-classes',
  providers: [DraftConfirmation],
  imports: [
    ClassChangeComponent,
    TutorTextPipe,
    FormsModule,
    RouterLink,
    DocumentPreviewComponent,
    DraftConfirmationComponent,
    LucideAngularModule,
  ],
  templateUrl: './classes.component.html',
  styleUrl: './classes.component.css',
})
export class ClassesPageComponent implements OnDestroy {
  protected get bookIcon() {
    return BookOpen;
  }
  protected get calendarIcon() {
    return CalendarDays;
  }
  protected readonly classes = inject(TeacherClasses);
  protected readonly tutor = inject(TutorDraftService);
  protected readonly application = inject(TeacherApplication);
  private readonly confirmation = inject(DraftConfirmation);
  private readonly files = inject(SessionAssets);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly step = computed(() => this.params().get('step'));
  protected readonly selected = computed(() =>
    this.classes.offerings().find((o) => o.localId === this.params().get('id')),
  );
  protected readonly editing = computed(() => this.step() === 'create' || this.step() === 'edit');
  protected readonly prefs = this.tutor.preferences;
  protected readonly platformPricing =
    'Platform-controlled (pricing unavailable until backend integration)';
  protected draft: ClassFields = this.empty();
  private baseline = '';
  private editOwner = '';
  private revision?: number;
  protected saving = false;
  protected readonly resource = signal<SessionAsset | undefined>(undefined);
  protected busy = false;
  protected fileError = '';
  capacityError = '';
  private generation = 0;
  private alive = true;
  constructor() {
    effect(() => {
      const step = this.step(),
        id = this.params().get('id'),
        owner = this.classes.ownerKey();
      untracked(() => {
        if (step === 'edit' && id) {
          const row = this.classes.offerings().find((o) => o.localId === id);
          this.draft = row ? this.fields(row) : this.empty();
          this.revision = row?.revision;
        } else if (step === 'create') {
          this.draft = this.empty();
          this.revision = undefined;
        }
        this.editOwner = owner;
        this.baseline = JSON.stringify(this.draft);
        this.capacityError = '';
      });
    });
    effect(() => {
      const id = this.selected()?.resourceId,
        scope = this.classes.ownerKey();
      const generation = ++this.generation;
      this.resource.set(undefined);
      if (id)
        void this.files.get(id).then((file) => {
          if (this.alive && generation === this.generation && scope === this.classes.ownerKey())
            this.resource.set(file);
        });
    });
  }
  ngOnInit(): void {
    this.classes.refresh();
  }
  private empty(): ClassFields {
    const prefs = this.tutor.preferences();
    return {
      title: '',
      grade: prefs.grades[0] ?? '',
      stream: prefs.stream,
      subject: this.tutor.subjects()[0] ?? '',
      medium: this.tutor.teachingMedia()[0] ?? '',
      description: '',
      capacity: 20,
    };
  }
  private fields(row: ClassFields): ClassFields {
    return {
      title: row.title,
      grade: row.grade,
      stream: row.stream,
      subject: row.subject,
      medium: row.medium,
      description: row.description,
      capacity: row.capacity,
    };
  }
  protected dirty(): boolean {
    return (
      this.editing() &&
      this.editOwner === this.classes.ownerKey() &&
      JSON.stringify(this.draft) !== this.baseline
    );
  }
  validateCapacity(value: unknown = this.draft.capacity): boolean {
    const valid = validCapacity(value);
    this.capacityError = valid
      ? ''
      : 'Class capacity must be a whole number between 1 and 20 students.';
    return valid;
  }
  protected async save(): Promise<void> {
    if (
      !this.editing() ||
      this.saving ||
      this.editOwner !== this.classes.ownerKey() ||
      (this.step() === 'edit' && !this.selected()) ||
      !this.validateCapacity()
    )
      return;
    this.saving = true;
    if (this.classes.serverWritesAvailable && this.step() === 'create') {
      const serverId = await this.classes.saveOfferingToServer(this.draft);
      if (!serverId) {
        this.saving = false;
        return;
      }
    }
    const id = this.classes.saveOffering(
      this.draft,
      this.step() === 'edit' ? (this.params().get('id') ?? undefined) : undefined,
      this.revision,
    );
    if (!id) {
      this.saving = false;
      return;
    }
    this.baseline = JSON.stringify(this.draft);
    try {
      await this.router.navigate(['/teacher/classes'], { queryParams: { step: 'resources', id } });
    } finally {
      this.saving = false;
    }
  }
  protected async cancel(): Promise<void> {
    if (this.dirty() && !(await this.confirmation.ask('unsaved'))) return;
    this.baseline = JSON.stringify(this.draft);
    await this.router.navigate(['/teacher/classes']);
  }
  confirmLeave(): boolean | Promise<boolean> {
    return (
      !this.dirty() || !this.classes.account.canEditLocal() || this.confirmation.ask('unsaved')
    );
  }
  protected async discard(row: LocalOffering): Promise<void> {
    const owner = this.classes.ownerKey(),
      children = this.classes.batches().filter((b) => b.parentId === row.localId);
    if (
      !(await this.confirmation.ask(
        'class',
        children.length,
        children.reduce((total, b) => total + batchSchedules(b).length, 0),
      )) ||
      owner !== this.classes.ownerKey()
    )
      return;
    if (
      this.classes.discardOffering(
        row.localId,
        row.revision,
        children.map((b) => b.localId),
      )
    )
      await this.router.navigate(['/teacher/classes']);
  }
  protected async recover(): Promise<void> {
    const id = this.classes.importLegacy();
    if (id)
      await this.router.navigate(['/teacher/classes'], { queryParams: { step: 'details', id } });
  }
  protected count(id: string): number {
    return this.classes.batches().filter((b) => b.parentId === id).length;
  }
  protected async selectFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0],
      row = this.selected(),
      owner = this.classes.ownerKey();
    input.value = '';
    this.fileError = '';
    if (!file || !row || this.busy) return;
    if (
      !file.size ||
      !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      this.fileError = 'Choose a PDF, JPG or PNG file up to 5 MB.';
      return;
    }
    this.busy = true;
    const generation = ++this.generation;
    try {
      const asset = await this.files.save(file);
      if (
        !this.alive ||
        generation !== this.generation ||
        owner !== this.classes.ownerKey() ||
        this.selected()?.localId !== row.localId ||
        !this.classes.attachResource(row.localId, row.revision, asset.id)
      ) {
        await this.files.remove(asset.id);
        return;
      }
    } catch {
      if (this.alive && owner === this.classes.ownerKey()) this.fileError = this.files.error();
    } finally {
      if (this.alive) this.busy = false;
    }
  }
  @HostListener('window:beforeunload', ['$event']) beforeUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
  ngOnDestroy(): void {
    this.alive = false;
    this.generation++;
  }
}
