import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TutorTextPipe } from '../../tutor-text.pipe';
@Component({
  selector: 'ur-tutor-inbox',
  imports: [RouterLink, TutorTextPipe],
  templateUrl: './inbox.component.html',
  styleUrl: './inbox.component.css',
})
export class InboxComponent {
  protected readonly channel = signal<'admin' | 'students'>('admin');
}
