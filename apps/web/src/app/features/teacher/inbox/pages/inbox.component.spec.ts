import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it } from 'vitest';
import { InboxComponent } from './inbox.component';

it('reopens a saved preview reply only in its recipient conversation', async () => {
  TestBed.configureTestingModule({ providers: [
    provideRouter([{ path: 'teacher/inbox', component: InboxComponent }, { path: 'away', children: [] }]),
    { provide: SessionService, useValue: { previewRole: () => 'teacher' } },
  ] });
  const url = '/teacher/inbox?conversation=kavitha';
  const harness = await RouterTestingHarness.create(url);
  const text = 'We will cover quadratic equations.';
  harness.routeNativeElement!.querySelector('textarea')!.value = text;
  harness.routeNativeElement!.querySelector('form')!.requestSubmit();
  harness.detectChanges();
  expect(harness.routeNativeElement!.querySelector('[role=log]')!.textContent).toContain(text);
  await harness.navigateByUrl('/teacher/inbox?conversation=admin');
  expect(harness.routeNativeElement!.textContent).not.toContain(text);
  await harness.navigateByUrl('/away');
  await harness.navigateByUrl(url);
  expect(harness.routeNativeElement!.querySelector('[role=log]')!.textContent).toContain(text);
});
