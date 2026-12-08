import { TranslocoPipe } from '@jsverse/transloco';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, UpdateStudentProfilePayload } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { UserMe } from '@ur/models/session';

@Component({
  selector: 'ur-student-profile',
  imports: [ReactiveFormsModule, RouterLink, TranslocoPipe],
  template: `
    <div class="profile-page">
      <a class="back" routerLink="/student/dashboard">{{ 'back' | transloco }}</a>
      <h1>{{ 'myProfile' | transloco }}</h1>
      <p class="subtitle">{{ 'profileHint' | transloco }}</p>

      <section class="card identity" [attr.aria-label]="'studentAccount' | transloco">
        <span class="avatar" aria-hidden="true">{{ initials }}</span>
        <div>
          <strong>{{ user?.fullName || ('student' | transloco) }}</strong>
          @if (user?.grade && user?.medium) {
            <p>{{ 'gradeAndMedium' | transloco: { grade: user?.grade, medium: ((user?.medium || '').toLowerCase() | transloco) } }}</p>
          }
          <span class="badge">{{ 'studentAccount' | transloco }}</span>
        </div>
      </section>

      <h2>{{ 'academicDetails' | transloco }}</h2>
      <section class="card">
        <dl>
          <div><dt>{{ 'grade' | transloco }}</dt><dd>{{ user?.grade ?? ('notSelected' | transloco) }}</dd></div>
          <div><dt>{{ 'learningMedium' | transloco }}</dt><dd>{{ user?.medium ? ((user?.medium || '').toLowerCase() | transloco) : ('notSelected' | transloco) }}</dd></div>
          @if (user?.school) { <div><dt>{{ 'school' | transloco }}</dt><dd>{{ user?.school }}</dd></div> }
          @if (user?.district) { <div><dt>{{ 'district' | transloco }}</dt><dd>{{ user?.district }}</dd></div> }
        </dl>
        <button type="button" class="secondary" [disabled]="!loaded || saving"
          [attr.aria-expanded]="editing" (click)="edit()">{{ 'editAcademic' | transloco }}</button>

        @if (editing) {
          <form [formGroup]="form" (ngSubmit)="save()">
            <label>{{ 'grade' | transloco }}
              <select formControlName="grade">
                <option [ngValue]="12">{{ 'grade12' | transloco }}</option>
                <option [ngValue]="13">{{ 'grade13' | transloco }}</option>
              </select>
            </label>
            <label>{{ 'learningMedium' | transloco }}
              <select formControlName="medium">
                <option value="Tamil">{{ 'tamil' | transloco }}</option><option value="Sinhala">{{ 'sinhala' | transloco }}</option><option value="English">{{ 'english' | transloco }}</option>
              </select>
            </label>
            <label>{{ 'school' | transloco }} <input formControlName="school"></label>
            <label>{{ 'district' | transloco }}
              <select formControlName="district">
                <option value="">{{ 'selectDistrict' | transloco }}</option>
                @for (district of districts; track district) { <option>{{ district }}</option> }
              </select>
            </label>
            <div class="actions">
              <button type="button" class="secondary" [disabled]="saving" (click)="editing = false">{{ 'cancel' | transloco }}</button>
              <button type="submit" [disabled]="saving || form.invalid || !hasChanges()">{{ (saving ? 'saving' : 'saveChanges') | transloco }}</button>
            </div>
          </form>
        }
        @if (message) {
          <p role="status">{{ message }}</p>
          @if (!loaded) {
            <button type="button" class="secondary" (click)="loadProfile()">Retry</button>
          }
        }
      </section>

      <h2>{{ 'account' | transloco }}</h2>
      <nav class="account" [attr.aria-label]="'account' | transloco">
        <a routerLink="/student/payments" [queryParams]="{screen: 'PY-05'}">{{ 'paymentHistory' | transloco }} <span aria-hidden="true">›</span></a>
        <a routerLink="/auth/language" [queryParams]="{ from: 'profile' }">{{ 'languageChange' | transloco }} <span aria-hidden="true">›</span></a>
        <a routerLink="/student/account-settings">{{ 'accountSettings' | transloco }} <span aria-hidden="true">›</span></a>
        <a routerLink="/student/support">{{ 'helpSupport' | transloco }} <span aria-hidden="true">›</span></a>
      </nav>
      <button class="logout" type="button" [disabled]="signingOut" (click)="logout()">{{ 'logOut' | transloco }} <span aria-hidden="true">→</span></button>
      @if (logoutError) { <p role="alert">{{ logoutError }}</p> }
    </div>
  `,
  styles: [`
    .profile-page { width:100%; box-sizing:border-box; padding:24px clamp(16px, 4vw, 54px) 40px; }
    .back { display:inline-block; padding:9px 0; font-weight:700; color:#164cce; }
    h1 { margin:10px 0 6px; font-size:clamp(1.8rem,4vw,2.5rem); }
    h2 { margin:22px 0 10px; font-size:1.15rem; }
    p { margin:6px 0; color:#526487; }
    .subtitle { margin-bottom:22px; }
    .card, .account a, .logout { background:#fff; border:1px solid #cfe0f8; border-radius:16px; box-shadow:0 4px 16px #0d37850c; }
    .card { padding:clamp(16px, 2.5vw, 24px); }
    .card:not(.identity) { background:#fffffff0; }
    .identity { display:flex; gap:14px; align-items:center; }
    .identity > div { min-width:0; overflow-wrap:anywhere; }
    .identity strong { font-size:1.12rem; }
    .avatar { display:grid; place-items:center; flex:none; width:56px; height:56px; border-radius:14px; background:linear-gradient(135deg,#e9f4ff,#c5ddfb); color:#1844a3; font-weight:800; }
    .badge { display:inline-block; margin-top:5px; border-radius:8px; padding:4px 8px; background:#edf2fa; font-size:.72rem; }
    dl { margin:0 0 14px; }
    dl div { display:flex; justify-content:space-between; gap:12px; padding:12px 0; border-bottom:1px solid #edf2fa; }
    dd { margin:0; font-weight:700; text-align:end; overflow-wrap:anywhere; }
    form { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; padding-top:16px; }
    label { display:grid; gap:6px; }
    input, select { width:100%; min-width:0; box-sizing:border-box; padding:10px; border:1px solid #d6e4f7; border-radius:9px; background:#fff; }
    button { padding:9px 14px; min-height:44px; border-radius:10px; color:white; background:var(--dev3-action-gradient); border:1px solid transparent; cursor:pointer; }
    button:disabled { opacity:.55; cursor:default; }
    .secondary { color:#164cce; background:#fff; border-color:#bfd5f6; }
    .actions { grid-column:1/-1; display:flex; justify-content:flex-end; gap:8px; }
    .account { display:grid; gap:8px; }
    .account a, .logout { display:flex; justify-content:space-between; align-items:center; padding:12px 16px; min-height:44px; font-weight:700; }
    .account a { color:#15264a; }
    .logout { width:100%; margin-top:12px; color:#a6263a; }
    @media (max-width:520px) { form { grid-template-columns:1fr; } }
  `],
})
export class ProfilePageComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  user: UserMe | undefined;
  editing = false;
  loaded = false;
  saving = false;
  signingOut = false;
  message = '';
  logoutError = '';

  readonly districts = [
    'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha',
    'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala',
    'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa',
    'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
  ];

  readonly form = this.fb.nonNullable.group({
    grade: [12, Validators.required],
    medium: ['Tamil', Validators.required],
    school: [''],
    district: [''],
  });

  get initials(): string {
    return this.user?.fullName?.trim().split(/\s+/).slice(0, 2).map(name => name[0]).join('').toUpperCase() || 'S';
  }

  ngOnInit(): void {
    this.user = this.session.current()?.user;
    if (!this.session.current()) return;
    this.loadProfile();
  }

  loadProfile(): void {
    this.message = '';
    this.auth.getMe().subscribe({
      next: user => { this.user = user; this.loaded = true; },
      error: () => { this.message = 'Could not load your profile.'; },
    });
  }

  edit(): void {
    if (this.editing) { this.editing = false; return; }
    this.form.reset({ grade: this.user?.grade ?? 12, medium: this.user?.medium ?? 'Tamil',
      school: this.user?.school ?? '', district: this.user?.district ?? '' });
    this.message = '';
    this.editing = true;
  }

  private changes(): UpdateStudentProfilePayload {
    const { grade, medium, school, district } = this.form.getRawValue();
    const patch: UpdateStudentProfilePayload = {};
    if (grade !== (this.user?.grade ?? 12)) patch.grade = grade;
    if (medium !== (this.user?.medium ?? 'Tamil')) patch.medium = medium;
    if (school.trim() !== (this.user?.school ?? '')) patch.school = school.trim();
    if (district.trim() !== (this.user?.district ?? '')) patch.district = district.trim();
    return patch;
  }

  hasChanges(): boolean { return Object.keys(this.changes()).length > 0; }

  save(): void {
    if (!this.loaded || !this.editing || this.saving || this.form.invalid) return;
    const patch = this.changes();
    if (Object.keys(patch).length === 0) return;
    this.saving = true;
    this.message = '';
    this.auth.updateStudentProfile(patch).subscribe({
      next: () => {
        this.user = this.session.current()?.user;
        this.saving = false;
        this.editing = false;
        this.message = 'Profile updated.';
      },
      error: () => { this.saving = false; this.message = 'Could not update your profile.'; },
    });
  }

  logout(): void {
    if (this.signingOut) return;
    if (!this.session.current()) {
      this.session.clear();
      void this.router.navigate(['/student/login']);
      return;
    }
    this.signingOut = true;
    this.logoutError = '';
    this.auth.logout().subscribe({
      next: () => { void this.router.navigate(['/student/login']); },
      error: () => { this.signingOut = false; this.logoutError = 'Could not log out. Please try again.'; },
    });
  }
}
