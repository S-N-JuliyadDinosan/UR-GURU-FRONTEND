import { Injectable } from '@angular/core';

export interface StudentRegistrationDraftValues {
  fullName: string;
  email: string;
  password: string;
  grade: number | null;
  medium: string;
  streamId: string;
  school: string;
  district: string;
  termsConsent: boolean;
}

export interface StudentRegistrationControlMeta {
  dirty: boolean;
  touched: boolean;
}

export interface StudentRegistrationDraftSnapshot {
  values: StudentRegistrationDraftValues;
  controls: Record<string, StudentRegistrationControlMeta>;
}

/**
 * Holds in-progress student registration state strictly in memory while the student
 * navigates between `/student/register` and `/student/register/terms`.
 * Never persists passwords or personal details to URLs, localStorage, or sessionStorage.
 */
@Injectable({ providedIn: 'root' })
export class StudentRegistrationDraftService {
  private snapshot: StudentRegistrationDraftSnapshot | null = null;
  private pendingTermsAccepted = false;
  private focusConsentRowOnReturn = false;

  saveSnapshot(snapshot: StudentRegistrationDraftSnapshot): void {
    this.snapshot = {
      values: { ...snapshot.values },
      controls: { ...snapshot.controls }
    };
  }

  getSnapshot(): StudentRegistrationDraftSnapshot | null {
    if (!this.snapshot) {
      return null;
    }
    return {
      values: { ...this.snapshot.values },
      controls: { ...this.snapshot.controls }
    };
  }

  hasPendingTermsAcceptance(): boolean {
    return this.pendingTermsAccepted;
  }

  acceptTerms(): void {
    if (this.snapshot) {
      this.snapshot.values.termsConsent = true;
      this.snapshot.controls['termsConsent'] = { dirty: true, touched: false };
    } else {
      this.pendingTermsAccepted = true;
    }
    this.focusConsentRowOnReturn = true;
  }

  consumePendingTermsAcceptance(): boolean {
    const accepted = this.pendingTermsAccepted;
    this.pendingTermsAccepted = false;
    return accepted;
  }

  consumeFocusConsentOnReturn(): boolean {
    const shouldFocus = this.focusConsentRowOnReturn;
    this.focusConsentRowOnReturn = false;
    return shouldFocus;
  }

  clear(): void {
    this.snapshot = null;
    this.pendingTermsAccepted = false;
    this.focusConsentRowOnReturn = false;
  }
}
