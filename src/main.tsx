import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

import { AuthProvider } from './context/AuthContext.tsx';
import { BookmarkProvider } from './context/BookmarkContext.tsx';
import { ReadingModeProvider } from './context/ReadingModeContext.tsx';

// Safe detection of iframe environment without cross-origin access violations
const isInIframeSafe = (): boolean => {
  try {
    return typeof window !== 'undefined' && (window.location.hostname.includes('aistudio.google.com') || window.self !== window.top);
  } catch {
    return true;
  }
};

// Handle Vite dynamic import chunk preload failures across new deployments
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    console.warn('[Vite Preload] Failed to load dynamic chunk, auto-refreshing page to sync latest bundle:', event);
    const lastReload = Number(sessionStorage.getItem('last_vite_preload_ts') || '0');
    if (Date.now() - lastReload > 15000) {
      sessionStorage.setItem('last_vite_preload_ts', String(Date.now()));
      window.location.reload();
    }
  });

  // Global unhandled rejection shield for transient network/offline events
  window.addEventListener('unhandledrejection', (event) => {
    const reason = String(event?.reason || '');
    if (
      reason.includes('Firestore') ||
      reason.includes('backend') ||
      reason.includes('offline') ||
      reason.includes('Network')
    ) {
      event.preventDefault();
    }
  });
}

// Clean up any rogue or dev service workers safely so Vite dev chunks never go stale
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    if (isInIframeSafe() || import.meta.env.DEV) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister().catch(() => {});
        }
      }).catch(() => {});
    } else {
      const deferSw = () => {
        import('./services/precedentOfflineSync')
          .then(({ registerPrecedentServiceWorker }) => registerPrecedentServiceWorker().catch(() => {}))
          .catch(() => {});
      };
      if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(deferSw, { timeout: 2500 });
      } else {
        setTimeout(deferSw, 1500);
      }
    }
  } catch {
    // Guard against restricted iframe sandbox contexts
  }
}


// Capture initial Vite dev dep hash immediately at boot so lazy-loaded views detect server restarts
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  try {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    for (const entry of entries) {
      const match = entry.name.match(/\/node_modules\/\.vite\/deps\/(?:react|react-dom_client)\.js\?v=([a-zA-Z0-9_-]+)/);
      if (match?.[1]) {
        (window as any).__SEERA_BOOT_VITE_HASH__ = match[1];
        break;
      }
    }
  } catch {
    // Ignore unsupported performance API
  }
}

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <BookmarkProvider>
      <ReadingModeProvider>
        <App />
      </ReadingModeProvider>
    </BookmarkProvider>
  </AuthProvider>
);
