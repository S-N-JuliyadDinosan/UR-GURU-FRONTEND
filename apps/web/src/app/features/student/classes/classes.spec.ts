import { Component, Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader, TranslocoService } from '@jsverse/transloco';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { routes as studentRoutes } from '../student.routes';
import { ClassesPageComponent } from './pages/classes.component';
import { ClassDetailPageComponent } from './pages/class-detail.component';
import { ClassCalendarPageComponent } from './pages/class-calendar.component';
import { StudentClassesService } from './services/student-classes.service';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}

const flushAsync = async (): Promise<void> => {
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
};

const EN_DICT: Translation = {
  common: {
    loading: 'Loading…',
    error: 'Error',
    sampleData: 'Sample data',
    empty: 'Empty',
    all: 'All',
    active: 'Active',
    upcoming: 'Upcoming',
    past: 'Past',
    devPreviewData: 'Development preview data · No live API calls',
  },
  classes: {
    title: 'My classes',
    subtitle: 'View your active, upcoming, and past A/L class enrollments.',
    calendarBtn: 'Class calendar',
    backToClasses: '← Back to My classes',
    calendarForward: 'Class calendar →',
    exploreClasses: 'Explore A/L classes',
    noFilterMatches: 'No classes match this filter.',
    showAll: 'Show all classes',
    viewClass: 'View class →',
    activeEnrollments: 'Active enrollments',
    activeDesc: 'Ongoing batches with confirmed seat access.',
    upcomingEnrollments: 'Upcoming enrollments',
    upcomingDesc: 'Reserved batches scheduled to start soon.',
    pastEnrollments: 'Past enrollments',
    pastDesc: 'Completed batches kept for class history.',
    noEnrolled: 'No enrolled classes yet',
    noEnrolledDesc: 'You do not have any active, upcoming, or past batch enrollments yet.',
    exploreTeachers: 'Explore teachers',
    viewCalendar: 'View calendar',
    viewClassDetail: 'View class detail →',
    classAndTeacher: 'Class & teacher',
    accessAndNext: 'Access & next session',
    subject: 'Subject',
    teacher: 'Teacher',
    credential: 'Credential',
    schedule: 'Schedule',
    timezone: 'Timezone',
    batchWindow: 'Batch window',
    capacity: 'Capacity',
    accessStatus: 'Access status',
    enrollmentNote: 'Enrollment note',
    batchReference: 'Batch reference',
    nextSession: 'Next session',
    lessonTopic: 'Lesson topic',
    sessionStatus: 'Session status',
    joinLiveClass: 'Join live class (Unavailable)',
    upcomingSessionsForClass: 'Upcoming sessions for this class',
    allSessionTimes: 'All session times are shown in {{tz}}.',
    openFullCalendar: 'Open full calendar →',
    classAnnouncements: 'Class announcements',
    classNotFound: 'Class not found',
    classNotFoundDesc: 'We could not find an enrolled class matching ID {{classId}}.',
    academicSummaryTitle: 'Grade 12 · Physical Science',
    academicSummarySub: 'Tamil & English medium · Colombo & Online',
    academicYearBadge: 'A/L 2026',
    noUpcomingSession: 'No upcoming session',
    noUpcomingSessionScheduled: 'No upcoming session currently scheduled.',
    none: 'None',
    yourClassTools: 'Your class tools',
    toolScheduleTitle: 'Class schedule',
    toolScheduleDesc: 'View class timetable and upcoming sessions',
    toolMaterialsTitle: 'Study materials',
    toolMaterialsDesc: 'Access notes, PDFs and learning resources',
    toolAiNotesTitle: 'AI revision notes',
    toolAiNotesDesc: 'Generate quick revision notes with AI',
    toolAssignmentsTitle: 'Assignments',
    toolAssignmentsDesc: 'View and submit your class assignments',
  },
  calendar: {
    title: 'Class calendar',
    subtitle: 'Upcoming live sessions with date, time, timezone, and status.',
    agenda: 'Agenda',
    groupedByDate: 'Grouped by date',
    noSessions: 'No upcoming sessions scheduled',
    noSessionsDesc: 'You have no upcoming class sessions right now.',
    date: 'Date',
    time: 'Time',
    timezone: 'Timezone',
    teacher: 'Teacher',
    status: 'Status',
    format: 'Format',
    formatOnlineSample: 'Online · Sample session',
    openClassDetail: 'Open class detail →',
    weekTab: 'Week',
    monthTab: 'Month',
    listTab: 'List',
    sampleTimetable: 'Sample timetable',
    novemberMonth: 'November 2026',
    weekOfNovember: 'Week of November {{day}}, 2026',
    dayClassesHeading: 'November {{day}} classes',
    scheduledCount: '{{count}} scheduled',
    noSampleClassesOnDate: 'No sample classes on this date.',
    viewAction: 'View →',
    viewClassAction: 'View class →',
    allSessionsByDate: 'All Scheduled Sessions by Date',
    sampleDataDisclaimer: 'Sessions are sample prototype data, not live teacher uploads.',
  },
};

