import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Check, Copy, Layers, Columns } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { extractTrilingualSeparatedVersions } from '../shared/trilingualParser';
import { LegalCitationHighlighter } from './LegalCitationHighlighter';

interface TrilingualLanguageContentViewProps {
  content: string;
  separatedVersions?: {
    om?: string;
    am?: string;
    en?: string;
  };
  selectedOutputLanguages?: Language[];
  outputSelectionMode?: 'single' | 'all_3';
  currentLang: Language;
  searchTerm?: string;
  defaultViewStyle?: 'tabs' | 'collapsible';
  compact?: boolean;
}

const LANG_META: Record<Language, { label: string; short: string; badgeClass: string }> = {
  om: {
    label: 'Afaan Oromoo',
    short: 'OM',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  am: {
    label: 'አማርኛ (Amharic)',
    short: 'AM',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  en: {
    label: 'English',
    short: 'EN',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
};

export const TrilingualLanguageContentView: React.FC<TrilingualLanguageContentViewProps> = ({
  content,
  separatedVersions,
  selectedOutputLanguages,
  outputSelectionMode,
  currentLang,
  searchTerm = '',
  defaultViewStyle = 'tabs',
  compact = false,
}) => {
  const parsedVersions = useMemo(
    () => extractTrilingualSeparatedVersions(content, separatedVersions),
    [content, separatedVersions]
  );

  const orderedLanguages = useMemo<Language[]>(() => {
    const base: Language[] = ['om', 'am', 'en'];
    if (outputSelectionMode === 'all_3') return base;
    if (selectedOutputLanguages && selectedOutputLanguages.length > 0) {
      const valid = selectedOutputLanguages.filter(
        (l): l is Language => l === 'om' || l === 'am' || l === 'en'
      );
      const extra = base.filter((l) => Boolean(parsedVersions[l]?.trim()) && !valid.includes(l));
      return valid.length > 0 ? Array.from(new Set([...valid, ...extra])) : base;
    }
    return base;
  }, [selectedOutputLanguages, outputSelectionMode, parsedVersions]);

  const initialTab: Language = orderedLanguages.includes(currentLang)
    ? currentLang
    : orderedLanguages[0] || 'om';

  const [viewStyle, setViewStyle] = useState<'tabs' | 'collapsible'>(defaultViewStyle);
  const [activeTab, setActiveTab] = useState<Language>(initialTab);
  const [expandedPanels, setExpandedPanels] = useState<Record<Language, boolean>>({
    om: initialTab === 'om',
    am: initialTab === 'am',
    en: initialTab === 'en',
  });
  const [copiedLang, setCopiedLang] = useState<string | null>(null);

  const getLanguageText = (lang: Language): { text: string; isExactSection: boolean } => {
    const section = parsedVersions[lang]?.trim();
    if (section) {
      return { text: section, isExactSection: true };
    }
    return { text: (content || '').trim(), isExactSection: false };
  };

  const handleCopyText = async (key: string, textToCopy: string) => {
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedLang(key);
      setTimeout(() => setCopiedLang(null), 1800);
    } catch {
      // Fallback copy unavailable
    }
  };

  const togglePanel = (lang: Language) => {
    setExpandedPanels((prev) => ({ ...prev, [lang]: !prev[lang] }));
  };

  const toggleAllPanels = () => {
    const allOpen = orderedLanguages.every((lang) => expandedPanels[lang]);
    const nextState = !allOpen;
    setExpandedPanels({
      om: nextState,
      am: nextState,
      en: nextState,
    });
  };

  const activeEntry = getLanguageText(activeTab);

  return (
    <div
      className={`space-y-3 ${compact ? 'text-xs' : 'text-sm'}`}
      data-testid="trilingual-language-content-view"
    >
      {/* Header Controls: Mode Switcher (Tabbed vs Collapsible) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-md">
            {orderedLanguages.length === 3 ? 'All 3 Languages (OM · AM · EN)' : 'Multilingual View'}
          </span>
        </div>

        <div className="inline-flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-xl p-0.5">
          <button
            type="button"
            data-testid="trilingual-mode-tabs"
            onClick={() => setViewStyle('tabs')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              viewStyle === 'tabs'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns className="w-3 h-3" />
            <span>{currentLang === 'om' ? 'Tabs' : currentLang === 'am' ? 'ታቦች' : 'Tabs'}</span>
          </button>
          <button
            type="button"
            data-testid="trilingual-mode-collapsible"
            onClick={() => setViewStyle('collapsible')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              viewStyle === 'collapsible'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>
              {currentLang === 'om' ? 'Banamaa' : currentLang === 'am' ? 'ተዘርጊ' : 'Collapsible'}
            </span>
          </button>
        </div>
      </div>

      {/* TABBED VIEW */}
      {viewStyle === 'tabs' ? (
        <div className="space-y-3" data-testid="trilingual-tabs-container">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist">
              {orderedLanguages.map((lang) => {
                const meta = LANG_META[lang];
                const isSelected = activeTab === lang;
                const hasSection = Boolean(parsedVersions[lang]?.trim());
                return (
                  <button
                    key={lang}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    data-testid={`trilingual-tab-${lang}`}
                    onClick={() => setActiveTab(lang)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span>{meta.label}</span>
                    {!hasSection && (
                      <span className="text-[9px] opacity-75 font-mono">(Combined)</span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => void handleCopyText(`tab-${activeTab}`, activeEntry.text)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
            >
              {copiedLang === `tab-${activeTab}` ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy {LANG_META[activeTab].short}</span>
                </>
              )}
            </button>
          </div>

          <div
            role="tabpanel"
            data-testid={`trilingual-tabpanel-${activeTab}`}
            className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 text-slate-200 leading-relaxed whitespace-pre-wrap"
          >
            {!activeEntry.isExactSection && (
              <div className="mb-2 text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1">
                Separate {LANG_META[activeTab].label} delimiter was not found; showing saved combined output.
              </div>
            )}
            <LegalCitationHighlighter
              text={activeEntry.text}
              currentLang={activeTab}
              searchTerm={searchTerm}
            />
          </div>
        </div>
      ) : (
        /* COLLAPSIBLE VIEW */
        <div className="space-y-2.5" data-testid="trilingual-collapsible-container">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={toggleAllPanels}
              className="text-[11px] font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              {orderedLanguages.every((l) => expandedPanels[l])
                ? 'Collapse All'
                : 'Expand All 3 Languages'}
            </button>
          </div>

          {orderedLanguages.map((lang) => {
            const meta = LANG_META[lang];
            const isOpen = expandedPanels[lang];
            const entry = getLanguageText(lang);
            return (
              <div
                key={lang}
                data-testid={`trilingual-collapse-${lang}`}
                className="rounded-2xl border border-slate-800 bg-slate-950/80 overflow-hidden"
              >
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-900/70">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => togglePanel(lang)}
                    className="flex items-center gap-2 text-left flex-1 cursor-pointer"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className="font-bold text-xs text-slate-100">{meta.label}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${meta.badgeClass}`}>
                      {meta.short}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyText(`col-${lang}`, entry.text)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 cursor-pointer"
                  >
                    {copiedLang === `col-${lang}` ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {isOpen && (
                  <div className="p-4 border-t border-slate-800/70 text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {!entry.isExactSection && (
                      <div className="mb-2 text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1">
                        Separate {meta.label} delimiter was not found; showing saved combined output.
                      </div>
                    )}
                    <LegalCitationHighlighter
                      text={entry.text}
                      currentLang={lang}
                      searchTerm={searchTerm}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
