import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  X, 
  ChevronDown, 
  Calendar, 
  Globe, 
  BookOpen, 
  Scale, 
  Sparkles, 
  FileText,
  AlertCircle,
  Loader2,
  ExternalLink,
  History,
  Radio
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { 
  LegalLanguage, 
  LegalJurisdiction, 
  LegalSourceType, 
  RetrievedLegalSource,
  LegalSearchRequest,
  LiveGroundingWebSource
} from '../types/legalAnswer';
import { searchSEERAAILegalSources } from '../services/legalAnswerClient';
import { saveRecentSearch } from '../services/storage';
import { RecentSearches } from './RecentSearches';
import { motion, AnimatePresence } from 'framer-motion';

interface AdvancedLegalSearchProps {
  currentLang: Language;
  initialQuery?: string;
  initialLiveGrounding?: boolean;
  onSelectResult?: (result: RetrievedLegalSource) => void;
}

export const AdvancedLegalSearch: React.FC<AdvancedLegalSearchProps> = ({
  currentLang,
  initialQuery = '',
  initialLiveGrounding = false,
  onSelectResult
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [isSearching, setIsLoading] = useState(false);
  const [results, setResults] = useState<RetrievedLegalSource[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live Google Search Grounding state
  const [liveGrounding, setLiveGrounding] = useState<boolean>(initialLiveGrounding);
  const [liveGroundingUsed, setLiveGroundingUsed] = useState<boolean>(false);
  const [liveGroundingError, setLiveGroundingError] = useState<string | null>(null);
  const [liveGroundingSources, setLiveGroundingSources] = useState<LiveGroundingWebSource[]>([]);
  const [liveSearchQueries, setLiveSearchQueries] = useState<string[]>([]);
  const [liveAmendmentSummary, setLiveAmendmentSummary] = useState<string | null>(null);

  // Filter States
  const [selectedLangs, setSelectedLangs] = useState<LegalLanguage[]>(['om', 'am', 'en']);
  const [selectedJurisdiction, setSelectedJurisdiction] = useState<LegalJurisdiction>('both');
  const [selectedTypes, setSelectedTypes] = useState<LegalSourceType[]>([]);
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);

  const toggleType = (type: LegalSourceType) => {
    setSelectedTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const toggleLang = (lang: LegalLanguage) => {
    setSelectedLangs(prev => 
      prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]
    );
  };

  const executeSearch = async (searchText: string, forceLiveGrounding: boolean) => {
    if (!searchText.trim() && selectedTopics.length === 0) return;

    setIsLoading(true);
    setError(null);
    setLiveGroundingError(null);
    if (!forceLiveGrounding) {
      setLiveGroundingUsed(false);
      setLiveGroundingSources([]);
      setLiveSearchQueries([]);
      setLiveAmendmentSummary(null);
    }

    try {
      const request: LegalSearchRequest = {
        query: searchText,
        languages: selectedLangs,
        outputLanguage: currentLang,
        jurisdiction: selectedJurisdiction,
        sourceTypes: selectedTypes.length > 0 ? selectedTypes : undefined,
        topics: selectedTopics.length > 0 ? selectedTopics : undefined,
        dateRange: (dateStart || dateEnd) ? {
          start: dateStart || undefined,
          end: dateEnd || undefined
        } : undefined,
        liveGrounding: forceLiveGrounding,
        maxResults: 25
      };

      const response = await searchSEERAAILegalSources(request);
      if (response.ok) {
        setResults(response.results);
        setLiveGroundingUsed(Boolean(response.liveGroundingUsed));
        setLiveGroundingError(response.liveGroundingError || null);
        setLiveGroundingSources(response.liveGroundingSources || []);
        setLiveSearchQueries(response.liveSearchQueries || []);
        setLiveAmendmentSummary(response.liveAmendmentSummary || null);
        if (searchText.trim().length >= 2) {
          saveRecentSearch(searchText.trim(), 'legislation', {
            resultCount: response.results.length,
            itemType: 'inquiry',
            tab: 'legislation',
          });
        }
      } else {
        setError('Search failed. Please try again.');
      }
    } catch (err: any) {
      console.error('Search error:', err);
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await executeSearch(query, liveGrounding);
  };

  const handleToggleLiveGrounding = () => {
    const next = !liveGrounding;
    setLiveGrounding(next);
    if (query.trim() || selectedTopics.length > 0) {
      void executeSearch(query, next);
    }
  };

  useEffect(() => {
    if (initialLiveGrounding) {
      setLiveGrounding(true);
    }
  }, [initialLiveGrounding]);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      void executeSearch(initialQuery, initialLiveGrounding || liveGrounding);
    }
  }, [initialQuery]);

  const sourceLabels: Record<LegalSourceType, string> = {
    constitution: currentLang === 'om' ? 'Heera Mootummaa' : currentLang === 'am' ? 'ሕገ መንግሥት' : 'Constitution',
    proclamation: currentLang === 'om' ? 'Labsii' : currentLang === 'am' ? 'አዋጅ' : 'Proclamation',
    regulation: currentLang === 'om' ? 'Dambii' : currentLang === 'am' ? 'ደንብ' : 'Regulation',
    directive: currentLang === 'om' ? 'Qajeelfama' : currentLang === 'am' ? 'መመሪያ' : 'Directive',
    cassation_decision: currentLang === 'om' ? 'Murtii Ijibbaataa' : currentLang === 'am' ? 'የሰበር ውሳኔ' : 'Cassation Decision',
    civil_code: 'Civil Code',
    criminal_code: 'Criminal Code',
    court_decision: 'Court Decision',
    court_judgment: currentLang === 'om' ? 'Murtii Mana Murtii' : currentLang === 'am' ? 'የፍርድ ቤት ውሳኔ' : 'Court Judgment',
    legal_textbook: 'Legal Textbook',
    research_paper: 'Research Paper',
    land_administration: 'Land Administration',
    evidence_reference: 'Evidence / Reference',
    official_guideline: 'Guideline',
    other: 'Other'
  };

  return (
    <div className="w-full space-y-6">
      {/* Search Header */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-amber-500 transition-colors" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                liveGrounding
                  ? (currentLang === 'om'
                      ? 'Fooyya\'insa labsii haaraa Google Search Grounding tiin barbaadi (fkn: "Labor Proclamation 1156/2019 amendment")...'
                      : currentLang === 'am'
                      ? 'የአዋጅ ማሻሻያዎችን በGoogle Search Grounding ይፈልጉ...'
                      : 'Search latest proclamation amendments via Google Search Grounding (e.g. "Labor Proclamation 1156/2019 amendment")...')
                  : (currentLang === 'om'
                      ? 'Labsii, murtii ykn qabiyyee seeraa barbaadi...'
                      : currentLang === 'am'
                      ? 'አዋጆችን፣ ውሳኔዎችን ወይም የሕግ ይዘቶችን ይፈልጉ...'
                      : 'Search laws, decisions, or legal content...')
              }
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl pl-12 pr-32 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500/50 transition-all text-lg shadow-inner font-medium"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="absolute right-3 top-1/2 -translate-y-1/2 px-6 py-2 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 text-slate-950 font-bold rounded-xl transition-all shadow-lg active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-2">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all text-sm font-bold cursor-pointer ${
                  showFilters ? 'bg-amber-500/10 border-amber-500/50 text-amber-400' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Filter className="w-4 h-4" />
                <span>Advanced Filters</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} />
              </button>

              <div className="h-6 w-px bg-slate-800 hidden sm:block" />

              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-slate-400">
                <History className="w-3.5 h-3.5 text-amber-400/80" />
                <span>
                  {currentLang === 'om'
                    ? 'Barbaadaawwan dhihoo localStorage keessatti kuufamu'
                    : currentLang === 'am'
                    ? 'የቅርብ ጊዜ ፍለጋዎች በlocalStorage ይቀመጣሉ'
                    : 'Recent inquiries & documents saved locally'}
                </span>
              </span>
            </div>

            {/* Live Grounding Toggle */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={liveGrounding}
                aria-label="Live Grounding"
                data-testid="live-grounding-toggle"
                onClick={handleToggleLiveGrounding}
                disabled={isSearching}
                title={
                  currentLang === 'om'
                    ? 'Google Search Grounding fayyadamuun fooyya\'insa labsiilee haaraa kallattiin barbaadi'
                    : currentLang === 'am'
                    ? 'አዳዲስ የአዋጅ ማሻሻያዎችን ለማግኘት Google Search Grounding ያስገድዱ'
                    : 'Force Google Search Grounding to fetch the most recent amendments to proclamations'
                }
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border transition-all text-xs font-bold cursor-pointer ${
                  liveGrounding
                    ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200 shadow-lg shadow-cyan-500/10'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${liveGrounding ? 'text-cyan-400 animate-pulse' : 'text-slate-500'}`} />
                <span>Live Grounding</span>
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    liveGrounding ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      liveGrounding ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>

              <span className={`hidden lg:inline-flex px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                liveGrounding
                  ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}>
                {liveGrounding
                  ? (currentLang === 'om' ? 'Google Search: Fooyya\'insa Haaraa' : currentLang === 'am' ? 'Google Search፡ አዳዲስ ማሻሻያዎች' : 'Google Search: Latest Amendments')
                  : 'Repository Grounded'}
              </span>
            </div>
          </div>
        </form>

        <RecentSearches
          currentLang={currentLang}
          categories={['legislation', 'documents', 'explain_law', 'cassation']}
          mode="under-search"
          maxDisplay={8}
          showEmpty={true}
          onSelectSearch={(selectedQuery) => {
            setQuery(selectedQuery);
            void executeSearch(selectedQuery, liveGrounding);
          }}
        />

        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-6 mt-6 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Languages */}
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5" />
                    Languages
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['om', 'am', 'en'] as LegalLanguage[]).map(lang => (
                      <button
                        type="button"
                        key={lang}
                        onClick={() => toggleLang(lang)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                          selectedLangs.includes(lang) 
                            ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md' 
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        {lang === 'om' ? 'Afaan Oromoo' : lang === 'am' ? 'Amharic' : 'English'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Jurisdiction */}
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <Scale className="w-3.5 h-3.5" />
                    Jurisdiction
                  </label>
                  <select
                    value={selectedJurisdiction}
                    onChange={(e) => setSelectedJurisdiction(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                  >
                    <option value="both">Both (Federal & Oromia)</option>
                    <option value="federal">Federal Democratic Republic</option>
                    <option value="oromia">Oromia Regional State</option>
                  </select>
                </div>

                {/* Date Range */}
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    Effective Date Range
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={dateStart}
                      onChange={(e) => setDateStart(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-[10px] text-white focus:outline-none focus:border-amber-500/50"
                    />
                    <input
                      type="date"
                      value={dateEnd}
                      onChange={(e) => setDateEnd(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-[10px] text-white focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                </div>

                {/* Document Types */}
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5" />
                    Document Types
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['proclamation', 'regulation', 'cassation_decision', 'official_guideline'] as LegalSourceType[]).map(type => (
                      <button
                        type="button"
                        key={type}
                        onClick={() => toggleType(type)}
                        className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all border cursor-pointer ${
                          selectedTypes.includes(type) 
                            ? 'bg-blue-500 text-white border-blue-400' 
                            : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'
                        }`}
                      >
                        {sourceLabels[type]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center gap-3 text-rose-400 text-sm font-medium animate-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Honest Live Grounding Error/Unavailable Notice */}
      {liveGroundingError && (
        <div
          data-testid="live-grounding-error"
          className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3 text-amber-200 text-xs sm:text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-amber-300">
              {currentLang === 'om'
                ? 'Google Search Grounding amma hojjechuu hin dandeenye (Bu\'aa Kuusaa Keessaa Qofatu Argama)'
                : currentLang === 'am'
                ? 'Google Search Grounding በአሁኑ ጊዜ መጠቀም አልተቻለም (የማከማቻ ውጤቶች ብቻ ቀርበዋል)'
                : 'Google Search Grounding could not complete (showing repository results only)'}
            </p>
            <p className="text-xs text-amber-200/80">{liveGroundingError}</p>
          </div>
        </div>
      )}

      {/* Live Google Search Grounding Banner & Web Sources */}
      {liveGroundingUsed && (
        <div
          data-testid="live-grounding-panel"
          className="bg-cyan-950/30 border border-cyan-500/40 rounded-2xl p-5 space-y-3 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              <h5 className="text-xs sm:text-sm font-black uppercase tracking-wider text-cyan-300">
                {currentLang === 'om'
                  ? 'Live Google Search Grounding — Fooyya\'insa Labsiilee Haaraa'
                  : currentLang === 'am'
                  ? 'Live Google Search Grounding — የቅርብ ጊዜ የአዋጅ ማሻሻያዎች'
                  : 'Live Google Search Grounding — Latest Proclamation Amendments'}
              </h5>
            </div>
            <span className="text-[11px] font-mono text-cyan-300 bg-cyan-950/80 border border-cyan-500/30 px-2.5 py-0.5 rounded-full">
              {liveGroundingSources.length} Web {liveGroundingSources.length === 1 ? 'Source' : 'Sources'}
            </span>
          </div>

          {liveAmendmentSummary && (
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {liveAmendmentSummary}
            </p>
          )}

          {liveGroundingSources.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {liveGroundingSources.map((src, idx) => (
                <a
                  key={`${src.url}_${idx}`}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 hover:border-cyan-400 text-[11px] text-cyan-300 hover:text-cyan-200 transition-colors"
                >
                  <Globe className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[240px]">{src.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                </a>
              ))}
            </div>
          )}

          {liveSearchQueries.length > 0 && (
            <div className="text-[10px] font-mono text-slate-400 pt-1">
              Search queries: {liveSearchQueries.join(' • ')}
            </div>
          )}
        </div>
      )}

      {/* Results Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h4 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Search Results {results.length > 0 && <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full text-[10px]">{results.length}</span>}
          </h4>
          {results.length > 0 && (
            <button 
              type="button"
              onClick={() => {
                setResults([]);
                setLiveGroundingUsed(false);
                setLiveGroundingSources([]);
                setLiveSearchQueries([]);
                setLiveAmendmentSummary(null);
              }}
              className="text-[10px] font-bold text-slate-500 hover:text-rose-400 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              Clear Results
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isSearching ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 space-y-4 animate-pulse">
                <div className="h-4 bg-slate-800 rounded w-3/4" />
                <div className="space-y-2">
                  <div className="h-3 bg-slate-800 rounded w-full" />
                  <div className="h-3 bg-slate-800 rounded w-5/6" />
                </div>
                <div className="flex gap-2">
                  <div className="h-5 bg-slate-800 rounded w-16" />
                  <div className="h-5 bg-slate-800 rounded w-16" />
                </div>
              </div>
            ))
          ) : results.length > 0 ? (
            results.map((res) => (
              <motion.div
                key={res.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, borderColor: 'rgba(245, 158, 11, 0.3)' }}
                className={`bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between gap-4 group transition-all cursor-pointer shadow-lg hover:shadow-amber-500/5 ${
                  res.isLiveGrounded ? 'border-cyan-500/40' : 'border-slate-800'
                }`}
                onClick={() => {
                  const docTitle = res.titleOm || res.titleAm || res.titleEn || res.title;
                  saveRecentSearch(
                    res.proclamationNumber || res.decisionNumber || docTitle || res.id,
                    'documents',
                    {
                      itemType: 'document',
                      documentId: res.id,
                      title: docTitle,
                      sourceType: res.sourceType,
                      jurisdiction: res.jurisdiction,
                      tab: 'legislation',
                    }
                  );
                  onSelectResult?.(res);
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase border ${
                        res.jurisdiction === 'federal' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }`}>
                        {res.jurisdiction}
                      </span>
                      {res.isLiveGrounded && (
                        <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          LIVE GROUNDING
                        </span>
                      )}
                      {res.amendmentStatus && (
                        <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          {res.amendmentStatus}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">{res.proclamationNumber || res.decisionNumber || ''}</span>
                  </div>
                  
                  <h5 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug">
                    {res.titleOm || res.titleAm || res.titleEn || res.title}
                  </h5>
                  
                  <p className="text-[11px] text-slate-400 line-clamp-3 leading-relaxed italic">
                    "{res.legalIssueSummary}"
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-800/50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[9px] font-bold">
                      {sourceLabels[res.sourceType] || res.sourceType}
                    </span>
                    {res.effectiveDate && (
                      <span className="text-[9px] text-slate-500 font-medium">
                        {res.effectiveDate}
                      </span>
                    )}
                  </div>
                  {res.officialSourceUrl ? (
                    <a
                      href={res.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title={res.officialSourceName || res.officialSourceUrl}
                      className="p-1.5 rounded-lg bg-slate-950 text-cyan-400 hover:text-cyan-300 hover:bg-slate-800 transition-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button type="button" className="p-1.5 rounded-lg bg-slate-950 text-slate-500 group-hover:text-amber-400 hover:bg-slate-800 transition-all">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </motion.div>
            ))
          ) : query ? (
            <div className="col-span-full py-20 text-center space-y-3">
              <div className="w-16 h-16 bg-slate-900 rounded-3xl flex items-center justify-center mx-auto border border-slate-800">
                <Search className="w-8 h-8 text-slate-700" />
              </div>
              <p className="text-slate-500 font-medium italic">
                {currentLang === 'om' ? "Bu'aa hin arganne. Maaloo ragaa biraa yaalaa." : "No results found for your filters."}
              </p>
            </div>
          ) : (
            <div className="col-span-full py-20 text-center space-y-4">
              <div className="flex justify-center gap-3">
                <div className="w-12 h-12 bg-amber-500/5 rounded-2xl flex items-center justify-center border border-amber-500/10">
                  <Sparkles className="w-6 h-6 text-amber-500/40" />
                </div>
                <div className="w-12 h-12 bg-blue-500/5 rounded-2xl flex items-center justify-center border border-blue-500/10">
                  <BookOpen className="w-6 h-6 text-blue-500/40" />
                </div>
              </div>
              <p className="text-slate-500 text-sm font-medium">
                {currentLang === 'om' ? 'Barbaacha seeraa gadi fageenya qabuuf asitti jalqabi.' : 'Enter a query or use filters to start your legal research.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

