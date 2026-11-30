import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { validLocalDate } from './teacher-account.model';
/** Internal adapter models only; no deployed endpoints, DTOs or join window are asserted. */
export interface LiveContext {
  ownerId: string;
  sessionReference: string;
  classReference: string;
  batchReference: string;
  version: string;
  title: string;
  classTitle: string;
  batchTitle: string;
  statusLabel: string;
  scheduledAt: string;
  duration: number | null;
  timezone: string;
  canJoin: boolean;
  canStart: boolean;
  canEnd: boolean;
  publish: { camera: boolean; microphone: boolean; screenShare: boolean };
}
export interface LiveGrant {
  ownerId: string;
  sessionReference: string;
  classReference: string;
  batchReference: string;
  contextVersion: string;
  providerUrl: string;
  accessToken: string;
  expiresAt: number;
  roomName: string;
  participantIdentity: string;
  publish: { camera: boolean; microphone: boolean; screenShare: boolean };
  labels: { identity: string; displayName: string; roleLabel: string | null }[];
}
export interface TeacherLivePort {
  readSession(reference: string): Observable<unknown>;
  authorize(reference: string, version: string, mode: 'start' | 'join'): Observable<unknown>;
  endSession(reference: string, version: string): Observable<unknown>;
}
export interface TeacherLiveConfig {
  production: boolean;
  allowedOrigins: readonly string[];
  demoAllowedOrigins: readonly string[];
  demoEnabled: boolean;
}
export const TEACHER_LIVE_CONFIG = new InjectionToken<TeacherLiveConfig>(
  'Approved Teacher LiveKit configuration',
  {
    providedIn: 'root',
    factory: () => ({
      production: environment.production,
      allowedOrigins: environment.livekitAllowedOrigins,
      demoAllowedOrigins: environment.livekitDemoAllowedOrigins,
      demoEnabled:
        !environment.production && environment.previewEnabled && environment.livekitDemoEnabled,
    }),
  },
);
export const TEACHER_LIVE_PORT = new InjectionToken<TeacherLivePort | null>(
  'Approved Teacher live-session adapter',
  { providedIn: 'root', factory: () => null },
);
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
export const serverId = (v: unknown): v is string => text(v) && !v.startsWith('local-');
export function providerUrl(
  value: unknown,
  origins: readonly string[],
  production: boolean,
): value is string {
  if (!text(value)) return false;
  try {
    const u = new URL(value);
    return (
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash &&
      origins.includes(u.origin) &&
      (u.protocol === 'wss:' ||
        (!production &&
          u.protocol === 'ws:' &&
          ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)))
    );
  } catch {
    return false;
  }
}
export function liveContext(value: unknown, owner: string, reference: string): LiveContext | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as LiveContext;
  if (
    v.ownerId !== owner ||
    v.sessionReference !== reference ||
    !['sessionReference', 'classReference', 'batchReference'].every((k) =>
      serverId((v as unknown as Record<string, unknown>)[k]),
    ) ||
    ![
      'version',
      'title',
      'classTitle',
      'batchTitle',
      'statusLabel',
      'scheduledAt',
      'timezone',
    ].every((k) => text((v as unknown as Record<string, unknown>)[k])) ||
    !validLocalDate(v.scheduledAt.slice(0, 10), v.scheduledAt.slice(11, 16)) ||
    !/(?:Z|[+-]\d{2}:\d{2})$/.test(v.scheduledAt) ||
    !Number.isFinite(Date.parse(v.scheduledAt)) ||
    !(v.duration === null || (Number.isFinite(v.duration) && v.duration > 0)) ||
    !['canJoin', 'canStart', 'canEnd'].every(
      (k) => typeof (v as unknown as Record<string, unknown>)[k] === 'boolean',
    ) ||
    !validPublish(v.publish)
  )
    return null;
  try {
    new Intl.DateTimeFormat('en', { timeZone: v.timezone }).format(0);
  } catch {
    return null;
  }
  return {
    ownerId: owner,
    sessionReference: reference,
    classReference: v.classReference,
    batchReference: v.batchReference,
    version: v.version,
    title: v.title,
    classTitle: v.classTitle,
    batchTitle: v.batchTitle,
    statusLabel: v.statusLabel,
    scheduledAt: v.scheduledAt,
    duration: v.duration,
    timezone: v.timezone,
    canJoin: v.canJoin,
    canStart: v.canStart,
    canEnd: v.canEnd,
    publish: { ...v.publish },
  };
}
function validPublish(v: unknown): v is LiveGrant['publish'] {
  return (
    !!v &&
    typeof v === 'object' &&
    ['camera', 'microphone', 'screenShare'].every(
      (k) => typeof (v as Record<string, unknown>)[k] === 'boolean',
    )
  );
}
export function liveGrant(
  value: unknown,
  context: LiveContext,
  now: number,
  config: TeacherLiveConfig,
): LiveGrant | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as LiveGrant;
  if (
    v.ownerId !== context.ownerId ||
    v.sessionReference !== context.sessionReference ||
    v.classReference !== context.classReference ||
    v.batchReference !== context.batchReference ||
    v.contextVersion !== context.version ||
    !providerUrl(v.providerUrl, config.allowedOrigins, config.production) ||
    !text(v.accessToken) ||
    /[\s\u0000-\u001f\u007f]/.test(v.accessToken) ||
    !Number.isFinite(v.expiresAt) ||
    v.expiresAt <= now ||
    !text(v.roomName) ||
    !text(v.participantIdentity) ||
    !validPublish(v.publish) ||
    (['camera', 'microphone', 'screenShare'] as const).some(
      (k) => v.publish[k] && !context.publish[k],
    ) ||
    !Array.isArray(v.labels) ||
    !v.labels.every(
      (row) =>
        row &&
        text(row.identity) &&
        text(row.displayName) &&
        (row.roleLabel === null || text(row.roleLabel)),
    ) ||
    new Set(v.labels.map((row) => row.identity)).size !== v.labels.length
  )
    return null;
  return {
    ownerId: v.ownerId,
    sessionReference: v.sessionReference,
    classReference: v.classReference,
    batchReference: v.batchReference,
    contextVersion: v.contextVersion,
    providerUrl: v.providerUrl,
    accessToken: v.accessToken,
    expiresAt: v.expiresAt,
    roomName: v.roomName,
    participantIdentity: v.participantIdentity,
    publish: { ...v.publish },
    labels: v.labels.map((row) => ({
      identity: row.identity,
      displayName: row.displayName,
      roleLabel: row.roleLabel,
    })),
  };
}
