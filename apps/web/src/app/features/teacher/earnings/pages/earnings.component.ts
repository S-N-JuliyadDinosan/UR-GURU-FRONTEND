import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { TeacherFinance } from '../../teacher-finance.service';
import {
  FinanceMetric,
  FinanceStatus,
  Money,
  formatMoney,
  validFinanceQuery,
} from '../../teacher-finance.model';
@Component({
  selector: 'ur-teacher-earnings',
  imports: [TutorTextPipe, RouterLink],
  templateUrl: './earnings.component.html',
  styleUrl: './earnings.component.css',
})
export class EarningsPageComponent {
  protected readonly finance = inject(TeacherFinance);
  private readonly language = inject(LanguagePreference);
  protected readonly validation = signal('');
  protected readonly labels: readonly [FinanceMetric, string, string][] = [
    ['gross', 'Gross tuition', '↗'],
    ['commission', 'Platform Commission', '%'],
    ['deductions', 'Approved deductions', '−'],
    ['net', 'Net earnings', '＝'],
    ['pending', 'Pending settlement', '◷'],
    ['eligible', 'Eligible settlement', '✓'],
    ['held', 'Held amounts', 'Ⅱ'],
    ['paid', 'Paid out', '↗'],
  ];
  protected readonly message = computed(
    () =>
      ({
        unavailable:
          'Financial integration is unavailable. No confirmed amounts have been received.',
        unauthorized: 'Sign in with an authenticated Tutor account to view financial information.',
        loading: 'Loading financial information…',
        ready: 'Confirmed financial report',
        error: 'Financial information could not be retrieved. Retry the read safely.',
        invalid: 'Financial data could not be verified. Refresh the report.',
        denied: 'Financial access denied. Refresh your account permissions.',
      })[this.finance.state()],
  );
  ngOnInit(): void {
    this.finance.openOverview();
  }
  protected amount(value: Money | null | undefined): string {
    return formatMoney(value, this.language.current());
  }
  protected date(value: string | null | undefined): string {
    if (!value) return '—';
    return new Intl.DateTimeFormat(this.language.current(), {
      dateStyle: 'medium',
      ...(value.includes('T') ? { timeStyle: 'short' as const } : {}),
      timeZone: value.includes('T') ? 'Asia/Colombo' : 'UTC',
    }).format(Date.parse(value.includes('T') ? value : value + 'T00:00:00Z'));
  }
  protected status(value: FinanceStatus): string {
    return {
      pending: 'Pending',
      processing: 'Processing',
      paid: 'Paid',
      failed: 'Failed',
      held: 'Held',
      reversed: 'Reversed',
      unknown: 'Unknown',
    }[value];
  }
  protected apply(event: SubmitEvent): void {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const field = (name: string) =>
      (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement)?.value ?? '';
    const q = {
      ...this.finance.query(),
      from: field('from'),
      to: field('to'),
      currency: field('currency') || null,
      scope: field('scope') || null,
      status: (field('status') || null) as FinanceStatus | null,
    };
    if (!validFinanceQuery(q)) {
      this.validation.set('Choose valid dates with the end on or after the start.');
      return;
    }
    this.validation.set(
      this.finance.filter(q) ? '' : 'These filters are not supported by the approved contract.',
    );
  }
  protected month(value: string): void {
    if (!/^\d{4}-\d{2}$/.test(value)) return;
    const [year, month] = value.split('-').map(Number);
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const q = { ...this.finance.query(), from: value + '-01', to: value + '-' + last };
    this.validation.set(
      validFinanceQuery(q) && this.finance.filter(q)
        ? ''
        : 'Choose valid dates with the end on or after the start.',
    );
  }
}
