import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';

@Component({
  selector: 'ur-login',
  imports: [RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly settings = inject(APP_SETTINGS);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected readonly studentPreviewEnabled = this.settings.previewEnabled && !this.settings.production;

  protected previewStudent(): void {
    if (!this.studentPreviewEnabled) return;
    this.session.enterPreview('student');
    void this.router.navigate(['/student']);
  }
}
