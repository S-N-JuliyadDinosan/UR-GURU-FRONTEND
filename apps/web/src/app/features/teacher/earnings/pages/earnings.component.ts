import { TutorTextPipe } from '../../tutor-text.pipe';
import { TutorActivity } from '../../tutor-activity.service';
import { TutorSessionState } from '../../session-state.service';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-teacher-earnings',
  imports: [TutorTextPipe, RouterLink, DecimalPipe],
  templateUrl: './earnings.component.html',
  styleUrl: './earnings.component.css',
})
export class EarningsPageComponent {
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  protected readonly previewRole = inject(SessionService).previewRole;
  protected readonly page = computed(() => this.params().get('step'));
  protected readonly activity = inject(TutorActivity);
  protected readonly gross = this.activity.gross;
  protected readonly commissionPercent = this.activity.commissionPercent;
  protected readonly commission = this.activity.commission;
  protected readonly transactions = this.activity.payments;
  private readonly payoutState = inject(TutorSessionState).field('payout', {
    bank: '',
    holder: '',
    account: '',
    branch: '',
  });
  protected get payout() {
    return this.payoutState();
  }

  protected savePayout(event: SubmitEvent): void {
    event.preventDefault();
    if (this.previewRole() !== 'teacher') return;
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    this.payoutState.set({
      bank: field('bank'),
      holder: field('holder'),
      account: field('account'),
      branch: field('branch'),
    });
    void this.router.navigate(['/teacher/earnings']);
  }
}
