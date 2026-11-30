import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionService, validTeacherSession } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Observable, Subscription, take } from 'rxjs';
import { TeacherClock } from './teacher-clock.service';
import {
  ProfileChanges,
  TEACHER_DASHBOARD_PORT,
  TEACHER_PROFILE_PORT,
  TeacherDashboardSnapshot,
  TeacherProfileSnapshot,
  dashboardSnapshot,
  profileSnapshot,
  upcomingLessons,
} from './teacher-account.model';

@Injectable({ providedIn: 'root' })
export class TeacherAccount {
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly settings = inject(APP_SETTINGS, { optional: true });
  private readonly profilePort = inject(TEACHER_PROFILE_PORT);
  private readonly dashboardPort = inject(TEACHER_DASHBOARD_PORT);
  readonly profileAvailable = !!this.profilePort;
  readonly dashboardAvailable = !!this.dashboardPort;
  readonly clock = inject(TeacherClock);
  readonly currentSession = computed(() => this.session.current?.() ?? null);
  readonly identity = computed(() =>
    validTeacherSession(this.currentSession()) ? this.currentSession()!.identity! : null,
  );
  readonly preview = computed(
    () =>
      !!this.settings &&
      !this.settings.production &&
      this.settings.previewEnabled &&
      !this.currentSession() &&
      this.session.previewRole() === 'teacher',
  );
  readonly canEditLocal = computed(() => !!this.identity() || this.preview());
  private readonly profileData = signal<TeacherProfileSnapshot | null>(null);
  private readonly dashboardData = signal<TeacherDashboardSnapshot | null>(null);
  private readonly profileOwner = signal<ReturnType<SessionService['current']>>(null);
  private readonly dashboardOwner = signal<ReturnType<SessionService['current']>>(null);
  readonly profile = computed(() =>
    this.identity() && this.profileOwner() === this.currentSession() ? this.profileData() : null,
  );
  readonly dashboard = computed(() =>
    this.identity() && this.dashboardOwner() === this.currentSession()
      ? this.dashboardData()
      : null,
  );
  readonly profileBusy = signal(false);
  readonly dashboardBusy = signal(false);
  readonly profileError = signal('');
  readonly dashboardError = signal('');
  readonly savedMessage = signal('');
  readonly upcoming = computed(() =>
    upcomingLessons(this.dashboard()?.sessions ?? [], this.clock.now()),
  );
  private profileRequest?: Subscription;
  private dashboardRequest?: Subscription;
  private generation = 0;
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    let previous = this.currentSession();
    effect(() => {
      const current = this.currentSession();
      if (current !== previous) {
        previous = current;
        untracked(() => this.clear());
      }
    });
  }
  private clear(): void {
    this.generation++;
    this.profileRequest?.unsubscribe();
    this.dashboardRequest?.unsubscribe();
    this.profileData.set(null);
    this.dashboardData.set(null);
    this.profileBusy.set(false);
    this.dashboardBusy.set(false);
    this.profileError.set('');
    this.dashboardError.set('');
    this.savedMessage.set('');
  }
  refreshProfile(): void {
    if (!this.profilePort || !this.identity() || this.profileBusy()) return;
    this.profileRequest = this.request('profile', () => this.profilePort!.readCurrent());
  }
  refreshDashboard(): void {
    if (!this.dashboardPort || !this.identity() || this.dashboardBusy()) return;
    this.dashboardRequest = this.request('dashboard', () => this.dashboardPort!.readCurrent());
  }
  canUpdate(changes: ProfileChanges): boolean {
    const profile = this.profile();
    return (
      !!this.profilePort &&
      !!profile?.canUpdate &&
      !this.profileBusy() &&
      Object.keys(changes).length > 0 &&
      Object.entries(changes).every(
        ([field, value]) =>
          ['displayName', 'bio'].includes(field) &&
          profile.editableFields.includes(field as keyof ProfileChanges) &&
          typeof value === 'string' &&
          (field !== 'displayName' || !!value.trim()),
      )
    );
  }
  updateProfile(changes: ProfileChanges): void {
    if (!this.canUpdate(changes)) return;
    const version = this.profile()!.version;
    const payload: ProfileChanges = {};
    if (changes.displayName !== undefined) payload.displayName = changes.displayName.trim();
    if (changes.bio !== undefined) payload.bio = changes.bio.trim();
    this.profileRequest = this.request(
      'profile',
      () => this.profilePort!.updateCurrent(version, payload),
      payload,
    );
  }
  private request(
    kind: 'profile' | 'dashboard',
    operation: () => Observable<unknown>,
    changes?: ProfileChanges,
  ): Subscription | undefined {
    const owner = this.currentSession()!,
      generation = this.generation;
    const busy = kind === 'profile' ? this.profileBusy : this.dashboardBusy;
    const error = kind === 'profile' ? this.profileError : this.dashboardError;
    const current = () =>
      !this.destroyRef.destroyed &&
      generation === this.generation &&
      this.currentSession() === owner &&
      !!this.identity();
    busy.set(true);
    error.set('');
    this.savedMessage.set('');
    if (kind === 'profile') this.profileData.set(null);
    else this.dashboardData.set(null);
    let responded = false;
    const fail = () => {
      busy.set(false);
      error.set(
        kind === 'profile'
          ? 'Profile response could not be confirmed. Retry when available.'
          : 'Dashboard data could not be confirmed. Retry when available.',
      );
    };
    try {
      return operation()
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            if (kind === 'profile') {
              const profile = profileSnapshot(value, owner.identity!.id);
              if (
                !profile ||
                (changes &&
                  Object.entries(changes).some(
                    ([key, value]) => profile[key as keyof ProfileChanges] !== value,
                  ))
              ) {
                fail();
                return;
              }
              this.profileOwner.set(owner);
              this.profileData.set(profile);
              if (changes) this.savedMessage.set('Profile changes confirmed by the server.');
            } else {
              const dashboard = dashboardSnapshot(value, owner.identity!.id);
              if (!dashboard) {
                fail();
                return;
              }
              this.dashboardOwner.set(owner);
              this.dashboardData.set(dashboard);
            }
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current()) {
              busy.set(false);
              if (!responded) fail();
            }
          },
        });
    } catch {
      if (current()) fail();
      return undefined;
    }
  }
}
