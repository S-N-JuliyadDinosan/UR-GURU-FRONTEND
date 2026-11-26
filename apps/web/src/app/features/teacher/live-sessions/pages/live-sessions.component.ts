import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'ur-teacher-live-sessions',
  imports: [TutorTextPipe, RouterLink],
  templateUrl: './live-sessions.component.html',
  styleUrl: './live-sessions.component.css',
})
export class LiveSessionsPageComponent {
  protected readonly lesson = inject(ActivatedRoute).snapshot.queryParamMap.get('lesson');
  protected readonly message = signal('');
}
