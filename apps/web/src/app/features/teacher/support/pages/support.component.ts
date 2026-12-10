import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { ApiClient } from '@ur/api/http/api-client.service';
import { AuthService } from '@ur/core/auth/auth.service';
import { TutorSessionState } from '../../session-state.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { A11yModule } from '@angular/cdk/a11y';

@Component({
  selector: 'ur-teacher-support',
  imports: [TutorTextPipe, RouterLink, TranslocoPipe, A11yModule],
  templateUrl: './support.component.html',
  styleUrl: './support.component.css',
})
export class SupportPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly auth = inject(AuthService, { optional: true });
  private readonly api = inject(ApiClient, { optional: true });
  protected readonly languages = inject(TranslocoService);
  private readonly preference = inject(LanguagePreference);
  private readonly state = inject(TutorSessionState);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly page = computed(
    () => this.params().get('step') ?? this.route.snapshot.data['step'],
  );
  protected readonly cards = [
    { step: 'security', title: 'Account & Security', icon: '🔐' },
    { step: 'preferences', title: 'Language & Preferences', icon: '🌐' },
    { step: 'help', title: 'Help & Support', icon: '❔' },
    { step: 'report', title: 'Report a Problem', icon: '🛟' },
  ];
  protected readonly notice = signal('');
  protected readonly confirmingLogout = signal(false);
  protected readonly busy = signal(false);
  protected readonly live = computed(
    () => !this.session.previewRole?.() && Boolean(this.session.current?.()?.accessToken),
  );
  protected readonly cases = signal<
    Array<{ id: string; subject: string; status: string; caseType: string; createdAtUtc?: string }>
  >([]);
  protected readonly casesError = signal('');
  protected readonly report = this.state.field<{
    title: string;
    category: string;
    description: string;
  } | null>('support-report', null);

  constructor() {
    if (this.live() && this.api) {
      queueMicrotask(() => this.loadCases());
    }
  }

  private loadCases(): void {
    if (!this.api) return;
    this.api
      .get<
        | Array<{
            id: string;
            subject: string;
            status: string;
            caseType: string;
            createdAtUtc?: string;
          }>
        | {
            items?: Array<{
              id: string;
              subject: string;
              status: string;
              caseType: string;
              createdAtUtc?: string;
            }>;
          }
      >('/support/me/cases')
      .subscribe({
        next: (res) => {
          const items = Array.isArray(res) ? res : (res?.items ?? []);
          this.cases.set(items);
          this.casesError.set('');
        },
        error: () => {
          this.casesError.set('Could not load your support cases.');
        },
      });
  }

  private isLiveTeacher(): boolean {
    return this.live();
  }

  protected checkPassword(
    event: SubmitEvent,
    current: HTMLInputElement,
    password: HTMLInputElement,
    confirmation: HTMLInputElement,
  ): void {
    event.preventDefault();
    if (this.busy()) return;
    if (password.value !== confirmation.value) {
      confirmation.setCustomValidity('Passwords must match.');
      confirmation.reportValidity();
      confirmation.setCustomValidity('');
      return;
    }
    const form = event.currentTarget as HTMLFormElement;
    if (!this.isLiveTeacher() || !this.auth) {
      form.reset();
      this.finish('Sample password passed validation. Your account password is unchanged.');
      return;
    }
    this.busy.set(true);
    this.auth.changePassword(current.value, password.value).subscribe({
      next: () => {
        this.busy.set(false);
        form.reset();
        this.finish('Password updated successfully.');
      },
      error: (err) => {
        this.busy.set(false);
        this.notice.set(err?.error?.error || err?.error?.detail || 'Could not update password.');
      },
    });
  }

  protected savePreferences(event: SubmitEvent, language: string): void {
    event.preventDefault();
    if (!['en', 'ta', 'si'].includes(language)) return;
    this.changeLanguage(language);
    this.finish('Preferences saved for this session.');
  }

  protected changeLanguage(language: string): void {
    this.preference.set(language);
    this.languages.setActiveLang(language);
    document.documentElement.lang = language;
  }

  protected submitReport(event: SubmitEvent, form: HTMLFormElement): void {
    event.preventDefault();
    if (this.busy()) return;
    const fields = new FormData(form);
    const value = (name: string) => String(fields.get(name) ?? '').trim();
    const description = value('description');
    if (!description) {
      this.notice.set('Enter a description of the problem.');
      return;
    }
    const title = value('title');
    const category = value('category');
    if (!this.isLiveTeacher() || !this.api) {
      this.report.set({ title, category, description });
      this.finish('Demo report saved for this visit.', 'help');
      return;
    }
    this.busy.set(true);
    const caseType = category.toLowerCase().includes('safe') ? 'Safeguarding' : 'HelpRequest';
    this.api
      .post<{ id: string }>('/support/cases', {
        caseType,
        subject: title || category || 'Teacher support request',
        description,
      })
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.report.set({ title, category, description });
          form.reset();
          this.loadCases();
          this.finish(`Support case submitted (Ref: ${res.id}).`, 'help');
        },
        error: (err) => {
          this.busy.set(false);
          this.notice.set(err?.error?.detail || 'Could not submit support request.');
        },
      });
  }

  private finish(message: string, step?: string): void {
    this.notice.set(message);
    void this.router.navigate(['/teacher/settings'], { queryParams: step ? { step } : {} });
  }

  protected logout(): void {
    void this.session.logout();
    void this.router.navigate(['/teacher/portal'], {
      queryParams: { step: 'sign-in' },
      replaceUrl: true,
    });
  }
}
