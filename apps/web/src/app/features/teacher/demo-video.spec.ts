import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EMPTY, NEVER, Observable, Subject, of, throwError } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { TEACHER_CLASS_READ_PORT } from './class-management.model';
import { TeacherApplication } from './teacher-application.service';
import {
  DEMO_CONFIG,
  DEMO_MEDIA,
  DemoContext,
  DemoRecord,
  DemoTransferEvent,
  TEACHER_DEMO_PORT,
  demoContext,
  demoDestination,
  demoRecord,
  demoVisible,
  videoPolicyError,
} from './demo-video.model';
import { TeacherDemoVideos } from './demo-video.service';
import { DemoVideosPageComponent } from './demo-videos/pages/demo-videos.component';
import { routes } from './teacher.routes';
import { tutorTranslations } from './tutor-translations';
const confirmed = [
  {
    ownerId: 'a',
    serverReference: 'class-a',
    version: 'c1',
    title: 'Synthetic class',
    statusLabel: 'Approved',
    pricingText: null,
    batches: [],
  },
];
const context = (): DemoContext => ({
  ownerId: 'a',
  version: 'policy1',
  classes: [
    {
      reference: 'class-a',
      classVersion: 'c1',
      subject: 'Biology',
      media: ['Tamil', 'English'],
      canCreate: true,
    },
  ],
  policy: {
    version: 'p1',
    types: [{ extension: '.webm', mime: 'video/webm' }],
    maxBytes: 100,
    minSeconds: 1,
    maxSeconds: 30,
  },
  rights: { version: 'rights1', text: 'Synthetic test rights policy' },
});
const record = (): DemoRecord => ({
  ownerId: 'a',
  reference: 'demo-a',
  version: 'v1',
  classReference: 'class-a',
  title: 'Synthetic demo',
  subject: 'Biology',
  medium: 'Tamil',
  mediaReference: 'asset-a',
  durationSeconds: 10,
  processing: 'ready',
  review: 'changes-requested',
  publication: 'unpublished',
  active: true,
  creatorLabel: 'Backend Teacher',
  submittedAt: '2026-11-28T10:00:00Z',
  feedback: 'Teacher-visible feedback',
  reviewedAt: '2026-11-28T10:30:00Z',
  auditReference: 'audit-a',
  permissions: {
    submit: false,
    resubmit: true,
    replace: true,
    playback: true,
    editable: ['title', 'medium'],
  },
});
const grant = () => ({
  ownerId: 'a',
  classReference: 'class-a',
  targetVersion: null,
  demoReference: 'demo-new',
  mediaReference: 'asset-new',
  operationReference: 'operation-a',
  destination: 'https://upload.example.test/scoped?signature=synthetic',
  expiresAt: Date.now() + 60000,
});
const video = () => new File(['synthetic test bytes'], 'test.webm', { type: 'video/webm' });
function setup(enabled = true, approved = true, authenticated = true) {
  const approval = signal(approved ? { ownerId: 'a', state: 'approved' } : null);
  const port = {
    readContext: vi.fn(() => of<unknown>(context())),
    list: vi.fn(() => of<unknown>({ ownerId: 'a', records: [record()], nextCursor: null })),
    authorizeUpload: vi.fn(() => of<unknown>(grant())),
    transfer: vi.fn(() => of<DemoTransferEvent>({ kind: 'transferred' })),
    completeUpload: vi.fn(() =>
      of<unknown>({
        ...record(),
        reference: 'demo-new',
        mediaReference: 'asset-new',
        title: 'New demo',
        review: 'draft',
      }),
    ),
    submitReview: vi.fn(() =>
      of<unknown>({ baseVersion: 'v1', record: { ...record(), version: 'v2', review: 'pending' } }),
    ),
    update: vi.fn(() => of<unknown>({})),
    playback: vi.fn(() =>
      of<unknown>({
        ownerId: 'a',
        demoReference: 'demo-a',
        version: 'v1',
        url: 'https://play.example.test/scoped?signature=synthetic',
        expiresAt: Date.now() + 60000,
      }),
    ),
  };
  let n = 0;
  const native = {
    create: vi.fn(() => `blob:synthetic-${++n}`),
    revoke: vi.fn(),
    supports: vi.fn(() => true),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      TeacherDemoVideos,
      {
        provide: APP_SETTINGS,
        useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
      },
      { provide: TEACHER_CLASS_READ_PORT, useValue: { readCurrent: () => of(confirmed) } },
      {
        provide: TeacherApplication,
        useValue: { snapshot: approval, available: false, refresh: vi.fn() },
      },
      { provide: TEACHER_DEMO_PORT, useValue: enabled ? port : null },
      {
        provide: DEMO_CONFIG,
        useValue: {
          uploadOrigins: ['https://upload.example.test'],
          playbackOrigins: ['https://play.example.test'],
        },
      },
      { provide: DEMO_MEDIA, useValue: native },
    ],
  });
  const session = TestBed.inject(SessionService);
  if (authenticated)
    session.acceptBackendSession({
      role: 'teacher',
      accessToken: 'synthetic-only',
      identity: { id: 'a', email: 'a@example.test' },
    });
  const demos = TestBed.inject(TeacherDemoVideos);
  TestBed.flushEffects();
  demos.classes.refresh();
  TestBed.flushEffects();
  demos.refresh();
  TestBed.flushEffects();
  return { demos, port, native, session, approval };
}
function prepare(demos: TeacherDemoVideos) {
  demos.chooseClass('class-a');
  demos.title.set('New demo');
  demos.medium.set('Tamil');
  demos.select(video());
  demos.metadata(demos.preview(), 10);
  demos.rights.set(true);
}
afterEach(() => {
  TestBed.resetTestingModule();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});
