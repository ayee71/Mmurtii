import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Language } from '../i18n/translations';
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Share2,
  Scale,
  Volume2,
  Square,
  History,
} from 'lucide-react';

export interface LegalWisdom {
  topicOm: string;
  topicAm: string;
  topicEn: string;
  proverbOm: string;
  proverbAm: string;
  proverbEn: string;
  explanationOm: string;
  explanationAm: string;
  explanationEn: string;
  sourceCitation: string;
  category: string;
}

export interface DailyLegalWisdomCardProps {
  currentLang: Language;
  wisdom?: LegalWisdom | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: (forceRefresh?: boolean, excludeProverbs?: string[]) => void;
  onAskAi?: (query: string) => void;
}

export const MAX_WISDOM_HISTORY = 5;
const WISDOM_HISTORY_STORAGE_KEY = 'seera_daily_wisdom_history_v1';
const WISDOM_LATEST_STORAGE_KEY = 'seera_daily_wisdom_v2';

export function getWisdomKey(item: LegalWisdom | null | undefined): string {
  if (!item) return '';
  return `${(item.proverbOm || '').trim().toLowerCase()}::${(item.proverbEn || '').trim().toLowerCase()}`;
}

export function appendWisdomToHistory(
  prevHistory: LegalWisdom[],
  incoming: LegalWisdom,
  maxItems: number = MAX_WISDOM_HISTORY,
): { nextHistory: LegalWisdom[]; nextIndex: number } {
  const incomingKey = getWisdomKey(incoming);
  if (!incomingKey || incomingKey === '::') {
    return { nextHistory: prevHistory, nextIndex: Math.max(0, prevHistory.length - 1) };
  }

  const existingIdx = prevHistory.findIndex((item) => getWisdomKey(item) === incomingKey);
  if (existingIdx !== -1) {
    return { nextHistory: prevHistory, nextIndex: existingIdx };
  }

  const nextHistory = [...prevHistory, incoming].slice(-maxItems);
  return {
    nextHistory,
    nextIndex: nextHistory.length - 1,
  };
}

