import { Injectable, computed, effect, inject, signal, OnDestroy, Injector } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { TeacherAuthService } from './teacher-auth.service';
import { Observable } from 'rxjs';
import { documentTypes, DocumentType } from './identity-document.model';
export { documentTypes } from './identity-document.model';
export type { DocumentType } from './identity-document.model';
/** Internal integration port only, not a proposed server DTO. No adapter is enabled. */
export interface IdentityUploadPort {
  upload(category: DocumentType, file: File): Observable<unknown>;
}
export const localIdentityPreviewLimit = 5 * 1024 * 1024;
export const identityPrivacyNotice =
  'Identity files stay in memory only. Refreshing or leaving onboarding requires reselection. Secure upload is unavailable; document requirements await approved policy.';
interface Evidence {
  file: File;
  name: string;
  bytes: Uint8Array;
}
@Injectable({ providedIn: 'root' })
export class IdentityDocuments implements OnDestroy {
  private readonly injector = inject(Injector);
  private get auth(): TeacherAuthService {
    return this.injector.get(TeacherAuthService);
  }
  private readonly settings = inject(APP_SETTINGS, { optional: true }) ?? {
    production: true,
    previewEnabled: false,
  };
  private get session(): SessionService {
    return this.injector.get(SessionService);
  }
  private readonly owner = signal('');
  private readonly files = signal<Partial<Record<DocumentType, Evidence>>>({});
  private readonly urls = new Set<string>();
  private generation = 0;
  private readonly pending = new Set<symbol>();
  private operations = new Map<DocumentType, number>();
  readonly error = signal('');
  readonly checking = signal(false);
  readonly uploadAvailable = false;
  readonly privacyNotice = identityPrivacyNotice;
  readonly development = !this.settings.production && this.settings.previewEnabled;
  readonly allowed = computed(
    () =>
      !!this.owner() &&
      (this.auth.isVerifiedFor(this.owner()) ||
        (this.development && this.session.previewRole() === 'teacher')),
  );
  readonly documents = computed(() =>
    this.allowed()
      ? (Object.fromEntries(
          Object.entries(this.files()).map(([key, value]) => [key, value!.name]),
        ) as Partial<Record<DocumentType, string>>)
      : {},
  );
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    effect(() => {
      if (!this.allowed()) this.clear();
    });
  }
  setOwner(email: string): void {
    const owner = email.trim().toLowerCase();
    if (owner !== this.owner()) {
      this.clear();
      this.owner.set(owner);
    }
  }
  enablePreview(): void {
    if (!this.development) return;
    // A development-only owner marker isolates synthetic files; it is never verification proof.
    if (!this.owner()) this.owner.set('development-preview');
    this.session.enterPreview('teacher');
  }
  private category(type: string): type is DocumentType {
    return documentTypes.some((value) => value === type);
  }
  async select(type: string, file?: File): Promise<boolean> {
    if (!this.category(type)) {
      this.error.set('Invalid document category.');
      return false;
    }
    if (!this.allowed()) {
      this.error.set('Verify your current registration email before accessing identity documents.');
      return false;
    }
    if (!file) {
      this.error.set('Choose a document first.');
      return false;
    }
    const generation = this.generation,
      operation = (this.operations.get(type) ?? 0) + 1;
    this.operations.set(type, operation);
    const pending = Symbol();
    this.pending.add(pending);
    this.checking.set(true);
    this.error.set('');
    try {
      const mime = /\.pdf$/i.test(file.name)
        ? 'application/pdf'
        : /\.png$/i.test(file.name)
          ? 'image/png'
          : /\.jpe?g$/i.test(file.name)
            ? 'image/jpeg'
            : '';
      if (!mime || mime !== file.type)
        throw new Error('Choose a PDF, JPG or PNG with a matching file type.');
      if (!file.size) throw new Error('This document is empty or damaged. Choose another file.');
      if (file.size > localIdentityPreviewLimit)
        throw new Error(
          'Local preview files must be 5 MB or smaller. Upload limits await approved policy.',
        );
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(new Error('This document could not be read.'));
        reader.readAsArrayBuffer(file);
      });
      const bytes = new Uint8Array(buffer);
      const starts = (signature: number[]) =>
        signature.every((value, index) => bytes[index] === value);
      if (
        (mime === 'image/png' && !starts([137, 80, 78, 71, 13, 10, 26, 10])) ||
        (mime === 'image/jpeg' &&
          (!starts([255, 216, 255]) ||
            bytes[bytes.length - 2] !== 255 ||
            bytes[bytes.length - 1] !== 217))
      )
        throw new Error('This document is empty or damaged. Choose another file.');
      if (mime === 'application/pdf') {
        const text = new TextDecoder('latin1').decode(bytes);
        if (!text.startsWith('%PDF-') || !text.slice(-1024).includes('%%EOF'))
          throw new Error('This document is empty or damaged. Choose another file.');
        // Conservative local screening only. Server parsing and malware scanning remain mandatory.
        if (
          /\/(?:JavaScript|JS|OpenAction|AA|Launch|EmbeddedFile|RichMedia|XFA)\b/i.test(text) ||
          /#(?:[0-9a-f]{2})/i.test(text)
        )
          throw new Error('Active or embedded PDF content is not supported for local preview.');
      }
      if (
        generation !== this.generation ||
        operation !== this.operations.get(type) ||
        !this.allowed()
      )
        return false;
      if (
        Object.values(this.files()).some(
          (value) =>
            value &&
            value.bytes.length === bytes.length &&
            value.bytes.every((v, i) => v === bytes[i]),
        )
      )
        throw new Error('This document is already selected. Choose a different file.');
      this.revokeAll();
      const name = file.name
        .split(/[\\/]/)
        .pop()!
        .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '_')
        .slice(0, 180);
      this.files.update((values) => ({ ...values, [type]: { file, name, bytes } }));
      return true;
    } catch (error) {
      if (generation === this.generation && operation === this.operations.get(type))
        this.error.set(error instanceof Error ? error.message : 'This document could not be read.');
      return false;
    } finally {
      this.pending.delete(pending);
      if (generation === this.generation) this.checking.set(this.pending.size > 0);
    }
  }
  has(type: DocumentType): boolean {
    return this.allowed() && !!this.files()[type];
  }
  open(type: DocumentType): { url: string; name: string; type: string } | undefined {
    if (!this.allowed()) {
      this.error.set('Verify your current registration email before accessing identity documents.');
      return;
    }
    const file = this.files()[type];
    if (!file) return;
    let url: string;
    try {
      url = URL.createObjectURL(file.file);
    } catch {
      this.error.set('Preview unavailable. Replace the document or close this preview.');
      return;
    }
    this.urls.add(url);
    return { url, name: file.name, type: file.file.type };
  }
  close(url: string): void {
    if (this.urls.delete(url)) URL.revokeObjectURL(url);
  }
  private revokeAll(): void {
    for (const url of this.urls) URL.revokeObjectURL(url);
    this.urls.clear();
  }
  remove(type: DocumentType): void {
    this.operations.set(type, (this.operations.get(type) ?? 0) + 1);
    this.revokeAll();
    this.files.update((values) => {
      const next = { ...values };
      delete next[type];
      return next;
    });
    this.error.set('');
  }
  clear(): void {
    this.generation++;
    this.operations.clear();
    this.pending.clear();
    this.revokeAll();
    this.files.set({});
    this.checking.set(false);
    this.error.set('');
  }
  ngOnDestroy(): void {
    this.clear();
  }
}
