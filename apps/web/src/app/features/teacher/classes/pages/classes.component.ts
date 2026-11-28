import { TeacherApplication } from '../../teacher-application.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { SessionAssets, SessionAsset } from '../../session-assets.service';
import { TutorSessionState } from '../../session-state.service';
import { DocumentPreviewComponent } from '../../document-preview.component';
import { TutorDraftService } from '../../tutor-draft.service';
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  LucideAngularModule,
  Plus,
  SquarePen,
} from 'lucide-angular';
import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

@Component({
  selector: 'ur-teacher-classes',
  imports: [TutorTextPipe, FormsModule, RouterLink, LucideAngularModule, DocumentPreviewComponent],
  templateUrl: './classes.component.html',
  styleUrl: './classes.component.css',
})
export class ClassesPageComponent {
  protected get bookIcon() {
    return BookOpen;
  }
  protected get calendarIcon() {
    return CalendarDays;
  }
  protected get nextIcon() {
    return ChevronRight;
  }
  protected get editIcon() {
    return SquarePen;
  }
  protected get plusIcon() {
    return Plus;
  }
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly step = computed(() => this.params().get('step'));
  protected readonly platformPricing =
    'Platform-controlled (pricing unavailable until backend integration)';
  capacityError = '';
  protected readonly tutor = inject(TutorDraftService);
  protected readonly application = inject(TeacherApplication);
  protected readonly prefs = this.tutor.preferences();
  protected draft = this.tutor.subjectDraft()
    ? { ...this.tutor.subjectDraft()! }
    : {
        title: '',
        grade: this.prefs.grades[0] ?? '',
        stream: this.prefs.stream,
        subject: this.tutor.subjects()[0] ?? '',
        medium: this.tutor.teachingMedia()[0] ?? '',
        description: '',
        capacity: 20,
        date: '',
        time: '',
        duration: 60,
      };
  protected saved = !!this.tutor.subjectDraft();
  private readonly files = inject(SessionAssets);
  private readonly state = inject(TutorSessionState);
  protected readonly resourceId = this.state.field('class-resource', '');
  protected resource?: SessionAsset;
  protected busy = false;
  protected fileError = '';
  constructor() {
    if (this.resourceId())
      void this.files.get(this.resourceId()).then((file) => (this.resource = file));
  }

  validateCapacity(value: unknown = this.draft.capacity): boolean {
    const num = Number(value);
    if (!Number.isInteger(num) || num < 1 || num > 20) {
      this.capacityError = 'Class capacity must be a whole number between 1 and 20 students.';
      return false;
    }
    this.capacityError = '';
    return true;
  }

  protected save(): void {
    if (
      !this.tutor.subjects().includes(this.draft.subject) ||
      !this.prefs.grades.includes(this.draft.grade)
    ) {
      this.capacityError = 'Choose your registered teaching subject and grade.';
      return;
    }
    if (!this.validateCapacity(this.draft.capacity)) {
      return;
    }
    this.tutor.subjectDraft.set({ ...this.draft });
    this.saved = true;
    void this.router.navigate([], { relativeTo: this.route, queryParams: { step: 'resources' } });
  }

  protected async selectFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    this.fileError = '';
    if (!file) return;
    if (
      !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      this.fileError = 'Choose a PDF, JPG or PNG file up to 5 MB.';
      input.value = '';
      return;
    }
    this.busy = true;
    try {
      const previous = this.resourceId();
      const asset = await this.files.save(file);
      this.resource = asset;
      this.resourceId.set(asset.id);
      if (previous) await this.files.remove(previous);
    } catch {
      this.fileError = this.files.error();
    } finally {
      this.busy = false;
    }
  }
}
