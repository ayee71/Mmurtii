import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  FileJson,
  FileText,
  FolderOpen,
  Gavel,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { AiOutputLanguage } from '../shared/aiOutputLanguage';
import { extractCriminalJudgmentFromPleadings } from '../services/api';
import { extractDocumentPreservingLanguage } from '../services/documentExtractionService';
import { saveDocument } from '../services/storage';
import { validatePleadingInputFile } from '../services/uunkaaMurtiiService';
import {
  buildCriminalJudgmentDraft,
  buildCriminalJudgmentJsonPayload,
  calculateChargeFineAmount,
  createBlankCharge,
  createBlankEvidence,
  createDoobbaaGuiltyPleaReferenceState,
  createEmptyCriminalJudgmentState,
  CriminalCaseMetadata,
  CriminalChargeItem,
  CriminalElementFinding,
  CriminalEvidenceItem,
  CriminalJudgmentPayload,
  CriminalJudgmentState,
  CriminalJudgmentValidationResult,
  ElementAdmissionStatus,
  formatCriminalMoney,
  getChargeElements,
  isChargeAdmissionValid,
  isChargeContested,
  loadCriminalJudgmentLocal,
  mergeExtractedCriminalJudgment,
  parseImportedCriminalJudgmentJson,
  PROCEDURE_LAW_OPTIONS,
  saveCriminalJudgmentLocal,
  syncFromBasicJudgmentForm,
  validateCriminalJudgment,
} from '../services/criminalJudgmentFormService';

interface CriminalJudgmentFormModuleProps {
  currentLang: Language;
  outputLanguage?: AiOutputLanguage;
  basicFormSnapshot?: {
    courtName?: string;
    caseNo?: string;
    decisionDate?: string;
    prosecutor?: string;
    defendant?: string;
    judge?: string;
    clerk?: string;
    signDate?: string;
    preliminaryObjections?: string;
  };
}

declare global {
  interface Window {
    SEERAAI_PRO_SAVE_JUDGMENT?: (payload: CriminalJudgmentPayload) => Promise<unknown> | unknown;
    SEERAAI_PRO_CRIMINAL_JUDGMENT?: {
      getPayload: () => CriminalJudgmentPayload;
      getDraft: () => string;
      validate: () => CriminalJudgmentValidationResult;
      saveToExistingBackend: () => Promise<unknown>;
    };
  }
}

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/60 focus:border-amber-500';
const LABEL_CLASS = 'block text-xs font-bold text-slate-300 mb-1';
const HELP_CLASS = 'text-[11px] text-slate-400 mt-1 leading-relaxed';

