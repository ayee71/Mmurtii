import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FilePlus2,
  FileText,
  FolderOpen,
  Gavel,
  Image as ImageIcon,
  Info,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Scale,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { generateLegalContent } from '../services/api';
import { extractDocumentPreservingLanguage } from '../services/documentExtractionService';
import { AiOutputLanguage, normalizeAiOutputLanguage } from '../shared/aiOutputLanguage';
import { getStoredAiOutputLanguage, saveDocument, saveRecentSearch } from '../services/storage';
import { AiOutputLanguageSelector } from '../components/AiOutputLanguageSelector';
import {
  buildJudgmentDraftPrompt,
  calculateFineTotals,
  compileStructuredJudgmentText,
  createEmptyJudgmentForm,
  deleteCustomSampleJudgment,
  DOOBBAA_DEFAULT_COURT_NAME,
  DOOBBAA_FORM_CODE,
  DOOBBAA_LEGAL_NOTICE_OM,
  getAllSampleJudgments,
  JudgmentCaseType,
  JudgmentFormData,
  loadJudgmentFormLocal,
  saveCustomSampleJudgment,
  saveJudgmentFormLocal,
  SampleJudgmentFormat,
} from '../services/uunkaaMurtiiService';

interface UunkaaMurtiiViewProps {
  currentLang: Language;
  defaultOutputLang?: AiOutputLanguage | string;
  onNavigateTab?: (tab: string) => void;
}

type UunkaaTab = 'case' | 'judgment' | 'fine' | 'ocr' | 'samples';

const CASE_TYPE_OPTIONS: JudgmentCaseType[] = [
  'Yakka',
  'Hariiroo Hawaasaa',
  'Lafa',
  'Kan biraa',
];

