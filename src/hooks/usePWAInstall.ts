import { useEffect, useState, useCallback } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type DetectedBrowser = 'chrome' | 'edge' | 'samsung' | 'firefox' | 'safari' | 'other';

declare global {
  interface Window {
    __SEERA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null;
  }
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

function detectIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function detectBrowser(ua: string): DetectedBrowser {
  if (/samsungbrowser/i.test(ua)) return 'samsung';
  if (/edga|edgios|edg\//i.test(ua)) return 'edge';
  if (/firefox|fxios/i.test(ua)) return 'firefox';
  if (/chrome|crios|chromium/i.test(ua)) return 'chrome';
  if (/safari/i.test(ua)) return 'safari';
  return 'other';
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window !== 'undefined' && window.__SEERA_DEFERRED_PROMPT__) {
      return window.__SEERA_DEFERRED_PROMPT__;
    }
    return null;
  });
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInIframe, setIsInIframe] = useState<boolean>(() => detectIframe());
  const [browser, setBrowser] = useState<DetectedBrowser>('other');
  const [lastOutcome, setLastOutcome] = useState<'accepted' | 'dismissed' | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsInstalled(detectStandalone());
    setIsInIframe(detectIframe());

    const ua = window.navigator.userAgent || '';
    const isIOSDevice =
      /iphone|ipad|ipod/i.test(ua) ||
      (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    setIsIOS(isIOSDevice);
    setIsAndroid(/android/i.test(ua));
    setBrowser(detectBrowser(ua));

    // Sync any prompt captured before React mounted
    if (window.__SEERA_DEFERRED_PROMPT__) {
      setDeferredPrompt(window.__SEERA_DEFERRED_PROMPT__);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__SEERA_DEFERRED_PROMPT__ = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handlePromptReady = () => {
      if (window.__SEERA_DEFERRED_PROMPT__) {
        setDeferredPrompt(window.__SEERA_DEFERRED_PROMPT__);
      }
    };

    const handleAppInstalled = () => {
      window.__SEERA_DEFERRED_PROMPT__ = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
      setLastOutcome('accepted');
    };

    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      } else {
        setIsInstalled(detectStandalone());
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('seera:pwa_prompt_ready', handlePromptReady);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('seera:pwa_installed', handleAppInstalled);
    if (standaloneQuery.addEventListener) {
      standaloneQuery.addEventListener('change', handleDisplayModeChange);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('seera:pwa_prompt_ready', handlePromptReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('seera:pwa_installed', handleAppInstalled);
      if (standaloneQuery.removeEventListener) {
        standaloneQuery.removeEventListener('change', handleDisplayModeChange);
      }
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    const promptToUse = deferredPrompt || (typeof window !== 'undefined' ? window.__SEERA_DEFERRED_PROMPT__ : null);
    if (!promptToUse) return false;
    try {
      await promptToUse.prompt();
      const { outcome } = await promptToUse.userChoice;
      setLastOutcome(outcome);
      if (outcome === 'accepted') {
        window.__SEERA_DEFERRED_PROMPT__ = null;
        setIsInstalled(true);
        setDeferredPrompt(null);
        return true;
      }
      // Clear consumed prompt event (Chromium allows prompt() only once per event)
      window.__SEERA_DEFERRED_PROMPT__ = null;
      setDeferredPrompt(null);
      return false;
    } catch (err) {
      console.warn('[SeeraAI PWA] Install prompt failed:', err);
      return false;
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isAndroid,
    isInIframe,
    browser,
    lastOutcome,
    install,
  };
}
