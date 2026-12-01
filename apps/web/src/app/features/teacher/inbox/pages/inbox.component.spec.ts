import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it } from 'vitest';
import { InboxComponent } from './inbox.component';
it('retains the inbox route as controlled own-case support and ignores arbitrary conversation parameters', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/inbox', component: InboxComponent }]),
      { provide: SessionService, useValue: { current: () => null, previewRole: () => 'teacher' } },
    ],
  });
  const harness = await RouterTestingHarness.create('/teacher/inbox?conversation=admin');
  for (const url of [
    '/teacher/inbox?conversation=admin',
    '/teacher/inbox?conversation=foreign-user',
    '/teacher/inbox',
  ]) {
    await harness.navigateByUrl(url);
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('ur-teacher-support-center')).not.toBeNull();
    expect(harness.routeNativeElement!.querySelector('dialog[open]')).toBeNull();
    expect(harness.routeNativeElement!.querySelector('[role=log]')).toBeNull();
    expect(
      harness.routeNativeElement!.querySelector('.new-request')?.hasAttribute('disabled'),
    ).toBe(true);
    expect(harness.routeNativeElement!.textContent).not.toContain('Official communication channel');
  }
});
