import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { validCapacity } from './class-management.model';
/** Internal teacher-facing adapter models. Wire fields and endpoints remain unapproved. */
export interface RosterStudent {
  reference: string;
  displayName: string;
  enrollmentLabel: string;
}
export interface RosterSnapshot {
  ownerId: string;
  classReference: string;
  batchReference: string;
  capacity: number;
  enrolledCount: number | null;
  reservedCount: number | null;
  availableSeats: number | null;
  students: RosterStudent[];
  nextCursor: string | null;
}
export interface TeacherRosterPort {
  readBatch(
    classReference: string,
    batchReference: string,
    cursor: string | null,
  ): Observable<unknown>;
}
export const TEACHER_ROSTER_PORT = new InjectionToken<TeacherRosterPort | null>(
  'Approved authorized teacher roster adapter',
  { providedIn: 'root', factory: () => null },
);
export function rosterSnapshot(
  value: unknown,
  owner: string,
  classId: string,
  batchId: string,
  capacity: number,
): RosterSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as RosterSnapshot;
  const count = (n: unknown) =>
    n === null || (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0);
  if (
    v.ownerId !== owner ||
    v.classReference !== classId ||
    v.batchReference !== batchId ||
    !validCapacity(v.capacity) ||
    v.capacity !== capacity ||
    !count(v.enrolledCount) ||
    !count(v.reservedCount) ||
    !count(v.availableSeats) ||
    (v.availableSeats !== null && v.availableSeats > capacity) ||
    !(v.nextCursor === null || (typeof v.nextCursor === 'string' && !!v.nextCursor.trim())) ||
    !Array.isArray(v.students)
  )
    return null;
  const students: RosterStudent[] = [];
  for (const row of v.students) {
    if (
      !row ||
      !['reference', 'displayName', 'enrollmentLabel'].every(
        (k) =>
          typeof (row as unknown as Record<string, unknown>)[k] === 'string' &&
          !!(row as unknown as Record<string, string>)[k].trim(),
      ) ||
      row.reference.startsWith('local-')
    )
      return null;
    students.push({
      reference: row.reference,
      displayName: row.displayName,
      enrollmentLabel: row.enrollmentLabel,
    });
  }
  if (
    new Set(students.map((row) => row.reference)).size !== students.length ||
    (v.enrolledCount === 0 && students.length > 0)
  )
    return null;
  return {
    ownerId: owner,
    classReference: classId,
    batchReference: batchId,
    capacity,
    enrolledCount: v.enrolledCount,
    reservedCount: v.reservedCount,
    availableSeats: v.availableSeats,
    nextCursor: v.nextCursor,
    students,
  };
}
