import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Gavel,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { CassationPrecedent } from '../data/cassationPrecedents';
import { BindingStatutoryInterpretation } from '../data/statutoryInterpretationsData';
import { OROMIA_CASSATION_VOL_7_TO_11 } from '../data/oromiaCassationVol7To11Index';
import {
  formatCassationCitation,
  UnifiedCassationCase,
} from '../services/unifiedCassationService';
import {
  ClientOromiaFullText,
  fetchOromiaVol7To11FullText,
} from '../services/oromiaVol7To11ClientText';
import {
  normalizeCassationFileNumber,
  resolveCassationCaseByFileNumber,
  resolveStatutoryProvisionDetails,
} from '../services/cassationDirectLookup';

export interface MasterIndexFallbackCase {
  category: string;
  lakk_galmee: string;
  falmitoota: string;
  falmitoota_om?: string;
  qabxii_ijoo: string;
  qabxii_ijoo_om?: string;
  seera_caqasame: string;
  guyyaa_murtii: string;
  fuula: number;
  fuula_jildii: string;
}

export type DirectCassationTarget =
  | {
      mode: 'case';
      fileNumber: string;
      statuteContext?: string;
      fallbackMasterCase?: MasterIndexFallbackCase;
      fallbackInterpretation?: BindingStatutoryInterpretation;
      fallbackPrecedent?: CassationPrecedent;
    }
  | {
      mode: 'statute';
      statuteQuery: string;
      preferredFileNumber?: string;
    };

interface FullCassationDecisionModalProps {
  target: DirectCassationTarget | null;
  currentLang: Language;
  extraPrecedents?: CassationPrecedent[];
  onClose: () => void;
  onSendToExplain?: (query: string) => void;
}

