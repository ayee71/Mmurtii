import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  FileCheck2,
  Languages,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import {
  FEDERAL_REFERENCE_INSTRUMENTS,
  searchFederalReferenceInstruments,
  verifyLegalTextCitations,
  type CitationVerificationSummary,
  type FederalDomain,
  type FederalReferenceInstrument,
  type FederalVerifiedArticle,
} from '../shared/federalReferenceDatabase';
import {
  FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY,
  type FoundationalLegalTerm,
} from '../shared/foundationalLegalGlossary';
import {
  getKnownCassationFileNumbersSet,
  searchUnifiedCaseLaw,
  type UnifiedCaseLawHit,
} from '../shared/knownCassationFiles';
import { HighlightText } from './HighlightText';

export interface FederalReferenceDatabasePanelProps {
  currentLang: Language;
  initialQuery?: string;
  onNavigateToAnalysis?: (query: string) => void;
  onNavigateToCassation?: (query: string) => void;
}

type RefScope =
  | 'all'
  | 'statutes'
  | 'articles'
  | 'case_law'
  | 'terminology'
  | 'verifier';

interface ArticleSearchRow {
  id: string;
  instrumentId: string;
  canonicalNumber: string;
  instrumentTitle: { om: string; am: string; en: string };
  jurisdiction: 'federal' | 'oromia';
  articleNumber: string;
  label: { om: string; am: string; en: string };
  title: { om: string; am: string; en: string };
  ruleSummary: { om: string; am: string; en: string };
  status: string;
  linkedCassationFiles?: string[];
}

const DOMAIN_OPTIONS: Array<{ value: FederalDomain | 'all'; label: Record<Language, string> }> = [
  { value: 'all', label: { om: 'Damee Hunda', am: 'ሁሉም ዘርፎች', en: 'All Domains' } },
  { value: 'constitutional', label: { om: 'Heera Mootummaa', am: 'ሕገ-መንግሥት', en: 'Constitutional' } },
  { value: 'civil', label: { om: 'Seera Hariiroo Hawaasaa', am: 'ፍትሐብሔር', en: 'Civil Code' } },
  { value: 'civil_procedure', label: { om: 'Adeemsa Hariiroo (SDFHH)', am: 'የፍ/ብ/ሥ/ሥ ሕግ', en: 'Civil Procedure' } },
  { value: 'criminal', label: { om: 'Seera Yakkaa', am: 'የወንጀል ሕግ', en: 'Criminal Code' } },
  { value: 'criminal_procedure', label: { om: 'Adeemsa Yakkaa', am: 'የወንጀል ሥ/ሥ', en: 'Criminal Procedure' } },
  { value: 'family', label: { om: 'Seera Maatii', am: 'የቤተሰብ ሕግ', en: 'Family Law' } },
  { value: 'commercial', label: { om: 'Seera Daldalaa', am: 'የንግድ ሕግ', en: 'Commercial Code' } },
  { value: 'labor', label: { om: 'Hojjetaa fi Hojjechiisaa', am: 'የአሰሪና ሰራተኛ', en: 'Labor Law' } },
  { value: 'land_property', label: { om: 'Lafa fi Qabeenya', am: 'መሬትና ንብረት', en: 'Land & Property' } },
  { value: 'tax', label: { om: 'Gibiraa fi Taaksii', am: 'ግብርና ታክስ', en: 'Tax & Revenue' } },
  { value: 'administrative', label: { om: 'Bulchiinsaa fi Manneen Murtii', am: 'አስተዳደርና ፍርድ ቤት', en: 'Administrative & Courts' } },
  { value: 'arbitration', label: { om: 'Jaarsummaa (Arbitration)', am: 'ግልግል ዳኝነት', en: 'Arbitration' } },
];

