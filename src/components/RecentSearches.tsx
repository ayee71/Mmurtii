import React, { useState, useEffect, useCallback } from 'react';
import { History, X, Clock, Trash2, ArrowUpRight, Search, FileText, Check } from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import {
  getRecentSearches,
  deleteRecentSearch,
  clearRecentSearches,
  RecentSearch,
  RecentSearchCategory,
  RECENT_SEARCHES_UPDATED_EVENT,
} from '../services/storage';

interface RecentSearchesProps {
  currentLang: Language;
  category?: RecentSearchCategory;
  categories?: RecentSearchCategory[];
  onSelectSearch: (query: string) => void;
  onSelectItem?: (item: RecentSearch) => void;
  mode?: 'under-search' | 'sidebar';
  className?: string;
  maxDisplay?: number;
  refreshTrigger?: number;
  showEmpty?: boolean;
  emptyLabel?: string;
}

const CATEGORY_LABELS: Record<RecentSearchCategory, { om: string; am: string; en: string }> = {
  explain_law: { om: 'Seera', am: 'ሕግ', en: 'Inquiry' },
  cassation: { om: 'Dhaddacha', am: 'ሰበር', en: 'Cassation' },
  glossary: { om: 'Galmee', am: 'መዝገበ-ቃላት', en: 'Glossary' },
  legislation: { om: 'Labsii', am: 'አዋጅ', en: 'Legislation' },
  documents: { om: 'Sanada', am: 'ሰነድ', en: 'Document' },
  telegram: { om: 'Telegram', am: 'ቴሌግራም', en: 'Archive' },
  citation: { om: 'Wabii', am: 'ጥቅስ', en: 'Citation' },
  general: { om: 'Waligalaa', am: 'ጠቅላላ', en: 'General' },
};

