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
export interface MaterialPdfDocument {
  pages: number;
  render(page: number, canvas: HTMLCanvasElement): { promise: Promise<void>; cancel(): void };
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
            render(page: number, canvas: HTMLCanvasElement) {
              let stopped = false,
                renderTask: RenderTask | undefined;
              return {
                promise: pdf.getPage(page).then(async (p) => {
                  if (stopped) return;
                  const viewport = p.getViewport({ scale: 1 });
                  const width = Math.max(1, canvas.parentElement?.clientWidth ?? 600);
                  const fit = p.getViewport({ scale: Math.min(width / viewport.width, 1.5) });
                  canvas.width = Math.ceil(fit.width);
                  canvas.height = Math.ceil(fit.height);
                  renderTask = p.render({ canvas, viewport: fit });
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
  imports: [TutorTextPipe],
  template: `<div class="pdf-preview">
    <p role="status">{{ message() | tutorText }}</p>
    <p>{{ 'PDF graphics preview does not provide accessible document text.' | tutorText }}</p>
    <canvas #canvas [attr.aria-label]="'PDF page preview' | tutorText" role="img"></canvas>
    <div class="controls">
      <button type="button" (click)="page.set(page() - 1)" [disabled]="busy() || page() <= 1">
        {{ 'Previous page' | tutorText }}</button><span
        >{{ 'Page' | tutorText }} {{ page() }} / {{ pages() || '—' }}</span
      ><button
        type="button"
        (click)="page.set(page() + 1)"
        [disabled]="busy() || page() >= pages()"
      >
        {{ 'Next page' | tutorText }}
      </button>
    </div>
    <p>
      {{
        'Preview contains page graphics only; document scripts, forms and links are not activated.'
          | tutorText
      }}
    </p>
  </div>`,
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
    `,
  ],
})
export class LearningPdfComponent {
  readonly bytes = input.required<Uint8Array>();
  readonly ready = output<void>();
  readonly failed = output<void>();
  readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  readonly page = signal(1);
  readonly pages = signal(0);
  readonly busy = signal(false);
  readonly message = signal('Opening PDF preview');
  private readonly renderer = inject(MATERIAL_PDF_RENDERER);
  private readonly document = signal<MaterialPdfDocument | null>(null);
  constructor() {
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
        page = this.page();
      if (!pdf || !canvas) return;
      let stale = false;
      this.busy.set(true);
      const render = pdf.render(page, canvas);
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
