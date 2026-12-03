import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService, AdminBatchDetail, AdminClassDetail } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminStatePanelComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-batch-capacity',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminPageHeaderComponent, AdminStatePanelComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Batch Capacity Adjustment"
      subtitle="Platform hard maximum is 20 seats; capacity can never be reduced below confirmed/reserved seats (MVP-13-008)."
      [backRoute]="'/admin/class-management/' + classId"
      backLabel="Back to class detail"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else if (batch(); as b) {
      <div class="adm-grid-2">
        <section class="adm-card stack">
          <h2>{{ b.batchName }}</h2>
          <dl class="kv-list">
            <dt>Current Capacity</dt><dd>{{ b.capacity }}</dd>
            <dt>Confirmed Seats</dt><dd>{{ b.confirmedSeats }}</dd>
            <dt>Active Reservations</dt><dd>{{ b.activeReservations }}</dd>
            <dt>Remaining Capacity</dt><dd>{{ b.remainingSeats }}</dd>
            <dt>Minimum Allowed</dt><dd>{{ minAllowed() }}</dd>
            <dt>Last Updated</dt><dd>{{ b.updatedAtUtc | colomboTime }}</dd>
          </dl>
        </section>

        <section class="adm-card stack">
          <h2>Adjust Capacity (1–20)</h2>
          <form class="stack" (ngSubmit)="submit()">
            <label>
              <span>New Capacity ({{ b.capacity }} → {{ newCapacity }})</span>
              <input class="adm-input" type="number" [min]="minAllowed()" max="20" [(ngModel)]="newCapacity" name="newCapacity" required />
            </label>
            <label>
              <span>Audit Reason (required)</span>
              <textarea class="adm-textarea" [(ngModel)]="reason" name="reason" required minlength="3" maxlength="500" placeholder="Reason for capacity change..."></textarea>
            </label>
            @if (formErr()) {
              <p class="err" role="alert">{{ formErr() }}</p>
            }
            @if (formOk()) {
              <p class="ok" role="status">{{ formOk() }}</p>
            }
            <button type="submit" class="adm-btn primary" [disabled]="busy() || !validInput()">
              {{ busy() ? 'Saving...' : 'Update Capacity' }}
            </button>
          </form>
        </section>
      </div>
    }
  `,
  styles: [`
    .stack { display: grid; gap: 12px; align-content: start; }
    .stack h2 { margin: 0; font-size: 18px; }
    .stack label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; }
    .kv-list { display: grid; grid-template-columns: 160px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; font-weight: 600; }
    .err { margin: 0; color: #b91c1c; font-size: 13px; }
    .ok { margin: 0; color: #065f46; font-size: 13px; font-weight: 600; }
  `],
})
export class BatchCapacityComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);

  classId = '';
  private batchId = '';
  readonly classDetail = signal<AdminClassDetail | null>(null);
  readonly batch = signal<AdminBatchDetail | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  newCapacity = 20;
  reason = '';
  readonly busy = signal(false);
  readonly formErr = signal('');
  readonly formOk = signal('');

  readonly minAllowed = computed(() => {
    const b = this.batch();
    return b ? Math.max(1, b.confirmedSeats + b.activeReservations) : 1;
  });

  ngOnInit(): void {
    this.classId = this.route.snapshot.paramMap.get('classId') ?? '';
    this.batchId = this.route.snapshot.paramMap.get('batchId') ?? '';
    this.load();
  }

  load(): void {
    this.stateMode.set('loading');
    this.api.getClassDetail(this.classId).subscribe({
      next: (c) => {
        this.classDetail.set(c);
        const found = c.batches.find((x) => x.batchId === this.batchId) ?? null;
        if (!found) {
          this.stateMode.set('not-found');
          this.stateHeading.set('Batch not found');
          this.errorMsg.set('This batch does not belong to the selected class.');
          return;
        }
        this.batch.set(found);
        this.newCapacity = found.capacity;
        this.stateMode.set('ready');
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : 'error');
        this.stateHeading.set('Unable to load batch');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  validInput(): boolean {
    return Number.isInteger(this.newCapacity) && this.newCapacity >= this.minAllowed() && this.newCapacity <= 20 && this.reason.trim().length >= 3;
  }

  submit(): void {
    if (!this.validInput()) return;
    this.busy.set(true);
    this.formErr.set('');
    this.formOk.set('');
    this.api.adjustBatchCapacity(this.batchId, this.newCapacity, this.reason.trim()).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.formOk.set(`Capacity updated: ${res.previousCapacity} → ${res.capacity}.`);
        this.reason = '';
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        if (err?.status === 409) {
          this.formErr.set(err?.error?.detail || 'Concurrency conflict or seat count changed. Refreshing latest batch data...');
          this.load();
          return;
        }
        this.formErr.set(err?.error?.detail || 'Failed to update capacity.');
      },
    });
  }
}
