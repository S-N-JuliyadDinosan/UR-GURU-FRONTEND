import { TutorDraftService } from '../../tutor-draft.service';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-teacher-earnings',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './earnings.component.html',
  styleUrl: './earnings.component.css',
})
export class EarningsPageComponent {
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  protected readonly previewRole = inject(SessionService).previewRole;
  protected readonly page = computed(() => this.params().get('step'));
  protected readonly gross = 30000;
  protected readonly commissionPercent = 15;
  protected readonly commission = this.gross * this.commissionPercent / 100;
  private readonly tutor = inject(TutorDraftService);
  protected readonly transactions = computed(() => [
    { date: '2026-11-01', reference: 'DEMO-001', subject: 'Grade 12 Combined Mathematics', gross: 2000 },
    { date: '2026-11-02', reference: 'DEMO-002', subject: 'Grade 13 Combined Mathematics', gross: 2400 },
  ].filter(row => this.tutor.subjects().some(subject => row.subject.endsWith(' ' + subject)) && this.tutor.preferences().grades.some(grade => row.subject.startsWith(grade + ' '))));
  protected payout = { bank: '', holder: '', account: '', branch: '' };

  protected savePayout(event: SubmitEvent): void {
    event.preventDefault();
    if (this.previewRole() !== 'teacher') return;
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    this.payout = { bank: field('bank'), holder: field('holder'), account: field('account'), branch: field('branch') };
    void this.router.navigate(['/teacher/earnings']);
  }
}