export const FederalReferenceDatabasePanel: React.FC<FederalReferenceDatabasePanelProps> = ({
  currentLang,
  initialQuery = '',
  onNavigateToAnalysis,
  onNavigateToCassation,
}) => {
  const [scope, setScope] = useState<RefScope>('all');
  const [query, setQuery] = useState(initialQuery);
  const [jurisdiction, setJurisdiction] = useState<'all' | 'federal' | 'oromia'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'repealed'>('all');
  const [domainFilter, setDomainFilter] = useState<FederalDomain | 'all'>('all');
  const [trilingualView, setTrilingualView] = useState<boolean>(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [backendSynced, setBackendSynced] = useState<boolean>(false);

  const [statutes, setStatutes] = useState<
    Array<{ instrument: FederalReferenceInstrument; matchedArticles: FederalVerifiedArticle[]; score: number }>
  >([]);
  const [articles, setArticles] = useState<ArticleSearchRow[]>([]);
  const [caseLaw, setCaseLaw] = useState<UnifiedCaseLawHit[]>([]);
  const [terminology, setTerminology] = useState<FoundationalLegalTerm[]>([]);

  // Live Citation Verifier state
  const [verifyInput, setVerifyInput] = useState<string>(
    'Bu\'uura Labsii Hojjetaa fi Hojjechiisaa Lakk. 1156/2019 Keewwata 27 fi Heera Mootummaa FDRE Keewwata 40 akkasumas Galmee Lakk. 205626 tiin.'
  );
  const [verifyResult, setVerifyResult] = useState<CitationVerificationSummary | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const computeLocalFallback = useMemo(
    () => (
      qStr: string,
      activeScope: RefScope,
      jur: 'all' | 'federal' | 'oromia',
      st: 'all' | 'active' | 'repealed',
      dom: FederalDomain | 'all'
    ) => {
      const statHits =
        activeScope === 'all' || activeScope === 'statutes' || activeScope === 'articles'
          ? searchFederalReferenceInstruments({
              query: qStr,
              jurisdiction: jur,
              status: st,
              domain: dom,
              limit: 30,
            })
          : [];

      const artRows: ArticleSearchRow[] = [];
      if (activeScope === 'all' || activeScope === 'articles') {
        for (const h of statHits) {
          const list = qStr.trim() ? h.matchedArticles : h.instrument.verifiedArticles.slice(0, 2);
          for (const a of list) {
            artRows.push({
              id: `${h.instrument.id}_art_${a.articleNumber}`,
              instrumentId: h.instrument.id,
              canonicalNumber: h.instrument.canonicalNumber,
              instrumentTitle: h.instrument.title,
              jurisdiction: h.instrument.jurisdiction,
              articleNumber: a.articleNumber,
              label: a.label,
              title: a.title,
              ruleSummary: a.ruleSummary,
              status: h.instrument.status,
              linkedCassationFiles: a.linkedCassationFiles,
            });
          }
        }
      }

      const caseHits =
        activeScope === 'all' || activeScope === 'case_law'
          ? searchUnifiedCaseLaw({ query: qStr, jurisdiction: jur, limit: 20 })
          : [];

      const termHits =
        activeScope === 'all' || activeScope === 'terminology'
          ? FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY.filter((term) => {
              const ql = qStr.trim().toLowerCase();
              if (!ql) return Boolean(term.isCorePinned);
              const bag = `${term.id} ${term.om.term} ${term.am.term} ${term.en.term} ${term.om.definition} ${term.am.definition} ${term.en.definition} ${term.sourceReference}`.toLowerCase();
              return bag.includes(ql) || ql.split(/\s+/).some((t) => t.length >= 2 && bag.includes(t));
            }).slice(0, 18)
          : [];

      return { statHits, artRows: artRows.slice(0, 30), caseHits, termHits };
    },
    []
  );

  useEffect(() => {
    if (scope === 'verifier') return;

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setIsSearching(true);
      try {
        const params = new URLSearchParams({
          q: query.trim(),
          scope,
          jurisdiction,
          status: statusFilter,
          domain: domainFilter,
          limit: '30',
        });
        const resp = await fetch(`/api/reference-db/search?${params.toString()}`, {
          signal: ctrl.signal,
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = await resp.json();
        if (!json?.ok) throw new Error('Invalid search payload');

        setStatutes(Array.isArray(json.statutes) ? json.statutes : []);
        setArticles(Array.isArray(json.articles) ? json.articles : []);
        setCaseLaw(Array.isArray(json.caseLaw) ? json.caseLaw : []);
        setTerminology(Array.isArray(json.terminology) ? json.terminology : []);
        setBackendSynced(true);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        const local = computeLocalFallback(query, scope, jurisdiction, statusFilter, domainFilter);
        setStatutes(local.statHits);
        setArticles(local.artRows);
        setCaseLaw(local.caseHits);
        setTerminology(local.termHits);
        setBackendSynced(false);
      } finally {
        if (!ctrl.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, scope, jurisdiction, statusFilter, domainFilter, computeLocalFallback]);

  const handleRunVerification = async (overrideText?: string) => {
    const targetText = (overrideText ?? verifyInput).trim();
    if (!targetText) return;
    setIsVerifying(true);
    try {
      const resp = await fetch('/api/reference-db/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: targetText, language: currentLang }),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      if (json?.ok && json.audit) {
        setVerifyResult(json.audit);
        return;
      }
      throw new Error('Audit fallback');
    } catch {
      const localAudit = verifyLegalTextCitations(targetText, {
        knownCassationFiles: getKnownCassationFileNumbersSet(),
      });
      setVerifyResult(localAudit);
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    if (scope === 'verifier' && !verifyResult) {
      handleRunVerification(verifyInput);
    }
  }, [scope]);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const registryTotalStats = useMemo(() => {
    const activeFed = FEDERAL_REFERENCE_INSTRUMENTS.filter((i) => i.status === 'active' || i.status === 'amended').length;
    const repealedFed = FEDERAL_REFERENCE_INSTRUMENTS.filter((i) => i.status === 'repealed' || i.status === 'superseded').length;
    const verifiedArts = FEDERAL_REFERENCE_INSTRUMENTS.reduce((sum, i) => sum + i.verifiedArticles.length, 0);
    return {
      activeFed,
      repealedFed,
      verifiedArts,
      cassationCases: getKnownCassationFileNumbersSet().size,
      glossaryTerms: FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY.length,
    };
  }, []);

  return (
    <section className="space-y-6" aria-label="Ethiopian Federal & Oromia Legal Reference Database">
      {/* Compact Editorial Stats Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
              {currentLang === 'am'
                ? 'የኢትዮጵያ የፌዴራልና የክልል ሕጎች ማጣቀሻ ማህደር'
                : currentLang === 'en'
                  ? 'AUTHORITATIVE ETHIOPIAN TRILINGUAL REFERENCE REGISTRY'
                  : 'KUUSAA WABII SEERAA FEDERAALAA FI OROMIYAA'}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-100">
              {currentLang === 'am'
                ? 'አዋጆች፣ ኮዶች፣ የሰበር ውሳኔዎች እና የጥቅስ ማረጋገጫ'
                : currentLang === 'en'
                  ? 'Federal Proclamations, Codes, Case Law & Live Citation Verifier'
                  : 'Labsiilee Federaalaa, Koodiiwwan, Murtiilee Ijibbaataa fi Mirkaneessa Wabii'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-300 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-800">
            <div>
              <span className="text-emerald-400 font-bold">{registryTotalStats.activeFed}</span>{' '}
              <span className="text-slate-400">Active Fed.</span>
            </div>
            <span className="text-slate-700" aria-hidden="true">|</span>
            <div>
              <span className="text-amber-400 font-bold">{registryTotalStats.repealedFed}</span>{' '}
              <span className="text-slate-400">Repealed Map</span>
            </div>
            <span className="text-slate-700" aria-hidden="true">|</span>
            <div>
              <span className="text-sky-400 font-bold">{registryTotalStats.verifiedArts}</span>{' '}
              <span className="text-slate-400">Verified Arts</span>
            </div>
            <span className="text-slate-700" aria-hidden="true">|</span>
            <div>
              <span className="text-slate-100 font-bold">{registryTotalStats.cassationCases}</span>{' '}
              <span className="text-slate-400">Case Files</span>
            </div>
            <span className="text-slate-700" aria-hidden="true">|</span>
            <div>
              <span className="text-slate-100 font-bold">{registryTotalStats.glossaryTerms}</span>{' '}
              <span className="text-slate-400">OM·AM·EN Terms</span>
            </div>
          </div>
        </div>

        {/* Scope Switcher Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', labelOm: 'Hunda', labelAm: 'ሁሉም', labelEn: 'All Sources' },
                { id: 'statutes', labelOm: 'Labsii & Koodii', labelAm: 'አዋጆችና ኮዶች', labelEn: 'Proclamations & Codes' },
                { id: 'articles', labelOm: 'Keewwattoota', labelAm: 'አንቀጾች', labelEn: 'Verified Articles' },
                { id: 'case_law', labelOm: 'Murtii Ijibbaataa', labelAm: 'የሰበር ውሳኔዎች', labelEn: 'Case Law (Vol 1–26 & MMWO)' },
                { id: 'terminology', labelOm: 'Jechoota (OM/AM/EN)', labelAm: 'የሕግ ቃላት', labelEn: 'Trilingual Terms' },
                { id: 'verifier', labelOm: 'Mirkaneessa Wabii', labelAm: 'ጥቅስ አረጋጋጭ', labelEn: 'Citation Verifier' },
              ] as const
            ).map((tab) => {
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScope(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {currentLang === 'am' ? tab.labelAm : currentLang === 'en' ? tab.labelEn : tab.labelOm}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setTrilingualView((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              trilingualView
                ? 'bg-slate-800 text-amber-300 border-amber-500/40'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>
              {trilingualView
                ? currentLang === 'am'
                  ? '3-ቋንቋ (OM · አማ · EN)'
                  : 'Trilingual Comparison: ON'
                : currentLang === 'am'
                  ? 'ነጠላ ቋንቋ'
                  : 'Single Language View'}
            </span>
          </button>
        </div>

        {/* Search & Filter Row (hidden in Verifier tab) */}
        {scope !== 'verifier' && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    currentLang === 'am'
                      ? 'በአዋጅ ቁጥር (1156/2019 ወይም 1156/2011)፣ አንቀጽ (1723)፣ መዝገብ (205626) ወይም ቃል ይፈልጉ...'
                      : currentLang === 'en'
                        ? 'Search by number (1156/2019, 1156/2011, 414/2004), article (1723, 40), Cassation file (205626), or legal term...'
                        : 'Lakkoofsa labsii (1156/2019 ykn 1156/2011), keewwata (1723, 40), galmee (205626), ykn jecha seeraa barbaadi...'
                  }
                  className="w-full pl-10 pr-24 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-amber-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 text-[11px] font-mono text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 rounded"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                aria-label="Jurisdiction Filter"
              >
                <option value="all">
                  {currentLang === 'am' ? 'ሁሉም የሕግ ክልል' : currentLang === 'en' ? 'All Jurisdictions' : 'Federaala & Oromiyaa (All)'}
                </option>
                <option value="federal">Federal FDRE (Negarit Gazette)</option>
                <option value="oromia">Oromia Regional State (Megeleta Oromia)</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                aria-label="Status Filter"
              >
                <option value="all">
                  {currentLang === 'am' ? 'ሁሉም (በሥራ ላይ & የተሻረ)' : currentLang === 'en' ? 'All Status (Active & Repealed)' : 'Haala Hunda (Active & Repealed)'}
                </option>
                <option value="active">
                  {currentLang === 'am' ? 'በሥራ ላይ ያሉ ብቻ' : currentLang === 'en' ? 'Active Laws Only' : 'Hojiirra Kan Jiran Qofa'}
                </option>
                <option value="repealed">
                  {currentLang === 'am' ? 'የተሻሩ / የተተኩ ሕጎች' : currentLang === 'en' ? 'Repealed / Superseded Laws' : 'Kan Haqaman (Repealed Map)'}
                </option>
              </select>

              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                aria-label="Domain Filter"
              >
                {DOMAIN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label[currentLang]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1">
              <span>
                {isSearching
                  ? currentLang === 'am'
                    ? 'በመፈለግ ላይ...'
                    : 'Searching reference registry...'
                  : `${statutes.length} statutes · ${articles.length} articles · ${caseLaw.length} case files · ${terminology.length} terms`}
              </span>
              <span className="text-slate-500">
                {backendSynced ? 'API Synced (/api/reference-db)' : 'Local Authoritative Index'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* LIVE CITATION VERIFIER */}
      {scope === 'verifier' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-amber-400" />
                <span>
                  {currentLang === 'am'
                    ? 'የሕግ ጥቅስ፣ አንቀጽና መዝገብ ማረጋገጫ'
                    : currentLang === 'en'
                      ? 'Live Statutory Citation, Article & Cassation File Verifier'
                      : 'Mirkaneessa Wabii Seeraa, Keewwataa fi Lakk. Galmee'}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {currentLang === 'am'
                  ? 'ማንኛውንም የሕግ ጽሑፍ ወይም የAI መልስ እዚህ ይለጥፉ፤ ሲስተሙ የተሻሩ አዋጆችን፣ አንቀጾችን እና የሰበር መዝገብ ቁጥሮችን ያጣራል።'
                  : currentLang === 'en'
                    ? 'Paste any pleading, draft, or AI answer to audit every proclamation number (G.C. & E.C.), Code article, and Cassation file number against the authoritative registry.'
                    : 'Barreeffama iyyannoo, murtii ykn deebii AI asitti maxxansaa; sirnichi labsii haqame, keewwata mirkanaa\'e fi lakkoofsa galmee ijibbaataa battalatti adda baasa.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const s = 'Bu\'uura Heera Mootummaa FDRE Labsii 1/1995 Keewwata 40 fi Labsii Hojjetaa 1156/2019 Keewwata 27 akkasumas Galmee Lakk. 205626 tiin.';
                setVerifyInput(s);
                handleRunVerification(s);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              Active Citation Sample
            </button>
            <button
              type="button"
              onClick={() => {
                const s = 'Under Labor Proclamation No. 377/2003 Article 27 and Expropriation Proclamation No. 455/2005 and Federal Courts Proclamation No. 25/1996.';
                setVerifyInput(s);
                handleRunVerification(s);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              Repealed Statute Warning Sample
            </button>
            <button
              type="button"
              onClick={() => {
                const s = 'Proclamation No. 9999/2099 Article 99999 and Galmee Lakk. 999999 alongside Civil Code Art. 1723.';
                setVerifyInput(s);
                handleRunVerification(s);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs text-rose-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              Fabricated Citation Audit Sample
            </button>
          </div>

          <textarea
            value={verifyInput}
            onChange={(e) => setVerifyInput(e.target.value)}
            rows={4}
            className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500 font-sans"
            placeholder="Paste Ethiopian legal citations in Afaan Oromoo, Amharic, or English..."
          />

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleRunVerification()}
              disabled={isVerifying || !verifyInput.trim()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isVerifying
                ? currentLang === 'am'
                  ? 'በማረጋገጥ ላይ...'
                  : 'Verifying...'
                : currentLang === 'am'
                  ? 'ጥቅሶችን አረጋግጥ'
                  : currentLang === 'en'
                    ? 'Verify All Citations'
                    : 'Wabiiwwan Hunda Mirkaneessi'}
            </button>

            {verifyResult && (
              <div className="text-xs font-mono tabular-nums text-slate-300 flex flex-wrap gap-3">
                <span className="text-emerald-400">
                  {verifyResult.verifiedActiveCount} active
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400">
                  {verifyResult.verifiedCassationCount} cassation
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-400">
                  {verifyResult.repealedWarningCount} repealed
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-400">
                  {verifyResult.unverifiedCount} unverified
                </span>
              </div>
            )}
          </div>

          {verifyResult && verifyResult.findings.length > 0 && (
            <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl bg-slate-950 overflow-hidden">
              {verifyResult.findings.map((f) => {
                const isOk =
                  f.verificationStatus === 'VERIFIED_ACTIVE' ||
                  f.verificationStatus === 'VERIFIED_CASSATION';
                const isRepealed = f.verificationStatus === 'REPEALED_SUPERSEDED';
                return (
                  <div key={f.id} className="p-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-mono">
                        {isOk ? (
                          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert
                            className={`w-4 h-4 shrink-0 ${
                              isRepealed ? 'text-amber-400' : 'text-rose-400'
                            }`}
                          />
                        )}
                        <span className="text-slate-100 font-bold">{f.rawMatch}</span>
                        <span className="text-slate-500">·</span>
                        <span
                          className={
                            isOk
                              ? 'text-emerald-400 uppercase'
                              : isRepealed
                                ? 'text-amber-400 uppercase'
                                : 'text-rose-400 uppercase'
                          }
                        >
                          {f.verificationStatus.replace('_', ' ')}
                        </span>
                      </div>
                      {f.canonicalNumber && (
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                          Ref: {f.canonicalNumber}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-slate-200">
                      {f.title[currentLang]}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {f.message[currentLang]}
                    </p>
                    {f.replacementRecommendation && (
                      <p className="text-xs text-amber-300 font-medium">
                        {f.replacementRecommendation[currentLang]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* STATUTES & CODES LIST */}
      {scope !== 'verifier' && (scope === 'all' || scope === 'statutes') && statutes.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              {currentLang === 'am'
                ? `የፌዴራልና የክልል ሕጎች (${statutes.length})`
                : currentLang === 'en'
                  ? `Federal & Oromia Proclamations & Codes (${statutes.length})`
                  : `Labsiilee & Koodiiwwan Mirkanaa'an (${statutes.length})`}
            </h3>
          </div>

          <div className="space-y-3">
            {statutes.map(({ instrument, matchedArticles }) => {
              const isExpanded = expandedId === instrument.id;
              const isRepealed =
                instrument.status === 'repealed' || instrument.status === 'superseded';

              return (
                <article
                  key={instrument.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-3.5 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono tabular-nums uppercase tracking-wide">
                        <span className={instrument.jurisdiction === 'oromia' ? 'text-emerald-400' : 'text-sky-400'}>
                          {instrument.jurisdiction === 'oromia' ? 'Oromia Regional' : 'Federal FDRE'}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-amber-400 font-bold">
                          {instrument.canonicalNumber}
                          {instrument.numberEC && instrument.numberEC !== instrument.canonicalNumber
                            ? ` (E.C. ${instrument.numberEC})`
                            : ''}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className={isRepealed ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                          {isRepealed ? 'Repealed / Superseded' : 'Active In Force'}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-400">{instrument.officialSource}</span>
                      </div>

                      {trilingualView ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                          <div className="space-y-0.5">
                            <div className="text-[10px] font-mono uppercase text-amber-400">Afaan Oromoo</div>
                            <div className="text-sm font-bold text-slate-100 leading-snug">
                              <HighlightText text={instrument.title.om} query={query} />
                            </div>
                          </div>
                          <div className="space-y-0.5">
                            <div className="text-[10px] font-mono uppercase text-sky-400">አማርኛ</div>
                            <div className="text-sm font-bold text-slate-100 leading-snug">
                              <HighlightText text={instrument.title.am} query={query} />
                            </div>
                          </div>
                          <div className="space-y-0.5">
                            <div className="text-[10px] font-mono uppercase text-emerald-400">English</div>
                            <div className="text-sm font-bold text-slate-100 leading-snug">
                              <HighlightText text={instrument.title.en} query={query} />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <h4 className="text-base font-bold text-slate-100 leading-snug">
                          <HighlightText
                            text={instrument.title[currentLang] || instrument.title.om}
                            query={query}
                          />
                        </h4>
                      )}

                      {isRepealed && instrument.repealedBy && (
                        <div className="text-xs text-amber-300 font-medium pt-0.5">
                          ⚠️ {currentLang === 'am' ? 'የተተካበት ሕግ፡' : currentLang === 'en' ? 'Replaced by:' : 'Kan bakka bu\'e:'}{' '}
                          <span className="font-mono">{instrument.repealedBy}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            instrument.id,
                            `${instrument.title[currentLang]} (${instrument.canonicalNumber}${instrument.numberEC ? ` / E.C. ${instrument.numberEC}` : ''})`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        title="Copy Trilingual Citation"
                      >
                        {copiedKey === instrument.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span>{copiedKey === instrument.id ? 'Copied' : 'Cite'}</span>
                      </button>

                      {onNavigateToAnalysis && (
                        <button
                          type="button"
                          onClick={() => onNavigateToAnalysis(`${instrument.title[currentLang]} ${instrument.canonicalNumber}`)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs text-amber-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>AI Research</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : instrument.id)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {isExpanded
                          ? currentLang === 'am'
                            ? 'ዝጋ'
                            : 'Collapse'
                          : `${currentLang === 'am' ? 'አንቀጾች' : 'Articles'} (${instrument.verifiedArticles.length})`}
                      </button>
                    </div>
                  </div>

                  {/* Summary */}
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 border border-slate-800/80 rounded-xl p-3">
                    <HighlightText
                      text={instrument.summary[currentLang] || instrument.summary.om}
                      query={query}
                    />
                  </p>

                  {/* Verified Articles Drawer */}
                  {(isExpanded || (query.trim().length >= 2 && matchedArticles.length > 0)) && (
                    <div className="pt-2 border-t border-slate-800 space-y-2.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                        {currentLang === 'am'
                          ? 'የተረጋገጡ አንቀጾች'
                          : currentLang === 'en'
                            ? 'Verified Statutory Articles'
                            : 'Keewwattoota Seeraa Mirkanaa\'an'}
                      </div>
                      <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl bg-slate-950">
                        {(isExpanded ? instrument.verifiedArticles : matchedArticles).map((art) => (
                          <div key={art.articleNumber} className="p-3.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs font-mono font-bold text-amber-400">
                                {art.label.om} · {art.label.am} · {art.label.en}
                              </div>
                              {art.linkedCassationFiles && art.linkedCassationFiles.length > 0 && (
                                <div className="flex items-center gap-2 text-[11px] font-mono text-sky-400">
                                  <span>Cassation: {art.linkedCassationFiles.join(', ')}</span>
                                  {onNavigateToCassation && (
                                    <button
                                      type="button"
                                      onClick={() => onNavigateToCassation(art.linkedCassationFiles![0])}
                                      className="underline hover:text-sky-300 cursor-pointer"
                                    >
                                      Open Case
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                            {trilingualView ? (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div className="space-y-1">
                                  <div className="font-semibold text-slate-200">{art.title.om}</div>
                                  <p className="text-slate-400 leading-relaxed">{art.ruleSummary.om}</p>
                                </div>
                                <div className="space-y-1">
                                  <div className="font-semibold text-slate-200">{art.title.am}</div>
                                  <p className="text-slate-400 leading-relaxed">{art.ruleSummary.am}</p>
                                </div>
                                <div className="space-y-1">
                                  <div className="font-semibold text-slate-200">{art.title.en}</div>
                                  <p className="text-slate-400 leading-relaxed">{art.ruleSummary.en}</p>
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs space-y-1">
                                <div className="font-semibold text-slate-200">
                                  {art.title[currentLang]}
                                </div>
                                <p className="text-slate-400 leading-relaxed">
                                  {art.ruleSummary[currentLang]}
                                </p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* STANDALONE VERIFIED ARTICLES VIEW */}
      {scope === 'articles' && (
        <div className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 px-1">
            {currentLang === 'am'
              ? `የተረጋገጡ አንቀጾች (${articles.length})`
              : `Verified Statutory Articles (${articles.length})`}
          </h3>
          {articles.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
              No matching verified articles found for this filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-800 border border-slate-800 rounded-2xl bg-slate-900 overflow-hidden">
              {articles.map((art) => (
                <div key={art.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-amber-400 font-bold">
                      {art.canonicalNumber} · {art.label[currentLang]}
                    </span>
                    <span className="text-slate-400">
                      {art.instrumentTitle[currentLang]}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-100">
                    <HighlightText text={art.title[currentLang]} query={query} />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <HighlightText text={art.ruleSummary[currentLang]} query={query} />
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CASE LAW (FEDERAL CASSATION VOL 1–26 & MMWO VOL 7–11) */}
      {scope !== 'verifier' && (scope === 'all' || scope === 'case_law') && caseLaw.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 px-1 flex items-center gap-2">
            <Scale className="w-3.5 h-3.5 text-sky-400" />
            <span>
              {currentLang === 'am'
                ? `የሰበር ችሎት ውሳኔዎች (${caseLaw.length})`
                : `Binding Case Law & Cassation Index (${caseLaw.length})`}
            </span>
          </h3>
          <div className="divide-y divide-slate-800 border border-slate-800 rounded-2xl bg-slate-900 overflow-hidden">
            {caseLaw.map((c) => (
              <div key={c.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono tabular-nums uppercase">
                    <span className="text-amber-400 font-bold">File No. {c.fileNumber}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-300">{c.volume}{c.page ? `, p. ${c.page}` : ''}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span
                      className={
                        c.authorityTier === 'telegram_archive_lead'
                          ? 'text-slate-400'
                          : 'text-emerald-400'
                      }
                    >
                      {c.authorityTier === 'binding_cassation_oromia'
                        ? 'Oromia Cassation Binding (Proc. 216/2011)'
                        : c.authorityTier === 'telegram_archive_lead'
                          ? 'Archive Lead (Secondary)'
                          : 'Federal Cassation Binding'}
                    </span>
                  </div>

                  {onNavigateToCassation && (
                    <button
                      type="button"
                      onClick={() => onNavigateToCassation(c.fileNumber)}
                      className="text-xs font-mono text-sky-400 hover:text-sky-300 underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Open in Cassation Library
                    </button>
                  )}
                </div>

                <div className="text-sm font-semibold text-slate-100">
                  <HighlightText text={c.legalIssue[currentLang] || c.legalIssue.om} query={query} />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  <HighlightText
                    text={c.holdingOrPrinciple[currentLang] || c.holdingOrPrinciple.om}
                    query={query}
                  />
                </p>
                {c.statutoryProvisions.length > 0 && (
                  <div className="text-[11px] font-mono text-slate-400">
                    Provisions: {c.statutoryProvisions.join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TRILINGUAL TERMINOLOGY GLOSSARY */}
      {scope !== 'verifier' && (scope === 'all' || scope === 'terminology') && terminology.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 px-1 flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {currentLang === 'am'
                ? `የሦስት ቋንቋ የሕግ ቃላት (${terminology.length})`
                : `Canonical Trilingual Legal Terminology (${terminology.length})`}
            </span>
          </h3>
          <div className="overflow-x-auto border border-slate-800 rounded-2xl bg-slate-900">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-mono uppercase text-slate-400">
                  <th className="py-2.5 px-4">Afaan Oromoo</th>
                  <th className="py-2.5 px-4">አማርኛ (Amharic)</th>
                  <th className="py-2.5 px-4">English</th>
                  <th className="py-2.5 px-4">Statutory Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {terminology.map((term) => (
                  <tr key={term.id} className="hover:bg-slate-950/50 align-top">
                    <td className="py-3 px-4">
                      <div className="font-bold text-amber-300">
                        <HighlightText text={term.om.term} query={query} />
                      </div>
                      <div className="text-slate-400 mt-0.5 leading-relaxed">{term.om.definition}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-sky-300">
                        <HighlightText text={term.am.term} query={query} />
                      </div>
                      <div className="text-slate-400 mt-0.5 leading-relaxed">{term.am.definition}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-emerald-300">
                        <HighlightText text={term.en.term} query={query} />
                      </div>
                      <div className="text-slate-400 mt-0.5 leading-relaxed">{term.en.definition}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      {term.sourceReference}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
