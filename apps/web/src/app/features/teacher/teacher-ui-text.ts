/** UI dictionary formatting only. Do not pass original academic or user-generated content here. */
import { tutorTranslations } from './tutor-translations';
export function teacherUiText(
  value: string,
  language: 'en' | 'ta' | 'si',
  parameters: Readonly<Record<string, string | number>> = {},
): string {
  const translated =
    language === 'en'
      ? value
      : (tutorTranslations[value.trim()]?.[language === 'ta' ? 0 : 1] ?? value);
  return translated.replace(/\{\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}\}/g, (token, key) =>
    Object.prototype.hasOwnProperty.call(parameters, key) ? String(parameters[key]) : token,
  );
}
