import { PROTOTYPE_HTML_SCREENS } from '../prototype-screens.data';

export const sampleTeachers = {
  nirmala: { initials: 'NS', name: 'Ms. Nirmala S.', subject: 'Mathematics', district: 'Jaffna', medium: 'Tamil / English', fee: 1500 },
  tharindu: { initials: 'TK', name: 'Mr. Tharindu K.', subject: 'Mathematics', district: 'Colombo', medium: 'Sinhala / English', fee: 1800 },
  sanduni: { initials: 'SR', name: 'Ms. Sanduni R.', subject: 'Science', district: 'Kandy', medium: 'Sinhala / English', fee: 1650 },
  isuru: { initials: 'IM', name: 'Mr. Isuru M.', subject: 'Physics', district: 'Galle', medium: 'Sinhala / English', fee: 2000 },
};

export function sampleTeacherMarkup(screen: 'DS-05' | 'TR-01', key: string | null): string {
  const teacher = key && Object.hasOwn(sampleTeachers, key)
    ? sampleTeachers[key as keyof typeof sampleTeachers]
    : sampleTeachers.nirmala;

  // Only the static sample records above are interpolated into prototype HTML.
  const html = PROTOTYPE_HTML_SCREENS[screen]
    .replace('>NS<', `>${teacher.initials}<`)
    .replaceAll('Ms. Nirmala S.', teacher.name)
    .replaceAll('Mathematics', teacher.subject)
    .replaceAll('Jaffna', teacher.district)
    .replaceAll('Tamil / English', teacher.medium);

  if (screen === 'DS-05') {
    const profile = html.replace('Watch trial video', 'Open teaching preview');
    return teacher === sampleTeachers.nirmala ? profile : profile.replace(
      /<section class="tp-classes">.*?<\/section>/s,
      '<section class="tp-classes"><p>No sample batches are listed for this teacher.</p></section>',
    );
  }

  const preview = html
    .replace('A short teaching clip. No trial booking or request needed.', 'Teaching previews do not require a trial booking or request.')
    .replace(/<section class="tv-video-card">.*?<\/section>/s,
      '<section class="tv-video-card"><div class="tv-video-details"><h3>Preview unavailable</h3><p>No playable teaching clip is available for this sample teacher.</p></div></section>')
    .replace(/<p class="tv-instruction".*?<\/p>/s, '');

  return teacher === sampleTeachers.nirmala ? preview : preview.replace(
    /<section class="tv-decision">.*?<\/section>/s,
    '<div class="tv-actions"><button type="button" class="btn secondary" data-design-target="DS-04">Explore other teachers</button></div>',
  );
}
