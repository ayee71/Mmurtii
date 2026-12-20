import React, { useState, useEffect } from 'react';
import {
  Download,
  Smartphone,
  Share,
  PlusSquare,
  Check,
  Copy,
  X,
  ExternalLink,
  MoreVertical,
  Monitor,
  ShieldCheck,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  currentLang?: Language;
  variant?: 'navbar' | 'banner' | 'card';
}

function getCopy(lang: Language) {
  if (lang === 'am') {
    return {
      installShort: 'ጫን',
      installFull: 'መተግበሪያውን ጫን',
      bannerTitle: 'SeeraAI መተግበሪያውን በመሳሪያዎ ላይ ይጫኑ',
      bannerDesc: 'ፈጣን መዳረሻ፣ ሙሉ ስክሪን እና ከመስመር ውጭ የሕግ ሰነድ አጠቃቀም።',
      cardTitle: 'የሞባይል እና ዴስክቶፕ መተግበሪያ (PWA)',
      cardDesc: 'ከአሳሹ በቀጥታ በስልክዎ ወይም በኮምፒውተርዎ መነሻ ገጽ ላይ ያክሉት።',
      readyLabel: 'ለመጫን ዝግጁ',
      guideTitle: 'SeeraAIን እንዴት መጫን ይቻላል?',
      iframeNote: 'ይህ መተግበሪያ በውስጠኛው ቅድመ-ዕይታ (iframe) ውስጥ ተከፍቷል። በቀጥታ ለመጫን ሊንኩን ገልብጠው በChrome ወይም በSafari ይክፈቱት።',
      openDirect: 'በአዲስ ትር ክፈት',
      copyLink: 'ሊንኩን ቅዳ',
      copied: 'ተቀድቷል!',
      iosTitle: 'በ iPhone / iPad (Safari) ላይ',
      iosStep1: 'በSafari ከታች ያለውን የ Share (አጋራ) ምልክት ይንኩ።',
      iosStep2: 'ወደ ታች በማሸብለል "Add to Home Screen" ይምረጡ።',
      iosStep3: 'በላይኛው ቀኝ ጥግ "Add" የሚለውን ይጫኑ።',
      androidTitle: 'በ Android (Chrome / Samsung) ላይ',
      androidStep1: 'በአሳሹ ላይኛው ቀኝ ጥግ ያለውን ምናሌ (⋮) ይንኩ።',
      androidStep2: '"Install app" ወይም "Add to Home screen" ይምረጡ።',
      androidStep3: '"Install" የሚለውን በመጫን ያረጋግጡ።',
      desktopTitle: 'በኮምፒውተር (Chrome / Edge) ላይ',
      desktopStep1: 'በአድራሻ አሞሌው (address bar) ቀኝ ጥግ ያለውን የ Install ምልክት ይጫኑ።',
      desktopStep2: 'ወይም የአሳሹን ምናሌ (⋮) በመክፈት "Install SeeraAI" ይምረጡ።',
      firefoxNote: 'በFirefox ላይ፡ ምናሌውን (⋮) በመክፈት "Install" ወይም "Add to Home screen" ይምረጡ።',
      close: 'ዝጋ',
    };
  }
  if (lang === 'en') {
    return {
      installShort: 'Install',
      installFull: 'Install App',
      bannerTitle: 'Install SeeraAI on Your Device',
      bannerDesc: 'Fast launch, full-screen courtroom mode, and offline cached legal access.',
      cardTitle: 'Installable App (PWA)',
      cardDesc: 'Add SeeraAI straight to your phone or desktop home screen directly from the browser.',
      readyLabel: 'Ready to install',
      guideTitle: 'How to Install SeeraAI',
      iframeNote: 'You are viewing SeeraAI inside an embedded preview frame. Open or copy the link in Chrome or Safari to trigger the native install prompt.',
      openDirect: 'Open in New Tab',
      copyLink: 'Copy App Link',
      copied: 'Copied!',
      iosTitle: 'On iPhone / iPad (Safari)',
      iosStep1: 'Tap the Share button in the Safari toolbar.',
      iosStep2: 'Scroll down and choose "Add to Home Screen".',
      iosStep3: 'Tap "Add" in the top-right corner to finish.',
      androidTitle: 'On Android (Chrome / Samsung Internet)',
      androidStep1: 'Tap the browser menu icon (⋮) in the top-right corner.',
      androidStep2: 'Select "Install app" or "Add to Home screen".',
      androidStep3: 'Confirm by tapping "Install".',
      desktopTitle: 'On Desktop (Chrome / Edge)',
      desktopStep1: 'Click the Install icon on the right side of the address bar.',
      desktopStep2: 'Or open the browser menu (⋮) and select "Install SeeraAI".',
      firefoxNote: 'On Firefox: open the menu (⋮) and choose "Install" or "Add to Home screen".',
      close: 'Close',
    };
  }
  return {
    installShort: "App Fe'i",
    installFull: "Appii Fe'i (Install)",
    bannerTitle: "Appii SeeraAI Bilbila ykn Kompiitara Irratti Fe'i",
    bannerDesc: 'Saffisa olaanaa, fuula guutuu fi kuusaa seeraa intarneeta malee fayyadamuuf.',
    cardTitle: 'Appii Of-danda\'e (PWA Install)',
    cardDesc: 'Browser keessaa kallattiin gara Home Screen bilbila ykn kompiitara keetiiitti dabali.',
    readyLabel: "Fe'uuf qophii",
    guideTitle: "SeeraAI Akkamitti Fe'ama?",
    iframeNote: "Yeroo ammaa fuula preview (iframe) keessatti ilaalaa jirta. Kallattiin fe'uuf liinkicha banii ykn garagalchuun Chrome/Safari keessatti bani.",
    openDirect: 'Tab Haaraatti Bani',
    copyLink: 'Liinkii Garagalchi',
    copied: 'Garagalfameera!',
    iosTitle: 'iPhone / iPad (Safari) Irratti',
    iosStep1: 'Safari keessatti mallattoo Share (Qoodi) cuqaasaa.',
    iosStep2: 'Gadi bu\'uun "Add to Home Screen" filadhaa.',
    iosStep3: 'Gubbaa mirgaa irraa "Add" tuquun xumuraa.',
    androidTitle: 'Android (Chrome / Samsung) Irratti',
    androidStep1: 'Gubbaa mirgaa browser irratti mallattoo menu (⋮) tuqaa.',
    androidStep2: '"Install app" ykn "Add to Home screen" filadhaa.',
    androidStep3: '"Install" cuqaasuun mirkaneessaa.',
    desktopTitle: 'Kompiitara (Chrome / Edge) Irratti',
    desktopStep1: 'Sarara teessoo (address bar) mirga irraa mallattoo Install cuqaasaa.',
    desktopStep2: 'Ykn menu browser (⋮) banuun "Install SeeraAI" filadhaa.',
    firefoxNote: 'Firefox irratti: menu (⋮) banuun "Install" ykn "Add to Home screen" filadhaa.',
    close: 'Cufi',
  };
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  currentLang = 'om',
  variant = 'navbar',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, browser, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const t = getCopy(currentLang);

  useEffect(() => {
    if (!showGuide) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showGuide]);

  // If already running as an installed standalone PWA, suppress completely
  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        // User dismissed or browser consumed prompt without completing; keep guide accessible if needed
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const renderModal = () => {
    if (!showGuide) return null;
    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-guide-title"
        onClick={() => setShowGuide(false)}
      >
        <div
          className="w-full max-w-md rounded-3xl bg-slate-900 border border-amber-500/35 p-6 shadow-2xl space-y-4 text-slate-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
                <img
                  src="/pwa-192x192.png"
                  alt="SeeraAI"
                  className="w-8 h-8 rounded-xl object-cover"
                />
              </div>
              <div>
                <h3
                  id="pwa-install-guide-title"
                  className="text-base font-bold font-serif-legal text-slate-100"
                >
                  {t.guideTitle}
                </h3>
                <p className="text-xs text-slate-400">SeeraAI Pro • PWA</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer transition-colors"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {isInIframe && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 space-y-2.5">
              <p className="leading-relaxed">{t.iframeNote}</p>
              <div className="flex items-center gap-2">
                {currentUrl && (
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t.openDirect}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700 cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.copied : t.copyLink}</span>
                </button>
              </div>
            </div>
          )}

          {isIOS ? (
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>{t.iosTitle}</span>
              </div>
              <ol className="space-y-2.5">
                <li className="flex items-start gap-2.5">
                  <Share className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>1. {t.iosStep1}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PlusSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>2. {t.iosStep2}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>3. {t.iosStep3}</span>
                </li>
              </ol>
            </div>
          ) : isAndroid ? (
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>{t.androidTitle}</span>
              </div>
              <ol className="space-y-2.5">
                <li className="flex items-start gap-2.5">
                  <MoreVertical className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>1. {t.androidStep1}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Download className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>2. {t.androidStep2}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>3. {t.androidStep3}</span>
                </li>
              </ol>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <Monitor className="w-4 h-4 shrink-0" />
                <span>{t.desktopTitle}</span>
              </div>
              <ol className="space-y-2.5">
                <li className="flex items-start gap-2.5">
                  <Download className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>1. {t.desktopStep1}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MoreVertical className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>2. {t.desktopStep2}</span>
                </li>
              </ol>
              {browser === 'firefox' && (
                <p className="pt-2 border-t border-slate-800 text-slate-400">{t.firefoxNote}</p>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-emerald-300/90 px-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{t.bannerDesc}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs cursor-pointer transition-colors"
          >
            {t.close}
          </button>
        </div>
      </div>
    );
  };

  if (variant === 'banner') {
    return (
      <>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900 border border-amber-500/40 shadow-lg">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="SeeraAI"
              className="w-10 h-10 rounded-xl shrink-0 border border-amber-500/30"
            />
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-100 truncate">{t.bannerTitle}</h4>
              <p className="text-xs text-slate-400">{t.bannerDesc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{t.installFull}</span>
          </button>
        </div>
        {renderModal()}
      </>
    );
  }

  if (variant === 'card') {
    return (
      <>
        <div className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 p-5 space-y-4 transition-colors">
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="SeeraAI"
              className="w-12 h-12 rounded-2xl shrink-0 border border-amber-500/30 shadow"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-100">{t.cardTitle}</h4>
                {isInstallable && (
                  <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                    {t.readyLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{t.cardDesc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{t.installFull}</span>
          </button>
        </div>
        {renderModal()}
      </>
    );
  }

  // Default: navbar compact button
  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        className={
          isInstallable
            ? 'flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all cursor-pointer shadow-sm shrink-0'
            : 'flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/35 text-amber-300 font-semibold text-xs transition-all cursor-pointer shadow-sm shrink-0'
        }
        title={t.installFull}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline whitespace-nowrap">{t.installShort}</span>
      </button>
      {renderModal()}
    </>
  );
};