export const UunkaaMurtiiView: React.FC<UunkaaMurtiiViewProps> = ({
  currentLang,
  defaultOutputLang = 'om',
}) => {
  const [activeTab, setActiveTab] = useState<UunkaaTab>('case');
  const [form, setForm] = useState<JudgmentFormData>(() => {
    return loadJudgmentFormLocal() || createEmptyJudgmentForm();
  });
  const [editingCourtHeader, setEditingCourtHeader] = useState(false);

  // Sample Judgment Formats state
  const [samples, setSamples] = useState<SampleJudgmentFormat[]>(() => getAllSampleJudgments());
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(
    () => getAllSampleJudgments()[0]?.id || null
  );
  const [expandedSampleId, setExpandedSampleId] = useState<string | null>(null);
  const [confirmLoadSampleId, setConfirmLoadSampleId] = useState<string | null>(null);
  const [confirmDeleteSampleId, setConfirmDeleteSampleId] = useState<string | null>(null);

  // Add New Sample Form state
  const [showAddSampleForm, setShowAddSampleForm] = useState(false);
  const [newSampleTitle, setNewSampleTitle] = useState('');
  const [newSampleCaseType, setNewSampleCaseType] = useState<JudgmentCaseType>('Yakka');
  const [newSampleDesc, setNewSampleDesc] = useState('');
  const [newSampleText, setNewSampleText] = useState('');
  const [sampleError, setSampleError] = useState<string | null>(null);

  // Output / Judgment Generation state
  const [outputLanguage, setOutputLanguage] = useState<AiOutputLanguage>(() =>
    normalizeAiOutputLanguage(defaultOutputLang, getStoredAiOutputLanguage()).language
  );
  const [generatedOutput, setGeneratedOutput] = useState<string>('');
  const [outputKind, setOutputKind] = useState<'compiled' | 'ai_draft' | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [savedToMyContent, setSavedToMyContent] = useState(false);

  // OCR state
  const ocrFileInputRef = useRef<HTMLInputElement>(null);
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const [ocrStatus, setOcrStatus] = useState<string>('');
  const [isRunningOcr, setIsRunningOcr] = useState(false);

  // Inline Toast & Clear Confirmation (no window.alert / window.confirm)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [confirmClearForm, setConfirmClearForm] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (ocrPreviewUrl) URL.revokeObjectURL(ocrPreviewUrl);
    };
  }, [ocrPreviewUrl]);

  const fineSummary = useMemo(
    () => calculateFineTotals(form.baseFine, form.extraFine, form.deduction),
    [form.baseFine, form.extraFine, form.deduction]
  );

  const activeSample = useMemo(
    () => samples.find((s) => s.id === selectedSampleId) || null,
    [samples, selectedSampleId]
  );

  const compiledPreviewText = useMemo(() => compileStructuredJudgmentText(form), [form]);

  const updateField = <K extends keyof JudgmentFormData>(field: K, value: JudgmentFormData[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const hasUnsavedCaseContent = useMemo(() => {
    const keys: (keyof JudgmentFormData)[] = [
      'caseNo',
      'defendant',
      'prosecutor',
      'legalBasis',
      'claim',
      'defence',
      'issues',
      'evidence',
      'analysis',
      'decision',
    ];
    return keys.some((k) => String(form[k] || '').trim().length > 0);
  }, [form]);

  // --- Form Persistence Actions ---
  const handleSaveLocal = () => {
    const ok = saveJudgmentFormLocal(form);
    if (ok) {
      if (form.caseNo.trim() || form.defendant.trim()) {
        saveRecentSearch(
          `Uunkaa Murtii: ${form.caseNo.trim() || form.defendant.trim()}`,
          'documents',
          {
            itemType: 'document',
            documentId: `uunkaa_${form.caseNo.trim() || 'draft'}`,
            title: `${form.courtName || DOOBBAA_DEFAULT_COURT_NAME} — ${form.caseNo.trim() || form.caseType}`,
            tab: 'uunkaaMurtii',
          }
        );
      }
      showToast('Odeeffannoon browser kana keessatti kuufameera.', 'success');
    } else {
      showToast('Kuusuu hin dandeenye. Browser storage ilaali.', 'error');
    }
  };

  const handleLoadLocal = () => {
    const loaded = loadJudgmentFormLocal();
    if (!loaded) {
      showToast('Odeeffannoon kuufame hin jiru.', 'info');
      return;
    }
    setForm(loaded);
    showToast('Odeeffannoon kuufame banameera.', 'success');
  };

  const handleConfirmClear = () => {
    setForm(createEmptyJudgmentForm());
    setGeneratedOutput('');
    setOutputKind(null);
    setConfirmClearForm(false);
    showToast('Foormiin qulqullaa’eera.', 'info');
  };

  // --- Sample Judgment Formats Actions ---
  const handleCreateCustomSample = (e: React.FormEvent) => {
    e.preventDefault();
    setSampleError(null);
    try {
      const created = saveCustomSampleJudgment({
        title: newSampleTitle,
        caseType: newSampleCaseType,
        description: newSampleDesc,
        sampleJudgmentText: newSampleText,
        fields: {
          caseType: newSampleCaseType,
          legalBasis: form.legalBasis,
          claim: form.claim,
          defence: form.defence,
          issues: form.issues,
          evidence: form.evidence,
          analysis: form.analysis,
          decision: form.decision,
          fineBasis: form.fineBasis,
        },
      });
      setSamples(getAllSampleJudgments());
      setSelectedSampleId(created.id);
      setExpandedSampleId(created.id);
      setNewSampleTitle('');
      setNewSampleDesc('');
      setNewSampleText('');
      setShowAddSampleForm(false);
      showToast(`Fakkeenyi haaraan "${created.title}" dabalameera!`, 'success');
    } catch (err: any) {
      setSampleError(err?.message || 'Fakkeenya dabaluun hin milkoofne.');
    }
  };

  const handleSeedNewSampleFromCurrentForm = () => {
    setShowAddSampleForm(true);
    setNewSampleCaseType(form.caseType);
    if (!newSampleTitle.trim()) {
      setNewSampleTitle(
        form.caseNo.trim()
          ? `Fakkeenya Bifa Murtii (${form.caseNo.trim()})`
          : `Fakkeenya Bifa Murtii (${form.caseType})`
      );
    }
    setNewSampleText(generatedOutput.trim() || compiledPreviewText);
  };

  const applySampleToForm = (sample: SampleJudgmentFormat) => {
    setForm((prev) => ({
      ...prev,
      caseType: sample.caseType || prev.caseType,
      legalBasis: sample.fields.legalBasis ?? prev.legalBasis,
      claim: sample.fields.claim ?? prev.claim,
      defence: sample.fields.defence ?? prev.defence,
      issues: sample.fields.issues ?? prev.issues,
      evidence: sample.fields.evidence ?? prev.evidence,
      analysis: sample.fields.analysis ?? prev.analysis,
      decision: sample.fields.decision ?? prev.decision,
      fineBasis: sample.fields.fineBasis ?? prev.fineBasis,
    }));
    setSelectedSampleId(sample.id);
    setConfirmLoadSampleId(null);
    showToast(`Fakkeenyi "${sample.title}" gara foormiitti guutameera.`, 'success');
    setActiveTab('judgment');
  };

  const handleRequestLoadSample = (sample: SampleJudgmentFormat) => {
    if (hasUnsavedCaseContent) {
      setConfirmLoadSampleId(sample.id);
    } else {
      applySampleToForm(sample);
    }
  };

  const handleDeleteCustomSample = (id: string) => {
    const deleted = deleteCustomSampleJudgment(id);
    if (deleted) {
      const updated = getAllSampleJudgments();
      setSamples(updated);
      if (selectedSampleId === id) {
        setSelectedSampleId(updated[0]?.id || null);
      }
      setConfirmDeleteSampleId(null);
      showToast('Fakkeenyi dhuunfaa haqameera.', 'info');
    }
  };

  // --- Compile & AI Judgment Generation ---
  const handleCompileFromForm = () => {
    const compiled = compileStructuredJudgmentText(form);
    setGeneratedOutput(compiled);
    setOutputKind('compiled');
    setAiError(null);
    setActiveTab('samples');
    showToast('Waraqaan murtii foormii irraa qindaa’eera.', 'success');
  };

  const handleGenerateJudgmentDraftWithAi = async () => {
    setAiError(null);
    if (
      !form.claim.trim() &&
      !form.defence.trim() &&
      !form.evidence.trim() &&
      !form.legalBasis.trim() &&
      !form.issues.trim()
    ) {
      const msg =
        currentLang === 'am'
          ? 'እባክዎ መጀመሪያ የክሱን ዝርዝር፣ የመከላከያ መልስ ወይም ማስረጃ ያስገቡ።'
          : currentLang === 'en'
          ? 'Please enter case claim, defence, evidence, or legal basis before requesting an AI draft.'
          : "Maaloo dura cuunfaa himannaa, deebii himatamaa, ragaa ykn bu'uura seeraa galchi.";
      setAiError(msg);
      showToast(msg, 'error');
      return;
    }

    setIsGeneratingAi(true);
    try {
      const prompt = buildJudgmentDraftPrompt(form, activeSample, outputLanguage);
      const response = await generateLegalContent({
        prompt,
        taskType: 'general',
        outputLanguage,
        outputLanguages: [outputLanguage],
      });
      const text =
        response.separatedVersions?.[outputLanguage] ||
        response.content ||
        '';
      if (!text.trim()) {
        throw new Error('Deebiin AI duwwaa ta’ee dhufe.');
      }
      setGeneratedOutput(text.trim());
      setOutputKind('ai_draft');
      setActiveTab('samples');
      showToast("Wixineen murtii AI'n qophaa'eera. Abbaa seeraatiin mirkaneessi.", 'success');
    } catch (err: any) {
      const message =
        err?.message ||
        "Wixinee murtii AI'n qopheessuun hin milkoofne. Internetii ykn tajaajila server ilaali.";
      setAiError(message);
      showToast(message, 'error');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // --- OCR Handler using Real Backend Pipeline ---
  const handleSelectOcrFile = (file: File | null) => {
    if (ocrPreviewUrl) {
      URL.revokeObjectURL(ocrPreviewUrl);
      setOcrPreviewUrl(null);
    }
    setOcrFile(file);
    setOcrStatus('');
    if (file && file.type.startsWith('image/')) {
      setOcrPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleRunOcr = async () => {
    if (!ocrFile) {
      setOcrStatus('Dura suuraa ykn sanada filadhu.');
      return;
    }
    setIsRunningOcr(true);
    setOcrStatus('OCR qopheessaa... Barruu dubbisaa jira; yeroo fudhachuu danda’a...');
    try {
      const extracted = await extractDocumentPreservingLanguage(ocrFile, 'auto');
      if (!extracted.text || !extracted.text.trim()) {
        setOcrStatus('Barruun dubbifamu hin argamne. Qulqullina suuraa mirkaneessi.');
        return;
      }
      updateField('ocrText', extracted.text);
      setOcrStatus('Xumurame. Barruun argame sirreessii itti fayyadami (OCR machine-extracted).');
      showToast('Barruun OCR dubbifameera. Sirreeffama mirkaneessi.', 'success');
    } catch (err: any) {
      setOcrStatus(err?.message || 'OCR hin milkoofne. Internetii fi suuraa ilaali.');
    } finally {
      setIsRunningOcr(false);
    }
  };

  // --- Export / Save / Print ---
  const activePrintableText = generatedOutput.trim() || compiledPreviewText;

  const handleCopyOutput = async () => {
    try {
      await navigator.clipboard.writeText(activePrintableText);
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 2000);
      showToast('Waraqaan murtii garagalfameera.', 'success');
    } catch {
      showToast('Garagalchuun hin milkoofne.', 'error');
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([activePrintableText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeCase = (form.caseNo || 'uunkaa_murtii').replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `Uunkaa_Murtii_${safeCase}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSaveToMyContent = () => {
    try {
      const docTitle = `${form.courtName || DOOBBAA_DEFAULT_COURT_NAME} — Murtii ${
        form.caseNo.trim() || form.caseType
      }`;
      saveDocument({
        title: docTitle,
        taskType: 'general',
        prompt: `Uunkaa Murtii (${form.caseType}) — ${form.caseNo.trim() || 'Waraqaa hojii 03/2017'}`,
        outputLanguages: [outputLanguage],
        content: activePrintableText,
        tags: ['Uunkaa Murtii', form.caseType, form.courtName || DOOBBAA_DEFAULT_COURT_NAME],
        caseName: form.caseNo.trim() || undefined,
        docType: 'Judgment',
      });
      setSavedToMyContent(true);
      setTimeout(() => setSavedToMyContent(false), 2500);
      showToast('Sanadoota Kiyya (My Content) keessatti kuufameera.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Kuusuun hin milkoofne.', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-16 animate-folder-fade-in">
      {/* Inline Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-20 right-4 z-50 max-w-sm px-4 py-3 rounded-2xl border shadow-2xl flex items-center gap-2.5 text-xs font-bold ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
              : toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
              : 'bg-slate-900/95 border-amber-500/50 text-amber-200'
          }`}
        >
          <span>{toast.type === 'success' ? '✓' : toast.type === 'error' ? '⚠' : 'ℹ'}</span>
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Official Folder Header */}
      <header className="no-print rounded-3xl bg-gradient-to-br from-rose-950/50 via-slate-900 to-slate-950 border-b-4 border-rose-700 border border-slate-800 p-5 sm:p-7 shadow-xl text-center relative overflow-hidden">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-bold mb-3">
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Fooldara Haaraa • Uunkaa Murtii</span>
        </div>

        {editingCourtHeader ? (
          <div className="max-w-md mx-auto flex items-center gap-2 mb-2">
            <input
              type="text"
              value={form.courtName}
              onChange={(e) => updateField('courtName', e.target.value)}
              placeholder={DOOBBAA_DEFAULT_COURT_NAME}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/50 text-white text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="button"
              onClick={() => setEditingCourtHeader(false)}
              className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
            >
              OK
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
              {form.courtName || DOOBBAA_DEFAULT_COURT_NAME}
            </h1>
            <button
              type="button"
              onClick={() => setEditingCourtHeader(true)}
              title="Maqaa mana murtii gulaali"
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-300 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <p className="text-sm sm:text-base font-bold text-amber-300 mt-1">
          Uunkaa Murtii fi Shallaggii Adabbii
        </p>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          {form.formCode || DOOBBAA_FORM_CODE}
        </p>
      </header>

      {/* Legal Disclaimer Notice (Exact wording from Doobbaa HTML) */}
      <div className="no-print rounded-2xl bg-amber-950/35 border border-amber-500/40 p-4 text-xs sm:text-sm text-amber-100 leading-relaxed flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-amber-300">Hubachiisa seeraa:</strong>{' '}
          Uunkaan kun odeeffannoo galmeessuu, qindeessuu fi shallaggii herregaa qofaaf gargaara.
          Bu&apos;aan shallaggii murtii seeraa ofumaan hin murteessu. Bu&apos;uura seeraa, daangaa adabbii fi
          murtii dhumaa abbaa seeraatiin mirkanaa&apos;uu qabu.
        </div>
      </div>

      {/* Active Sample Format Banner */}
      <div className="no-print rounded-2xl bg-slate-900/90 border border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Bifa Murtii Fakkeenyaa Filatame (Format Reference)
            </div>
            <div className="text-xs font-bold text-white truncate">
              {activeSample ? activeSample.title : 'Hin filatamne (Caasaa idilee fayyadami)'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('samples');
              setShowAddSampleForm(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Fakkeenya Dabali</span>
          </button>
          <button
            type="button"
            onClick={handleCompileFromForm}
            className="px-3 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Gavel className="w-3.5 h-3.5" />
            <span>Murtii Qindeessi</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        className="no-print flex flex-wrap gap-2 bg-slate-900/90 border border-slate-800 p-2 rounded-2xl"
        role="tablist"
        aria-label="Uunkaa Murtii Sections"
      >
        {(
          [
            { id: 'case', label: '1. Odeeffannoo Dhimmaa', icon: FileText },
            { id: 'judgment', label: '2. Qabiyyee Murtii', icon: Gavel },
            { id: 'fine', label: '3. Shallaggii Adabbii', icon: Calculator },
            { id: 'ocr', label: '4. OCR / Suuraa', icon: ImageIcon },
            { id: 'samples', label: '5. Fakkeenya & Waraqaa Murtii', icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-rose-800 text-white border border-rose-500/60 shadow-md'
                  : 'bg-slate-950/70 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ODEEFFANNOO DHIMMAA */}
      {activeTab === 'case' && (
        <section className="no-print rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" />
              <span>1. Odeeffannoo dhimmaa</span>
            </h2>
            <span className="text-[11px] font-mono text-slate-400">Doobbaa • 03/2017</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Lakkoofsa galmee</span>
              <input
                type="text"
                value={form.caseNo}
                onChange={(e) => updateField('caseNo', e.target.value)}
                placeholder="Fkn. 00000/2017"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Guyyaa murtii</span>
              <input
                type="date"
                value={form.decisionDate}
                onChange={(e) => updateField('decisionDate', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Himata / Himatamaa</span>
              <input
                type="text"
                value={form.defendant}
                onChange={(e) => updateField('defendant', e.target.value)}
                placeholder="Maqaa guutuu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Himataa / Abbaa alangaa</span>
              <input
                type="text"
                value={form.prosecutor}
                onChange={(e) => updateField('prosecutor', e.target.value)}
                placeholder="Maqaa"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Abbaa seeraa</span>
              <input
                type="text"
                value={form.judge}
                onChange={(e) => updateField('judge', e.target.value)}
                placeholder="Maqaa abbaa seeraa"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Gosa dhimmaa</span>
              <select
                value={form.caseType}
                onChange={(e) => updateField('caseType', e.target.value as JudgmentCaseType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {CASE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
              <span>Seera / Labsii / Keewwata himatni irratti hundaa&apos;e</span>
              <textarea
                rows={3}
                value={form.legalBasis}
                onChange={(e) => updateField('legalBasis', e.target.value)}
                placeholder="Madda seeraa fi keewwata sirrii galchi"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>
          </div>
        </section>
      )}

      {/* TAB 2: QABIYYEE MURTII */}
      {activeTab === 'judgment' && (
        <section className="no-print rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Gavel className="w-5 h-5 text-amber-400" />
              <span>2. Qabiyyee murtii</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <AiOutputLanguageSelector
                currentLang={currentLang}
                value={outputLanguage}
                onChange={setOutputLanguage}
                variant="compact"
              />
              <button
                type="button"
                onClick={handleGenerateJudgmentDraftWithAi}
                disabled={isGeneratingAi}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
              >
                {isGeneratingAi ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Wixinee Murtii AI&apos;n Laadhu</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
              <span>Cuunfaa himannaa</span>
              <textarea
                rows={4}
                value={form.claim}
                onChange={(e) => updateField('claim', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
              <span>Deebii himatamaa</span>
              <textarea
                rows={4}
                value={form.defence}
                onChange={(e) => updateField('defence', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
              <span>Dhimmoota falmii / gaaffilee murtii</span>
              <textarea
                rows={3}
                value={form.issues}
                onChange={(e) => updateField('issues', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
              <span>Xiinxala ragaa fi madaallii isaa</span>
              <textarea
                rows={4}
                value={form.evidence}
                onChange={(e) => updateField('evidence', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
              <span>Xiinxala seeraa</span>
              <textarea
                rows={4}
                value={form.analysis}
                onChange={(e) => updateField('analysis', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
              <span>Murtii / Ajaja</span>
              <textarea
                rows={4}
                value={form.decision}
                onChange={(e) => updateField('decision', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Guyyaa mallattoo</span>
              <input
                type="date"
                value={form.signDate}
                onChange={(e) => updateField('signDate', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Maqaa barreessaa / galmeessaa</span>
              <input
                type="text"
                value={form.clerk}
                onChange={(e) => updateField('clerk', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </label>
          </div>
        </section>
      )}

      {/* TAB 3: SHALLAGGII ADABBII */}
      {activeTab === 'fine' && (
        <section className="no-print rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-amber-400" />
              <span>3. Shallaggii adabbii maallaqaa</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Keewwata seeraa fi hamma adabbii seeraan murtaa&apos;e ofumaan hin guutamu. Lakkoofsa sirrii
              galchi; sirni kun ida&apos;ama herregaa qofa shallaga.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
              <span>Bu&apos;uura seeraa adabbii</span>
              <textarea
                rows={3}
                value={form.fineBasis}
                onChange={(e) => updateField('fineBasis', e.target.value)}
                placeholder="Labsii / seera / keewwata / kutaa"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Adabbii bu&apos;uuraa (Birrii)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.baseFine}
                onChange={(e) => updateField('baseFine', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Adabbii dabalataa (Birrii)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.extraFine}
                onChange={(e) => updateField('extraFine', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Hir&apos;ina / kaffaltii duraan raawwatame (Birrii)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.deduction}
                onChange={(e) => updateField('deduction', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Sababa hir&apos;inaa</span>
              <textarea
                rows={2}
                value={form.deductionReason}
                onChange={(e) => updateField('deductionReason', e.target.value)}
                placeholder="Yoo jiraate ibsi"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-y"
              />
            </label>
          </div>

          <div
            aria-live="polite"
            className="rounded-2xl bg-rose-950/40 border border-rose-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div className="text-lg sm:text-2xl font-black text-white">
              Ida&apos;ama adabbii:{' '}
              <span className="text-amber-300 font-mono">{fineSummary.formattedTotal}</span> Birrii
            </div>
            <div className="text-xs text-slate-300 font-mono">
              ({fineSummary.base.toFixed(2)} + {fineSummary.extra.toFixed(2)} − {fineSummary.deduction.toFixed(2)})
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Foormulaan: adabbii bu&apos;uuraa + adabbii dabalataa − hir&apos;ina. Ida&apos;amni negative ta&apos;e zeeroo ta&apos;a.
          </p>
        </section>
      )}

      {/* TAB 4: OCR / SUURAA */}
      {activeTab === 'ocr' && (
        <section className="no-print rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-amber-400" />
              <span>4. Suuraa irraa barruu dubbisuu (OCR)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Suuraa ykn galmee suuraa qabu (PNG, JPG, PDF, DOCX, TXT) filadhu. OCR Afaan Oromoo irratti
              dogoggora qabaachuu waan danda&apos;uuf barruu argame sirreessi; ragaa jalqabaa bakka hin buusu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={ocrFileInputRef}
              type="file"
              accept="image/*,.pdf,.docx,.txt"
              onChange={(e) => handleSelectOcrFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => ocrFileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-amber-400" />
              <span>{ocrFile ? ocrFile.name : 'Suuraa / Galmee Filadhu'}</span>
            </button>
            <button
              type="button"
              onClick={handleRunOcr}
              disabled={isRunningOcr}
              className="px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-600 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              {isRunningOcr ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
              <span>Barruu dubbisi</span>
            </button>
            {ocrStatus && (
              <span aria-live="polite" className="text-xs text-amber-300 font-medium">
                {ocrStatus}
              </span>
            )}
          </div>

          {ocrPreviewUrl && (
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3 max-w-md">
              <img
                src={ocrPreviewUrl}
                alt="OCR Preview"
                className="max-h-56 w-auto rounded-lg object-contain mx-auto"
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              <span>Barruun OCR kun maashinaan dubbifame — abbaa seeraatiin sirreeffamuu qaba.</span>
            </div>
            <textarea
              rows={7}
              value={form.ocrText}
              onChange={(e) => updateField('ocrText', e.target.value)}
              placeholder="Barruun OCR asitti mul'ata; sirreessitee copy gochuu ykn gara foormiitti galchuu dandeessa."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-y"
            />
          </div>

          {form.ocrText.trim() && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  updateField('claim', form.claim ? `${form.claim}\n\n${form.ocrText}` : form.ocrText);
                  showToast('Gara Cuunfaa himannaatti dabalameera.', 'success');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                + Gara Cuunfaa himannaatti galchi
              </button>
              <button
                type="button"
                onClick={() => {
                  updateField('evidence', form.evidence ? `${form.evidence}\n\n${form.ocrText}` : form.ocrText);
                  showToast('Gara Xiinxala ragaatti dabalameera.', 'success');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                + Gara Xiinxala ragaatti galchi
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewSampleText(form.ocrText);
                  setShowAddSampleForm(true);
                  setActiveTab('samples');
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer"
              >
                + Akka Fakkeenya Bifa Murtii Haaraatti Dabali
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 5: FAKKEENYA MURTII & WARAQAA MURTII */}
      {activeTab === 'samples' && (
        <section className="space-y-6">
          {/* A. Fakkeenya Bifa Murtii (Add & Manage Sample Judgment Formats) */}
          <div className="no-print rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-amber-400" />
                  <span>5A. Fakkeenya Bifa Murtii Itti Laatamu (Sample Judgment Formats)</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Bifa murtii itti laatamuu qabu fakkeenyaaf ilaali, filadhu, ykn fakkeenya haaraa ofii keetii dabali.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSeedNewSampleFromCurrentForm}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Foormii Ammaa Akka Fakkeenyaatti Kuusi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddSampleForm((v) => !v)}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddSampleForm ? 'Cufi' : 'Fakkeenya Haaraa Dabali'}</span>
                </button>
              </div>
            </div>

            {/* Add Custom Sample Form */}
            {showAddSampleForm && (
              <form
                onSubmit={handleCreateCustomSample}
                className="rounded-2xl bg-slate-950/90 border border-amber-500/40 p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-amber-300">
                    Fakkeenya Bifa Murtii Haaraa Dabali
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddSampleForm(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {sampleError && (
                  <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                    {sampleError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block text-xs font-bold text-slate-200 space-y-1">
                    <span>Maqaa fakkeenyaa *</span>
                    <input
                      type="text"
                      value={newSampleTitle}
                      onChange={(e) => setNewSampleTitle(e.target.value)}
                      placeholder="Fkn. Bifa Murtii Yakkaa Mana Murtii Doobbaa"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-bold text-slate-200 space-y-1">
                    <span>Gosa dhimmaa</span>
                    <select
                      value={newSampleCaseType}
                      onChange={(e) => setNewSampleCaseType(e.target.value as JudgmentCaseType)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-amber-400 focus:outline-none"
                    >
                      {CASE_TYPE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block text-xs font-bold text-slate-200 space-y-1">
                  <span>Ibsa gabaabaa (Optional)</span>
                  <input
                    type="text"
                    value={newSampleDesc}
                    onChange={(e) => setNewSampleDesc(e.target.value)}
                    placeholder="Yoomii fi akkamitti akka itti fayyadamamu ibsi"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1">
                  <span>Barruu fakkeenya bifa murtii *</span>
                  <textarea
                    rows={6}
                    value={newSampleText}
                    onChange={(e) => setNewSampleText(e.target.value)}
                    placeholder="Caasaa fi bifa murtii fakkeenyaaf itti fayyadamtu asitti barreessi ykn paste godhi..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:border-amber-400 focus:outline-none resize-y"
                  />
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddSampleForm(false)}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                  >
                    Haqi
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Fakkeenya Kuusi
                  </button>
                </div>
              </form>
            )}

            {/* Sample List */}
            <div className="grid grid-cols-1 gap-3">
              {samples.map((sample) => {
                const isSelectedRef = selectedSampleId === sample.id;
                const isExpanded = expandedSampleId === sample.id;
                const isConfirmLoad = confirmLoadSampleId === sample.id;
                const isConfirmDel = confirmDeleteSampleId === sample.id;

                return (
                  <div
                    key={sample.id}
                    className={`rounded-2xl border p-4 transition-all ${
                      isSelectedRef
                        ? 'bg-amber-950/20 border-amber-500/60'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-white">{sample.title}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-amber-300 border border-slate-700">
                            {sample.caseType}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              sample.isBuiltIn
                                ? 'bg-sky-950/50 text-sky-300 border-sky-500/40'
                                : 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40'
                            }`}
                          >
                            {sample.isBuiltIn ? 'Fakkeenya Caasaa Qofa' : 'Fakkeenya Dhuunfaa'}
                          </span>
                          {isSelectedRef && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                              ✓ Filatameera
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">{sample.description}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedSampleId(sample.id)}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer border ${
                            isSelectedRef
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-700'
                          }`}
                        >
                          {isSelectedRef ? 'Bifa Filatame' : 'Akka Bifa Murtii Filadhu'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestLoadSample(sample)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          Foormiitti Guuti
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedSampleId(isExpanded ? null : sample.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer"
                        >
                          {isExpanded ? 'Dhoksi' : 'Ilaali'}
                        </button>
                        {!sample.isBuiltIn && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSampleId(sample.id)}
                            className="p-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-500/40 text-rose-300 cursor-pointer"
                            title="Fakkeenya haqi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isConfirmLoad && (
                      <div className="mt-3 p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100">
                        <span>Odeeffannoon foormii keessa jiru bakka buufamuu ni danda&apos;a. Itti fufuu?</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => applySampleToForm(sample)}
                            className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold cursor-pointer"
                          >
                            Eeyyee, Guuti
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmLoadSampleId(null)}
                            className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 font-bold cursor-pointer"
                          >
                            Lakki
                          </button>
                        </div>
                      </div>
                    )}

                    {isConfirmDel && (
                      <div className="mt-3 p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-100">
                        <span>Fakkeenya kana haquu barbaaddaa?</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomSample(sample.id)}
                            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            Eeyyee, Haqi
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSampleId(null)}
                            className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 font-bold cursor-pointer"
                          >
                            Lakki
                          </button>
                        </div>
                      </div>
                    )}

                    {isExpanded && (
                      <pre className="mt-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap font-mono leading-relaxed max-h-80 overflow-y-auto">
                        {sample.sampleJudgmentText}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* B. Murtii Qophaa'e & Printable Sheet */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Scale className="w-5 h-5 text-amber-400" />
                  <span>5B. Waraqaa Murtii &amp; Wixinee Qophaa&apos;e</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Foormii guutame irraa murtii qindeessi ykn bifa fakkeenya filatameetiin wixinee AI argadhu.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AiOutputLanguageSelector
                  currentLang={currentLang}
                  value={outputLanguage}
                  onChange={setOutputLanguage}
                  variant="compact"
                />
                <button
                  type="button"
                  onClick={handleCompileFromForm}
                  className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Foormii Irraa Qindeessi</span>
                </button>
                <button
                  type="button"
                  onClick={handleGenerateJudgmentDraftWithAi}
                  disabled={isGeneratingAi}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  {isGeneratingAi ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Wixinee Murtii AI&apos;n Laadhu</span>
                </button>
              </div>
            </div>

            {aiError && (
              <div className="no-print p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                {aiError}
              </div>
            )}

            {outputKind === 'ai_draft' && (
              <div className="no-print p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>WIXINEE AI (Draft):</strong> Barruun kun gargaarsa AI&apos;tiin bifa fakkeenya
                  filatame irratti hundaa&apos;ee qophaa&apos;e. Murtii dhumaa ta&apos;uu isaa dura abbaa
                  seeraatiin keewwataa fi ragaan mirkanaa&apos;uu qaba.
                </span>
              </div>
            )}

            {/* Printable Legal Judgment Sheet */}
            <div
              id="legal-print-container"
              className="rounded-2xl bg-white text-slate-900 border border-slate-300 p-5 sm:p-8 shadow-inner space-y-4"
            >
              <div className="text-center border-b-2 border-slate-900 pb-3">
                <div className="text-lg sm:text-xl font-black uppercase tracking-wide">
                  {form.courtName || DOOBBAA_DEFAULT_COURT_NAME}
                </div>
                <div className="text-sm font-bold text-slate-700">
                  Uunkaa Murtii fi Shallaggii Adabbii
                </div>
                <div className="text-xs text-slate-600 font-mono">
                  {form.formCode || DOOBBAA_FORM_CODE}
                </div>
              </div>

              <textarea
                rows={18}
                value={generatedOutput ? generatedOutput : compiledPreviewText}
                onChange={(e) => {
                  setGeneratedOutput(e.target.value);
                  if (!outputKind) setOutputKind('compiled');
                }}
                aria-label="Waraqaa Murtii"
                className="w-full bg-transparent text-slate-900 text-xs sm:text-sm font-serif leading-relaxed border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-rose-700 resize-y"
              />
            </div>

            {/* Output Export Controls */}
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyOutput}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                {copiedOutput ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedOutput ? 'Garagalfameera' : 'Garagalchi'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Buusi (.txt)</span>
              </button>
              <button
                type="button"
                onClick={handleSaveToMyContent}
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                {savedToMyContent ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
                <span>{savedToMyContent ? 'Kuufameera' : 'Sanadoota Kiyyatti Kuusi'}</span>
              </button>
              {generatedOutput && (
                <button
                  type="button"
                  onClick={() => {
                    setGeneratedOutput('');
                    setOutputKind(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Gara Foormii Qindaa&apos;eetti Deebi&apos;i</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Hidden Printable Fallback when printing from tabs 1-4 */}
      {activeTab !== 'samples' && (
        <div id="legal-print-container" className="hidden print:block bg-white text-slate-900 p-6">
          <div className="text-center border-b-2 border-slate-900 pb-3 mb-4">
            <div className="text-xl font-black uppercase">{form.courtName || DOOBBAA_DEFAULT_COURT_NAME}</div>
            <div className="text-sm font-bold">Uunkaa Murtii fi Shallaggii Adabbii</div>
            <div className="text-xs font-mono">{form.formCode || DOOBBAA_FORM_CODE}</div>
          </div>
          <pre className="whitespace-pre-wrap font-serif text-xs leading-relaxed">
            {activePrintableText}
          </pre>
        </div>
      )}

      {/* Bottom Action Bar (Exact buttons from Doobbaa HTML, safe inline confirm) */}
      <div className="no-print rounded-3xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer shadow"
          >
            <Printer className="w-4 h-4" />
            <span>Maxxansi / PDF godhi</span>
          </button>

          <button
            type="button"
            onClick={handleSaveLocal}
            className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Odeeffannoo yeroo ammaa bilbila irratti kuusi</span>
          </button>

          <button
            type="button"
            onClick={handleLoadLocal}
            className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <FolderOpen className="w-4 h-4" />
            <span>Odeeffannoo kuufame bani</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearForm(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Foormii qulqulleessi</span>
          </button>
        </div>

        {confirmClearForm && (
          <div className="p-3 rounded-2xl bg-rose-950/60 border border-rose-500/50 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-100">
            <span>Odeeffannoo foormii kana keessaa hunda haquu barbaaddaa?</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                Eeyyee, Qulqulleessi
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearForm(false)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                Lakki
              </button>
            </div>
          </div>
        )}

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Kuusaan kun browser bilbila kana keessatti qofa. Browser ykn bilbila jijjiiruun odeeffannoon
          baduu danda&apos;a; galmee mana murtii bakka kuusaa ofiisaa hin bu&apos;u.
        </p>
      </div>
    </div>
  );
};

export default UunkaaMurtiiView;
