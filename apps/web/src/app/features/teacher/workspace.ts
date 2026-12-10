import { Injectable, computed, inject, signal } from '@angular/core';
import { TutorSessionState } from './session-state.service';
import { SessionAssets } from './session-assets.service';
import { TutorDraftService } from './tutor-draft.service';
import { TeacherClasses } from './class-management.service';

export interface Batch {
  name: string;
  subject: string;
  date: string;
  time: string;
  capacity: number;
}
export type LibraryKind = 'resources' | 'demo-videos' | 'explanation-videos';
export interface Material {
  kind: LibraryKind;
  title: string;
  subject: string;
  question: string;
  file: { name: string; type: string; size: number };
  assetId: string;
  url: string;
  pdf?: { name: string; url: string; assetId: string };
  revision: number;
}
export interface Paper {
  title: string;
  subject: string;
  questions: string[];
  version: number;
}
export const questions: Record<string, string[]> = {
  Biology: [
    'Describe the role of mitochondria in respiration.',
    'Compare mitosis and meiosis.',
    'Explain how osmosis affects a plant cell.',
  ],
  Chemistry: [
    'Compare ionic and covalent bonding.',
    'Calculate the molar mass of calcium carbonate.',
    'Explain how temperature affects equilibrium.',
  ],
  Physics: [
    'State the principle of conservation of momentum.',
    'Explain how a converging lens forms a real image.',
    'Describe the relationship between current and voltage.',
  ],
  'Combined Mathematics': [
    'Differentiate x³ + 2x.',
    'Find the roots of x² − 5x + 6.',
    'Find the area under y = 2x from x = 0 to x = 3.',
  ],
};

@Injectable()
export class TeacherWorkspace {
  private readonly classes = inject(TeacherClasses);
  private readonly draft = inject(TutorDraftService);
  private readonly state = inject(TutorSessionState);
  private readonly assets = inject(SessionAssets);
  get subjects() {
    return this.draft.subjects();
  }
  readonly batches = this.classes.batches;
  readonly papers = this.state.field<Paper[]>('papers', []);
  readonly materials = this.state.field<Material[]>('materials', []);
  readonly visibleBatches = computed(() => this.batches());
  readonly visiblePapers = computed(() =>
    this.papers().filter((item) => this.subjects.includes(item.subject)),
  );
  readonly visibleMaterials = computed(() =>
    this.materials().filter((item) => this.subjects.includes(item.subject)),
  );
  readonly loading = signal(true);
  readonly error = this.state.error;
  constructor() {
    void this.restoreFiles();
  }
  private async restoreFiles(): Promise<void> {
    const rows = this.materials();
    const restored = await Promise.all(
      rows.map(async (item) => {
        const file = await this.assets.get(item.assetId);
        const pdf = item.pdf ? await this.assets.get(item.pdf.assetId) : undefined;
        return {
          ...item,
          url: file?.url ?? '',
          pdf: item.pdf ? { ...item.pdf, url: pdf?.url ?? '' } : undefined,
        };
      }),
    );
    // A user may create a material while files are restoring.
    this.materials.update((current) =>
      current.map((item) => restored.find((row) => row.assetId === item.assetId) ?? item),
    );
    this.loading.set(false);
  }
}
