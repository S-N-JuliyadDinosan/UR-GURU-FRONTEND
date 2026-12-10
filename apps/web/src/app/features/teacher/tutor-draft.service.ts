import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionAssets } from './session-assets.service';
import { IdentityDocuments, DocumentType } from './identity-documents.service';
export { documentTypes } from './identity-documents.service';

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
  if (name === 'registration')
    return (
      strings(['firstName', 'lastName', 'email', 'mobile']) &&
      ['nicNumber', 'dateOfBirth', 'districtCity', 'headline'].every(
        (key) => row[key] === undefined || typeof row[key] === 'string',
      )
    );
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
  nicNumber?: string;
  dateOfBirth?: string;
  districtCity?: string;
  headline?: string;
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
  readonly identity = inject(IdentityDocuments);
  readonly documents = this.identity.documents;
  readonly onboardingDetails = signal<Record<string, string>>({});

  readonly legacyCleanupError = signal('');
  readonly documentError = computed(() => this.identity.error() || this.legacyCleanupError());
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

      onboardingDetails: this.onboardingDetails,
    };
    const defaults = Object.fromEntries(
      Object.entries(fields).map(([key, field]) => [key, field()]),
    );
    const key = 'ur-guru.tutor-session.v1';
    let legacyIds: string[] = [];
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null');
      if (saved && typeof saved === 'object') {
        // Only legacy files explicitly referenced as identity evidence are removed.
        const refs: Record<string, unknown> =
          saved.documentAssets && typeof saved.documentAssets === 'object'
            ? saved.documentAssets
            : {};
        const ids = ['NIC Front', 'NIC Back', 'Qualification Certificate']
          .map((type) => refs[type])
          .filter((id): id is string => typeof id === 'string' && id !== saved.photoAsset);
        legacyIds = ids;
        delete saved.documents;
        delete saved.documentAssets;
        if (saved.onboardingDetails && typeof saved.onboardingDetails === 'object')
          delete saved.onboardingDetails['nic-number'];
        sessionStorage.setItem(key, JSON.stringify(saved));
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
    this.cleanupLegacyIdentity(legacyIds);
    this.identity.setOwner(this.registration().email);
    effect(() => {
      const email = this.registration().email;
      untracked(() => this.identity.setOwner(email));
    });
    if (this.photoAsset()) {
      const photoAsset = this.photoAsset();
      void this.assets.get(photoAsset).then((asset) => {
        if (this.photoAsset() === photoAsset) this.photo.set(asset?.url ?? '');
      });
    }
    effect(() => {
      const snapshot = Object.fromEntries(
        Object.entries(fields).map(([name, field]) => [name, field()]),
      );
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify({
            ...snapshot,
            onboardingDetails: Object.fromEntries(
              Object.entries(this.onboardingDetails()).filter(([name]) => name !== 'nic-number'),
            ),
            photo: this.photoAsset() ? '' : snapshot['photo'],
          }),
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

  private cleanupLegacyIdentity(ids: string[]): void {
    const key = 'ur-guru.identity-cleanup.v1';
    try {
      const protectedIds = new Set<string>([this.photoAsset()]);
      const collect = (value: unknown): void => {
        if (Array.isArray(value)) value.forEach(collect);
        else if (value && typeof value === 'object')
          for (const [name, item] of Object.entries(value)) {
            if (name === 'assetId' && typeof item === 'string') protectedIds.add(item);
            else collect(item);
          }
      };
      for (const name of ['materials', 'assignment-submissions', 'class-resource']) {
        const value: unknown = JSON.parse(
          sessionStorage.getItem('ur-guru.tutor-state.' + name) ?? 'null',
        );
        if (name === 'class-resource' && typeof value === 'string') protectedIds.add(value);
        else collect(value);
      }
      const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]');
      const pending = [
        ...new Set([
          ...ids,
          ...(Array.isArray(saved)
            ? saved.filter((id): id is string => typeof id === 'string')
            : []),
        ]),
      ];
      const targeted = pending.filter((id) => !protectedIds.has(id));
      if (!targeted.length) return;
      // Opaque deletion references only: no bytes, names or preview URLs are kept here.
      sessionStorage.setItem(key, JSON.stringify(targeted));
      void Promise.all(
        targeted.map(async (id) => {
          try {
            await this.assets.remove(id);
            return null;
          } catch {
            return id;
          }
        }),
      ).then((results) => {
        const failed = results.filter((id): id is string => id !== null);
        try {
          if (failed.length) sessionStorage.setItem(key, JSON.stringify(failed));
          else sessionStorage.removeItem(key);
        } catch {
          /* Retry remains best effort if storage is unavailable. */
        }
        if (failed.length)
          this.legacyCleanupError.set('Legacy identity file cleanup could not be completed.');
      });
    } catch {
      this.legacyCleanupError.set('Legacy identity file cleanup could not be completed.');
    }
  }
  async remember(type: DocumentType, input: HTMLInputElement): Promise<boolean> {
    const file = input.files?.[0];
    // No unapproved mandatory evidence rule is imposed on local navigation.
    if (!file) return true;
    const selected = await this.identity.select(type, file);
    if (selected) input.value = '';
    return selected;
  }
}
