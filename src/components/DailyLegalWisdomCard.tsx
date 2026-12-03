import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Language } from '../i18n/translations';
import { getAppBaseUrl } from '../services/shareUrl';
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
  Globe,
  ExternalLink,
} from 'lucide-react';

export interface LegalWisdomGroundingSource {
  title: string;
  url: string;
}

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
  liveGroundingUsed?: boolean;
  liveGroundingSources?: LegalWisdomGroundingSource[];
  liveGroundingQueries?: string[];
}

export interface DailyLegalWisdomCardProps {
  currentLang: Language;
  wisdom?: LegalWisdom | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: (
    forceRefresh?: boolean,
    excludeProverbs?: string[],
    options?: { liveGrounding?: boolean; focusProverb?: string },
  ) => void;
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
    const existing = prevHistory[existingIdx];
    const shouldRefreshEntry =
      Boolean(incoming.liveGroundingUsed && !existing.liveGroundingUsed) ||
      incoming.explanationEn !== existing.explanationEn ||
      incoming.explanationOm !== existing.explanationOm ||
      incoming.explanationAm !== existing.explanationAm;

    if (shouldRefreshEntry) {
      const updated = [...prevHistory];
      updated[existingIdx] = incoming;
      return { nextHistory: updated, nextIndex: existingIdx };
    }
    return { nextHistory: prevHistory, nextIndex: existingIdx };
  }

  const nextHistory = [...prevHistory, incoming].slice(-maxItems);
  return {
    nextHistory,
    nextIndex: nextHistory.length - 1,
  };
}