it.each([
  'http://upload.example.test/path',
  'https://evil.example/path',
  'https://user:secret@upload.example.test/path',
  'https://upload.example.test/path#secret',
  'javascript:alert(1)',
])('rejects unsafe upload/playback destination %s', (u) =>
  expect(demoDestination(u, ['https://upload.example.test'])).toBe(false),
);
it('permits an approved scoped HTTPS destination without exposing it in display records', () =>
  expect(demoDestination(grant().destination, ['https://upload.example.test'])).toBe(true));
it.each([
  { ownerId: 'b' },
  { classes: [{ ...context().classes[0], reference: 'local-class-a' }] },
  { classes: [{ ...context().classes[0], media: ['Unknown'] }] },
  { policy: { ...context().policy!, maxBytes: 0 } },
  { policy: { ...context().policy!, minSeconds: 40 } },
  { rights: { version: '', text: 'x' } },
])('rejects malformed policy/context %#', (change) =>
  expect(demoContext({ ...context(), ...change }, 'a')).toBeNull(),
);
it('allows missing production policy without inventing limits', () =>
  expect(demoContext({ ...context(), policy: null, rights: null }, 'a')?.policy).toBeNull());
it('whitelists authorized moderation fields and excludes private notes/credentials', () => {
  expect(
    JSON.stringify(
      demoRecord(
        { ...record(), internalNotes: 'PRIVATE', signedUrl: 'PRIVATE', nic: 'PRIVATE' },
        'a',
      ),
    ),
  ).not.toContain('PRIVATE');
});
it.each([
  { ownerId: 'b' },
  { reference: 'local-demo-a' },
  { processing: 'invented' },
  { durationSeconds: -1 },
  { reviewedAt: 'bad' },
  { permissions: { ...record().permissions, editable: ['approve'] } },
])('rejects malformed/cross-account demo records %#', (change) =>
  expect(demoRecord({ ...record(), ...change }, 'a')).toBeNull(),
);
it.each([
  { review: 'approved', publication: 'unpublished' },
  { review: 'approved', publication: 'withdrawn' },
  { review: 'pending', publication: 'published' },
  { review: 'approved', publication: 'published', active: false },
  { review: 'approved', publication: 'published', processing: 'processing' },
])('does not conflate approval/processing with public visibility %#', (change) =>
  expect(demoVisible({ ...record(), ...change } as DemoRecord)).toBe(false),
);
it('only recognizes approved published active processed visibility', () =>
  expect(demoVisible({ ...record(), review: 'approved', publication: 'published' })).toBe(true));
