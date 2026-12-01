import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { SupportCenterComponent } from '../center/support-center.component';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { A11yModule } from '@angular/cdk/a11y';

@Component({
  selector: 'ur-teacher-support',
  imports: [TutorTextPipe, RouterLink, TranslocoPipe, A11yModule, SupportCenterComponent],
  templateUrl: './support.component.html',
  styleUrl: './support.component.css',
})
export class SupportPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  protected readonly languages = inject(TranslocoService);
  private readonly preference = inject(LanguagePreference);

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

  protected checkPassword(
    event: SubmitEvent,
    password: HTMLInputElement,
    confirmation: HTMLInputElement,
  ): void {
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
    this.preference.set(language);
    this.languages.setActiveLang(language);
    document.documentElement.lang = language;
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
