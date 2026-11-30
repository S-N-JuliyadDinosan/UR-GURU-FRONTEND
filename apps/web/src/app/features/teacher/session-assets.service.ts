import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';

export interface SessionAsset {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
}
interface StoredAsset {
  id: string;
  session: string;
  file: Blob;
  name: string;
  type: string;
  size: number;
}

/** Actual files live in IndexedDB, isolated by the current browser tab session. */
@Injectable({ providedIn: 'root' })
export class SessionAssets {
  readonly error = signal('');
  private session = this.sessionId();
  private readonly cache = new Map<string, SessionAsset>();
  private database?: Promise<IDBDatabase>;
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        const previous = this.session;
        this.session = crypto.randomUUID();
        try {
          sessionStorage.removeItem('ur-guru.tutor-assets-session');
        } catch {
          /* Optional storage. */
        }
        for (const item of this.cache.values()) URL.revokeObjectURL(item.url);
        this.cache.clear();
        void this.deleteSession(previous).catch(() =>
          this.error.set('Local file cleanup could not be completed.'),
        );
      });
  }
  private sessionId(): string {
    try {
      const current = sessionStorage.getItem('ur-guru.tutor-assets-session') || crypto.randomUUID();
      sessionStorage.setItem('ur-guru.tutor-assets-session', current);
      return current;
    } catch {
      return crypto.randomUUID();
    }
  }
  private db(): Promise<IDBDatabase> {
    return (this.database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open('ur-guru-tutor-files', 1);
      request.onupgradeneeded = () =>
        request.result
          .createObjectStore('files', { keyPath: 'id' })
          .createIndex('session', 'session');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }));
  }
  async save(file: File): Promise<SessionAsset> {
    const session = this.session;
    try {
      sessionStorage.setItem('ur-guru.tutor-assets-session', session);
    } catch {
      /* Storage errors are reported on save. */
    }
    const id = crypto.randomUUID();
    try {
      const db = await this.db();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put({
          id,
          session,
          file,
          name: file.name,
          type: file.type,
          size: file.size,
        } satisfies StoredAsset);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      if (session !== this.session) {
        await this.remove(id);
        throw new Error('Session ended');
      }
      const asset = {
        id,
        name: file.name,
        type: file.type,
        size: file.size,
        url: URL.createObjectURL(file),
      };
      this.cache.set(id, asset);
      return asset;
    } catch (error) {
      this.error.set('File could not be saved locally. Check browser storage and try again.');
      throw error;
    }
  }
  async get(id: string): Promise<SessionAsset | undefined> {
    if (this.cache.has(id)) return this.cache.get(id);
    const session = this.session;
    try {
      const db = await this.db();
      const row = await new Promise<StoredAsset | undefined>((resolve, reject) => {
        const req = db.transaction('files').objectStore('files').get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (!row || row.session !== session || session !== this.session) return undefined;
      const asset = {
        id,
        name: row.name,
        type: row.type,
        size: row.size,
        url: URL.createObjectURL(row.file),
      };
      this.cache.set(id, asset);
      return asset;
    } catch {
      this.error.set('Saved file could not be opened. Please select it again.');
      return undefined;
    }
  }
  async remove(id: string): Promise<void> {
    const asset = this.cache.get(id);
    if (asset) URL.revokeObjectURL(asset.url);
    this.cache.delete(id);
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  private async deleteSession(session: string): Promise<void> {
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      const cursor = tx.objectStore('files').index('session').openCursor(IDBKeyRange.only(session));
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (row) {
          row.delete();
          row.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}
