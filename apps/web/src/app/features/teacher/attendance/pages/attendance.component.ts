import { Component, ElementRef, effect, inject, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TeacherAttendance } from '../../attendance.service';
import { AttendanceRecord } from '../../attendance.model';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TeacherLiveAttendancePanelComponent } from '../components/live-attendance-panel.component';
@Component({
  selector: 'ur-teacher-attendance',
  providers: [TeacherAttendance],
  imports: [FormsModule, RouterLink, TutorTextPipe, TeacherLiveAttendancePanelComponent],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.css',
})
export class AttendanceComponent {
  readonly attendance = inject(TeacherAttendance);
  private readonly language = inject(LanguagePreference);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('correctionDialog');
  private pendingSession = '';
  constructor() {
    effect(() => {
      const p = this.params();
      untracked(() => {
        this.attendance.selectClass(p.get('classId') ?? '');
        this.attendance.selectBatch(p.get('batchId') ?? '');
        this.pendingSession = p.get('session') ?? '';
      });
    });
    effect(() => {
      const rows = this.attendance.sessions();
      untracked(() => {
        if (this.pendingSession && rows.some((r) => r.reference === this.pendingSession)) {
          this.attendance.selectSession(this.pendingSession);
          this.pendingSession = '';
        }
      });
    });
    effect(() => {
      if (!this.attendance.correction() && this.dialog()?.nativeElement.open)
        this.dialog()?.nativeElement.close();
    });
  }
  ngOnInit(): void {
    if (this.attendance.classes.readAvailable) this.attendance.classes.refresh();
  }
  open(row: AttendanceRecord): void {
    this.attendance.openCorrection(row);
    if (this.attendance.correction()) this.dialog()?.nativeElement.showModal();
  }
  close(): void {
    if (!this.attendance.writing()) this.attendance.closeCorrection();
  }
  confirmLeave(): boolean {
    return !this.attendance.writing();
  }
  timestamp(value: string | null, timezone = this.attendance.selected()?.timezone): string {
    if (!value) return '—';
    try {
      return new Intl.DateTimeFormat(
        this.language.current() === 'en' ? 'en-GB' : this.language.current(),
        {
          timeZone: timezone,
          dateStyle: 'medium',
          timeStyle: 'medium',
        },
      ).format(new Date(value));
    } catch {
      return '—';
    }
  }
  proposedLabel(): string {
    return (
      this.attendance
        .correction()
        ?.correction.options.find((o) => o.key === this.attendance.proposed())?.label ?? ''
    );
  }
}
