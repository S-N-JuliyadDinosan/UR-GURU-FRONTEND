import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { EMPTY, NEVER, Subject, of, throwError } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { TEACHER_CLASS_READ_PORT } from './class-management.model';
import { TeacherLearningMaterials } from './learning-material.service';
import {
  LearningMaterial,
  MaterialContext,
  MATERIAL_CONFIG,
  TEACHER_MATERIAL_PORT,
  learningMaterial,
  materialContext,
  materialDestination,
  pdfScreen,
  preservesVersions,
} from './learning-material.model';
import { LearningPdfComponent, MATERIAL_PDF_RENDERER } from './learning-pdf.component';
import { ResourcesPageComponent } from './resources/pages/resources.component';
import { routes } from './teacher.routes';
import { tutorTranslations } from './tutor-translations';
import { materialTranslations } from './learning-material-translations';
const pdf = '%PDF-1.7\n synthetic fixture only \n%%EOF';
const file = () => new File([pdf], 'synthetic.pdf', { type: 'application/pdf' });
const bytes = () => new TextEncoder().encode(pdf);
const context = (): MaterialContext => ({
  ownerId: 'a',
  revision: 'policy1',
  canManage: true,
  classes: [
    {
      reference: 'class-a',
      classRevision: 'c1',
      subject: 'Biology',
      media: ['Tamil'],
      canCreate: true,
      visibility: [{ key: 'enrolled', label: 'Enrolled students' }],
    },
  ],
  policy: { revision: 'p1', pdfAllowed: true, maxBytes: 1024 },
});
const record = (): LearningMaterial => ({
  ownerId: 'a',
  reference: 'resource-a',
  revision: 'r1',
  classReference: 'class-a',
  title: 'Synthetic resource',
  subject: 'Biology',
  medium: 'Tamil',
  type: 'pdf',
  visibilityKey: 'enrolled',
  visibilityLabel: 'Enrolled students',
  status: 'draft',
  currentVersion: 'version-a',
  publishedVersion: null,
  versions: [
    {
      reference: 'version-a',
      label: 'Version 1',
      fileName: 'synthetic.pdf',
      mime: 'application/pdf',
      size: file().size,
      createdAt: '2026-11-28T10:00:00Z',
      creatorLabel: 'Teacher',
      scan: 'clean',
      parentVersion: null,
    },
  ],
  permissions: { replace: true, publish: ['version-a'], access: ['version-a'], archive: true },
  archivePolicy: { reasonRequired: true, min: 3, max: 100 },
});
const grant = () => ({
  ownerId: 'a',
  classReference: 'class-a',
  resourceReference: 'resource-new',
  versionReference: 'version-new',
  operationReference: 'operation-a',
  baseRevision: null,
  destination: 'https://upload.example.test/scoped?sig=test',
  expiresAt: Date.now() + 60000,
});
function setup(enabled = true, authenticated = true) {
  const port = {
    context: vi.fn(() => of<unknown>(context())),
    list: vi.fn(() => of<unknown>({ ownerId: 'a', records: [record()], nextCursor: null })),
    authorizeUpload: vi.fn(() => of<unknown>(grant())),
    transfer: vi.fn(() =>
      of<{ kind: 'transferred' } | { kind: 'progress'; loaded: number; total: number | null }>({
        kind: 'transferred',
      }),
    ),
    completeUpload: vi.fn(() =>
      of<unknown>({
        baseRevision: null,
        record: {
          ...record(),
          reference: 'resource-new',
          title: 'New resource',
          currentVersion: 'version-new',
          versions: [{ ...record().versions[0], reference: 'version-new', scan: 'pending' }],
          permissions: { replace: true, publish: [], access: [], archive: false },
        },
      }),
    ),
    publish: vi.fn(() =>
      of<unknown>({
        baseRevision: 'r1',
        record: { ...record(), revision: 'r2', status: 'published', publishedVersion: 'version-a' },
      }),
    ),
    archive: vi.fn(() =>
      of<unknown>({
        baseRevision: 'r1',
        record: { ...record(), revision: 'r2', status: 'archived' },
      }),
    ),
    authorizeAccess: vi.fn(() =>
      of<unknown>({
        ownerId: 'a',
        resourceReference: 'resource-a',
        revision: 'r1',
        versionReference: 'version-a',
        purpose: 'preview',
        url: 'https://access.example.test/scoped?sig=test',
        expiresAt: Date.now() + 60000,
      }),
    ),
    readAccess: vi.fn(() => of(new Blob([pdf], { type: 'application/pdf' }))),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      TeacherLearningMaterials,
      {
        provide: APP_SETTINGS,
        useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
      },
      {
        provide: TEACHER_CLASS_READ_PORT,
        useValue: {
          readCurrent: () =>
            of([
              {
                ownerId: 'a',
                serverReference: 'class-a',
                version: 'c1',
                title: 'Synthetic class',
                statusLabel: 'Approved',
                pricingText: null,
                batches: [],
              },
            ]),
        },
      },
      { provide: TEACHER_MATERIAL_PORT, useValue: enabled ? port : null },
      {
        provide: MATERIAL_CONFIG,
        useValue: {
          uploadOrigins: ['https://upload.example.test'],
          accessOrigins: ['https://access.example.test'],
        },
      },
    ],
  });
  const session = TestBed.inject(SessionService);
  if (authenticated)
    session.acceptBackendSession({
      role: 'teacher',
      accessToken: 'synthetic-only',
      identity: { id: 'a', email: 'a@example.test' },
    });
  const materials = TestBed.inject(TeacherLearningMaterials);
  TestBed.flushEffects();
  materials.classes.refresh();
  TestBed.flushEffects();
  materials.refresh();
  TestBed.flushEffects();
  return { materials, port, session };
}
async function prepare(m: TeacherLearningMaterials) {
  m.chooseClass('class-a');
  m.title.set('New resource');
  m.medium.set('Tamil');
  m.visibility.set('enrolled');
  await m.select(file());
  m.previewReady(m.bytes()!);
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
});
it.each([
  'http://upload.example.test/a',
  'https://evil.test/a',
  'https://user:secret@upload.example.test/a',
  'https://upload.example.test/a#fragment',
  'javascript:alert(1)',
])('rejects unsafe destination %s', (url) =>
  expect(materialDestination(url, ['https://upload.example.test'])).toBe(false),
);
it('accepts scoped exact-origin HTTPS', () =>
  expect(materialDestination(grant().destination, ['https://upload.example.test'])).toBe(true));
