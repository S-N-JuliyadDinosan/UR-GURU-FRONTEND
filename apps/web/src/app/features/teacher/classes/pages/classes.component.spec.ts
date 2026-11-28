import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { expect, it, describe } from 'vitest';
import { ClassesPageComponent } from './classes.component';
import { APP_SETTINGS } from '@ur/core/config/app-settings';

describe('ClassesPageComponent', () => {
  it('enforces capacity limits (1-20), rejects out-of-range/decimal values, and displays platform pricing as readonly', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/classes', component: ClassesPageComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
        },
      ],
    });

    const harness = await RouterTestingHarness.create('/teacher/classes?step=create');
    const fixture = TestBed.createComponent(ClassesPageComponent);
    const component = fixture.componentInstance;

    // Test capacity validation method directly for required values: 0, 1, 20, 21, 30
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

    // Test decimal values
    expect(component.validateCapacity(10.5)).toBe(false);
    expect(component.validateCapacity('invalid')).toBe(false);

    // Verify UI slider attributes
    harness.detectChanges();
    const capacityInput =
      harness.routeNativeElement!.querySelector<HTMLInputElement>('input[name=capacity]')!;
    expect(capacityInput).toBeTruthy();
    expect(capacityInput.getAttribute('min')).toBe('1');
    expect(capacityInput.getAttribute('max')).toBe('20');

    // Verify platform pricing input is readonly and contains platform notice
    const pricingInput =
      harness.routeNativeElement!.querySelector<HTMLInputElement>('input[readonly]')!;
    expect(pricingInput).toBeTruthy();
    expect(pricingInput.readOnly).toBe(true);
    expect(pricingInput.value).toContain('Platform-controlled');

    // Verify no editable price or billing selector exists
    expect(harness.routeNativeElement!.querySelector('input[name=price]')).toBeNull();
    expect(harness.routeNativeElement!.querySelector('select[name=billing]')).toBeNull();
  });
});