function encodeBase64UrlUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64UrlUtf8(encoded: string): string {
  let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeLegalWisdomForDeepLink(wisdom: LegalWisdom): string {
  try {
    const buildPayload = (maxExplanationLen?: number) => ({
      to: (wisdom.topicOm || '').trim(),
      ta: (wisdom.topicAm || '').trim(),
      te: (wisdom.topicEn || '').trim(),
      po: (wisdom.proverbOm || '').trim(),
      pa: (wisdom.proverbAm || '').trim(),
      pe: (wisdom.proverbEn || '').trim(),
      eo: maxExplanationLen
        ? (wisdom.explanationOm || '').trim().slice(0, maxExplanationLen)
        : (wisdom.explanationOm || '').trim(),
      ea: maxExplanationLen
        ? (wisdom.explanationAm || '').trim().slice(0, maxExplanationLen)
        : (wisdom.explanationAm || '').trim(),
      ee: maxExplanationLen
        ? (wisdom.explanationEn || '').trim().slice(0, maxExplanationLen)
        : (wisdom.explanationEn || '').trim(),
      sc: (wisdom.sourceCitation || '').trim(),
      ca: (wisdom.category || '').trim(),
    });

    const fullEncoded = encodeBase64UrlUtf8(JSON.stringify(buildPayload()));
    if (fullEncoded.length <= 1600) {
      return fullEncoded;
    }
    return encodeBase64UrlUtf8(JSON.stringify(buildPayload(180)));
  } catch {
    return '';
  }
}

export function decodeLegalWisdomFromUrl(searchString?: string): LegalWisdom | null {
  try {
    const rawSearch =
      typeof searchString === 'string'
        ? searchString
        : typeof window !== 'undefined'
          ? window.location.search
          : '';
    if (!rawSearch) return null;

    const queryPart = rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch;
    const params = new URLSearchParams(queryPart);
    const encoded = params.get('wisdom');
    if (!encoded) return null;

    const parsed = JSON.parse(decodeBase64UrlUtf8(encoded));
    if (!parsed || typeof parsed !== 'object') return null;

    const proverbOm = String(parsed.po ?? parsed.proverbOm ?? '').trim();
    const proverbAm = String(parsed.pa ?? parsed.proverbAm ?? '').trim();
    const proverbEn = String(parsed.pe ?? parsed.proverbEn ?? '').trim();
    if (!proverbOm && !proverbAm && !proverbEn) return null;

    return {
      topicOm: String(parsed.to ?? parsed.topicOm ?? 'Ogummaa Seeraa').trim(),
      topicAm: String(parsed.ta ?? parsed.topicAm ?? 'የሕግ ጥበብ').trim(),
      topicEn: String(parsed.te ?? parsed.topicEn ?? 'Legal Wisdom').trim(),
      proverbOm: proverbOm || proverbEn || proverbAm,
      proverbAm: proverbAm || proverbEn || proverbOm,
      proverbEn: proverbEn || proverbOm || proverbAm,
      explanationOm: String(parsed.eo ?? parsed.explanationOm ?? '').trim(),
      explanationAm: String(parsed.ea ?? parsed.explanationAm ?? '').trim(),
      explanationEn: String(parsed.ee ?? parsed.explanationEn ?? '').trim(),
      sourceCitation: String(parsed.sc ?? parsed.sourceCitation ?? 'Ethiopian Legal Tradition').trim(),
      category: String(parsed.ca ?? parsed.category ?? 'Legal Wisdom').trim(),
    };
  } catch {
    return null;
  }
}

export function buildLegalWisdomDeepLink(wisdom: LegalWisdom, lang: Language = 'om'): string {
  const base = getAppBaseUrl().replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('tab', 'home');
  params.set('lang', lang);
  const encoded = encodeLegalWisdomForDeepLink(wisdom);
  if (encoded) {
    params.set('wisdom', encoded);
  }
  return `${base}/?${params.toString()}`;
}

export function buildLegalWisdomTelegramShareUrl(
  wisdom: LegalWisdom,
  lang: Language = 'om',
): string {
  const deepLink = buildLegalWisdomDeepLink(wisdom, lang);
  const localizedTopic =
    lang === 'am' ? wisdom.topicAm : lang === 'en' ? wisdom.topicEn : wisdom.topicOm;
  const localizedProverb =
    lang === 'am' ? wisdom.proverbAm : lang === 'en' ? wisdom.proverbEn : wisdom.proverbOm;
  const localizedExplanation =
    lang === 'am'
      ? wisdom.explanationAm
      : lang === 'en'
        ? wisdom.explanationEn
        : wisdom.explanationOm;

  const textParts = [
    `⚖️ SEERAAI PRO • ${localizedTopic || 'Daily Legal Wisdom'}`,
    `"${localizedProverb}"`,
    localizedExplanation ? localizedExplanation.slice(0, 220) : '',
    `📚 ${wisdom.sourceCitation}`,
  ].filter(Boolean);

  return `https://t.me/share/url?url=${encodeURIComponent(deepLink)}&text=${encodeURIComponent(textParts.join('\n\n'))}`;
}

export function formatLegalWisdomForClipboard(
  wisdom: LegalWisdom,
  currentLang: Language = 'om',
  displayMode: 'trilingual' | 'current' = 'trilingual',
): string {
  const sourceLine = `📚 Source: ${wisdom.sourceCitation || 'Ethiopian Legal Tradition'}`;

  if (displayMode === 'current') {
    const topic =
      currentLang === 'am'
        ? wisdom.topicAm
        : currentLang === 'en'
          ? wisdom.topicEn
          : wisdom.topicOm;
    const proverb =
      currentLang === 'am'
        ? wisdom.proverbAm
        : currentLang === 'en'
          ? wisdom.proverbEn
          : wisdom.proverbOm;
    const explanation =
      currentLang === 'am'
        ? wisdom.explanationAm
        : currentLang === 'en'
          ? wisdom.explanationEn
          : wisdom.explanationOm;

    return [
      `⚖️ SEERAAI PRO — ${topic || 'Daily Legal Proverb'}`,
      `"${proverb}"`,
      explanation ? `Explanation: ${explanation}` : '',
      sourceLine,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  const sections = [
    `⚖️ SEERAAI PRO — Daily Legal Proverb`,
    [
      '[Afaan Oromoo]',
      `"${wisdom.proverbOm}"`,
      wisdom.explanationOm ? `Ibsa: ${wisdom.explanationOm}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    [
      '[አማርኛ]',
      `"${wisdom.proverbAm}"`,
      wisdom.explanationAm ? `ማብራሪያ: ${wisdom.explanationAm}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    [
      '[English]',
      `"${wisdom.proverbEn}"`,
      wisdom.explanationEn ? `Explanation: ${wisdom.explanationEn}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    sourceLine,
  ];

  return sections.join('\n\n');
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

function openExternalShareSafe(url: string): void {
  if (typeof document === 'undefined') return;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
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

  const initialSharedWisdomRef = useRef<LegalWisdom | null | undefined>(undefined);
  if (initialSharedWisdomRef.current === undefined) {
    initialSharedWisdomRef.current = decodeLegalWisdomFromUrl();
  }
  const initialPrimaryWisdom = initialSharedWisdomRef.current || externalWisdom || null;

  const [history, setHistory] = useState<LegalWisdom[]>(() => {
    const base = initialStoredRef.current?.items || [];
    if (initialPrimaryWisdom) {
      return appendWisdomToHistory(base, initialPrimaryWisdom).nextHistory;
    }
    return base;
  });

  const [historyIndex, setHistoryIndex] = useState<number>(() => {
    const base = initialStoredRef.current?.items || [];
    if (initialPrimaryWisdom) {
      return appendWisdomToHistory(base, initialPrimaryWisdom).nextIndex;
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
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'shared'>('idle');
  const [sharedDeepLink, setSharedDeepLink] = useState<string | null>(null);
  const [copiedDeepLink, setCopiedDeepLink] = useState(false);
  const [displayMode, setDisplayMode] = useState<'trilingual' | 'current'>('trilingual');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveGrounding, setLiveGrounding] = useState<boolean>(
    Boolean(initialPrimaryWisdom?.liveGroundingUsed),
  );
  const lastSyncedExternalKeyRef = useRef<string>(getWisdomKey(externalWisdom));
  const lastSyncedGroundedRef = useRef<boolean>(Boolean(externalWisdom?.liveGroundingUsed));
  const historyRef = useRef<LegalWisdom[]>(history);
  historyRef.current = history;

  // Sync incoming external wisdom updates into the 5-item local history
  useEffect(() => {
    if (!externalWisdom) return;
    const extKey = getWisdomKey(externalWisdom);
    const extGrounded = Boolean(externalWisdom.liveGroundingUsed);
    if (
      !extKey ||
      (extKey === lastSyncedExternalKeyRef.current &&
        extGrounded === lastSyncedGroundedRef.current)
    ) {
      return;
    }

    const { nextHistory, nextIndex } = appendWisdomToHistory(historyRef.current, externalWisdom);
    historyRef.current = nextHistory;
    setHistory(nextHistory);
    setHistoryIndex(nextIndex);
    persistStoredHistory(nextHistory, nextIndex);
    lastSyncedExternalKeyRef.current = extKey;
    lastSyncedGroundedRef.current = extGrounded;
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
    async (
      forceRefresh = false,
      options?: { liveGroundingOverride?: boolean; focusProverb?: string },
    ) => {
      const useLiveGrounding =
        options?.liveGroundingOverride !== undefined
          ? options.liveGroundingOverride
          : liveGrounding;

      const excludeProverbs = historyRef.current
        .map((item) => item.proverbEn || item.proverbOm)
        .filter(Boolean)
        .slice(-MAX_WISDOM_HISTORY);

      if (externalOnRefresh) {
        externalOnRefresh(forceRefresh, excludeProverbs, {
          liveGrounding: useLiveGrounding,
          focusProverb: options?.focusProverb,
        });
        return;
      }

      setInternalLoading(true);
      setInternalError(null);
      try {
        const params = new URLSearchParams();
        if (forceRefresh) params.set('refresh', 'true');
        if (useLiveGrounding) params.set('liveGrounding', 'true');
        if (options?.focusProverb) params.set('focusProverb', options.focusProverb.slice(0, 320));
        if (excludeProverbs.length > 0 && !options?.focusProverb) {
          params.set('exclude', excludeProverbs.join('||'));
        }
        const qs = params.toString();
        const url = qs ? `/api/legal-wisdom?${qs}` : '/api/legal-wisdom';

        const res = await fetch(url);
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.wisdom) {
          throw new Error(data?.error || 'Daily legal wisdom service unavailable');
        }

        const fetched: LegalWisdom = data.wisdom;
        const { nextHistory, nextIndex } = appendWisdomToHistory(historyRef.current, fetched);
        historyRef.current = nextHistory;
        setHistory(nextHistory);
        setHistoryIndex(nextIndex);
        persistStoredHistory(nextHistory, nextIndex);
      } catch (err: any) {
        console.warn('Failed to load daily wisdom:', err);
        setInternalError(err?.message || 'Unable to load daily legal wisdom.');
      } finally {
        setInternalLoading(false);
      }
    },
    [externalOnRefresh, liveGrounding],
  );

  const handleToggleLiveGrounding = () => {
    const nextEnabled = !liveGrounding;
    setLiveGrounding(nextEnabled);
    if (nextEnabled) {
      const currentProverbFocus = activeWisdom
        ? activeWisdom.proverbEn || activeWisdom.proverbOm || activeWisdom.proverbAm
        : undefined;
      void fetchWisdom(true, {
        liveGroundingOverride: true,
        focusProverb: currentProverbFocus,
      });
    }
  };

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

  const handleCopy = async () => {
    if (!activeWisdom) return;
    const text = formatLegalWisdomForClipboard(activeWisdom, currentLang, displayMode);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const wisdomDeepLink = activeWisdom
    ? buildLegalWisdomDeepLink(activeWisdom, currentLang)
    : '';

  const telegramShareUrl = activeWisdom
    ? buildLegalWisdomTelegramShareUrl(activeWisdom, currentLang)
    : '';

  const handleShare = () => {
    if (!activeWisdom || !telegramShareUrl) return;
    openExternalShareSafe(telegramShareUrl);
    setSharedStatus('shared');
    setSharedDeepLink(wisdomDeepLink);
    setTimeout(() => {
      setSharedStatus('idle');
      setSharedDeepLink(null);
    }, 6000);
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
                data-testid="wisdom-prev-btn"
                aria-label="Previous proverb"
                title={currentLang === 'om' ? 'Mamassa duraa' : currentLang === 'am' ? 'ቀዳሚ ምሳሌ' : 'Previous proverb'}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <span
                data-testid="wisdom-history-counter"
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
                data-testid="wisdom-next-btn"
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
            role="switch"
            aria-checked={liveGrounding}
            aria-label="Live Grounding"
            data-testid="wisdom-live-grounding-toggle"
            onClick={handleToggleLiveGrounding}
            disabled={loading}
            title={
              currentLang === 'om'
                ? "Google Search Grounding banuun ibsa mamassaa odeeffannoo seeraa haaraa madda oduu Itoophiyaa irraa cimsa"
                : currentLang === 'am'
                  ? 'Google Search Grounding በመጠቀም የሕግ ምሳሌውን ማብራሪያ ከኢትዮጵያ ኦፊሴላዊ የዜና ምንጮች ወቅታዊ መረጃ ጋር ያገናኛል'
                  : 'Enable Google Search Grounding to enrich the proverb explanation with the latest Ethiopian official news context'
            }
            className={`live-grounding-toggle px-3 py-1.5 sm:py-2 rounded-xl border text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
              liveGrounding
                ? 'bg-emerald-950/80 border-emerald-400/60 text-emerald-300 shadow-sm shadow-emerald-500/20'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:border-emerald-500/40'
            }`}
          >
            <Globe className={`w-3.5 h-3.5 ${liveGrounding ? 'text-emerald-400 animate-pulse' : ''}`} />
            <span>Live Grounding</span>
            <span
              className={`w-2 h-2 rounded-full ${
                liveGrounding ? 'bg-emerald-400' : 'bg-slate-600'
              }`}
              aria-hidden="true"
            />
          </button>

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
            data-testid="wisdom-refresh-icon-btn"
            aria-label="Refresh legal proverb"
            title={
              loading
                ? 'Loading...'
                : currentLang === 'om'
                  ? 'Mamassa haaraa fidi'
                  : currentLang === 'am'
                    ? 'አዲስ ምሳሌ አምጣ'
                    : 'Fetch new legal proverb'
            }
            className="refresh-wisdom-btn p-2 rounded-xl bg-slate-900 border border-amber-500/30 text-amber-300 hover:text-white hover:bg-amber-500/10 active:scale-95 transition flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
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
          key={wisdomKey}
          className={`space-y-4 animate-in fade-in duration-300 transition-opacity ${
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

          {activeWisdom.liveGroundingUsed && (
            <div
              data-testid="wisdom-live-grounding-sources"
              className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {currentLang === 'om'
                      ? 'Google Search Grounding • Madda Oduu Seeraa Itoophiyaa'
                      : currentLang === 'am'
                        ? 'Google Search Grounding • የኢትዮጵያ ኦፊሴላዊ የሕግና ዜና ምንጮች'
                        : 'Google Search Grounding • Ethiopian Official Legal & News Sources'}
                  </span>
                </span>
              </div>
              {Array.isArray(activeWisdom.liveGroundingSources) &&
              activeWisdom.liveGroundingSources.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {activeWisdom.liveGroundingSources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-emerald-500/30 text-[11px] text-emerald-200 hover:text-white hover:border-emerald-400 transition"
                    >
                      <span className="truncate max-w-[220px]">{src.title || src.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-emerald-400" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  {currentLang === 'om'
                    ? 'Qorannoon Google Search Grounding xumurameera; maddi linkii dabalataa hin argamne.'
                    : currentLang === 'am'
                      ? 'የGoogle Search Grounding ማጣሪያ ተካሂዷል፤ ተጨማሪ የድረ-ገጽ አድራሻ አልተመለሰም።'
                      : 'Google Search Grounding ran; no external source links were attached by the search index.'}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {sharedDeepLink && (
        <div
          role="status"
          aria-live="polite"
          data-testid="wisdom-share-toast"
          className="mb-4 rounded-2xl border border-sky-500/40 bg-sky-950/60 p-3.5 text-xs text-sky-200 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 relative z-10 animate-in fade-in slide-in-from-top-2 duration-300"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 shrink-0">
              <Share2 className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sky-100">
                {currentLang === 'am'
                  ? 'የቴሌግራም ጥልቅ ሊንክ (Telegram Deep Link) ተፈጥሯል!'
                  : currentLang === 'om'
                    ? 'Liinkiin Telegram Deep Link milkaa\'inaan qophaa\'eera!'
                    : 'Telegram Deep Link generated & opening share flow!'}
              </div>
              <div className="font-mono text-[10px] text-sky-300/80 truncate max-w-md">
                {sharedDeepLink}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(sharedDeepLink);
              setCopiedDeepLink(true);
              setTimeout(() => setCopiedDeepLink(false), 2000);
            }}
            className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[10px] uppercase tracking-wider shrink-0 transition flex items-center gap-1 cursor-pointer"
          >
            {copiedDeepLink ? <Check className="w-3 h-3 text-slate-950" /> : <Copy className="w-3 h-3" />}
            <span>{copiedDeepLink ? 'Copied!' : 'Copy Link'}</span>
          </button>
        </div>
      )}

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
            onClick={handleShare}
            disabled={loading || !telegramShareUrl}
            data-testid="wisdom-telegram-share-btn"
            data-wisdom-deep-link={wisdomDeepLink}
            data-telegram-share-url={telegramShareUrl}
            title={
              currentLang === 'am'
                ? 'በቴሌግራም አጋራ (Share to Telegram)'
                : currentLang === 'om'
                  ? 'Telegram irratti qoodi (Share to Telegram)'
                  : 'Share legal proverb to Telegram'
            }
            className="share-wisdom-btn p-2 sm:px-3 sm:py-2 rounded-xl border border-sky-500/40 bg-sky-950/50 text-sky-300 hover:bg-sky-900/60 hover:text-white transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            aria-label="Share"
          >
            {sharedStatus === 'shared' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">
              {sharedStatus === 'shared'
                ? 'Telegram'
                : currentLang === 'am'
                  ? 'አጋራ'
                  : currentLang === 'om'
                    ? 'Qoodi'
                    : 'Share'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={loading}
            data-testid="copy-proverb-btn"
            aria-label="Copy Proverb"
            title={
              currentLang === 'om'
                ? 'Mamassa + Ibsa + Madda waraabi'
                : currentLang === 'am'
                  ? 'ምሳሌ + ማብራሪያ + ምንጭ ቅዳ'
                  : 'Copy Proverb, Explanation, and Source to clipboard'
            }
            className="copy-proverb-btn bg-amber-500 hover:bg-amber-400 text-slate-950 px-5 py-2.5 rounded-xl font-bold uppercase text-[10px] tracking-widest transition shadow-lg flex items-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-slate-950" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Proverb'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
