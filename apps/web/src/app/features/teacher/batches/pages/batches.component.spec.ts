import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { expect, it, describe } from 'vitest';
import { BatchesPageComponent } from './batches.component';
import { TeacherWorkspace } from '../../workspace';
import { TutorDraftService } from '../../tutor-draft.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';

describe('BatchesPageComponent', () => {
  it('validates batch capacity: accepts 1 and 20, rejects 0, 21, 30 and decimals', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/batches', component: BatchesPageComponent }]),
        TeacherWorkspace,
        TutorDraftService,
        {
          provide: APP_SETTINGS,
          useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
        },
      ],
    });

    const harness = await RouterTestingHarness.create('/teacher/batches');
    const fixture = TestBed.createComponent(BatchesPageComponent);
    const component = fixture.componentInstance;

    // Test capacity validation directly for required values: 0, 1, 20, 21, 30
    expect(component.validateCapacity(0)).toBe(false);
    expect(component.capacityError).toContain('between 1 and 20 students');

    expect(component.validateCapacity(1)).toBe(true);
    expect(component.capacityError).toBe('');

    expect(component.validateCapacity(20)).toBe(true);
    expect(component.capacityError).toBe('');

    expect(component.validateCapacity(21)).toBe(false);
    expect(component.capacityError).toContain('between 1 and 20 students');

    expect(component.validateCapacity(30)).toBe(false);
    expect(component.capacityError).toContain('between 1 and 20 students');

    // Test decimal and invalid values
    expect(component.validateCapacity(15.7)).toBe(false);
    expect(component.validateCapacity('NaN')).toBe(false);

    // Verify UI number input constraints
    harness.detectChanges();
    const capacityInput =
      harness.routeNativeElement!.querySelector<HTMLInputElement>('input[name=capacity]')!;
    expect(capacityInput).toBeTruthy();
    expect(capacityInput.getAttribute('min')).toBe('1');
    expect(capacityInput.getAttribute('max')).toBe('20');
  });
});
