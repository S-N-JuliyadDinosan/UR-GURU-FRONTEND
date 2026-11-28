import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TeacherLearningMaterials } from '../../learning-material.service';
import { LearningMaterial } from '../../learning-material.model';
import { LearningPdfComponent } from '../../learning-pdf.component';
import { TutorTextPipe } from '../../tutor-text.pipe';

@Component({
  selector: 'ur-teacher-resources',
  providers: [TeacherLearningMaterials],
  imports: [FormsModule, RouterLink, LearningPdfComponent, TutorTextPipe],
  templateUrl: './resources.component.html',
  styleUrl: './resources.component.css',
})
export class ResourcesPageComponent {
  readonly materials = inject(TeacherLearningMaterials);
  readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('confirmation');
  constructor() {
    effect(() => {
      if (!this.materials.confirmation() && this.dialog()?.nativeElement.open)
        this.dialog()?.nativeElement.close();
    });
  }
  ngOnInit(): void {
    if (this.materials.classes.readAvailable) this.materials.classes.refresh();
  }
  choose(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    void this.materials.select(file);
  }
  open(record: LearningMaterial, action: 'publish' | 'archive', version?: string): void {
    this.materials.open(record, action, version);
    if (this.materials.confirmation()) this.dialog()?.nativeElement.showModal();
  }
  close(): void {
    if (!this.materials.working()) this.materials.closeConfirmation();
  }
  confirmLeave(): boolean {
    return !this.materials.working();
  }
}
