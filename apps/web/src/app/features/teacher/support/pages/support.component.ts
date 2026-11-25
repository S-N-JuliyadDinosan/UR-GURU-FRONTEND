import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { A11yModule } from '@angular/cdk/a11y';

@Component({
  selector: 'ur-teacher-support',
  imports: [RouterLink, TranslocoPipe, A11yModule],
  templateUrl: './support.component.html',
  styleUrl: './support.component.css',
})
export class SupportPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  protected readonly languages = inject(TranslocoService);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly page = computed(() => this.params().get('step') ?? this.route.snapshot.data['step']);
  protected readonly cards = [
    { step: 'security', title: 'Account & Security', icon: '🔐' },
    { step: 'preferences', title: 'Language & Preferences', icon: '🌐' },
    { step: 'help', title: 'Help & Support', icon: '❔' },
    { step: 'report', title: 'Report a Problem', icon: '🛟' },
  ];
  protected readonly notice = signal('');
  protected readonly confirmingLogout = signal(false);
  protected readonly report = signal<{ title: string; category: string; description: string } | null>(null);

  protected checkPassword(event: SubmitEvent, password: HTMLInputElement, confirmation: HTMLInputElement): void {
    event.preventDefault();
    if (password.value !== confirmation.value) {
      confirmation.setCustomValidity('Passwords must match.');
      confirmation.reportValidity();
      confirmation.setCustomValidity('');
      return;
    }
    (event.currentTarget as HTMLFormElement).reset();
    this.finish('Sample password passed validation. Your account password is unchanged.');
  }

  protected savePreferences(event: SubmitEvent, language: string): void {
    event.preventDefault();
    if (!['en', 'ta', 'si'].includes(language)) return;
    this.changeLanguage(language);
    this.finish('Preferences saved for this session.');
  }

  protected changeLanguage(language: string): void {
    this.languages.setActiveLang(language);
    document.documentElement.lang = language;
  }

  protected submitReport(event: SubmitEvent, form: HTMLFormElement): void {
    event.preventDefault();
    const fields = new FormData(form);
    const value = (name: string) => String(fields.get(name) ?? '').trim();
    if (!value('description')) {
      this.notice.set('Enter a description of the problem.');
      return;
    }
    this.report.set({ title: value('title'), category: value('category'), description: value('description') });
    this.finish('Demo report saved for this visit.', 'help');
  }

  private finish(message: string, step?: string): void {
    this.notice.set(message);
    void this.router.navigate(['/teacher/settings'], { queryParams: step ? { step } : {} });
  }

  protected logout(): void {
    this.session.clear();
    void this.router.navigate(['/login']);
  }
}