const TA_DICT: Translation = {
  ...EN_DICT,
  classes: {
    ...EN_DICT['classes'],
    classAndTeacher: 'வகுப்பும் ஆசிரியரும்',
    accessAndNext: 'அணுகலும் அடுத்த அமர்வும்',
    joinLiveClass: 'நேரலை வகுப்பில் இணைக (கிடைக்கவில்லை)',
  },
};

const SI_DICT: Translation = {
  ...EN_DICT,
  classes: {
    ...EN_DICT['classes'],
    classAndTeacher: 'පන්තිය සහ ගුරුවරයා',
    accessAndNext: 'ප්‍රවේශය සහ ඊළඟ සැසිය',
    joinLiveClass: 'සජීවී පන්තියට සම්බන්ධ වන්න (නොමැත)',
  },
};

const TEST_TRANSLATIONS: Record<string, Translation> = {
  en: EN_DICT,
  ta: TA_DICT,
  si: SI_DICT,
};

@Injectable()
class TestingTranslationLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    return of(TEST_TRANSLATIONS[lang] || TEST_TRANSLATIONS['en']);
  }
}

const translocoTestProvider = provideTransloco({
  config: {
    availableLangs: ['en', 'ta', 'si'],
    defaultLang: 'en',
    reRenderOnLangChange: true,
  },
  loader: TestingTranslationLoader,
});

