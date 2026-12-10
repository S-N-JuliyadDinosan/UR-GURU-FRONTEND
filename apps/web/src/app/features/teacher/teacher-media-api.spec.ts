import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TeacherDemoApiAdapter, TeacherMaterialApiAdapter } from './teacher-api.adapters';

describe('Teacher media API contracts', () => {
  const get = vi.fn();
  const post = vi.fn();
  const patch = vi.fn();
  const createdAtUtc = '2026-12-07T00:00:00Z';
  const updatedAtUtc = '2026-12-07T00:01:00Z';

  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    patch.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ApiClient, useValue: { get, post, patch } },
        { provide: SessionService, useValue: { current: () => ({ identity: { id: 'teacher' } }) } },
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
  });

  it('uses the class timestamp as the upload context version', async () => {
    get.mockReturnValue(
      of({
        items: [
          {
            id: 'class',
            title: 'Biology',
            status: 'Draft',
            medium: 'English',
            createdAtUtc,
            updatedAtUtc,
          },
        ],
      }),
    );

    const context = await firstValueFrom(TestBed.inject(TeacherDemoApiAdapter).readContext());

    expect(context.classes[0]).toMatchObject({ reference: 'class', classVersion: updatedAtUtc });
  });

  it('uses the API response id for the upload and completion references', async () => {
    post.mockReturnValue(of({ id: 'demo', uploadExpiresAtUtc: updatedAtUtc }));
    const adapter = TestBed.inject(TeacherDemoApiAdapter);

    const grant = await firstValueFrom(
      adapter.authorizeUpload(
        {
          ownerId: 'teacher',
          classReference: 'class',
          classVersion: updatedAtUtc,
          contextVersion: 'v1',
          title: 'Biology preview',
          medium: 'English',
          rightsVersion: 'v1',
          rightsAccepted: true,
          target: null,
        },
        { name: 'preview.mp4', type: 'video/mp4', size: 1000, durationSeconds: 20 },
      ),
    );

    expect(grant).toMatchObject({
      demoReference: 'demo',
      operationReference: 'demo',
      destination: '/api/v1/teacher/demos/demo/upload',
    });
    post.mockReturnValue(
      of({
        demo: {
          id: 'demo',
          classOfferingId: 'class',
          title: 'Biology preview',
          durationSeconds: 20,
          processingStatus: 'Processing',
          moderationStatus: 'Pending',
          rejectionReason: null,
          publishedAtUtc: null,
          reviewedAtUtc: null,
          createdAtUtc,
        },
      }),
    );
    const completed = await firstValueFrom(
      adapter.completeUpload(grant.operationReference, {
        subject: 'Biology',
        medium: 'English',
      }),
    );
    expect(completed).toMatchObject({
      reference: 'demo',
      classReference: 'class',
      processing: 'processing',
      publication: 'unpublished',
    });
    expect(post).toHaveBeenLastCalledWith('/teacher/demos/demo/complete-upload', {});
  });

  it('surfaces a failed class demo request instead of displaying an empty list', async () => {
    const failure = new Error('Demo endpoint unavailable');
    get.mockReturnValueOnce(of({ items: [{ id: 'class' }] }));
    get.mockReturnValueOnce(throwError(() => failure));

    await expect(firstValueFrom(TestBed.inject(TeacherDemoApiAdapter).list(null))).rejects.toBe(
      failure,
    );
  });

  it('takes the saved material identity and metadata from the upload response', async () => {
    const adapter = TestBed.inject(TeacherMaterialApiAdapter);
    const file = new File(['%PDF-1.4'], 'notes.pdf', { type: 'application/pdf' });
    const grant = await firstValueFrom(
      adapter.authorizeUpload(
        {
          ownerId: 'teacher',
          classReference: 'class',
          classRevision: createdAtUtc,
          contextRevision: 'v1',
          title: 'Lesson notes',
          medium: 'English',
          type: 'pdf',
          visibilityKey: 'enrolled',
          target: null,
        },
        { name: file.name, size: file.size, mime: 'application/pdf' },
      ),
    );

    const result = firstValueFrom(
      adapter.transfer(grant, file, { subject: 'Biology', medium: 'English' }),
    );
    const requests = TestBed.inject(HttpTestingController);
    const upload = requests.expectOne(
      '/api/v1/teacher/classes/class/materials?title=Lesson+notes&fileName=notes.pdf',
    );
    expect(upload.request.method).toBe('POST');
    expect(upload.request.body).toBe(file);
    upload.flush(
      {
        id: 'saved-id',
        classId: 'class',
        title: 'Lesson notes',
        fileName: file.name,
        fileSizeBytes: file.size,
        createdAtUtc,
        status: 'Active',
      },
      { status: 201, statusText: 'Created' },
    );

    expect(await result).toMatchObject({
      kind: 'saved',
      record: {
        reference: 'saved-id',
        status: 'published',
        versions: [{ fileName: 'notes.pdf', createdAt: createdAtUtc, scan: 'unavailable' }],
      },
    });
    requests.verify();
  });

  it('acknowledges material archive only after the status request succeeds', async () => {
    patch.mockReturnValue(of(null));
    const adapter = TestBed.inject(TeacherMaterialApiAdapter);

    expect(await firstValueFrom(adapter.archive('material', createdAtUtc))).toEqual({
      baseRevision: createdAtUtc,
      archivedReference: 'material',
    });
    expect(patch).toHaveBeenCalledWith('/teacher/materials/material/status', {
      status: 'Archived',
    });
  });
});
