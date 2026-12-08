export interface CurriculumStreamOption {
  id: string;
  name: string;
}

export interface CurriculumSubjectOption {
  id: string;
  name: string;
}

export const BIO_STREAM_ID = '44444444-4444-4444-4444-444444444444';
export const MATHS_STREAM_ID = '55555555-5555-5555-5555-555555555555';
export const COMMERCE_STREAM_ID = 'stream-commerce';
export const ARTS_STREAM_ID = 'stream-arts';
export const TECH_STREAM_ID = 'stream-technology';

export const BIOLOGY_SUBJECT: CurriculumSubjectOption = {
  id: '66666666-6666-6666-6666-666666666661', name: 'Biology',
};
export const COMBINED_MATHEMATICS_SUBJECT: CurriculumSubjectOption = {
  id: '66666666-6666-6666-6666-666666666664', name: 'Combined Mathematics',
};

export const FALLBACK_CURRICULUM_STREAMS: readonly CurriculumStreamOption[] = [
  { id: BIO_STREAM_ID, name: 'Biological Science' },
  { id: MATHS_STREAM_ID, name: 'Physical Science' },
  { id: COMMERCE_STREAM_ID, name: 'Commerce' },
  { id: ARTS_STREAM_ID, name: 'Arts' },
  { id: TECH_STREAM_ID, name: 'Technology' },
];

export const FALLBACK_STREAM_SUBJECTS: Readonly<Record<string, readonly CurriculumSubjectOption[]>> = {
  [BIO_STREAM_ID]: [
    BIOLOGY_SUBJECT,
    { id: '66666666-6666-6666-6666-666666666662', name: 'Chemistry' },
    { id: '66666666-6666-6666-6666-666666666663', name: 'Physics' },
    { id: 'sub-agri', name: 'Agricultural Science' },
  ],
  [MATHS_STREAM_ID]: [
    COMBINED_MATHEMATICS_SUBJECT,
    { id: '66666666-6666-6666-6666-666666666663', name: 'Physics' },
    { id: '66666666-6666-6666-6666-666666666662', name: 'Chemistry' },
    { id: 'sub-ict', name: 'ICT' },
  ],
  [COMMERCE_STREAM_ID]: [
    { id: 'sub-accounting', name: 'Accounting' },
    { id: 'sub-business', name: 'Business Studies' },
    { id: 'sub-economics', name: 'Economics' },
    { id: 'sub-ict', name: 'ICT' },
  ],
  [ARTS_STREAM_ID]: [
    { id: 'sub-history', name: 'History' },
    { id: 'sub-geography', name: 'Geography' },
    { id: 'sub-polsci', name: 'Political Science' },
    { id: 'sub-economics', name: 'Economics' },
    { id: 'sub-logic', name: 'Logic & Scientific Method' },
    { id: 'sub-media', name: 'Communication & Media Studies' },
    { id: 'sub-tamil', name: 'Tamil' },
    { id: 'sub-sinhala', name: 'Sinhala' },
    { id: 'sub-english', name: 'English' },
  ],
  [TECH_STREAM_ID]: [
    { id: 'sub-etech', name: 'Engineering Technology' },
    { id: 'sub-btech', name: 'Biosystems Technology' },
    { id: 'sub-sft', name: 'Science for Technology' },
    { id: 'sub-ict', name: 'ICT' },
    { id: 'sub-agri', name: 'Agricultural Science' },
  ],
};

export function getFallbackSubjectsForStream(streamId: string): CurriculumSubjectOption[] {
  return [...(FALLBACK_STREAM_SUBJECTS[streamId] ?? [])];
}
