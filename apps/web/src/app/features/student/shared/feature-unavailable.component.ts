import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'ur-student-feature-unavailable',
  imports: [RouterLink],
  template: `
    <section class="unavailable-card" aria-labelledby="unavailable-title">
      <p class="eyebrow">UR GURU Student Portal</p>
      <h1 id="unavailable-title">{{ title }}</h1>
      <p class="message">{{ description }}</p>
      <a routerLink="/student/dashboard" class="back-link">Back to Home</a>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      padding: 28px 32px;
    }
    .unavailable-card {
      max-width: 560px;
      padding: 28px;
      background: #ffffff;
      border: 1px solid #d6e4f8;
      border-radius: 16px;
      color: #0e1d44;
    }
    .eyebrow {
      margin: 0 0 8px;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #465b83;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 1.45rem;
      font-weight: 700;
    }
    .message {
      margin: 0 0 20px;
      color: #465b83;
      line-height: 1.55;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      padding: 10px 18px;
      border-radius: 10px;
      background: #2458dd;
      color: #ffffff;
      font-weight: 600;
      font-size: 0.9rem;
      text-decoration: none;
    }
    .back-link:hover {
      background: #1d49bc;
    }
  `],
})
export class FeatureUnavailableComponent {
  private readonly route = inject(ActivatedRoute);
  readonly title = (this.route.snapshot.data['title'] as string) || 'Feature Unavailable';
  readonly description =
    (this.route.snapshot.data['description'] as string) ||
    'This feature is not yet implemented in the student portal.';
}
