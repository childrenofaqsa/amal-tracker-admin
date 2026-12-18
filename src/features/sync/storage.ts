export type StorageInfo = {
  usage: number | null;
  quota: number | null;
  persisted: boolean | null;
};

export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

export async function getStorageInfo(): Promise<StorageInfo> {
  if (!navigator.storage) return { usage: null, quota: null, persisted: null };
  const [estimate, persisted] = await Promise.all([
    navigator.storage.estimate?.() ?? Promise.resolve<StorageEstimate>({}),
    navigator.storage.persisted?.() ?? Promise.resolve(false),
  ]);
  return { usage: estimate.usage ?? null, quota: estimate.quota ?? null, persisted };
}