describe('Student Classes flow (CL-01, CL-02, CL-03)', () => {
  it('registers classes, classes/calendar, and classes/:classId in safe order', () => {
    const classPaths = studentRoutes
      .map((route) => route.path)
      .filter((path): path is string => typeof path === 'string' && path.startsWith('classes'));

    expect(classPaths).toEqual(['classes', 'classes/calendar', 'classes/:classId']);
  });

  it('returns active, upcoming, and past fixture enrollments only in dev preview mode', async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_SETTINGS,
          useValue: { production: false, apiBaseUrl: '/api/v1', previewEnabled: true },
        },
      ],
    });

    const service = TestBed.inject(StudentClassesService);
    const enrollments = await service.getEnrollments();

    expect(enrollments.map((item) => item.enrollmentStatus)).toEqual([
      'active',
      'active',
      'upcoming',
      'past',
    ]);
    expect(enrollments.map((item) => item.classId)).toContain('cls-math-12-active');

    const detail = await service.getClassDetail('cls-math-12-active');
    expect(detail?.teacherName).toBe('Ms. Nirmala S.');

    const missing = await service.getClassDetail('unknown-class-id');
    expect(missing).toBeNull();

    const sessions = await service.getUpcomingSessions();
    expect(sessions.length).toBeGreaterThan(0);
    expect(sessions.every((session) => session.timezone.includes('Asia/Colombo'))).toBe(true);
  });

  it('disables fixture data when production is true or previewEnabled is false', async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_SETTINGS,
          useValue: { production: true, apiBaseUrl: '/api/v1', previewEnabled: false },
        },
      ],
    });

    const service = TestBed.inject(StudentClassesService);
    expect(service.isPreviewMode).toBe(false);
    await expect(service.getEnrollments()).rejects.toThrow(/unavailable/i);
    await expect(service.getClassDetail('cls-math-12-active')).rejects.toThrow(/unavailable/i);
    await expect(service.getUpcomingSessions()).rejects.toThrow(/unavailable/i);
  });

  it('CL-01 renders active, upcoming, and past enrollments plus loading, empty, and error/retry states', async () => {
    TestBed.configureTestingModule({
      imports: [ClassesPageComponent],
      providers: [
        translocoTestProvider,
        provideRouter([{ path: '**', component: DummyRouteComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: false, apiBaseUrl: '/api/v1', previewEnabled: true },
        },
      ],
    });

    const fixture = TestBed.createComponent(ClassesPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Loading…');

    await flushAsync();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('My classes');
    expect(text).not.toContain('DEV 4 · R1 · BR-05 · CL-01');
    expect(text).not.toContain('Grade 12 · Physical Science');
    expect(text).toContain('Active enrollments');
    expect(text).toContain('Upcoming enrollments');
    expect(text).toContain('Past enrollments');
    expect(text).toContain('Combined Mathematics');
    expect(text).toContain('Chemistry');
    expect(text).toContain('Physics');

    const viewClassLink = fixture.nativeElement.querySelector('a.btn-view-class') as HTMLAnchorElement | null;
    expect(viewClassLink?.getAttribute('href')).toContain('batchId=');

    fixture.componentInstance.setFilter('upcoming');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Chemistry');
    expect(fixture.nativeElement.textContent).not.toContain('Active enrollments');

    await fixture.componentInstance.load('empty');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No enrolled classes yet');
    expect(fixture.nativeElement.querySelector('a[href="/student/subjects"]')?.textContent).toContain('Explore A/L classes');

    await fixture.componentInstance.load('error');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Could not load your enrolled classes');

    fixture.componentInstance.retry();
    await flushAsync();
    fixture.componentInstance.setFilter('all');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Combined Mathematics');

    // Filtered-empty state when a status filter has 0 matching enrollments
    fixture.componentInstance.state.set({
      status: 'success',
      data: [
        {
          classId: 'cls-single',
          batchId: 'batch-single',
          title: 'Organic Chemistry Revision',
          subject: 'Chemistry',
          stream: 'BIO',
          grade: 'Grade 13',
          medium: 'Tamil',
          syllabusVersion: '2019',
          teacherName: 'Sharmila Karunakaran',
          teacherCredential: 'B.Sc.',
          enrollmentStatus: 'active',
          accessStatus: 'active',
          accessStatusLabel: 'Active',
          accessNote: '',
          scheduleSummary: 'Sat 4:00 PM',
          timezone: 'Asia/Colombo',
          batchWindow: 'Revision batch',
          capacityLabel: '',
          nextSession: null,
          joinStatusText: '',
        },
      ],
    });
    fixture.componentInstance.setFilter('past');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No classes match this filter.');
    (fixture.nativeElement.querySelector('.empty-state-card button.btn-secondary') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.activeFilter()).toBe('all');
    expect(fixture.nativeElement.textContent).toContain('Organic Chemistry Revision');
  });

  it('CL-02 renders enrolled class detail, disabled Join button, and unknown-class state', async () => {
    const paramMap$ = new BehaviorSubject(convertToParamMap({ classId: 'cls-math-12-active' }));

    TestBed.configureTestingModule({
      imports: [ClassDetailPageComponent],
      providers: [
        translocoTestProvider,
        provideRouter([{ path: '**', component: DummyRouteComponent }]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: paramMap$.asObservable() },
        },
        {
          provide: APP_SETTINGS,
          useValue: { production: false, apiBaseUrl: '/api/v1', previewEnabled: true },
        },
      ],
    });

    const fixture = TestBed.createComponent(ClassDetailPageComponent);
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Combined Mathematics · Grade 12 Theory');
    expect(el.textContent).toContain('Ms. Nirmala S.');
    expect(el.textContent).toContain('Active enrollment · Access granted');
    expect(el.textContent).toContain('Back to My classes');
    expect(el.textContent).toContain('Class calendar');

    const joinLink = el.querySelector('a[href^="/student/live-class?"]') as HTMLAnchorElement | null;
    expect(joinLink).not.toBeNull();
    expect(el.textContent).toContain('Live classroom join is disabled in this milestone');

    paramMap$.next(convertToParamMap({ classId: 'does-not-exist' }));
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    expect(el.textContent).toContain('Class not found');
    expect(el.textContent).toContain('does-not-exist');
  });

  it('CL-02 switches language dynamically to Tamil and Sinhala', async () => {
    const paramMap$ = new BehaviorSubject(convertToParamMap({ classId: 'cls-math-12-active' }));

    TestBed.configureTestingModule({
      imports: [ClassDetailPageComponent],
      providers: [
        translocoTestProvider,
        provideRouter([{ path: '**', component: DummyRouteComponent }]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: paramMap$.asObservable() },
        },
        {
          provide: APP_SETTINGS,
          useValue: { production: false, apiBaseUrl: '/api/v1', previewEnabled: true },
        },
      ],
    });

    const fixture = TestBed.createComponent(ClassDetailPageComponent);
    const transloco = TestBed.inject(TranslocoService);
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    // Switch to Tamil
    transloco.setActiveLang('ta');
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    const elTa = fixture.nativeElement as HTMLElement;
    expect(elTa.textContent).toContain('வகுப்பும் ஆசிரியரும்');
    expect(elTa.textContent).toContain('அணுகலும் அடுத்த அமர்வும்');
    expect(elTa.textContent).toContain('நேரலை வகுப்பில் இணைக');

    // Switch to Sinhala
    transloco.setActiveLang('si');
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    const elSi = fixture.nativeElement as HTMLElement;
    expect(elSi.textContent).toContain('පන්තිය සහ ගුරුවරයා');
    expect(elSi.textContent).toContain('ප්‍රවේශය සහ ඊළඟ සැසිය');
    expect(elSi.textContent).toContain('සජීවී පන්තියට සම්බන්ධ වන්න');
  });

  it('CL-03 renders upcoming sessions with date, time, timezone, status, and detail links', async () => {
    TestBed.configureTestingModule({
      imports: [ClassCalendarPageComponent],
      providers: [
        translocoTestProvider,
        provideRouter([{ path: '**', component: DummyRouteComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: false, apiBaseUrl: '/api/v1', previewEnabled: true },
        },
      ],
    });

    const fixture = TestBed.createComponent(ClassCalendarPageComponent);
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Sat, 28 Nov 2026');
    expect(el.textContent).toContain('09:00 AM – 11:00 AM');
    expect(el.textContent).toContain('Asia/Colombo (UTC+05:30)');
    expect(el.textContent).toContain('Scheduled');

    const firstSessionLink = el.querySelector('a.session-card') as HTMLAnchorElement | null;
    expect(firstSessionLink?.getAttribute('href')).toContain('/student/classes/cls-math-12-active');

    fixture.componentInstance.setViewMode('by-date');
    fixture.detectChanges();
    expect(el.textContent).toContain('Wed, 02 Dec 2026');

    await fixture.componentInstance.load('empty');
    fixture.detectChanges();
    expect(el.textContent).toContain('No upcoming sessions scheduled');

    await fixture.componentInstance.load('error');
    fixture.detectChanges();
    expect(el.textContent).toContain('Could not load the class calendar');
  });
});
