import { Injectable, signal } from '@angular/core';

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

  remember(type: DocumentType, input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (file && input.validity.valid) this.documents.update(current => ({ ...current, [type]: file.name }));
  }
}