export const FullCassationDecisionModal: React.FC<FullCassationDecisionModalProps> = ({
  target,
  currentLang,
  extraPrecedents,
  onClose,
  onSendToExplain,
}) => {
  const [history, setHistory] = useState<DirectCassationTarget[]>([]);
  const [activeTarget, setActiveTarget] = useState<DirectCassationTarget | null>(target);

  const [fullTextData, setFullTextData] = useState<ClientOromiaFullText | null>(null);
  const [loadingFullText, setLoadingFullText] = useState(false);
  const [fullTextError, setFullTextError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Sync incoming prop target
  useEffect(() => {
    setActiveTarget(target);
    setHistory([]);
    setCopied(false);
  }, [target]);

  // Close on Escape
  useEffect(() => {
    if (!activeTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTarget, onClose]);

  const pushTarget = (next: DirectCassationTarget) => {
    if (activeTarget) {
      setHistory((prev) => [...prev, activeTarget]);
    }
    setActiveTarget(next);
    setCopied(false);
  };

  const handleBack = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setActiveTarget(prev);
    setCopied(false);
  };

  // Resolve case object in 'case' mode
  const resolvedCase: UnifiedCassationCase | null = useMemo(() => {
    if (!activeTarget || activeTarget.mode !== 'case') return null;

    const found = resolveCassationCaseByFileNumber(
      activeTarget.fileNumber,
      extraPrecedents
    );
    if (found) return found;

    if (activeTarget.fallbackPrecedent) {
      const p = activeTarget.fallbackPrecedent;
      const isOromia = p.courtJurisdiction === 'oromia' || p.id.startsWith('mmwo_');
      return {
        id: p.id,
        fileNumber: p.fileNumber,
        volume: Number(p.volume) || 1,
        volumeLabel: `Jildii ${p.volume}ffaa`,
        courtJurisdiction: isOromia ? 'oromia' : 'federal',
        courtName: p.courtName || {
          om: isOromia
            ? 'Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa'
            : 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
          am: isOromia
            ? 'የኦሮሚያ ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት'
            : 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
          en: isOromia
            ? 'Oromia Supreme Court Cassation Division'
            : 'Federal Supreme Court Cassation Division',
        },
        decisionDate: `${p.yearEC} E.C. / ${p.yearGC} G.C.`,
        category: 'other',
        categoryLabel: { om: p.category, am: p.category, en: p.category },
        parties: p.parties,
        legalIssue: p.legalIssue,
        bindingPrinciple: p.bindingPrinciple,
        fullDecisionAvailable: p.id.startsWith('mmwo_'),
        statutoryProvisions: p.statutoryProvisions,
        sourceOrigin: isOromia ? 'oromia_supreme_court' : 'federal_supreme_court',
        telegramChannel: '',
        fullCitation: `Galmee Lakk. ${p.fileNumber} (Jildii ${p.volume})`,
      };
    }

    if (activeTarget.fallbackMasterCase) {
      const m = activeTarget.fallbackMasterCase;
      const volNum = parseInt(String(m.fuula_jildii || '').replace(/\D/g, ''), 10) || 1;
      const provisions = (m.seera_caqasame || '')
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        id: `master_${m.lakk_galmee}`,
        fileNumber: m.lakk_galmee,
        volume: volNum,
        volumeLabel: `Jildii ${m.fuula_jildii || volNum}`,
        pageNumber: m.fuula,
        courtJurisdiction: 'federal',
        courtName: {
          om: 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
          am: 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
          en: 'Federal Supreme Court Cassation Division',
        },
        decisionDate: m.guyyaa_murtii || 'Vol 1-25',
        category: 'other',
        categoryLabel: { om: m.category, am: m.category, en: m.category },
        parties: {
          om: m.falmitoota_om || m.falmitoota,
          am: m.falmitoota,
          en: m.falmitoota_om || m.falmitoota,
        },
        legalIssue: {
          om: m.qabxii_ijoo_om || m.qabxii_ijoo,
          am: m.qabxii_ijoo,
          en: m.qabxii_ijoo_om || m.qabxii_ijoo,
        },
        bindingPrinciple: {
          om: m.qabxii_ijoo_om || m.qabxii_ijoo,
          am: m.qabxii_ijoo,
          en: m.qabxii_ijoo_om || m.qabxii_ijoo,
        },
        fullDecisionAvailable: false,
        statutoryProvisions: provisions.length > 0 ? provisions : ['Seera Federaalaa'],
        sourceOrigin: 'codified_precedents',
        telegramChannel: '',
        fullCitation: `Galmee Lakk. ${m.lakk_galmee} (${m.guyyaa_murtii}, Fuula ${m.fuula})`,
      };
    }

    if (activeTarget.fallbackInterpretation) {
      const it = activeTarget.fallbackInterpretation;
      const isOromia = it.courtJurisdiction === 'oromia';
      const cleanFn = normalizeCassationFileNumber(it.fileNumber) || it.fileNumber;
      return {
        id: it.id,
        fileNumber: cleanFn,
        volume: it.volume,
        volumeLabel: `Jildii ${it.volume}ffaa (ቅጽ ${it.volume})`,
        courtJurisdiction: it.courtJurisdiction,
        courtName: it.courtName || {
          om: isOromia
            ? 'Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa'
            : 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
          am: isOromia
            ? 'የኦሮሚያ ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት'
            : 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
          en: isOromia
            ? 'Oromia Supreme Court Cassation Division'
            : 'Federal Supreme Court Cassation Division',
        },
        decisionDate: `${it.yearEC} E.C. / ${it.yearGC} G.C.`,
        category: 'other',
        categoryLabel: {
          om: it.statutoryProvisionInterpreted.codeOrProclamation,
          am: it.statutoryProvisionInterpreted.codeOrProclamation,
          en: it.statutoryProvisionInterpreted.codeOrProclamation,
        },
        parties: it.parties,
        legalIssue: it.legalIssue || {
          om: it.statutoryProvisionInterpreted.om,
          am: it.statutoryProvisionInterpreted.am,
          en: it.statutoryProvisionInterpreted.en,
        },
        bindingPrinciple: it.bindingInterpretationGiven,
        fullDecisionAvailable: false,
        statutoryProvisions: [it.statutoryProvisionInterpreted.codeOrProclamation],
        sourceOrigin: isOromia ? 'oromia_supreme_court' : 'federal_supreme_court',
        telegramChannel: '',
        fullCitation: `Galmee Lakk. ${cleanFn} (Jildii ${it.volume})`,
      };
    }

    return null;
  }, [activeTarget, extraPrecedents]);

  // Check if resolvedCase has MMWO Vol 7-11 full verbatim text on disk
  const hasMmwoVerbatimText = useMemo(() => {
    if (!resolvedCase) return false;
    if (resolvedCase.fullDecisionAvailable) return true;
    const clean = normalizeCassationFileNumber(resolvedCase.fileNumber);
    return OROMIA_CASSATION_VOL_7_TO_11.some((r) => r.fileNumber === clean);
  }, [resolvedCase]);

  // Load MMWO verbatim text when applicable
  useEffect(() => {
    let cancelled = false;
    if (!activeTarget || activeTarget.mode !== 'case' || !resolvedCase || !hasMmwoVerbatimText) {
      setFullTextData(null);
      setLoadingFullText(false);
      setFullTextError(null);
      return;
    }

    setLoadingFullText(true);
    setFullTextError(null);
    setFullTextData(null);

    fetchOromiaVol7To11FullText(resolvedCase.fileNumber)
      .then((res) => {
        if (cancelled) return;
        if (!res) {
          setFullTextError('Murtii guutuu faayila kuusaa keessatti argachuu hin dandeenye.');
        } else {
          setFullTextData(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFullTextError('Dogoggora murtii guutuu dubbisuu irratti uumame.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingFullText(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTarget, resolvedCase, hasMmwoVerbatimText]);

  // Resolve statute breakdown when in 'statute' mode
  const resolvedStatute = useMemo(() => {
    if (!activeTarget || activeTarget.mode !== 'statute') return null;
    return resolveStatutoryProvisionDetails(
      activeTarget.statuteQuery,
      extraPrecedents,
      activeTarget.preferredFileNumber
    );
  }, [activeTarget, extraPrecedents]);

  // Linked interpretations for the currently viewed case
  const caseInterpretations = useMemo(() => {
    if (!resolvedCase) return [];
    const cleanFn = normalizeCassationFileNumber(resolvedCase.fileNumber);
    const digitsOnly = cleanFn.replace(/\D/g, '');
    const details = resolveStatutoryProvisionDetails(
      resolvedCase.statutoryProvisions.join('; '),
      extraPrecedents,
      resolvedCase.fileNumber
    );
    return details.matchedInterpretations.filter((it) => {
      const itClean = normalizeCassationFileNumber(it.fileNumber);
      return (
        itClean === cleanFn ||
        (digitsOnly.length >= 4 && itClean.replace(/\D/g, '') === digitsOnly)
      );
    });
  }, [resolvedCase, extraPrecedents]);

  if (!activeTarget) return null;

  const buildCaseExportText = (c: UnifiedCassationCase): string => {
    let content = formatCassationCitation(c, currentLang);
    if (fullTextData?.fullText) {
      content += `\n\n══════════════════════════════════════════════════════════\nJECHA MURTII GUUTUU (${fullTextData.pdfPages})\n══════════════════════════════════════════════════════════\n${fullTextData.fullText}`;
    }
    return content;
  };

  const handleCopyCase = async () => {
    if (!resolvedCase) return;
    await navigator.clipboard.writeText(buildCaseExportText(resolvedCase));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleDownloadCaseTxt = () => {
    if (!resolvedCase) return;
    const content = buildCaseExportText(resolvedCase);
    const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Murtii_Ijibbaataa_Galmee_${resolvedCase.fileNumber}_Jildii_${resolvedCase.volume}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const langKey = currentLang === 'am' ? 'am' : currentLang === 'en' ? 'en' : 'om';

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-slate-900 border border-amber-500/40 rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Top Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-start justify-between gap-4 bg-slate-950/80 shrink-0">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold cursor-pointer border border-slate-700"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Deebi&apos;i</span>
                </button>
              )}

              {activeTarget.mode === 'case' && resolvedCase ? (
                <>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                      resolvedCase.courtJurisdiction === 'oromia'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                    }`}
                  >
                    {resolvedCase.courtJurisdiction === 'oromia'
                      ? '🔴 Oromiyaa (MMWO)'
                      : '🟢 Federaala (FSC)'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-slate-950">
                    Galmee Lakk. {resolvedCase.fileNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-amber-300 border border-slate-700">
                    {resolvedCase.volumeLabel}
                    {resolvedCase.pdfPages
                      ? ` • ${resolvedCase.pdfPages}`
                      : resolvedCase.pageNumber
                      ? ` • Fuula ${resolvedCase.pageNumber}`
                      : ''}
                  </span>
                  {hasMmwoVerbatimText && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      ✓ Murtii Guutuu (Verbatim)
                    </span>
                  )}
                  {resolvedCase.hasDissent && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      Yaada Addaa Qaba
                    </span>
                  )}
                </>
              ) : activeTarget.mode === 'statute' ? (
                <>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-slate-950">
                    ⚖️ Tumaa Seeraa &amp; Hiikkoo Ijibbaataa
                  </span>
                  {resolvedStatute && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {resolvedStatute.totalMatchingCases} Murtiiwwan Walqabatan
                    </span>
                  )}
                </>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-slate-950">
                  Galmee Lakk. {activeTarget.fileNumber}
                </span>
              )}
            </div>

            <h2 className="text-base sm:text-xl font-black text-white leading-snug">
              {activeTarget.mode === 'case'
                ? resolvedCase
                  ? resolvedCase.parties[langKey] || resolvedCase.parties.om
                  : `Galmee Lakk. ${activeTarget.fileNumber}`
                : activeTarget.statuteQuery}
            </h2>

            {activeTarget.mode === 'case' && resolvedCase && (
              <div className="text-xs text-slate-400 font-mono flex flex-wrap items-center gap-2">
                <span>{resolvedCase.courtName[langKey] || resolvedCase.courtName.om}</span>
                <span>•</span>
                <span>{resolvedCase.decisionDate}</span>
                {activeTarget.statuteContext && (
                  <>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() =>
                        pushTarget({
                          mode: 'statute',
                          statuteQuery: activeTarget.statuteContext!,
                          preferredFileNumber: resolvedCase.fileNumber,
                        })
                      }
                      className="text-amber-300 hover:text-amber-200 underline cursor-pointer"
                    >
                      Seera: {activeTarget.statuteContext}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
            aria-label="Cufi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm flex-1">
          {activeTarget.mode === 'case' ? (
            !resolvedCase ? (
              <div className="p-8 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-3">
                <BookOpen className="w-10 h-10 text-amber-400 mx-auto" />
                <h3 className="text-base font-bold text-white">
                  Galmeen Lakk. {activeTarget.fileNumber} kuusaa keessatti hin argamne
                </h3>
                <p className="text-xs text-slate-400 max-w-lg mx-auto">
                  Galmeen kun baafata yeroo ammaa keessatti madda guutuu hin qabu. AI Seeraatiin qorachuu yoo barbaaddan gadi tuqaa.
                </p>
                {onSendToExplain && (
                  <button
                    type="button"
                    onClick={() => {
                      onSendToExplain(
                        `Murtii Dhaddacha Ijibbaataa Galmee Lakk. ${activeTarget.fileNumber}: madda seeraa mirkanaa'een xiinxali.`
                      );
                      onClose();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer inline-flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>AI&apos;n Qoradhu</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* 1. Verbatim Full Decision Section First for MMWO Vol 7-11 */}
                {hasMmwoVerbatimText && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-emerald-500/40 space-y-3 shadow-inner">
                    <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-800 pb-2.5">
                      <div className="flex items-center gap-2 text-emerald-400 font-mono font-bold text-xs uppercase tracking-wider">
                        <FileText className="w-4 h-4" />
                        <span>
                          Murtii Guutuu Mana Murtii ({resolvedCase.pdfPages || `MMWO Jildii ${resolvedCase.volume}`})
                        </span>
                      </div>
                      {resolvedCase.tocCategoryIsEstimated && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Ramaddii Jildii 10 tilmaamaa — jecha murtii guutuu dubbisaa
                        </span>
                      )}
                    </div>

                    {loadingFullText ? (
                      <div className="py-10 text-center text-emerald-300 font-mono flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Murtii guutuu fe&apos;aa jira...</span>
                      </div>
                    ) : fullTextError ? (
                      <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300 text-xs">
                        {fullTextError}
                      </div>
                    ) : fullTextData ? (
                      <div className="space-y-4">
                        {fullTextData.headerText && (
                          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                            {fullTextData.headerText}
                          </div>
                        )}

                        <div className="p-4 sm:p-5 rounded-xl bg-slate-900 border border-slate-800 text-xs sm:text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                          {fullTextData.murtiiText || fullTextData.fullText}
                        </div>

                        {fullTextData.ajajaText && (
                          <div className="p-4 rounded-xl bg-amber-950/25 border border-amber-500/40 text-xs sm:text-sm text-amber-100 whitespace-pre-wrap leading-relaxed">
                            <div className="font-mono font-bold text-amber-400 mb-1.5 uppercase text-[10px]">
                              Ajaja (Court Order)
                            </div>
                            {fullTextData.ajajaText}
                          </div>
                        )}

                        {fullTextData.dissentText && (
                          <div className="p-4 rounded-xl bg-rose-950/25 border border-rose-500/40 text-xs sm:text-sm text-rose-100 whitespace-pre-wrap leading-relaxed">
                            <div className="font-mono font-bold text-rose-300 mb-1.5 uppercase text-[10px]">
                              Yaada Addaa (Dissenting Opinion)
                            </div>
                            {fullTextData.dissentText}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}

                {/* 2. Binding Principle / Ratio Decidendi */}
                <div className="p-4 rounded-2xl bg-amber-950/25 border border-amber-500/40 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold font-mono uppercase text-xs">
                    <Scale className="w-4 h-4" />
                    <span>Qajeeltoo Dirqisiisaa Seeraa (Binding Ratio Decidendi)</span>
                  </div>
                  <p className="text-slate-100 font-medium leading-relaxed whitespace-pre-wrap">
                    {resolvedCase.bindingPrinciple[langKey] || resolvedCase.bindingPrinciple.om}
                  </p>
                  {langKey !== 'am' &&
                    resolvedCase.bindingPrinciple.am &&
                    resolvedCase.bindingPrinciple.am !== resolvedCase.bindingPrinciple.om && (
                      <p className="text-slate-300 font-ethiopic pt-2 border-t border-amber-500/20 leading-relaxed">
                        {resolvedCase.bindingPrinciple.am}
                      </p>
                    )}
                  {langKey !== 'en' &&
                    resolvedCase.bindingPrinciple.en &&
                    resolvedCase.bindingPrinciple.en !== resolvedCase.bindingPrinciple.om && (
                      <p className="text-slate-400 pt-1.5 border-t border-slate-800/70 text-xs leading-relaxed">
                        {resolvedCase.bindingPrinciple.en}
                      </p>
                    )}
                </div>

                {/* 3. Legal Issue & Factual Context */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
                    📌 Qabxii Falmii Seeraa (Legal Issue Under Review)
                  </div>
                  <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {resolvedCase.legalIssue[langKey] || resolvedCase.legalIssue.om}
                  </p>
                  {langKey !== 'am' &&
                    resolvedCase.legalIssue.am &&
                    resolvedCase.legalIssue.am !== resolvedCase.legalIssue.om && (
                      <p className="text-slate-400 font-ethiopic pt-2 border-t border-slate-900 text-xs leading-relaxed">
                        {resolvedCase.legalIssue.am}
                      </p>
                    )}
                </div>

                {/* 4. Vol 9-10 OCR Headnote (Transparently Isolated) */}
                {resolvedCase.kutaa3OcrPrinciple && (
                  <div className="p-4 rounded-2xl bg-sky-950/20 border border-sky-500/30 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold uppercase text-sky-300">
                        Baafata Hiikoo Seeraa (KUTAA 3 OCR)
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/15 text-sky-200 border border-sky-500/30">
                        Suuraa irraa OCR • murtii guutuu armaan olii mirkaneeffadhaa
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {resolvedCase.kutaa3OcrPrinciple}
                    </p>
                  </div>
                )}

                {/* 5. Litigants & Judges */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                      Falmitoota (Litigant Parties)
                    </div>
                    <div className="text-xs text-white font-semibold">{resolvedCase.parties.om}</div>
                    {resolvedCase.parties.am &&
                      resolvedCase.parties.am !== resolvedCase.parties.om && (
                        <div className="text-xs text-slate-300 font-ethiopic pt-1 border-t border-slate-900">
                          {resolvedCase.parties.am}
                        </div>
                      )}
                  </div>

                  {resolvedCase.judges && resolvedCase.judges.length > 0 ? (
                    <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                        Abbootii Seeraa Dhaddachichaa (Bench Panel)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {resolvedCase.judges.map((j, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-[11px]"
                          >
                            ⚖️ {j}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                        Madda &amp; Sadarkaa Murtii
                      </div>
                      <div className="text-xs text-slate-200">
                        {resolvedCase.courtName.om} • {resolvedCase.volumeLabel}
                        {resolvedCase.pageNumber ? ` • Fuula ${resolvedCase.pageNumber}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {resolvedCase.decisionDate}
                      </div>
                    </div>
                  )}
                </div>

                {/* 6. Clickable Statutory Provisions */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                      📜 Tumaalee Seeraa Hiikkoon Itti Kenname / Caqasaman (Click to inspect law)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {resolvedCase.statutoryProvisions.map((prov, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          pushTarget({
                            mode: 'statute',
                            statuteQuery: prov,
                            preferredFileNumber: resolvedCase.fileNumber,
                          })
                        }
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-emerald-950/60 border border-emerald-500/30 hover:border-emerald-400 text-emerald-300 font-mono text-xs cursor-pointer transition-all flex items-center gap-1.5"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>{prov}</span>
                        <ChevronRight className="w-3 h-3 opacity-70" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* 7. Additional Statutory Interpretations linked to this file */}
                {caseInterpretations.length > 0 && (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-2">
                    <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                      ⚖️ Hiikkoo Seeraa Galmee Kana Irratti Galmaa&apos;e
                    </div>
                    {caseInterpretations.map((it) => (
                      <div
                        key={it.id}
                        className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            pushTarget({
                              mode: 'statute',
                              statuteQuery: it.statutoryProvisionInterpreted.codeOrProclamation,
                              preferredFileNumber: resolvedCase.fileNumber,
                            })
                          }
                          className="text-xs font-bold text-amber-300 hover:underline cursor-pointer"
                        >
                          {it.statutoryProvisionInterpreted.codeOrProclamation} —{' '}
                          {it.statutoryProvisionInterpreted[langKey] ||
                            it.statutoryProvisionInterpreted.om}
                        </button>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {it.bindingInterpretationGiven[langKey] ||
                            it.bindingInterpretationGiven.om}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 8. Source transparency notice when full verbatim PDF transcript is not bundled */}
                {!hasMmwoVerbatimText && (
                  <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div>
                        <strong className="text-slate-200">Hubachiisa Madda Galmee:</strong>{' '}
                        Murtii kanaaf qajeeltoon dirqisiisaan (Ratio Decidendi), gaaffiin seeraa, tumaaleen seeraa caqasamanii fi maqaan falmitootaa Baafata Murtii Dhaddacha Ijibbaataa irraa guutumaan argamaniiru. Barruun guutuun dhaddachaa PDF irraa (verbatim transcript) garuu kuusaa MMWO Jildii 7–11 qofaaf waan qophaa&apos;eef jecha hin jirre ofumaan hin uumamu.
                      </div>
                      {resolvedCase.telegramPostUrl && (
                        <a
                          href={resolvedCase.telegramPostUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-amber-300 hover:underline font-mono"
                        >
                          <span>Telegram Madda: @{resolvedCase.telegramChannel || 'seeraai_ethio'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </>
            )
          ) : (
            /* STATUTE MODE: Show statutory rule text + interpretations + direct full rulings */
            resolvedStatute && (
              <div className="space-y-5">
                {/* Direct shortcut to primary decision if clicked from a specific ruling */}
                {activeTarget.preferredFileNumber && (() => {
                  const primary = resolveCassationCaseByFileNumber(
                    activeTarget.preferredFileNumber,
                    extraPrecedents
                  );
                  if (!primary) return null;
                  return (
                    <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-[10px] font-mono font-bold uppercase text-emerald-300">
                          🎯 Murtii Galmee Seera Kana Hiike (Primary Ruling)
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-white">
                          Galmee Lakk. {primary.fileNumber} — {primary.parties[langKey] || primary.parties.om}
                        </div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {primary.bindingPrinciple[langKey] || primary.bindingPrinciple.om}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          pushTarget({
                            mode: 'case',
                            fileNumber: primary.fileNumber,
                            statuteContext: activeTarget.statuteQuery,
                          })
                        }
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer shrink-0 flex items-center gap-1.5 shadow-md"
                      >
                        <Gavel className="w-4 h-4" />
                        <span>Murtii Guutuu Bani</span>
                      </button>
                    </div>
                  );
                })()}

                {/* 1. SDFHH Civil Procedure Articles */}
                {resolvedStatute.sdfhhArticles.length > 0 && (
                  <div className="space-y-3">
                    <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                      📖 Tumaa Seera Adeemsa Falmii Hariiroo Hawaasaa (SDFHH)
                    </div>
                    {resolvedStatute.sdfhhArticles.map((art) => (
                      <div
                        key={art.number}
                        className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-lg bg-amber-500 text-slate-950 font-mono font-bold text-xs">
                            SDFHH {art.articleLabel}
                          </span>
                          <span className="text-xs font-bold text-slate-200">
                            {langKey === 'am'
                              ? art.titleAm
                              : langKey === 'en'
                              ? art.titleEn
                              : art.titleOm}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                          {langKey === 'am'
                            ? art.summaryAm
                            : langKey === 'en'
                            ? art.summaryEn
                            : art.summaryOm}
                        </p>
                        {art.keyRulesOm.length > 0 && (
                          <ul className="list-disc pl-5 text-xs text-slate-300 space-y-1">
                            {art.keyRulesOm.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. Matched Proclamations / Regulations from Legislation DB */}
                {resolvedStatute.matchedEnactments.length > 0 && (
                  <div className="space-y-3">
                    <div className="text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
                      📜 Seeraa fi Labsiiwwan Walqabatan (Legislation Database)
                    </div>
                    {resolvedStatute.matchedEnactments.map(({ enactment, matchedArticles }) => (
                      <div
                        key={enactment.id}
                        className="p-4 rounded-2xl bg-slate-950 border border-sky-500/30 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/30 font-mono font-bold text-xs">
                            {enactment.number}
                          </span>
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            Status: {enactment.status}
                          </span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-white">
                          {enactment.title[langKey] || enactment.title.om}
                        </h4>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {enactment.summary[langKey] || enactment.summary.om}
                        </p>
                        {matchedArticles.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-slate-800">
                            {matchedArticles.map((fa, i) => (
                              <div
                                key={i}
                                className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1"
                              >
                                <div className="text-xs font-bold text-amber-300">
                                  {fa.articleNumber}
                                  {fa.title ? ` — ${fa.title}` : ''}
                                </div>
                                <p className="text-xs text-slate-200 leading-relaxed">
                                  {fa.content[langKey] || fa.content.om}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* 3. Matched Binding Statutory Interpretations */}
                {resolvedStatute.matchedInterpretations.length > 0 && (
                  <div className="space-y-3">
                    <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                      ⚖️ Hiikkoo Seeraa Dirqisiisaa Tumaa Kana Irratti Kenname
                    </div>
                    <div className="space-y-3">
                      {resolvedStatute.matchedInterpretations.map((interp) => {
                        const cleanFn = normalizeCassationFileNumber(interp.fileNumber);
                        const hasVerbatim = OROMIA_CASSATION_VOL_7_TO_11.some(
                          (r) => r.fileNumber === cleanFn
                        );
                        return (
                          <div
                            key={interp.id}
                            className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 transition-all space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    pushTarget({
                                      mode: 'case',
                                      fileNumber: cleanFn || interp.fileNumber,
                                      statuteContext: interp.statutoryProvisionInterpreted.codeOrProclamation,
                                      fallbackInterpretation: interp,
                                    })
                                  }
                                  className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-black text-xs cursor-pointer"
                                >
                                  {interp.fileNumber}
                                </button>
                                <span className="text-[11px] font-mono text-slate-400">
                                  Jildii {interp.volume} • Bara {interp.yearEC}
                                </span>
                                {hasVerbatim && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                    ✓ Murtii Guutuu Jira
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  pushTarget({
                                    mode: 'case',
                                    fileNumber: cleanFn || interp.fileNumber,
                                    statuteContext: interp.statutoryProvisionInterpreted.codeOrProclamation,
                                    fallbackInterpretation: interp,
                                  })
                                }
                                className="text-xs font-bold text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
                              >
                                <span>Murtii Guutuu Dubbisi</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="text-xs font-bold text-amber-200">
                              {interp.statutoryProvisionInterpreted.codeOrProclamation}
                            </div>
                            <p className="text-xs text-slate-200 leading-relaxed">
                              {interp.bindingInterpretationGiven[langKey] ||
                                interp.bindingInterpretationGiven.om}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. All Related Cassation Rulings citing this law */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                      🏛️ Murtiilee Dhaddacha Ijibbaataa Seera Kana Caqasan ({resolvedStatute.totalMatchingCases})
                    </span>
                  </div>

                  {resolvedStatute.relatedCases.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400 space-y-2">
                      <p>
                        Tumaa seeraa &ldquo;{resolvedStatute.query}&rdquo; jedhuuf murtiin galmaa&apos;e hin argamne.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3">
                      {resolvedStatute.relatedCases.map((rc) => (
                        <button
                          key={rc.id}
                          type="button"
                          onClick={() =>
                            pushTarget({
                              mode: 'case',
                              fileNumber: rc.fileNumber,
                              statuteContext: resolvedStatute.query,
                            })
                          }
                          className="w-full text-left p-4 rounded-2xl bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/50 transition-all cursor-pointer space-y-2 group"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2.5 py-0.5 rounded-lg bg-amber-500 text-slate-950 font-mono font-black text-[11px]">
                                Galmee Lakk. {rc.fileNumber}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                {rc.volumeLabel} • {rc.decisionDate}
                              </span>
                              {rc.fullDecisionAvailable && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  📜 Murtii Guutuu Jira
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-bold text-amber-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                              <span>Murtii Guutuu Bani</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white">
                            {rc.parties[langKey] || rc.parties.om}
                          </div>
                          <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                            {rc.bindingPrinciple[langKey] || rc.bindingPrinciple.om}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            {activeTarget.mode === 'case' && resolvedCase && (
              <>
                <button
                  type="button"
                  onClick={handleCopyCase}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>{copied ? 'Waraabbameera!' : 'Waraabi'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCaseTxt}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {fullTextData ? 'Buufadhu Murtii Guutuu (.txt)' : 'Buufadhu (.txt)'}
                  </span>
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onSendToExplain && (
              <button
                type="button"
                onClick={() => {
                  const q =
                    activeTarget.mode === 'case' && resolvedCase
                      ? `Murtii Dhaddacha Ijibbaataa Galmee Lakk. ${resolvedCase.fileNumber} (${resolvedCase.volumeLabel}): ${resolvedCase.bindingPrinciple.om}`
                      : `Tumaa seeraa fi hiikkoo Dhaddacha Ijibbaataa "${
                          activeTarget.mode === 'statute' ? activeTarget.statuteQuery : activeTarget.fileNumber
                        }" irratti kennaman bal'inaan naaf ibsi.`;
                  onSendToExplain(q);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI&apos;n Bal&apos;inaan Ibsi</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
            >
              Cufi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FullCassationDecisionModal;
