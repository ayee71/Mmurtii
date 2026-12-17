import React, { lazy } from 'react';
import { RefreshCw } from 'lucide-react';
import { Language } from '../i18n/translations';

let cachedLoadedViteHash: string | null = null;

function getLoadedViteDepHash(): string {
  if (cachedLoadedViteHash) return cachedLoadedViteHash;
  if (typeof window === 'undefined' || typeof document === 'undefined') return '';

  const bootGlobalHash = typeof (window as any).__SEERA_BOOT_VITE_HASH__ === 'string'
    ? (window as any).__SEERA_BOOT_VITE_HASH__.trim()
    : '';
  if (bootGlobalHash) {
    cachedLoadedViteHash = bootGlobalHash;
    return bootGlobalHash;
  }

  const metaHash = document.querySelector('meta[name="seera-vite-hash"]')?.getAttribute('content')?.trim() || '';
  if (metaHash) {
    cachedLoadedViteHash = metaHash;
    return metaHash;
  }

  try {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    for (const entry of entries) {
      const match = entry.name.match(/\/node_modules\/\.vite\/deps\/(?:react|react-dom_client)\.js\?v=([a-zA-Z0-9_-]+)/);
      if (match?.[1]) {
        cachedLoadedViteHash = match[1];
        return match[1];
      }
    }
  } catch {
    // Ignore unsupported performance API
  }
  return '';
}

async function fetchServerViteDepHash(): Promise<string | null> {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 700);
  try {
    const res = await fetch('/__seera_vite_hash', {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return typeof data?.browserHash === 'string' && data.browserHash ? data.browserHash : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function reloadIfViteHashDrifted(exportName?: string): Promise<boolean> {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return false;
  const loadedHash = getLoadedViteDepHash();
  const serverHash = await fetchServerViteDepHash();
  if (!loadedHash || !serverHash || loadedHash === serverHash) {
    return false;
  }

  try {
    const lastReload = Number(sessionStorage.getItem('seera_vite_hash_reload_ts') || '0');
    const now = Date.now();
    if (now - lastReload > 10000) {
      sessionStorage.setItem('seera_vite_hash_reload_ts', String(now));
      console.info(
        `[safeLazy] Detected Vite bundle hash change (${loadedHash} -> ${serverHash}) before rendering ${exportName || 'module'}. Reloading to keep single React instance.`
      );
      if ('caches' in window) {
        try {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        } catch {}
      }
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore storage restriction
  }
  return false;
}

/**
 * safeLazy: A robust wrapper around React.lazy that handles dynamic import failures
 * (chunk load errors, stale deployments, network drops) by attempting a clean reload
 * or providing a user-friendly retry interface.
 */
let lastBackgroundHashCheckTs = 0;

function triggerBackgroundHashCheck(exportName?: string) {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return;
  const now = Date.now();
  if (now - lastBackgroundHashCheckTs < 15000) return;
  lastBackgroundHashCheckTs = now;
  void reloadIfViteHashDrifted(exportName).catch(() => {});
}

export function safeLazy<T extends React.ComponentType<any>>(
  importFn: () => Promise<any>,
  exportName?: string
) {
  return lazy(async () => {
    try {
      triggerBackgroundHashCheck(exportName);
      const module = await importFn();
      if (exportName && module[exportName]) {
        return { default: module[exportName] };
      }
      return module.default ? module : { default: module };
    } catch (error: any) {
      if (await reloadIfViteHashDrifted(exportName)) {
        return new Promise(() => {});
      }
      console.warn(`[safeLazy] Dynamic import failed for ${exportName || 'module'}:`, error);

      // Check if this error is chunk load failure (stale deployment, network drop, MIME type mismatch)
      const errorMsg = String(error?.message || error || '');
      const isChunkError = 
        errorMsg.includes('Failed to fetch dynamically imported module') ||
        errorMsg.includes('Importing a module script failed') ||
        errorMsg.includes('error loading dynamically imported module') ||
        errorMsg.includes('text/html') ||
        errorMsg.includes('is not a valid JavaScript MIME type') ||
        error?.name === 'TypeError';

      if (typeof window !== 'undefined' && isChunkError) {
        const reloadKey = `seera_chunk_reload_${exportName || 'app'}`;
        const lastReload = Number(sessionStorage.getItem(reloadKey) || '0');
        const now = Date.now();

        // If not reloaded in the last 20 seconds, attempt a single clean reload
        if (now - lastReload > 20000) {
          sessionStorage.setItem(reloadKey, String(now));
          console.info(`[safeLazy] Auto-recovering stale chunk for ${exportName || 'module'}. Refreshing view...`);
          if ('caches' in window) {
            try {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            } catch {}
          }
          window.location.reload();
          // Return pending promise during reload
          return new Promise(() => {});
        }
      }

      // Safe, non-crashing fallback view with retry button
      return {
        default: (props: any) => {
          const lang: Language = props?.currentLang || 'om';
          const isOm = lang === 'om';
          const isAm = lang === 'am';

          return (
            <div className="min-h-[45vh] flex flex-col items-center justify-center p-6 my-8 text-center bg-slate-900/90 border border-amber-500/30 rounded-3xl max-w-xl mx-auto shadow-2xl backdrop-blur-md animate-in fade-in duration-200">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mb-4">
                <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-100 mb-2 font-serif-legal">
                {isOm
                  ? 'Kutaa Seeraa Haaromsuun Barbaachisa'
                  : isAm
                  ? 'ይህ የሕግ ክፍል እንደገና መጫን ይፈልጋል'
                  : 'Legal Module Refresh Required'}
              </h3>
              <p className="text-sm text-slate-400 mb-6 max-w-xs mx-auto">
                {isOm
                  ? 'Kutaan appii kun dogoggora networkii irraan kan ka\'e guutummaatti hin fe\'amne. Maaloo deebisaatii yaalaa.'
                  : isAm
                  ? 'በኔትወርክ ችግር ምክንያት ይህ ክፍል አልተጫነም። እባክዎ እንደገና ይሞክሩ።'
                  : 'A network interruption prevented this module from loading. Please retry to continue your legal work.'}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-8 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-widest shadow-lg shadow-amber-500/20 transition-all active:scale-95"
              >
                {isOm ? 'DEEBISII YAALI' : isAm ? 'እንደገና ይሞክሩ' : 'RETRY LOADING'}
              </button>
            </div>
          );
        },
      };
    }
  });
}
