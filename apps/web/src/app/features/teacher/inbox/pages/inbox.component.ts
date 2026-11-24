import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

const conversations = [
  { id: 'kavitha', name: 'Kavitha S.', opening: 'Sir, will today’s class cover quadratic equations?' },
  { id: 'nimal', name: 'Nimal P.', opening: 'Thank you for the lesson notes!' },
  { id: 'admin', name: 'Admin', opening: '' },
];
const prefix = 'ur-guru.teacher-preview.inbox.';
interface Reply { conversation: string; text: string; time: number; id: string; }

@Component({
  selector: 'ur-tutor-inbox',
  imports: [RouterLink],
  templateUrl: './inbox.component.html',
  styleUrl: './inbox.component.css',
})
export class InboxComponent {
  protected readonly preview = inject(SessionService).previewRole;
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  protected readonly selected = computed(() => conversations.find(c => c.id === this.params().get('conversation')));
  protected readonly threads = conversations.filter(c => c.id !== 'admin');
  protected readonly replies = signal<Reply[]>([]);
  protected readonly visibleReplies = computed(() => this.replies().filter(r => r.conversation === this.selected()?.id));
  protected readonly error = signal('');

  constructor() {
    if (this.preview() !== 'teacher') return;
    try {
      const saved: Reply[] = [];
      for (const key of Object.keys(localStorage).filter(key => key.startsWith(prefix))) {
        try {
          const row = JSON.parse(localStorage.getItem(key) ?? 'null');
          if (row && key === prefix + row.id && typeof row.text === 'string' && Number.isFinite(row.time)
            && conversations.some(c => c.id === row.conversation)) saved.push(row);
        } catch { /* Other messages can still be loaded. */ }
      }
      this.replies.set(saved.sort((a, b) => a.time - b.time));
    } catch { this.error.set('Browser message storage is unavailable.'); }
  }

  protected latest(id: string, opening: string): string {
    return this.replies().filter(r => r.conversation === id).at(-1)?.text ?? opening;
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
    const reply: Reply = { id: crypto.randomUUID(), conversation: thread.id, text, time: Date.now() };
    try {
      localStorage.setItem(prefix + reply.id, JSON.stringify(reply));
      this.replies.update(rows => [...rows, reply]);
      this.error.set('');
      input.value = '';
      input.focus();
    } catch { this.error.set('Could not save this message in your browser.'); }
  }
}
