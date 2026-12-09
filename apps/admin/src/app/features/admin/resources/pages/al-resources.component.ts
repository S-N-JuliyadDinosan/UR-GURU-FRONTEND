import { CommonModule } from '@angular/common';
import { HttpClient, HttpEventType, HttpParams } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import {
  AdminPageHeaderComponent,
  AdminStatePanelComponent,
  AdminStatusBadgeComponent,
} from '../../shared/admin-ui.components';

export type AdminCatalogCategory = 'ResourceBook' | 'SubjectNote' | 'ShortNote';
export type AdminCatalogStatus = 'Draft' | 'Published' | 'Unpublished' | 'Archived';
export type AdminCatalogSourceType = 'ExternalUrl' | 'UploadedPdf';

export interface AdminCatalogSubject {
  id: string;
  code?: string;
  name: string;
}

export interface AdminCatalogResourceItem {
  id: string;
  title: string;
  category: AdminCatalogCategory;
  subjectId: string;
  subjectName: string;
  medium: string;
  publisherOrSource: string;
  description?: string | null;
  unitRange?: string | null;
  syllabusEdition?: string | null;
  sourceType: AdminCatalogSourceType;
  externalUrl?: string | null;
  originalFileName?: string | null;
  contentType?: string | null;
  fileSizeBytes?: number | null;
  hasUploadedPdf: boolean;
  redistributionBasis?: string | null;
  version: number;
  status: AdminCatalogStatus;
  createdAtUtc: string;
  updatedAtUtc: string;
  publishedAtUtc?: string | null;
}

interface AdminCatalogPageResponse {
  items: AdminCatalogResourceItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}

interface ResourceFormModel {
  id: string | null;
  title: string;
  category: AdminCatalogCategory;
  subjectId: string;
  medium: string;
  publisherOrSource: string;
  unitRange: string;
  syllabusEdition: string;
  description: string;
  sourceType: AdminCatalogSourceType;
  externalUrl: string;
  redistributionBasis: string;
}

