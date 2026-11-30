import { InjectionToken } from '@angular/core';
import { Session } from '@ur/models/session';

/** Internal normalized adapter boundary, NOT a production DTO or cookie/refresh protocol. */
export interface TeacherSessionPort {
  restore(): Promise<Session | null>;
  refresh(current: Session): Promise<Session>;
  revoke(current: Session): Promise<void>;
}
export const TEACHER_SESSION_PORT = new InjectionToken<TeacherSessionPort | null>(
  'Approved teacher session adapter',
  { providedIn: 'root', factory: () => null },
);
