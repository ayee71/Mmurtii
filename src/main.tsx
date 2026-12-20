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

// Register PWA Service Worker cleanly outside sandboxed preview iframes.
// Inside embedded preview iframes, keep SW unregistered to prevent stale chunk/sandbox errors.
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    if (isInIframeSafe()) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister().catch(() => {});
        }
      }).catch(() => {});
    } else {
      import('virtual:pwa-register')
        .then(({ registerSW }) => {
          registerSW({
            immediate: true,
            onRegisteredSW(_swUrl, registration) {
              if (registration) {
                registration.update().catch(() => {});
              }
            },
            onRegisterError(err) {
              console.warn('[SeeraAI PWA] Service worker registration error:', err);
            },
          });
        })
        .catch(() => {
          import('./services/precedentOfflineSync')
            .then(({ registerPrecedentServiceWorker }) => registerPrecedentServiceWorker().catch(() => {}))
            .catch(() => {});
        });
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
