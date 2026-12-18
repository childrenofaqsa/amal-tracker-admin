import type { Category, Item } from '@/domain/types';

export type SyncBatch = { categories: Category[]; items: Item[] };

/** Remote backend contract; a Firebase implementation will plug in here. */
export interface SyncProvider {
  readonly name: string;
  isAvailable(): boolean;
  push(changes: SyncBatch): Promise<void>;
  pull(since: number): Promise<SyncBatch>;
}

export class NoopSyncProvider implements SyncProvider {
  readonly name = 'none';

  isAvailable(): boolean {
    return false;
  }

  push(): Promise<void> {
    return Promise.reject(new Error('No sync provider configured'));
  }

  pull(): Promise<SyncBatch> {
    return Promise.resolve({ categories: [], items: [] });
  }
}

export const activeSyncProvider: SyncProvider = new NoopSyncProvider();
