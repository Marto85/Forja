import type { Exercise } from '../types/workout';

export const OFFLINE_MEDIA_CACHE_NAME = 'forja-exercises-media-v1';

export interface OfflineMediaStatus {
  cached: number;
  total: number;
  downloading: boolean;
  swActive: boolean;
}

export function getAllExerciseMediaUrls(exercises: Exercise[]): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  for (const file of ['thumb.webp', '0.webp', '1.webp']) {
    for (const ex of exercises) {
      if (!ex.mediaFolder) continue;
      const url = `/exercises/${ex.mediaFolder}/${file}`;
      if (!seen.has(url)) {
        seen.add(url);
        urls.push(url);
      }
    }
  }
  return urls;
}

export async function isServiceWorkerControlling(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    return Boolean(reg?.active);
  } catch {
    return false;
  }
}

export async function getOfflineMediaCount(urls: string[]): Promise<number> {
  if (typeof caches === 'undefined' || urls.length === 0) return 0;
  try {
    const cache = await caches.open(OFFLINE_MEDIA_CACHE_NAME);
    const keys = await cache.keys();
    const cachedSet = new Set(keys.map((req) => new URL(req.url).pathname));
    let count = 0;
    for (const url of urls) {
      if (cachedSet.has(url)) count++;
    }
    return count;
  } catch {
    return 0;
  }
}

export async function warmOfflineMediaCache(
  urls: string[],
  onProgress?: (cached: number, total: number) => void
): Promise<number> {
  if (typeof caches === 'undefined' || urls.length === 0) return 0;
  try {
    const cache = await caches.open(OFFLINE_MEDIA_CACHE_NAME);
    const keys = await cache.keys();
    const cachedSet = new Set(keys.map((req) => new URL(req.url).pathname));

    const missing = urls.filter((u) => !cachedSet.has(u));
    let done = urls.length - missing.length;
    onProgress?.(done, urls.length);

    const BATCH_SIZE = 6;
    for (let i = 0; i < missing.length; i += BATCH_SIZE) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) break;
      const batch = missing.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (url) => {
          try {
            const res = await fetch(url, { cache: 'default' });
            if (res.ok) {
              await cache.put(url, res.clone());
              done++;
            }
          } catch {
            // Ignore transient fetch errors; resumable on next run
          }
        })
      );
      onProgress?.(done, urls.length);
    }
    return done;
  } catch {
    return 0;
  }
}
