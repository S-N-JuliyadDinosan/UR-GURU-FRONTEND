import { TutorTextPipe } from './tutor-text.pipe';
import { Component, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LibraryKind, Material, TeacherWorkspace, questions } from './workspace';
import { SessionAssets } from './session-assets.service';
import { DocumentPreviewComponent } from './document-preview.component';

@Component({
  selector: 'ur-teaching-library',
  imports: [TutorTextPipe, FormsModule, RouterLink, DocumentPreviewComponent],
  templateUrl: './teaching-library.component.html',
  styleUrl: './workspace.css',
})
export class TeachingLibraryComponent {
  readonly kind = input.required<LibraryKind>();
  protected readonly workspace = inject(TeacherWorkspace);
  private readonly assets = inject(SessionAssets);
  protected busy = false;
  protected readonly titles = {
    resources: 'Learning Resources',
    'demo-videos': 'Demo Videos',
    'explanation-videos': 'Explanation Videos',
  };
  protected readonly byKind = (item: Material) => item.kind === this.kind();
  protected readonly bank = questions;
  protected title = '';
  protected subject = '';
  protected question = '';
  protected filename = '';
  protected pdf?: File;
  protected choosePdf(input: HTMLInputElement): void {
    this.pdf = input.files?.[0];
    input.setCustomValidity(
      this.pdf && this.pdf.type !== 'application/pdf' ? 'Choose a PDF document.' : '',
    );
    if (!input.validity.valid) input.reportValidity();
  }
  protected error = '';
  protected editing?: Material;
  protected edit(item: Material, picker: HTMLInputElement): void {
    this.editing = item;
    this.title = item.title;
    this.subject = item.subject;
    this.question = item.question;
    picker.value = '';
    this.filename = '';
    this.pdf = undefined;
    const attachment = picker.form?.elements.namedItem('attachment') as HTMLInputElement | null;
    if (attachment) {
      attachment.value = '';
      attachment.setCustomValidity('');
    }
    this.error = '';
  }
  protected reset(picker: HTMLInputElement): void {
    this.editing = undefined;
    this.title = this.subject = this.question = this.error = '';
    picker.value = '';
    this.filename = '';
    this.pdf = undefined;
    const attachment = picker.form?.elements.namedItem('attachment') as HTMLInputElement | null;
    if (attachment) {
      attachment.value = '';
      attachment.setCustomValidity('');
    }
  }
  protected async save(picker: HTMLInputElement): Promise<void> {
    const file = picker.files?.[0];
    if (!file) return;
    if (!this.workspace.subjects.includes(this.subject)) {
      this.error = 'Choose a registered teaching subject.';
      return;
    }
    const resource = this.kind() === 'resources';
    const types = resource
      ? ['application/pdf', 'image/jpeg', 'image/png']
      : ['video/mp4', 'video/webm'];
    if (!types.includes(file.type) || file.size > (resource ? 5 : 100) * 1024 * 1024) {
      this.error = resource
        ? 'Choose a PDF, JPG or PNG file up to 5 MB.'
        : 'Choose an MP4 or WebM video up to 100 MB.';
      return;
    }
    const previous = this.editing;
    if (this.pdf && (this.pdf.type !== 'application/pdf' || this.pdf.size > 5 * 1024 * 1024)) {
      this.error = 'Choose a PDF up to 5 MB.';
      return;
    }
    this.busy = true;
    try {
      const asset = await this.assets.save(file);
      const attachment = this.pdf ? await this.assets.save(this.pdf) : undefined;
      const pdf = attachment
        ? { name: attachment.name, url: attachment.url, assetId: attachment.id }
        : previous?.pdf;
      const item: Material = {
        kind: this.kind(),
        title: this.title.trim(),
        subject: this.subject,
        question: this.question,
        file: { name: file.name, type: file.type, size: file.size },
        assetId: asset.id,
        pdf,
        url: asset.url,
        revision: (previous?.revision ?? 0) + 1,
      };
      this.workspace.materials.update((rows) =>
        previous ? rows.map((row) => (row === previous ? item : row)) : [...rows, item],
      );
      if (previous) await this.assets.remove(previous.assetId);
      if (previous?.pdf && previous.pdf !== pdf) await this.assets.remove(previous.pdf.assetId);
      this.reset(picker);
    } catch {
      this.error = this.assets.error();
    } finally {
      this.busy = false;
    }
  }
}
