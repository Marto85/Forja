import type { Exercise } from '../types/workout';

export const OFFLINE_MEDIA_CACHE_NAME = 'forja-exercises-media-v2';
const OFFLINE_MEDIA_CACHE_PREFIX = 'forja-exercises-media-';

export const APP_BUILD_ID = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';

export async function cleanupOutdatedMediaCaches(): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  try {
    const keys = await caches.keys();
    const outdated = keys.filter(
      (k) => k.startsWith(OFFLINE_MEDIA_CACHE_PREFIX) && k !== OFFLINE_MEDIA_CACHE_NAME
    );
    await Promise.all(outdated.map((k) => caches.delete(k)));
    return outdated.length;
  } catch {
    return 0;
  }
}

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

export type AppSyncStatus = 'updated' | 'up_to_date' | 'offline' | 'error' | 'unsupported';

const SW_ACTIVATE_TIMEOUT_MS = 30_000;

async function fetchRemoteBuildId(): Promise<{ ok: boolean; buildId: string | null }> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return { ok: false, buildId: null };
    const data = (await res.json()) as { buildId?: unknown };
    return {
      ok: true,
      buildId: typeof data?.buildId === 'string' ? data.buildId : null,
    };
  } catch {
    return { ok: false, buildId: null };
  }
}

/**
 * Comprueba /version.json sin caché y fuerza reg.update() del Service Worker
 * para detectar deploys recientes en Vercel sin desinstalar la PWA.
 */
export async function syncAppVersion(
  currentBuildId: string = APP_BUILD_ID
): Promise<AppSyncStatus> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';

  const remote = await fetchRemoteBuildId();
  if (!remote.ok) return 'error';

  const hasNewRemoteBuild =
    Boolean(remote.buildId) && currentBuildId !== 'dev' && remote.buildId !== currentBuildId;

  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return hasNewRemoteBuild ? 'updated' : 'unsupported';
  }

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
      return hasNewRemoteBuild ? 'updated' : 'unsupported';
    }

    let controllerChanged = false;
    const onController = () => {
      controllerChanged = true;
    };
    navigator.serviceWorker.addEventListener('controllerchange', onController, { once: true });

    try {
      await reg.update();
    } catch {
      navigator.serviceWorker.removeEventListener('controllerchange', onController);
      return 'error';
    }

    const pending = reg.installing ?? reg.waiting;
    if (pending) {
      const outcome = await new Promise<'activated' | 'failed'>((resolve) => {
        let resolved = false;
        const finish = (res: 'activated' | 'failed') => {
          if (!resolved) {
            resolved = true;
            resolve(res);
          }
        };
        const onCtrlFinish = () => finish('activated');
        navigator.serviceWorker.addEventListener('controllerchange', onCtrlFinish, { once: true });
        pending.addEventListener('statechange', () => {
          if (pending.state === 'activated') {
            finish('activated');
          } else if (pending.state === 'redundant') {
            finish('failed');
          }
        });
        setTimeout(() => finish('failed'), SW_ACTIVATE_TIMEOUT_MS);
      });
      navigator.serviceWorker.removeEventListener('controllerchange', onController);
      return outcome === 'activated' ? 'updated' : 'error';
    }

    navigator.serviceWorker.removeEventListener('controllerchange', onController);
    if (controllerChanged || hasNewRemoteBuild) {
      return 'updated';
    }
    return 'up_to_date';
  } catch {
    return 'error';
  }
}
