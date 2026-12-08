import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StudentLivePanelComponent } from '../components/student-live-panel.component';

@Component({
  selector: 'ur-student-live-class',
  imports: [RouterLink, StudentLivePanelComponent],
  template: `
    <main class="classroom">
      <a routerLink="/student/classes">← My Classes</a>
      <h1>Live Classroom</h1>
      <ur-student-live-panel />
    </main>
  `,
  styles: [`
    .classroom { max-width: 1420px; margin: 0 auto; padding: clamp(12px, 2vw, 24px); }
    h1 { margin: 8px 0 14px; color: #10224a; font-size: clamp(1.4rem, 2.4vw, 2rem); }
  `],
})
export class LiveClassPageComponent {}
