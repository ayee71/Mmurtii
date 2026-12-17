import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderOpen,
  Gavel,
  Image as ImageIcon,
  ImagePlus,
  Images,
  Info,
  ListChecks,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Scale,
  Sparkles,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { extractUunkaaCaseFromPleadings, generateLegalContent } from '../services/api';
import { extractDocumentPreservingLanguage } from '../services/documentExtractionService';
import { AiOutputLanguage, normalizeAiOutputLanguage } from '../shared/aiOutputLanguage';
import { getStoredAiOutputLanguage, saveDocument, saveRecentSearch } from '../services/storage';
import { AiOutputLanguageSelector } from '../components/AiOutputLanguageSelector';
import { CriminalJudgmentFormModule } from '../components/CriminalJudgmentFormModule';
import {
  buildAppJudgmentWorkflowSampleTxt,
  buildIssueAnalysisPrompt,
  buildJudgmentDraftPrompt,
  calculateCivilMonetaryTotals,
  calculateFineTotals,
  compileStructuredJudgmentText,
  createEmptyIssueItem,
  createEmptyJudgmentForm,
  deleteCustomSampleJudgment,
  DOOBBAA_DEFAULT_COURT_NAME,
  DOOBBAA_FORM_CODE,
  DOOBBAA_GUILTY_PLEA_SAMPLE_ID,
  DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT,
  DOOBBAA_LEGAL_NOTICE_OM,
  getAllSampleJudgments,
  getPopulatedIssues,
  inferJudgmentSampleMetadata,
  JudgmentCaseType,
  JudgmentDomainMode,
  JudgmentFormData,
  JudgmentImageAttachment,
  JudgmentIssueItem,
  loadJudgmentFormLocal,
  MAX_ATTACHED_EVIDENCE_IMAGES,
  mergeExtractedFieldsIntoForm,
  normalizeExtractedUunkaaFields,
  saveCustomSampleJudgment,
  saveJudgmentFormLocal,
  SampleJudgmentFormat,
  validatePleadingInputFile,
  validateSampleJudgmentFile,
} from '../services/uunkaaMurtiiService';

interface UunkaaMurtiiViewProps {
  currentLang: Language;
  defaultOutputLang?: AiOutputLanguage | string;
  onNavigateTab?: (tab: string) => void;
  onSendToOdiitii?: (payload: { text: string; sourceLabel?: string; caseNo?: string }) => void;
}

type UunkaaTab = 'case' | 'judgment' | 'fine' | 'ocr' | 'samples' | 'criminal_form';
type PrintSheetMode = 'a4' | 'text';

const CASE_TYPE_OPTIONS: JudgmentCaseType[] = [
  'Yakka',
  'Hariiroo Hawaasaa',
  'Lafa',
  'Kan biraa',
];

async function compressEvidenceImageToWhiteJpeg(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1100;
        let w = img.width || 800;
        let h = img.height || 600;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context hin argamne.'));
          return;
        }
        // Pure white background prevents transparent PNGs from rendering black in print/JPEG
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error(`Suuraa "${file.name}" dubbisuun hin milkoofne.`));
      img.src = String(ev.target?.result || '');
    };
    reader.onerror = () => reject(new Error(`Faayila suuraa "${file.name}" banuun hin danda'amne.`));
    reader.readAsDataURL(file);
  });
}

