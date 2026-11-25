import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { teachingStreams } from './teaching-streams';
import { TutorDraftService } from './tutor-draft.service';

export interface Batch { name: string; subject: string; date: string; time: string; capacity: number }
export type LibraryKind = 'resources' | 'demo-videos' | 'explanation-videos';
export interface Material { kind: LibraryKind; title: string; subject: string; question: string; file: File; url: string; pdf?: { name: string; url: string }; revision: number }
export interface Paper { title: string; subject: string; questions: string[]; version: number }
export const questions: Record<string, string[]> = {
  Biology: ['Describe the role of mitochondria in respiration.', 'Compare mitosis and meiosis.', 'Explain how osmosis affects a plant cell.'],
  Chemistry: ['Compare ionic and covalent bonding.', 'Calculate the molar mass of calcium carbonate.', 'Explain how temperature affects equilibrium.'],
  Physics: ['State the principle of conservation of momentum.', 'Explain how a converging lens forms a real image.', 'Describe the relationship between current and voltage.'],
  'Combined Mathematics': ['Differentiate x³ + 2x.', 'Find the roots of x² − 5x + 6.', 'Find the area under y = 2x from x = 0 to x = 3.'],
};

@Injectable()
export class TeacherWorkspace implements OnDestroy {
  private readonly draft = inject(TutorDraftService);
  private readonly available = [...new Set(teachingStreams.flatMap(s => s.subjects))];
  get subjects() { return this.draft.subjects().length ? this.draft.subjects() : this.available; }
  readonly batches = signal<Batch[]>([]);
  readonly papers = signal<Paper[]>([]);
  readonly materials = signal<Material[]>([]);
  ngOnDestroy(): void {
    for (const item of this.materials()) {
      URL.revokeObjectURL(item.url);
      if (item.pdf) URL.revokeObjectURL(item.pdf.url);
    }
  }
}