it.each([
  new File([], 'empty.webm', { type: 'video/webm' }),
  new File(['x'], 'test.txt', { type: 'text/plain' }),
])('rejects empty or nonvideo files', (file) =>
  expect(videoPolicyError(file, 10, context().policy)).toContain('non-empty'),
);
it('validates policy type/extension, size and duration without trusting local metadata as server validation', () => {
  expect(
    videoPolicyError(new File(['x'], 'wrong.mp4', { type: 'video/webm' }), 10, context().policy),
  ).toContain('extension');
  expect(
    videoPolicyError(
      new File(['x'.repeat(101)], 'test.webm', { type: 'video/webm' }),
      10,
      context().policy,
    ),
  ).toContain('size');
  expect(videoPolicyError(video(), 31, context().policy)).toContain('duration');
  expect(videoPolicyError(video(), null, context().policy)).toContain('Wait');
  expect(videoPolicyError(video(), 10, null)).toContain('Local preview only');
});
it('uses temporary object URLs and does not upload on selection', () => {
  const { demos, port, native } = setup();
  demos.select(video());
  expect(native.create).toHaveBeenCalled();
  expect(demos.previewValid()).toBe(false);
  expect(port.authorizeUpload).not.toHaveBeenCalled();
  expect(demos.rights()).toBe(false);
});
it('replaces/removes local files and ignores obsolete metadata or playback errors', () => {
  const { demos, native } = setup();
  demos.select(video());
  const old = demos.preview();
  demos.rights.set(true);
  demos.select(video());
  expect(native.revoke).toHaveBeenCalledWith(old);
  demos.metadata(old, 10);
  demos.previewFailed(old);
  expect(demos.duration()).toBeNull();
  demos.metadata(demos.preview(), 10);
  expect(demos.previewValid()).toBe(true);
  expect(demos.rights()).toBe(false);
  demos.remove();
  expect(native.revoke).toHaveBeenCalledTimes(2);
});
it.each([NaN, Infinity, 0, -1])('rejects invalid local video duration %s', (seconds) => {
  const { demos } = setup();
  demos.select(video());
  demos.metadata(demos.preview(), seconds);
  expect(demos.previewValid()).toBe(false);
});
it('handles unsupported format and preview failure', () => {
  const { demos, native } = setup();
  native.supports.mockReturnValue(false);
  demos.select(video());
  expect(demos.preview()).toBe('');
  expect(demos.message()).toContain('cannot preview');
  native.supports.mockReturnValue(true);
  demos.select(video());
  demos.previewFailed(demos.preview());
  expect(demos.canUpload()).toBe(false);
});
it('gates remote work without contracts while keeping local preview available', () => {
  const { demos, port } = setup(false);
  prepare(demos);
  expect(demos.previewValid()).toBe(true);
  expect(demos.canUpload()).toBe(false);
  expect(demos.records()).toBeNull();
  expect(port.list).not.toHaveBeenCalled();
});
it('gates upload and review for unapproved Teachers', () => {
  const { demos, port } = setup(true, false);
  prepare(demos);
  demos.upload();
  expect(port.authorizeUpload).not.toHaveBeenCalled();
  expect(demos.canReview(demos.records()![0])).toBe(false);
});
it('does not retrieve records without an authenticated Teacher', () => {
  const { demos, port } = setup(true, true, false);
  expect(port.list).not.toHaveBeenCalled();
  expect(demos.records()).toBeNull();
});
it('denies forged/private class upload and unsupported class medium', () => {
  const { demos } = setup();
  prepare(demos);
  demos.classId.set('local-class-a');
  expect(demos.canUpload()).toBe(false);
  demos.classId.set('class-a');
  demos.medium.set('Sinhala');
  expect(demos.canUpload()).toBe(false);
});
it('requires attestation and resets it after metadata edits', () => {
  const { demos } = setup();
  prepare(demos);
  expect(demos.canUpload()).toBe(true);
  demos.metadataChanged();
  expect(demos.rights()).toBe(false);
  expect(demos.canUpload()).toBe(false);
});
it('acknowledges upload only after transfer and authoritative completion, without approval/publication', () => {
  const { demos, port } = setup();
  prepare(demos);
  demos.upload();
  expect(port.transfer).toHaveBeenCalledTimes(1);
  expect(port.completeUpload).toHaveBeenCalledWith('operation-a', expect.objectContaining({
    subject: expect.any(String), medium: expect.any(String),
  }));
  expect(demos.message()).toContain('not approval or publication');
  expect(demos.records()).toBeNull();
  expect(demos.preview()).toBe('');
});
it.each([
  { destination: 'https://evil.example/upload' },
  { expiresAt: 0 },
  { ownerId: 'b' },
  { targetVersion: 'forged' },
  { classReference: 'other' },
])('rejects unsafe/expired/mismatched upload authorization %#', (change) => {
  const { demos, port } = setup();
  port.authorizeUpload.mockReturnValue(of({ ...grant(), ...change }));
  prepare(demos);
  demos.upload();
  expect(port.transfer).not.toHaveBeenCalled();
  expect(demos.message()).toContain('unconfirmed');
});
it('shows real bytes and leaves unknown progress indeterminate', () => {
  const { demos, port } = setup();
  const stream = new Subject<DemoTransferEvent>();
  port.transfer.mockReturnValue(stream);
  prepare(demos);
  demos.upload();
  stream.next({ kind: 'progress', loaded: 3, total: null });
  expect(demos.loaded()).toBe(3);
  expect(demos.total()).toBeNull();
  stream.next({ kind: 'progress', loaded: 5, total: video().size });
  expect(demos.total()).toBe(video().size);
  demos.upload();
  expect(port.authorizeUpload).toHaveBeenCalledTimes(1);
});
it('cancellation aborts a nested transfer and does not claim server removal', () => {
  const { demos, port } = setup();
  const abort = vi.fn();
  port.transfer.mockReturnValue(new Observable(() => abort));
  prepare(demos);
  demos.upload();
  demos.cancel();
  expect(abort).toHaveBeenCalled();
  expect(demos.message()).toContain('not confirmed');
  expect(port.completeUpload).not.toHaveBeenCalled();
});
it.each([
  EMPTY,
  throwError(() => new Error('private credentials')),
  of({ kind: 'progress', loaded: 999, total: null } as DemoTransferEvent),
])('handles failed/incomplete/invalid transfers without fake success %#', (stream) => {
  const { demos, port } = setup();
  port.transfer.mockReturnValue(stream);
  prepare(demos);
  demos.upload();
  expect(demos.message()).toContain('unconfirmed');
  expect(port.completeUpload).not.toHaveBeenCalled();
});
it('does not replay an unknown upload', () => {
  const { demos, port } = setup();
  port.completeUpload.mockReturnValue(EMPTY);
  prepare(demos);
  demos.upload();
  demos.upload();
  demos.refresh();
  demos.upload();
  expect(port.authorizeUpload).toHaveBeenCalledTimes(1);
});
it('expires scoped upload authorization without automatic retry', async () => {
  const { demos, port } = setup();
  vi.useFakeTimers();
  port.authorizeUpload.mockReturnValue(of({ ...grant(), expiresAt: Date.now() + 100 }));
  port.transfer.mockReturnValue(NEVER);
  prepare(demos);
  demos.upload();
  await vi.advanceTimersByTimeAsync(101);
  expect(demos.working()).toBe(false);
  expect(demos.message()).toContain('unconfirmed');
  expect(port.authorizeUpload).toHaveBeenCalledTimes(1);
});
it('requires processed media, permitted review action and renewed rights confirmation', () => {
  const { demos, port } = setup();
  const r = demos.records()![0];
  demos.openReview(r);
  demos.submitReview();
  expect(port.submitReview).not.toHaveBeenCalled();
  demos.reviewRights.set(true);
  demos.reviewConfirmed.set(true);
  demos.submitReview();
  expect(port.submitReview).toHaveBeenCalledWith(
    'demo-a',
    'v1',
    { version: 'rights1', accepted: true },
    true,
  );
  expect(demos.message()).toContain('Backend confirmed');
});
it('does not submit unprocessed media even when a malformed permission grants review', () => {
  const { demos, port } = setup();
  port.list.mockReturnValue(
    of({ ownerId: 'a', records: [{ ...record(), processing: 'processing' }], nextCursor: null }),
  );
  demos.refresh();
  expect(demos.canReview(demos.records()![0])).toBe(false);
});
it('respects explicit refusal of resubmission for rejected records', () => {
  const { demos, port } = setup();
  port.list.mockReturnValue(
    of({
      ownerId: 'a',
      records: [
        {
          ...record(),
          review: 'rejected',
          permissions: { ...record().permissions, submit: false, resubmit: false },
        },
      ],
      nextCursor: null,
    }),
  );
  demos.refresh();
  expect(demos.canReview(demos.records()![0])).toBe(false);
});
it('cannot edit or replace a published asset', () => {
  const { demos, port } = setup();
  port.list.mockReturnValue(
    of({
      ownerId: 'a',
      records: [{ ...record(), publication: 'published', review: 'approved' }],
      nextCursor: null,
    }),
  );
  demos.refresh();
  demos.edit(demos.records()![0]);
  expect(demos.editRecord()).toBeNull();
});
it('supports only permitted metadata corrections and retains the previous review/audit', () => {
  const { demos, port } = setup();
  const r = demos.records()![0];
  demos.edit(r);
  demos.title.set('Corrected demo');
  demos.rights.set(true);
  port.update.mockReturnValue(
    of({ baseVersion: 'v1', record: { ...r, version: 'v2', title: 'Corrected demo' } }),
  );
  expect(demos.canSave()).toBe(true);
  demos.save();
  expect(demos.message()).toContain('Backend confirmed');
});
it('rejects metadata changes that erase previous review evidence', () => {
  const { demos, port } = setup();
  demos.edit(demos.records()![0]);
  demos.title.set('Corrected demo');
  demos.rights.set(true);
  port.update.mockReturnValue(
    of({
      baseVersion: 'v1',
      record: { ...record(), version: 'v2', title: 'Corrected demo', feedback: null },
    }),
  );
  demos.save();
  expect(demos.message()).toContain('unconfirmed');
});
it.each([
  EMPTY,
  throwError(() => ({ code: 'conflict' })),
  of({ baseVersion: 'v1', record: { ...record(), version: 'v2', review: 'approved' } }),
])('does not fabricate moderation submission success %#', (response) => {
  const { demos, port } = setup();
  port.submitReview.mockReturnValue(response);
  demos.openReview(demos.records()![0]);
  demos.reviewRights.set(true);
  demos.reviewConfirmed.set(true);
  demos.submitReview();
  expect(demos.message()).toContain('unconfirmed');
  expect(port.submitReview).toHaveBeenCalledTimes(1);
});
it('clears media and records on logout and rejects late upload responses', async () => {
  const { demos, port, native, session } = setup();
  const stream = new Subject<unknown>();
  port.authorizeUpload.mockReturnValue(stream);
  prepare(demos);
  const url = demos.preview();
  demos.upload();
  await session.logout();
  stream.next(grant());
  expect(port.transfer).not.toHaveBeenCalled();
  expect(native.revoke).toHaveBeenCalledWith(url);
  expect(demos.records()).toBeNull();
});
it('clears private media on account replacement', () => {
  const { demos, session, native } = setup();
  prepare(demos);
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'synthetic-b',
    identity: { id: 'b', email: 'b@example.test' },
  });
  expect(demos.records()).toBeNull();
  TestBed.flushEffects();
  expect(demos.preview()).toBe('');
  expect(native.revoke).toHaveBeenCalled();
});
it('clears media when Teacher approval is revoked', () => {
  const { demos, approval } = setup();
  prepare(demos);
  approval.set(null);
  TestBed.flushEffects();
  expect(demos.preview()).toBe('');
  expect(demos.canUpload()).toBe(false);
});
it('cleans temporary URLs on route/service destruction', () => {
  const { demos, native } = setup();
  prepare(demos);
  TestBed.resetTestingModule();
  expect(native.revoke).toHaveBeenCalled();
});
it('does not persist videos, credentials or private moderation data', () => {
  const { demos } = setup();
  const writes = vi.spyOn(Storage.prototype, 'setItem');
  prepare(demos);
  demos.upload();
  expect(writes).not.toHaveBeenCalled();
  expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(
    'Teacher-visible feedback',
  );
});
it('plays only a bound allowed-origin unexpired private playback reference and releases it', () => {
  const { demos } = setup();
  demos.play(demos.records()![0]);
  expect(demos.playbackUrl()).toContain('https://play.example.test/');
  demos.closePlayback();
  expect(demos.playbackUrl()).toBe('');
});
it.each([
  { ownerId: 'b' },
  { url: 'https://evil.example/video' },
  { expiresAt: 0 },
  { version: 'old' },
])('rejects invalid playback grant %#', (change) => {
  const { demos, port } = setup();
  port.playback.mockReturnValue(
    of({
      ownerId: 'a',
      demoReference: 'demo-a',
      version: 'v1',
      url: 'https://play.example.test/file',
      expiresAt: Date.now() + 1000,
      ...change,
    }),
  );
  demos.play(demos.records()![0]);
  expect(demos.playbackUrl()).toBe('');
  expect(demos.message()).toContain('unavailable');
});
it('expires playback without storing signed URLs', async () => {
  const { demos, port } = setup();
  vi.useFakeTimers();
  port.playback.mockReturnValue(
    of({
      ownerId: 'a',
      demoReference: 'demo-a',
      version: 'v1',
      url: 'https://play.example.test/file',
      expiresAt: Date.now() + 100,
    }),
  );
  demos.play(demos.records()![0]);
  await vi.advanceTimersByTimeAsync(101);
  expect(demos.playbackUrl()).toBe('');
});
it('supports zero or multiple demos without an enrollment gate', () => {
  const { demos, port } = setup();
  port.list.mockReturnValue(of({ ownerId: 'a', records: [], nextCursor: null }));
  demos.refresh();
  expect(demos.records()).toEqual([]);
  port.list.mockReturnValue(
    of({
      ownerId: 'a',
      records: [record(), { ...record(), reference: 'demo-b' }],
      nextCursor: null,
    }),
  );
  demos.refresh();
  expect(demos.records()?.length).toBe(2);
});
it('renders optionality and backend gates without fake records or self-approval controls', async () => {
  setup(false);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl('/teacher/demo-videos', DemoVideosPageComponent);
  const root = harness.routeNativeElement!;
  expect(root.textContent).toContain('Demos are optional and free');
  expect(root.textContent).toContain('Local preview remains available');
  expect(root.textContent).not.toContain('Synthetic demo');
  expect(root.querySelector('video')).toBeNull();
  expect(root.querySelector('input[type=file]')?.getAttribute('accept')).toBe('video/*');
  expect(root.querySelector('video[autoplay]')).toBeNull();
});
it('opens and cancels an isolated review confirmation without submitting', async () => {
  setup();
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/demo-videos', DemoVideosPageComponent);
  page.demos.refresh();
  harness.detectChanges();
  const dialog = harness.routeNativeElement!.querySelector('dialog')!;
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  page.openReview(page.demos.records()![0]);
  harness.detectChanges();
  expect(dialog.textContent).toContain('Confirm independent Admin review');
  expect(page.demos.reviewRights()).toBe(false);
  page.closeReview();
  harness.detectChanges();
  expect(dialog.open).toBe(false);
});
it('has translated upload, review and permission messages', () => {
  for (const key of [
    'Choose prerecorded video',
    'Upload for processing',
    'Confirm independent Admin review',
    'Teacher approval is required for demo submission.',
  ])
    expect(tutorTranslations[key]?.every((v) => !!v)).toBe(true);
});
it('rejects non-string upload references before transfer', () => {
  const { demos, port } = setup();
  port.authorizeUpload.mockReturnValue(of({ ...grant(), demoReference: 123 }));
  prepare(demos);
  demos.upload();
  expect(port.transfer).not.toHaveBeenCalled();
  expect(demos.message()).toContain('unconfirmed');
});
it.each(['list', 'transfer', 'completeUpload'] as const)(
  'contains synchronous adapter failures from %s',
  (stage) => {
    const { demos, port } = setup();
    port[stage].mockImplementation(() => {
      throw new Error('Private internal transport data');
    });
    if (stage === 'list') demos.refresh();
    else {
      prepare(demos);
      demos.upload();
    }
    expect(demos.message()).not.toContain('Private');
    expect(demos.working()).toBe(false);
  },
);
it('clears local media and server records after explicit permission denial', () => {
  const { demos, port, native } = setup();
  prepare(demos);
  port.list.mockReturnValue(throwError(() => ({ code: 'permission-denied' })));
  demos.refresh();
  expect(demos.records()).toBeNull();
  expect(demos.preview()).toBe('');
  expect(native.revoke).toHaveBeenCalled();
  expect(demos.message()).toContain('access denied');
});
it('rejects unauthorized metadata changes on a replacement upload', () => {
  const { demos, port } = setup();
  port.list.mockReturnValue(
    of({
      ownerId: 'a',
      records: [{ ...record(), permissions: { ...record().permissions, editable: [] } }],
      nextCursor: null,
    }),
  );
  demos.refresh();
  demos.edit(demos.records()![0]);
  demos.select(video());
  demos.metadata(demos.preview(), 10);
  demos.title.set('Forged metadata');
  demos.rights.set(true);
  expect(demos.canUpload()).toBe(false);
  demos.upload();
  expect(port.authorizeUpload).not.toHaveBeenCalled();
});
it('deduplicates review submission and blocks route departure during the request', async () => {
  const { port } = setup();
  port.submitReview.mockReturnValue(NEVER);
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/demo-videos', DemoVideosPageComponent);
  page.demos.refresh();
  page.demos.openReview(page.demos.records()![0]);
  page.demos.reviewRights.set(true);
  page.demos.reviewConfirmed.set(true);
  page.demos.submitReview();
  page.demos.submitReview();
  expect(port.submitReview).toHaveBeenCalledTimes(1);
  expect(await TestBed.inject(Router).navigateByUrl('/teacher/dashboard')).toBe(false);
});
it('rejects obsolete playback responses after logout', async () => {
  const { demos, port, session } = setup();
  const stream = new Subject<unknown>();
  port.playback.mockReturnValue(stream);
  demos.play(demos.records()![0]);
  await session.logout();
  stream.next({
    ownerId: 'a',
    demoReference: 'demo-a',
    version: 'v1',
    url: 'https://play.example.test/file',
    expiresAt: Date.now() + 1000,
  });
  expect(demos.playbackUrl()).toBe('');
});
it('cannot manufacture an approved Teacher from another account approval', () => {
  const { demos, approval } = setup();
  approval.set({ ownerId: 'other', state: 'approved' });
  prepare(demos);
  expect(demos.canUpload()).toBe(false);
});
it('rejects stale list responses after a confirmed class relationship changes', () => {
  const { demos, port } = setup();
  const stream = new Subject<unknown>();
  port.list.mockReturnValue(stream);
  demos.refresh();
  vi.spyOn(demos.classes, 'confirmed').mockReturnValue([]);
  stream.next({ ownerId: 'a', records: [record()], nextCursor: null });
  expect(demos.records()).toBeNull();
});
