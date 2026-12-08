import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IdentityDocuments } from './identity-documents.service';
import { TeacherApplicationApiAdapter } from './teacher-api.adapters';
import { TeacherAuthService } from './teacher-auth.service';

describe('Tutor registration API contracts', () => {
  const email = 'tutor@example.test';
  const api = { get: vi.fn(), put: vi.fn(), post: vi.fn() };
  const draft = {
    name: 'Sample Tutor', email, mobile: '', address: '', district: '', bio: '',
    qualification: 'BSc', occupation: 'Classroom teacher', stream: 'Biological Science (Bio)',
    grades: ['Grade 12'], subjects: ['Biology'], medium: ['Tamil', 'English'],
    primaryMedium: 'English', experience: '2', evidence: [],
  };
  const receipt = {
    stage: 'Submitted', nicFrontUploaded: true, nicBackUploaded: true, facialImageUploaded: true,
    submittedAtUtc: '2026-12-08T00:00:00Z',
  };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ApiClient, useValue: api },
      { provide: APP_SETTINGS, useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' } },
      { provide: SessionService, useValue: {
        previewRole: () => null,
        current: () => ({ role: 'teacher', accessToken: 'test-token', identity: { id: 'teacher', email } }),
      } },
      { provide: TeacherAuthService, useValue: { isVerifiedFor: () => false } },
    ] });
  });

  it('submits the selected catalogue subject and primary medium and reads the facial image receipt', async () => {
    api.get.mockReturnValueOnce(of([{ id: 'subject-id', name: 'Biology' }]));
    api.put.mockReturnValue(of({}));
    api.post.mockReturnValue(of(receipt));

    const result = await firstValueFrom(TestBed.inject(TeacherApplicationApiAdapter).submitCurrent(draft));

    expect(api.get).toHaveBeenLastCalledWith('/teachers/me/application/subjects?streamCode=BIO');
    expect(api.put).toHaveBeenCalledWith('/teachers/me/application', {
      currentOccupation: 'Classroom teacher', experienceYears: 2, experienceAdditionalMonths: 0,
      teachingMedium: 'English', subjectIds: ['subject-id'],
    });
    expect(api.post).toHaveBeenCalledWith('/teachers/me/application/submit', {});
    expect(result).toMatchObject({ state: 'pending', requiredDocuments: ['NIC Front', 'NIC Back', 'Facial Photograph'] });
    expect(result.evidence).toContainEqual(expect.objectContaining({ category: 'Facial Photograph' }));
  });

  it('blocks submission if a selected subject is missing from the catalogue', async () => {
    api.get.mockReturnValueOnce(of([]));

    await expect(firstValueFrom(TestBed.inject(TeacherApplicationApiAdapter).submitCurrent(draft)))
      .rejects.toThrow('A selected subject is unavailable');
    expect(api.put).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('submits a backend-saved draft after a fresh browser session without local stream selection', async () => {
    api.put.mockReturnValue(of({}));
    api.post.mockReturnValue(of(receipt));
    const resumed = { ...draft, stream: '', grades: [], savedSubjectIds: ['subject-id'] };

    await firstValueFrom(TestBed.inject(TeacherApplicationApiAdapter).submitCurrent(resumed));

    expect(api.get).not.toHaveBeenCalled();
    expect(api.put).toHaveBeenCalledWith('/teachers/me/application', expect.objectContaining({
      subjectIds: ['subject-id'], experienceYears: 2, teachingMedium: 'English',
    }));
    expect(api.post).toHaveBeenCalledWith('/teachers/me/application/submit', {});
  });

  it('uploads a facial photograph to the application Face slot and distinguishes it from a local preview', async () => {
    const documents = TestBed.inject(IdentityDocuments);
    documents.setOwner(email);
    const request = TestBed.inject(HttpTestingController);
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0]);
    const photo = new File([png], 'photo.png', { type: 'image/png' });

    const upload = documents.select('Facial Photograph', photo);
    await vi.waitFor(() => {
      const pending = request.expectOne('/api/v1/teachers/me/application/images/Face');
      expect(pending.request.method).toBe('PUT');
      expect(pending.request.headers.get('Content-Type')).toBe('image/png');
      pending.flush(receipt);
    });
    expect(await upload).toBe(true);
    expect(documents.isUploaded('Facial Photograph')).toBe(true);
    expect(documents.hasLocalOnlyFiles()).toBe(false);
    request.verify();
  });

  it('resizes a phone JPEG within the API pixel limit before uploading NIC Front', async () => {
    const documents = TestBed.inject(IdentityDocuments);
    documents.setOwner(email);
    const request = TestBed.inject(HttpTestingController);
    const jpeg = new Uint8Array([255, 216, 255, 0, 255, 217]);
    const photo = new File([jpeg], 'nic-front.jpg', { type: 'image/jpeg' });
    const resized = new Blob([jpeg], { type: 'image/jpeg' });
    const bitmap = { width: 4032, height: 3024, close: vi.fn() };
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    const drawImage = vi.fn();
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
      callback(resized),
    );

    try {
      const upload = documents.select('NIC Front', photo);
      await vi.waitFor(() => {
        const pending = request.expectOne('/api/v1/teachers/me/application/images/NIC_Front');
        expect(pending.request.method).toBe('PUT');
        expect(pending.request.headers.get('Content-Type')).toBe('image/jpeg');
        expect(pending.request.body).toBe(resized);
        pending.flush(receipt);
      });
      expect(await upload).toBe(true);
      expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 2309, 1732);
      expect(bitmap.close).toHaveBeenCalledOnce();
      expect(documents.isUploaded('NIC Front')).toBe(true);
      request.verify();
    } finally {
      vi.unstubAllGlobals();
      context.mockRestore();
      encode.mockRestore();
    }
  });

  it('removes a previously uploaded image after the server confirms deletion', async () => {
    const documents = TestBed.inject(IdentityDocuments);
    documents.setOwner(email);
    documents.syncRemoteUploaded({ 'NIC Back': true, 'NIC Front': true });
    const request = TestBed.inject(HttpTestingController);

    const removal = documents.removeImage('NIC Back');
    expect(documents.isUploaded('NIC Back')).toBe(true);
    const pending = request.expectOne('/api/v1/teachers/me/application/images/NIC_Back');
    expect(pending.request.method).toBe('DELETE');
    pending.flush(null, { status: 204, statusText: 'No Content' });

    expect(await removal).toBe(true);
    expect(documents.has('NIC Back')).toBe(false);
    expect(documents.isUploaded('NIC Front')).toBe(true);
    request.verify();
  });
});
