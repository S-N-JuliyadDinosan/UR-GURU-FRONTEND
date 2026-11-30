import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it } from 'vitest';
import { InboxComponent } from './inbox.component';

it('reopens a saved preview reply for Admin communication and rejects student conversations', async () => {
  TestBed.configureTestingModule({ providers: [
    provideRouter([{ path: 'teacher/inbox', component: InboxComponent }, { path: 'away', children: [] }]),
    { provide: SessionService, useValue: { previewRole: () => 'teacher' } },
  ] });
  const adminUrl = '/teacher/inbox?conversation=admin';
  const harness = await RouterTestingHarness.create(adminUrl);
  const text = 'Inquiry regarding class verification.';
  harness.routeNativeElement!.querySelector('textarea')!.value = text;
  harness.routeNativeElement!.querySelector('form')!.requestSubmit();
  harness.detectChanges();
  expect(harness.routeNativeElement!.querySelector('[role=log]')!.textContent).toContain(text);

  // Verify direct student chat is blocked and falls through
  await harness.navigateByUrl('/teacher/inbox?conversation=kavitha');
  expect(harness.routeNativeElement!.textContent).toContain('Direct student-teacher messaging is prohibited');
  expect(harness.routeNativeElement!.textContent).not.toContain('Conversation with Kavitha S.');

  // Return to admin and verify reply persists
  await harness.navigateByUrl(adminUrl);
  expect(harness.routeNativeElement!.querySelector('[role=log]')!.textContent).toContain(text);

  // Return to thread list and verify only Admin is present
  await harness.navigateByUrl('/teacher/inbox');
  expect(harness.routeNativeElement!.textContent).toContain('Admin');
  expect(harness.routeNativeElement!.textContent).not.toContain('Kavitha S.');
  expect(harness.routeNativeElement!.textContent).not.toContain('Nimal P.');
});