export const RecentSearches: React.FC<RecentSearchesProps> = ({
  currentLang,
  category,
  categories,
  onSelectSearch,
  onSelectItem,
  mode = 'under-search',
  className = '',
  maxDisplay = 8,
  refreshTrigger = 0,
  showEmpty = false,
  emptyLabel,
}) => {
  const t = translations[currentLang];
  const [searches, setSearches] = useState<RecentSearch[]>([]);
  const [filterText, setFilterText] = useState('');
  const [confirmingClear, setConfirmingClear] = useState(false);

  const activeFilter = categories && categories.length > 0 ? categories : category;

  const loadSearches = useCallback(() => {
    const list = getRecentSearches(activeFilter);
    setSearches(list);
  }, [category, categories?.join(',')]);

  useEffect(() => {
    loadSearches();
  }, [loadSearches, refreshTrigger]);

  useEffect(() => {
    const handleSync = () => loadSearches();
    window.addEventListener(RECENT_SEARCHES_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(RECENT_SEARCHES_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [loadSearches]);

  useEffect(() => {
    if (!confirmingClear) return;
    const timer = setTimeout(() => setConfirmingClear(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmingClear]);

  const handleSelect = (item: RecentSearch) => {
    onSelectSearch(item.query);
    if (onSelectItem) {
      onSelectItem(item);
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteRecentSearch(id);
    setSearches(getRecentSearches(activeFilter));
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    clearRecentSearches(activeFilter);
    setSearches([]);
    setConfirmingClear(false);
  };

  const formatTimeAgo = (timestamp: number) => {
    const diff = Math.max(0, Date.now() - timestamp);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t.recentSearches.justNow;
    if (mins < 60) return `${mins}${t.recentSearches.minAgo}`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}${t.recentSearches.hoursAgo}`;
    const days = Math.floor(hours / 24);
    return `${days}${t.recentSearches.daysAgo}`;
  };

  const getItemLabel = (item: RecentSearch) => {
    if (item.itemType === 'document' && item.title) {
      return item.title;
    }
    return item.query;
  };

  const getCategoryTag = (item: RecentSearch) => {
    if (item.itemType === 'document') {
      return currentLang === 'om' ? 'Sanada' : currentLang === 'am' ? 'ሰነድ' : 'Doc';
    }
    const labels = CATEGORY_LABELS[item.category] || CATEGORY_LABELS.general;
    return labels[currentLang] || labels.en;
  };

  const filteredSearches = searches.filter((item) => {
    if (!filterText.trim()) return true;
    const f = filterText.toLowerCase();
    return (
      item.query.toLowerCase().includes(f) ||
      (item.title && item.title.toLowerCase().includes(f))
    );
  });

  const displayedSearches = filteredSearches.slice(0, maxDisplay);

  if (searches.length === 0) {
    if (mode === 'sidebar') {
      return (
        <div
          data-testid="recent-searches-empty"
          className={`p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-center ${className}`}
        >
          <History className="w-6 h-6 text-slate-500 mx-auto mb-2 opacity-50" />
          <p className="text-xs text-slate-400 font-medium">{emptyLabel || t.recentSearches.empty}</p>
        </div>
      );
    }
    if (showEmpty) {
      return (
        <div
          data-testid="recent-searches-empty"
          className={`mt-2 flex items-center gap-2 text-xs text-slate-500 px-0.5 ${className}`}
        >
          <History className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>{emptyLabel || t.recentSearches.empty}</span>
        </div>
      );
    }
    return null;
  }

  // 1. UNDER-SEARCH BAR MODE: Clean, horizontal chips & quick revisit tags
  if (mode === 'under-search') {
    return (
      <div data-testid="recent-searches-list" className={`mt-3 space-y-2 ${className}`}>
        <div className="flex items-center justify-between text-xs text-slate-400 px-0.5 gap-2">
          <div className="flex items-center gap-1.5 font-medium text-slate-300">
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>{t.recentSearches.title}</span>
            <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-[10px] text-amber-300 font-mono border border-slate-700">
              {searches.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {confirmingClear && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmingClear(false);
                }}
                className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                {currentLang === 'om' ? 'Dhiisi' : currentLang === 'am' ? 'ተው' : 'Cancel'}
              </button>
            )}
            <button
              type="button"
              onClick={handleClearAll}
              className={`flex items-center gap-1 text-[11px] transition-colors cursor-pointer ${
                confirmingClear
                  ? 'text-rose-400 font-semibold'
                  : 'text-slate-400 hover:text-rose-400'
              }`}
              title={t.recentSearches.clear}
            >
              {confirmingClear ? <Check className="w-3 h-3" /> : <Trash2 className="w-3 h-3" />}
              <span>
                {confirmingClear
                  ? (currentLang === 'om' ? 'Mirkaneessi' : currentLang === 'am' ? 'አረጋግጥ' : 'Confirm')
                  : t.recentSearches.clear}
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {displayedSearches.map((item) => {
            const label = getItemLabel(item);
            const shortLabel = label.length > 55 ? `${label.substring(0, 52)}...` : label;
            const isDoc = item.itemType === 'document';
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelect(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelect(item);
                  }
                }}
                className={`group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all cursor-pointer shadow-sm hover:shadow-md border ${
                  isDoc
                    ? 'bg-slate-800/90 hover:bg-slate-700 text-amber-100 border-amber-500/30 hover:border-amber-400/70'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 hover:border-amber-500/50'
                }`}
                title={`${label} (${formatTimeAgo(item.timestamp)})`}
              >
                {isDoc ? (
                  <FileText className="w-3 h-3 text-amber-400 shrink-0" />
                ) : (
                  <Search className="w-3 h-3 text-slate-400 group-hover:text-amber-400 transition-colors shrink-0" />
                )}
                <span className="max-w-[220px] sm:max-w-[300px] truncate font-medium">{shortLabel}</span>
                {isDoc && (
                  <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 font-mono shrink-0">
                    {getCategoryTag(item)}
                  </span>
                )}
                <span className="text-[10px] text-slate-400 font-mono ml-0.5 shrink-0">
                  {formatTimeAgo(item.timestamp)}
                </span>
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, item.id)}
                  className="ml-0.5 p-0.5 rounded-full hover:bg-slate-700/80 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer shrink-0"
                  title={t.recentSearches.remove}
                  aria-label={`${t.recentSearches.remove} ${shortLabel}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 2. SIDEBAR / DRAWER MODE: Full panel with timestamps, category tags & fast replay
  return (
    <div
      data-testid="recent-searches-list"
      className={`p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-800 gap-2">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-slate-200">{t.recentSearches.history}</h3>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-xs font-mono border border-amber-500/20">
            {searches.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {confirmingClear && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmingClear(false);
              }}
              className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              {currentLang === 'om' ? 'Dhiisi' : currentLang === 'am' ? 'ተው' : 'Cancel'}
            </button>
          )}
          <button
            type="button"
            onClick={handleClearAll}
            className={`text-xs flex items-center gap-1 transition-colors cursor-pointer ${
              confirmingClear ? 'text-rose-400 font-semibold' : 'text-slate-400 hover:text-rose-400'
            }`}
            title={t.recentSearches.clear}
          >
            {confirmingClear ? <Check className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
            <span>
              {confirmingClear
                ? (currentLang === 'om' ? 'Mirkaneessi' : currentLang === 'am' ? 'አረጋግጥ' : 'Confirm')
                : t.recentSearches.clear}
            </span>
          </button>
        </div>
      </div>

      {searches.length > 5 && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={t.recentSearches.filterRecent}
            className="w-full pl-8 pr-3 py-1.5 bg-slate-950/70 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:border-amber-500/50"
          />
        </div>
      )}

      <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1 divide-y divide-slate-800/40">
        {displayedSearches.map((item) => {
          const isDoc = item.itemType === 'document';
          const label = getItemLabel(item);
          return (
            <div
              key={item.id}
              onClick={() => handleSelect(item)}
              className="pt-2 group flex items-start justify-between gap-2 p-2 rounded-xl hover:bg-slate-800/60 transition-all cursor-pointer border border-transparent hover:border-slate-700/60"
            >
              <div className="flex items-start gap-2 min-w-0">
                {isDoc ? (
                  <FileText className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-400 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200 group-hover:text-amber-300 leading-snug line-clamp-2">
                    {label}
                  </p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-[10px] text-slate-400 font-mono">
                      {formatTimeAgo(item.timestamp)}
                    </span>
                    <span
                      className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-mono ${
                        isDoc
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/20'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {getCategoryTag(item)}
                    </span>
                    {typeof item.resultCount === 'number' && (
                      <span className="text-[10px] text-slate-500 font-mono">
                        {item.resultCount} {currentLang === 'om' ? 'argame' : 'results'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect(item);
                  }}
                  className="p-1 rounded-md text-slate-400 group-hover:text-amber-400 hover:bg-slate-700/60 transition-colors"
                  title={t.recentSearches.revisit}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={(e) => handleDelete(e, item.id)}
                  className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-700/60 transition-colors"
                  title={t.recentSearches.remove}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
