import { CommonModule, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { forkJoin } from 'rxjs';
import { TutorSessionState } from '../../session-state.service';
import { TutorActivity } from '../../tutor-activity.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import {
  TeacherEarningsApiService,
  TeacherEarningsSummaryResponse,
  TeacherPayoutHistoryItemDto,
} from '../services/teacher-earnings-api.service';

@Component({
  selector: 'ur-teacher-earnings',
  imports: [CommonModule, TutorTextPipe, RouterLink, DecimalPipe],
  templateUrl: './earnings.component.html',
  styleUrl: './earnings.component.css',
})
export class EarningsPageComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly earningsApi = inject(TeacherEarningsApiService);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  protected readonly previewRole = this.session.previewRole;
  protected readonly page = computed(() => this.params().get('step'));
  protected readonly activity = inject(TutorActivity);
  protected readonly gross = this.activity.gross;
  protected readonly commissionPercent = this.activity.commissionPercent;
  protected readonly commission = this.activity.commission;
  protected readonly transactions = this.activity.payments;

  // Live API state (MVP-07-010 & MVP-07-011)
  readonly liveLoading = signal(false);
  readonly liveError = signal<string | null>(null);
  readonly liveSummary = signal<TeacherEarningsSummaryResponse | null>(null);
  readonly livePayouts = signal<readonly TeacherPayoutHistoryItemDto[]>([]);

  private readonly payoutState = inject(TutorSessionState).field('payout', {
    bank: '',
    holder: '',
    account: '',
    branch: '',
  });

  protected get payout() {
    return this.payoutState();
  }

  protected isLiveTeacher(): boolean {
    if (this.previewRole() === 'teacher') return false;
    const cur = typeof this.session.current === 'function' ? this.session.current() : null;
    return Boolean(cur && cur.role === 'teacher' && this.earningsApi.isAvailable);
  }

  ngOnInit(): void {
    if (this.isLiveTeacher()) {
      this.loadLiveEarnings();
    }
  }

  loadLiveEarnings(): void {
    this.liveLoading.set(true);
    this.liveError.set(null);

    forkJoin({
      summary: this.earningsApi.getMyEarnings(),
      payouts: this.earningsApi.listMyPayouts(1, 20),
    }).subscribe({
      next: ({ summary, payouts }) => {
        this.liveSummary.set(summary);
        this.livePayouts.set(payouts.items);
        this.liveLoading.set(false);
      },
      error: (err) => {
        this.liveLoading.set(false);
        this.liveError.set(err?.error?.detail ?? 'Could not load teacher earnings and payout history.');
      },
    });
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
