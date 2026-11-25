import { Component, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LibraryKind, Material, TeacherWorkspace, questions } from './workspace';

@Component({
  selector: 'ur-teaching-library',
  imports: [FormsModule, RouterLink],
  templateUrl: './teaching-library.component.html',
  styleUrl: './workspace.css',
})
export class TeachingLibraryComponent {
  readonly kind = input.required<LibraryKind>();
  protected readonly workspace = inject(TeacherWorkspace);
  protected readonly titles = { resources:'Learning Resources', 'demo-videos':'Demo Videos', 'explanation-videos':'Explanation Videos' };
  protected readonly byKind = (item: Material) => item.kind === this.kind();
  protected readonly bank = questions;
  protected title = '';
  protected subject = '';
  protected question = '';
  protected filename = '';
  protected pdf?: File;
  protected choosePdf(input: HTMLInputElement): void {
    this.pdf = input.files?.[0];
    input.setCustomValidity(this.pdf && this.pdf.type !== 'application/pdf' ? 'Choose a PDF document.' : '');
    if (!input.validity.valid) input.reportValidity();
  }
  protected error = '';
  protected editing?: Material;
  protected preview?: Material;
  protected edit(item: Material, picker: HTMLInputElement): void {
    this.editing = item;
    this.title = item.title;
    this.subject = item.subject;
    this.question = item.question;
    picker.value = '';
    this.filename = '';
    this.pdf = undefined;
    const attachment = picker.form?.elements.namedItem('attachment') as HTMLInputElement | null;
    if (attachment) { attachment.value = ''; attachment.setCustomValidity(''); }
    this.error = '';
  }
  protected reset(picker: HTMLInputElement): void {
    this.editing = undefined;
    this.title = this.subject = this.question = this.error = '';
    picker.value = '';
    this.filename = '';
    this.pdf = undefined;
    const attachment = picker.form?.elements.namedItem('attachment') as HTMLInputElement | null;
    if (attachment) { attachment.value = ''; attachment.setCustomValidity(''); }
  }
  protected save(picker: HTMLInputElement): void {
    const file = picker.files?.[0];
    if (!file) return;
    const resource = this.kind() === 'resources';
    const types = resource ? ['application/pdf','image/jpeg','image/png'] : ['video/mp4','video/webm'];
    if (!types.includes(file.type)) {
      this.error = resource ? 'Choose a PDF, JPG or PNG file.' : 'Choose an MP4 or WebM video.';
      return;
    }
    const previous = this.editing;
    const pdf = this.pdf ? { name: this.pdf.name, url: URL.createObjectURL(this.pdf) } : previous?.pdf;
    const item: Material = { kind:this.kind(), title:this.title.trim(), subject:this.subject, question:this.question,
      file, pdf, url:URL.createObjectURL(file), revision:(previous?.revision ?? 0) + 1 };
    this.workspace.materials.update(rows => previous ? rows.map(row => row === previous ? item : row) : [...rows,item]);
    if (previous) URL.revokeObjectURL(previous.url);
    if (previous?.pdf && previous.pdf !== pdf) URL.revokeObjectURL(previous.pdf.url);
    this.preview = item;
    this.reset(picker);
  }
}
