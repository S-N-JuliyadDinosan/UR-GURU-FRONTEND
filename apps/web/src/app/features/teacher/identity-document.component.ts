import {
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  untracked,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { IdentityDocuments, DocumentType } from './identity-documents.service';
import { TutorTextPipe } from './tutor-text.pipe';
@Component({
  selector: 'ur-identity-document',
  imports: [TutorTextPipe],
  templateUrl: './identity-document.component.html',
  styleUrl: './identity-document.component.css',
})
export class IdentityDocumentComponent implements OnDestroy {
  readonly category = input.required<DocumentType>();
  readonly files = inject(IdentityDocuments);
  readonly preview = signal<{ url: string; name: string; type: string } | undefined>(undefined);
  readonly failed = signal(false);
  readonly removing = signal(false);
  readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly sanitizer = inject(DomSanitizer);
  // Resource URL is built exclusively by IdentityDocuments after file validation and access checks.
  readonly pdfUrl = computed(() => {
    const file = this.preview();
    return file?.type === 'application/pdf' && file.url.startsWith('blob:')
      ? this.sanitizer.bypassSecurityTrustResourceUrl(file.url)
      : null;
  });
  constructor() {
    effect(() => {
      this.files.documents();
      this.files.allowed();
      untracked(() => this.close());
    });
  }
  async select(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    this.close();
    await this.files.select(this.category(), input.files?.[0]);
    input.value = '';
  }
  open(): void {
    this.close();
    this.failed.set(false);
    this.preview.set(this.files.open(this.category()));
    if (this.preview()) this.dialog()?.nativeElement.showModal();
  }
  close(): void {
    const file = this.preview();
    if (file) this.files.close(file.url);
    this.preview.set(undefined);
    if (this.dialog()?.nativeElement.open) this.dialog()?.nativeElement.close();
  }
  clearPreview(): void {
    this.close();
    this.files.remove(this.category());
  }
  async remove(): Promise<void> {
    const category = this.category();
    if (category === 'Qualification Certificate') this.clearPreview();
    else if (!(await this.files.removeImage(category))) return;
    this.removing.set(false);
  }
  ngOnDestroy(): void {
    this.close();
  }
}
