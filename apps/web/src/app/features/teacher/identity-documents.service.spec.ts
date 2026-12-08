import { TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionService } from '@ur/core/auth/session.service';
import { TeacherAuthService } from './teacher-auth.service';
import {
  IdentityDocuments,
  documentTypes,
  localIdentityPreviewLimit,
} from './identity-documents.service';
import { IdentityDocumentComponent } from './identity-document.component';
import { TutorDraftService } from './tutor-draft.service';
import { SessionAssets } from './session-assets.service';
const png = (last = 0) =>
  new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, last])], 'synthetic.png', {
    type: 'image/png',
  });
const pdf = (content = '') =>
  new File(['%PDF-1.4\n' + content + '\n%%EOF'], 'synthetic.pdf', { type: 'application/pdf' });
function setup(verified = true, production = true) {
  const proof = signal(verified),
    ended = new Subject<void>(),
    preview = signal<string | null>(null);
  const session = {
    current: () => null,
    previewRole: preview,
    enterPreview: vi.fn(() => preview.set('teacher')),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: APP_SETTINGS, useValue: { production, previewEnabled: true } },
      {
        provide: TeacherAuthService,
        useValue: { isVerifiedFor: (email: string) => proof() && email === 'teacher@example.com' },
      },
      { provide: SessionService, useValue: session },
      { provide: SessionLifecycle, useValue: { ended } },
    ],
  });
  const files = TestBed.inject(IdentityDocuments);
  files.setOwner('teacher@example.com');
  TestBed.flushEffects();
  return { files, proof, ended, session };
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  localStorage.clear();
});
describe('Private teacher evidence', () => {
  it.each([
    undefined,
    new File([], 'empty.png', { type: 'image/png' }),
    new File(['bad'], 'run.exe', { type: 'image/png' }),
    new File(['bad'], 'file.png', { type: 'text/html' }),
    new File(['bad'], 'file.png', { type: 'image/png' }),
  ])('rejects absent, empty, unsupported or mismatched evidence', async (file) => {
    const { files } = setup();
    expect(await files.select('NIC Front', file)).toBe(false);
    expect(files.error()).toBeTruthy();
    expect(files.documents()).toEqual({});
  });
  it('rejects oversized local preview, invalid category and active PDF', async () => {
    const { files } = setup();
    const large = new File([new Uint8Array(localIdentityPreviewLimit + 1)], 'large.png', {
      type: 'image/png',
    });
    expect(await files.select('NIC Front', large)).toBe(false);
    expect(files.error()).toContain('5 MB');
    expect(await files.select('unknown', png())).toBe(false);
    expect(await files.select('Qualification Certificate', pdf('/JavaScript (alert)'))).toBe(false);
    expect(files.error()).toContain('Active');
  });
  it('supports all local categories, validates signatures and prevents duplicate content', async () => {
    const { files } = setup();
    expect(await files.select('NIC Front', png())).toBe(true);
    expect(await files.select('NIC Back', png())).toBe(false);
    expect(files.error()).toContain('already selected');
    expect(await files.select('NIC Back', png(1))).toBe(true);
    expect(await files.select('Qualification Certificate', pdf())).toBe(true);
    expect(Object.keys(files.documents())).toHaveLength(3);
    expect(files.uploadAvailable).toBe(false);
    expect(
      await files.select(
        'Qualification Certificate',
        new File(['%PDF-bad'], 'bad.pdf', { type: 'application/pdf' }),
      ),
    ).toBe(false);
    expect(files.documents()['Qualification Certificate']).toBe('synthetic.pdf');
  });
  it('creates preview URLs only on request and revokes on close, replacement, removal and disposal', async () => {
    const create = vi.fn().mockReturnValue('blob:synthetic'),
      revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, { createObjectURL: create, revokeObjectURL: revoke }),
    );
    const { files } = setup();
    await files.select('NIC Front', png());
    expect(create).not.toHaveBeenCalled();
    const view = files.open('NIC Front')!;
    expect(view.type).toBe('image/png');
    files.close(view.url);
    expect(revoke).toHaveBeenCalledWith(view.url);
    files.open('NIC Front');
    await files.select('NIC Front', png(2));
    expect(revoke).toHaveBeenCalledTimes(2);
    files.open('NIC Front');
    files.remove('NIC Front');
    expect(revoke).toHaveBeenCalledTimes(3);
    expect(files.documents()).toEqual({});
    await files.select('NIC Back', png());
    files.open('NIC Back');
    files.ngOnDestroy();
    expect(revoke).toHaveBeenCalledTimes(4);
  });
  it('never persists bytes, filenames or URLs and does not call ordinary asset storage', async () => {
    const save = vi.spyOn(Storage.prototype, 'setItem');
    const { files } = setup();
    await files.select('NIC Front', png());
    expect(save).not.toHaveBeenCalled();
    expect(sessionStorage.length).toBe(0);
    expect(localStorage.length).toBe(0);
  });
  it('denies unverified production access even when previewEnabled is true', async () => {
    const { files, session } = setup(false, true);
    files.enablePreview();
    expect(session.enterPreview).not.toHaveBeenCalled();
    expect(await files.select('NIC Front', png())).toBe(false);
    expect(files.open('NIC Front')).toBeUndefined();
  });
  it('requires an explicit development preview action without creating verification proof', async () => {
    const { files, proof } = setup(false, false);
    expect(await files.select('NIC Front', png())).toBe(false);
    files.enablePreview();
    TestBed.flushEffects();
    expect(await files.select('NIC Front', png())).toBe(true);
    expect(proof()).toBe(false);
  });
  it('clears files on logout, email changes, proof loss and registration cancellation', async () => {
    const { files, ended, proof } = setup();
    await files.select('NIC Front', png());
    ended.next();
    expect(files.documents()).toEqual({});
    await files.select('NIC Front', png());
    files.setOwner('another@example.com');
    expect(files.documents()).toEqual({});
    files.setOwner('teacher@example.com');
    await files.select('NIC Front', png());
    proof.set(false);
    TestBed.flushEffects();
    expect(files.documents()).toEqual({});
    proof.set(true);
    TestBed.flushEffects();
    await files.select('NIC Front', png());
    files.clear();
    expect(files.documents()).toEqual({});
  });
  it('does not repopulate files if logout happens during asynchronous validation', async () => {
    const { files, ended } = setup();
    const pending = files.select('NIC Front', png());
    ended.next();
    expect(await pending).toBe(false);
    expect(files.documents()).toEqual({});
  });
  it('migrates known legacy identity references without deleting library assets or non-sensitive drafts', () => {
    const removed = vi.fn().mockResolvedValue(undefined),
      saved = {
        registration: {
          firstName: 'Test',
          lastName: 'Tutor',
          email: 'teacher@example.com',
          mobile: '',
        },
        subjects: ['Biology'],
        documents: { 'NIC Front': 'private.png' },
        documentAssets: {
          'NIC Front': 'legacy-identity-id',
          'NIC Back': 'ordinary-library-id',
          Other: 'ordinary-library-id',
        },
        onboardingDetails: { 'nic-number': 'SYNTHETIC-NIC', institution: 'Test University' },
      };
    sessionStorage.setItem('ur-guru.tutor-session.v1', JSON.stringify(saved));
    sessionStorage.setItem(
      'ur-guru.tutor-state.materials',
      JSON.stringify([{ assetId: 'ordinary-library-id' }]),
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
        { provide: TeacherAuthService, useValue: { isVerifiedFor: () => false } },
        { provide: SessionAssets, useValue: { remove: removed } },
      ],
    });
    const draft = TestBed.inject(TutorDraftService);
    TestBed.flushEffects();
    expect(removed).toHaveBeenCalledExactlyOnceWith('legacy-identity-id');
    expect(draft.subjects()).toEqual(['Biology']);
    expect(draft.documents()).toEqual({});
    const persisted = JSON.parse(sessionStorage.getItem('ur-guru.tutor-session.v1')!);
    expect(persisted.documentAssets).toBeUndefined();
    expect(persisted.documents).toBeUndefined();
    expect(persisted.onboardingDetails['nic-number']).toBeUndefined();
    expect(persisted.onboardingDetails.institution).toBe('Test University');
    expect(removed).not.toHaveBeenCalledWith('ordinary-library-id');
  });
  it('renders image preview, handles failure, closes and confirms removal accessibly', async () => {
    const revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, {
        createObjectURL: vi.fn().mockReturnValue('blob:synthetic'),
        revokeObjectURL: revoke,
      }),
    );
    const { files } = setup();
    const fixture = TestBed.createComponent(IdentityDocumentComponent);
    fixture.componentRef.setInput('category', 'NIC Front');
    fixture.detectChanges();
    await files.select('NIC Front', png());
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    fixture.componentInstance.open();
    fixture.detectChanges();
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('img')).toBeTruthy();
    dialog.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(dialog.textContent).toContain('Preview unavailable');
    fixture.componentInstance.close();
    expect(revoke).toHaveBeenCalled();
    expect(dialog.open).toBe(false);
    fixture.componentInstance.removing.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=group]')).toBeTruthy();
    fixture.componentInstance.remove();
    fixture.detectChanges();
    expect(files.documents()).toEqual({});
    fixture.destroy();
  });
  it('renders a sandboxed local PDF frame and never accepts a public viewer URL', async () => {
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, {
        createObjectURL: vi.fn().mockReturnValue('blob:synthetic-pdf'),
        revokeObjectURL: vi.fn(),
      }),
    );
    const { files } = setup();
    const fixture = TestBed.createComponent(IdentityDocumentComponent);
    fixture.componentRef.setInput('category', 'Qualification Certificate');
    fixture.detectChanges();
    await files.select('Qualification Certificate', pdf());
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    fixture.componentInstance.open();
    fixture.detectChanges();
    const frame = dialog.querySelector('iframe')!;
    expect(frame.getAttribute('src')).toBe('blob:synthetic-pdf');
    expect(frame.getAttribute('sandbox')).toBe('');
    fixture.destroy();
    expect(files.documents()['Qualification Certificate']).toBe('synthetic.pdf');
  });
  it('sanitizes displayed filenames and retains the prior valid selection after invalid replacement', async () => {
    const { files } = setup();
    await files.select(
      'NIC Front',
      new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], 'கோப்பு\u202e.png', {
        type: 'image/png',
      }),
    );
    expect(files.documents()['NIC Front']).toBe('கோப்பு_.png');
    expect(
      await files.select('NIC Front', new File(['bad'], 'bad.png', { type: 'image/png' })),
    ).toBe(false);
    expect(files.documents()['NIC Front']).toBe('கோப்பு_.png');
  });

  it('accepts a matching JPEG signature as a local selection', async () => {
    const { files } = setup();
    expect(
      await files.select(
        'NIC Front',
        new File([new Uint8Array([255, 216, 255, 224, 255, 217])], 'synthetic.jpg', {
          type: 'image/jpeg',
        }),
      ),
    ).toBe(true);
  });
  it('retains only targeted legacy deletion references when cleanup fails', async () => {
    sessionStorage.setItem(
      'ur-guru.tutor-session.v1',
      JSON.stringify({ documentAssets: { 'NIC Front': 'known-legacy-id' } }),
    );
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SessionAssets,
          useValue: { remove: vi.fn().mockRejectedValue(new Error('storage unavailable')) },
        },
      ],
    });
    const draft = TestBed.inject(TutorDraftService);
    await vi.waitFor(() => expect(draft.legacyCleanupError()).toBeTruthy());
    expect(JSON.parse(sessionStorage.getItem('ur-guru.identity-cleanup.v1')!)).toEqual([
      'known-legacy-id',
    ]);
    expect(draft.documents()).toEqual({});
  });

  it('tracks per-slot errors and backend-confirmed remote uploads across refresh', async () => {
    const { files } = setup();
    files.syncRemoteUploaded({ 'NIC Front': true, 'NIC Back': false });
    expect(files.isUploaded('NIC Front')).toBe(true);
    expect(files.isUploaded('NIC Back')).toBe(false);
    expect(files.has('NIC Front')).toBe(true);

    expect(
      await files.select('NIC Back', new File(['bad'], 'bad.png', { type: 'image/png' })),
    ).toBe(false);
    expect(files.errorFor('NIC Back')).toContain('empty or damaged');
    expect(files.errorFor('NIC Front')).toBe('');
  });
});
