import { teacherUiText } from './teacher-ui-text';
import { Pipe, PipeTransform, inject } from '@angular/core';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { tutorTranslations } from './tutor-translations';
@Pipe({ name: 'tutorText', pure: false })
export class TutorTextPipe implements PipeTransform {
  private readonly language = inject(LanguagePreference);
  transform(value: unknown, parameters: Readonly<Record<string, string | number>> = {}): string {
    if (value === null || value === undefined) return '';
    const text = String(value),
      lang = this.language.current();
    if (lang === 'en') return teacherUiText(text, lang, parameters);
    const index = lang === 'ta' ? 0 : 1;
    const direct = tutorTranslations[text.trim()]?.[index];
    if (direct) return teacherUiText(text, lang, parameters);
    const gradeSubject = text.match(
      /^(Grade (?:12|13)) (Biology|Physics|Chemistry|Combined Mathematics)$/,
    );
    if (gradeSubject)
      return (
        (tutorTranslations[gradeSubject[1]]?.[index] ?? gradeSubject[1]) +
        ' ' +
        (tutorTranslations[gradeSubject[2]]?.[index] ?? gradeSubject[2])
      );
    if (/^\d+ awaiting review$/.test(text))
      return text.split(' ')[0] + ' ' + tutorTranslations['Awaiting review'][index];
    if (/^View /.test(text))
      return (
        tutorTranslations['View'][index] +
        ' ' +
        (tutorTranslations[text.slice(5)]?.[index] ?? text.slice(5))
      );
    const savedDocuments = text.match(/^(\d+) documents saved · Application Draft$/);
    if (savedDocuments)
      return (
        savedDocuments[1] +
        ' ' +
        tutorTranslations['documents saved'][index] +
        ' · ' +
        tutorTranslations['Application Draft'][index]
      );
    const localSubmissions = text.match(/^(\d+) local submissions$/);
    if (localSubmissions)
      return localSubmissions[1] + ' ' + tutorTranslations['local submissions'][index];
    if (text.startsWith('Submitted · '))
      return tutorTranslations['Submitted'][index] + ' · ' + text.slice(12);
    const subjects = text.split(', ');
    if (
      subjects.every((subject) =>
        [
          'Biology',
          'Chemistry',
          'Physics',
          'Combined Mathematics',
          'Tamil',
          'English',
          'Sinhala',
        ].includes(subject),
      )
    )
      return subjects.map((subject) => tutorTranslations[subject][index]).join(', ');
    return text;
  }
}
