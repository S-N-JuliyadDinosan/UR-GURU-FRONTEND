import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionAssets } from './session-assets.service';

export const documentTypes = ['Qualification Certificate', 'NIC Front', 'NIC Back'] as const;
type DocumentType = (typeof documentTypes)[number];

function validSavedField(name: string, value: unknown): boolean {
  if (['photo', 'photoAsset'].includes(name)) return typeof value === 'string';
  if (name === 'verifiedEmail') return value === null || typeof value === 'string';
  if (name === 'subjects')
    return Array.isArray(value) && value.every((item) => typeof item === 'string');
  if (name === 'subjectDraft' && value === null) return true;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  const strings = (keys: string[]) => keys.every((key) => typeof row[key] === 'string');
  if (name === 'preferences')
    return (
      strings(['stream', 'medium', 'qualification']) &&
      Array.isArray(row['grades']) &&
      row['grades'].every((grade) => typeof grade === 'string')
    );
  if (name === 'profile') return strings(['name', 'street', 'district', 'bio']);
  if (name === 'registration') return strings(['firstName', 'lastName', 'email', 'mobile']);
  if (name === 'subjectDraft')
    return (
      strings(['title', 'grade', 'stream', 'subject', 'medium', 'description', 'date', 'time']) &&
      ['capacity', 'duration'].every((key) => Number.isFinite(row[key]))
    );
  return Object.values(row).every((item) => typeof item === 'string');
}

export interface TutorRegistrationDraft {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
}

@Injectable({ providedIn: 'root' })
export class TutorDraftService {
  readonly preferences = signal({
    grades: [] as string[],
    stream: '',
    medium: '',
    qualification: '',
  });
  readonly teachingMedia = computed(() =>
    this.preferences()
      .medium.split(',')
      .map((value) => value.trim())
      .filter((value) => ['Tamil', 'English', 'Sinhala'].includes(value)),
  );
  readonly photo = signal('');
  readonly photoAsset = signal('');
  readonly subjectDraft = signal<{
    title: string;
    grade: string;
    stream: string;
    subject: string;
    medium: string;
    description: string;
    capacity: number;
    date: string;
    time: string;
    duration: number;
  } | null>(null);
  readonly profile = signal({ name: '', street: '', district: '', bio: '' });
  readonly registration = signal<TutorRegistrationDraft>({
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
  });
  readonly verifiedEmail = signal<string | null>(null);
  readonly subjects = signal<string[]>([]);
  readonly documents = signal<Partial<Record<DocumentType, string>>>({});
  readonly onboardingDetails = signal<Record<string, string>>({});
  readonly documentAssets = signal<Partial<Record<DocumentType, string>>>({});
  readonly documentError = signal('');
  private readonly assets = inject(SessionAssets);

  constructor() {
    const fields = {
      preferences: this.preferences,
      photo: this.photo,
      photoAsset: this.photoAsset,
      subjectDraft: this.subjectDraft,
      profile: this.profile,
      registration: this.registration,
      verifiedEmail: this.verifiedEmail,
      subjects: this.subjects,
      documents: this.documents,
      documentAssets: this.documentAssets,
      onboardingDetails: this.onboardingDetails,
    };
    const defaults = Object.fromEntries(
      Object.entries(fields).map(([key, field]) => [key, field()]),
    );
    const key = 'ur-guru.tutor-session.v1';
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null');
      if (saved && typeof saved === 'object') {
        for (const [name, field] of Object.entries(fields)) {
          const value = saved[name];
          if (!validSavedField(name, value)) continue;
          // Restore only the known fields saved by this frontend; never credentials or tokens.
          (field as { set(value: unknown): void }).set(value);
        }
      }
    } catch {
      /* Storage may be unavailable; keep this visit's in-memory draft. */
    }
    if (this.photoAsset())
      void this.assets.get(this.photoAsset()).then((asset) => this.photo.set(asset?.url ?? ''));
    effect(() => {
      const snapshot = Object.fromEntries(
        Object.entries(fields).map(([name, field]) => [name, field()]),
      );
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify({ ...snapshot, photo: this.photoAsset() ? '' : snapshot['photo'] }),
        );
      } catch {
        /* Keep the in-memory draft. */
      }
    });
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        for (const [name, field] of Object.entries(fields))
          (field as { set(value: unknown): void }).set(defaults[name]);
        try {
          sessionStorage.removeItem(key);
          for (const name of Object.keys(localStorage).filter((name) =>
            name.startsWith('ur-guru.teacher-preview.'),
          ))
            localStorage.removeItem(name);
        } catch {
          /* In-memory state is still cleared. */
        }
      });
  }

  async remember(type: DocumentType, input: HTMLInputElement): Promise<boolean> {
    const file = input.files?.[0];
    if (!file) return !!this.documentAssets()[type];
    if (
      !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) ||
      file.size > 5 * 1024 * 1024 ||
      !input.validity.valid
    ) {
      this.documentError.set('Choose a PDF, JPG or PNG up to 5 MB.');
      return false;
    }
    try {
      const previous = this.documentAssets()[type];
      const asset = await this.assets.save(file);
      this.documentAssets.update((current) => ({ ...current, [type]: asset.id }));
      this.documents.update((current) => ({ ...current, [type]: file.name }));
      if (previous) await this.assets.remove(previous);
      this.documentError.set('');
      return true;
    } catch {
      this.documentError.set(this.assets.error());
      return false;
    }
  }
}
