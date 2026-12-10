import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { LocalSchedule } from './class-management.model';
import { scheduleInstant, sameDayDuration } from './schedule-time';
/** Internal adapter/presentation concepts only, NOT deployed wire DTOs or status enums. */
export type ChangeAction = 'cancel' | 'reschedule';
export interface ChangeTarget {
  kind: 'class' | 'batch' | 'session';
  reference: string;
}
export type ChangeTiming = Pick<LocalSchedule, 'date' | 'time' | 'duration' | 'timezone'>;
export interface ChangeContext {
  ownerId: string;
  target: ChangeTarget;
  classReference: string;
  batchReference: string | null;
  version: string;
  scopeDescription: string;
  statusLabel: string;
  original: ChangeTiming | null;
  permissions: Record<ChangeAction, { allowed: boolean; reasonRequired: boolean }>;
  affectedEnrollmentCount: number | null;
  notificationGuidance: string | null;
  financialGuidance: string | null;
  notificationStatus: string | null;
}
export interface ChangeCommand {
  target: ChangeTarget;
  version: string;
  action: ChangeAction;
  reason: string;
  proposed: ChangeTiming | null;
}
export interface ChangeResult {
  ownerId: string;
  target: ChangeTarget;
  baseVersion: string;
  action: ChangeAction;
  outcome: 'confirmed' | 'rejected' | 'unconfirmed';
  current: ChangeContext | null;
}
export interface TeacherClassChangePort {
  readTarget(target: ChangeTarget): Observable<unknown>;
  execute(command: ChangeCommand): Observable<unknown>;
  reconcile(command: Pick<ChangeCommand, 'target' | 'version' | 'action'>): Observable<unknown>;
}
export const TEACHER_CLASS_CHANGE_PORT = new InjectionToken<TeacherClassChangePort | null>(
  'Approved teacher cancellation/rescheduling adapter',
  { providedIn: 'root', factory: () => null },
);
export const sameTarget = (a: ChangeTarget | null, b: ChangeTarget | null) =>
  !!a && !!b && a.kind === b.kind && a.reference === b.reference;
export const serverReference = (v: unknown): v is string =>
  typeof v === 'string' && !!v.trim() && !v.startsWith('local-');
export function validChangeTiming(v: unknown): v is ChangeTiming {
  if (!v || typeof v !== 'object') return false;
  const row = v as ChangeTiming;
  return (
    typeof row.date === 'string' &&
    typeof row.time === 'string' &&
    typeof row.timezone === 'string' &&
    scheduleInstant(row.date, row.time, row.timezone) !== null &&
    (row.duration === null ||
      (typeof row.duration === 'number' && Number.isFinite(row.duration) && row.duration > 0)) &&
    sameDayDuration(row.time, row.duration)
  );
}
export function changeContext(
  value: unknown,
  owner: string,
  target: ChangeTarget,
): ChangeContext | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as ChangeContext;
  if (
    !['class', 'batch', 'session'].includes(target.kind) ||
    v.ownerId !== owner ||
    !sameTarget(v.target, target) ||
    !serverReference(target.reference) ||
    !serverReference(v.classReference) ||
    !(v.batchReference === null || serverReference(v.batchReference)) ||
    (target.kind === 'class' &&
      (v.classReference !== target.reference || v.batchReference !== null)) ||
    (target.kind === 'batch' && v.batchReference !== target.reference) ||
    (target.kind === 'session' && v.batchReference === null) ||
    !['version', 'scopeDescription', 'statusLabel'].every(
      (k) =>
        typeof (v as unknown as Record<string, unknown>)[k] === 'string' &&
        !!(v as unknown as Record<string, string>)[k].trim(),
    ) ||
    !(v.original === null || validChangeTiming(v.original)) ||
    !(
      v.affectedEnrollmentCount === null ||
      (Number.isSafeInteger(v.affectedEnrollmentCount) && v.affectedEnrollmentCount >= 0)
    ) ||
    !['notificationGuidance', 'financialGuidance', 'notificationStatus'].every(
      (k) =>
        (v as unknown as Record<string, unknown>)[k] === null ||
        typeof (v as unknown as Record<string, unknown>)[k] === 'string',
    ) ||
    !v.permissions ||
    !(['cancel', 'reschedule'] as const).every(
      (action) =>
        v.permissions[action] &&
        typeof v.permissions[action].allowed === 'boolean' &&
        typeof v.permissions[action].reasonRequired === 'boolean',
    )
  )
    return null;
  return {
    ownerId: owner,
    target: { ...target },
    classReference: v.classReference,
    batchReference: v.batchReference,
    version: v.version,
    scopeDescription: v.scopeDescription,
    statusLabel: v.statusLabel,
    original: v.original
      ? {
          date: v.original.date,
          time: v.original.time,
          duration: v.original.duration,
          timezone: v.original.timezone,
        }
      : null,
    permissions: {
      cancel: {
        allowed: v.permissions.cancel.allowed,
        reasonRequired: v.permissions.cancel.reasonRequired,
      },
      reschedule: {
        allowed: v.permissions.reschedule.allowed,
        reasonRequired: v.permissions.reschedule.reasonRequired,
      },
    },
    affectedEnrollmentCount: v.affectedEnrollmentCount,
    notificationGuidance: v.notificationGuidance,
    financialGuidance: v.financialGuidance,
    notificationStatus: v.notificationStatus,
  };
}
