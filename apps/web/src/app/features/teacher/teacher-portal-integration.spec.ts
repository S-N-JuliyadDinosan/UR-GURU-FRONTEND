import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { NotificationsPageComponent } from './notifications/pages/notifications.component';
import { XactReportsPageComponent } from './xact-reports/pages/xact-reports.component';
import { TeacherDashboardApiAdapter, TeacherRosterApiAdapter } from './teacher-api.adapters';
import { dashboardSnapshot } from './teacher-account.model';
import { TeacherWorkspace } from './workspace';

function configure(get: ReturnType<typeof vi.fn>) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ApiClient, useValue: { get } },
      { provide: TeacherWorkspace, useValue: { visiblePapers: () => [] } },
      {
        provide: SessionService,
        useValue: {
          previewRole: () => null,
          current: () => ({ accessToken: 'test', identity: { id: 'teacher' } }),
        },
      },
    ],
  });
}

it('renders notifications returned for a signed-in teacher', () => {
  const response = new Subject();
  const get = vi.fn().mockReturnValue(response);
  configure(get);
  const fixture = TestBed.createComponent(NotificationsPageComponent);
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Loading notifications');
  expect(get).toHaveBeenCalledWith('/notifications/?page=1&pageSize=50');

  response.next({ items: [{ id: 'notice', title: 'Payout recorded', message: 'Done', type: 'Payout' }] });
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Payout recorded');
  expect(fixture.nativeElement.textContent).not.toContain('Loading notifications');
});

it('renders assignment students and attempt status from the XACT response', async () => {
  const assignmentId = 'b7e3fdcc-e22b-4811-aebe-b1c27382d601';
  const get = vi.fn().mockReturnValueOnce(of({ items: [] })).mockReturnValueOnce(of({
    students: [{ studentId: 'student', studentName: 'Test Learner', attemptStatus: 'InProgress', score: null }],
  }));
  configure(get);
  const fixture = TestBed.createComponent(XactReportsPageComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
  input.value = assignmentId;
  input.dispatchEvent(new Event('input'));
  fixture.nativeElement.querySelector('form').requestSubmit();
  fixture.detectChanges();
  expect(get).toHaveBeenLastCalledWith(`/xact/teacher/assignments/${assignmentId}/results`);
  expect(fixture.nativeElement.textContent).toContain('Test Learner');
  expect(fixture.nativeElement.textContent).toContain('InProgress');
});

it('includes sessions beyond the first class and batch and maps net earnings', async () => {
  const get = vi.fn((url: string) => {
    if (url.startsWith('/teacher/classes?')) return of({ items: [
      { id: 'first', title: 'First', status: 'Draft' },
      { id: 'second', title: 'Second', status: 'Published' },
    ] });
    if (url === '/teacher/me/earnings') return of({ accruedNetEarnings: 1250, currencyCode: 'LKR' });
    if (url === '/teacher/classes/first/batches') return of([]);
    if (url === '/teacher/classes/second/batches') return of([{ id: 'a' }, { id: 'b' }]);
    if (url.startsWith('/batches/a/sessions?')) return of({ items: [] });
    if (url.startsWith('/batches/b/sessions?')) return of({ items: [{
      id: 'lesson', title: 'Lesson', status: 'Scheduled',
      scheduledStartAtUtc: '2026-12-08T12:00:00Z', scheduledEndAtUtc: '2026-12-08T13:00:00Z',
    }] });
    throw new Error(`Unexpected API request ${url}`);
  });
  configure(get);
  const result = await firstValueFrom(TestBed.inject(TeacherDashboardApiAdapter).readCurrent());
  expect(result.activeOfferings).toBe(1);
  expect(result.earnings).toEqual({ amount: 1250, currency: 'LKR' });
  expect(dashboardSnapshot(result, 'teacher')?.sessions).toMatchObject([
    { reference: 'lesson', classTitle: 'Second', durationMinutes: 60 },
  ]);
});

it('reads owned roster capacity and student names when public batch details are unavailable', async () => {
  const get = vi.fn((url: string) => {
    if (url === '/teacher/classes/class/batches') return of([{ id: 'batch', capacity: 12 }]);
    if (url === '/batches/batch') return throwError(() => ({ status: 404 }));
    if (url.startsWith('/teacher/batches/batch/students?')) return of({
      totalCount: 1,
      items: [{ studentId: 'student', displayName: 'Test Learner', status: 'Active' }],
    });
    throw new Error(`Unexpected API request ${url}`);
  });
  configure(get);
  const result = await firstValueFrom(TestBed.inject(TeacherRosterApiAdapter).readBatch('class', 'batch', null));
  expect(result.capacity).toBe(12);
  expect(result.availableSeats).toBeNull();
  expect(result.students).toEqual([
    { reference: 'student', displayName: 'Test Learner', enrollmentLabel: 'Active' },
  ]);
});