function readStoredHistory(): { items: LegalWisdom[]; index: number } {
  try {
    const raw = localStorage.getItem(WISDOM_HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
        const cleanItems = parsed.items
          .filter((item: any) => item && (item.proverbOm || item.proverbAm || item.proverbEn))
          .slice(-MAX_WISDOM_HISTORY);
        if (cleanItems.length > 0) {
          const idx =
            typeof parsed.index === 'number' && parsed.index >= 0 && parsed.index < cleanItems.length
              ? parsed.index
              : cleanItems.length - 1;
          return { items: cleanItems, index: idx };
        }
      }
    }

    const legacy = localStorage.getItem(WISDOM_LATEST_STORAGE_KEY);
    if (legacy) {
      const parsedLegacy = JSON.parse(legacy);
      if (parsedLegacy?.quote && (parsedLegacy.quote.proverbOm || parsedLegacy.quote.proverbEn)) {
        return { items: [parsedLegacy.quote], index: 0 };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return { items: [], index: 0 };
}

function persistStoredHistory(items: LegalWisdom[], index: number) {
  try {
    const clamped = items.slice(-MAX_WISDOM_HISTORY);
    const clampedIdx = Math.max(0, Math.min(index, clamped.length - 1));
    localStorage.setItem(
      WISDOM_HISTORY_STORAGE_KEY,
      JSON.stringify({ items: clamped, index: clampedIdx }),
    );
    if (clamped.length > 0) {
      localStorage.setItem(
        WISDOM_LATEST_STORAGE_KEY,
        JSON.stringify({
          quote: clamped[clampedIdx] || clamped[clamped.length - 1],
          date: new Date().toDateString(),
        }),
      );
    }
  } catch {
    // Ignore storage write errors
  }
}

export const DailyLegalWisdomCard: React.FC<DailyLegalWisdomCardProps> = ({
  currentLang,
  wisdom: externalWisdom,
  loading: externalLoading,
  error: externalError,
  onRefresh: externalOnRefresh,
  onAskAi,
}) => {
  const isControlled = externalWisdom !== undefined;
  const initialStoredRef = useRef<{ items: LegalWisdom[]; index: number } | null>(null);
  if (initialStoredRef.current === null) {
    initialStoredRef.current = readStoredHistory();
  }

  const [history, setHistory] = useState<LegalWisdom[]>(() => {
    const base = initialStoredRef.current?.items || [];
    if (externalWisdom) {
      return appendWisdomToHistory(base, externalWisdom).nextHistory;
    }
    return base;
  });

  const [historyIndex, setHistoryIndex] = useState<number>(() => {
    const base = initialStoredRef.current?.items || [];
    if (externalWisdom) {
      return appendWisdomToHistory(base, externalWisdom).nextIndex;
    }
    return initialStoredRef.current?.index || 0;
  });

  const [internalLoading, setInternalLoading] = useState<boolean>(
    !isControlled && history.length === 0,
  );
  const [internalError, setInternalError] = useState<string | null>(null);

  const loading = isControlled && externalLoading !== undefined ? externalLoading : internalLoading;
  const error = isControlled && externalError !== undefined ? externalError : internalError;
  const activeWisdom =
    history[historyIndex] ||
    (history.length > 0 ? history[history.length - 1] : null) ||
    externalWisdom ||
    null;

  const [copied, setCopied] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'shared' | 'copied'>('idle');
  const [displayMode, setDisplayMode] = useState<'trilingual' | 'current'>('trilingual');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const lastSyncedExternalKeyRef = useRef<string>(getWisdomKey(externalWisdom));

  // Sync incoming external wisdom updates into the 5-item local history
  useEffect(() => {
    if (!externalWisdom) return;
    const extKey = getWisdomKey(externalWisdom);
    if (!extKey) return;

    setHistory((prev) => {
      const { nextHistory, nextIndex } = appendWisdomToHistory(prev, externalWisdom);
      setHistoryIndex(nextIndex);
      persistStoredHistory(nextHistory, nextIndex);
      return nextHistory;
    });
    lastSyncedExternalKeyRef.current = extKey;
  }, [externalWisdom]);

  // Persist index changes when navigating history
  useEffect(() => {
    if (history.length > 0) {
      persistStoredHistory(history, historyIndex);
    }
  }, [history, historyIndex]);

  // Stop speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const fetchWisdom = useCallback(
    async (forceRefresh = false) => {
      const excludeProverbs = history
        .map((item) => item.proverbEn || item.proverbOm)
        .filter(Boolean)
        .slice(-MAX_WISDOM_HISTORY);

      if (externalOnRefresh) {
        externalOnRefresh(forceRefresh, excludeProverbs);
        return;
      }

      setInternalLoading(true);
      setInternalError(null);
      try {
        const params = new URLSearchParams();
        if (forceRefresh) params.set('refresh', 'true');
        if (excludeProverbs.length > 0) params.set('exclude', excludeProverbs.join('||'));
        const qs = params.toString();
        const url = qs ? `/api/legal-wisdom?${qs}` : '/api/legal-wisdom';

        const res = await fetch(url);
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.wisdom) {
          throw new Error(data?.error || 'Daily legal wisdom service unavailable');
        }

        const fetched: LegalWisdom = data.wisdom;
        setHistory((prev) => {
          const { nextHistory, nextIndex } = appendWisdomToHistory(prev, fetched);
          setHistoryIndex(nextIndex);
          persistStoredHistory(nextHistory, nextIndex);
          return nextHistory;
        });
      } catch (err: any) {
        console.warn('Failed to load daily wisdom:', err);
        setInternalError(err?.message || 'Unable to load daily legal wisdom.');
      } finally {
        setInternalLoading(false);
      }
    },
    [externalOnRefresh, history],
  );

  useEffect(() => {
    if (!isControlled && history.length === 0) {
      void fetchWisdom(false);
    }
  }, [isControlled, history.length, fetchWisdom]);

  const handlePrevHistory = () => {
    if (historyIndex > 0) {
      setHistoryIndex((idx) => Math.max(0, idx - 1));
    }
  };

  const handleNextHistory = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex((idx) => Math.min(history.length - 1, idx + 1));
    }
  };

  const handleCopy = () => {
    if (!activeWisdom) return;
    const text = `⚖️ SEERAAI PRO — Daily Legal Wisdom\n\n[Oromoo]: ${activeWisdom.proverbOm}\n[Amharic]: ${activeWisdom.proverbAm}\n[English]: ${activeWisdom.proverbEn}\n\nSource: ${activeWisdom.sourceCitation}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleShare = async () => {
    if (!activeWisdom) return;
    const localizedProverb =
      currentLang === 'am'
        ? activeWisdom.proverbAm
        : currentLang === 'en'
          ? activeWisdom.proverbEn
          : activeWisdom.proverbOm;
    const shareText = `⚖️ SEERAAI PRO — Daily Legal Wisdom\n\n"${localizedProverb}"\n\n📚 ${activeWisdom.sourceCitation}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'SEERAAI PRO • Legal Wisdom',
          text: shareText,
          url: window.location.href,
        });
        setSharedStatus('shared');
        setTimeout(() => setSharedStatus('idle'), 2200);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard?.writeText(shareText);
      setSharedStatus('copied');
      setTimeout(() => setSharedStatus('idle'), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleToggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !activeWisdom) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const textToRead =
      currentLang === 'am'
        ? `${activeWisdom.proverbAm}. ${activeWisdom.explanationAm}`
        : currentLang === 'en'
          ? `${activeWisdom.proverbEn}. ${activeWisdom.explanationEn}`
          : `${activeWisdom.proverbOm}. ${activeWisdom.explanationOm}`;

    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = currentLang === 'am' ? 'am-ET' : currentLang === 'en' ? 'en-US' : 'om-ET';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleAskAiDeepDive = () => {
    if (!activeWisdom || !onAskAi) return;
    const prompt =
      currentLang === 'am'
        ? `ይህን የሕግ መርሕ በኢትዮጵያ ሕግና በሰበር ውሳኔዎች አብራራ፦ "${activeWisdom.proverbAm}" (ምንጭ፦ ${activeWisdom.sourceCitation})`
        : currentLang === 'en'
          ? `Explain this legal principle under Ethiopian statutory law and Federal Cassation decisions: "${activeWisdom.proverbEn}" (Reference: ${activeWisdom.sourceCitation})`
          : `Qajeeltoo seeraa kana seera Itoophiyaa fi murtiiwwan Dhaddacha Ijibbaataa wajjin xiinxaliitii ibsi: "${activeWisdom.proverbOm}" (Madda: ${activeWisdom.sourceCitation})`;
    onAskAi(prompt);
  };

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  if (loading && !activeWisdom) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="legal-wisdom-card animate-in fade-in duration-500 bg-slate-900 border border-amber-500/30 rounded-[2.5rem] p-6 sm:p-8 shadow-2xl flex flex-col items-center justify-center gap-3 text-amber-400 font-mono text-xs"
      >
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 animate-spin" />
          <span className="text-sm font-bold tracking-wide">Loading...</span>
        </div>
        <span className="text-[11px] text-slate-400">
          {currentLang === 'am'
            ? 'የዕለቱ የሕግ ጥበብ ከGemini AI በመጫን ላይ ነው...'
            : currentLang === 'en'
              ? 'Fetching daily Ethiopian legal proverb from AI...'
              : "Ogummaan seeraa guyyaa Gemini AI irraa fe'amaa jira..."}
        </span>
      </div>
    );
  }

  if (!activeWisdom && error) {
    return (
      <div className="legal-wisdom-card bg-slate-900 border border-red-500/30 rounded-[2.5rem] p-6 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <span className="text-red-300">{error}</span>
        <button
          type="button"
          onClick={() => void fetchWisdom(true)}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{currentLang === 'om' ? "Irra Deebi'ii Yaali" : currentLang === 'am' ? 'እንደገና ሞክር' : 'Retry'}</span>
        </button>
      </div>
    );
  }

  if (!activeWisdom) return null;

  const canGoPrev = historyIndex > 0;
  const canGoNext = historyIndex < history.length - 1;
  const wisdomKey = getWisdomKey(activeWisdom) || 'loaded';

  return (
    <div
      key={wisdomKey}
      aria-busy={loading}
      className="legal-wisdom-card animate-in fade-in duration-700 ease-out transition-all bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 border border-amber-500/40 rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative overflow-hidden group"
    >
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 blur-[100px] rounded-full pointer-events-none -mr-32 -mt-32" />

      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-indigo-500/20 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-lg shrink-0">
            <Sparkles className={`w-5 h-5 ${loading ? 'animate-spin' : 'animate-pulse'}`} />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-[.3em] text-amber-400">
              SEERAAI AI • DAILY LEGAL WISDOM
            </div>
            <h2 className="text-white font-black text-base sm:text-lg flex flex-wrap items-center gap-2">
              <span>
                {currentLang === 'om'
                  ? activeWisdom.topicOm
                  : currentLang === 'am'
                    ? activeWisdom.topicAm
                    : activeWisdom.topicEn}
              </span>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-indigo-900/60 text-indigo-300 border border-indigo-500/30">
                {activeWisdom.category}
              </span>
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Temporary Loading... Indicator when refreshing */}
          {loading && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-amber-300 bg-amber-950/80 border border-amber-500/40 px-3 py-1.5 rounded-xl animate-pulse shadow"
            >
              <RefreshCw className="w-3 h-3 animate-spin text-amber-400" />
              <span>Loading...</span>
            </span>
          )}

          {/* Local History Navigation (Last 5 Proverbs) */}
          {history.length > 0 && (
            <div
              role="group"
              aria-label="Legal proverb history navigation"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-950/90 border border-indigo-500/30 p-1"
            >
              <button
                type="button"
                onClick={handlePrevHistory}
                disabled={!canGoPrev || loading}
                aria-label="Previous proverb"
                title={currentLang === 'om' ? 'Mamassa duraa' : currentLang === 'am' ? 'ቀዳሚ ምሳሌ' : 'Previous proverb'}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <span
                className="px-2 font-mono text-[10px] font-bold text-amber-300 flex items-center gap-1 select-none"
                title={
                  currentLang === 'om'
                    ? `Kuusaa seenaa 5 keessaa ${historyIndex + 1}/${history.length}`
                    : `History ${historyIndex + 1} of ${history.length}`
                }
              >
                <History className="w-3 h-3 text-indigo-400" aria-hidden="true" />
                <span>
                  {historyIndex + 1}/{history.length}
                </span>
              </span>

              <button
                type="button"
                onClick={handleNextHistory}
                disabled={!canGoNext || loading}
                aria-label="Next proverb"
                title={currentLang === 'om' ? 'Mamassa itti aanu' : currentLang === 'am' ? 'ቀጣይ ምሳሌ' : 'Next proverb'}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setDisplayMode(displayMode === 'trilingual' ? 'current' : 'trilingual')}
            className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer"
            title="Switch Language View"
          >
            {displayMode === 'trilingual' ? '🌐 Trilingual View' : '🎯 Single View'}
          </button>

          {speechSupported && (
            <button
              type="button"
              onClick={handleToggleSpeech}
              disabled={loading}
              aria-label={isSpeaking ? 'Stop reading aloud' : 'Read legal proverb aloud'}
              title={isSpeaking ? 'Stop' : currentLang === 'om' ? 'Sagaleen dhaggeeffadhu' : 'Listen'}
              className={`p-2 rounded-xl border transition cursor-pointer disabled:opacity-50 ${
                isSpeaking
                  ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {isSpeaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => void fetchWisdom(true)}
            disabled={loading}
            aria-label="Refresh legal proverb"
            title={
              loading
                ? 'Loading...'
                : currentLang === 'om'
                  ? 'Mamassa haaraa fidi'
                  : currentLang === 'am'
                    ? 'አዲስ ምሳሌ አምጣ'
                    : 'Refresh legal proverb'
            }
            className="refresh-wisdom-btn p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-900 border border-amber-500/30 text-amber-300 hover:text-white hover:bg-amber-500/10 active:scale-95 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            <span className="text-[11px] font-bold hidden sm:inline">
              {loading
                ? 'Loading...'
                : currentLang === 'om'
                  ? 'Haaromsi'
                  : currentLang === 'am'
                    ? 'አድስ'
                    : 'Refresh'}
            </span>
          </button>
        </div>
      </div>

      {/* History Quick-Select Dots (when more than 1 item in history) */}
      {history.length > 1 && (
        <div className="flex items-center justify-between gap-2 pt-3 relative z-10 text-[10px] font-mono text-slate-400">
          <span>
            {currentLang === 'om'
              ? `Seenaa dhiyoo (${history.length}/${MAX_WISDOM_HISTORY})`
              : currentLang === 'am'
                ? `የቅርብ ጊዜ ታሪክ (${history.length}/${MAX_WISDOM_HISTORY})`
                : `Recent History (${history.length}/${MAX_WISDOM_HISTORY})`}
          </span>
          <div className="flex items-center gap-1.5">
            {history.map((item, idx) => (
              <button
                key={getWisdomKey(item) || idx}
                type="button"
                onClick={() => setHistoryIndex(idx)}
                disabled={loading}
                aria-label={`View proverb ${idx + 1}: ${item.topicEn || item.topicOm}`}
                title={item.topicOm || item.topicEn}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === historyIndex
                    ? 'w-6 bg-amber-400'
                    : 'w-2 bg-slate-700 hover:bg-slate-500'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Body Content with Temporary Loading Overlay */}
      <div className="relative my-6 z-10">
        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-20 rounded-2xl bg-slate-950/75 backdrop-blur-xs border border-amber-500/30 flex flex-col items-center justify-center gap-2 text-amber-300"
          >
            <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
            <span className="font-mono text-xs font-bold tracking-wider">Loading...</span>
            <span className="text-[11px] text-slate-300">
              {currentLang === 'om'
                ? "Mamassa seeraa haaraa API irraa fidaa jira..."
                : currentLang === 'am'
                  ? 'አዲስ የሕግ ምሳሌ ከAPI በማምጣት ላይ...'
                  : 'Fetching new legal proverb from API...'}
            </span>
          </div>
        )}

        <div
          className={`space-y-4 transition-opacity duration-300 ${
            loading ? 'opacity-40 pointer-events-none' : 'opacity-100'
          }`}
        >
          {displayMode === 'trilingual' ? (
            <div className="space-y-4">
              {/* Afaan Oromoo */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-indigo-500/30 space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest block">
                  Afaan Oromoo (Gadaa Maxim)
                </span>
                <p className="text-slate-100 text-sm sm:text-base font-serif italic leading-relaxed">
                  "{activeWisdom.proverbOm}"
                </p>
                <p className="text-slate-400 text-xs pt-1">{activeWisdom.explanationOm}</p>
              </div>

              {/* Amharic */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-indigo-500/30 space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-indigo-300 uppercase tracking-widest block">
                  አማርኛ (የሕግ ምሳሌ)
                </span>
                <p className="text-slate-100 text-sm sm:text-base font-serif italic leading-relaxed">
                  "{activeWisdom.proverbAm}"
                </p>
                <p className="text-slate-400 text-xs pt-1">{activeWisdom.explanationAm}</p>
              </div>

              {/* English */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-indigo-500/30 space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block">
                  English (Legal Principle)
                </span>
                <p className="text-slate-100 text-sm sm:text-base font-serif italic leading-relaxed">
                  "{activeWisdom.proverbEn}"
                </p>
                <p className="text-slate-400 text-xs pt-1">{activeWisdom.explanationEn}</p>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-950/90 border border-amber-500/30 space-y-3">
              <p className="text-white text-base sm:text-lg font-serif italic leading-relaxed">
                "
                {currentLang === 'om'
                  ? activeWisdom.proverbOm
                  : currentLang === 'am'
                    ? activeWisdom.proverbAm
                    : activeWisdom.proverbEn}
                "
              </p>
              <p className="text-slate-300 text-xs leading-relaxed">
                {currentLang === 'om'
                  ? activeWisdom.explanationOm
                  : currentLang === 'am'
                    ? activeWisdom.explanationAm
                    : activeWisdom.explanationEn}
              </p>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-500/30 bg-rose-950/40 px-3 py-2 text-xs text-rose-200 relative z-10"
        >
          {error}
        </div>
      )}

      {/* Footer Citation & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-4 border-t border-indigo-500/20 text-xs relative z-10">
        <div className="text-indigo-300 font-mono flex items-center gap-2">
          <span>📚 Madda:</span>
          <strong className="text-amber-400">{activeWisdom.sourceCitation}</strong>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onAskAi && (
            <button
              type="button"
              onClick={handleAskAiDeepDive}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 text-emerald-300 hover:bg-emerald-900/60 hover:text-white font-bold text-[10px] uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>
                {currentLang === 'om'
                  ? 'SeeraAI tiin Xiinxali'
                  : currentLang === 'am'
                    ? 'በSeeraAI ተንትን'
                    : 'Analyze with AI'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleShare()}
            disabled={loading}
            className="p-2 sm:px-3 sm:py-2 rounded-xl border border-indigo-500/30 bg-slate-900 text-indigo-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            aria-label="Share legal proverb"
          >
            {sharedStatus !== 'idle' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">
              {sharedStatus === 'shared'
                ? 'Shared'
                : sharedStatus === 'copied'
                  ? 'Copied'
                  : currentLang === 'am'
                    ? 'አጋራ'
                    : currentLang === 'om'
                      ? 'Qoodi'
                      : 'Share'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void fetchWisdom(true)}
            disabled={loading}
            aria-label="Refresh legal proverb"
            title={loading ? 'Loading...' : 'Refresh legal proverb'}
            className="p-2 sm:px-3 sm:py-2 rounded-xl border border-amber-500/30 bg-slate-900 text-amber-300 hover:text-white hover:bg-amber-500/10 transition active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            <span className="text-[11px] font-bold hidden sm:inline">
              {loading
                ? 'Loading...'
                : currentLang === 'om'
                  ? 'Haaromsi'
                  : currentLang === 'am'
                    ? 'አድስ'
                    : 'Refresh'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-5 py-2.5 rounded-xl font-bold uppercase text-[10px] tracking-widest transition shadow-lg flex items-center gap-2 active:scale-95 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-slate-950" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Wisdom'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
