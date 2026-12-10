import {
  Component,
  ElementRef,
  Injectable,
  OnDestroy,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { TutorTextPipe } from './tutor-text.pipe';
@Injectable()
export class DraftConfirmation implements OnDestroy {
  readonly request = signal<{
    kind: 'unsaved' | 'class' | 'batch' | 'schedule';
    batches: number;
    schedules: number;
  } | null>(null);
  private pending?: Promise<boolean>;
  private resolve?: (value: boolean) => void;
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.answer(false));
  }
  ask(
    kind: 'unsaved' | 'class' | 'batch' | 'schedule',
    batches = 0,
    schedules = 0,
  ): Promise<boolean> {
    if (this.pending) return this.pending;
    this.pending = new Promise((resolve) => (this.resolve = resolve));
    this.request.set({ kind, batches, schedules });
    return this.pending;
  }
  answer(yes: boolean): void {
    this.request.set(null);
    this.resolve?.(yes);
    this.resolve = undefined;
    this.pending = undefined;
  }
  ngOnDestroy(): void {
    this.answer(false);
  }
}
@Component({
  selector: 'ur-draft-confirmation',
  imports: [TutorTextPipe],
  templateUrl: './draft-confirmation.component.html',
  styleUrl: './draft-confirmation.component.css',
})
export class DraftConfirmationComponent {
  readonly confirmation = inject(DraftConfirmation);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  constructor() {
    effect(() => {
      const element = this.dialog()?.nativeElement;
      if (!element) return;
      if (this.confirmation.request() && !element.open) element.showModal();
      else if (!this.confirmation.request() && element.open) element.close();
    });
  }
}
