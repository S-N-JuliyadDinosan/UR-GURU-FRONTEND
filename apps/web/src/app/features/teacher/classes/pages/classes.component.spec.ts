import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { expect, it, describe } from 'vitest';
import { ClassesPageComponent } from './classes.component';
import { TutorDraftService } from '../../tutor-draft.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';

describe('ClassesPageComponent', () => {
  it('shows the fields needed to create a class with registered teaching preferences', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/classes', component: ClassesPageComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
        },
      ],
    });

    const tutor = TestBed.inject(TutorDraftService);
    tutor.preferences.set({
      grades: [],
      stream: 'Biological Science (Bio)',
      medium: 'Tamil',
      qualification: '',
    });
    tutor.subjects.set(['Physics']);
    const harness = await RouterTestingHarness.create('/teacher/classes?step=create');
    const form = harness.routeNativeElement!.querySelector('form')!;

    expect(harness.routeNativeElement!.querySelector('h1')!.textContent).toContain('Create New Class');
    expect(Array.from(form.elements)
      .filter((element) => element.matches('input, select, textarea'))
      .map((element) => element.getAttribute('name')))
      .toEqual(['title', 'grade', 'medium', 'subject', 'description', 'hourlyRateSlider', 'hourlyRateAmount']);
    const slider = form.querySelector<HTMLInputElement>('input[name=hourlyRateSlider]')!;
    expect(slider.min).toBe('100');
    expect(slider.max).toBe('500');
    expect(form.textContent).toContain('20%');
    expect(form.querySelector('input[name=title]')!.getAttribute('maxlength')).toBe('200');
    expect(form.querySelector('textarea[name=description]')!.getAttribute('maxlength')).toBe('2000');

    const grade = form.querySelector<HTMLSelectElement>('select[name=grade]')!;
    expect(Array.from(grade.options, (option) => option.value)).toEqual(['', 'Grade 12', 'Grade 13']);
    expect(grade.value).toBe('');
    expect(grade.required).toBe(true);

    expect(form.querySelector<HTMLSelectElement>('select[name=medium]')!.value).toBe('Tamil');
    expect(form.querySelector<HTMLSelectElement>('select[name=subject]')!.value).toBe('Physics');
  });
});
