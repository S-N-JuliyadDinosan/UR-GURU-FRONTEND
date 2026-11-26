import { Injectable, effect, inject, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';

/** Tab-scoped frontend state. Never stores authentication secrets. */
@Injectable({ providedIn: 'root' })
export class TutorSessionState {
  readonly error = signal('');
  private readonly fields = new Map<string, WritableSignal<unknown>>();
  private readonly defaults = new Map<string, unknown>();
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        for (const [name, field] of this.fields)
          field.set(structuredClone(this.defaults.get(name)));
        try {
          for (const key of Object.keys(sessionStorage).filter((key) =>
            key.startsWith('ur-guru.tutor-state.'),
          ))
            sessionStorage.removeItem(key);
        } catch {
          /* Memory is cleared even when storage is unavailable. */
        }
      });
  }
  field<T>(name: string, fallback: T): WritableSignal<T> {
    const existing = this.fields.get(name);
    if (existing) return existing as WritableSignal<T>;
    let value = fallback;
    try {
      const saved = JSON.parse(sessionStorage.getItem('ur-guru.tutor-state.' + name) ?? 'null');
      if (
        saved !== null &&
        (Array.isArray(fallback) ? Array.isArray(saved) : typeof saved === typeof fallback)
      )
        value = saved;
    } catch {
      this.error.set('Some saved details could not be restored.');
    }
    const field = signal<T>(value);
    this.fields.set(name, field as WritableSignal<unknown>);
    this.defaults.set(name, structuredClone(fallback));
    effect(() => {
      const snapshot = field();
      try {
        sessionStorage.setItem('ur-guru.tutor-state.' + name, JSON.stringify(snapshot));
      } catch {
        this.error.set(
          'Browser storage is full or unavailable. Keep this tab open; recent changes are held in memory.',
        );
      }
    });
    return field;
  }
}
