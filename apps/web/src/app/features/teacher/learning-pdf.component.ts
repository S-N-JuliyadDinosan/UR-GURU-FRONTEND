import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  InjectionToken,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TutorTextPipe } from './tutor-text.pipe';
import type { PDFDocumentLoadingTask, RenderTask } from 'pdfjs-dist';

interface PdfReadingArea {
  width: number;
  height: number;
}

export interface MaterialPdfDocument {
  pages: number;
  render(page: number, canvas: HTMLCanvasElement, readingArea?: PdfReadingArea): { promise: Promise<void>; cancel(): void };
}
export interface MaterialPdfTask {
  promise: Promise<MaterialPdfDocument>;
  destroy(): Promise<void>;
}
/** Canvas API only: no annotation/forms/scripting/link layers or external document viewer. */
export const MATERIAL_PDF_RENDERER = new InjectionToken<{
  load(bytes: Uint8Array): MaterialPdfTask;
}>('Local PDF canvas renderer', {
  providedIn: 'root',
  factory: () => ({
    load(bytes) {
      let cancelled = false,
        task: PDFDocumentLoadingTask | undefined;
      return {
        promise: import('pdfjs-dist').then(async (lib) => {
          if (cancelled) throw new Error('Cancelled');
          lib.GlobalWorkerOptions.workerSrc = new URL(
            'pdfjs/pdf.worker.min.mjs',
            document.baseURI,
          ).href;
          task = lib.getDocument({
            data: bytes.slice(),
            enableXfa: false,
            useWasm: false,
            useWorkerFetch: false,
            disableFontFace: true,
            useSystemFonts: true,
            verbosity: 0,
            stopAtErrors: true,
          });
          const pdf = await task.promise;
          return {
            pages: pdf.numPages,
            render(page: number, canvas: HTMLCanvasElement, readingArea?: PdfReadingArea) {
              let stopped = false,
                renderTask: RenderTask | undefined;
              return {
                promise: pdf.getPage(page).then(async (p) => {
                  if (stopped) return;
                  const viewport = p.getViewport({ scale: 1 });
                  const previewWidth = Math.max(1, canvas.parentElement?.clientWidth ?? 600);
                  const scale = readingArea
                    ? Math.min(readingArea.width / viewport.width, readingArea.height / viewport.height)
                    : Math.min(previewWidth / viewport.width, 1.5);
                  const fit = p.getViewport({ scale });
                  // Keep the displayed page fitted while giving text more pixels to render into.
                  const pixelRatio = readingArea
                    ? Math.min(
                        Math.max(2, canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1),
                        4096 / Math.max(fit.width, fit.height),
                      )
                    : 1;
                  canvas.style.width = readingArea ? `${fit.width}px` : '';
                  canvas.width = Math.ceil(fit.width * pixelRatio);
                  canvas.height = Math.ceil(fit.height * pixelRatio);
                  renderTask = p.render({
                    canvas,
                    viewport: fit,
                    transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0],
                  });
                  await renderTask.promise;
                }),
                cancel() {
                  stopped = true;
                  renderTask?.cancel();
                },
              };
            },
          };
        }),
        async destroy() {
          cancelled = true;
          await task?.destroy();
        },
      };
    },
  }),
});
@Component({
  selector: 'ur-learning-pdf',
  imports: [NgTemplateOutlet, TutorTextPipe],
  template: `<div class="pdf-preview" [class.reader]="readerMode()">
    @if (readerMode()) {
      <ng-container *ngTemplateOutlet="pageControls" />
    }
    <div #viewport class="pdf-viewport" [attr.tabindex]="readerMode() ? 0 : null"
      [attr.role]="readerMode() ? 'region' : null" [attr.aria-label]="readerMode() ? 'PDF document' : null">
      <p role="status" [class.reader-announcement]="readerMode() && pages() > 0">{{ message() | tutorText }}</p>
      <canvas #canvas [attr.aria-label]="'PDF page preview' | tutorText" role="img"></canvas>
    </div>
    @if (!readerMode()) {
      <ng-container *ngTemplateOutlet="pageControls" />
      <p>
        {{ 'Preview contains page graphics only; document scripts, forms and links are not activated.' | tutorText }}
      </p>
    }
  </div>
  <ng-template #pageControls>
    <div class="controls">
      <button type="button" (click)="goToPage(page() - 1)" [disabled]="busy() || page() <= 1">
        {{ 'Previous page' | tutorText }}
      </button>
      @if (readerMode()) {
        <label class="page-picker">
          {{ 'Page' | tutorText }}
          <input #pageInput type="number" min="1" [max]="pages()" [value]="page()"
            [disabled]="!pages()" (change)="jumpToPage(pageInput)" (keydown.enter)="jumpToPage(pageInput)" />
          <span>/ {{ pages() || '—' }}</span>
        </label>
      } @else {
        <span>{{ 'Page' | tutorText }} {{ page() }} / {{ pages() || '—' }}</span>
      }
      <button type="button" (click)="goToPage(page() + 1)" [disabled]="busy() || page() >= pages()">
        {{ 'Next page' | tutorText }}
      </button>
    </div>
  </ng-template>`,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }
      .pdf-preview {
        min-width: 0;
        padding: 12px;
        border: 1px solid #cbdcf5;
        border-radius: 12px;
        background: #edf4ff;
      }
      canvas {
        display: block;
        max-width: 100%;
        height: auto;
        background: white;
      }
      .controls {
        display: flex;
        gap: 12px;
        align-items: center;
        flex-wrap: wrap;
        margin-top: 12px;
      }
      button {
        min-height: 44px;
        padding: 10px;
        border: 1px solid #b8cfee;
        border-radius: 10px;
        background: white;
        color: #164791;
        font: inherit;
      }
      button:focus-visible {
        outline: 3px solid #69a4ff;
      }
      p {
        overflow-wrap: anywhere;
        line-height: 1.6;
      }
      .reader {
        display: grid;
        grid-template-rows: auto minmax(0, 1fr);
        height: 100%;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: #e8eef7;
      }
      .reader .controls {
        justify-content: center;
        gap: 8px 14px;
        margin: 0;
        padding: 8px;
        border-bottom: 1px solid #cbd7ea;
        background: #f8faff;
      }
      .reader button {
        padding: 8px 12px;
        font-size: 0.875rem;
        font-weight: 600;
        cursor: pointer;
      }
      .reader button:hover:not(:disabled) { background: #e9f1ff; }
      .reader button:disabled { opacity: 0.55; cursor: default; }
      .page-picker {
        display: flex;
        align-items: center;
        gap: 6px;
        color: #233b65;
        font-size: 0.875rem;
      }
      .page-picker input {
        width: 4.2rem;
        min-height: 36px;
        box-sizing: border-box;
        padding: 4px 6px;
        border: 1px solid #acbcd9;
        border-radius: 7px;
        background: #fff;
        color: #12254a;
        font: inherit;
      }
      .reader .pdf-viewport {
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        padding: clamp(10px, 2vw, 24px);
      }
      .reader .pdf-viewport:focus-visible {
        outline: 2px solid #2260cd;
        outline-offset: -2px;
      }
      .reader canvas {
        flex: none;
        max-height: 100%;
        margin: auto;
        box-shadow: 0 6px 24px rgba(18, 41, 80, 0.14);
      }
      .reader-announcement {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
    `,
  ],
})
export class LearningPdfComponent {
  readonly bytes = input.required<Uint8Array>();
  readonly readerMode = input(false);
  readonly ready = output<void>();
  readonly failed = output<void>();
  readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly readingArea = signal<PdfReadingArea | undefined>(undefined);
  readonly page = signal(1);
  readonly pages = signal(0);
  readonly busy = signal(false);
  readonly message = signal('Opening PDF preview');
  private readonly renderer = inject(MATERIAL_PDF_RENDERER);
  private readonly document = signal<MaterialPdfDocument | null>(null);

  goToPage(next: number): void {
    if (!Number.isInteger(next) || next < 1 || next > this.pages() || next === this.page()) return;
    this.page.set(next);
    if (this.readerMode()) {
      const viewport = this.viewport()?.nativeElement;
      if (viewport) viewport.scrollTop = 0;
    }
  }

  jumpToPage(input: HTMLInputElement): void {
    this.goToPage(input.valueAsNumber);
    input.value = String(this.page());
  }

  constructor() {
    effect((cleanup) => {
      const viewport = this.viewport()?.nativeElement;
      if (!this.readerMode() || !viewport || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        const width = Math.floor(entry.contentRect.width);
        const height = Math.floor(entry.contentRect.height);
        if (width > 0 && height > 0) this.readingArea.set({ width, height });
      });
      observer.observe(viewport);
      cleanup(() => observer.disconnect());
    });
    effect((cleanup) => {
      const bytes = this.bytes();
      let stale = false;
      const task = this.renderer.load(bytes);
      this.document.set(null);
      this.pages.set(0);
      this.page.set(1);
      this.message.set('Opening PDF preview');
      cleanup(() => {
        stale = true;
        void task.destroy().catch(() => {});
      });
      void task.promise
        .then((doc) => {
          if (stale) return;
          this.document.set(doc);
          this.pages.set(doc.pages);
        })
        .catch(() => {
          if (!stale) {
            this.message.set(
              'PDF preview is unavailable. Replace the file or use a supported browser.',
            );
            this.failed.emit();
          }
        });
    });
    effect((cleanup) => {
      const pdf = this.document(),
        canvas = this.canvas()?.nativeElement,
        page = this.page(),
        readingArea = this.readerMode() ? this.readingArea() : undefined;
      if (!pdf || !canvas) return;
      let stale = false;
      this.busy.set(true);
      const render = pdf.render(page, canvas, readingArea);
      cleanup(() => {
        stale = true;
        render.cancel();
        canvas.width = 0;
        canvas.height = 0;
      });
      void render.promise
        .then(() => {
          if (!stale) {
            this.busy.set(false);
            this.message.set('PDF preview ready');
            this.ready.emit();
          }
        })
        .catch(() => {
          if (!stale) {
            this.busy.set(false);
            this.message.set(
              'PDF preview is unavailable. Replace the file or use a supported browser.',
            );
            this.failed.emit();
          }
        });
    });
  }
}
