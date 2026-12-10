import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { teachingStreams } from './teaching-streams';
import { validLocalDate } from './teacher-account.model';

export const AL_CLASS_GRADES: readonly string[] = ['Grade 12', 'Grade 13'];

export interface ClassFields {
  proposedHourlyRate?: number;
  title: string;
  grade: string;
  stream: string;
  subject: string;
  medium: string;
  description: string;
  capacity: number;
}
export interface LocalOffering extends ClassFields {
  localId: string;
  serverReference?: string;
  ownerKey: string;
  revision: number;
  provenance: 'local-draft';
  resourceId: string;
}
export interface LocalSchedule {
  localId: string;
  batchId: string;
  date: string;
  time: string;
  duration: number | null;
  timezone: string | null;
}
export interface BatchFields {
  name: string;
  capacity: number;
  date: string;
  time: string;
  duration: number | null;
  timezone: string | null;
}
export interface LocalBatch {
  localId: string;
  serverReference?: string;
  parentId: string;
  ownerKey: string;
  revision: number;
  provenance: 'local-draft';
  name: string;
  capacity: number;
  schedule: LocalSchedule;
  scheduleDiscarded?: boolean;
  schedules?: LocalSchedule[];
}
export interface ClassDraftBundle {
  ownerKey: string;
  offerings: LocalOffering[];
  batches: LocalBatch[];
  migrations: string[];
}
export const emptyClassBundle = (): ClassDraftBundle => ({
  ownerKey: '',
  offerings: [],
  batches: [],
  migrations: [],
});
export function validCapacity(value: unknown): boolean {
  if (
    (typeof value !== 'string' && typeof value !== 'number') ||
    (typeof value === 'string' && !value.trim())
  )
    return false;
  const n = Number(value);
  return Number.isFinite(n) && Number.isInteger(n) && n >= 1 && n <= 20;
}
export function validClass(value: unknown): value is ClassFields {
  if (!value || typeof value !== 'object') return false;
  const v = value as ClassFields;
  return (
    ['title', 'grade', 'stream', 'subject', 'medium', 'description'].every(
      (k) => typeof (v as unknown as Record<string, unknown>)[k] === 'string',
    ) &&
    !!v.title.trim() &&
    !!v.description.trim() &&
    AL_CLASS_GRADES.includes(v.grade) &&
    !!teachingStreams.find((s) => s.name === v.stream && s.subjects.includes(v.subject)) &&
    ['Tamil', 'English', 'Sinhala'].includes(v.medium) &&
    validCapacity(v.capacity) &&
    (v.proposedHourlyRate === undefined ||
      (Number.isInteger(v.proposedHourlyRate) && v.proposedHourlyRate >= 100 && v.proposedHourlyRate <= 500))
  );
}
export function validBatchFields(value: BatchFields): boolean {
  if (
    !value ||
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    !validCapacity(value.capacity) ||
    typeof value.date !== 'string' ||
    typeof value.time !== 'string' ||
    !validLocalDate(value.date, value.time) ||
    !(value.duration === null || (Number.isFinite(value.duration) && Number(value.duration) > 0))
  )
    return false;
  if (value.timezone === null) return true;
  try {
    if (typeof value.timezone !== 'string' || !value.timezone) return false;
    new Intl.DateTimeFormat('en', { timeZone: value.timezone }).format(0);
    return true;
  } catch {
    return false;
  }
}
export const localId = (kind: 'class' | 'batch' | 'schedule') =>
  `local-${kind}-${crypto.randomUUID()}`;
const isId = (value: unknown, kind: string): value is string =>
  typeof value === 'string' && new RegExp(`^local-${kind}-[a-f0-9-]{36}$`, 'i').test(value);
