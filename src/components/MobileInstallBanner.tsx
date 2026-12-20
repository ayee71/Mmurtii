import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { Language } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface MobileInstallBannerProps {
  currentLang: Language;
  onOpenStoreModal?: () => void;
}

const DISMISS_KEY = 'seera_mobile_install_banner_dismissed';

export const MobileInstallBanner: React.FC<MobileInstallBannerProps> = ({
  currentLang,
  onOpenStoreModal,
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [isMobile, setIsMobile] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const ua = (navigator.userAgent || '').toLowerCase();
      const mobileRegex = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
      setIsMobile(mobileRegex.test(ua) || window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Show only on mobile (or whenever native prompt is ready outside iframe), never when installed
  if (isInstalled || dismissed || isInIframe || (!isMobile && !isInstallable)) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) setDismissed(true);
      return;
    }
    if (isIOS) {
      setShowIosHint((prev) => !prev);
      return;
    }
    if (onOpenStoreModal) {
      onOpenStoreModal();
      return;
    }
    setShowIosHint((prev) => !prev);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {}
  };

  const title =
    currentLang === 'am'
      ? 'የSeeraAI መተግበሪያን በስልክዎ ላይ ይጫኑ'
      : currentLang === 'en'
      ? 'Install SeeraAI App on Your Device'
      : "Appii SeeraAI Bilbila Keetiif Fe'i";

  const subtitle = isIOS
    ? currentLang === 'am'
      ? 'Safari → Share → "Add to Home Screen"'
      : currentLang === 'en'
      ? 'Safari → Share → "Add to Home Screen"'
      : 'Safari → Share → "Add to Home Screen"'
    : currentLang === 'am'
    ? 'ፈጣን መዳረሻ እና ከመስመር ውጭ የሕግ ሰነዶች'
    : currentLang === 'en'
    ? 'Fast home-screen launch and offline legal cache'
    : 'Saffisaan banuuf fi offline itti fayyadamuuf';

  const installLabel =
    currentLang === 'am' ? 'ጫን' : currentLang === 'en' ? 'Install' : "Fe'i";

  return (
    <div className="bg-slate-900/95 border-b border-amber-500/35 px-4 py-2.5 text-xs text-slate-200 z-40">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/pwa-192x192.png"
            alt="SeeraAI"
            className="w-8 h-8 rounded-lg shrink-0 border border-amber-500/30"
          />
          <div className="min-w-0">
            <span className="font-bold text-amber-300 block truncate">{title}</span>
            <span className="text-[11px] text-slate-400 block truncate">{subtitle}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleInstallClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer shadow transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{installLabel}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      {showIosHint && (
        <div className="max-w-7xl mx-auto mt-2 pt-2 border-t border-slate-800 text-[11px] text-slate-300">
          {isIOS
            ? currentLang === 'am'
              ? '1. በSafari የ Share ምልክት ይንኩ። 2. "Add to Home Screen" ይምረጡ።'
              : currentLang === 'en'
              ? '1. Tap Share in Safari. 2. Choose "Add to Home Screen".'
              : '1. Safari irratti Share cuqaasi. 2. "Add to Home Screen" filadhu.'
            : currentLang === 'am'
            ? 'የአሳሹን ምናሌ (⋮) በመክፈት "Install app" ወይም "Add to Home screen" ይምረጡ።'
            : currentLang === 'en'
            ? 'Open the browser menu (⋮) and choose "Install app" or "Add to Home screen".'
            : 'Menu browser (⋮) banuun "Install app" ykn "Add to Home screen" filadhu.'}
        </div>
      )}
    </div>
  );
};
