import { Component, ElementRef, effect, inject, input, viewChild, computed } from '@angular/core';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { FormsModule } from '@angular/forms';
import { TeacherClassChanges } from './class-change.service';
import { TeacherRoster } from './roster.service';
import { ChangeTarget, ChangeTiming } from './class-change.model';
import { TutorTextPipe } from './tutor-text.pipe';
import { endTime } from './schedule-time';
@Component({
  selector: 'ur-class-change',
  providers: [TeacherClassChanges, TeacherRoster],
  imports: [FormsModule, TutorTextPipe],
  templateUrl: './class-change.component.html',
  styleUrl: './class-change.component.css',
})
export class ClassChangeComponent {
  readonly changes = inject(TeacherClassChanges);
  private readonly language = inject(LanguagePreference);
  readonly scope = input<'class' | 'batch' | 'session'>('session');
  readonly choices = computed(() =>
    this.changes.choices().filter((choice) => choice.target.kind === this.scope()),
  );
  readonly endTime = endTime;
  private readonly dialogElement = viewChild<ElementRef<HTMLDialogElement>>('confirmation');
  key(target: ChangeTarget): string {
    return JSON.stringify(target);
  }
  select(value: string): void {
    const choice = this.changes.choices().find((c) => this.key(c.target) === value);
    this.changes.select(choice?.target ?? null);
  }
  update(field: keyof ChangeTiming, value: string | number | null): void {
    this.changes.proposed.update((current) => ({ ...current, [field]: value }));
  }
  now(): string {
    return new Intl.DateTimeFormat(this.language.current(), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Colombo',
    }).format(this.changes.account.clock.now());
  }
  ngOnInit(): void {
    if (!this.changes.classes.confirmed() && this.changes.classes.readAvailable)
      this.changes.classes.refresh();
    if (!this.changes.account.dashboard() && this.changes.account.dashboardAvailable)
      this.changes.account.refreshDashboard();
  }
  constructor() {
    effect(() => {
      const dialog = this.dialogElement()?.nativeElement;
      if (!dialog) return;
      if (this.changes.dialog() && !dialog.open) dialog.showModal();
      else if (!this.changes.dialog() && dialog.open) dialog.close();
    });
  }
}
