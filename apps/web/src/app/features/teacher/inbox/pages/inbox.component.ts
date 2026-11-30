import { TutorSessionState } from '../../session-state.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

const conversations = [
  {
    id: 'admin',
    name: 'Admin',
    opening: 'Official communication channel with platform administration.',
  },
];
interface Reply {
  conversation: string;
  text: string;
  time: number;
  id: string;
}

@Component({
  selector: 'ur-tutor-inbox',
  imports: [TutorTextPipe, RouterLink],
  templateUrl: './inbox.component.html',
  styleUrl: './inbox.component.css',
})
export class InboxComponent {
  protected readonly preview = inject(SessionService).previewRole;
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  readonly selected = computed(() =>
    conversations.find((c) => c.id === this.params().get('conversation')),
  );
  readonly threads = conversations;
  protected readonly replies = inject(TutorSessionState).field<Reply[]>('admin-messages', []);
  protected readonly visibleReplies = computed(() =>
    this.replies().filter((r) => r.conversation === this.selected()?.id),
  );
  protected readonly error = signal('');

  protected latest(id: string, opening: string): string {
    return (
      this.replies()
        .filter((r) => r.conversation === id)
        .at(-1)?.text ?? opening
    );
  }

  protected send(event: SubmitEvent, input: HTMLTextAreaElement): void {
    event.preventDefault();
    const thread = this.selected();
    const text = input.value.trim();
    if (!thread || this.preview() !== 'teacher') return;
    if (!text) {
      input.setCustomValidity('Enter a message.');
      input.reportValidity();
      return;
    }
    const reply: Reply = {
      id: crypto.randomUUID(),
      conversation: thread.id,
      text,
      time: Date.now(),
    };
    this.replies.update((rows) => [...rows, reply]);
    this.error.set('');
    input.value = '';
    input.focus();
  }
}
