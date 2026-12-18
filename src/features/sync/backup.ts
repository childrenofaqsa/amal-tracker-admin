import { z } from 'zod';
import { db } from '@/db/db';
import { toIsoDate } from '@/domain/dates';
import { categorySchema, itemSchema, type Category, type Item } from '@/domain/types';
import { mergeRecords } from './syncEngine';

const BACKUP_APP = 'amal-admin';
const BACKUP_VERSION = 1;

export type BackupFile = {
  app: typeof BACKUP_APP;
  version: typeof BACKUP_VERSION;
  exportedAt: number;
  categories: Category[];
  items: Item[];
};

const backupEnvelopeSchema = z.object({
  app: z.literal(BACKUP_APP),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.number(),
  categories: z.array(z.unknown()),
  items: z.array(z.unknown()),
});

export class InvalidBackupError extends Error {
  constructor() {
    super('এটি সঠিক আমল ব্যাকআপ ফাইল নয়');
    this.name = 'InvalidBackupError';
  }
}

export type ImportMode = 'merge' | 'replace';
export type ImportResult = { imported: number; skipped: number };

/** Includes soft-deleted records so deletions survive a restore and a later sync. */
export async function exportBackup(): Promise<BackupFile> {
  const [categories, items] = await Promise.all([db.categories.toArray(), db.items.toArray()]);
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: Date.now(), categories, items };
}

export function backupFileName(date = new Date()): string {
  return `amal-backup-${toIsoDate(date)}.json`;
}

export function parseBackup(text: string): z.infer<typeof backupEnvelopeSchema> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new InvalidBackupError();
  }
  const parsed = backupEnvelopeSchema.safeParse(json);
  if (!parsed.success) throw new InvalidBackupError();
  return parsed.data;
}

export async function importBackup(text: string, mode: ImportMode): Promise<ImportResult> {
  const backup = parseBackup(text);
  const total = backup.categories.length + backup.items.length;

  if (mode === 'merge') {
    const imported = await mergeRecords(backup, 'pending');
    return { imported, skipped: total - imported };
  }

  const categories = backup.categories.flatMap((r) => categorySchema.safeParse(r).data ?? []);
  const items = backup.items.flatMap((r) => itemSchema.safeParse(r).data ?? []);
  await db.transaction('rw', db.categories, db.items, async () => {
    await Promise.all([db.categories.clear(), db.items.clear()]);
    await db.categories.bulkPut(categories.map((c) => ({ ...c, syncState: 'pending' as const })));
    await db.items.bulkPut(items.map((i) => ({ ...i, syncState: 'pending' as const })));
  });
  const imported = categories.length + items.length;
  return { imported, skipped: total - imported };
}

export async function resetAllData(): Promise<void> {
  await db.transaction('rw', db.categories, db.items, db.meta, async () => {
    await Promise.all([db.categories.clear(), db.items.clear(), db.meta.clear()]);
  });
}

export function downloadJson(data: unknown, fileName: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
