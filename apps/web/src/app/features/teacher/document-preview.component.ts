import { TutorTextPipe } from './tutor-text.pipe';
import { Component, effect, inject, input, signal } from '@angular/core';
import { SessionAssets, SessionAsset } from './session-assets.service';
import { FilePreviewComponent } from './file-preview.component';

@Component({
  selector: 'ur-document-preview',
  imports: [FilePreviewComponent, TutorTextPipe],
  template: `@if (loading()) {
      <p role="status">{{ 'Opening document…' | tutorText }}</p>
    }
    @if (asset(); as file) {
      <ur-file-preview [asset]="file" />
    }
    @if (missing()) {
      <p role="status">{{ 'File unavailable. Please select the document again.' | tutorText }}</p>
    }`,
})
export class DocumentPreviewComponent {
  readonly assetId = input<string>();
  protected readonly asset = signal<SessionAsset | undefined>(undefined);
  protected readonly loading = signal(false);
  protected readonly missing = signal(false);
  private readonly files = inject(SessionAssets);
  constructor() {
    effect((onCleanup) => {
      const id = this.assetId();
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
      });
      this.asset.set(undefined);
      this.missing.set(false);
      this.loading.set(!!id);
      if (id)
        void this.files.get(id).then((file) => {
          if (cancelled) return;
          this.asset.set(file);
          this.missing.set(!file);
          this.loading.set(false);
        });
    });
  }
}
