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
    const failedUrls: string[] = [];

    const fetchAndCache = async (url: string): Promise<boolean> => {
      try {
        const res = await fetch(url, { cache: 'default' });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.startsWith('image/')) {
          await cache.put(url, res.clone());
          done++;
          return true;
        }
      } catch {
        // Transient fetch error; caller decides whether to retry
      }
      return false;
    };

    for (let i = 0; i < missing.length; i += BATCH_SIZE) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) break;
      const batch = missing.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (url) => {
          const ok = await fetchAndCache(url);
          if (!ok) failedUrls.push(url);
        })
      );
      onProgress?.(done, urls.length);
    }

    // One automatic retry pass for transient failures while online
    for (let i = 0; i < failedUrls.length; i += BATCH_SIZE) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) break;
      const batch = failedUrls.slice(i, i + BATCH_SIZE);
      await Promise.all(batch.map((url) => fetchAndCache(url)));
      onProgress?.(done, urls.length);
    }
    return done;
  } catch {
    return 0;
  }
}

export type AppSyncStatus = 'updated' | 'up_to_date' | 'offline' | 'unsupported';

/**
 * Fuerza la comprobación de una nueva versión del Service Worker en el servidor
 * y espera su activación para aplicar deploys recientes sin desinstalar la PWA.
 */
export async function syncAppVersion(): Promise<AppSyncStatus> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return 'unsupported';
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return 'unsupported';

    const prevScriptUrl = reg.active?.scriptURL ?? null;
    let controllerChanged = false;
    const onController = () => {
      controllerChanged = true;
    };
    navigator.serviceWorker.addEventListener('controllerchange', onController, { once: true });

    await reg.update();

    const pending = reg.installing ?? reg.waiting;
    if (pending) {
      await new Promise<void>((resolve) => {
        let resolved = false;
        const finish = () => {
          if (!resolved) {
            resolved = true;
            resolve();
          }
        };
        navigator.serviceWorker.addEventListener('controllerchange', finish, { once: true });
        pending.addEventListener('statechange', () => {
          if (pending.state === 'activated' || pending.state === 'redundant') {
            finish();
          }
        });
        setTimeout(finish, 8_000);
      });
      navigator.serviceWorker.removeEventListener('controllerchange', onController);
      return 'updated';
    }

    navigator.serviceWorker.removeEventListener('controllerchange', onController);
    if (
      controllerChanged ||
      (reg.active?.scriptURL && prevScriptUrl && reg.active.scriptURL !== prevScriptUrl)
    ) {
      return 'updated';
    }
    return 'up_to_date';
  } catch {
    return 'unsupported';
  }
}