@Component({
  selector: 'ur-admin-al-resources',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminPageHeaderComponent,
    AdminStatePanelComponent,
    AdminStatusBadgeComponent,
  ],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="A/L Resource Catalog"
        subtitle="Manage Sri Lankan A/L Resource Books, Subject Notes, and Short Notes for the Student Portal."
      >
        <button type="button" class="adm-btn" (click)="loadResources()">Refresh</button>
        <button type="button" class="adm-btn adm-btn-primary" (click)="openCreateForm()">
          + Add Resource
        </button>
      </ur-admin-page-header>

      <!-- Filters -->
      <section class="adm-card filter-card" aria-label="Filter catalog resources">
        <div class="filter-row">
          <label class="field">
            <span>Category</span>
            <select [ngModel]="filterCategory()" (ngModelChange)="onFilterChange('category', $event)">
              <option value="">All categories</option>
              <option value="ResourceBook">Resource Books</option>
              <option value="SubjectNote">Subject Notes</option>
              <option value="ShortNote">Short Notes</option>
            </select>
          </label>

          <label class="field">
            <span>Subject</span>
            <select [ngModel]="filterSubjectId()" (ngModelChange)="onFilterChange('subjectId', $event)">
              <option value="">All subjects</option>
              @for (s of subjects(); track s.id) {
                <option [value]="s.id">{{ s.name }}</option>
              }
            </select>
          </label>

          <label class="field">
            <span>Medium</span>
            <select [ngModel]="filterMedium()" (ngModelChange)="onFilterChange('medium', $event)">
              <option value="">All mediums</option>
              <option value="Tamil">Tamil</option>
              <option value="Sinhala">Sinhala</option>
              <option value="English">English</option>
            </select>
          </label>

          <label class="field">
            <span>Status</span>
            <select [ngModel]="filterStatus()" (ngModelChange)="onFilterChange('status', $event)">
              <option value="">All statuses</option>
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
              <option value="Unpublished">Unpublished</option>
              <option value="Archived">Archived</option>
            </select>
          </label>

          <form class="field search-field" (ngSubmit)="loadResources(1)">
            <span>Search</span>
            <div class="search-wrap">
              <input
                type="search"
                [ngModel]="filterSearch()"
                (ngModelChange)="filterSearch.set($event)"
                name="search"
                placeholder="Title or publisher..."
              />
              <button type="submit" class="adm-btn">Search</button>
            </div>
          </form>
        </div>
      </section>

      @if (feedbackMessage()) {
        <div class="banner banner-success" role="status">
          <span>{{ feedbackMessage() }}</span>
          <button type="button" class="link-btn" (click)="feedbackMessage.set(null)">Dismiss</button>
        </div>
      }

      @if (actionError()) {
        <div class="banner banner-error" role="alert">
          <span>{{ actionError() }}</span>
          <button type="button" class="link-btn" (click)="actionError.set(null)">Dismiss</button>
        </div>
      }

      <!-- Create / Edit Form Panel -->
      @if (formOpen()) {
        <section class="adm-card editor-card" aria-label="Resource editor">
          <div class="editor-header">
            <h2>{{ form().id ? 'Edit A/L Resource' : 'Create Draft A/L Resource' }}</h2>
            <button type="button" class="adm-btn" (click)="closeForm()">Close</button>
          </div>

          <form class="editor-grid" (ngSubmit)="saveResource()">
            <label class="field span-2">
              <span>Title *</span>
              <input
                type="text"
                name="title"
                required
                maxlength="200"
                [(ngModel)]="form().title"
                placeholder="e.g., G.C.E. A/L Physics Resource Book - Unit 1"
              />
            </label>

            <label class="field">
              <span>Category *</span>
              <select name="category" required [(ngModel)]="form().category">
                <option value="ResourceBook">Resource Book</option>
                <option value="SubjectNote">Subject Note</option>
                <option value="ShortNote">Short Note</option>
              </select>
            </label>

            <label class="field">
              <span>Subject *</span>
              <select name="subjectId" required [(ngModel)]="form().subjectId">
                <option value="">Select subject...</option>
                @for (s of subjects(); track s.id) {
                  <option [value]="s.id">{{ s.name }}</option>
                }
              </select>
            </label>

            <label class="field">
              <span>Teaching Medium *</span>
              <select name="medium" required [(ngModel)]="form().medium">
                <option value="Tamil">Tamil</option>
                <option value="Sinhala">Sinhala</option>
                <option value="English">English</option>
              </select>
            </label>

            <label class="field">
              <span>Publisher or Official Source *</span>
              <input
                type="text"
                name="publisherOrSource"
                required
                maxlength="200"
                [(ngModel)]="form().publisherOrSource"
                placeholder="e.g., National Institute of Education (NIE)"
              />
            </label>

            <label class="field">
              <span>Unit / Topic Range (optional)</span>
              <input
                type="text"
                name="unitRange"
                maxlength="150"
                [(ngModel)]="form().unitRange"
                placeholder="e.g., Units 1-4"
              />
            </label>

            <label class="field">
              <span>Syllabus Edition (optional)</span>
              <input
                type="text"
                name="syllabusEdition"
                maxlength="100"
                [(ngModel)]="form().syllabusEdition"
                placeholder="e.g., 2024 Revised Syllabus"
              />
            </label>

            <label class="field span-2">
              <span>Description (optional)</span>
              <textarea
                name="description"
                rows="2"
                maxlength="1500"
                [(ngModel)]="form().description"
                placeholder="Brief summary for students..."
              ></textarea>
            </label>

            <label class="field">
              <span>Source Type *</span>
              <select name="sourceType" [(ngModel)]="form().sourceType">
                <option value="ExternalUrl">Official External HTTPS Link</option>
                <option value="UploadedPdf">Uploaded PDF (UR GURU Storage)</option>
              </select>
            </label>

            @if (form().sourceType === 'ExternalUrl') {
              <label class="field">
                <span>Official Source URL (https://) *</span>
                <input
                  type="url"
                  name="externalUrl"
                  [(ngModel)]="form().externalUrl"
                  placeholder="https://nie.lk/..."
                />
              </label>
            } @else {
              <label class="field">
                <span>Redistribution / Permission Basis *</span>
                <input
                  type="text"
                  name="redistributionBasis"
                  maxlength="200"
                  [(ngModel)]="form().redistributionBasis"
                  placeholder="e.g., Public NIE open syllabus / UR GURU original notes"
                />
              </label>

              <div class="field span-2 pdf-upload-box">
                <span>PDF File (.pdf, max 20 MB)</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  (change)="onFileSelected($event)"
                />
                @if (selectedPdfFile()) {
                  <p class="hint">
                    Selected: {{ selectedPdfFile()!.name }} ({{ formatSize(selectedPdfFile()!.size) }})
                  </p>
                } @else if (editingItem()?.hasUploadedPdf) {
                  <p class="hint">
                    Current PDF: {{ editingItem()!.originalFileName }} (v{{ editingItem()!.version }}).
                    Choose a new PDF only if replacing the existing file.
                  </p>
                }
                @if (uploadProgress() !== null) {
                  <div class="progress-track">
                    <div class="progress-bar" [style.width.%]="uploadProgress()"></div>
                  </div>
                  <p class="hint">Uploading & validating PDF... {{ uploadProgress() }}%</p>
                }
              </div>
            }

            @if (formError()) {
              <div class="span-2 banner banner-error" role="alert">{{ formError() }}</div>
            }

            <div class="span-2 editor-actions">
              <button type="button" class="adm-btn" (click)="closeForm()">Cancel</button>
              <button type="submit" class="adm-btn adm-btn-primary" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (form().id ? 'Save Changes' : 'Create Draft') }}
              </button>
            </div>
          </form>
        </section>
      }

      <!-- Table / States -->
      @if (loading()) {
        <ur-admin-state-panel mode="loading" heading="Loading A/L Resource Catalog..." />
      } @else if (loadError()) {
        <ur-admin-state-panel
          mode="error"
          heading="Failed to load catalog"
          [message]="loadError()!"
          (retry)="loadResources()"
        />
      } @else if (items().length === 0) {
        <ur-admin-state-panel
          mode="empty"
          heading="No catalog resources match"
          message="Add a new Sri Lankan A/L resource book, subject note, or short note, or clear your filters."
        />
      } @else {
        <section class="adm-card table-card">
          <table class="adm-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Category</th>
                <th>Subject &amp; Medium</th>
                <th>Source</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (item of items(); track item.id) {
                <tr>
                  <td>
                    <div class="res-title">{{ item.title }}</div>
                    <div class="res-meta">
                      {{ item.publisherOrSource }}
                      @if (item.syllabusEdition) { · {{ item.syllabusEdition }} }
                    </div>
                  </td>
                  <td>{{ formatCategory(item.category) }}</td>
                  <td>
                    <div>{{ item.subjectName }}</div>
                    <div class="res-meta">{{ item.medium }}</div>
                  </td>
                  <td>
                    @if (item.sourceType === 'UploadedPdf') {
                      @if (item.hasUploadedPdf) {
                        <span class="source-pill ok">PDF v{{ item.version }} ({{ formatSize(item.fileSizeBytes) }})</span>
                      } @else {
                        <span class="source-pill warn">PDF pending upload</span>
                      }
                    } @else {
                      <span class="source-pill link">Official URL</span>
                    }
                  </td>
                  <td>
                    <ur-admin-status-badge
                      [label]="item.status"
                      [tone]="statusTone(item.status)"
                    />
                  </td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="adm-btn adm-btn-sm" (click)="openEditForm(item)">
                        Edit
                      </button>
                      @if (item.status !== 'Published') {
                        <button
                          type="button"
                          class="adm-btn adm-btn-sm adm-btn-primary"
                          [disabled]="busyId() === item.id"
                          (click)="changeStatus(item, 'Published')"
                        >
                          Publish
                        </button>
                      }
                      @if (item.status === 'Published') {
                        <button
                          type="button"
                          class="adm-btn adm-btn-sm"
                          [disabled]="busyId() === item.id"
                          (click)="changeStatus(item, 'Unpublished')"
                        >
                          Unpublish
                        </button>
                      }
                      @if (item.status !== 'Archived') {
                        <button
                          type="button"
                          class="adm-btn adm-btn-sm"
                          [disabled]="busyId() === item.id"
                          (click)="changeStatus(item, 'Archived')"
                        >
                          Archive
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          @if (totalCount() > pageSize) {
            <div class="pagination-bar">
              <span>Showing page {{ page() }} ({{ totalCount() }} total)</span>
              <div class="row-actions">
                <button
                  type="button"
                  class="adm-btn adm-btn-sm"
                  [disabled]="page() <= 1"
                  (click)="loadResources(page() - 1)"
                >
                  Previous
                </button>
                <button
                  type="button"
                  class="adm-btn adm-btn-sm"
                  [disabled]="page() * pageSize >= totalCount()"
                  (click)="loadResources(page() + 1)"
                >
                  Next
                </button>
              </div>
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: [`
    .filter-card,
    .editor-card,
    .table-card {
      margin-bottom: 18px;
      padding: 18px 20px;
    }

    .filter-row {
      display: grid;
      grid-template-columns: repeat(4, minmax(140px, 1fr)) minmax(220px, 1.4fr);
      gap: 12px;
      align-items: end;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .field span {
      font-size: 12px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .field input,
    .field select,
    .field textarea {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 14px;
      background: #ffffff;
      color: #0f172a;
    }

    .search-wrap {
      display: flex;
      gap: 6px;
    }

    .search-wrap input {
      flex: 1;
      min-width: 0;
    }

    .editor-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }

    .editor-header h2 {
      margin: 0;
      font-size: 18px;
      color: #0f172a;
    }

    .editor-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    .span-2 {
      grid-column: 1 / -1;
    }

    .pdf-upload-box {
      background: #f8fafc;
      border: 1px dashed #94a3b8;
      border-radius: 10px;
      padding: 12px 14px;
    }

    .hint {
      margin: 4px 0 0;
      font-size: 12.5px;
      color: #475569;
    }

    .progress-track {
      height: 8px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
      margin-top: 6px;
    }

    .progress-bar {
      height: 100%;
      background: #155eef;
      transition: width 0.15s ease;
    }

    .editor-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding-top: 6px;
    }

    .banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 14px;
      border-radius: 10px;
      margin-bottom: 14px;
      font-size: 14px;
    }

    .banner-success {
      background: #ecfdf3;
      border: 1px solid #abefc6;
      color: #067647;
    }

    .banner-error {
      background: #fef3f2;
      border: 1px solid #fecdca;
      color: #b42318;
    }

    .link-btn {
      border: none;
      background: transparent;
      font-weight: 700;
      cursor: pointer;
      color: inherit;
    }

    .adm-table {
      width: 100%;
      border-collapse: collapse;
    }

    .adm-table th,
    .adm-table td {
      padding: 12px 10px;
      border-bottom: 1px solid #e2e8f0;
      text-align: left;
      vertical-align: top;
      font-size: 13.5px;
    }

    .adm-table th {
      font-size: 12px;
      text-transform: uppercase;
      color: #64748b;
    }

    .res-title {
      font-weight: 700;
      color: #0f172a;
    }

    .res-meta {
      font-size: 12.5px;
      color: #64748b;
      margin-top: 2px;
    }

    .source-pill {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
    }

    .source-pill.ok {
      background: #ecfdf3;
      color: #067647;
    }

    .source-pill.warn {
      background: #fffaeb;
      color: #b54708;
    }

    .source-pill.link {
      background: #eff6ff;
      color: #1d4ed8;
    }

    .row-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .adm-btn-sm {
      padding: 5px 10px;
      font-size: 12.5px;
    }

    .pagination-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 14px;
      font-size: 13px;
      color: #475569;
    }

    @media (max-width: 960px) {
      .filter-row,
      .editor-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class AlResourcesPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly settings = inject(APP_SETTINGS);

  readonly pageSize = 20;

  readonly subjects = signal<AdminCatalogSubject[]>([]);
  readonly items = signal<AdminCatalogResourceItem[]>([]);
  readonly totalCount = signal(0);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly feedbackMessage = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly busyId = signal<string | null>(null);

  readonly filterCategory = signal('');
  readonly filterSubjectId = signal('');
  readonly filterMedium = signal('');
  readonly filterStatus = signal('');
  readonly filterSearch = signal('');

  readonly formOpen = signal(false);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly selectedPdfFile = signal<File | null>(null);
  readonly uploadProgress = signal<number | null>(null);
  readonly editingItem = signal<AdminCatalogResourceItem | null>(null);
  readonly form = signal<ResourceFormModel>(this.emptyForm());

  ngOnInit(): void {
    this.loadSubjects();
    this.loadResources(1);
  }

  loadSubjects(): void {
    this.http
      .get<AdminCatalogSubject[]>(`${this.settings.apiBaseUrl}/resources/catalog/subjects`)
      .subscribe({
        next: (list) => this.subjects.set(list ?? []),
        error: () => this.subjects.set([]),
      });
  }

  onFilterChange(field: 'category' | 'subjectId' | 'medium' | 'status', value: string): void {
    if (field === 'category') this.filterCategory.set(value);
    if (field === 'subjectId') this.filterSubjectId.set(value);
    if (field === 'medium') this.filterMedium.set(value);
    if (field === 'status') this.filterStatus.set(value);
    this.loadResources(1);
  }

  loadResources(targetPage = this.page()): void {
    this.page.set(targetPage);
    this.loading.set(true);
    this.loadError.set(null);

    let params = new HttpParams()
      .set('page', String(targetPage))
      .set('pageSize', String(this.pageSize));

    if (this.filterCategory()) params = params.set('category', this.filterCategory());
    if (this.filterSubjectId()) params = params.set('subjectId', this.filterSubjectId());
    if (this.filterMedium()) params = params.set('medium', this.filterMedium());
    if (this.filterStatus()) params = params.set('status', this.filterStatus());
    if (this.filterSearch().trim()) params = params.set('search', this.filterSearch().trim());

    this.http
      .get<AdminCatalogPageResponse>(`${this.settings.apiBaseUrl}/admin/resources`, { params })
      .subscribe({
        next: (res) => {
          this.items.set(res.items ?? []);
          this.totalCount.set(res.totalCount ?? 0);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.loadError.set(err?.error?.error ?? 'Could not load A/L resource catalog.');
        },
      });
  }

  openCreateForm(): void {
    this.editingItem.set(null);
    this.selectedPdfFile.set(null);
    this.uploadProgress.set(null);
    this.formError.set(null);
    this.form.set({
      ...this.emptyForm(),
      subjectId: this.subjects()[0]?.id ?? '',
    });
    this.formOpen.set(true);
  }

  openEditForm(item: AdminCatalogResourceItem): void {
    this.editingItem.set(item);
    this.selectedPdfFile.set(null);
    this.uploadProgress.set(null);
    this.formError.set(null);
    this.form.set({
      id: item.id,
      title: item.title,
      category: item.category,
      subjectId: item.subjectId,
      medium: item.medium,
      publisherOrSource: item.publisherOrSource,
      unitRange: item.unitRange ?? '',
      syllabusEdition: item.syllabusEdition ?? '',
      description: item.description ?? '',
      sourceType: item.sourceType,
      externalUrl: item.externalUrl ?? '',
      redistributionBasis: item.redistributionBasis ?? '',
    });
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.formError.set(null);
    this.selectedPdfFile.set(null);
    this.uploadProgress.set(null);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.formError.set(null);
    if (!file) {
      this.selectedPdfFile.set(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      this.formError.set('Only .pdf files are permitted.');
      this.selectedPdfFile.set(null);
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      this.formError.set('PDF file size must not exceed 20 MB.');
      this.selectedPdfFile.set(null);
      return;
    }
    this.selectedPdfFile.set(file);
  }

  saveResource(): void {
    const f = this.form();
    this.formError.set(null);

    if (!f.title.trim() || !f.subjectId || !f.publisherOrSource.trim()) {
      this.formError.set('Please fill in Title, Subject, and Publisher or Official Source.');
      return;
    }

    if (f.sourceType === 'ExternalUrl' && f.externalUrl.trim()) {
      try {
        const parsed = new URL(f.externalUrl.trim());
        if (parsed.protocol !== 'https:') {
          this.formError.set('Official source URL must use https://.');
          return;
        }
      } catch {
        this.formError.set('Please enter a valid https:// URL.');
        return;
      }
    }

    const payload = {
      title: f.title.trim(),
      category: f.category,
      subjectId: f.subjectId,
      medium: f.medium,
      publisherOrSource: f.publisherOrSource.trim(),
      description: f.description.trim() || null,
      unitRange: f.unitRange.trim() || null,
      syllabusEdition: f.syllabusEdition.trim() || null,
      sourceType: f.sourceType,
      externalUrl: f.sourceType === 'ExternalUrl' ? f.externalUrl.trim() || null : null,
      redistributionBasis: f.sourceType === 'UploadedPdf' ? f.redistributionBasis.trim() || null : null,
    };

    this.saving.set(true);
    const save$ = f.id
      ? this.http.put<AdminCatalogResourceItem>(`${this.settings.apiBaseUrl}/admin/resources/${f.id}`, payload)
      : this.http.post<AdminCatalogResourceItem>(`${this.settings.apiBaseUrl}/admin/resources`, payload);

    save$.subscribe({
      next: (saved) => {
        const file = this.selectedPdfFile();
        if (f.sourceType === 'UploadedPdf' && file) {
          this.uploadPdf(saved.id, file, f.redistributionBasis.trim());
        } else {
          this.saving.set(false);
          this.formOpen.set(false);
          this.feedbackMessage.set(f.id ? `Updated "${saved.title}".` : `Created draft "${saved.title}".`);
          this.loadResources();
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.error ?? 'Could not save resource. Your form inputs were preserved.');
      },
    });
  }

  private uploadPdf(resourceId: string, file: File, redistributionBasis: string): void {
    const data = new FormData();
    data.append('file', file, file.name);
    if (redistributionBasis) {
      data.append('redistributionBasis', redistributionBasis);
    }

    this.uploadProgress.set(0);
    this.http
      .post<AdminCatalogResourceItem>(
        `${this.settings.apiBaseUrl}/admin/resources/${resourceId}/file`,
        data,
        { reportProgress: true, observe: 'events' },
      )
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress.set(Math.round((100 * event.loaded) / event.total));
          } else if (event.type === HttpEventType.Response) {
            this.saving.set(false);
            this.uploadProgress.set(null);
            this.formOpen.set(false);
            this.selectedPdfFile.set(null);
            this.feedbackMessage.set(`Saved and validated PDF for "${event.body?.title ?? 'resource'}".`);
            this.loadResources();
          }
        },
        error: (err) => {
          this.saving.set(false);
          this.uploadProgress.set(null);
          this.formError.set(
            err?.error?.error ??
              'PDF upload or validation failed. Any previously published file remains intact.',
          );
          // Keep form open and update editing id if it was just created
          this.form.update((curr) => ({ ...curr, id: resourceId }));
          this.loadResources();
        },
      });
  }

  changeStatus(item: AdminCatalogResourceItem, status: AdminCatalogStatus): void {
    this.actionError.set(null);
    this.feedbackMessage.set(null);
    this.busyId.set(item.id);
    this.http
      .patch<AdminCatalogResourceItem>(
        `${this.settings.apiBaseUrl}/admin/resources/${item.id}/status`,
        { status },
      )
      .subscribe({
        next: (updated) => {
          this.busyId.set(null);
          this.feedbackMessage.set(`"${updated.title}" is now ${updated.status}.`);
          this.loadResources();
        },
        error: (err) => {
          this.busyId.set(null);
          this.actionError.set(err?.error?.error ?? `Could not change status to ${status}.`);
        },
      });
  }

  formatCategory(cat: AdminCatalogCategory): string {
    if (cat === 'ResourceBook') return 'Resource Book';
    if (cat === 'SubjectNote') return 'Subject Note';
    return 'Short Note';
  }

  formatSize(bytes?: number | null): string {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  statusTone(status: AdminCatalogStatus): 'success' | 'warning' | 'neutral' | 'danger' {
    if (status === 'Published') return 'success';
    if (status === 'Draft') return 'warning';
    return 'neutral';
  }

  private emptyForm(): ResourceFormModel {
    return {
      id: null,
      title: '',
      category: 'ResourceBook',
      subjectId: '',
      medium: 'Tamil',
      publisherOrSource: '',
      unitRange: '',
      syllabusEdition: '',
      description: '',
      sourceType: 'ExternalUrl',
      externalUrl: '',
      redistributionBasis: '',
    };
  }
}
