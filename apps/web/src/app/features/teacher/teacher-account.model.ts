import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { teachingStreams } from './teaching-streams';

/** Normalized presentation boundaries only: NOT production DTOs or endpoint definitions. */
export interface ProfileChanges {
  displayName?: string;
  bio?: string;
}
export interface TeacherProfileSnapshot {
  ownerId: string;
  version: string;
  displayName: string;
  bio: string;
  phone: string;
  subjects: string[];
  media: string[];
  qualification: string;
  experience: string;
  editableFields: (keyof ProfileChanges)[];
  canUpdate: boolean;
}
export interface TeacherProfilePort {
  readCurrent(): Observable<unknown>;
  updateCurrent(version: string, changes: ProfileChanges): Observable<unknown>;
}
export interface ConfirmedLesson {
  reference: string;
  title: string;
  subject?: string;
  classTitle?: string;
  startsAt: string;
  timezone: string;
  durationMinutes: number;
  state: 'scheduled' | 'cancelled' | 'completed' | 'draft';
}
export interface TeacherDashboardSnapshot {
  ownerId: string;
  activeOfferings: number | null;
  enrolledStudents: number | null;
  earnings: { amount: number; currency: string } | null;
  sessions: ConfirmedLesson[] | null;
}
export interface TeacherDashboardPort {
  readCurrent(): Observable<unknown>;
}
export const TEACHER_PROFILE_PORT = new InjectionToken<TeacherProfilePort | null>(
  'Approved Teacher profile adapter',
  { providedIn: 'root', factory: () => null },
);
export const TEACHER_DASHBOARD_PORT = new InjectionToken<TeacherDashboardPort | null>(
  'Approved Teacher dashboard adapter',
  { providedIn: 'root', factory: () => null },
);
const subjects = [...new Set(teachingStreams.flatMap((s) => s.subjects))];
const uniqueCatalogue = (value: unknown, allowed: readonly string[]): value is string[] =>
  Array.isArray(value) &&
  value.every((v) => typeof v === 'string' && allowed.includes(v)) &&
  new Set(value).size === value.length;
export function profileSnapshot(value: unknown, owner: string): TeacherProfileSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as TeacherProfileSnapshot;
  if (
    v.ownerId !== owner ||
    typeof v.version !== 'string' ||
    !v.version.trim() ||
    !['displayName', 'bio', 'phone', 'qualification', 'experience'].every(
      (k) => typeof (v as unknown as Record<string, unknown>)[k] === 'string',
    ) ||
    !v.displayName.trim() ||
    typeof v.canUpdate !== 'boolean' ||
    !uniqueCatalogue(v.subjects, subjects) ||
    !uniqueCatalogue(v.media, ['Tamil', 'English', 'Sinhala']) ||
    !uniqueCatalogue(v.editableFields, ['displayName', 'bio'])
  )
    return null;
  // Whitelist public presentation fields; never copy NIC, role, tokens, document keys or approval flags.
  return {
    ownerId: owner,
    version: v.version,
    displayName: v.displayName,
    bio: v.bio,
    phone: v.phone,
    subjects: [...v.subjects],
    media: [...v.media],
    qualification: v.qualification,
    experience: v.experience,
    editableFields: [...v.editableFields],
    canUpdate: v.canUpdate,
  };
}
export function validLocalDate(date: string, time: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
  const [year, month, day] = date.split('-').map(Number);
  const actual = new Date(Date.UTC(year, month - 1, day));
  return (
    actual.getUTCFullYear() === year &&
    actual.getUTCMonth() === month - 1 &&
    actual.getUTCDate() === day
  );
}
export function validLesson(value: unknown): value is ConfirmedLesson {
  if (!value || typeof value !== 'object') return false;
  const v = value as ConfirmedLesson;
  if (
    !['reference', 'title', 'startsAt', 'timezone'].every(
      (k) => typeof (v as unknown as Record<string, unknown>)[k] === 'string',
    ) ||
    !v.reference.trim() ||
    !v.title.trim() ||
    !(typeof v.classTitle === 'string' && v.classTitle.trim() ||
      typeof v.subject === 'string' && subjects.includes(v.subject)) ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::[0-5]\d(?:\.\d{1,7})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      v.startsAt,
    ) ||
    !validLocalDate(v.startsAt.slice(0, 10), v.startsAt.slice(11, 16)) ||
    !Number.isFinite(Date.parse(v.startsAt)) ||
    !Number.isFinite(v.durationMinutes) ||
    v.durationMinutes <= 0 ||
    !['scheduled', 'cancelled', 'completed', 'draft'].includes(v.state)
  )
    return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: v.timezone }).format(0);
    return !!v.timezone;
  } catch {
    return false;
  }
}
export function dashboardSnapshot(value: unknown, owner: string): TeacherDashboardSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as TeacherDashboardSnapshot;
  const count = (n: unknown) => n === null || (Number.isSafeInteger(n) && Number(n) >= 0);
  if (
    v.ownerId !== owner ||
    !count(v.activeOfferings) ||
    !count(v.enrolledStudents) ||
    !(
      v.earnings === null ||
      (v.earnings &&
        Number.isFinite(v.earnings.amount) &&
        v.earnings.amount >= 0 &&
        /^[A-Z]{3}$/.test(v.earnings.currency))
    ) ||
    !(
      v.sessions === null ||
      (Array.isArray(v.sessions) &&
        v.sessions.every(validLesson) &&
        new Set(v.sessions.map((s) => s.reference)).size === v.sessions.length)
    )
  )
    return null;
  return {
    ownerId: owner,
    activeOfferings: v.activeOfferings,
    enrolledStudents: v.enrolledStudents,
    earnings: v.earnings ? { amount: v.earnings.amount, currency: v.earnings.currency } : null,
    sessions:
      v.sessions?.map((s) => ({
        reference: s.reference,
        title: s.title,
        ...(s.subject !== undefined ? { subject: s.subject } : {}),
        ...(s.classTitle !== undefined ? { classTitle: s.classTitle } : {}),
        startsAt: s.startsAt,
        timezone: s.timezone,
        durationMinutes: s.durationMinutes,
        state: s.state,
      })) ?? null,
  };
}
export function upcomingLessons(
  sessions: readonly ConfirmedLesson[],
  now: number,
): ConfirmedLesson[] {
  return sessions
    .filter((s) => validLesson(s) && s.state === 'scheduled' && Date.parse(s.startsAt) > now)
    .slice()
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}