it.each([
  '',
  '<html>bad</html>',
  '%PDF-1.7 no EOF',
  '%PDF-1.7 /JavaScript %%EOF',
  '%PDF-1.7 /OpenAction %%EOF',
  '%PDF-1.7 /EmbeddedFile %%EOF',
  '%PDF-1.7 /XFA %%EOF',
  '%PDF-1.7 /J#53 %%EOF',
])('screens invalid/active PDF content %#', (text) =>
  expect(pdfScreen(new TextEncoder().encode(text))).not.toBe(''),
);
it('accepts preliminary PDF header/EOF without claiming malware safety', () =>
  expect(pdfScreen(bytes())).toBe(''));
it.each([
  { ownerId: 'b' },
  { revision: '' },
  { classes: [{ ...context().classes[0], media: ['Unknown'] }] },
  { classes: [context().classes[0], context().classes[0]] },
  { policy: { revision: 'p', pdfAllowed: true, maxBytes: 0 } },
])('rejects malformed resource context %#', (change) =>
  expect(materialContext({ ...context(), ...change }, 'a')).toBeNull(),
);
it('does not invent missing upload policy', () =>
  expect(materialContext({ ...context(), policy: null }, 'a')?.policy).toBeNull());
it.each([
  { ownerId: 'b' },
  { type: 'html' },
  { status: 'approved' },
  { currentVersion: 'missing' },
  { publishedVersion: 'missing' },
  { permissions: { replace: true, publish: ['missing'], access: [], archive: false } },
  { versions: [{ ...record().versions[0], mime: 'text/html' }] },
  { versions: [{ ...record().versions[0], size: 0 }] },
  { versions: [{ ...record().versions[0], parentVersion: 'version-a' }] },
  {
    versions: [
      { ...record().versions[0], reference: 'v-a', parentVersion: 'v-b' },
      { ...record().versions[0], reference: 'v-b', parentVersion: 'v-a' },
    ],
    currentVersion: 'v-a',
  },
])('rejects invalid resource/version boundary %#', (change) =>
  expect(learningMaterial({ ...record(), ...change }, 'a')).toBeNull(),
);
it('whitelists records without credentials or private review data', () =>
  expect(
    JSON.stringify(
      learningMaterial({ ...record(), signedUrl: 'PRIVATE', internalNotes: 'PRIVATE' }, 'a'),
    ),
  ).not.toContain('PRIVATE'));
