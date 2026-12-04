import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { expect, it } from 'vitest';
import { InboxComponent } from './inbox.component';
it('shows separate conversation channels and ignores arbitrary conversation parameters', async () => {
  TestBed.configureTestingModule({
    providers: [provideRouter([{ path: 'teacher/inbox', component: InboxComponent }])],
  });
  const harness = await RouterTestingHarness.create('/teacher/inbox?conversation=admin');
  for (const url of [
    '/teacher/inbox?conversation=admin',
    '/teacher/inbox?conversation=foreign-user',
    '/teacher/inbox',
  ]) {
    await harness.navigateByUrl(url);
    harness.detectChanges();
    const root = harness.routeNativeElement!;
    expect(root.querySelector('h1')?.textContent).toBe('Tutor Inbox');
    expect(root.querySelector('ur-teacher-support-center')).toBeNull();
    expect(root.querySelector('a')?.getAttribute('href')).toBe('/teacher/support');
    expect(root.querySelector('.inbox-conversation h2')?.textContent?.trim()).toBe(
      'Admin conversations',
    );
    expect(root.querySelector('[role=log], form')).toBeNull();
  }
  const root = harness.routeNativeElement!;
  root.querySelectorAll('button')[1].click();
  harness.detectChanges();
  expect(root.querySelector('.inbox-conversation h2')?.textContent?.trim()).toBe(
    'Student conversations',
  );
  expect(root.textContent).toContain('Direct messaging is currently unavailable.');
});