/** Browser data is private draft content, never authentication/approval/server identity. */
export function classBundle(value: unknown, ownerKey: string): ClassDraftBundle | null {
  if (!value || typeof value !== 'object' || !ownerKey) return null;
  const v = value as ClassDraftBundle;
  if (
    v.ownerKey !== ownerKey ||
    !Array.isArray(v.offerings) ||
    !Array.isArray(v.batches) ||
    !Array.isArray(v.migrations) ||
    !v.migrations.every((x) => typeof x === 'string')
  )
    return null;
  if (
    !v.offerings.every(
      (o) =>
        validClass(o) &&
        o.ownerKey === ownerKey &&
        o.provenance === 'local-draft' &&
        isId(o.localId, 'class') &&
        (o.serverReference === undefined ||
          (typeof o.serverReference === 'string' && !!o.serverReference.trim())) &&
        Number.isSafeInteger(o.revision) &&
        o.revision > 0 &&
        typeof o.resourceId === 'string',
    ) ||
    new Set(v.offerings.map((o) => o.localId)).size !== v.offerings.length
  )
    return null;
  if (
    !v.batches.every(
      (b) =>
        b &&
        b.ownerKey === ownerKey &&
        b.provenance === 'local-draft' &&
        isId(b.localId, 'batch') &&
        (b.serverReference === undefined ||
          (typeof b.serverReference === 'string' && !!b.serverReference.trim())) &&
        Number.isSafeInteger(b.revision) &&
        b.revision > 0 &&
        v.offerings.some((o) => o.localId === b.parentId) &&
        b.schedule &&
        isId(b.schedule.localId, 'schedule') &&
        b.schedule.batchId === b.localId &&
        validBatchFields({
          name: b.name,
          capacity: b.capacity,
          date: b.schedule.date,
          time: b.schedule.time,
          duration: b.schedule.duration,
          timezone: b.schedule.timezone,
        }),
    ) ||
    new Set(v.batches.map((b) => b.localId)).size !== v.batches.length ||
    new Set(v.batches.map((b) => b.schedule.localId)).size !== v.batches.length
  )
    return null;
  if (v.batches.some((b) => b.schedules !== undefined && !Array.isArray(b.schedules))) return null;
  const allSchedules = v.batches.flatMap((b) => [b.schedule, ...(b.schedules ?? [])]);
  if (
    v.batches.some(
      (b) =>
        (b.scheduleDiscarded !== undefined && typeof b.scheduleDiscarded !== 'boolean') ||
        !(b.schedules ?? []).every(
          (row) =>
            row &&
            isId(row.localId, 'schedule') &&
            row.batchId === b.localId &&
            validBatchFields({ ...row, name: b.name, capacity: b.capacity }),
        ),
    ) ||
    new Set(allSchedules.map((row) => row.localId)).size !== allSchedules.length
  )
    return null;
  return {
    ownerKey,
    offerings: v.offerings.map((o) => ({
      localId: o.localId,
      ...(o.serverReference ? { serverReference: o.serverReference } : {}),
      ownerKey,
      revision: o.revision,
      provenance: 'local-draft',
      resourceId: o.resourceId,
      title: o.title,
      grade: o.grade,
      stream: o.stream,
      subject: o.subject,
      medium: o.medium,
      description: o.description,
      capacity: Number(o.capacity),
      proposedHourlyRate: o.proposedHourlyRate,
    })),
    batches: v.batches.map((b) => ({
      localId: b.localId,
      ...(b.serverReference ? { serverReference: b.serverReference } : {}),
      parentId: b.parentId,
      ownerKey,
      revision: b.revision,
      provenance: 'local-draft',
      name: b.name,
      capacity: Number(b.capacity),
      scheduleDiscarded: b.scheduleDiscarded ?? false,
      schedules: (b.schedules ?? []).map((row) => ({
        localId: row.localId,
        batchId: b.localId,
        date: row.date,
        time: row.time,
        duration: row.duration,
        timezone: row.timezone,
      })),
      schedule: {
        localId: b.schedule.localId,
        batchId: b.localId,
        date: b.schedule.date,
        time: b.schedule.time,
        duration: b.schedule.duration,
        timezone: b.schedule.timezone,
      },
    })),
    migrations: [...v.migrations],
  };
}
/** Internal read presentation contract only; no production status enums/endpoints are asserted. */
export interface ConfirmedClass {
  proposedHourlyRate?: number;
  ownerId: string;
  serverReference: string;
  version: string;
  title: string;
  statusLabel: string;
  pricingText: string | null;
  batches: {
    serverReference: string;
    parentReference: string;
    name: string;
    capacity: number;
    availableSeats: number | null;
    status?: string;
    startsOn?: string;
    endsOn?: string;
  }[];
}
export interface TeacherClassReadPort {
  readCurrent(): Observable<unknown>;
}
/** Future writes require approved field/id/version/idempotency mappings; there is NO runtime write adapter. */
export interface TeacherClassMutationPort {
  createOffering(fields: ClassFields): Observable<unknown>;
  updateOffering(reference: string, version: string, fields: ClassFields): Observable<unknown>;
  createBatch(parentReference: string, fields: BatchFields): Observable<unknown>;
  updateBatch(reference: string, version: string, fields: BatchFields): Observable<unknown>;
}
export const TEACHER_CLASS_READ_PORT = new InjectionToken<TeacherClassReadPort | null>(
  'Approved teacher class read adapter',
  { providedIn: 'root', factory: () => null },
);
export function confirmedClasses(value: unknown, owner: string): ConfirmedClass[] | null {
  if (!Array.isArray(value)) return null;
  const rows: ConfirmedClass[] = [];
  const batchIds = new Set<string>();
  for (const v of value as ConfirmedClass[]) {
    if (
      !v ||
      v.ownerId !== owner ||
      !['serverReference', 'version', 'title', 'statusLabel'].every(
        (k) => typeof (v as unknown as Record<string, unknown>)[k] === 'string',
      ) ||
      !v.serverReference.trim() ||
      !v.version.trim() ||
      !v.title.trim() ||
      v.serverReference.startsWith('local-') ||
      !(v.pricingText === null || typeof v.pricingText === 'string') ||
      !Array.isArray(v.batches)
    )
      return null;
    const batches: ConfirmedClass['batches'] = [];
    for (const b of v.batches) {
      if (
        !b ||
        typeof b.serverReference !== 'string' ||
        !b.serverReference.trim() ||
        b.serverReference.startsWith('local-') ||
        batchIds.has(b.serverReference) ||
        b.parentReference !== v.serverReference ||
        typeof b.name !== 'string' ||
        !b.name.trim() ||
        !validCapacity(b.capacity) ||
        !(
          b.availableSeats === null ||
          (Number.isInteger(b.availableSeats) &&
            b.availableSeats >= 0 &&
            b.availableSeats <= b.capacity)
        )
      )
        return null;
      batchIds.add(b.serverReference);
      batches.push({
        serverReference: b.serverReference,
        parentReference: b.parentReference,
        name: b.name,
        capacity: b.capacity,
        availableSeats: b.availableSeats,
        status: typeof b.status === 'string' ? b.status : undefined,
        startsOn: typeof b.startsOn === 'string' ? b.startsOn : undefined,
        endsOn: typeof b.endsOn === 'string' ? b.endsOn : undefined,
      });
    }
    rows.push({
      ownerId: owner,
      serverReference: v.serverReference,
      version: v.version,
      title: v.title,
      statusLabel: v.statusLabel,
      pricingText: v.pricingText,
      proposedHourlyRate: v.proposedHourlyRate,
      batches,
    });
  }
  return new Set(rows.map((r) => r.serverReference)).size === rows.length ? rows : null;
}

export const batchSchedules = (batch: LocalBatch): LocalSchedule[] => [
  ...(batch.scheduleDiscarded ? [] : [batch.schedule]),
  ...(batch.schedules ?? []),
];
