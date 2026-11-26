import { Injectable, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';

export const documentTypes = ['Qualification Certificate', 'NIC Front', 'NIC Back'] as const;
type DocumentType = typeof documentTypes[number];

export interface TutorRegistrationDraft {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
}

@Injectable({ providedIn: 'root' })
export class TutorDraftService {
  readonly preferences = signal({ grades: [] as string[], stream: '', medium: '', qualification: '' });
  readonly photo = signal('');
  readonly subjectDraft = signal<{ title:string; grade:string; stream:string; subject:string; medium:string; description:string; capacity:number; date:string; time:string; duration:number } | null>(null);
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

  constructor() {
    const fields = { preferences: this.preferences, photo: this.photo, subjectDraft: this.subjectDraft,
      profile: this.profile, registration: this.registration, verifiedEmail: this.verifiedEmail,
      subjects: this.subjects, documents: this.documents, onboardingDetails: this.onboardingDetails };
    const defaults = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field()]));
    const key = 'ur-guru.tutor-session.v1';
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null');
      if (saved && typeof saved === 'object') {
        for (const [name, field] of Object.entries(fields)) {
          const value = saved[name];
          const fallback = defaults[name];
          if (value === undefined || (fallback === null ? value !== null && typeof value !== 'object' && typeof value !== 'string'
            : Array.isArray(fallback) ? !Array.isArray(value) || !value.every(item => typeof item === 'string')
            : typeof value !== typeof fallback)) continue;
          // Restore only the known fields saved by this frontend; never credentials or tokens.
          (field as { set(value: unknown): void }).set(value);
        }
      }
    } catch { /* Storage may be unavailable; keep this visit's in-memory draft. */ }
    effect(() => {
      const snapshot = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field()]));
      try { sessionStorage.setItem(key, JSON.stringify(snapshot)); } catch { /* Keep the in-memory draft. */ }
    });
    inject(SessionLifecycle).ended.pipe(takeUntilDestroyed()).subscribe(() => {
      for (const [name, field] of Object.entries(fields)) (field as { set(value: unknown): void }).set(defaults[name]);
      try {
        sessionStorage.removeItem(key);
        for (const name of Object.keys(localStorage).filter(name => name.startsWith('ur-guru.teacher-preview.'))) localStorage.removeItem(name);
      } catch { /* In-memory state is still cleared. */ }
    });
  }

  remember(type: DocumentType, input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (file && input.validity.valid) this.documents.update(current => ({ ...current, [type]: file.name }));
  }
}
