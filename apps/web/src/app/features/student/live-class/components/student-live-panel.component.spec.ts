import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { LiveKitService } from '@ur/integrations/livekit/livekit.service';
import { of } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { LiveSessionsApiService } from '../../../teacher/live-sessions-api.service';
import { TEACHER_LIVE_CONFIG } from '../../../teacher/live-classroom.model';
import { LiveClassPageComponent } from '../pages/live-class.component';

it('opens the selected real batch using the nested enrollment payload', async () => {
  const lists = vi.fn(() => of({
    items: [{
      id: 'organic',
      batchId: 'revision',
      title: 'Organic',
      status: 'Active',
      canJoinNow: true,
      scheduledStartAtUtc: '2026-12-08T09:44:00Z',
      scheduledEndAtUtc: '2026-12-08T10:45:00Z',
    }],
  }));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'student/live-class', component: LiveClassPageComponent }]),
      { provide: SessionService, useValue: { current: () => ({}), previewRole: () => null } },
      { provide: LiveKitService, useValue: { disconnect: async () => {} } },
      { provide: TEACHER_LIVE_CONFIG, useValue: {} },
      {
        provide: LiveSessionsApiService,
        useValue: {
          listStudentEnrollments: () => of({ items: [
            { class: { id: 'first', title: 'First' }, batch: { id: 'first', batchName: 'First batch' }, isAccessActive: true },
            { class: { id: 'chemm', title: 'Chemm' }, batch: { id: 'revision', batchName: 'Revision batch' }, isAccessActive: true },
          ] }),
          listBatchSessions: lists,
        },
      },
    ],
  });
  const harness = await RouterTestingHarness.create('/student/live-class?batchId=revision&sessionId=organic');
  await harness.fixture.whenStable();
  harness.detectChanges();
  const page = harness.routeNativeElement!;
  const picker = page.querySelector<HTMLSelectElement>('select[name=slBatchId]')!;
  expect(lists).toHaveBeenCalledWith('revision');
  expect(picker.value).toBe('revision');
  expect(picker.selectedOptions[0].textContent).toContain('Chemm · Revision batch');
  expect(page.textContent).toContain('Organic');
  expect(page.querySelector<HTMLButtonElement>('button.primary')?.disabled).toBe(false);
  expect(page.textContent).not.toContain('Live demo');
});