export const CriminalJudgmentFormModule: React.FC<CriminalJudgmentFormModuleProps> = ({
  currentLang,
  outputLanguage = 'om',
  basicFormSnapshot,
}) => {
  const [state, setState] = useState<CriminalJudgmentState>(() =>
    createEmptyCriminalJudgmentState()
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    title?: string;
    message: string;
    items?: string[];
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedToLibrary, setSavedToLibrary] = useState(false);

  // Word/Text/PDF/Image Pleading Auto-Fill state
  const [showIntakePanel, setShowIntakePanel] = useState(false);
  const [claimText, setClaimText] = useState('');
  const [defenceText, setDefenceText] = useState('');
  const [isReadingClaim, setIsReadingClaim] = useState(false);
  const [isReadingDefence, setIsReadingDefence] = useState(false);
  const [isExtractingCase, setIsExtractingCase] = useState(false);
  const [fillEmptyOnly, setFillEmptyOnly] = useState(false);
  const claimFileRef = useRef<HTMLInputElement>(null);
  const defenceFileRef = useRef<HTMLInputElement>(null);

  const jsonFileInputRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const draftText = useMemo(() => buildCriminalJudgmentDraft(state), [state]);
  const validation = useMemo(() => validateCriminalJudgment(state), [state]);

  // Register window.SEERAAI_PRO_CRIMINAL_JUDGMENT bridge safely with cleanup on unmount
  useEffect(() => {
    window.SEERAAI_PRO_CRIMINAL_JUDGMENT = {
      getPayload: () => buildCriminalJudgmentJsonPayload(stateRef.current),
      getDraft: () => buildCriminalJudgmentDraft(stateRef.current),
      validate: () => validateCriminalJudgment(stateRef.current),
      async saveToExistingBackend() {
        const snapshot = stateRef.current;
        const v = validateCriminalJudgment(snapshot);
        if (v.errors.length > 0) {
          throw new Error(`Galmeen hin guutamne: ${v.errors.join(' | ')}`);
        }
        const payload = buildCriminalJudgmentJsonPayload(snapshot);
        if (typeof window.SEERAAI_PRO_SAVE_JUDGMENT === 'function') {
          return await window.SEERAAI_PRO_SAVE_JUDGMENT(payload);
        }
        return saveDocument({
          title: `${snapshot.case.court || 'Mana Murtii Aanaa Doobbaa'} — Murtii Yakkaa ${
            snapshot.case.caseNo.trim() || 'Draft'
          }`,
          taskType: 'general',
          prompt: `Uunkaa Murtii Yakkaa (Multi-Charge) — ${snapshot.case.caseNo.trim() || 'Galmee Yakkaa'}`,
          outputLanguages: [currentLang === 'am' ? 'am' : currentLang === 'en' ? 'en' : 'om'],
          content: buildCriminalJudgmentDraft(snapshot),
          tags: ['Uunkaa Murtii Yakkaa', 'Mana Murtii Aanaa Doobbaa'],
          caseName: snapshot.case.caseNo.trim() || undefined,
          docType: 'Judgment',
        });
      },
    };
    return () => {
      delete window.SEERAAI_PRO_CRIMINAL_JUDGMENT;
    };
  }, [currentLang]);

  const updateCaseField = <K extends keyof CriminalCaseMetadata>(
    key: K,
    value: CriminalCaseMetadata[K]
  ) => {
    setState((prev) => ({
      ...prev,
      case: { ...prev.case, [key]: value },
    }));
  };

  const updateChargeField = <K extends keyof CriminalChargeItem>(
    chargeId: string,
    field: K,
    value: CriminalChargeItem[K]
  ) => {
    setState((prev) => ({
      ...prev,
      charges: prev.charges.map((c) => {
        if (c.id !== chargeId) return c;
        const updated: CriminalChargeItem = { ...c, [field]: value };
        if (field === 'elements') {
          updated.elementAdmissions = {};
          updated.findings = {};
        }
        return updated;
      }),
    }));
  };

  const updateElementAdmission = (
    chargeId: string,
    index: number,
    value: ElementAdmissionStatus
  ) => {
    setState((prev) => ({
      ...prev,
      charges: prev.charges.map((c) =>
        c.id === chargeId
          ? { ...c, elementAdmissions: { ...c.elementAdmissions, [index]: value } }
          : c
      ),
    }));
  };

  const updateElementFinding = (
    chargeId: string,
    index: number,
    prop: keyof CriminalElementFinding,
    value: string
  ) => {
    setState((prev) => ({
      ...prev,
      charges: prev.charges.map((c) => {
        if (c.id !== chargeId) return c;
        const current = c.findings[index] || { status: 'unresolved', reason: '' };
        return {
          ...c,
          findings: {
            ...c.findings,
            [index]: { ...current, [prop]: value } as CriminalElementFinding,
          },
        };
      }),
    }));
  };

  const handleAddCharge = () => {
    setState((prev) => ({
      ...prev,
      charges: [...prev.charges, createBlankCharge(prev.charges.length + 1)],
    }));
  };

  const handleRemoveCharge = (chargeId: string) => {
    setState((prev) => {
      if (prev.charges.length <= 1) return prev;
      return { ...prev, charges: prev.charges.filter((c) => c.id !== chargeId) };
    });
  };

  const handleAddEvidence = (chargeId: string) => {
    setState((prev) => ({
      ...prev,
      charges: prev.charges.map((c) =>
        c.id === chargeId ? { ...c, evidence: [...(c.evidence || []), createBlankEvidence()] } : c
      ),
    }));
  };

  const handleUpdateEvidence = <K extends keyof CriminalEvidenceItem>(
    chargeId: string,
    evidenceId: string,
    prop: K,
    value: CriminalEvidenceItem[K]
  ) => {
    setState((prev) => ({
      ...prev,
      charges: prev.charges.map((c) => {
        if (c.id !== chargeId) return c;
        return {
          ...c,
          evidence: (c.evidence || []).map((ev) =>
            ev.id === evidenceId ? { ...ev, [prop]: value } : ev
          ),
        };
      }),
    }));
  };

  const handleRemoveEvidence = (chargeId: string, evidenceId: string) => {
    setState((prev) => ({
      ...prev,
      charges: prev.charges.map((c) => {
        if (c.id !== chargeId) return c;
        return {
          ...c,
          evidence: (c.evidence || []).filter((ev) => ev.id !== evidenceId),
        };
      }),
    }));
  };

  const downloadBlob = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob(['\ufeff', content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTxt = () => {
    const safeCase = (state.case.caseNo || 'Draft').replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadBlob(
      `SEERAAI_Murtii_Yakkaa_${safeCase}.txt`,
      draftText,
      'text/plain;charset=utf-8'
    );
    setFeedback({
      type: 'success',
      message: 'Barruun murtii yakkaa (.txt) buufameera.',
    });
  };

  const handleDownloadJson = () => {
    const payload = buildCriminalJudgmentJsonPayload(state);
    const safeCase = (state.case.caseNo || 'Galmee').replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadBlob(
      `SEERAAI_Murtii_Yakkaa_${safeCase}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    setFeedback({
      type: 'success',
      message: 'Faayilli galmee JSON buufameera.',
    });
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedCriminalJudgmentJson(text);
      setState(imported);
      setFeedback({
        type: 'success',
        message: `Galmeen JSON "${file.name}" milkaa'inaan olkaa'ameera.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: `JSON galchuun hin danda’amne: ${err?.message || 'Faayila sirrii hin taane.'}`,
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveToMyContent = () => {
    try {
      const title = `${state.case.court || 'Mana Murtii Aanaa Doobbaa'} — Murtii Yakkaa ${
        state.case.caseNo.trim() || 'Draft'
      }`;
      saveDocument({
        title,
        taskType: 'general',
        prompt: `Uunkaa Murtii Yakkaa (${state.charges.length} himannaa) — ${
          state.case.caseNo.trim() || 'Galmee Yakkaa'
        }`,
        outputLanguages: [currentLang === 'am' ? 'am' : currentLang === 'en' ? 'en' : 'om'],
        content: draftText,
        tags: ['Uunkaa Murtii Yakkaa', state.case.court || 'Mana Murtii Aanaa Doobbaa'],
        caseName: state.case.caseNo.trim() || undefined,
        docType: 'Judgment',
      });
      setSavedToLibrary(true);
      setTimeout(() => setSavedToLibrary(false), 2500);
      setFeedback({
        type: 'success',
        message: 'Sanadoota Kiyya (My Content) keessatti kuufameera.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Sanadoota Kiyyatti kuusuun hin milkoofne.',
      });
    }
  };

  const handleSaveLocalExplicit = () => {
    if (saveCriminalJudgmentLocal(state)) {
      setFeedback({
        type: 'success',
        message: 'Odeeffannoon uunkaa kanaa browser bilbila/kompiitara kana irratti kuufameera.',
      });
    } else {
      setFeedback({
        type: 'error',
        message: 'Browser irratti kuusuun hin milkoofne.',
      });
    }
  };

  const handleLoadLocalExplicit = () => {
    const loaded = loadCriminalJudgmentLocal();
    if (!loaded) {
      setFeedback({
        type: 'info',
        message: 'Odeeffannoon uunkaa yakkaa duraan kuufame hin argamne.',
      });
      return;
    }
    setState(loaded);
    setFeedback({
      type: 'success',
      message: 'Odeeffannoon uunkaa yakkaa kuufame banameera.',
    });
  };

  const handlePrint = () => {
    if (validation.errors.length > 0) {
      setFeedback({
        type: 'error',
        title: 'Maxxansuu murtii dhumaa dura hanqina kana furi:',
        message: `Hanqinoota ${validation.errors.length} guutamuu qaban:`,
        items: validation.errors,
      });
      return;
    }
    setFeedback(null);
    window.print();
  };

  const handleUploadPleadingFiles = async (files: File[], side: 'claim' | 'defence') => {
    if (!files || files.length === 0) return;
    const setBusy = side === 'claim' ? setIsReadingClaim : setIsReadingDefence;
    const setTarget = side === 'claim' ? setClaimText : setDefenceText;
    setBusy(true);
    try {
      const segments: string[] = [];
      for (const file of files) {
        const check = validatePleadingInputFile(file);
        if (!check.valid) {
          setFeedback({
            type: 'error',
            message: check.error || `Faayilli "${file.name}" hin deeggaramu.`,
          });
          continue;
        }
        const extracted = await extractDocumentPreservingLanguage(file, 'auto');
        const txt = (extracted.text || '').trim();
        if (!txt) {
          setFeedback({
            type: 'error',
            message:
              extracted.error ||
              `Faayila "${file.name}" keessaa barruun dubbifamu hin argamne.`,
          });
          continue;
        }
        segments.push(files.length > 1 ? `[Faayila: ${file.name}]\n${txt}` : txt);
      }
      if (segments.length > 0) {
        setTarget((prev) => {
          const joined = segments.join('\n\n');
          return prev.trim() ? `${prev.trim()}\n\n${joined}` : joined;
        });
        setFeedback({
          type: 'success',
          message:
            side === 'claim'
              ? 'Barruun faayila Himannaa dubbifameera.'
              : 'Barruun faayila Deebii dubbifameera.',
        });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Faayila dubbisuun hin milkoofne.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAutoFillCriminalCase = async () => {
    if (!claimText.trim() && !defenceText.trim()) {
      setFeedback({
        type: 'error',
        message:
          'Maaloo dura faayila (Word/Text/PDF/Suuraa) ykn barruu Himannaa ykn Deebii galchi.',
      });
      return;
    }
    setIsExtractingCase(true);
    setFeedback(null);
    try {
      const res = await extractCriminalJudgmentFromPleadings({
        claimText: claimText.trim(),
        defenceText: defenceText.trim(),
        outputLanguage,
      });
      const { nextState, populatedCount } = mergeExtractedCriminalJudgment(
        state,
        res.extracted,
        fillEmptyOnly
      );
      if (populatedCount === 0) {
        setFeedback({
          type: 'info',
          message:
            'Odeeffannoo haaraan dirreewwan keessa galu hin argamne (ykn hundi duraan guutamaniiru).',
        });
        return;
      }
      setState(nextState);
      setFeedback({
        type: 'success',
        title: `Odeeffannoon (${populatedCount}) himannaa/deebii irraa qindaa'eera`,
        message:
          'Hubachiisa: Seerri adeemsaa, mirkaneessi qaama yakkaa tokkoon tokkoonii, fi murtiin abbaa seeraatiin mirkanaa’uu qaba.',
        items: res.warnings,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message:
          err?.message ||
          'Himannaa fi deebii irraa odeeffannoo baasuun hin milkoofne. Internetii fi tajaajila ilaali.',
      });
    } finally {
      setIsExtractingCase(false);
    }
  };

  const handleSyncFromTab1 = () => {
    if (!basicFormSnapshot) return;
    const { nextState, copiedFields } = syncFromBasicJudgmentForm(state, basicFormSnapshot);
    if (copiedFields === 0) {
      setFeedback({
        type: 'info',
        message: 'Tab 1 irraa odeeffannoon haaraan hin argamne ykn dirreewwan duraan guutamaniiru.',
      });
      return;
    }
    setState(nextState);
    setFeedback({
      type: 'success',
      message: `Dirreewwan bu'uuraa ${copiedFields} Tab 1 irraa garagalfamaniiru.`,
    });
  };

  const handleLoadDoobbaaReference = () => {
    setState(createDoobbaaGuiltyPleaReferenceState());
    setFeedback({
      type: 'info',
      title: 'Fakkeenyi Hojii Doobbaa (GAA AD/83/2018 — Shaakala / Reference) Galmeeffameera',
      message:
        'Kun shaakala fi akkaataa guutinsa uunkaa agarsiisuuf qofa; maxxansuu dura seera adeemsaa, qaamolee yakkaa fi mirkaneessa abbaa seeraa ofii kee mirkaneessi.',
    });
  };

  return (
    <div className="space-y-5">
      {/* Legal & Privacy Notices (Preserved from Prototype) */}
      <div className="no-print space-y-3">
        <div className="rounded-2xl bg-amber-950/35 border border-amber-500/40 p-4 text-xs sm:text-sm text-amber-100 leading-relaxed flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-amber-300 block mb-0.5">
              Hubachiisa murteessaa — appiin murtii abbaa seeraa hin bakka bu’u.
            </strong>
            Appiin odeeffannoo qindeessa, barruu hojii (draft) uuma, shallaggii herregaa ni gargaara.
            Balleessummaa, qulqullummaa ragaa, seera hojiirra jiru fi adabbii dhumaa abbaa
            seeraatiin madaalamuu fi mirkanaa’uu qabu.
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 px-4 py-3 text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">Odeeffannoo dhimmaa:</strong> Odeeffannoon uunkaa kanaa
          ofumaan gara server ykn Firebase hin ergamu. Olkaa&apos;uuf{' '}
          <span className="text-amber-300 font-semibold">“Galmee JSON buufadhu”</span>,{' '}
          <span className="text-amber-300 font-semibold">“Murtii TXT buufadhu”</span>, ykn{' '}
          <span className="text-amber-300 font-semibold">“Sanadoota Kiyyatti Kuusi”</span>{' '}
          fayyadami.
        </div>
      </div>

      {/* Inline Feedback Banner (Replaces window.alert) */}
      {feedback && (
        <div
          role="alert"
          className={`no-print rounded-2xl border p-4 text-xs sm:text-sm flex items-start gap-3 ${
            feedback.type === 'error'
              ? 'bg-rose-950/80 border-rose-500/50 text-rose-100'
              : feedback.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-100'
              : 'bg-slate-900 border-amber-500/40 text-amber-100'
          }`}
        >
          {feedback.type === 'error' ? (
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            {feedback.title && <div className="font-black mb-1">{feedback.title}</div>}
            <div className="font-semibold">{feedback.message}</div>
            {feedback.items && feedback.items.length > 0 && (
              <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-rose-200">
                {feedback.items.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Cufi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="no-print flex flex-wrap items-center gap-2 bg-slate-900/90 border border-slate-800 p-3 rounded-2xl">
        <button
          type="button"
          onClick={handleAddCharge}
          className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>+ Himannaa / Lakkoofsa yakkaa dabaluu</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadTxt}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 text-amber-400" />
          <span>Murtii TXT buufadhu</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadJson}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <FileJson className="w-3.5 h-3.5 text-emerald-400" />
          <span>Galmee JSON buufadhu</span>
        </button>

        <button
          type="button"
          onClick={() => jsonFileInputRef.current?.click()}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 text-sky-400" />
          <span>JSON galchi</span>
        </button>
        <input
          ref={jsonFileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportJsonFile}
          className="hidden"
        />

        <button
          type="button"
          onClick={handleSaveToMyContent}
          className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          {savedToLibrary ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>{savedToLibrary ? 'Kuufameera' : 'Sanadoota Kiyyatti Kuusi'}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowIntakePanel((v) => !v)}
          className={`px-3.5 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
            showIntakePanel
              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
              : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Word / PDF / Suuraa Irraa Guuti</span>
        </button>

        {basicFormSnapshot && (
          <button
            type="button"
            onClick={handleSyncFromTab1}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
            <span>Tab 1 Irraa Fidi</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleLoadDoobbaaReference}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5 text-amber-400" />
          <span>Fakkeenya GAA AD/83/2018 (Reference)</span>
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Maxxansi / PDF</span>
        </button>
      </div>

      {/* Collapsible Word / Text / PDF / Image Intake Extractor Panel */}
      {showIntakePanel && (
        <section className="no-print rounded-3xl bg-gradient-to-br from-amber-950/30 via-slate-900 to-slate-950 border border-amber-500/40 p-4 sm:p-5 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-black text-amber-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Himannaa fi Deebii Yakkaa Irraa Uunkaa Ofumaan Qindeessi</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Faayila Word (.docx/.doc), Text (.txt), PDF (.pdf) ykn Suuraa (JPG/PNG) galchi.
                Appiin seera adeemsaa fi murtii ofumaan hin filatu — odeeffannoo galmee qofa adda
                baasa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIntakePanel(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Cufi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white">A. Himannaa Yakkaa (Charge)</span>
                <button
                  type="button"
                  disabled={isReadingClaim}
                  onClick={() => claimFileRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-amber-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {isReadingClaim ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3" />
                  )}
                  <span>Faayila Olkaa&apos;i</span>
                </button>
                <input
                  ref={claimFileRef}
                  type="file"
                  multiple
                  accept=".docx,.doc,.pdf,.txt,.md,image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={(e) => {
                    void handleUploadPleadingFiles(Array.from(e.target.files || []), 'claim');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
              <textarea
                rows={5}
                value={claimText}
                onChange={(e) => setClaimText(e.target.value)}
                placeholder="Barruu himannaa abbaa alangaa asitti paste godhi ykn faayila olkaa'i..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white">
                  B. Deebii / Jecha Himatamaa (Plea &amp; Defence)
                </span>
                <button
                  type="button"
                  disabled={isReadingDefence}
                  onClick={() => defenceFileRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-emerald-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {isReadingDefence ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3" />
                  )}
                  <span>Faayila Olkaa&apos;i</span>
                </button>
                <input
                  ref={defenceFileRef}
                  type="file"
                  multiple
                  accept=".docx,.doc,.pdf,.txt,.md,image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={(e) => {
                    void handleUploadPleadingFiles(Array.from(e.target.files || []), 'defence');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
              <textarea
                rows={5}
                value={defenceText}
                onChange={(e) => setDefenceText(e.target.value)}
                placeholder="Jecha amantaa/waakkii fi falmii himatamaa asitti paste godhi ykn faayila olkaa'i..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={fillEmptyOnly}
                onChange={(e) => setFillEmptyOnly(e.target.checked)}
                className="rounded border-slate-600"
              />
              <span>Dirreewwan duwwaa ta&apos;an qofa guuti (warra duraan guutaman hin tuqin)</span>
            </label>

            <button
              type="button"
              disabled={isExtractingCase || isReadingClaim || isReadingDefence}
              onClick={handleAutoFillCriminalCase}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-2 cursor-pointer shadow disabled:opacity-50"
            >
              {isExtractingCase ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {isExtractingCase
                  ? 'Odeeffannoo baasaa jira...'
                  : 'Uunkaa Yakkaa Ofumaan Qindeessi'}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Main Two-Column Grid */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Structured Multi-Charge Form */}
        <div className="lg:col-span-7 space-y-5">
          {/* SECTION 1: CASE DEMOGRAPHICS & PROCEDURE LAW */}
          <section className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950/60">
              <h2 className="text-sm sm:text-base font-black text-white">
                1. Odeeffannoo waliigalaa dhimmaa
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 border border-slate-700 text-slate-300">
                Dirreewwan bu&apos;uuraa
              </span>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={LABEL_CLASS}>
                  Lakkoofsa galmee <span className="text-rose-400">*</span>
                </label>
                <input
                  value={state.case.caseNo}
                  onChange={(e) => updateCaseField('caseNo', e.target.value)}
                  placeholder="Fkn. GAA AD/83/2018"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Guyyaa murtii</label>
                <input
                  value={state.case.judgmentDate}
                  onChange={(e) => updateCaseField('judgmentDate', e.target.value)}
                  placeholder="Fkn. 29/1/2018 E.C. / 2025-10-09 G.C."
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Mana murtii</label>
                <input
                  value={state.case.court}
                  onChange={(e) => updateCaseField('court', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Gosa dhimmaa</label>
                <input
                  value={state.case.caseType}
                  onChange={(e) => updateCaseField('caseType', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Abbaa alangaa / Waajjira</label>
                <input
                  value={state.case.prosecutor}
                  onChange={(e) => updateCaseField('prosecutor', e.target.value)}
                  placeholder="Maqaa abbaa alangaa / waajjira"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Himatamaa <span className="text-rose-400">*</span>
                </label>
                <input
                  value={state.case.accused}
                  onChange={(e) => updateCaseField('accused', e.target.value)}
                  placeholder="Maqaa guutuu himatamaa"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Abbaa seeraa <span className="text-rose-400">*</span>
                </label>
                <input
                  value={state.case.judge}
                  onChange={(e) => updateCaseField('judge', e.target.value)}
                  placeholder="Maqaa abbaa seeraa"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Barreessaa / Galmeessaa</label>
                <input
                  value={state.case.clerk}
                  onChange={(e) => updateCaseField('clerk', e.target.value)}
                  placeholder="Maqaa galmeessaa"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Guyyaa gochi himatame itti raawwatame</label>
                <input
                  value={state.case.offenceDate}
                  onChange={(e) => updateCaseField('offenceDate', e.target.value)}
                  placeholder="Fkn. 29/1/2018 E.C."
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Bakka gochi itti raawwatame</label>
                <input
                  value={state.case.offencePlace}
                  onChange={(e) => updateCaseField('offencePlace', e.target.value)}
                  placeholder="Godina, aanaa, ganda / bakka"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Umurii himatamaa</label>
                <input
                  value={state.case.accusedAge}
                  onChange={(e) => updateCaseField('accusedAge', e.target.value)}
                  placeholder="Fkn. 22"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Hojii himatamaa</label>
                <input
                  value={state.case.accusedProfession}
                  onChange={(e) => updateCaseField('accusedProfession', e.target.value)}
                  placeholder="Fkn. Konkolaachisaa mootaraa"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Teessoo himatamaa</label>
                <input
                  value={state.case.accusedAddress}
                  onChange={(e) => updateCaseField('accusedAddress', e.target.value)}
                  placeholder="Magaalaa / ganda"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Sadarkaa barnootaa</label>
                <input
                  value={state.case.accusedEducation}
                  onChange={(e) => updateCaseField('accusedEducation', e.target.value)}
                  placeholder="Fkn. Kutaa 8"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Haala maatii</label>
                <input
                  value={state.case.accusedFamilyStatus}
                  onChange={(e) => updateCaseField('accusedFamilyStatus', e.target.value)}
                  placeholder="Fkn. Hin fuune / ijoollee qaba"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Galii / mindaa (Birrii)</label>
                <input
                  value={state.case.accusedIncome}
                  onChange={(e) => updateCaseField('accusedIncome', e.target.value)}
                  placeholder="Hanga galii yoo galmee irratti jiraate"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Humna galii / qabeenya</label>
                <input
                  value={state.case.accusedMeans}
                  onChange={(e) => updateCaseField('accusedMeans', e.target.value)}
                  placeholder="Odeeffannoo ragaan deeggarame qofa"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Namoota itti gaafatamummaa qabu</label>
                <input
                  value={state.case.accusedDependents}
                  onChange={(e) => updateCaseField('accusedDependents', e.target.value)}
                  placeholder="Ijoollee / maatii ittiin jiraachisu"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Haala fayyaa</label>
                <input
                  value={state.case.accusedHealth}
                  onChange={(e) => updateCaseField('accusedHealth', e.target.value)}
                  placeholder="Ragaa fayyaa yoo jiraate"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  Seera adeemsa yakkaa dhimma kana irratti hojiirra oolu{' '}
                  <span className="text-rose-400">*</span>
                </label>
                <select
                  value={state.case.procedureLaw}
                  onChange={(e) => updateCaseField('procedureLaw', e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">— Seera hojiirra jiru mirkaneessiitii filadhu —</option>
                  {PROCEDURE_LAW_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className={HELP_CLASS}>
                  Guyyaa yakkaa fi seera hojii irra oole adda baasi. Lakk.1410/2018 E.C. irratti
                  guyyaa maxxansa Negarit Gazeta fi keewwata hojii irra oolmaa mirkaneessi;
                  filannoo kana ofumaan hin murteessine.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  Keewwata seera adeemsaa murtii keessatti fayyadamtu
                </label>
                <input
                  value={state.case.procedureArticles}
                  onChange={(e) => updateCaseField('procedureArticles', e.target.value)}
                  placeholder="Fkn. SDFY 1961 kwt. 132–135 (yoo dhimma kanaaf hojiirra ta'e qofa)"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  Yaada jalqabaa / mormii sadarkaa duraa fi murtii isaa
                </label>
                <textarea
                  rows={3}
                  value={state.case.preliminaryObjections}
                  onChange={(e) => updateCaseField('preliminaryObjections', e.target.value)}
                  placeholder="Mormii dhiyaate, bu'uura isaa, yaada gareewwanii fi murtii mana murtii..."
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  Dhimmoota murtii (issues) — tokko tokkoon sarara addaatiin
                </label>
                <textarea
                  rows={3}
                  value={state.case.issues}
                  onChange={(e) => updateCaseField('issues', e.target.value)}
                  placeholder={
                    '1. Himatamaan gocha itti himatame raawwateeraa?\n2. Goichi qaama yakkaa seerri tumee guutaa?\n3. Ragaan himannaa gahaa fi amanamaa dhaa?'
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>

          {/* SECTION 2: MULTI-CHARGE ENGINE */}
          <section className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950/60">
              <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <Gavel className="w-4 h-4 text-rose-400" />
                <span>2. Himannaa fi deebii himatamaa</span>
              </h2>
              <span className="text-xs font-bold text-slate-400">
                {state.charges.length} himannaa
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {state.charges.map((c, idx) => {
                const els = getChargeElements(c);
                const admission = c.plea === 'admitted';
                const admissionOk = isChargeAdmissionValid(c);
                const contested = isChargeContested(c);
                const calcFine = calculateChargeFineAmount(c);

                return (
                  <article
                    key={c.id}
                    className="rounded-2xl border border-slate-700/80 bg-slate-950/60 overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <strong className="text-sm text-white">Himannaa {idx + 1}</strong>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-amber-300 border border-slate-700">
                          Lakkoofsa {c.count || idx + 1}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={state.charges.length <= 1}
                        onClick={() => handleRemoveCharge(c.id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        Haqi
                      </button>
                    </div>

                    <div className="p-4 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS}>
                            Maqaa / gosa yakkaa <span className="text-rose-400">*</span>
                          </label>
                          <input
                            value={c.offenceName}
                            onChange={(e) =>
                              updateChargeField(c.id, 'offenceName', e.target.value)
                            }
                            placeholder="Fkn. Inshuraansii qaama sadaffaa malee konkolaachisuu"
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>Lakkoofsa himannaa</label>
                          <input
                            value={c.count}
                            onChange={(e) => updateChargeField(c.id, 'count', e.target.value)}
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            Seera / labsii himannaa irratti hundaa&apos;e{' '}
                            <span className="text-rose-400">*</span>
                          </label>
                          <input
                            value={c.lawName}
                            onChange={(e) => updateChargeField(c.id, 'lawName', e.target.value)}
                            placeholder="Fkn. Labsii lakk. ..."
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>Keewwata / keewwattoota</label>
                          <input
                            value={c.article}
                            onChange={(e) => updateChargeField(c.id, 'article', e.target.value)}
                            placeholder="Kwt. ..."
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={LABEL_CLASS}>
                            Himannaa akkuma garagalcha himannaa keessatti jirutti (verbatim)
                          </label>
                          <textarea
                            rows={3}
                            value={c.chargeVerbatim}
                            onChange={(e) =>
                              updateChargeField(c.id, 'chargeVerbatim', e.target.value)
                            }
                            placeholder="Himannaa jalqabaa akka jirutti galchi; jecha isaa hin jijjiirin."
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={LABEL_CLASS}>
                            Cuunfaa himannaa akkuma abbaa alangaa dhiheesseetti{' '}
                            <span className="text-rose-400">*</span>
                          </label>
                          <textarea
                            rows={3}
                            value={c.allegedFacts}
                            onChange={(e) =>
                              updateChargeField(c.id, 'allegedFacts', e.target.value)
                            }
                            placeholder="Guyyaa, sa'aatii, bakka, gocha, meeshaa, haala fi qaama yakkaa..."
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={LABEL_CLASS}>
                            Qaamolee yakkaa / elements — tokko tokkoon sarara addaatiin{' '}
                            <span className="text-rose-400">*</span>
                          </label>
                          <textarea
                            rows={3}
                            value={c.elements}
                            onChange={(e) => updateChargeField(c.id, 'elements', e.target.value)}
                            placeholder={
                              '1. Gocha seeraan dhorkame...\n2. Namni himatamaan gocha raawwachuu...\n3. Qaama sammuu / yaada seerri gaafatu...'
                            }
                            className={INPUT_CLASS}
                          />
                          <p className={HELP_CLASS}>
                            Qaama yakkaa seerri tumee hunda galchi. Haala gochaa qofa osoo hin taane,
                            elementii seeraa adda baasi.
                          </p>
                        </div>
                      </div>

                      {/* Plea Sub-section */}
                      <div className="pt-3 border-t border-dashed border-slate-700 space-y-3">
                        <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                          Deebii himatamaa (plea) — himannaa kanaaf addatti
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={LABEL_CLASS}>
                              Deebii himatamaa <span className="text-rose-400">*</span>
                            </label>
                            <select
                              value={c.plea}
                              onChange={(e) =>
                                updateChargeField(
                                  c.id,
                                  'plea',
                                  e.target.value as CriminalChargeItem['plea']
                                )
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="">— Filadhu —</option>
                              <option value="admitted">Guutumaan guutuutti amane</option>
                              <option value="denied">Himatannaa waakkate</option>
                              <option value="partial">
                                Gariin amane / mormii ykn hanbifannaa qaba
                              </option>
                              <option value="silent">Deebii hin kennine / cal&apos;ise</option>
                            </select>
                          </div>

                          <div>
                            <label className={LABEL_CLASS}>
                              Himatannoon afaan isaaf galeeraa?
                            </label>
                            <select
                              value={c.chargeExplained}
                              onChange={(e) =>
                                updateChargeField(
                                  c.id,
                                  'chargeExplained',
                                  e.target.value as CriminalChargeItem['chargeExplained']
                                )
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="">— Filadhu —</option>
                              <option value="yes">Eeyyee</option>
                              <option value="no">Lakki</option>
                            </select>
                          </div>

                          <div>
                            <label className={LABEL_CLASS}>
                              Afaan ittiin gaafame hubateeraa?
                            </label>
                            <select
                              value={c.languageUnderstood}
                              onChange={(e) =>
                                updateChargeField(
                                  c.id,
                                  'languageUnderstood',
                                  e.target.value as CriminalChargeItem['languageUnderstood']
                                )
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="">— Filadhu —</option>
                              <option value="yes">Eeyyee</option>
                              <option value="no">Lakki</option>
                            </select>
                          </div>

                          <div>
                            <label className={LABEL_CLASS}>
                              Hiikkaan barbaachiseeraa? Yoo eeyyee, eenyu?
                            </label>
                            <input
                              value={c.interpreter}
                              onChange={(e) =>
                                updateChargeField(c.id, 'interpreter', e.target.value)
                              }
                              placeholder="Hin barbaachisne / maqaa hiikaa"
                              className={INPUT_CLASS}
                            />
                          </div>

                          <div>
                            <label className={LABEL_CLASS}>
                              Amantaan bilisa fi fedhii isaatiin kennameeraa?
                            </label>
                            <select
                              value={c.voluntary}
                              onChange={(e) =>
                                updateChargeField(
                                  c.id,
                                  'voluntary',
                                  e.target.value as CriminalChargeItem['voluntary']
                                )
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="">— Filadhu —</option>
                              <option value="yes">Eeyyee</option>
                              <option value="no">Lakki</option>
                            </select>
                          </div>

                          <div>
                            <label className={LABEL_CLASS}>
                              Hanbifannaa / haal-duree malee amaneeraa?
                            </label>
                            <select
                              value={c.noReservation}
                              onChange={(e) =>
                                updateChargeField(
                                  c.id,
                                  'noReservation',
                                  e.target.value as CriminalChargeItem['noReservation']
                                )
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="">— Filadhu —</option>
                              <option value="yes">Eeyyee</option>
                              <option value="no">Lakki</option>
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className={LABEL_CLASS}>
                              Jechoota himatamaa akkuma inni jedhe (verbatim)
                            </label>
                            <textarea
                              rows={3}
                              value={c.pleaWords}
                              onChange={(e) =>
                                updateChargeField(c.id, 'pleaWords', e.target.value)
                              }
                              placeholder="Jecha himatamaa kallattiin galchi; hiika isaa jijjiiruun hin barbaachisu."
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>

                        {/* Per-element guilty plea verification */}
                        {admission && (
                          <div className="pt-3 border-t border-dashed border-slate-700 space-y-2.5">
                            <h4 className="text-xs font-bold text-emerald-300">
                              Mirkaneessa qaama yakkaa tokkoon tokkoonii
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Himatamaan qaama yakkaa hunda amane moo? Qaama tokko illee hin
                              amanne, morme, ykn ifa hin taane taanaan amantaa guutuu jechuun hin
                              danda&apos;amu.
                            </p>
                            {els.length === 0 ? (
                              <div className="rounded-xl bg-amber-950/40 border border-amber-500/40 p-2.5 text-xs text-amber-200 font-semibold">
                                Dura qaamolee yakkaa sarara adda addaatiin galchi.
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {els.map((el, j) => (
                                  <div
                                    key={j}
                                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                  >
                                    <div className="text-xs font-semibold text-slate-100">
                                      {j + 1}. {el}
                                    </div>
                                    <select
                                      value={c.elementAdmissions?.[j] || 'unknown'}
                                      onChange={(e) =>
                                        updateElementAdmission(
                                          c.id,
                                          j,
                                          e.target.value as ElementAdmissionStatus
                                        )
                                      }
                                      className="sm:w-48 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                                    >
                                      <option value="unknown">Hin mirkanoofne</option>
                                      <option value="yes">Amane</option>
                                      <option value="no">Hin amanne / morme</option>
                                    </select>
                                  </div>
                                ))}
                                <div
                                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                                    admissionOk
                                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                                      : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                                  }`}
                                >
                                  {admissionOk
                                    ? 'Sakatta’iinsi ulaagaa amantaa guutameera; abbaan seeraa murtee dhumaa ni mirkaneessa.'
                                    : 'Amantaan guutuu ta’uun hin mirkanoofne — ragaa fi madaallii qaama yakkaa armaan gadii guuti.'}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Contested / Incomplete Admission Evidence & Element Findings */}
                      {contested && (
                        <div className="pt-3 border-t border-dashed border-slate-700 space-y-3">
                          <h3 className="text-xs font-black uppercase tracking-wider text-sky-300">
                            Ragaa fi madaallii ragaa
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            Ragaan himannaa fi ittisaa tokko tokkoon galmaa&apos;uu qaba. Appiin
                            ragaa hin uumu; qabiyyee, amanamummaa fi ulfaatina isaa abbaa seeraa
                            qofatu madaala.
                          </p>

                          <div className="space-y-3">
                            {(c.evidence || []).map((ev, evIdx) => (
                              <div
                                key={ev.id}
                                className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3 space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <strong className="text-xs text-white">Ragaa {evIdx + 1}</strong>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveEvidence(c.id, ev.id)}
                                    className="px-2 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-[11px] font-bold cursor-pointer"
                                  >
                                    Haqi
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div>
                                    <label className={LABEL_CLASS}>Qaama dhiyeesse</label>
                                    <select
                                      value={ev.side}
                                      onChange={(e) =>
                                        handleUpdateEvidence(
                                          c.id,
                                          ev.id,
                                          'side',
                                          e.target.value as CriminalEvidenceItem['side']
                                        )
                                      }
                                      className={INPUT_CLASS}
                                    >
                                      <option value="prosecution">Himannaa</option>
                                      <option value="defence">Ittisa</option>
                                      <option value="court">Manni murtii</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className={LABEL_CLASS}>Gosa ragaa</label>
                                    <input
                                      value={ev.kind}
                                      onChange={(e) =>
                                        handleUpdateEvidence(c.id, ev.id, 'kind', e.target.value)
                                      }
                                      placeholder="Dhugaa-baatuu, sanada, suuraa..."
                                      className={INPUT_CLASS}
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className={LABEL_CLASS}>Madda / eenyu irraa?</label>
                                    <input
                                      value={ev.source}
                                      onChange={(e) =>
                                        handleUpdateEvidence(c.id, ev.id, 'source', e.target.value)
                                      }
                                      className={INPUT_CLASS}
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className={LABEL_CLASS}>
                                      Waan ragaan mirkaneessu / waliin walqabatu
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={ev.proves}
                                      onChange={(e) =>
                                        handleUpdateEvidence(c.id, ev.id, 'proves', e.target.value)
                                      }
                                      className={INPUT_CLASS}
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className={LABEL_CLASS}>
                                      Amanamummaa, faallaa, ittisa ykn xiinxala mana murtii
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={ev.assessment}
                                      onChange={(e) =>
                                        handleUpdateEvidence(
                                          c.id,
                                          ev.id,
                                          'assessment',
                                          e.target.value
                                        )
                                      }
                                      className={INPUT_CLASS}
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAddEvidence(c.id)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-sky-400" />
                            <span>+ Ragaa dabaluu</span>
                          </button>

                          <div className="pt-3 border-t border-dashed border-slate-700 space-y-2.5">
                            <h4 className="text-xs font-black text-white">
                              Murtii qaama yakkaa tokko tokko irratti
                            </h4>
                            {els.length === 0 ? (
                              <div className="rounded-xl bg-amber-950/40 border border-amber-500/40 p-2.5 text-xs text-amber-200 font-semibold">
                                Qaamolee yakkaa galchi; booda ragaa irratti madaallii galchi.
                              </div>
                            ) : (
                              els.map((el, j) => {
                                const f = c.findings?.[j] || {
                                  status: 'unresolved',
                                  reason: '',
                                };
                                return (
                                  <div
                                    key={j}
                                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2"
                                  >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                      <div className="text-xs font-semibold text-slate-100">
                                        {j + 1}. {el}
                                      </div>
                                      <select
                                        value={f.status}
                                        onChange={(e) =>
                                          updateElementFinding(c.id, j, 'status', e.target.value)
                                        }
                                        className="sm:w-52 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                                      >
                                        <option value="unresolved">Hin murtoofne</option>
                                        <option value="proved">Ragaan mirkanaa&apos;e</option>
                                        <option value="not-proved">Ragaan hin mirkaneessine</option>
                                      </select>
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={f.reason}
                                      onChange={(e) =>
                                        updateElementFinding(c.id, j, 'reason', e.target.value)
                                      }
                                      placeholder="Ragaa kam irratti hundaa'uun? Maaliif amantamaa / hin amantamne?"
                                      className={INPUT_CLASS}
                                    />
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}

                      {/* Judge Verdict (Never Auto-Selected) */}
                      <div className="pt-3 border-t border-dashed border-slate-700 space-y-3">
                        <h3 className="text-xs font-black uppercase tracking-wider text-rose-300">
                          Bu&apos;aa murtii abbaa seeraa (appiin hin filatu)
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={LABEL_CLASS}>Murtii</label>
                            <select
                              value={c.verdict}
                              onChange={(e) =>
                                updateChargeField(
                                  c.id,
                                  'verdict',
                                  e.target.value as CriminalChargeItem['verdict']
                                )
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="pending">Murtiin abbaa seeraa hin galchine</option>
                              <option value="guilty">Balleessaa dha</option>
                              <option value="not-guilty">Balleessaa miti / qulqullaa&apos;e</option>
                            </select>
                          </div>
                          <div>
                            <label className={LABEL_CLASS}>
                              Sababeeffannaa murtii kanaa <span className="text-rose-400">*</span>
                            </label>
                            <textarea
                              rows={3}
                              value={c.verdictReason}
                              onChange={(e) =>
                                updateChargeField(c.id, 'verdictReason', e.target.value)
                              }
                              placeholder="Sababii seeraa fi ragaa irratti hundaa'e..."
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Sentencing Calculator & Legal Caveat (Guilty Only) */}
                      {c.verdict === 'guilty' && (
                        <div className="pt-3 border-t border-dashed border-slate-700 space-y-3">
                          <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                            Adabbii — murtii balleessummaa booda qofa
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className={LABEL_CLASS}>Gosa adabbii</label>
                              <select
                                value={c.penaltyType}
                                onChange={(e) =>
                                  updateChargeField(
                                    c.id,
                                    'penaltyType',
                                    e.target.value as CriminalChargeItem['penaltyType']
                                  )
                                }
                                className={INPUT_CLASS}
                              >
                                <option value="">— Filadhu —</option>
                                <option value="fine">Adabbii maallaqaa</option>
                                <option value="prison">Hidhaa</option>
                                <option value="combined">Maallaqa + hidhaa</option>
                                <option value="other">Kan biraa</option>
                              </select>
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>
                                Keewwata adabbii / qajeelfama adabbii
                              </label>
                              <input
                                value={c.penaltyLaw}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'penaltyLaw', e.target.value)
                                }
                                placeholder="Seera, keewwata, qajeelfama fi maxxansa"
                                className={INPUT_CLASS}
                              />
                            </div>

                            <div>
                              <label className={LABEL_CLASS}>
                                Adabbii maallaqaa bu&apos;uuraa (Birrii)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={c.fineBase}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'fineBase', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>
                                Hir&apos;ina maallaqaa (Birrii)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={c.fineReduction}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'fineReduction', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>Dabalata maallaqaa (Birrii)</label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={c.fineIncrease}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'fineIncrease', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>
                                Daangaa gadi aanaa seeraan (Birrii)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={c.fineMin}
                                onChange={(e) => updateChargeField(c.id, 'fineMin', e.target.value)}
                                className={INPUT_CLASS}
                              />
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>
                                Daangaa ol&apos;aanaa seeraan (Birrii)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={c.fineMax}
                                onChange={(e) => updateChargeField(c.id, 'fineMax', e.target.value)}
                                className={INPUT_CLASS}
                              />
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>
                                Adabbii maallaqaa dhumaa (yoo murtaa&apos;e)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={c.fineFinal}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'fineFinal', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>Hidhaa (ji&apos;aan)</label>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={c.prisonMonths}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'prisonMonths', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>Adabbii biraa</label>
                              <input
                                value={c.otherPenalty}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'otherPenalty', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>

                            {calcFine !== null && (
                              <div className="sm:col-span-2 rounded-xl bg-slate-900 border border-amber-500/30 px-3 py-2 text-xs text-amber-200 font-mono">
                                Herrega: {formatCriminalMoney(c.fineBase)} -{' '}
                                {formatCriminalMoney(c.fineReduction)} +{' '}
                                {formatCriminalMoney(c.fineIncrease)} ={' '}
                                <strong>{formatCriminalMoney(calcFine)} Birrii</strong>
                              </div>
                            )}

                            <div className="sm:col-span-2">
                              <label className={LABEL_CLASS}>Sababoota adabbii salphisan</label>
                              <textarea
                                rows={2}
                                value={c.mitigatingFactors}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'mitigatingFactors', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className={LABEL_CLASS}>Sababoota adabbii cimsan</label>
                              <textarea
                                rows={2}
                                value={c.aggravatingFactors}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'aggravatingFactors', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className={LABEL_CLASS}>
                                Sababeeffannaa waliigalaa adabbii (galii, humna kaffaltii, hojii,
                                maatii, fayyaa, umurii)
                              </label>
                              <textarea
                                rows={3}
                                value={c.sentencingReason}
                                onChange={(e) =>
                                  updateChargeField(c.id, 'sentencingReason', e.target.value)
                                }
                                className={INPUT_CLASS}
                              />
                            </div>
                          </div>

                          <p className={HELP_CLASS}>
                            Herregni armaan gadii hojii herregaa qofa. Daangaa seeraa fi qajeelfama
                            hojii irra jiru abbaa seeraa mirkaneessuu qaba; appiin hir&apos;ina
                            adabbii seeraan hayyamame ofumaan hin murteessu. Hubachiisa: SY
                            kwt.82(1)(a) jechuun ‘kana dura hin adabamne’ qofa miti; amala gaarii
                            duraanii fi haala gochi itti raawwatame seerri ibse walitti qaba. SY
                            kwt.82(1)(e) irratti immoo qaama yakkaa hunda amanuu / yaada gaabbii
                            dhugaa ilaalama. Haala galmee fi seera hojiirra jiru mirkaneessi.
                          </p>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* SECTION 3: OVERALL REASONING & ORDERS */}
          <section className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/60">
              <h2 className="text-sm sm:text-base font-black text-white">
                3. Xiinxala waliigalaa fi ajaja
              </h2>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Yaada abbaa alangaa / gaaffii adabbii</label>
                <textarea
                  rows={3}
                  value={state.case.prosecutorSubmission}
                  onChange={(e) => updateCaseField('prosecutorSubmission', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Deebii ittisaa / falmii abukaattoo</label>
                <textarea
                  rows={3}
                  value={state.case.defenceSubmission}
                  onChange={(e) => updateCaseField('defenceSubmission', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  Xiinxala waliigalaa mana murtii / sababeeffannaa dabalataa
                </label>
                <textarea
                  rows={4}
                  value={state.case.overallReasoning}
                  onChange={(e) => updateCaseField('overallReasoning', e.target.value)}
                  placeholder="Ragaa wal bira qabuu, amanamummaa ragaa, wal faallaa, seera hojii irra oolu fi sababeeffannaa..."
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Ajaja raawwii murtii</label>
                <textarea
                  rows={3}
                  value={state.case.orders}
                  onChange={(e) => updateCaseField('orders', e.target.value)}
                  placeholder="Adabbii, waajjira raawwachiiftuu, galmee cufuu, ol'iyyannoo heeraan eeggamaachuu fi kan biroo..."
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Guyyaa mallattoo</label>
                <input
                  value={state.case.signatureDate}
                  onChange={(e) => updateCaseField('signatureDate', e.target.value)}
                  placeholder="Fkn. 29/1/2018 E.C."
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Maqaa abbaa seeraa mallatteessu</label>
                <input
                  value={state.case.signatureJudge}
                  onChange={(e) => updateCaseField('signatureJudge', e.target.value)}
                  placeholder="Maqaa abbaa seeraa"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: LIVE STICKY PREVIEW & VALIDATION */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <section className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950/60">
              <h2 className="text-sm sm:text-base font-black text-white">
                4. Bu&apos;aa barruu murtii
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                  state.reviewed
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {state.reviewed ? 'MIRKANEESSA GALMEE' : 'DRAFT'}
              </span>
            </div>

            <div className="p-4 space-y-3">
              {/* Validation Status */}
              <div
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold ${
                  validation.errors.length > 0 || validation.warnings.length > 0
                    ? 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                    : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                }`}
              >
                {validation.errors.length > 0
                  ? `DRAFT / HIN XUMURAMNE — ${validation.errors.length} hanqina; ${validation.warnings.length} akeekkachiisa.`
                  : validation.warnings.length > 0
                  ? `Mirkaneessa galmeeffame; garuu akeekkachiisa ${validation.warnings.length} qaba. Abbaa seeraan irra deebi’amee ilaalamuu qaba.`
                  : 'Ulaagaaleen dirreewwan uunkaa guutaman. Kun seeraan sirrii ta’uu murtii hin mirkaneessu.'}
              </div>

              {(validation.errors.length > 0 || validation.warnings.length > 0) && (
                <details className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 text-xs">
                  <summary className="cursor-pointer font-bold text-slate-300">
                    Tarree hanqina ({validation.errors.length}) fi akeekkachiisa (
                    {validation.warnings.length}) ilaali
                  </summary>
                  <div className="mt-2 space-y-2">
                    {validation.errors.length > 0 && (
                      <ul className="list-disc list-inside space-y-1 text-rose-300">
                        {validation.errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    )}
                    {validation.warnings.length > 0 && (
                      <ul className="list-disc list-inside space-y-1 text-amber-300">
                        {validation.warnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </details>
              )}

              {/* Live Document Preview */}
              <div
                aria-live="polite"
                className="min-h-[380px] max-h-[62vh] overflow-auto whitespace-pre-wrap font-serif text-xs sm:text-sm leading-relaxed p-4 rounded-xl bg-white text-slate-900 border border-slate-300 shadow-inner"
              >
                {draftText}
              </div>

              {/* Judicial Review Checkbox */}
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2.5">
                <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.reviewed}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, reviewed: e.target.checked }))
                    }
                    className="mt-0.5 rounded border-slate-600"
                  />
                  <span>
                    Abbaa seeraa / qaama aangoo qabuun barruun, ragaan, seerri hojiirra jiru,
                    murtiin fi adabbiin guutummaatti ilaalamee mirkanaa&apos;eera.
                  </span>
                </label>

                <div>
                  <label className={LABEL_CLASS}>Maqaa mirkaneessaa</label>
                  <input
                    value={state.reviewerName}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, reviewerName: e.target.value }))
                    }
                    placeholder="Maqaa abbaa seeraa"
                    className={INPUT_CLASS}
                  />
                </div>

                <p className={HELP_CLASS}>
                  Mallattoo kana filachuun murtii ofumaan hin raggaasisu; itti gaafatamummaa fi
                  mallattoo abbaa seeraa hin bakka bu&apos;u.
                </p>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Maxxansi/PDF fayyadamuun dura ragaa galmee jalqabaa fi seera ammaa wajjin walbira
                qabi. Faayiloonni buufaman odeeffannoo dhuunfaa fi iccitii galmee qabaachuu
                danda&apos;u.
              </p>

              {/* Explicit Local Save / Load / Reset Controls */}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveLocalExplicit}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Browser Irratti Kuusi</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadLocalExplicit}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Kuufame Bani</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-3 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Foormii Qulqulleessi</span>
                </button>
              </div>

              {confirmReset && (
                <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-100">
                  <span>Odeeffannoo foormii kanaa hunda haquu barbaaddaa?</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setState(createEmptyCriminalJudgmentState());
                        setConfirmReset(false);
                        setFeedback({
                          type: 'info',
                          message: 'Foormiin murtii yakkaa qulqullaa’eera.',
                        });
                      }}
                      className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                    >
                      Eeyyee
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1 rounded-lg bg-slate-800 text-slate-200 font-bold cursor-pointer"
                    >
                      Lakki
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>

      {/* Dedicated Print Container */}
      <div id="legal-print-container" className="hidden print:block bg-white text-slate-900 p-6">
        <pre className="whitespace-pre-wrap font-serif text-xs leading-relaxed text-slate-900">
          {draftText}
        </pre>
      </div>
    </div>
  );
};

export default CriminalJudgmentFormModule;