it('preserves historical provenance', () =>
  expect(
    preservesVersions(record(), {
      ...record(),
      versions: [{ ...record().versions[0], fileName: 'changed.pdf' }],
    }),
  ).toBe(false));
it('blocks all remote operations without an approved adapter', async () => {
  const { materials: m } = setup(false);
  await prepare(m);
  expect(m.bytes()).not.toBeNull();
  expect(m.canUpload()).toBe(false);
  expect(m.records()).toBeNull();
});
it('denies unauthenticated read and file selection', async () => {
  const { materials: m, port } = setup(true, false);
  await m.select(file());
  expect(m.bytes()).toBeNull();
  expect(port.context).not.toHaveBeenCalled();
});
it('rejects unrelated confirmed class context', () => {
  const { materials: m, port } = setup();
  port.context.mockReturnValue(
    of({ ...context(), classes: [{ ...context().classes[0], reference: 'unrelated' }] }),
  );
  m.refresh();
  expect(m.context()).toBeNull();
  expect(m.records()).toBeNull();
});
it('rejects cross-account records', () => {
  const { materials: m, port } = setup();
  port.list.mockReturnValue(
    of({ ownerId: 'a', records: [{ ...record(), ownerId: 'b' }], nextCursor: null }),
  );
  m.refresh();
  expect(m.records()).toBeNull();
});
it('distinguishes confirmed empty resources from unavailable', () => {
  const { materials: m, port } = setup();
  port.list.mockReturnValue(of({ ownerId: 'a', records: [], nextCursor: null }));
  m.refresh();
  expect(m.records()).toEqual([]);
});
it('handles empty and failed reads without success', () => {
  const { materials: m, port } = setup();
  port.context.mockReturnValue(EMPTY);
  m.refresh();
  expect(m.busy()).toBe(false);
  expect(m.records()).toBeNull();
  port.context.mockReturnValue(throwError(() => new Error('offline')));
  m.refresh();
  expect(m.message()).toContain('could not');
});
it('gates upload without approved policy', async () => {
  const { materials: m, port } = setup();
  port.context.mockReturnValue(of({ ...context(), policy: null }));
  m.refresh();
  await prepare(m);
  expect(m.canUpload()).toBe(false);
});
it('applies authoritative file size policy', async () => {
  const { materials: m, port } = setup();
  port.context.mockReturnValue(
    of({ ...context(), policy: { revision: 'p', pdfAllowed: true, maxBytes: 1 } }),
  );
  m.refresh();
  await prepare(m);
  expect(m.canUpload()).toBe(false);
  expect(m.policyMessage()).toContain('size');
});
it.each([
  new File([''], 'empty.pdf', { type: 'application/pdf' }),
  new File(['bad'], 'x.exe', { type: 'application/pdf' }),
  new File([pdf], 'x.pdf', { type: 'text/html' }),
  new File(['not PDF'], 'x.pdf', { type: 'application/pdf' }),
])('rejects unsupported selection %#', async (f) => {
  const { materials: m } = setup();
  await m.select(f);
  expect(m.bytes()).toBeNull();
  expect(m.message()).not.toBe('');
});
it('selection never uploads or persists binary and remove rejects stale preview', async () => {
  const { materials: m, port } = setup();
  const saved = vi.spyOn(Storage.prototype, 'setItem');
  await prepare(m);
  const old = m.bytes()!;
  expect(m.filename()).toBe('synthetic.pdf');
  expect(port.authorizeUpload).not.toHaveBeenCalled();
  expect(saved).not.toHaveBeenCalled();
  m.remove();
  m.previewReady(old);
  expect(m.previewValid()).toBe(false);
});
it('replacement clears previous bytes', async () => {
  const { materials: m } = setup();
  await prepare(m);
  const previous = m.bytes();
  await m.select(new File([pdf + '\n'], 'new.pdf', { type: 'application/pdf' }));
  expect(m.filename()).toBe('new.pdf');
  expect(m.bytes()).not.toBe(previous);
  expect(m.previewValid()).toBe(false);
});
it('requires successful canvas preview before upload', async () => {
  const { materials: m } = setup();
  await prepare(m);
  m.previewFailed(m.bytes()!);
  expect(m.canUpload()).toBe(false);
});
it('private draft IDs cannot authorize resource creation', async () => {
  const { materials: m } = setup();
  await prepare(m);
  m.classId.set('local-draft');
  expect(m.canUpload()).toBe(false);
});
it('uploads with scoped metadata, awaits confirmed scan, never fabricates publication', async () => {
  const { materials: m, port } = setup();
  await prepare(m);
  m.upload();
  expect(port.authorizeUpload).toHaveBeenCalledWith(
    expect.objectContaining({
      classReference: 'class-a',
      classRevision: 'c1',
      contextRevision: 'policy1',
      visibilityKey: 'enrolled',
    }),
    expect.objectContaining({ mime: 'application/pdf' }),
  );
  expect(port.completeUpload).toHaveBeenCalledOnce();
  expect(m.message()).toContain('not automatically published');
  expect(m.records()).toBeNull();
  expect(m.bytes()).toBeNull();
});
it.each([
  { destination: 'https://evil.test/a' },
  { expiresAt: 0 },
  { ownerId: 'b' },
  { baseRevision: 'other' },
])('rejects unsafe or unbound upload grant %#', async (change) => {
  const { materials: m, port } = setup();
  port.authorizeUpload.mockReturnValue(of({ ...grant(), ...change }));
  await prepare(m);
  m.upload();
  expect(port.transfer).not.toHaveBeenCalled();
  expect(m.message()).toContain('unconfirmed');
});
it('reports actual bytes, supports unknown total, cancels and prevents duplicate writes', async () => {
  const { materials: m, port } = setup();
  const progress = new Subject<{ kind: 'progress'; loaded: number; total: number | null }>();
  port.transfer.mockReturnValue(progress);
  await prepare(m);
  m.upload();
  m.upload();
  progress.next({ kind: 'progress', loaded: 5, total: null });
  expect(m.loaded()).toBe(5);
  expect(m.total()).toBeNull();
  expect(port.authorizeUpload).toHaveBeenCalledOnce();
  m.cancel();
  expect(progress.observed).toBe(false);
  expect(m.message()).toContain('deletion is not confirmed');
  progress.next({ kind: 'progress', loaded: 9, total: null });
  expect(m.loaded()).toBe(5);
});
it('rejects invalid transfer totals and prevents automatic mutation replay', async () => {
  const { materials: m, port } = setup();
  port.transfer.mockReturnValue(of({ kind: 'progress', loaded: 9999, total: 9999 }));
  await prepare(m);
  m.upload();
  m.upload();
  expect(port.authorizeUpload).toHaveBeenCalledOnce();
  expect(port.completeUpload).not.toHaveBeenCalled();
});
it('does not accept overwritten published versions during replacement', async () => {
  const { materials: m, port } = setup();
  const r = m.records()![0];
  m.replace(r);
  await m.select(file());
  m.previewReady(m.bytes()!);
  port.authorizeUpload.mockReturnValue(
    of({
      ...grant(),
      resourceReference: r.reference,
      baseRevision: r.revision,
      versionReference: r.currentVersion!,
    }),
  );
  m.upload();
  expect(port.transfer).not.toHaveBeenCalled();
});
it.each(['pending', 'failed', 'quarantined', 'revoked', 'unavailable'] as const)(
  'does not distribute %s version',
  (scan) => {
    const { materials: m, port } = setup();
    port.list.mockReturnValue(
      of({
        ownerId: 'a',
        records: [{ ...record(), versions: [{ ...record().versions[0], scan }] }],
        nextCursor: null,
      }),
    );
    m.refresh();
    const r = m.records()![0];
    expect(m.canPublish(r, 'version-a')).toBe(false);
    expect(m.canAccess(r, 'version-a')).toBe(false);
  },
);
it.each(['archived', 'withdrawn', 'revoked', 'quarantined'] as const)(
  'blocks new distribution of %s resource',
  (status) => {
    const { materials: m, port } = setup();
    port.list.mockReturnValue(
      of({ ownerId: 'a', records: [{ ...record(), status }], nextCursor: null }),
    );
    m.refresh();
    const r = m.records()![0];
    expect(m.canPublish(r, 'version-a')).toBe(false);
    expect(m.canAccess(r, 'version-a')).toBe(false);
  },
);
it('publication requires explicit version permission', () => {
  const { materials: m, port } = setup();
  port.list.mockReturnValue(
    of({
      ownerId: 'a',
      records: [{ ...record(), permissions: { ...record().permissions, publish: [] } }],
      nextCursor: null,
    }),
  );
  m.refresh();
  const r = m.records()![0];
  m.open(r, 'publish', 'version-a');
  m.confirm();
  expect(port.publish).not.toHaveBeenCalled();
});
it('publishes only after confirmation and backend acknowledgement', () => {
  const { materials: m, port } = setup();
  const r = m.records()![0];
  m.open(r, 'publish', 'version-a');
  expect(port.publish).not.toHaveBeenCalled();
  m.confirm();
  expect(port.publish).toHaveBeenCalledWith(r.reference, r.revision, 'version-a', 'enrolled');
  expect(m.message()).toContain('confirmed resource publication');
  expect(m.records()).toBeNull();
});
it('conflicting publication stays unconfirmed and blocks duplicate mutation', () => {
  const { materials: m, port } = setup();
  port.publish.mockReturnValue(of({ baseRevision: 'wrong', record: record() }));
  m.open(m.records()![0], 'publish', 'version-a');
  m.confirm();
  m.confirm();
  expect(port.publish).toHaveBeenCalledOnce();
  expect(m.message()).toContain('unconfirmed');
});
it('archive cancellation preserves all versions', () => {
  const { materials: m, port } = setup();
  m.open(m.records()![0], 'archive');
  m.closeConfirmation();
  m.confirm();
  expect(port.archive).not.toHaveBeenCalled();
  expect(m.records()![0].versions).toHaveLength(1);
});
it('archive requires returned reason policy and authoritative acknowledgement', () => {
  const { materials: m, port } = setup();
  m.open(m.records()![0], 'archive');
  expect(m.validConfirmation()).toBe(false);
  m.reason.set('Outdated');
  m.confirm();
  expect(port.archive).toHaveBeenCalledWith('resource-a', 'r1', 'Outdated');
  expect(m.message()).toContain('confirmed resource archive');
});
it.each([
  { url: 'https://evil.test/path' },
  { expiresAt: 0 },
  { ownerId: 'b' },
  { purpose: 'download' },
  { versionReference: 'other' },
])('rejects invalid protected access grant %#', (change) => {
  const { materials: m, port } = setup();
  port.authorizeAccess.mockReturnValue(
    of({
      ownerId: 'a',
      resourceReference: 'resource-a',
      revision: 'r1',
      versionReference: 'version-a',
      purpose: 'preview',
      url: 'https://access.example.test/scoped',
      expiresAt: Date.now() + 60000,
      ...change,
    }),
  );
  m.access(m.records()![0], 'version-a', 'preview');
  expect(port.readAccess).not.toHaveBeenCalled();
  expect(m.accessBytes()).toBeNull();
});
it('allows explicit protected preview in memory and closes bytes', async () => {
  const { materials: m } = setup();
  m.access(m.records()![0], 'version-a', 'preview');
  await vi.waitFor(() => expect(m.accessBytes()).not.toBeNull());
  m.closeAccess();
  expect(m.accessBytes()).toBeNull();
});
it('rejects malformed protected content with no public fallback', async () => {
  const { materials: m, port } = setup();
  port.readAccess.mockReturnValue(of(new Blob(['bad'], { type: 'text/html' })));
  m.access(m.records()![0], 'version-a', 'preview');
  await settle();
  expect(m.accessBytes()).toBeNull();
  expect(m.message()).toContain('unconfirmed');
});
it('account switch clears files and rejects obsolete context', async () => {
  const { materials: m, port, session } = setup();
  await prepare(m);
  const pending = new Subject<unknown>();
  port.context.mockReturnValue(pending);
  m.refresh();
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'synthetic-b',
    identity: { id: 'b', email: 'b@example.test' },
  });
  TestBed.flushEffects();
  pending.next(context());
  expect(m.bytes()).toBeNull();
  expect(m.records()).toBeNull();
  expect(pending.observed).toBe(false);
});
it('logout clears protected content and subscriptions', async () => {
  const { materials: m, session } = setup();
  await prepare(m);
  session.clear();
  TestBed.flushEffects();
  expect(m.bytes()).toBeNull();
  expect(m.context()).toBeNull();
  expect(m.accessBytes()).toBeNull();
});
it('permission revocation clears previous records', () => {
  const { materials: m, port } = setup();
  port.context.mockReturnValue(throwError(() => ({ code: 'permission-denied' })));
  m.refresh();
  expect(m.context()).toBeNull();
  expect(m.records()).toBeNull();
});
it('existing resources route retains component and adds in-flight protection', () => {
  const route = routes.find((r) => r.path === 'resources')!;
  expect(route.loadComponent).toBeDefined();
  expect(route.canDeactivate).toHaveLength(1);
});
it('renders unavailable resource screen without exposing remote actions', () => {
  setup(false);
  const f = TestBed.createComponent(ResourcesPageComponent);
  f.detectChanges();
  expect(f.nativeElement.textContent).toContain('Local PDF preview only');
  expect(f.nativeElement.querySelector('input[type=file]').accept).toBe('.pdf,application/pdf');
  expect(f.nativeElement.querySelectorAll('iframe')).toHaveLength(0);
  f.destroy();
});
it('cancels PDF parsing on input replacement and ignores obsolete renderer completion', async () => {
  let resolve!: (v: any) => void;
  const destroy = vi.fn(async () => {}),
    cancel = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      {
        provide: MATERIAL_PDF_RENDERER,
        useValue: { load: vi.fn(() => ({ promise: new Promise((r) => (resolve = r)), destroy })) },
      },
    ],
  });
  const f = TestBed.createComponent(LearningPdfComponent);
  f.componentRef.setInput('bytes', bytes());
  f.detectChanges();
  f.destroy();
  resolve({ pages: 1, render: () => ({ promise: Promise.resolve(), cancel }) });
  await settle();
  expect(destroy).toHaveBeenCalledOnce();
  expect(f.componentInstance.pages()).toBe(0);
});
it('valid replacement preserves published version and historical provenance', async () => {
  const { materials: m, port } = setup();
  const original = { ...record(), status: 'published', publishedVersion: 'version-a' };
  port.list.mockReturnValue(of({ ownerId: 'a', records: [original], nextCursor: null }));
  m.refresh();
  m.replace(m.records()![0]);
  await m.select(file());
  m.previewReady(m.bytes()!);
  port.authorizeUpload.mockReturnValue(
    of({ ...grant(), resourceReference: 'resource-a', baseRevision: 'r1' }),
  );
  port.completeUpload.mockReturnValue(
    of({
      baseRevision: 'r1',
      record: {
        ...original,
        revision: 'r2',
        currentVersion: 'version-new',
        versions: [
          ...original.versions,
          {
            ...original.versions[0],
            reference: 'version-new',
            label: 'Version 2',
            parentVersion: 'version-a',
            scan: 'pending',
          },
        ],
      },
    }),
  );
  m.upload();
  expect(m.message()).toContain('acknowledged');
  expect(port.publish).not.toHaveBeenCalled();
});
it('rejects replacement acknowledgement which deletes version history', async () => {
  const { materials: m, port } = setup();
  m.replace(m.records()![0]);
  await m.select(file());
  m.previewReady(m.bytes()!);
  port.authorizeUpload.mockReturnValue(
    of({ ...grant(), resourceReference: 'resource-a', baseRevision: 'r1' }),
  );
  port.completeUpload.mockReturnValue(
    of({
      baseRevision: 'r1',
      record: {
        ...record(),
        revision: 'r2',
        currentVersion: 'version-new',
        versions: [{ ...record().versions[0], reference: 'version-new' }],
        permissions: { ...record().permissions, publish: [], access: [] },
      },
    }),
  );
  m.upload();
  expect(m.message()).toContain('unconfirmed');
  expect(m.records()![0].versions).toHaveLength(1);
});
it('times out read contracts instead of leaving indefinite loading', async () => {
  const { materials: m, port } = setup();
  vi.useFakeTimers();
  port.context.mockReturnValue(NEVER);
  m.refresh();
  await vi.advanceTimersByTimeAsync(30001);
  expect(m.busy()).toBe(false);
  expect(m.records()).toBeNull();
});
it('upload permission revocation clears local private bytes', async () => {
  const { materials: m, port } = setup();
  await prepare(m);
  port.authorizeUpload.mockReturnValue(throwError(() => ({ code: 'permission-denied' })));
  m.upload();
  expect(m.bytes()).toBeNull();
  expect(m.records()).toBeNull();
});
it('expires protected bytes without promising downloaded copy revocation', async () => {
  const { materials: m, port } = setup();
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  const expiresAt = Date.now() + 60_000;
  port.authorizeAccess.mockReturnValue(
    of({
      ownerId: 'a',
      resourceReference: 'resource-a',
      revision: 'r1',
      versionReference: 'version-a',
      purpose: 'preview',
      url: 'https://access.example.test/scoped',
      expiresAt,
    }),
  );
  m.access(m.records()![0], 'version-a', 'preview');
  await vi.waitFor(() => expect(m.accessBytes()).not.toBeNull());
  await vi.advanceTimersByTimeAsync(expiresAt - Date.now() - 1);
  expect(m.accessBytes()).not.toBeNull();
  await vi.advanceTimersByTimeAsync(1);
  expect(m.accessBytes()).toBeNull();
  expect(m.message()).toContain('expired');
});
it('download uses explicit permission and revokes the temporary local URL', async () => {
  const { materials: m, port } = setup();
  port.authorizeAccess.mockReturnValue(
    of({
      ownerId: 'a',
      resourceReference: 'resource-a',
      revision: 'r1',
      versionReference: 'version-a',
      purpose: 'download',
      url: 'https://access.example.test/scoped',
      expiresAt: Date.now() + 60000,
    }),
  );
  const create = vi.fn(() => 'blob:synthetic'),
    revoke = vi.fn();
  vi.stubGlobal(
    'URL',
    class extends URL {
      static override createObjectURL = create;
      static override revokeObjectURL = revoke;
    },
  );
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  m.access(m.records()![0], 'version-a', 'download');
  await settle();
  expect(click).not.toHaveBeenCalled();
  m.download();
  expect(click).toHaveBeenCalledOnce();
  m.closeAccess();
  expect(revoke).toHaveBeenCalledWith('blob:synthetic');
  vi.unstubAllGlobals();
});
it('canvas preview paginates, cancels obsolete renders and reports failure', async () => {
  const cancelled = vi.fn(),
    destroy = vi.fn(async () => {});
  let reject!: (e: Error) => void;
  const render = vi.fn((page: number) => ({
    promise: page === 1 ? Promise.resolve() : new Promise<void>((_, r) => (reject = r)),
    cancel: cancelled,
  }));
  TestBed.configureTestingModule({
    providers: [
      {
        provide: MATERIAL_PDF_RENDERER,
        useValue: { load: () => ({ promise: Promise.resolve({ pages: 2, render }), destroy }) },
      },
    ],
  });
  const f = TestBed.createComponent(LearningPdfComponent);
  f.componentRef.setInput('bytes', bytes());
  f.detectChanges();
  await settle();
  f.detectChanges();
  await settle();
  expect(f.componentInstance.message()).toBe('PDF preview ready');
  f.componentInstance.page.set(2);
  f.detectChanges();
  expect(cancelled).toHaveBeenCalled();
  reject(new Error('synthetic render failure'));
  await settle();
  expect(f.componentInstance.message()).toContain('unavailable');
  f.destroy();
  expect(destroy).toHaveBeenCalledOnce();
});
it.each(['publish', 'archive'] as const)(
  'renders isolated %s confirmation with version history and safe cancellation',
  (action) => {
    TestBed.overrideComponent(ResourcesPageComponent, { set: { providers: [] } });
    const { materials: m, port } = setup();
    const f = TestBed.createComponent(ResourcesPageComponent);
    f.detectChanges();
    const dialog = f.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    f.componentInstance.open(m.records()![0], action, 'version-a');
    f.detectChanges();
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Synthetic resource');
    expect(f.nativeElement.textContent).toContain('Version history');
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    f.detectChanges();
    expect(dialog.open).toBe(false);
    expect(port.publish).not.toHaveBeenCalled();
    expect(port.archive).not.toHaveBeenCalled();
    f.destroy();
  },
);
it.each(Object.keys(materialTranslations))('has Tamil/Sinhala material copy: %s', (key) => {
  expect(tutorTranslations[key]?.[0]).toBeTruthy();
  expect(tutorTranslations[key]?.[1]).toBeTruthy();
});
