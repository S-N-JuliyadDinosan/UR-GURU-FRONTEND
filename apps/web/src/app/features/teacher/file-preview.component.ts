import { TutorTextPipe } from './tutor-text.pipe';
import { Component, computed, input, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SessionAsset } from './session-assets.service';

@Component({
  selector: 'ur-file-preview',
  imports: [TutorTextPipe],
  templateUrl: './file-preview.component.html',
  styleUrl: './file-preview.component.css',
})
export class FilePreviewComponent {
  readonly asset = input<SessionAsset>();
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly pdfUrl = computed(() => {
    const file = this.asset();
    // Only URLs created from locally selected files can enter the PDF frame.
    return file?.url.startsWith('blob:')
      ? this.sanitizer.bypassSecurityTrustResourceUrl(file.url)
      : null;
  });
  protected pauseMedia(dialog: HTMLDialogElement): void {
    dialog.querySelector('video')?.pause();
  }
}