export const UunkaaMurtiiView: React.FC<UunkaaMurtiiViewProps> = ({
  currentLang,
  defaultOutputLang = 'om',
  onSendToOdiitii,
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
  const sampleFileInputRef = useRef<HTMLInputElement>(null);
  const [sampleCaseFilter, setSampleCaseFilter] = useState<JudgmentCaseType | 'ALL'>('ALL');
  const [showAddSampleForm, setShowAddSampleForm] = useState(false);
  const [newSampleTitle, setNewSampleTitle] = useState('');
  const [newSampleCaseType, setNewSampleCaseType] = useState<JudgmentCaseType>('Yakka');
  const [newSampleDesc, setNewSampleDesc] = useState('');
  const [newSampleText, setNewSampleText] = useState('');
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [isDraggingSampleFile, setIsDraggingSampleFile] = useState(false);
  const [isExtractingSampleFile, setIsExtractingSampleFile] = useState(false);
  const [sampleUploadMeta, setSampleUploadMeta] = useState<{
    fileName: string;
    fileType: string;
    fileSizeBytes: number;
    extractionMethod: string;
  } | null>(null);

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
  const [printSheetMode, setPrintSheetMode] = useState<PrintSheetMode>('a4');
  const [analyzingIssueId, setAnalyzingIssueId] = useState<string | null>(null);

  // Multi-image evidence gallery & pleading image auto-attach state
  const multiImageInputRef = useRef<HTMLInputElement>(null);
  const [isCompressingImages, setIsCompressingImages] = useState(false);
  const [attachPleadingImagesToGallery, setAttachPleadingImagesToGallery] = useState(true);

  // OCR state
  const ocrFileInputRef = useRef<HTMLInputElement>(null);
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const [ocrStatus, setOcrStatus] = useState<string>('');
  const [isRunningOcr, setIsRunningOcr] = useState(false);

  // Claim (Himannaa) & Defence (Deebii) Auto-Fill Upload state (Word / Text / PDF / Image)
  const claimFileInputRef = useRef<HTMLInputElement>(null);
  const defenceFileInputRef = useRef<HTMLInputElement>(null);
  const [claimSourceText, setClaimSourceText] = useState('');
  const [defenceSourceText, setDefenceSourceText] = useState('');
  const [claimUploadedFiles, setClaimUploadedFiles] = useState<
    { name: string; fileType: string; method: string }[]
  >([]);
  const [defenceUploadedFiles, setDefenceUploadedFiles] = useState<
    { name: string; fileType: string; method: string }[]
  >([]);
  const [isDraggingClaim, setIsDraggingClaim] = useState(false);
  const [isDraggingDefence, setIsDraggingDefence] = useState(false);
  const [isReadingClaimFile, setIsReadingClaimFile] = useState(false);
  const [isReadingDefenceFile, setIsReadingDefenceFile] = useState(false);
  const [isAutoFillingForm, setIsAutoFillingForm] = useState(false);
  const [autoFillEmptyOnly, setAutoFillEmptyOnly] = useState(false);
  const [pleadingError, setPleadingError] = useState<string | null>(null);
  const [autoFillResultInfo, setAutoFillResultInfo] = useState<{
    populatedFields: string[];
    warnings: string[];
  } | null>(null);

  // Inline Toast & Clear Confirmation (no window.alert / window.confirm)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [confirmClearForm, setConfirmClearForm] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didMountAutoSaveRef = useRef(false);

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

  // Live auto-save to localStorage (matches HTML app persistence while staying user-scoped)
  useEffect(() => {
    if (!didMountAutoSaveRef.current) {
      didMountAutoSaveRef.current = true;
      return;
    }
    saveJudgmentFormLocal(form);
  }, [form]);

  const fineSummary = useMemo(
    () => calculateFineTotals(form.baseFine, form.extraFine, form.deduction),
    [form.baseFine, form.extraFine, form.deduction]
  );

  const civilSummary = useMemo(
    () =>
      calculateCivilMonetaryTotals({
        principal: form.civPrincipal,
        interestRate: form.civInterestRate,
        interestMonths: form.civInterestMonths,
        damages: form.civDamages,
        courtFee: form.civCourtFee,
        legalCosts: form.civLegalCosts,
      }),
    [
      form.civPrincipal,
      form.civInterestRate,
      form.civInterestMonths,
      form.civDamages,
      form.civCourtFee,
      form.civLegalCosts,
    ]
  );

  const populatedIssues = useMemo(() => getPopulatedIssues(form.issueItems), [form.issueItems]);

  const activeSample = useMemo(
    () => samples.find((s) => s.id === selectedSampleId) || null,
    [samples, selectedSampleId]
  );

  const compiledPreviewText = useMemo(() => compileStructuredJudgmentText(form), [form]);

  const updateField = <K extends keyof JudgmentFormData>(field: K, value: JudgmentFormData[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSetDomainMode = (mode: JudgmentDomainMode) => {
    setForm((prev) => {
      const nextCaseType =
        mode === 'civil' && prev.caseType === 'Yakka'
          ? 'Hariiroo Hawaasaa'
          : mode === 'criminal' && prev.caseType === 'Hariiroo Hawaasaa'
          ? 'Yakka'
          : prev.caseType;
      return {
        ...prev,
        domainMode: mode,
        caseType: nextCaseType,
      };
    });
  };

  const handleJumpToA4Preview = () => {
    setPrintSheetMode('a4');
    setActiveTab('samples');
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
    return (
      keys.some((k) => String(form[k] || '').trim().length > 0) ||
      populatedIssues.length > 0 ||
      form.attachedImages.length > 0
    );
  }, [form, populatedIssues.length]);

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
  const filteredSamples = useMemo(() => {
    if (sampleCaseFilter === 'ALL') return samples;
    return samples.filter((s) => s.caseType === sampleCaseFilter);
  }, [samples, sampleCaseFilter]);

  const handleUploadSampleFile = async (file: File | null) => {
    if (!file) return;
    setSampleError(null);
    const validation = validateSampleJudgmentFile(file);
    if (!validation.valid) {
      setSampleError(validation.error || 'Faayiliin kun hin deeggaramu.');
      return;
    }

    setIsExtractingSampleFile(true);
    try {
      const extracted = await extractDocumentPreservingLanguage(file, 'auto');
      const extractedText = (extracted.text || '').trim();
      if (!extractedText) {
        setSampleError(
          extracted.error ||
            `Faayila "${file.name}" keessaa barruun dubbifamu hin argamne. Yoo PDF suuraa ta'e, internetii fi OCR mirkaneessi ykn barruu isaa asitti paste godhi.`
        );
        return;
      }

      const inferred = inferJudgmentSampleMetadata(file.name, extractedText);
      if (!newSampleTitle.trim()) {
        setNewSampleTitle(inferred.suggestedTitle);
      }
      setNewSampleCaseType(inferred.suggestedCaseType);
      if (!newSampleDesc.trim()) {
        setNewSampleDesc(
          `Fakkeenya bifa murtii ${inferred.suggestedCaseType} faayila ${validation.fileType.toUpperCase()} (${file.name}) irraa fe'ame.`
        );
      }
      setNewSampleText(extractedText);
      setSampleUploadMeta({
        fileName: file.name,
        fileType: validation.fileType,
        fileSizeBytes: file.size,
        extractionMethod: extracted.extractionMethod,
      });
      showToast(
        `Faayilli "${file.name}" milkaa'inaan dubbifameera. Gulaalii "Fakkeenya Kuusi" tuqi.`,
        'success'
      );
    } catch (err: any) {
      setSampleError(
        err?.message ||
          `Faayila "${file.name}" dubbisuun hin milkoofne. Internetii ilaali ykn .docx / .txt fayyadami.`
      );
    } finally {
      setIsExtractingSampleFile(false);
    }
  };

  const handleCreateCustomSample = (e: React.FormEvent) => {
    e.preventDefault();
    setSampleError(null);
    try {
      const created = saveCustomSampleJudgment({
        title: newSampleTitle,
        caseType: newSampleCaseType,
        description: newSampleDesc,
        sampleJudgmentText: newSampleText,
        ...(sampleUploadMeta
          ? {
              sourceFileName: sampleUploadMeta.fileName,
              sourceFileType: sampleUploadMeta.fileType,
              sourceFileSizeBytes: sampleUploadMeta.fileSizeBytes,
              extractionMethod: sampleUploadMeta.extractionMethod,
            }
          : {}),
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
      setSampleUploadMeta(null);
      setShowAddSampleForm(false);
      showToast(`Fakkeenyi haaraan "${created.title}" dabalameera!`, 'success');
    } catch (err: any) {
      setSampleError(err?.message || 'Fakkeenya dabaluun hin milkoofne.');
    }
  };

  const handleSeedNewSampleFromCurrentForm = () => {
    setShowAddSampleForm(true);
    setSampleUploadMeta(null);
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
      domainMode: sample.fields.domainMode ?? prev.domainMode,
      caseType: sample.caseType || prev.caseType,
      caseNo: sample.fields.caseNo ?? prev.caseNo,
      judge: sample.fields.judge ?? prev.judge,
      prosecutor: sample.fields.prosecutor ?? prev.prosecutor,
      defendant: sample.fields.defendant ?? prev.defendant,
      legalBasis: sample.fields.legalBasis ?? prev.legalBasis,
      claim: sample.fields.claim ?? prev.claim,
      defence: sample.fields.defence ?? prev.defence,
      issues: sample.fields.issues ?? prev.issues,
      evidence: sample.fields.evidence ?? prev.evidence,
      analysis: sample.fields.analysis ?? prev.analysis,
      decision: sample.fields.decision ?? prev.decision,
      fineBasis: sample.fields.fineBasis ?? prev.fineBasis,
      crimAggravating: sample.fields.crimAggravating ?? prev.crimAggravating,
      crimMitigating: sample.fields.crimMitigating ?? prev.crimMitigating,
      crimSentenceResultText: sample.fields.crimSentenceResultText ?? prev.crimSentenceResultText,
      baseFine: sample.fields.baseFine ?? prev.baseFine,
      extraFine: sample.fields.extraFine ?? prev.extraFine,
      deduction: sample.fields.deduction ?? prev.deduction,
      deductionReason: sample.fields.deductionReason ?? prev.deductionReason,
    }));
    setSelectedSampleId(sample.id);
    setConfirmLoadSampleId(null);
    showToast(`Fakkeenyi "${sample.title}" gara foormiitti guutameera.`, 'success');
    setActiveTab('judgment');
  };

  const handleUseSampleVerbatim = (sample: SampleJudgmentFormat) => {
    setSelectedSampleId(sample.id);
    setGeneratedOutput(sample.sampleJudgmentText);
    setOutputKind('compiled');
    setAiError(null);
    setPrintSheetMode('text');
    setActiveTab('samples');
    showToast(
      `"${sample.title}" akkuma jiruutti osoo hin hanbisin fi hin jijjiirin waraqaa murtii irratti galmeeffameera.`,
      'success'
    );
  };

  const handleOpenDoobbaaGuiltyPleaVerbatim = () => {
    const guiltyPleaSample =
      samples.find((s) => s.id === DOOBBAA_GUILTY_PLEA_SAMPLE_ID) || samples[0];
    if (guiltyPleaSample) {
      handleUseSampleVerbatim(guiltyPleaSample);
    }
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

  // --- Structured Issues (Bitaa & Mirgaa) Handlers ---
  const handleAddIssueItem = () => {
    setForm((prev) => ({
      ...prev,
      issueItems: [...(prev.issueItems || []), createEmptyIssueItem()],
    }));
  };

  const handleUpdateIssueField = (
    issueId: string,
    field: keyof Omit<JudgmentIssueItem, 'id'>,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      issueItems: (prev.issueItems || []).map((it) =>
        it.id === issueId ? { ...it, [field]: value } : it
      ),
    }));
  };

  const handleRemoveIssueItem = (issueId: string) => {
    setForm((prev) => {
      const remaining = (prev.issueItems || []).filter((it) => it.id !== issueId);
      return {
        ...prev,
        issueItems: remaining.length > 0 ? remaining : [createEmptyIssueItem()],
      };
    });
  };

  const handleAnalyzeSingleIssueWithAi = async (issue: JudgmentIssueItem) => {
    if (!issue.question.trim() && !issue.leftWitness.trim() && !issue.rightWitness.trim()) {
      showToast(
        'Dura gaaffii ijoo ykn jecha ragootaa (Bitaa / Mirgaa) galchi.',
        'error'
      );
      return;
    }

    setAnalyzingIssueId(issue.id);
    try {
      const prompt = buildIssueAnalysisPrompt(issue, form, outputLanguage);
      const response = await generateLegalContent({
        prompt,
        taskType: 'general',
        outputLanguage,
        outputLanguages: [outputLanguage],
      });
      const text =
        response.separatedVersions?.[outputLanguage] || response.content || '';
      if (!text.trim()) {
        throw new Error('Deebiin AI duwwaa ta’ee dhufe.');
      }
      handleUpdateIssueField(issue.id, 'analysis', text.trim());
      showToast("Xiinxalli ijoo AI'n qophaa'eera; abbaa seeraatiin mirkaneessi.", 'success');
    } catch (err: any) {
      showToast(
        err?.message || "Xiinxala ijoo AI'n qopheessuun hin milkoofne. Internetii ilaali.",
        'error'
      );
    } finally {
      setAnalyzingIssueId(null);
    }
  };

  // --- Multi-Image Evidence Gallery Handlers (White Background Canvas) ---
  const handleAddEvidenceImages = async (files: File[]) => {
    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const currentCount = form.attachedImages.length;
    const remainingSlots = Math.max(0, MAX_ATTACHED_EVIDENCE_IMAGES - currentCount);
    if (remainingSlots <= 0) {
      showToast(
        `Suuraaleen hanga ${MAX_ATTACHED_EVIDENCE_IMAGES} qofatu eeyyamama. Kan hin barbaachisne haqi.`,
        'info'
      );
      return;
    }

    setIsCompressingImages(true);
    try {
      const toProcess = imageFiles.slice(0, remainingSlots);
      const newAttachments: JudgmentImageAttachment[] = [];

      for (const file of toProcess) {
        try {
          const dataUrl = await compressEvidenceImageToWhiteJpeg(file);
          newAttachments.push({
            id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            caption: file.name.replace(/\.[^/.]+$/, ''),
            dataUrl,
          });
        } catch {
          // Skip unreadable image file
        }
      }

      if (newAttachments.length > 0) {
        setForm((prev) => ({
          ...prev,
          attachedImages: [...prev.attachedImages, ...newAttachments].slice(
            0,
            MAX_ATTACHED_EVIDENCE_IMAGES
          ),
        }));
        showToast(
          `Suuraaleen ragaa ${newAttachments.length} duuba adii qulqulluun dabalamaniiru.`,
          'success'
        );
      }
    } finally {
      setIsCompressingImages(false);
    }
  };

  const handleUpdateImageCaption = (imgId: string, caption: string) => {
    setForm((prev) => ({
      ...prev,
      attachedImages: prev.attachedImages.map((im) =>
        im.id === imgId ? { ...im, caption } : im
      ),
    }));
  };

  const handleRemoveAttachedImage = (imgId: string) => {
    setForm((prev) => ({
      ...prev,
      attachedImages: prev.attachedImages.filter((im) => im.id !== imgId),
    }));
  };

  const handleClearAttachedImages = () => {
    setForm((prev) => ({ ...prev, attachedImages: [] }));
    showToast('Suuraaleen ragaa hundi haqamaniiru.', 'info');
  };

  // --- Compile & AI Judgment Generation ---
  const handleCompileFromForm = () => {
    const compiled = compileStructuredJudgmentText(form);
    setGeneratedOutput(compiled);
    setOutputKind('compiled');
    setAiError(null);
    setPrintSheetMode('a4');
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
      !form.issues.trim() &&
      populatedIssues.length === 0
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
      setPrintSheetMode('text');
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
        setOcrStatus(
          extracted.error ||
            'Barruun dubbifamu hin argamne. Qulqullina suuraa mirkaneessi.'
        );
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

  // --- Claim (Himannaa) & Defence (Deebii) File Reading & Auto-Fill ---
  const handleUploadPleadingFiles = async (
    files: File[],
    side: 'claim' | 'defence'
  ) => {
    if (!files || files.length === 0) return;
    setPleadingError(null);

    const setBusy = side === 'claim' ? setIsReadingClaimFile : setIsReadingDefenceFile;
    const setText = side === 'claim' ? setClaimSourceText : setDefenceSourceText;
    const setMetaList = side === 'claim' ? setClaimUploadedFiles : setDefenceUploadedFiles;

    setBusy(true);
    try {
      const extractedSegments: string[] = [];
      const addedMeta: { name: string; fileType: string; method: string }[] = [];

      for (const file of files) {
        const validation = validatePleadingInputFile(file);
        if (!validation.valid) {
          setPleadingError(validation.error || `Faayilli "${file.name}" hin deeggaramu.`);
          continue;
        }
        const extracted = await extractDocumentPreservingLanguage(file, 'auto');
        const cleanText = (extracted.text || '').trim();
        if (!cleanText) {
          setPleadingError(
            extracted.error ||
              `Faayila "${file.name}" keessaa barruun dubbifamu hin argamne. Qulqullina suuraa/PDF mirkaneessi ykn barruu isaa paste godhi.`
          );
          continue;
        }
        extractedSegments.push(
          files.length > 1 ? `[Faayila: ${file.name}]\n${cleanText}` : cleanText
        );
        addedMeta.push({
          name: file.name,
          fileType: validation.fileType,
          method: extracted.extractionMethod,
        });
      }

      if (attachPleadingImagesToGallery) {
        const imgFiles = files.filter((f) => f.type.startsWith('image/'));
        if (imgFiles.length > 0) {
          await handleAddEvidenceImages(imgFiles);
        }
      }

      if (extractedSegments.length > 0) {
        setText((prev) => {
          const joined = extractedSegments.join('\n\n');
          return prev.trim() ? `${prev.trim()}\n\n${joined}` : joined;
        });
        setMetaList((prev) => [...prev, ...addedMeta]);
        showToast(
          side === 'claim'
            ? `Faayilli himannaa (${addedMeta.length}) dubbifameera.`
            : `Faayilli deebii (${addedMeta.length}) dubbifameera.`,
          'success'
        );
      }
    } catch (err: any) {
      setPleadingError(
        err?.message ||
          'Faayila dubbisuun hin milkoofne. Internetii ilaali ykn barruu asitti paste godhi.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyRawPleadingsToForm = () => {
    setPleadingError(null);
    if (!claimSourceText.trim() && !defenceSourceText.trim()) {
      setPleadingError('Dura faayila ykn barruu Himannaa ykn Deebii galchi.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      ...(claimSourceText.trim() ? { claim: claimSourceText.trim() } : {}),
      ...(defenceSourceText.trim() ? { defence: defenceSourceText.trim() } : {}),
    }));
    showToast('Barruun Himannaa fi Deebii gara Qabiyyee Murtii (Tab 2) tti galmeeffameera.', 'success');
  };

  const handleAutoFillFromPleadings = async () => {
    setPleadingError(null);
    setAutoFillResultInfo(null);

    if (!claimSourceText.trim() && !defenceSourceText.trim()) {
      const msg = 'Maaloo dura faayila (Word/Text/PDF/Suuraa) ykn barruu Himannaa ykn Deebii galchi.';
      setPleadingError(msg);
      showToast(msg, 'error');
      return;
    }

    setIsAutoFillingForm(true);
    try {
      const res = await extractUunkaaCaseFromPleadings({
        claimText: claimSourceText.trim(),
        defenceText: defenceSourceText.trim(),
        outputLanguage,
        sampleStyleText: activeSample?.sampleJudgmentText,
      });
      const normalized = normalizeExtractedUunkaaFields(res?.fields);
      const { nextForm, populatedKeys } = mergeExtractedFieldsIntoForm(
        form,
        normalized,
        autoFillEmptyOnly
      );

      if (populatedKeys.length === 0) {
        setPleadingError(
          'Odeeffannoo haaraan foormii keessa galu hin argamne (ykn bakkeewwan hundi duraan guutamaniiru).'
        );
        return;
      }

      const nextFormWithMode: JudgmentFormData =
        !autoFillEmptyOnly &&
        (normalized.caseType === 'Hariiroo Hawaasaa' || normalized.caseType === 'Lafa')
          ? { ...nextForm, domainMode: 'civil' }
          : !autoFillEmptyOnly && normalized.caseType === 'Yakka'
          ? { ...nextForm, domainMode: 'criminal' }
          : nextForm;

      setForm(nextFormWithMode);
      setAutoFillResultInfo({
        populatedFields: populatedKeys.map(String),
        warnings: res?.warnings || [],
      });
      showToast(
        `Bakkeewwan Uunkaa Murtii ${populatedKeys.length} ofumaan guutamaniiru! Sirrummaa isaa mirkaneessi.`,
        'success'
      );
    } catch (err: any) {
      const msg =
        err?.message ||
        'Himannaa fi deebii irraa uunkaa ofumaan guutuun hin milkoofne. Internetii fi tajaajila server ilaali.';
      setPleadingError(msg);
      showToast(msg, 'error');
    } finally {
      setIsAutoFillingForm(false);
    }
  };

  // --- Export / Save / Print ---
  const activePrintableText = generatedOutput.length > 0 ? generatedOutput : compiledPreviewText;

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

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadTxt = () => {
    const safeCase = (form.caseNo || 'uunkaa_murtii').replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadTextFile(`Uunkaa_Murtii_${safeCase}.txt`, activePrintableText);
  };

  const handleDownloadWorkflowSampleTxt = () => {
    downloadTextFile(
      'Murtii_Bifa_SEERAAI_PRO_Doobbaa_GAA_AD_83_2018.txt',
      buildAppJudgmentWorkflowSampleTxt()
    );
    showToast('Fakkeenyi bifa murtii appichaa (.txt) buufameera.', 'success');
  };

  const handleDownloadSampleTxt = (sample: SampleJudgmentFormat) => {
    const safeName = sample.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadTextFile(`${safeName}.txt`, sample.sampleJudgmentText);
    showToast(`"${sample.title}" akka faayila .txt tti buufameera.`, 'success');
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
          {form.domainMode === 'civil'
            ? 'Uunkaa Murtii Dhimma Hariiroo Hawaasaa & Shallaggii Maallaqaa'
            : 'Uunkaa Murtii fi Shallaggii Adabbii'}
        </p>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          {form.formCode || DOOBBAA_FORM_CODE}
        </p>

        {/* Criminal vs Civil Domain Switcher (Unified from Uunkaa Murtii Template) */}
        <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-2xl bg-slate-950/90 border border-slate-700/80 shadow-inner">
          <button
            type="button"
            onClick={() => handleSetDomainMode('criminal')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
              form.domainMode === 'criminal'
                ? 'bg-rose-700 text-white shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Gavel className="w-3.5 h-3.5" />
            <span>Dhimma Yakkaa</span>
          </button>
          <button
            type="button"
            onClick={() => handleSetDomainMode('civil')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
              form.domainMode === 'civil'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Dhimma Hariiroo Hawaasaa</span>
          </button>
        </div>
      </header>

      {/* Legal Disclaimer Notice (Exact wording from Doobbaa HTML) */}
      {activeTab !== 'criminal_form' && (
        <div className="no-print rounded-2xl bg-amber-950/35 border border-amber-500/40 p-4 text-xs sm:text-sm text-amber-100 leading-relaxed flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-amber-300">Hubachiisa seeraa:</strong>{' '}
            Uunkaan kun odeeffannoo galmeessuu, qindeessuu fi shallaggii herregaa qofaaf gargaara.
            Bu&apos;aan shallaggii murtii seeraa ofumaan hin murteessu. Bu&apos;uura seeraa, daangaa adabbii fi
            murtii dhumaa abbaa seeraatiin mirkanaa&apos;uu qabu.
          </div>
        </div>
      )}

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
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenDoobbaaGuiltyPleaVerbatim}
            className="px-3 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Gavel className="w-3.5 h-3.5" />
            <span>Murtii Yakkaa Himannaa Amaname (Akka Jiruutti)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('samples');
              setShowAddSampleForm(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Fakkeenya Word/PDF Dabali</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadWorkflowSampleTxt}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Bifa Appii Buusi (.txt)</span>
          </button>
          <button
            type="button"
            onClick={handleJumpToA4Preview}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Uunkaa Murtii (A4) Ilaali &amp; Maxxansi</span>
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
            { id: 'judgment', label: '2. Qabiyyee & Ijoo (Bitaa/Mirgaa)', icon: Gavel },
            {
              id: 'fine',
              label:
                form.domainMode === 'civil'
                  ? '3. Shallaggii Maallaqaa (Hariiroo)'
                  : '3. Shallaggii Adabbii',
              icon: Calculator,
            },
            {
              id: 'ocr',
              label: `4. OCR & Suuraalee (${form.attachedImages.length})`,
              icon: ImageIcon,
            },
            { id: 'samples', label: '5. Fakkeenya & Waraqaa Murtii (A4)', icon: BookOpen },
            {
              id: 'criminal_form',
              label: '6. Uunkaa Yakkaa Guutuu (Multi-Charge)',
              icon: FileCheck2,
            },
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
        <section className="no-print rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-6">
          {/* Auto-Fill Panel from Claim (Himannaa) & Defence (Deebii) in Word / Text / PDF / Image */}
          <div className="rounded-2xl bg-gradient-to-br from-amber-950/30 via-slate-950 to-slate-950 border border-amber-500/40 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-black text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Himannaa &amp; Deebii Irraa Uunkaa Ofumaan Guuti</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Faayila <strong>Word (.docx/.doc)</strong>, <strong>Text (.txt)</strong>, <strong>PDF (.pdf)</strong>, ykn{' '}
                  <strong>Suuraa (JPG/PNG)</strong> Himannaa fi Deebii olkaa&apos;i — sirnichi akkaataa Uunkaa Murtii Doobbaatiin ofumaan guuta.
                </p>
              </div>
              <AiOutputLanguageSelector
                currentLang={currentLang}
                value={outputLanguage}
                onChange={setOutputLanguage}
                variant="compact"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Himannaa (Claim / Charge) Dropzone & Text */}
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">
                    A. Himannaa / Iyyannoo (Claim)
                  </span>
                  {claimSourceText.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setClaimSourceText('');
                        setClaimUploadedFiles([]);
                      }}
                      className="text-[11px] font-bold text-slate-400 hover:text-rose-300 cursor-pointer"
                    >
                      Qulqulleessi
                    </button>
                  )}
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingClaim(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingClaim(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingClaim(false);
                    void handleUploadPleadingFiles(Array.from(e.dataTransfer.files || []), 'claim');
                  }}
                  className={`rounded-xl border-2 border-dashed p-3 text-center transition-all ${
                    isDraggingClaim
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-slate-700 bg-slate-950/70 hover:border-amber-500/50'
                  }`}
                >
                  <input
                    ref={claimFileInputRef}
                    type="file"
                    multiple
                    accept=".docx,.doc,.pdf,.txt,.md,image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    onChange={(e) => {
                      void handleUploadPleadingFiles(Array.from(e.target.files || []), 'claim');
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-left min-w-0">
                      {isReadingClaimFile ? (
                        <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                      ) : (
                        <UploadCloud className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      <span className="text-[11px] text-slate-300 truncate">
                        {isReadingClaimFile
                          ? 'Himannaa dubbisaa jira...'
                          : 'Word, Text, PDF ykn Suuraa Himannaa'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={isReadingClaimFile}
                      onClick={() => claimFileInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-[11px] font-black cursor-pointer shrink-0"
                    >
                      Faayila Filadhu
                    </button>
                  </div>
                </div>

                {claimUploadedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {claimUploadedFiles.map((f, idx) => (
                      <span
                        key={`${f.name}-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-500/40 text-[10px] text-emerald-200 font-mono"
                      >
                        <span className="uppercase font-bold">{f.fileType}</span>
                        <span className="truncate max-w-[140px]">{f.name}</span>
                      </span>
                    ))}
                  </div>
                )}

                <textarea
                  rows={4}
                  value={claimSourceText}
                  onChange={(e) => setClaimSourceText(e.target.value)}
                  placeholder="Barruun Himannaa faayila irraa bahe asitti mul'ata (ykn kallattiin paste godhi)..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-y"
                />
              </div>

              {/* Deebii Himatamaa (Defence / Reply) Dropzone & Text */}
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">
                    B. Deebii Himatamaa (Defence / Reply)
                  </span>
                  {defenceSourceText.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setDefenceSourceText('');
                        setDefenceUploadedFiles([]);
                      }}
                      className="text-[11px] font-bold text-slate-400 hover:text-rose-300 cursor-pointer"
                    >
                      Qulqulleessi
                    </button>
                  )}
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingDefence(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingDefence(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingDefence(false);
                    void handleUploadPleadingFiles(Array.from(e.dataTransfer.files || []), 'defence');
                  }}
                  className={`rounded-xl border-2 border-dashed p-3 text-center transition-all ${
                    isDraggingDefence
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-slate-700 bg-slate-950/70 hover:border-amber-500/50'
                  }`}
                >
                  <input
                    ref={defenceFileInputRef}
                    type="file"
                    multiple
                    accept=".docx,.doc,.pdf,.txt,.md,image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    onChange={(e) => {
                      void handleUploadPleadingFiles(Array.from(e.target.files || []), 'defence');
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-left min-w-0">
                      {isReadingDefenceFile ? (
                        <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                      ) : (
                        <UploadCloud className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      <span className="text-[11px] text-slate-300 truncate">
                        {isReadingDefenceFile
                          ? 'Deebii dubbisaa jira...'
                          : 'Word, Text, PDF ykn Suuraa Deebii'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={isReadingDefenceFile}
                      onClick={() => defenceFileInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-[11px] font-black cursor-pointer shrink-0"
                    >
                      Faayila Filadhu
                    </button>
                  </div>
                </div>

                {defenceUploadedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {defenceUploadedFiles.map((f, idx) => (
                      <span
                        key={`${f.name}-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-500/40 text-[10px] text-emerald-200 font-mono"
                      >
                        <span className="uppercase font-bold">{f.fileType}</span>
                        <span className="truncate max-w-[140px]">{f.name}</span>
                      </span>
                    ))}
                  </div>
                )}

                <textarea
                  rows={4}
                  value={defenceSourceText}
                  onChange={(e) => setDefenceSourceText(e.target.value)}
                  placeholder="Barruun Deebii himatamaa faayila irraa bahe asitti mul'ata (ykn kallattiin paste godhi)..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-y"
                />
              </div>
            </div>

            {pleadingError && (
              <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                {pleadingError}
              </div>
            )}

            {autoFillResultInfo && (
              <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Bakkeewwan {autoFillResultInfo.populatedFields.length} ofumaan guutamaniiru:{' '}
                    <span className="font-mono text-emerald-300">
                      {autoFillResultInfo.populatedFields.join(', ')}
                    </span>
                  </span>
                </div>
                {autoFillResultInfo.warnings.map((w, i) => (
                  <div key={i} className="text-[11px] text-amber-200/90">
                    • {w}
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-col gap-1.5">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoFillEmptyOnly}
                    onChange={(e) => setAutoFillEmptyOnly(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-950 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Bakkeewwan duwwaa ta&apos;an qofa guuti (kan duraan guutame hin jijjiirin)</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={attachPleadingImagesToGallery}
                    onChange={(e) => setAttachPleadingImagesToGallery(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500"
                  />
                  <span>Suuraalee ragaa fe&apos;aman gara Miiltoo Suuraalee A4 ttis dabali</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyRawPleadingsToForm}
                  disabled={!claimSourceText.trim() && !defenceSourceText.trim()}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Barruu Qofa Gara Foormiitti Galchi
                </button>
                <button
                  type="button"
                  onClick={handleAutoFillFromPleadings}
                  disabled={
                    isAutoFillingForm ||
                    isReadingClaimFile ||
                    isReadingDefenceFile ||
                    (!claimSourceText.trim() && !defenceSourceText.trim())
                  }
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer shadow"
                >
                  {isAutoFillingForm ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {isAutoFillingForm
                      ? 'Uunkaa Murtii Guutaa jira...'
                      : 'Himannaa & Deebii Irraa Uunkaa Ofumaan Guuti'}
                  </span>
                </button>
              </div>
            </div>
          </div>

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
              <span>{form.domainMode === 'civil' ? 'Himataa (Plaintiff)' : 'Himataa / Abbaa alangaa'}</span>
              <input
                type="text"
                value={form.prosecutor}
                onChange={(e) => updateField('prosecutor', e.target.value)}
                placeholder="Maqaa"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>{form.domainMode === 'civil' ? 'Himatamaa (Defendant)' : 'Himata / Himatamaa'}</span>
              <input
                type="text"
                value={form.defendant}
                onChange={(e) => updateField('defendant', e.target.value)}
                placeholder="Maqaa guutuu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-bold text-slate-200 space-y-1.5">
              <span>Abbaa / Abbootii seeraa</span>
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
                onChange={(e) => {
                  const val = e.target.value as JudgmentCaseType;
                  setForm((prev) => ({
                    ...prev,
                    caseType: val,
                    domainMode: val === 'Hariiroo Hawaasaa' || val === 'Lafa' ? 'civil' : val === 'Yakka' ? 'criminal' : prev.domainMode,
                  }));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {CASE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            {form.domainMode === 'civil' && (
              <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
                <span>Gosa Dhimma Hariiroo Hawaasaa (Civil Category)</span>
                <input
                  type="text"
                  value={form.civCategory}
                  onChange={(e) => updateField('civCategory', e.target.value)}
                  placeholder="Fkn. Falmii Waliigaltee fi Maallaqaa / Falmii Lafa fi Qabeenyaa"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
              </label>
            )}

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

      {/* TAB 2: QABIYYEE MURTII & IJOO QABAME (BITAA / MIRGAA) */}
      {activeTab === 'judgment' && (
        <section className="no-print space-y-5">
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-5">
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
                <span>Cuunfaa himannaa / Seenaa dhimmaa</span>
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
                <span>Dhimmoota falmii / gaaffilee murtii (Cuunfaa waliigalaa)</span>
                <textarea
                  rows={2}
                  value={form.issues}
                  onChange={(e) => updateField('issues', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none resize-y"
                />
              </label>

              <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
                <span>Xiinxala ragaa fi madaallii isaa</span>
                <textarea
                  rows={3}
                  value={form.evidence}
                  onChange={(e) => updateField('evidence', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none resize-y"
                />
              </label>

              <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-2">
                <span>Xiinxala seeraa waliigalaa</span>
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
                  rows={3}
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
          </div>

          {/* IJOO QABAME, JECHA RAGOOTAA (BITAA & MIRGAA) FI XIINXALA SEERAA */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-indigo-400" />
                  <span>Ijoo Qabame, Jecha Ragootaa (Bitaa &amp; Mirgaa) fi Xiinxala Seeraa</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tokkoon tokkoon ijoo dubbii jalatti jecha ragootaa himataa (bitaa) fi himatamaa (mirgaa) galmeessuun xiinxala seeraa taasisi.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddIssueItem}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Ijoo Dubbii Dabali</span>
              </button>
            </div>

            <div className="space-y-4">
              {form.issueItems.map((item, idx) => {
                const isAnalyzingThis = analyzingIssueId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-700/80 bg-slate-950/75 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-xs font-black">
                        Ijoo Qabame #{idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAnalyzeSingleIssueWithAi(item)}
                          disabled={isAnalyzingThis}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          {isAnalyzingThis ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>✨ Xiinxala Ijoo Qindeessi</span>
                        </button>
                        {form.issueItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveIssueItem(item.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-[11px] font-bold cursor-pointer"
                          >
                            Haqi
                          </button>
                        )}
                      </div>
                    </div>

                    <label className="block text-xs font-bold text-slate-200 space-y-1">
                      <span>Gaaffii / Ijoo Qabame:</span>
                      <input
                        type="text"
                        value={item.question}
                        onChange={(e) => handleUpdateIssueField(item.id, 'question', e.target.value)}
                        placeholder="Ijoo dubbii murtiif qabame barreessi..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                      />
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <label className="block text-xs font-bold text-sky-300 space-y-1">
                        <span>Jecha Ragootaa Himataa (Bitaa):</span>
                        <textarea
                          rows={3}
                          value={item.leftWitness}
                          onChange={(e) =>
                            handleUpdateIssueField(item.id, 'leftWitness', e.target.value)
                          }
                          placeholder="Ragoonni himataa (bitaa) maal jedhan?"
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-sky-500/40 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none resize-y"
                        />
                      </label>

                      <label className="block text-xs font-bold text-amber-300 space-y-1">
                        <span>Jecha Ragootaa Himatamaa (Mirgaa):</span>
                        <textarea
                          rows={3}
                          value={item.rightWitness}
                          onChange={(e) =>
                            handleUpdateIssueField(item.id, 'rightWitness', e.target.value)
                          }
                          placeholder="Ragoonni himatamaa (mirgaa) maal jedhan?"
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-amber-500/40 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-y"
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-bold text-emerald-300 space-y-1">
                      <span>Xiinxala Seeraa fi Madaallii Ragaa (Ijoo #{idx + 1}):</span>
                      <textarea
                        rows={3}
                        value={item.analysis}
                        onChange={(e) => handleUpdateIssueField(item.id, 'analysis', e.target.value)}
                        placeholder="Madaallii ragaa bitaa fi mirgaa fi keewwata seeraa barreessi..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-emerald-500/40 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none resize-y"
                      />
                    </label>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleJumpToA4Preview}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-2 cursor-pointer shadow"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Uunkaa Murtii (A4) Ilaali &amp; Maxxansi</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: SHALLAGGII ADABBII YKN MAALLAQAA */}
      {activeTab === 'fine' && (
        <section className="no-print rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-5">
          {form.domainMode === 'criminal' ? (
            <>
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-amber-400" />
                  <span>3. Shallaggii adabbii maallaqaa fi hidhaa</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Keewwata seeraa fi hamma adabbii seeraan murtaa&apos;e ofumaan hin guutamu. Lakkoofsa sirrii
                  galchi; sirni kun ida&apos;ama herregaa qofa shallaga.
                </p>
              </div>

              {/* Criminal Sentencing Record Fields from Doobbaa Template */}
              <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-300 uppercase tracking-wider">
                    Daangaa Hidhaa fi Nuusa Qajeelfama Adabbii (Abbaa Seeraatiin Kan Guutamu)
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Nuusa {form.crimQuarter}ffaa filatame
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {([1, 2, 3, 4] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => updateField('crimQuarter', q)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        form.crimQuarter === q
                          ? 'bg-rose-700 border-rose-400 text-white shadow'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      Nuusa {q}ffaa
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block text-xs font-bold text-slate-200 space-y-1">
                    <span>Hidhaa Xiqqaa (Ji&apos;a)</span>
                    <input
                      type="number"
                      min="0"
                      value={form.crimMinMonths}
                      onChange={(e) => updateField('crimMinMonths', e.target.value)}
                      placeholder="Fkn. 6"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-bold text-slate-200 space-y-1">
                    <span>Hidhaa Guddaa (Ji&apos;a)</span>
                    <input
                      type="number"
                      min="0"
                      value={form.crimMaxMonths}
                      onChange={(e) => updateField('crimMaxMonths', e.target.value)}
                      placeholder="Fkn. 36"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-bold text-slate-200 space-y-1">
                    <span>To&apos;annoo Duraa (Guyyaa)</span>
                    <input
                      type="number"
                      min="0"
                      value={form.crimCustodyDays}
                      onChange={(e) => updateField('crimCustodyDays', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="block text-xs font-bold text-slate-200 space-y-1">
                    <span>Sababoota Cimsan</span>
                    <input
                      type="text"
                      value={form.crimAggravating}
                      onChange={(e) => updateField('crimAggravating', e.target.value)}
                      placeholder="Sababoota cimsan seeraan mirkanaa'an..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-bold text-slate-200 space-y-1">
                    <span>Sababoota Salphisan</span>
                    <input
                      type="text"
                      value={form.crimMitigating}
                      onChange={(e) => updateField('crimMitigating', e.target.value)}
                      placeholder="Sababoota salphisan seeraan mirkanaa'an..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                  <label className="block text-xs font-bold text-slate-200 space-y-1">
                    <span>Adabbii Hidhaa Raawwatamu (Murtii Abbaa Seeraa)</span>
                    <input
                      type="text"
                      value={form.crimSentenceResultText}
                      onChange={(e) => updateField('crimSentenceResultText', e.target.value)}
                      placeholder="Fkn. Hidhaa salphaa ji'a 8 (to'annoo duraa erga hir'ifamee)"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.crimSuspended}
                        onChange={(e) => updateField('crimSuspended', e.target.checked)}
                        className="rounded border-slate-600 bg-slate-900 text-amber-500"
                      />
                      <span>Daangaa yeroon haa turu</span>
                    </label>
                    {form.crimSuspended && (
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={form.crimProbYears}
                        onChange={(e) => updateField('crimProbYears', e.target.value)}
                        aria-label="Waggaa daangaa yeroo"
                        className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    )}
                  </div>
                </div>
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
            </>
          ) : (
            <>
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-emerald-400" />
                  <span>3. Shallaggii Maallaqaa fi Baasii Dhimma Hariiroo Hawaasaa</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Maallaqa bu&apos;uuraa (Principal), dhala seeraa, beenyaa miidhaa, fi kaffaltii mana murtii galchi; gabatee A4 irratti sirriitti qindaa&apos;a.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="block text-xs font-bold text-slate-200 space-y-1.5">
                  <span>Maallaqa Bu&apos;uuraa / Principal (Birrii)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.civPrincipal}
                    onChange={(e) => updateField('civPrincipal', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1.5">
                  <span>Dhala Seeraa (% waggaatti)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.civInterestRate}
                    onChange={(e) => updateField('civInterestRate', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1.5">
                  <span>Baay&apos;ina Ji&apos;aa Dhalaaf</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.civInterestMonths}
                    onChange={(e) => updateField('civInterestMonths', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1.5">
                  <span>Beenyaa Miidhaa (Birrii)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.civDamages}
                    onChange={(e) => updateField('civDamages', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1.5">
                  <span>Kaffaltii Mana Murtii (Birrii)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.civCourtFee}
                    onChange={(e) => updateField('civCourtFee', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1.5">
                  <span>Baasii fi Kisaaraa Abukaatoo (Birrii)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.civLegalCosts}
                    onChange={(e) => updateField('civLegalCosts', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1.5">
                  <span>Gosa Murtii</span>
                  <input
                    type="text"
                    value={form.civVerdictType}
                    onChange={(e) => updateField('civVerdictType', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1.5">
                  <span>Baasii fi Kisaaraa Kan Kaffalu</span>
                  <input
                    type="text"
                    value={form.civCostBearer}
                    onChange={(e) => updateField('civCostBearer', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-200 space-y-1.5 md:col-span-3">
                  <span>Ajaja Raawwii (Execution Order)</span>
                  <textarea
                    rows={2}
                    value={form.civExecutionOrder}
                    onChange={(e) => updateField('civExecutionOrder', e.target.value)}
                    placeholder="Ajaja raawwii murtii..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-emerald-400 focus:outline-none resize-y"
                  />
                </label>
              </div>

              <div className="rounded-2xl bg-emerald-950/35 border border-emerald-500/40 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <span>Dhala Seeraa ({civilSummary.rate}% × ji&apos;a {civilSummary.months}): <strong className="text-white font-mono">{civilSummary.formattedInterest} Birrii</strong></span>
                  <span>Kaffaltii Mana Murtii fi Baasii: <strong className="text-white font-mono">{civilSummary.formattedCostsTotal} Birrii</strong></span>
                </div>
                <div className="text-lg sm:text-2xl font-black text-white flex flex-wrap items-center justify-between gap-2">
                  <span>Ida&apos;ama Waliigalaa Murtii:</span>
                  <span className="text-emerald-300 font-mono">{civilSummary.formattedGrandTotal} Birrii</span>
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleJumpToA4Preview}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-2 cursor-pointer shadow"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Uunkaa Murtii (A4) Ilaali &amp; Maxxansi</span>
            </button>
          </div>
        </section>
      )}

      {/* TAB 4: OCR / SUURAA & MULTI-IMAGE GALLERY */}
      {activeTab === 'ocr' && (
        <section className="no-print space-y-5">
          {/* Multi-Image Evidence Gallery (Suuraalee 2 fi sanaa ol, Duuba Adii Qulqulluun) */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Images className="w-5 h-5 text-sky-400" />
                  <span>4A. Suuraalee Ragaa fi Sanadootaa (Suuraa 2 fi Sanaa Ol)</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Suuraalee ragaa 2 fi sanaa ol filadhu; duuba adii qulqulluun (#ffffff) uunkaa murtii A4 irratti maxxanfamu.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={multiImageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const selected = Array.from(e.target.files || []);
                    void handleAddEvidenceImages(selected);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isCompressingImages}
                  onClick={() => multiImageInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
                >
                  {isCompressingImages ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>Suuraalee Dabali (+2 ykn ol)</span>
                </button>
                {form.attachedImages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAttachedImages}
                    className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Hunda Haqi
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 bg-slate-950/80 px-3.5 py-2.5 rounded-xl border border-slate-800">
              <span className="font-bold">
                Suuraaleen filataman: {form.attachedImages.length} / {MAX_ATTACHED_EVIDENCE_IMAGES}
              </span>
              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-200">
                <input
                  type="checkbox"
                  checked={form.includeImagesInA4}
                  onChange={(e) => updateField('includeImagesInA4', e.target.checked)}
                  className="rounded border-slate-600 bg-slate-900 text-sky-500"
                />
                <span>Suuraalee kana Uunkaa Murtii (A4) irratti dabali</span>
              </label>
            </div>

            {form.attachedImages.length === 0 ? (
              <div className="border-2 border-dashed border-slate-700 rounded-2xl p-6 text-center text-slate-400">
                <ImageIcon className="w-8 h-8 mx-auto mb-1.5 opacity-60" />
                <p className="text-xs font-bold text-slate-300">Suuraan ragaa hin dabalamne.</p>
                <p className="text-[11px] mt-0.5">
                  Suuraalee 2, 3, 4 ykn sanaa ol yeroo tokkotti filachuu dandeessa.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {form.attachedImages.map((img, idx) => (
                  <div
                    key={img.id}
                    className="border border-slate-700 rounded-2xl overflow-hidden bg-white flex flex-col shadow-sm"
                  >
                    <div className="relative bg-white h-40 flex items-center justify-center overflow-hidden border-b border-slate-200">
                      <img
                        src={img.dataUrl}
                        alt={img.caption || img.name}
                        className="w-full h-full object-contain bg-white"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/85 text-white text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachedImage(img.id)}
                        title="Haqi"
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow text-xs font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="p-2.5 space-y-1 bg-slate-100 text-slate-900">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Ibsa Suuraa (Caption):
                      </label>
                      <input
                        type="text"
                        value={img.caption}
                        onChange={(e) => handleUpdateImageCaption(img.id, e.target.value)}
                        placeholder="Fkn: Ragaa sanadaa / Kaartaa..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* OCR Text Extraction Card */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-amber-400" />
                <span>4B. Suuraa irraa barruu dubbisuu (OCR)</span>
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
              {ocrFile && ocrFile.type.startsWith('image/') && (
                <button
                  type="button"
                  onClick={() => void handleAddEvidenceImages([ocrFile])}
                  className="px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>Gara Miiltoo Suuraalee A4 Dabali</span>
                </button>
              )}
              {ocrStatus && (
                <span aria-live="polite" className="text-xs text-amber-300 font-medium">
                  {ocrStatus}
                </span>
              )}
            </div>

            {ocrPreviewUrl && (
              <div className="rounded-2xl border border-slate-800 bg-white p-3 max-w-md">
                <img
                  src={ocrPreviewUrl}
                  alt="OCR Preview"
                  className="max-h-56 w-auto rounded-lg object-contain mx-auto bg-white"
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
                    updateField('analysis', form.analysis ? `${form.analysis}\n\n${form.ocrText}` : form.ocrText);
                    showToast('Gara Xiinxala seeraatti dabalameera.', 'success');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  + Gara Xiinxala Seeraatti galchi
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
                {onSendToOdiitii && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendToOdiitii({
                        text: form.ocrText,
                        sourceLabel: 'OCR Uunkaa Murtii',
                        caseNo: form.caseNo.trim() || undefined,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Gara Odiitii Galmee Ergi</span>
                  </button>
                )}
              </div>
            )}
          </div>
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
                    Fakkeenya Bifa Murtii Haaraa Dabali (Word / PDF / Barruu)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddSampleForm(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Word (.docx/.doc) & PDF Upload Dropzone */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-slate-300 flex flex-wrap items-center justify-between gap-2">
                    <span>Faayila Word (.docx, .doc) ykn PDF (.pdf) fe&apos;i (Optional):</span>
                    <span className="text-[10px] font-mono text-slate-400">Max 25 MB • Yakkaa / Hariiroo Hawaasaa</span>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDraggingSampleFile(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDraggingSampleFile(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDraggingSampleFile(false);
                      const droppedFile = e.dataTransfer.files?.[0] || null;
                      void handleUploadSampleFile(droppedFile);
                    }}
                    className={`rounded-2xl border-2 border-dashed p-4 text-center transition-all ${
                      isDraggingSampleFile
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-slate-700 bg-slate-900/70 hover:border-amber-500/50'
                    }`}
                  >
                    <input
                      ref={sampleFileInputRef}
                      type="file"
                      accept=".docx,.doc,.pdf,.txt,.md,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        void handleUploadSampleFile(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      {isExtractingSampleFile ? (
                        <Loader2 className="w-6 h-6 text-amber-400 animate-spin shrink-0" />
                      ) : (
                        <UploadCloud className="w-6 h-6 text-amber-400 shrink-0" />
                      )}
                      <div className="text-left">
                        <p className="text-xs font-bold text-slate-200">
                          {isExtractingSampleFile
                            ? 'Faayila Word / PDF keessaa barruu baasaa jira...'
                            : 'Faayila Word (.docx/.doc) ykn PDF harkisii asitti gadi dhiisi'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Akkaataa murtiin yakkaa ykn hariiroo hawaasaa itti barraa&apos;u kallattiin gara fakkeenyaatti galcha.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isExtractingSampleFile}
                        onClick={() => sampleFileInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-black cursor-pointer shrink-0"
                      >
                        Word / PDF Filadhu
                      </button>
                    </div>
                  </div>

                  {sampleUploadMeta && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-[10px]">
                          {sampleUploadMeta.fileType}
                        </span>
                        <span className="truncate font-semibold">{sampleUploadMeta.fileName}</span>
                        <span className="text-[10px] text-emerald-300/80">
                          ({Math.max(1, Math.round(sampleUploadMeta.fileSizeBytes / 1024))} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSampleUploadMeta(null)}
                        className="text-emerald-300 hover:text-white cursor-pointer text-[11px] font-bold"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {sampleUploadMeta?.extractionMethod === 'server-ocr' && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-300">
                      <Info className="w-3.5 h-3.5 shrink-0" />
                      <span>Barruun kun maashinaan (PDF/OCR) baafame; osoo hin kuusin dura gadi fageenyaan sirreessi.</span>
                    </div>
                  )}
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
                    rows={8}
                    value={newSampleText}
                    onChange={(e) => setNewSampleText(e.target.value)}
                    placeholder="Faayila Word/PDF olkaa'i ykn caasaa fi bifa murtii fakkeenyaaf itti fayyadamtu asitti barreessi ykn paste godhi..."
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
                    disabled={isExtractingSampleFile}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Fakkeenya Kuusi
                  </button>
                </div>
              </form>
            )}

            {/* Case Type Filter Bar */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', ...CASE_TYPE_OPTIONS] as const).map((filterOpt) => {
                const isSelectedFilter = sampleCaseFilter === filterOpt;
                const count =
                  filterOpt === 'ALL'
                    ? samples.length
                    : samples.filter((s) => s.caseType === filterOpt).length;
                return (
                  <button
                    key={filterOpt}
                    type="button"
                    onClick={() => setSampleCaseFilter(filterOpt)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      isSelectedFilter
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {filterOpt === 'ALL' ? 'Hunda' : filterOpt} ({count})
                  </button>
                );
              })}
            </div>

            {/* Sample List */}
            <div className="grid grid-cols-1 gap-3">
              {filteredSamples.map((sample) => {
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
                          {sample.sourceFileType && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-indigo-950/70 text-indigo-300 border border-indigo-500/40">
                              {sample.sourceFileType}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              sample.id === DOOBBAA_GUILTY_PLEA_SAMPLE_ID
                                ? 'bg-rose-950/70 text-rose-200 border-rose-500/50'
                                : sample.isBuiltIn
                                ? 'bg-sky-950/50 text-sky-300 border-sky-500/40'
                                : 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40'
                            }`}
                          >
                            {sample.id === DOOBBAA_GUILTY_PLEA_SAMPLE_ID
                              ? 'Akka Jiruutti (Verbatim)'
                              : sample.isBuiltIn
                              ? 'Fakkeenya Caasaa Qofa'
                              : 'Fakkeenya Dhuunfaa'}
                          </span>
                          {isSelectedRef && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                              ✓ Filatameera
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">
                          {sample.description}
                          {sample.sourceFileName ? ` • Faayila: ${sample.sourceFileName}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleUseSampleVerbatim(sample)}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-[11px] font-black cursor-pointer shadow-sm"
                        >
                          Akka Jiruutti Fayyadami
                        </button>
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
                          onClick={() => handleDownloadSampleTxt(sample)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Buusi (.txt)</span>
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
              {filteredSamples.length === 0 && (
                <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800 text-center text-xs text-slate-400 space-y-2">
                  <p>Gosa dhimmaa &quot;{sampleCaseFilter}&quot; tiif fakkeenyi ammallee hin dabalamne.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setNewSampleCaseType(sampleCaseFilter === 'ALL' ? 'Yakka' : sampleCaseFilter);
                      setShowAddSampleForm(true);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold cursor-pointer"
                  >
                    + Faayila Word/PDF ykn Fakkeenya Dabali
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* B. Murtii Qophaa'e & A4 Printable Judgment Sheet */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Scale className="w-5 h-5 text-amber-400" />
                  <span>5B. Waraqaa Murtii &amp; Uunkaa Murtii (A4)</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Uunkaa A4 bifa Mana Murtii ilaali, maxxansi, ykn barruu / wixinee AI gulaali.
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

            {/* A4 Formatted View vs Editable Text / AI Draft View Switcher */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-slate-950/75 border border-slate-800 p-2 rounded-2xl">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrintSheetMode('a4')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    printSheetMode === 'a4'
                      ? 'bg-white text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Uunkaa Murtii A4 (Bifa Mana Murtii)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintSheetMode('text')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    printSheetMode === 'text'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Barruu Qindaa&apos;e / Wixinee AI (Editable)</span>
                </button>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  form.domainMode === 'civil'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                }`}
              >
                {form.domainMode === 'civil' ? 'Dhimma Hariiroo Hawaasaa' : 'Dhimma Yakkaa'}
              </span>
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

            {generatedOutput === DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT && (
              <div className="no-print p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Murtii Yakkaa Himannaa Amaname (Akka Jiruutti):</strong> Barruun kun osoo hin
                  hanbisin fi hin jijjiiramin akkuma jiruutti fe&apos;ameera; kallattiin maxxansuu,
                  garagalchuu, buusuu ykn gulaaluu dandeessa.
                </span>
              </div>
            )}

            {/* Printable Legal Judgment Sheet */}
            <div
              id="legal-print-container"
              className="rounded-2xl bg-white text-slate-900 border border-slate-300 p-5 sm:p-10 shadow-inner space-y-5 font-serif"
            >
              {/* Official Court A4 Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b-2 border-slate-900 pb-4">
                <div>
                  <div className="text-lg sm:text-xl font-black uppercase tracking-wide text-slate-900">
                    {form.courtName || DOOBBAA_DEFAULT_COURT_NAME}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-slate-700 font-sans">
                    {form.domainMode === 'civil'
                      ? 'Murtii Dhimma Hariiroo Hawaasaa'
                      : 'Uunkaa Murtii fi Shallaggii Adabbii'}
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    {form.formCode || DOOBBAA_FORM_CODE}
                  </div>
                </div>
                <div className="text-xs text-slate-700 sm:text-right font-sans space-y-0.5">
                  <div>
                    <strong>Lakk. Galmee:</strong> {form.caseNo.trim() || '—'}
                  </div>
                  <div>
                    <strong>Guyyaa Murtii:</strong> {form.decisionDate.trim() || '—'}
                  </div>
                  <div>
                    <strong>Gosa:</strong>{' '}
                    {form.domainMode === 'civil'
                      ? 'Dhimma Hariiroo Hawaasaa'
                      : 'Dhimma Yakkaa'}
                  </div>
                </div>
              </div>

              {printSheetMode === 'a4' ? (
                <div className="space-y-5 text-xs sm:text-sm leading-relaxed text-slate-900">
                  {/* Party & Statutory Summary Box */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-300 p-3.5 rounded-lg font-sans">
                    <div>
                      <strong>Abbaa / Abbootii Seeraa:</strong> {form.judge.trim() || '—'}
                    </div>
                    <div>
                      <strong>Gosa Dhimmaa:</strong>{' '}
                      {form.domainMode === 'civil'
                        ? form.civCategory.trim() || form.caseType
                        : form.caseType}
                    </div>
                    <div>
                      <strong>
                        {form.domainMode === 'civil' ? 'Himataa:' : 'Himataa / Abbaa Alangaa:'}
                      </strong>{' '}
                      {form.prosecutor.trim() || '—'}
                    </div>
                    <div>
                      <strong>Himatamaa:</strong> {form.defendant.trim() || '—'}
                    </div>
                    <div className="sm:col-span-2">
                      <strong>Keewwata Seeraa Bu&apos;uuraa:</strong> {form.legalBasis.trim() || '—'}
                    </div>
                  </div>

                  {/* 1. Seenaa Dhimmaa */}
                  <div>
                    <h4 className="font-bold uppercase text-xs tracking-wider border-b border-slate-400 pb-1 mb-2 font-sans">
                      1. Seenaa Dhimmaa, Himannaa fi Deebii
                    </h4>
                    <div className="space-y-2 text-justify">
                      <p className="whitespace-pre-wrap">
                        <strong>Himannaa / Iyyannoo:</strong> {form.claim.trim() || '—'}
                      </p>
                      <p className="whitespace-pre-wrap">
                        <strong>Deebii Himatamaa:</strong> {form.defence.trim() || '—'}
                      </p>
                    </div>
                  </div>

                  {/* Ijoo Qabame, Jecha Ragootaa (Bitaa & Mirgaa) fi Xiinxala Seeraa */}
                  {(populatedIssues.length > 0 || form.issues.trim() || form.evidence.trim()) && (
                    <div>
                      <h4 className="font-bold uppercase text-xs tracking-wider border-b border-slate-400 pb-1 mb-2 font-sans">
                        Ijoo Dubbii Qabame, Jecha Ragootaa (Bitaa fi Mirgaa) fi Xiinxala Seeraa
                      </h4>

                      {form.issues.trim() && (
                        <p className="text-xs mb-2 whitespace-pre-wrap">{form.issues.trim()}</p>
                      )}

                      {populatedIssues.map((it, idx) => (
                        <div
                          key={it.id}
                          className="border border-slate-300 rounded-lg p-3 mb-3 bg-slate-50/70 avoid-break-inside"
                        >
                          <p className="font-bold text-xs text-slate-900 mb-2">
                            Ijoo {idx + 1}ffaa: {it.question.trim() || '—'}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs mb-2">
                            <div className="bg-white border border-slate-200 rounded p-2.5">
                              <div className="font-bold text-[11px] text-blue-900 mb-1 font-sans">
                                Jecha Ragootaa Himataa (Bitaa):
                              </div>
                              <p className="whitespace-pre-wrap text-justify">
                                {it.leftWitness.trim() || 'Hin dhiyaanne'}
                              </p>
                            </div>
                            <div className="bg-white border border-slate-200 rounded p-2.5">
                              <div className="font-bold text-[11px] text-amber-900 mb-1 font-sans">
                                Jecha Ragootaa Himatamaa (Mirgaa):
                              </div>
                              <p className="whitespace-pre-wrap text-justify">
                                {it.rightWitness.trim() || 'Hin dhiyaanne'}
                              </p>
                            </div>
                          </div>
                          <div className="text-xs">
                            <strong>Xiinxala Seeraa Ijoo {idx + 1}ffaa:</strong>{' '}
                            <span className="whitespace-pre-wrap">{it.analysis.trim() || '—'}</span>
                          </div>
                        </div>
                      ))}

                      {form.evidence.trim() && (
                        <p className="text-xs whitespace-pre-wrap mt-2">
                          <strong>Madaallii Ragaa Waliigalaa:</strong> {form.evidence.trim()}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 2. Xiinxala Seeraa & Shallaggii */}
                  <div>
                    <h4 className="font-bold uppercase text-xs tracking-wider border-b border-slate-400 pb-1 mb-2 font-sans">
                      {form.domainMode === 'civil'
                        ? '2. Xiinxala Seeraa Waliigalaa'
                        : '2. Xiinxala Seeraa Waliigalaa fi Odeeffannoo Adabbii (03/2017)'}
                    </h4>
                    <p className="mb-3 text-justify whitespace-pre-wrap">
                      {form.analysis.trim() || '—'}
                    </p>

                    {form.domainMode === 'criminal' ? (
                      <ul className="list-disc pl-5 space-y-1 text-xs font-sans">
                        {(form.crimMinMonths.trim() || form.crimMaxMonths.trim()) && (
                          <li>
                            Daangaa Seeraa: Ji&apos;a {form.crimMinMonths.trim() || '?'} hanga Ji&apos;a{' '}
                            {form.crimMaxMonths.trim() || '?'} (Nuusa {form.crimQuarter}ffaa filatame).
                          </li>
                        )}
                        <li>
                          Sababoota Cimsan: {form.crimAggravating.trim() || 'Hin jiru'}.
                        </li>
                        <li>
                          Sababoota Salphisan: {form.crimMitigating.trim() || 'Hin jiru'}.
                        </li>
                        <li>
                          To&apos;annoo Duraa Hir&apos;ifamu: Guyyaa {form.crimCustodyDays || '0'}.
                        </li>
                        <li>
                          Shallaggii Adabbii Maallaqaa: {fineSummary.base.toFixed(2)} +{' '}
                          {fineSummary.extra.toFixed(2)} − {fineSummary.deduction.toFixed(2)} ={' '}
                          <strong>{fineSummary.formattedTotal} Birrii</strong>.
                        </li>
                      </ul>
                    ) : (
                      <div className="mt-3">
                        <h4 className="font-bold uppercase text-xs tracking-wider border-b border-slate-400 pb-1 mb-2 font-sans">
                          3. Gabatee Shallaggii Maallaqaa fi Baasii
                        </h4>
                        <table className="w-full border-collapse border border-slate-300 text-xs font-sans">
                          <thead>
                            <tr className="bg-slate-100">
                              <th className="border border-slate-300 px-2.5 py-1.5 text-left">
                                Gosa Kaffaltii
                              </th>
                              <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                                Hanga (ETB / Birrii)
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="border border-slate-300 px-2.5 py-1">
                                Maallaqa Bu&apos;uuraa (Principal)
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1 text-right font-mono">
                                {civilSummary.formattedPrincipal}
                              </td>
                            </tr>
                            <tr>
                              <td className="border border-slate-300 px-2.5 py-1">
                                Dhala Seeraa ({civilSummary.rate}% waggaatti, ji&apos;a{' '}
                                {civilSummary.months}f)
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1 text-right font-mono">
                                {civilSummary.formattedInterest}
                              </td>
                            </tr>
                            <tr>
                              <td className="border border-slate-300 px-2.5 py-1">Beenyaa Miidhaa</td>
                              <td className="border border-slate-300 px-2.5 py-1 text-right font-mono">
                                {civilSummary.formattedDamages}
                              </td>
                            </tr>
                            <tr>
                              <td className="border border-slate-300 px-2.5 py-1">
                                Kaffaltii Mana Murtii fi Baasii Kisaaraa
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1 text-right font-mono">
                                {civilSummary.formattedCostsTotal}
                              </td>
                            </tr>
                            <tr className="bg-slate-100 font-bold">
                              <td className="border border-slate-300 px-2.5 py-1.5">
                                Ida&apos;ama Waliigalaa Murtii
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono">
                                {civilSummary.formattedGrandTotal}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Murtii Xumuraa Box */}
                  <div className="avoid-break-inside">
                    <h4 className="font-bold uppercase text-xs tracking-wider border-b border-slate-400 pb-1 mb-2 font-sans">
                      {form.domainMode === 'civil'
                        ? '4. Murtii Xumuraa fi Ajaja Raawwii'
                        : '3. Murtii Xumuraa'}
                    </h4>
                    <div className="border border-slate-800 bg-slate-50 p-3.5 rounded-lg space-y-1.5 text-xs">
                      {form.domainMode === 'criminal' ? (
                        <>
                          {form.crimSentenceResultText.trim() && (
                            <p>
                              <strong>1) Adabbii Hidhaa:</strong> Himatamaan{' '}
                              <strong>{form.defendant.trim() || '—'}</strong>{' '}
                              {form.crimSentenceResultText.trim()} akka adabamu murtaa&apos;eera.
                            </p>
                          )}
                          <p>
                            <strong>Adabbii Maallaqaa:</strong> Qarshii{' '}
                            <strong>{fineSummary.formattedTotal} Birrii</strong> akka kaffalu
                            murtaa&apos;eera.
                          </p>
                          {form.crimSuspended && (
                            <p>
                              <strong>Daangaa Yeroo:</strong> Adabbiin hidhaa waggaa{' '}
                              <strong>{form.crimProbYears || '2'}</strong>f daangaa yeroon akka turu
                              ajajameera.
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <p>
                            <strong>Gosa Murtii:</strong> {form.civVerdictType || '—'}.
                          </p>
                          <p>
                            <strong>Baasii fi Kisaaraa:</strong> {form.civCostBearer || '—'} akka
                            kaffalu murtaa&apos;eera.
                          </p>
                          {form.civExecutionOrder.trim() && (
                            <p className="whitespace-pre-wrap">
                              <strong>Ajaja Raawwii:</strong> {form.civExecutionOrder.trim()}
                            </p>
                          )}
                        </>
                      )}
                      {form.decision.trim() && (
                        <p className="whitespace-pre-wrap pt-1 border-t border-slate-200">
                          <strong>Murtii / Ajaja Dabalataa:</strong> {form.decision.trim()}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Signatory & Court Seal Block */}
                  <div className="legal-signatory-block flex flex-wrap justify-between items-end gap-6 pt-8 text-xs font-sans">
                    <div>
                      <div className="text-[11px] text-slate-600 mb-6">
                        Abbaa Seeraa: {form.judge.trim() || '—'}
                      </div>
                      <div className="border-t border-slate-800 w-44 pt-1 text-center font-semibold">
                        Mallattoo Abbaa Seeraa
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-600 mb-6">
                        Barreessaa: {form.clerk.trim() || '—'} • Guyyaa: {form.signDate.trim() || '—'}
                      </div>
                      <div className="border-t border-slate-800 w-44 pt-1 text-center font-semibold">
                        Chaappaa Mana Murtii
                      </div>
                    </div>
                  </div>

                  {/* A4 White-Background Multi-Image Attachment Gallery */}
                  {form.includeImagesInA4 && form.attachedImages.length > 0 && (
                    <div className="mt-6 pt-4 border-t-2 border-slate-800">
                      <h4 className="font-bold uppercase text-xs tracking-wider mb-3 font-sans">
                        Miiltoo Suuraalee Ragaa ({form.attachedImages.length})
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {form.attachedImages.map((img, idx) => (
                          <figure
                            key={img.id}
                            className="border border-slate-300 rounded-lg p-2 bg-white avoid-break-inside"
                          >
                            <img
                              src={img.dataUrl}
                              alt={img.caption || img.name}
                              className="w-full h-44 object-contain bg-white rounded"
                            />
                            <figcaption className="text-[11px] text-slate-700 mt-1.5 font-sans">
                              <strong>Ragaa Suuraa {idx + 1}:</strong>{' '}
                              {img.caption.trim() || img.name}
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-200 text-[10px] text-slate-500 font-sans">
                    {DOOBBAA_LEGAL_NOTICE_OM}
                  </div>
                </div>
              ) : (
                <>
                  <textarea
                    rows={18}
                    value={generatedOutput.length > 0 ? generatedOutput : compiledPreviewText}
                    onChange={(e) => {
                      setGeneratedOutput(e.target.value);
                      if (!outputKind) setOutputKind('compiled');
                    }}
                    aria-label="Waraqaa Murtii"
                    className="no-print w-full bg-transparent text-slate-900 text-xs sm:text-sm font-serif leading-relaxed border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-rose-700 resize-y"
                  />
                  <pre className="hidden print:block whitespace-pre-wrap font-serif text-xs sm:text-sm leading-relaxed text-slate-900">
                    {generatedOutput.length > 0 ? generatedOutput : compiledPreviewText}
                  </pre>
                </>
              )}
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
                onClick={handleDownloadWorkflowSampleTxt}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Fakkeenya Bifa Appii (.txt) Buusi</span>
              </button>
              <button
                type="button"
                onClick={handleSaveToMyContent}
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                {savedToMyContent ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
                <span>{savedToMyContent ? 'Kuufameera' : 'Sanadoota Kiyyatti Kuusi'}</span>
              </button>
              {onSendToOdiitii && (
                <button
                  type="button"
                  onClick={() =>
                    onSendToOdiitii({
                      text: activePrintableText,
                      sourceLabel: 'Waraqaa Murtii Qindaa’e',
                      caseNo: form.caseNo.trim() || undefined,
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Gara Odiitii Galmee Ergi</span>
                </button>
              )}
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

      {/* TAB 6: COMPLETE MULTI-CHARGE CRIMINAL JUDGMENT MODULE */}
      {activeTab === 'criminal_form' && (
        <CriminalJudgmentFormModule
          currentLang={currentLang}
          outputLanguage={outputLanguage}
          basicFormSnapshot={form}
        />
      )}

      {/* Hidden Printable Fallback when printing from tabs 1-4 */}
      {activeTab !== 'samples' && activeTab !== 'criminal_form' && (
        <div id="legal-print-container" className="hidden print:block bg-white text-slate-900 p-6">
          <div className="text-center border-b-2 border-slate-900 pb-3 mb-4">
            <div className="text-xl font-black uppercase">{form.courtName || DOOBBAA_DEFAULT_COURT_NAME}</div>
            <div className="text-sm font-bold">
              {form.domainMode === 'civil'
                ? 'Murtii Dhimma Hariiroo Hawaasaa'
                : 'Uunkaa Murtii fi Shallaggii Adabbii'}
            </div>
            <div className="text-xs font-mono">{form.formCode || DOOBBAA_FORM_CODE}</div>
          </div>
          <pre className="whitespace-pre-wrap font-serif text-xs leading-relaxed">
            {activePrintableText}
          </pre>
          {form.includeImagesInA4 && form.attachedImages.length > 0 && (
            <div className="mt-6 pt-4 border-t-2 border-slate-800">
              <div className="font-bold uppercase text-xs mb-3">
                Miiltoo Suuraalee Ragaa ({form.attachedImages.length})
              </div>
              <div className="grid grid-cols-2 gap-3">
                {form.attachedImages.map((img, idx) => (
                  <figure key={img.id} className="border border-slate-300 rounded p-2 bg-white avoid-break-inside">
                    <img
                      src={img.dataUrl}
                      alt={img.caption || img.name}
                      className="w-full h-44 object-contain bg-white rounded"
                    />
                    <figcaption className="text-[11px] text-slate-700 mt-1">
                      <strong>Ragaa Suuraa {idx + 1}:</strong> {img.caption.trim() || img.name}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Action Bar (Exact buttons from Doobbaa HTML, safe inline confirm) */}
      {activeTab !== 'criminal_form' && (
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
      )}
    </div>
  );
};

export default UunkaaMurtiiView;
