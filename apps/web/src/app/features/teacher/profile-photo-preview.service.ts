import { Injectable, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { TeacherAccount } from './teacher-account.service';

/** Existing 5 MB/JPEG/PNG/WebP local preview limits, NOT approved upload policy. No persistence/upload. */
export const localProfilePhotoLimit = 5 * 1024 * 1024;
@Injectable()
export class ProfilePhotoPreview implements OnDestroy {
  private readonly account = inject(TeacherAccount);
  private readonly selected = signal<File | null>(null);
  private readonly committed = signal<File | null>(null);
  readonly url = signal('');
  readonly checking = signal(false);
  readonly error = signal('');
  readonly changed = computed(() => this.selected() !== this.committed());
  private generation = 0;
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.reset());
    let previous = this.account.currentSession(),
      preview = this.account.preview();
    effect(() => {
      const session = this.account.currentSession(),
        mode = this.account.preview();
      if (session !== previous || mode !== preview) {
        previous = session;
        preview = mode;
        untracked(() => this.reset());
      }
    });
  }
  async select(file: File): Promise<void> {
    if (!this.account.canEditLocal()) return;
    const generation = ++this.generation,
      session = this.account.currentSession(),
      preview = this.account.preview();
    this.error.set('');
    this.checking.set(true);
    const fail = () =>
      this.error.set('Choose a valid JPG, PNG or WebP photo within the local 5 MB limit.');
    try {
      const mime = { 'image/jpeg': /\.jpe?g$/i, 'image/png': /\.png$/i, 'image/webp': /\.webp$/i };
      if (
        !file.size ||
        file.size > localProfilePhotoLimit ||
        !mime[file.type as keyof typeof mime]?.test(file.name)
      ) {
        fail();
        return;
      }
      const bytes = new Uint8Array(
        await new Promise<ArrayBuffer>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () => reject(new Error('Photo read failed'));
          reader.readAsArrayBuffer(file);
        }),
      );
      if (
        generation !== this.generation ||
        this.account.currentSession() !== session ||
        this.account.preview() !== preview ||
        !this.account.canEditLocal()
      )
        return;
      const starts = (...signature: number[]) =>
        signature.every((byte, index) => bytes[index] === byte);
      const valid =
        file.type === 'image/png'
          ? starts(137, 80, 78, 71, 13, 10, 26, 10)
          : file.type === 'image/jpeg'
            ? starts(255, 216, 255)
            : starts(82, 73, 70, 70) &&
              [87, 69, 66, 80].every((byte, index) => bytes[index + 8] === byte);
      if (!valid) {
        fail();
        return;
      }
      this.replace(file);
    } catch {
      if (generation === this.generation) fail();
    } finally {
      if (generation === this.generation) this.checking.set(false);
    }
  }
  private replace(file: File | null): void {
    const next = file ? URL.createObjectURL(file) : '';
    if (this.url()) URL.revokeObjectURL(this.url());
    this.url.set(next);
    this.selected.set(file);
  }
  commitLocal(): void {
    this.committed.set(this.selected());
  }
  cancel(): void {
    this.generation++;
    this.checking.set(false);
    this.error.set('');
    this.replace(this.committed());
  }
  remove(): void {
    this.generation++;
    this.checking.set(false);
    this.error.set('');
    this.replace(null);
  }
  imageFailed(): void {
    if (this.selected() === this.committed()) this.committed.set(null);
    this.remove();
    this.error.set('This image could not be displayed. Choose another photo.');
  }
  private reset(): void {
    this.generation++;
    this.checking.set(false);
    this.error.set('');
    this.committed.set(null);
    this.replace(null);
  }
  ngOnDestroy(): void {
    this.reset();
  }
}
