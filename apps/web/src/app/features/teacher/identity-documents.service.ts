import { Injectable, computed, effect, inject, signal, OnDestroy, Injector } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { TeacherAuthService } from './teacher-auth.service';
import { Observable, firstValueFrom } from 'rxjs';
import { applicationImageSlots, documentTypes, DocumentType } from './identity-document.model';
export { documentTypes } from './identity-document.model';
export type { DocumentType } from './identity-document.model';
/** Internal integration port only, not a proposed server DTO. No adapter is enabled. */
export interface IdentityUploadPort {
  upload(category: DocumentType, file: File): Observable<unknown>;
}
export const localIdentityPreviewLimit = 5 * 1024 * 1024;
// Match the dimension limits enforced by TeacherApplicationService.
const identityImageMaxEdge = 4096;
const identityImageMaxPixels = 4_000_000;
export const identityPrivacyNotice =
  'Uploaded identity images are private. Local previews clear when you refresh or leave onboarding.';
interface Evidence {
  file: File;
  name: string;
  bytes: Uint8Array;
  uploaded: boolean;
}
@Injectable({ providedIn: 'root' })
export class IdentityDocuments implements OnDestroy {
  private readonly injector = inject(Injector);
  private get auth(): TeacherAuthService {
    return this.injector.get(TeacherAuthService);
  }
  private readonly settings = inject(APP_SETTINGS, { optional: true }) ?? {
    production: true,
    apiBaseUrl: '/api/v1',
    previewEnabled: false,
  };
  private readonly http = inject(HttpClient, { optional: true });
  private get session(): SessionService {
    return this.injector.get(SessionService);
  }
  private readonly owner = signal('');
  private readonly files = signal<Partial<Record<DocumentType, Evidence>>>({});
  private readonly remoteUploaded = signal<Partial<Record<DocumentType, boolean>>>({});
  private readonly urls = new Set<string>();
  private generation = 0;
  private readonly pending = new Set<symbol>();
  private operations = new Map<DocumentType, number>();
  readonly error = signal('');
  readonly slotErrors = signal<Partial<Record<DocumentType, string>>>({});
  readonly checking = signal(false);
  errorFor(type: DocumentType): string {
    return this.slotErrors()[type] ?? '';
  }
  get uploadAvailable(): boolean {
    const session = this.session.current?.();
    return !!this.http && session?.role === 'teacher' &&
      session.identity?.email.toLowerCase() === this.owner() && !!session.accessToken;
  }
  readonly previewActive = computed(() => this.development && this.session.previewRole() === 'teacher');
  readonly privacyNotice = identityPrivacyNotice;
  readonly development = !this.settings.production && this.settings.previewEnabled;
  readonly allowed = computed(
    () =>
      !!this.owner() &&
      (this.auth.isVerifiedFor(this.owner()) ||
        this.uploadAvailable || this.previewActive()),
  );
  readonly hasLocalOnlyFiles = computed(() => Object.values(this.files()).some((file) => !file.uploaded));
  isUploaded(type: DocumentType): boolean {
    return this.allowed() && (this.files()[type]?.uploaded === true || this.remoteUploaded()[type] === true);
  }
  syncRemoteUploaded(uploaded: Partial<Record<DocumentType, boolean>>): void {
    this.remoteUploaded.set(uploaded);
  }
  acceptsImagesOnly(type: DocumentType): boolean {
    return type !== 'Qualification Certificate';
  }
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
    this.slotErrors.update((current) => {
      const next = { ...current };
      delete next[type];
      return next;
    });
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
      if (mime === 'application/pdf' && this.acceptsImagesOnly(type))
        throw new Error('Choose a PNG or JPEG image.');
      if (!file.size) throw new Error('This document is empty or damaged. Choose another file.');
      if (file.size > localIdentityPreviewLimit)
        throw new Error(
          'Images must be 5 MB or smaller.',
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
      const uploaded = this.uploadAvailable;
      if (this.http && uploaded) {
        const base = (this.settings.apiBaseUrl ?? '/api/v1').replace(/\/$/, '');
        if (type !== 'Qualification Certificate') {
          const slot = applicationImageSlots[type];
          const upload = mime === 'image/jpeg' ? await this.prepareJpeg(file) : file;
          if (generation !== this.generation || operation !== this.operations.get(type) || !this.uploadAvailable)
            return false;
          await firstValueFrom(
            this.http.put(`${base}/teachers/me/application/images/${slot}`, upload, {
              headers: new HttpHeaders({ 'Content-Type': mime }),
            }),
          );
        } else {
          const form = new FormData();
          form.append('documentType', 'Degree_Cert');
          form.append('file', file, name);
          await firstValueFrom(this.http.post(`${base}/teachers/me/identity-documents`, form));
        }
      }
      if (generation !== this.generation || operation !== this.operations.get(type) || !this.allowed()) return false;
      if (uploaded) this.remoteUploaded.update((values) => ({ ...values, [type]: true }));
      this.files.update((values) => ({ ...values, [type]: { file, name, bytes, uploaded } }));
      return true;
    } catch (error) {
      if (generation === this.generation && operation === this.operations.get(type)) {
        if (error instanceof HttpErrorResponse) {
          const message =
            error.status === 401 || error.status === 403
              ? 'Sign in again before uploading identity documents.'
              : error.status === 413
                ? 'The selected file exceeds the server upload limit.'
                : error.status === 0
                  ? 'Upload failed. Check your network connection and try again.'
                  : error.error?.detail ||
                    error.error?.error ||
                    'Could not upload document. Please try again.';
          this.error.set(String(message));
          this.slotErrors.update((current) => ({ ...current, [type]: String(message) }));
        } else {
          const message = error instanceof Error ? error.message : 'This document could not be read.';
          this.error.set(message);
          this.slotErrors.update((current) => ({ ...current, [type]: message }));
        }
      }
      return false;
    } finally {
      this.pending.delete(pending);
      if (generation === this.generation) this.checking.set(this.pending.size > 0);
    }
  }
  private async prepareJpeg(file: File): Promise<Blob> {
    const image = await createImageBitmap(file).catch(() => {
      throw new Error('This JPEG could not be read. Choose another photo.');
    });
    try {
      const scale = Math.min(
        1,
        identityImageMaxEdge / Math.max(image.width, image.height),
        Math.sqrt(identityImageMaxPixels / (image.width * image.height)),
      );
      const width = Math.floor(image.width * scale);
      const height = Math.floor(image.height * scale);
      if (width < 64 || height < 64) {
        throw new Error('Choose a JPEG photo that is at least 64 pixels wide and tall after resizing.');
      }
      if (scale === 1) return file;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('This JPEG could not be resized. Choose a smaller photo.');
      context.drawImage(image, 0, 0, width, height);
      const resized = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.92),
      );
      if (!resized || resized.type !== 'image/jpeg' || resized.size > localIdentityPreviewLimit) {
        throw new Error('This JPEG could not be resized for upload. Choose a smaller photo.');
      }
      return resized;
    } finally {
      image.close();
    }
  }
  has(type: DocumentType): boolean {
    return this.allowed() && (!!this.files()[type] || this.remoteUploaded()[type] === true);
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
  async removeImage(type: Exclude<DocumentType, 'Qualification Certificate'>): Promise<boolean> {
    if (!this.allowed() || this.checking()) return false;
    if (!this.isUploaded(type)) {
      this.remove(type);
      return true;
    }
    if (!this.http || !this.uploadAvailable) return false;

    const generation = this.generation;
    const pending = Symbol();
    this.pending.add(pending);
    this.checking.set(true);
    this.error.set('');
    this.slotErrors.update((values) => ({ ...values, [type]: '' }));
    try {
      const base = (this.settings.apiBaseUrl ?? '/api/v1').replace(/\/$/, '');
      await firstValueFrom(
        this.http.delete(`${base}/teachers/me/application/images/${applicationImageSlots[type]}`),
      );
      if (generation !== this.generation) return false;
      this.remoteUploaded.update((values) => ({ ...values, [type]: false }));
      this.remove(type);
      return true;
    } catch (error) {
      if (generation === this.generation) {
        const message = error instanceof HttpErrorResponse && error.status === 409
          ? 'Your application cannot be edited in its current state.'
          : 'Could not remove the image. Please try again.';
        this.slotErrors.update((values) => ({ ...values, [type]: message }));
      }
      return false;
    } finally {
      this.pending.delete(pending);
      if (generation === this.generation) this.checking.set(this.pending.size > 0);
    }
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
    this.slotErrors.update((current) => {
      const next = { ...current };
      delete next[type];
      return next;
    });
  }
  clear(): void {
    this.generation++;
    this.operations.clear();
    this.pending.clear();
    this.revokeAll();
    this.files.set({});
    this.remoteUploaded.set({});
    this.checking.set(false);
    this.error.set('');
    this.slotErrors.set({});
  }
  ngOnDestroy(): void {
    this.clear();
  }
}
