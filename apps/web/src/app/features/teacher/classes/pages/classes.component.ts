import { TutorDraftService } from '../../tutor-draft.service';
import { BookOpen, CalendarDays, ChevronRight, LucideAngularModule, Plus, SquarePen } from 'lucide-angular';
import { Component, computed, inject, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { teachingStreams } from '../../teaching-streams';

@Component({
  selector: 'ur-teacher-classes',
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './classes.component.html',
  styleUrl: './classes.component.css',
})
export class ClassesPageComponent implements OnDestroy {
  protected get bookIcon() { return BookOpen; }
  protected get calendarIcon() { return CalendarDays; }
  protected get nextIcon() { return ChevronRight; }
  protected get editIcon() { return SquarePen; }
  protected get plusIcon() { return Plus; }
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly step = computed(() => this.params().get('step'));
  protected readonly streams = teachingStreams;
  protected readonly platformPricing = 'Platform-controlled (pricing unavailable until backend integration)';
  capacityError = '';
  protected readonly tutor = inject(TutorDraftService);
  protected readonly prefs = this.tutor.preferences();
  protected draft = this.tutor.subjectDraft() ? { ...this.tutor.subjectDraft()! } : {
    title: '', grade: this.prefs.grades[0] ?? '', stream: this.prefs.stream, subject: this.tutor.subjects()[0] ?? '', medium: this.prefs.medium, description: '',
    capacity: 20, date: '', time: '', duration: 60,
  };
  protected saved = !!this.tutor.subjectDraft();
  protected resource?: File;
  protected previewUrl = '';
  protected fileError = '';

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
    if (!this.validateCapacity(this.draft.capacity)) {
      return;
    }
    this.tutor.subjectDraft.set({ ...this.draft });
    this.saved = true;
    void this.router.navigate([], { relativeTo: this.route, queryParams: { step: 'resources' } });
  }

  protected selectFile(input: HTMLInputElement): void {
    this.clearPreview();
    const file = input.files?.[0];
    this.fileError = '';
    this.resource = undefined;
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      this.fileError = 'Choose a PDF, JPG or PNG file up to 5 MB.';
      input.value = '';
      return;
    }
    this.resource = file;
    this.previewUrl = URL.createObjectURL(file);
  }

  ngOnDestroy(): void {
    this.clearPreview();
  }

  private clearPreview(): void {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = '';
  }
}
