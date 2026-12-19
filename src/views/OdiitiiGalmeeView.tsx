import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  Eraser,
  Eye,
  FileDown,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  Gavel,
  Image as ImageIcon,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { extractDocumentPreservingLanguage } from '../services/documentExtractionService';
import doobbaaBannerImg from '../assets/images/doobbaa_banner.jpg';
import doobbaaWatermarkImg from '../assets/images/doobbaa_watermark.png';
import {
  AUDIT_FORMS_QAJEELFAMA_14,
  AuditFormKey,
  AuditFormSavedState,
  AuditRegistryRecord,
  CASE_CATEGORY_LABELS,
  COURT_LEVEL_LABELS,
  CaseCategory,
  CourtLevel,
  PageTextEntry,
  ProviderEvaluationEntry,
  buildEvidenceBalancedSummary,
  buildLegalBasisSummary,
  cleanAuditTextWhitespace,
  detectRelevantLaws,
  exportRegistryCsvString,
  exportSingleAuditTxtString,
  findDuplicateAuditRecord,
  generateDeterministicSample,
  getAllowedFormsForCategoryAndLevel,
  getAuditQualityLevel,
  inferCategoryForForm,
  inferCourtLevelForForm,
  loadAuditRegistry,
  medianScore,
  parseStructuredPagesFromText,
  runOfflineEvidenceScan,
  saveAuditRegistry,
  todayAuditIsoDate,
  verifyAuditEvidenceAgainstSource,
} from '../data/odiitiiFormsQajeelfama14';
import {
  AuditProviderStatus,
  evaluatePostJudgmentAudit,
  fetchAuditProviderStatus,
  scanAuditImagePage,
} from '../services/odiitiiGalmeeService';

export interface OdiitiiIncomingCasePayload {
  text: string;
  sourceLabel?: string;
  caseNo?: string;
  division?: string;
  nonce: number;
}

interface OdiitiiGalmeeViewProps {
  currentLang: Language;
  defaultOutputLang?: Language;
  onNavigateTab?: (tab: string) => void;
  incomingCasePayload?: OdiitiiIncomingCasePayload | null;
  onConsumeIncomingCase?: () => void;
}

interface UploadedAuditFile {
  id: string;
  name: string;
  mime: string;
  b64: string;
  blobUrl?: string;
  sizeBytes: number;
  extractedText?: string;
  extractionMethod?: string;
  pageCount?: number;
  warning?: string;
}

interface BatchQueueItem {
  id: string;
  file: File;
  fileName: string;
  category: CaseCategory;
  level: CourtLevel;
  formKey: AuditFormKey;
  caseNo: string;
  status: 'pending' | 'running' | 'done' | 'error';
  error?: string;
}

const MAX_SINGLE_FILE_BYTES = 120 * 1024 * 1024;
const MAX_ZIP_ARCHIVE_BYTES = 300 * 1024 * 1024;
const MAX_ZIP_TOTAL_BYTES = 500 * 1024 * 1024;

function extractCaseNoFromFilename(name: string): string {
  const m = String(name || '').match(/\b(?:[A-Z]{1,4}[-/])?\d{1,6}[-/]\d{2,4}\b/i);
  return m ? m[0] : '';
}

export const OdiitiiGalmeeView: React.FC<OdiitiiGalmeeViewProps> = ({
  currentLang,
  defaultOutputLang = 'om',
  incomingCasePayload = null,
  onConsumeIncomingCase,
}) => {
  // ---- Server AI Provider Status (Zero client API keys!) ----
  const [providerStatus, setProviderStatus] = useState<AuditProviderStatus>({
    geminiReady: true,
    openaiReady: false,
  });
  const [useDualProvider, setUseDualProvider] = useState<boolean>(false);
  const [strictMode, setStrictMode] = useState<boolean>(true);
  const [checkingStatus, setCheckingStatus] = useState<boolean>(false);

  // ---- Metadata & Classification ----
  const [courtLevel, setCourtLevel] = useState<CourtLevel>('district');
  const [caseCategory, setCaseCategory] = useState<CaseCategory>('criminal');
  const [formKey, setFormKey] = useState<AuditFormKey>('Y-I');
  const [dhaddacha, setDhaddacha] = useState<string>('');
  const [lakkGalmee, setLakkGalmee] = useState<string>('');
  const [gosaDhimmaa, setGosaDhimmaa] = useState<string>('');
  const [koodiiGalmee, setKoodiiGalmee] = useState<string>('');
  const [auditDate, setAuditDate] = useState<string>(() => todayAuditIsoDate());
  const [panelMembers, setPanelMembers] = useState<[string, string, string]>(['', '', '']);
  const [loadedAuditId, setLoadedAuditId] = useState<string | null>(null);

  // ---- Current Form Scores & Findings ----
  const currentForm = AUDIT_FORMS_QAJEELFAMA_14[formKey];
  const [scores, setScores] = useState<number[]>(() =>
    new Array(AUDIT_FORMS_QAJEELFAMA_14['Y-I'].criteria.length).fill(0)
  );
  const [strengths, setStrengths] = useState<string>('');
  const [weaknesses, setWeaknesses] = useState<string>('');
  const [recommendations, setRecommendations] = useState<string>('');
  const [legalBases, setLegalBases] = useState<string>('');
  const [unverifiedNote, setUnverifiedNote] = useState<string>('');
  const [evidences, setEvidences] = useState<Record<number, ProviderEvaluationEntry[]>>({});
  const [formStates, setFormStates] = useState<Partial<Record<AuditFormKey, AuditFormSavedState>>>({});
  const [includeOfficeFormInMulti, setIncludeOfficeFormInMulti] = useState<boolean>(false);

  // ---- Case Source & Law Reference ----
  const [caseText, setCaseText] = useState<string>('');
  const [lawText, setLawText] = useState<string>('');
  const [pagesData, setPagesData] = useState<PageTextEntry[]>([]);
  const [uploads, setUploads] = useState<UploadedAuditFile[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState<boolean>(false);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditingCriterionIdx, setAuditingCriterionIdx] = useState<number | null>(null);
  const [aiAuditLog, setAiAuditLog] = useState<string | null>(null);

  // ---- Batch ZIP Queue ----
  const [batchCategory, setBatchCategory] = useState<CaseCategory>('criminal');
  const [batchLevel, setBatchLevel] = useState<CourtLevel>('district');
  const [batchFormKey, setBatchFormKey] = useState<AuditFormKey>('Y-I');
  const [batchDivision, setBatchDivision] = useState<string>('Dhaddacha 1ffaa');
  const [batchMaxCap, setBatchMaxCap] = useState<number>(100);
  const [batchQueue, setBatchQueue] = useState<BatchQueueItem[]>([]);
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [isBatchRunning, setIsBatchRunning] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number; label: string } | null>(null);

  // ---- Registry, Sampling, Modals & File Inspector ----
  const [registry, setRegistry] = useState<AuditRegistryRecord[]>(() => loadAuditRegistry());
  const [sampleTotal, setSampleTotal] = useState<string>('');
  const [sampleSeed, setSampleSeed] = useState<string>(() => `${todayAuditIsoDate()}-D45`);
  const [sampleMode, setSampleMode] = useState<'count' | 'registry'>('count');
  const [sampleResult, setSampleResult] = useState<string>('');
  const [sampleCopied, setSampleCopied] = useState<boolean>(false);

  const [viewerOpen, setViewerOpen] = useState<boolean>(false);
  const [selectedUploadId, setSelectedUploadId] = useState<string | null>(null);
  const [imageRotation, setImageRotation] = useState<number>(0);

  const [printMode, setPrintMode] = useState<'sheet' | 'archive'>('sheet');
  const [showArchiveModal, setShowArchiveModal] = useState<boolean>(false);
  const [confirmState, setConfirmState] = useState<{
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'warn' | 'err' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const archiveImportRef = useRef<HTMLInputElement | null>(null);
  const lastIncomingNonceRef = useRef<number | null>(null);

  const notify = (msg: string, tone: 'ok' | 'warn' | 'err' = 'ok') => {
    setToast({ msg, tone });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Accept converted/translated text sent from Converter, Translator, or Judgment Form
  useEffect(() => {
    if (!incomingCasePayload || !incomingCasePayload.text?.trim()) return;
    if (lastIncomingNonceRef.current === incomingCasePayload.nonce) return;
    lastIncomingNonceRef.current = incomingCasePayload.nonce;

    const cleanIncoming = incomingCasePayload.text.trim();
    const sourceTag = incomingCasePayload.sourceLabel?.trim() || 'Barruu Jijjiirame';

    setCaseText((prev) =>
      prev.trim() ? `${prev.trim()}\n\n=== ${sourceTag} ===\n${cleanIncoming}` : cleanIncoming
    );

    if (incomingCasePayload.caseNo?.trim() && !lakkGalmee.trim()) {
      setLakkGalmee(incomingCasePayload.caseNo.trim());
    } else if (!lakkGalmee.trim()) {
      const guessedCaseNo = extractCaseNoFromFilename(cleanIncoming.slice(0, 350));
      if (guessedCaseNo) setLakkGalmee(guessedCaseNo);
    }

    if (incomingCasePayload.division?.trim() && !dhaddacha.trim()) {
      setDhaddacha(incomingCasePayload.division.trim());
    }

    notify(`Barruun jijjiirame (${sourceTag}) gara Odiitii Galmee dhiyaateera.`, 'ok');
    onConsumeIncomingCase?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingCasePayload]);

  const refreshProviderStatus = async () => {
    setCheckingStatus(true);
    try {
      const st = await fetchAuditProviderStatus(defaultOutputLang);
      setProviderStatus(st);
      if (!st.openaiReady) {
        setUseDualProvider(false);
      }
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    refreshProviderStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      uploads.forEach((u) => {
        if (u.blobUrl) URL.revokeObjectURL(u.blobUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Allowed Forms Synchronization ----
  const allowedForms = useMemo(
    () => getAllowedFormsForCategoryAndLevel(caseCategory, courtLevel),
    [caseCategory, courtLevel]
  );

  const batchAllowedForms = useMemo(
    () => getAllowedFormsForCategoryAndLevel(batchCategory, batchLevel),
    [batchCategory, batchLevel]
  );

  const switchFormType = (nextKey: AuditFormKey) => {
    if (nextKey === formKey) return;
    // Persist snapshot of current form before switching
    setFormStates((prev) => ({
      ...prev,
      [formKey]: {
        scores: [...scores],
        strengths,
        weaknesses,
        recs: recommendations,
        legalBases,
        evidences,
      },
    }));

    const targetDef = AUDIT_FORMS_QAJEELFAMA_14[nextKey];
    const saved = formStates[nextKey];
    setFormKey(nextKey);
    setScores(
      saved && saved.scores.length === targetDef.criteria.length
        ? [...saved.scores]
        : new Array(targetDef.criteria.length).fill(0)
    );
    setStrengths(saved?.strengths || '');
    setWeaknesses(saved?.weaknesses || '');
    setRecommendations(saved?.recs || '');
    setLegalBases(saved?.legalBases || '');
    setEvidences(saved?.evidences || {});
    setUnverifiedNote('');
  };

  const handleCourtLevelChange = (nextLevel: CourtLevel) => {
    setCourtLevel(nextLevel);
    let nextCat: CaseCategory = caseCategory;
    if (nextLevel === 'execution' || nextLevel === 'cassation' || nextLevel === 'office') {
      nextCat = nextLevel;
    } else if (caseCategory === 'execution' || caseCategory === 'cassation' || caseCategory === 'office') {
      nextCat = 'civil';
    }
    setCaseCategory(nextCat);
    const nextAllowed = getAllowedFormsForCategoryAndLevel(nextCat, nextLevel);
    if (nextAllowed.length && !nextAllowed.includes(formKey)) {
      switchFormType(nextAllowed[0]);
    }
  };

  const handleCaseCategoryChange = (nextCat: CaseCategory) => {
    setCaseCategory(nextCat);
    let nextLevel: CourtLevel = courtLevel;
    if (nextCat === 'execution' || nextCat === 'cassation' || nextCat === 'office') {
      nextLevel = nextCat;
    } else if (courtLevel === 'execution' || courtLevel === 'cassation' || courtLevel === 'office') {
      nextLevel = 'district';
    }
    setCourtLevel(nextLevel);
    const nextAllowed = getAllowedFormsForCategoryAndLevel(nextCat, nextLevel);
    if (nextAllowed.length && !nextAllowed.includes(formKey)) {
      switchFormType(nextAllowed[0]);
    }
  };

  const handleBatchCategoryChange = (nextCat: CaseCategory) => {
    setBatchCategory(nextCat);
    let nextLevel = batchLevel;
    if (nextCat === 'execution' || nextCat === 'cassation' || nextCat === 'office') {
      nextLevel = nextCat;
    } else if (batchLevel === 'execution' || batchLevel === 'cassation' || batchLevel === 'office') {
      nextLevel = 'district';
    }
    setBatchLevel(nextLevel);
    const opts = getAllowedFormsForCategoryAndLevel(nextCat, nextLevel);
    if (opts.length) setBatchFormKey(opts[0]);
  };

  const handleBatchLevelChange = (nextLevel: CourtLevel) => {
    setBatchLevel(nextLevel);
    let nextCat = batchCategory;
    if (nextLevel === 'execution' || nextLevel === 'cassation' || nextLevel === 'office') {
      nextCat = nextLevel;
    } else if (batchCategory === 'execution' || batchCategory === 'cassation' || batchCategory === 'office') {
      nextCat = 'civil';
    }
    setBatchCategory(nextCat);
    const opts = getAllowedFormsForCategoryAndLevel(nextCat, nextLevel);
    if (opts.length) setBatchFormKey(opts[0]);
  };

  // ---- Score Totals & Integrity Guard (Art. 10(6) & 10(7)) ----
  const totals = useMemo(() => {
    const applicableCount = scores.filter((s) => s !== -1).length;
    const naCount = scores.filter((s) => s === -1).length;
    const unscoredCount = scores.filter((s) => s === 0).length;
    const scoredCount = applicableCount - unscoredCount;
    const completedCount = scoredCount + naCount;
    const totalCriteria = scores.length;
    const maxPossible = applicableCount * 5;
    const sum = scores.reduce((acc, s) => acc + (s > 0 ? s : 0), 0);
    const isComplete = unscoredCount === 0;
    const pct = maxPossible > 0 && isComplete ? (sum / maxPossible) * 100 : 0;
    const levelInfo =
      maxPossible === 0
        ? { label: 'N/A (Hundi Hin Ilaallatu)', tone: 'mid' as const }
        : !isComplete
          ? { label: `Hin xumuramne (${unscoredCount} hafe)`, tone: 'mid' as const }
          : getAuditQualityLevel(pct);
    return {
      applicableCount,
      naCount,
      unscoredCount,
      scoredCount,
      completedCount,
      totalCriteria,
      isComplete,
      maxPossible,
      sum,
      pct,
      pctStr: maxPossible === 0 ? 'N/A' : isComplete ? `${pct.toFixed(1)}%` : '—',
      level: levelInfo.label,
      tone: levelInfo.tone,
    };
  }, [scores]);

  const detectedLaws = useMemo(() => detectRelevantLaws(formKey, caseText), [formKey, caseText]);
  const caseWordCount = useMemo(() => {
    const trimmed = caseText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [caseText]);

  // ---- Upload & Extraction (Local offline PDF.js/DOCX/TXT first, server OCR fallback for scans) ----
  const ingestSingleFile = async (
    file: File
  ): Promise<{
    addedText: string;
    uploadEntry: UploadedAuditFile;
    extractedPages: PageTextEntry[];
    warning?: string;
  }> => {
    if (file.size > MAX_SINGLE_FILE_BYTES) {
      throw new Error(`Faayilli "${file.name}" garmalee guddaa dha (>120 MB).`);
    }
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext === 'rar') {
      throw new Error(
        'Faayilli .rar kallattiin browser keessatti hin banamu; maaloo gara .zip jijjiiri ykn faayiloota PDF/DOCX/TXT qophaatti fe’i.'
      );
    }

    const isPdf = ext === 'pdf' || file.type === 'application/pdf';
    const isImage = file.type.startsWith('image/') || /^(png|jpe?g|webp|gif)$/i.test(ext);
    const isDocx = ext === 'docx' || file.type.includes('wordprocessingml');
    const isText = /^(txt|md|csv|json)$/i.test(ext) || file.type.startsWith('text/');

    if (!isPdf && !isImage && !isDocx && !isText) {
      throw new Error(`Gosti faayilaa "${file.name}" hin deeggaramu (PDF, DOCX, TXT, suuraa ykn ZIP fayyadami).`);
    }

    const extracted = await extractDocumentPreservingLanguage(file, 'om');
    const blobUrl = isPdf || isImage ? URL.createObjectURL(file) : undefined;

    if (extracted.error && !extracted.text && !extracted.base64) {
      throw new Error(extracted.error);
    }

    const warning =
      !extracted.text
        ? extracted.error ||
          (isPdf
            ? `PDF «${file.name}» keessaa barruun kallattiin hin argamne (suuraa iskaanii ta’uu danda’a).`
            : undefined)
        : undefined;

    const extractedPages: PageTextEntry[] = extracted.pages?.length
      ? extracted.pages.map((p) => ({ pageNumber: p.pageNumber, text: p.text }))
      : extracted.text
        ? parseStructuredPagesFromText(extracted.text)
        : [];

    const uploadEntry: UploadedAuditFile = {
      id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      mime: extracted.mimeType || file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
      b64: extracted.base64 || '',
      blobUrl,
      sizeBytes: file.size,
      extractedText: extracted.text || '',
      extractionMethod: extracted.extractionMethod,
      ...(extracted.pageCount ? { pageCount: extracted.pageCount } : {}),
      ...(warning ? { warning } : {}),
    };

    const inferredCaseNo = extractCaseNoFromFilename(file.name);
    if (inferredCaseNo && !lakkGalmee.trim()) {
      setLakkGalmee(inferredCaseNo);
    }

    return {
      addedText: extracted.text ? `=== FAAYILA: ${file.name} ===\n${extracted.text}` : '',
      uploadEntry,
      extractedPages,
      warning,
    };
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    setUploadingFiles(true);
    let loadedCount = 0;
    let extractedTextFileCount = 0;
    const newEntries: UploadedAuditFile[] = [];
    const appendedChunks: string[] = [];
    const appendedPages: PageTextEntry[] = [];
    const warnings: string[] = [];

    try {
      for (const file of incoming) {
        try {
          const { addedText, uploadEntry, extractedPages, warning } = await ingestSingleFile(file);
          newEntries.push(uploadEntry);
          if (addedText) {
            appendedChunks.push(addedText);
            extractedTextFileCount++;
          }
          if (extractedPages.length) {
            appendedPages.push(...extractedPages);
          }
          if (warning) warnings.push(warning);
          loadedCount++;
        } catch (err: any) {
          notify(`${file.name}: ${err?.message || 'Dubbisuun hin milkoofne'}`, 'err');
        }
      }

      if (newEntries.length) {
        setUploads((prev) => [...prev, ...newEntries]);
        const firstVisual = newEntries.find((u) => u.blobUrl);
        if (firstVisual) {
          setSelectedUploadId(firstVisual.id);
        }
      }
      if (appendedChunks.length) {
        setCaseText((prev) => `${prev ? `${prev}\n\n` : ''}${appendedChunks.join('\n\n')}`);
      }
      if (appendedPages.length) {
        setPagesData((prev) => {
          const baseOffset = prev.reduce((mx, p) => Math.max(mx, p.pageNumber), 0);
          return [
            ...prev,
            ...appendedPages.map((p, idx) => ({
              ...p,
              pageNumber: baseOffset > 0 ? baseOffset + idx + 1 : p.pageNumber,
            })),
          ];
        });
      }
      if (warnings.length > 0 && extractedTextFileCount === 0) {
        notify(warnings[0], 'warn');
      } else if (warnings.length > 0) {
        notify(
          `Faayiloonni ${extractedTextFileCount} dubbifamaniiru; ${warnings.length} garuu barruu iskaanii hin baasne.`,
          'warn'
        );
      } else if (loadedCount > 0) {
        notify(`Faayiloonni ${loadedCount} milkaa’inaan fe’amaniiru.`, 'ok');
      }
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleClearUploads = () => {
    uploads.forEach((u) => {
      if (u.blobUrl) URL.revokeObjectURL(u.blobUrl);
    });
    setUploads([]);
    setPagesData([]);
    setSelectedUploadId(null);
    setViewerOpen(false);
  };

  // ---- Server-Side OCR Scan for Currently Selected Image ----
  const handleVisionScanImage = async (uploadItem: UploadedAuditFile) => {
    if (!uploadItem.b64 || !uploadItem.mime.startsWith('image/')) {
      notify('Suuraa qofaaf scan_page OCR jira (PDF dursee server OCR fayyadameera).', 'warn');
      return;
    }
    setUploadingFiles(true);
    try {
      const pageNum = pagesData.length + 1;
      const res = await scanAuditImagePage(uploadItem.b64, uploadItem.mime, pageNum, defaultOutputLang);
      const d = res.data;
      setPagesData((prev) => [
        ...prev,
        { pageNumber: pageNum, text: d.raw || '', quotes: d.quotes || [] },
      ]);
      const formatted = [
        `=== F.${pageNum} (${d.docType || uploadItem.name}) ===`,
        d.parties ? `Wal-falmitoota: ${d.parties}` : '',
        d.lawsCited?.length ? `Seerota: ${d.lawsCited.join('; ')}` : '',
        d.flags?.length ? `⚑ Hanqina mul’atu: ${d.flags.join('; ')}` : '',
        d.raw || '[Barruun hin argamne]',
      ]
        .filter(Boolean)
        .join('\n');
      setCaseText((prev) => `${prev ? `${prev}\n\n` : ''}${formatted}`);
      if (d.caseNo && !lakkGalmee.trim()) setLakkGalmee(d.caseNo);
      if (d.dhaddacha && !dhaddacha.trim()) setDhaddacha(d.dhaddacha);
      notify(`Suuraan "${uploadItem.name}" (Fuula ${pageNum}) OCR’n dubbifameera.`, 'ok');
    } catch (err: any) {
      notify(err?.message || 'OCR suuraa hin milkoofne.', 'err');
    } finally {
      setUploadingFiles(false);
    }
  };

  // ---- Validation & Duplicate Check ----
  const validateAuditIdentity = (
    targetForm: AuditFormKey,
    overrideLakk?: string,
    overrideDh?: string,
    checkDuplicate = true
  ): boolean => {
    const cleanLakk = (overrideLakk ?? lakkGalmee).trim();
    const cleanDh = (overrideDh ?? dhaddacha).trim();
    if (!cleanLakk || !cleanDh) {
      notify('Odiitii dura lakkoofsa galmee fi dhaddacha guuti.', 'warn');
      return false;
    }
    if (targetForm !== 'OF-I' && !allowedForms.includes(targetForm)) {
      notify('Unkaan filatame gosa galmee fi sadarkaa kana waliin hin walsimu.', 'warn');
      return false;
    }
    if (checkDuplicate) {
      const dupIdx = findDuplicateAuditRecord(registry, cleanLakk, cleanDh, targetForm, loadedAuditId);
      if (dupIdx >= 0) {
        notify(
          `Galmee ${cleanLakk} irratti uunkaan ${targetForm} duraan kuufameera. Kuusaa irraa 'Bani / sirreessi' filadhu.`,
          'warn'
        );
        return false;
      }
    }
    return true;
  };

  // ---- Core Server-Backed AI Evaluation ----
  const runAuditForForm = async (
    targetFormKey: AuditFormKey,
    sourceCaseText: string,
    overrides?: { lakk?: string; dh?: string; cat?: CaseCategory; lvl?: CourtLevel }
  ): Promise<AuditRegistryRecord | null> => {
    const def = AUDIT_FORMS_QAJEELFAMA_14[targetFormKey];
    const visualAttachments = uploads
      .filter((u) => u.b64 && (u.mime.startsWith('image/') || (u.mime === 'application/pdf' && !u.extractedText)))
      .slice(0, 3)
      .map((u) => ({ name: u.name, mime: u.mime, b64: u.b64 }));

    if (!sourceCaseText.trim() && visualAttachments.length === 0) {
      notify('Jalqaba barreeffama galmee galchi ykn faayila ol-fe’i!', 'warn');
      return null;
    }

    const providers: ('gemini' | 'openai')[] =
      useDualProvider && providerStatus.openaiReady ? ['gemini', 'openai'] : ['gemini'];

    const res = await evaluatePostJudgmentAudit({
      formKey: targetFormKey,
      formTitle: def.title,
      criteria: def.criteria,
      caseText: sourceCaseText,
      lawText,
      formFocus: def.focusPrompt,
      strictMode,
      providers,
      outputLanguage: defaultOutputLang,
      files: visualAttachments,
    });

    const fulfilled = res.providerResults.filter((r) => r.status === 'fulfilled' && r.data);
    if (!fulfilled.length) {
      throw new Error(res.error || 'Xiinxalli AI hin milkoofne.');
    }

    const evMap: Record<number, ProviderEvaluationEntry[]> = {};
    let autoDh = overrides?.dh ?? dhaddacha;
    let autoLakk = overrides?.lakk ?? lakkGalmee;
    let autoGosa = gosaDhimmaa;

    for (const provRes of fulfilled) {
      const mLabel = provRes.provider === 'gemini' ? `Gemini (${provRes.model})` : `OpenAI (${provRes.model})`;
      const meta = provRes.data?.meta;
      if (meta?.dhaddacha && !autoDh.trim()) autoDh = meta.dhaddacha.trim();
      if (meta?.lakkGalmee && !autoLakk.trim()) autoLakk = meta.lakkGalmee.trim();
      if (meta?.gosaDhimmaa && !autoGosa.trim()) autoGosa = meta.gosaDhimmaa.trim();

      for (const rawEval of provRes.data?.evaluations || []) {
        const verified = verifyAuditEvidenceAgainstSource(rawEval, sourceCaseText, pagesData);
        if (!evMap[verified.i]) evMap[verified.i] = [];
        evMap[verified.i].push({
          providerLabel: mLabel,
          model: provRes.model,
          eval: verified,
        });
      }
    }

    if (autoDh !== dhaddacha) setDhaddacha(autoDh);
    if (autoLakk !== lakkGalmee) setLakkGalmee(autoLakk);
    if (autoGosa !== gosaDhimmaa) setGosaDhimmaa(autoGosa);

    const nextScores = def.criteria.map((_, i) => {
      const row = evMap[i] || [];
      const naCount = row.filter((x) => x.eval.status === 'not_applicable' || x.eval.score === null && x.eval.status !== 'no_evidence').length;
      const numeric = row
        .map((x) => x.eval.score)
        .filter((s): s is number => typeof s === 'number' && s >= 1 && s <= 5);
      if (numeric.length > 0) return medianScore(numeric);
      if (naCount > 0 && naCount === row.length) return -1;
      return 0;
    });

    const summary = buildEvidenceBalancedSummary(def.criteria, nextScores, evMap);
    const legalSummary = buildLegalBasisSummary(def.criteria, evMap);

    // Update UI state if this is the active form
    if (targetFormKey === formKey) {
      setScores(nextScores);
      setEvidences(evMap);
      setStrengths(summary.strengths);
      setWeaknesses(summary.weaknesses);
      setUnverifiedNote(summary.unverified);
      setLegalBases(legalSummary);
    }

    setFormStates((prev) => ({
      ...prev,
      [targetFormKey]: {
        scores: nextScores,
        strengths: summary.strengths,
        weaknesses: summary.weaknesses,
        recs: recommendations,
        legalBases: legalSummary,
        evidences: evMap,
      },
    }));

    const providerNotes = res.providerResults.map((p) =>
      p.status === 'fulfilled'
        ? `✓ ${p.provider.toUpperCase()} (${p.model})`
        : `✕ ${p.provider.toUpperCase()}: ${p.error}`
    );
    setAiAuditLog(providerNotes.join(' · '));

    const applicableCount = nextScores.filter((s) => s !== -1).length;
    const unscoredCnt = nextScores.filter((s) => s === 0).length;
    const maxP = applicableCount * 5;
    const sumP = nextScores.reduce((acc, s) => acc + (s > 0 ? s : 0), 0);
    const pctVal = maxP > 0 && unscoredCnt === 0 ? (sumP / maxP) * 100 : 0;
    const lvlLabel =
      maxP === 0
        ? 'N/A (Hundi Hin Ilaallatu)'
        : unscoredCnt > 0
          ? `Hin xumuramne (${unscoredCnt} hafe)`
          : getAuditQualityLevel(pctVal).label;

    const effectiveCat = overrides?.cat ?? caseCategory;
    const effectiveLvl = overrides?.lvl ?? courtLevel;

    const record: AuditRegistryRecord = {
      id: loadedAuditId || `${targetFormKey}:${autoLakk || 'galmee'}:${Date.now()}`,
      caseKey: `${(autoLakk || '').toLowerCase()}|${(autoDh || '').toLowerCase()}`,
      lakk: autoLakk || 'Hin guutamne',
      dh: autoDh || 'Hin guutamne',
      gosa: autoGosa || CASE_CATEGORY_LABELS[effectiveCat],
      caseCategory: effectiveCat,
      courtLevel: effectiveLvl,
      koodii: koodiiGalmee,
      auditDate,
      form: targetFormKey,
      formKey: targetFormKey,
      title: def.title,
      scores: nextScores,
      sum: sumP,
      max: maxP,
      pct: pctVal,
      level: lvlLabel,
      cim: summary.strengths,
      hanq: summary.weaknesses,
      recs: recommendations,
      legalBases: legalSummary,
      panels: [...panelMembers] as [string, string, string],
      evidences: evMap,
      sourceFiles: uploads.map((u) => u.name),
      savedAt: new Date().toISOString(),
    };

    return record;
  };

  const handleRunFullAudit = async () => {
    if (!caseText.trim() && !uploads.some((u) => u.b64)) {
      notify('Jalqaba barreeffama galmee galchi ykn suuraa/PDF ol-fe’i!', 'warn');
      return;
    }
    if (!validateAuditIdentity(formKey, lakkGalmee, dhaddacha, false)) return;

    const plan: AuditFormKey[] = [formKey];
    if (includeOfficeFormInMulti && formKey !== 'OF-I' && caseCategory !== 'office') {
      plan.push('OF-I');
    }

    setIsAuditing(true);
    try {
      let lastRecord: AuditRegistryRecord | null = null;
      for (const fk of plan) {
        lastRecord = await runAuditForForm(fk, caseText);
      }
      if (lastRecord) {
        upsertRegistryRecord(lastRecord, true);
        const hasPending = lastRecord.scores.some((s) => s === 0);
        notify(
          plan.length > 1
            ? `Odiitiin uunkaawwan ${plan.length} (${plan.join(', ')}) xumurameera!`
            : hasPending
              ? `Odiitiin ${formKey} raawwatameera (${lastRecord.sum}/${lastRecord.max} · ${lastRecord.level}).`
              : `Odiitiin uunkaa ${formKey} milkaa’inaan xumurameera (${lastRecord.pct.toFixed(1)}%).`,
          'ok'
        );
      }
    } catch (err: any) {
      notify(err?.message || 'Odiitii AI gaggeessuun hin milkoofne.', 'err');
    } finally {
      setIsAuditing(false);
    }
  };

  const handleReAuditSingleCriterion = async (idx: number) => {
    if (!caseText.trim() && !uploads.some((u) => u.b64)) {
      notify('Jalqaba barreeffama galmee galchi!', 'warn');
      return;
    }
    setAuditingCriterionIdx(idx);
    try {
      const providers: ('gemini' | 'openai')[] =
        useDualProvider && providerStatus.openaiReady ? ['gemini', 'openai'] : ['gemini'];
      const res = await evaluatePostJudgmentAudit({
        formKey,
        formTitle: currentForm.title,
        criteria: currentForm.criteria,
        caseText,
        lawText,
        formFocus: currentForm.focusPrompt,
        strictMode,
        providers,
        outputLanguage: defaultOutputLang,
        singleCriterionIndex: idx,
      });

      const entries: ProviderEvaluationEntry[] = [];
      for (const p of res.providerResults.filter((x) => x.status === 'fulfilled' && x.data)) {
        const label = p.provider === 'gemini' ? `Gemini (${p.model})` : `OpenAI (${p.model})`;
        for (const ev of p.data?.evaluations || []) {
          entries.push({
            providerLabel: label,
            model: p.model,
            eval: verifyAuditEvidenceAgainstSource(ev, caseText, pagesData),
          });
        }
      }

      if (!entries.length) {
        throw new Error('Deebiin ulaagaa kanaa hin argamne.');
      }

      const nextEv = { ...evidences, [idx]: entries };
      setEvidences(nextEv);

      const numeric = entries
        .map((x) => x.eval.score)
        .filter((s): s is number => typeof s === 'number' && s >= 1 && s <= 5);
      const naOnly = entries.every((x) => x.eval.status === 'not_applicable');
      const nextScore = numeric.length ? medianScore(numeric) : naOnly ? -1 : 0;

      const nextScores = [...scores];
      nextScores[idx] = nextScore;
      setScores(nextScores);

      const bal = buildEvidenceBalancedSummary(currentForm.criteria, nextScores, nextEv);
      setStrengths(bal.strengths);
      setWeaknesses(bal.weaknesses);
      setUnverifiedNote(bal.unverified);
      setLegalBases(buildLegalBasisSummary(currentForm.criteria, nextEv));
      notify(`Ulaagaan #${idx + 1} irra deebi’amee madaalameera.`, 'ok');
    } catch (err: any) {
      notify(err?.message || 'Ulaagaa madaaluun hin milkoofne.', 'err');
    } finally {
      setAuditingCriterionIdx(null);
    }
  };

  // ---- Registry Management ----
  const upsertRegistryRecord = (record: AuditRegistryRecord, silent = false) => {
    setRegistry((prev) => {
      const next = [...prev];
      const existingIdx = next.findIndex((r) => r.id === record.id);
      const dupIdx = findDuplicateAuditRecord(next, record.lakk, record.dh, record.formKey, record.id);
      if (existingIdx >= 0) {
        next[existingIdx] = record;
      } else if (dupIdx >= 0) {
        next[dupIdx] = { ...record, id: next[dupIdx].id };
      } else {
        next.unshift(record);
      }
      saveAuditRegistry(next);
      return next;
    });
    setLoadedAuditId(record.id);
    if (!silent) notify('Galmeen kuusaa odiitii keessatti kuufameera.', 'ok');
  };

  const handleSaveManualToRegistry = () => {
    if (!validateAuditIdentity(formKey, lakkGalmee, dhaddacha, true)) return;
    const record: AuditRegistryRecord = {
      id: loadedAuditId || `${formKey}:${lakkGalmee.trim()}:${Date.now()}`,
      caseKey: `${lakkGalmee.trim().toLowerCase()}|${dhaddacha.trim().toLowerCase()}`,
      lakk: lakkGalmee.trim(),
      dh: dhaddacha.trim(),
      gosa: gosaDhimmaa.trim() || CASE_CATEGORY_LABELS[caseCategory],
      caseCategory,
      courtLevel,
      koodii: koodiiGalmee.trim(),
      auditDate,
      form: formKey,
      formKey,
      title: currentForm.title,
      scores: [...scores],
      sum: totals.sum,
      max: totals.maxPossible,
      pct: totals.pct,
      level: totals.level,
      cim: strengths,
      hanq: weaknesses,
      recs: recommendations,
      legalBases,
      panels: [...panelMembers] as [string, string, string],
      evidences,
      allForms: formStates,
      sourceFiles: uploads.map((u) => u.name),
      savedAt: new Date().toISOString(),
    };
    upsertRegistryRecord(record, false);
  };

  const handleLoadRegistryRecord = (rec: AuditRegistryRecord) => {
    const fKey = rec.formKey || rec.form;
    const lvl = rec.courtLevel || inferCourtLevelForForm(fKey);
    const cat = rec.caseCategory || inferCategoryForForm(fKey);
    setLoadedAuditId(rec.id);
    setCourtLevel(lvl);
    setCaseCategory(cat);
    setDhaddacha(rec.dh || '');
    setLakkGalmee(rec.lakk || '');
    setGosaDhimmaa(rec.gosa || '');
    setKoodiiGalmee(rec.koodii || '');
    setAuditDate(rec.auditDate || (rec.savedAt ? rec.savedAt.slice(0, 10) : todayAuditIsoDate()));
    setPanelMembers(rec.panels || ['', '', '']);
    setFormKey(fKey);
    setScores(rec.scores?.length ? [...rec.scores] : new Array(AUDIT_FORMS_QAJEELFAMA_14[fKey].criteria.length).fill(0));
    setStrengths(rec.cim || '');
    setWeaknesses(rec.hanq || '');
    setRecommendations(rec.recs || '');
    setLegalBases(rec.legalBases || '');
    setEvidences(rec.evidences || {});
    if (rec.allForms) setFormStates(rec.allForms);
    notify(`Galmeen ${rec.lakk} (${fKey}) gulaaluuf banameera.`, 'ok');
  };

  const handleDeleteRegistryRecord = (id: string) => {
    setRegistry((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveAuditRegistry(next);
      return next;
    });
    if (loadedAuditId === id) setLoadedAuditId(null);
  };

  // ---- Archive Export / Import (doobbaa-audit-archive-v2 schema compatible) ----
  const handleExportArchiveJson = () => {
    const payload = {
      schema: 'doobbaa-audit-archive-v2',
      exportedAt: new Date().toISOString(),
      court: 'Mana Murtii Aanaa Doobbaa',
      records: registry,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `odiitii_galmee_doobbaa_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify(`Kuusaan galmeewwan ${registry.length} bifa JSON tiin buufameera.`, 'ok');
  };

  const handleImportArchiveJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming: AuditRegistryRecord[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.records)
          ? parsed.records
          : [];
      if (!incoming.length) {
        notify('Faayila JSON keessatti galmeen odiitii hin argamne.', 'warn');
        return;
      }
      let added = 0;
      let skipped = 0;
      setRegistry((prev) => {
        const next = [...prev];
        for (const item of incoming) {
          if (!item || typeof item !== 'object') {
            skipped++;
            continue;
          }
          const fk = (item.formKey || item.form || 'Y-I') as AuditFormKey;
          const dup = findDuplicateAuditRecord(next, item.lakk || '', item.dh || '', fk);
          if (dup >= 0) {
            skipped++;
            continue;
          }
          next.push({
            ...item,
            id: item.id || `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            form: fk,
            formKey: fk,
          });
          added++;
        }
        saveAuditRegistry(next);
        return next;
      });
      notify(`Galmeewwan ${added} dabalamaniiru${skipped ? ` (${skipped} irra-deebii irra darbamaniiru)` : ''}.`, 'ok');
    } catch {
      notify('Faayilli JSON kun sirrii miti.', 'err');
    }
  };

  const handleExportCsv = () => {
    const csv = exportRegistryCsvString(registry);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cuunfaa_odiitii_sadarkaa_mana_murtii.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  // ---- Batch ZIP / Multi-File Queue ----
  const handleBatchFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    if (!batchAllowedForms.includes(batchFormKey)) {
      notify('Gosa galmee, sadarkaa fi unkaa sirrii filadhu.', 'warn');
      return;
    }

    const cap = Math.min(100, Math.max(1, batchMaxCap || 100));
    const currentCatSaved = new Set(
      registry.filter((r) => r.caseCategory === batchCategory).map((r) => r.caseKey || r.lakk)
    ).size;
    const currentQueued = batchQueue.filter((x) => x.category === batchCategory).length;
    let remaining = Math.max(0, cap - currentCatSaved - currentQueued);

    const addedItems: BatchQueueItem[] = [];
    let skipped = 0;

    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.rar')) {
        notify(`${file.name}: Faayilli .rar kallattiin browser keessatti hin banamu — gara .zip jijjiiri.`, 'err');
        continue;
      }
      if (lower.endsWith('.zip')) {
        if (file.size > MAX_ZIP_ARCHIVE_BYTES) {
          notify(`${file.name}: ZIP guddaan 300MB caale.`, 'err');
          continue;
        }
        try {
          const zip = await JSZip.loadAsync(file);
          const entries = Object.values(zip.files)
            .filter(
              (entry) =>
                !entry.dir &&
                !entry.name.split('/').pop()?.startsWith('.') &&
                /\.(pdf|docx|txt|md)$/i.test(entry.name)
            )
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
          if (!entries.length) {
            notify(`${file.name}: ZIP keessa PDF, DOCX ykn TXT hin argamne.`, 'warn');
            continue;
          }
          let extractedTotal = 0;
          for (const entry of entries) {
            if (remaining <= 0) {
              skipped++;
              continue;
            }
            const name = entry.name.split('/').pop() || 'document.pdf';
            const blob = await entry.async('blob');
            if (blob.size > MAX_SINGLE_FILE_BYTES) {
              skipped++;
              continue;
            }
            if (extractedTotal + blob.size > MAX_ZIP_TOTAL_BYTES) {
              notify('Waliigalli faayiloota ZIP 500MB caale; kan hafe dhiisi.', 'warn');
              break;
            }
            extractedTotal += blob.size;
            const type = /\.pdf$/i.test(name)
              ? 'application/pdf'
              : /\.docx$/i.test(name)
                ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                : 'text/plain';
            addedItems.push({
              id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              file: new File([blob], name, { type }),
              fileName: name,
              category: batchCategory,
              level: batchLevel,
              formKey: batchFormKey,
              caseNo: extractCaseNoFromFilename(name),
              status: 'pending',
            });
            remaining--;
          }
        } catch (err: any) {
          notify(`${file.name}: ZIP banuun hin milkoofne (${err?.message || 'dogoggora'}).`, 'err');
        }
      } else if (/\.(pdf|docx|txt|md)$/i.test(lower)) {
        if (remaining <= 0 || file.size > MAX_SINGLE_FILE_BYTES) {
          skipped++;
          continue;
        }
        addedItems.push({
          id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file,
          fileName: file.name,
          category: batchCategory,
          level: batchLevel,
          formKey: batchFormKey,
          caseNo: extractCaseNoFromFilename(file.name),
          status: 'pending',
        });
        remaining--;
      } else {
        notify(`Faayila hin deeggaramne: ${file.name}`, 'warn');
      }
    }

    if (addedItems.length) {
      setBatchQueue((prev) => [...prev, ...addedItems]);
      if (!activeBatchId) setActiveBatchId(addedItems[0].id);
      notify(
        `Faayiloonni ${addedItems.length} tarree batch keessatti galmeeffaman.${skipped ? ` (${skipped} irra darbamaniiru)` : ''}`,
        'ok'
      );
    }
  };

  const runSingleBatchItem = async (item: BatchQueueItem) => {
    if (!item.caseNo.trim()) {
      throw new Error('Lakkoofsa galmee sirreessi.');
    }
    if (!batchDivision.trim()) {
      throw new Error('Maaloo Dhaddacha galchi.');
    }
    setBatchQueue((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: 'running', error: '' } : x)));
    try {
      const { addedText } = await ingestSingleFile(item.file);
      if (!addedText.trim()) {
        throw new Error('Barruun galmee faayila kana keessaa hin argamne.');
      }
      setCourtLevel(item.level);
      setCaseCategory(item.category);
      setFormKey(item.formKey);
      setLakkGalmee(item.caseNo.trim());
      setDhaddacha(batchDivision.trim());
      setCaseText(addedText);

      const rec = await runAuditForForm(item.formKey, addedText, {
        lakk: item.caseNo.trim(),
        dh: batchDivision.trim(),
        cat: item.category,
        lvl: item.level,
      });
      if (!rec) throw new Error('Odiitiin hin kuufamne.');
      upsertRegistryRecord(rec, true);
      setBatchQueue((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: 'done', error: '' } : x)));
    } catch (err: any) {
      const msg = String(err?.message || 'Dogoggora').slice(0, 150);
      setBatchQueue((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: 'error', error: msg } : x)));
      throw err;
    }
  };

  const handleRunBatchAll = async () => {
    const pending = batchQueue.filter((x) => x.category === batchCategory && x.status !== 'done');
    if (!pending.length) {
      notify('Galmeen eegaa hin jiru.', 'warn');
      return;
    }
    setConfirmState({
      message: `Galmeewwan ${pending.length} kana tartiibaan odiitii AI gaggeessuu fi kuusuu barbaaddaa?`,
      onConfirm: async () => {
        setConfirmState(null);
        setIsBatchRunning(true);
        let done = 0;
        let okCount = 0;
        for (const item of pending) {
          setBatchProgress({
            done,
            total: pending.length,
            label: `Odiitii ${item.caseNo || item.fileName} (${done + 1}/${pending.length})`,
          });
          try {
            await runSingleBatchItem(item);
            okCount++;
          } catch {
            // Item marked error in queue
          }
          done++;
        }
        setBatchProgress({ done, total: pending.length, label: `Xumurame: ${okCount}/${pending.length}` });
        setIsBatchRunning(false);
        notify(`Odiitiin batch xumurame: ${okCount}/${pending.length} milkaa’e.`, 'ok');
      },
    });
  };

  // ---- 10% Reproducible Sampling Helper (Keew. 7–8) ----
  const handleRunSample = () => {
    if (sampleMode === 'registry') {
      if (!registry.length) {
        setSampleResult('Kuusaa galmeewwan kuufamanii keessa galmeen hin jiru; lakkoofsa waliigalaa (1..N) fayyadami.');
        return;
      }
      const res = generateDeterministicSample({
        totalCount: registry.length,
        seed: sampleSeed,
        caseLabels: registry.map((r) => `${r.lakk} · ${r.formKey || r.form}`),
      });
      setSampleSeed(res.seed);
      setSampleResult(res.summaryText);
      return;
    }

    const N = Number(sampleTotal) || 0;
    if (N < 1) {
      setSampleResult('Baay’ina galmeewwan xumuraman galchi (≥ 1).');
      return;
    }
    const res = generateDeterministicSample({
      totalCount: N,
      seed: sampleSeed,
    });
    setSampleSeed(res.seed);
    setSampleResult(res.summaryText);
  };

  const handleCopySampleResult = async () => {
    if (!sampleResult) return;
    try {
      await navigator.clipboard.writeText(sampleResult);
      setSampleCopied(true);
      setTimeout(() => setSampleCopied(false), 2000);
      notify('Bu’aan carraa %10 kopii godhameera.', 'ok');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = sampleResult;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setSampleCopied(true);
        setTimeout(() => setSampleCopied(false), 2000);
        notify('Bu’aan carraa %10 kopii godhameera.', 'ok');
      } catch {
        notify('Kopiin hin milkoofne — harkaan filadhaa kopii godhaa.', 'warn');
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  // ---- Offline Evidence Scan, Whitespace Cleanup, TXT Export, Sample & Reset ----
  const handleCleanWhitespace = () => {
    if (!caseText.trim()) {
      notify('Barreeffamni qulqulleeffamu hin jiru.', 'warn');
      return;
    }
    setCaseText(cleanAuditTextWhitespace(caseText));
    notify('Bakki duwwaan sirreeffameera; qabiyyeen ragaa hin jijjiiramne.', 'ok');
  };

  const handleRunOfflineEvidenceScan = () => {
    if (!caseText.trim()) {
      notify('Barbaacha ragaa (Offline) gaggeessuuf jalqaba barreeffama galmee galchi.', 'warn');
      return;
    }
    const res = runOfflineEvidenceScan(formKey, caseText, lawText);
    setEvidences(res.evidences);
    setAiAuditLog(
      `✓ Barbaacha Ragaa (Offline): ulaagaa ${res.matchedCriteriaCount}/${res.totalCriteriaCount} irratti himni ragaa argame — qabxii 1–5 paanaaliin haa mirkaneessu.`
    );
    notify(
      `Barbaachi ragaa xumurame: ulaagaawwan ${res.matchedCriteriaCount}/${res.totalCriteriaCount} irratti himni eeruu argameera.`,
      'ok'
    );
  };

  const handleExportSingleTxt = () => {
    const content = exportSingleAuditTxtString({
      formKey,
      dhaddacha,
      lakkGalmee,
      gosaDhimmaa: gosaDhimmaa || CASE_CATEGORY_LABELS[caseCategory],
      koodiiGalmee,
      auditDate,
      scores,
      evidences,
      strengths,
      weaknesses,
      recommendations,
      legalBases,
      panelMembers,
      sum: totals.sum,
      maxPossible: totals.maxPossible,
      pctStr: totals.pctStr,
      level: totals.level,
    });
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Odiitii_${formKey}_${(lakkGalmee || 'galmee').replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify('Gabaasni odiitii bifa (.txt) tiin buufameera.', 'ok');
  };

  const applySampleAuditCase = () => {
    const sampleCaseText = [
      '=== F.1 (Himannaa Abbaa Alangaa — Galmee Yakkaa Lakk. 04589/17) ===',
      'Mana Murtii Aanaa Doobbaa — Dhaddacha Yakkaa 1ffaa. Guyyaa 12/05/2017.',
      'Himataan Abbaa Alangaa Aanaa Doobbaa; Himatamaan Abebe Tolasaa. Yakki himatame: Hanna (Seera Yakkaa RDFI Lakk. 414/2004 Kwt 665(1)).',
      'Waamichi himatamaaf nagahee poolisiitiin dhaqqabeera; mirgi abukaattoo dhaabbachuu fi falmii afaanii mirkanaa’eera.',
      '=== F.2 (Gaggeessa Falmii fi Ragaalee) ===',
      'Himatamaan himannaan dubbifameefii mirga isaa eeggatee waakkate. Ragaan abbaa alangaa lamaa fi ragaan ittisaa tokko dhaga’aman.',
      'Beellamni guyyoota 15 keessatti kennamee ragoonni daangaa yeroo keessatti dhihaatan.',
      '=== F.3 (Murtii fi Adabbii) ===',
      'Manni murtii ragaa madaalee balleessummaa Kwt 665(1) jalatti murteesse. Qajeelfama Adabbii MMWF bu’uura godhachuun sababni adabbii salphisaa fi cimsuu ibsameera.',
      'Kanaan dura imaanaa ciraa baankiitti galfamee nagaheen galmee waliin walqabateera; mirgi ol’iyyannoo guyyaa 15 keessatti akka dhiyaatu dubbifame.',
    ].join('\n');

    handleClearUploads();
    setCourtLevel('district');
    setCaseCategory('criminal');
    setFormKey('Y-I');
    setDhaddacha('Dhaddacha Yakkaa 1ffaa');
    setLakkGalmee('04589/17');
    setGosaDhimmaa('Hanna — Seera Yakkaa Kwt 665(1)');
    setKoodiiGalmee('DB-FAKK-017');
    setAuditDate(todayAuditIsoDate());
    setPanelMembers(['Abbaa Seeraa A', 'Abbaa Seeraa B', 'Abbaa Seeraa C']);
    setScores(new Array(AUDIT_FORMS_QAJEELFAMA_14['Y-I'].criteria.length).fill(0));
    setCaseText(sampleCaseText);
    setStrengths('');
    setWeaknesses('');
    setRecommendations('');
    setLegalBases('Seera Yakkaa RDFI 414/2004 Kwt 665(1); SDFY 185/1961; Qajeelfama Adabbii MMWF.');
    setUnverifiedNote('');
    setLoadedAuditId(null);

    const scan = runOfflineEvidenceScan('Y-I', sampleCaseText, '');
    setEvidences(scan.evidences);
    setAiAuditLog(
      `✓ Fakkeenyi shaakalaa (Y-I) fe’ame: barbaachi ragaa offline ulaagaa ${scan.matchedCriteriaCount}/${scan.totalCriteriaCount} adda baaseera.`
    );
    notify(
      'Fakkeenyi galmee shaakalaa fe’ameera — qabxii 1–5 paanaaliin haa filatu ykn AI’n haa madaalu.',
      'ok'
    );
  };

  const handleLoadSample = () => {
    const hasExisting = Boolean(caseText.trim() || scores.some((s) => s !== 0) || lakkGalmee.trim());
    if (hasExisting) {
      setConfirmState({
        message: 'Galmee amma jiru irra fakkeenya shaakalaa fe’uu barbaaddaa?',
        onConfirm: () => {
          setConfirmState(null);
          applySampleAuditCase();
        },
      });
    } else {
      applySampleAuditCase();
    }
  };

  const performResetAudit = () => {
    handleClearUploads();
    setLoadedAuditId(null);
    setDhaddacha('');
    setLakkGalmee('');
    setGosaDhimmaa('');
    setKoodiiGalmee('');
    setAuditDate(todayAuditIsoDate());
    setPanelMembers(['', '', '']);
    setScores(new Array(AUDIT_FORMS_QAJEELFAMA_14[formKey].criteria.length).fill(0));
    setStrengths('');
    setWeaknesses('');
    setRecommendations('');
    setLegalBases('');
    setUnverifiedNote('');
    setEvidences({});
    setFormStates({});
    setCaseText('');
    setLawText('');
    setPagesData([]);
    setAiAuditLog(null);
    notify('Unkaan odiitii haaraatti qulqulleeffameera.', 'ok');
  };

  const handleResetAudit = () => {
    const hasData = Boolean(
      caseText.trim() || scores.some((s) => s !== 0) || lakkGalmee.trim() || Object.keys(evidences).length
    );
    if (hasData) {
      setConfirmState({
        message: 'Odeeffannoo galmee amma jiru hunda haquun odiitii haaraa jalqabuu barbaaddaa?',
        onConfirm: () => {
          setConfirmState(null);
          performResetAudit();
        },
      });
    } else {
      performResetAudit();
    }
  };

  // ---- Print Helpers (Zero window.open popups — renders into #legal-print-container) ----
  const handlePrintSheet = () => {
    setPrintMode('sheet');
    setTimeout(() => window.print(), 120);
  };

  const handlePrintArchiveReport = () => {
    setPrintMode('archive');
    setShowArchiveModal(true);
  };

  // ---- Level Summary Counters ----
  const levelSummaries = useMemo(() => {
    return (['district', 'appeal', 'cassation', 'execution', 'office'] as CourtLevel[]).map((lvl) => {
      const rows = registry.filter((r) => (r.courtLevel || inferCourtLevelForForm(r.formKey || r.form)) === lvl);
      const uniqueCases = new Set(rows.map((r) => r.caseKey || r.lakk));
      const sum = rows.reduce((a, r) => a + (Number(r.sum) || 0), 0);
      const max = rows.reduce((a, r) => a + (Number(r.max) || 0), 0);
      return {
        lvl,
        label: COURT_LEVEL_LABELS[lvl],
        caseCount: uniqueCases.size,
        formCount: rows.length,
        sum,
        max,
        pctText: max > 0 ? `${((sum / max) * 100).toFixed(1)}%` : 'N/A',
      };
    });
  }, [registry]);

  const selectedUpload = useMemo(
    () => uploads.find((u) => u.id === selectedUploadId) || uploads.find((u) => u.blobUrl) || null,
    [uploads, selectedUploadId]
  );

  return (
    <div
      className="space-y-6 animate-fadeIn"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer?.files?.length) {
          handleUploadFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Toast Banner */}
      {toast && (
        <div
          className={`no-print fixed bottom-20 md:bottom-6 right-4 z-[90] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold max-w-sm ${
            toast.tone === 'ok'
              ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100'
              : toast.tone === 'warn'
                ? 'bg-amber-950/95 border-amber-500/60 text-amber-100'
                : 'bg-rose-950/95 border-rose-500/60 text-rose-100'
          }`}
        >
          {toast.tone === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : toast.tone === 'warn' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="leading-snug">{toast.msg}</span>
        </div>
      )}

      {/* Top Court Header & Global Actions */}
      <div className="no-print bg-slate-900/95 border border-amber-500/35 rounded-2xl p-4 sm:p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  Odiitii Galmee Murtiin Booda — Mana Murtii Aanaa Doobbaa
                </h1>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Qajeelfama Lakk. 14/2013
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {currentLang === 'am'
                  ? 'ከውሳኔ በኋላ የመዝገብ ኦዲት (መመሪያ ቁ. 14/2013) — 12 ቅጾች፣ በማስረጃ የተረጋገጠ AI ግምገማ እና የA4 ህትመት'
                  : 'Uunkaawwan Odiitii 12 (HH-I hanga OF-I) · Madaallii ragaa jecha-jechaan mirkanaa’e · Maxxansa A4 fi kuusaa galmee'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handlePrintSheet}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>A4 Maxxansi / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleExportSingleTxt}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Gabaasa odiitii kanaa bifa TXT tiin buusi"
            >
              <FileDown className="w-3.5 h-3.5 text-emerald-400" />
              <span>Bu’aa (.txt)</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>Faayila Ol-fe’i</span>
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-200 border border-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>Fakkeenya</span>
            </button>
            <button
              type="button"
              onClick={handleResetAudit}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-200 border border-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 text-rose-400" />
              <span>Haaraa</span>
            </button>
            {uploads.some((u) => u.blobUrl) && (
              <button
                type="button"
                onClick={() => setViewerOpen((v) => !v)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/40 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{viewerOpen ? 'Sanada Cufi' : 'Sanada Ilaali'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Left Controls + Right Official A4 Audit Sheet */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (Controls, AI Server Settings, Uploads, Batch ZIP) */}
        <section className="no-print xl:col-span-5 space-y-4">
          {/* 1. AI Server Configuration & Quality Mode (Zero Browser API Keys) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>1 · Madda AI Server &amp; Haala Madaallii</span>
              </div>
              <button
                type="button"
                onClick={refreshProviderStatus}
                disabled={checkingStatus}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${checkingStatus ? 'animate-spin' : ''}`} />
                <span>Haala ilaali</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/30 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-emerald-300">Google Gemini</div>
                  <div className="text-[11px] text-slate-400">gemini-4-hydrogen (Server Proxy)</div>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                  {providerStatus.geminiReady ? 'QOPHAADHA' : 'HIN JIRU'}
                </span>
              </div>

              <label
                className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                  providerStatus.openaiReady
                    ? useDualProvider
                      ? 'bg-sky-950/50 border-sky-400/60'
                      : 'bg-slate-950 border-slate-700 hover:border-slate-500'
                    : 'bg-slate-950/50 border-slate-800 opacity-65 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="font-semibold text-sky-300">
                    Dual AI (+ OpenAI {providerStatus.openaiModel || 'GPT'})
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {providerStatus.openaiReady
                      ? 'Server irraa mirkanaa’e — Median qabxii'
                      : providerStatus.openaiBillingBlocked
                        ? 'OpenAI credit/quota yeroof cufameera'
                        : 'Server irratti hin banamne'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={useDualProvider && providerStatus.openaiReady}
                  disabled={!providerStatus.openaiReady}
                  onChange={(e) => setUseDualProvider(e.target.checked)}
                  className="accent-sky-400 w-4 h-4"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <label className="flex items-center gap-1.5 text-slate-200 cursor-pointer">
                <input
                  type="radio"
                  name="odiitii-mode"
                  checked={strictMode}
                  onChange={() => setStrictMode(true)}
                  className="accent-amber-400"
                />
                <span className="font-semibold text-amber-300">Madaallii Cimaa (Strict — Keew. 10)</span>
              </label>
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="odiitii-mode"
                  checked={!strictMode}
                  onChange={() => setStrictMode(false)}
                  className="accent-amber-400"
                />
                <span>Madaallii Waliigalaa (Balanced)</span>
              </label>
            </div>

            <p className="text-[11px] text-slate-400 bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-1.5">
              🔐 Nageenya: Furtuun API (Secrets) browser keessa hin galu; xiinxalli hundi karaa server mirkanaa’e raawwatama.
            </p>
          </div>

          {/* 2. Classification, Form Selection & File Upload */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Gavel className="w-4 h-4 text-amber-400" />
              <span>2 · Odeeffannoo Galmee &amp; Uunkaa Odiitii</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Sadarkaa Mana Murtii</label>
                <select
                  value={courtLevel}
                  onChange={(e) => handleCourtLevelChange(e.target.value as CourtLevel)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 outline-none focus:border-amber-400"
                >
                  {(Object.keys(COURT_LEVEL_LABELS) as CourtLevel[]).map((k) => (
                    <option key={k} value={k}>
                      {COURT_LEVEL_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Ramaddii Gosa Galmee</label>
                <select
                  value={caseCategory}
                  onChange={(e) => handleCaseCategoryChange(e.target.value as CaseCategory)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 outline-none focus:border-amber-400"
                >
                  {(Object.keys(CASE_CATEGORY_LABELS) as CaseCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {CASE_CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-300 mb-1">
                  Uunkaa Odiitii (Qajeelfama 14/2013 — Unkaawwan 12)
                </label>
                <select
                  value={formKey}
                  onChange={(e) => switchFormType(e.target.value as AuditFormKey)}
                  className="w-full rounded-xl bg-slate-950 border border-amber-500/40 text-amber-200 font-semibold px-3 py-2 outline-none focus:border-amber-400"
                >
                  {(allowedForms.length ? allowedForms : (Object.keys(AUDIT_FORMS_QAJEELFAMA_14) as AuditFormKey[])).map(
                    (k) => (
                      <option key={k} value={k}>
                        {AUDIT_FORMS_QAJEELFAMA_14[k].title}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Dhaddacha *</label>
                <input
                  type="text"
                  value={dhaddacha}
                  onChange={(e) => setDhaddacha(e.target.value)}
                  placeholder="fkn: Dhaddacha Yakkaa 1ffaa"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Lakkoofsa Galmee *</label>
                <input
                  type="text"
                  value={lakkGalmee}
                  onChange={(e) => setLakkGalmee(e.target.value)}
                  placeholder="fkn: 04589/17"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Ibsa Gosa Dhimmaa</label>
                <input
                  type="text"
                  value={gosaDhimmaa}
                  onChange={(e) => setGosaDhimmaa(e.target.value)}
                  placeholder="fkn: Falmii lafaa / Hannaa"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Koodii Galmee</label>
                <input
                  type="text"
                  value={koodiiGalmee}
                  onChange={(e) => setKoodiiGalmee(e.target.value)}
                  placeholder="fkn: DB-012"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 outline-none focus:border-amber-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-center gap-1.5 font-semibold text-slate-300 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  <span>Guyyaa Odiitii</span>
                </label>
                <input
                  type="date"
                  value={auditDate}
                  onChange={(e) => setAuditDate(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 outline-none focus:border-amber-400 tabular-nums"
                />
              </div>
            </div>

            {/* Panel Members */}
            <div className="pt-1">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Miseensota Paanaalii Odiitii (1–3)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {[0, 1, 2].map((i) => (
                  <input
                    key={i}
                    type="text"
                    value={panelMembers[i]}
                    onChange={(e) => {
                      const next = [...panelMembers] as [string, string, string];
                      next[i] = e.target.value;
                      setPanelMembers(next);
                    }}
                    placeholder={`Miseensa ${i + 1}`}
                    className="rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-2.5 py-1.5 outline-none focus:border-amber-400"
                  />
                ))}
              </div>
            </div>

            {/* Upload Files */}
            <div className="pt-2 border-t border-slate-800 space-y-2.5">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md,.csv,image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) handleUploadFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-200">
                  Sanada Galmee (PDF, Word .docx, Suuraa, TXT)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingFiles}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {uploadingFiles ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Faayila Filadhu</span>
                  </button>
                  {uploads.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearUploads}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/50 text-rose-300 text-xs cursor-pointer"
                      title="Faayiloota haqi"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {uploads.length > 0 && (
                <div className="space-y-1.5 bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 text-xs">
                  {uploads.map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-200 flex items-center gap-1.5">
                        {u.mime.startsWith('image/') ? (
                          <ImageIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        )}
                        <span className="truncate">{u.name}</span>
                        {u.pageCount ? (
                          <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                            ({u.pageCount} f.)
                          </span>
                        ) : null}
                        {u.warning && !u.extractedText ? (
                          <span className="text-[11px] text-amber-400 shrink-0">
                            · Barruu hin qabu
                          </span>
                        ) : null}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {u.mime.startsWith('image/') && (
                          <button
                            type="button"
                            onClick={() => handleVisionScanImage(u)}
                            disabled={uploadingFiles}
                            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 text-[11px] cursor-pointer"
                          >
                            OCR Scan
                          </button>
                        )}
                        {u.blobUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUploadId(u.id);
                              setViewerOpen(true);
                            }}
                            className="px-2 py-0.5 rounded bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 text-[11px] cursor-pointer"
                          >
                            Ilaali
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-semibold text-slate-300">
                    Barreeffama Galmee (Himannaa, Deebii, Ragaalee, Ajaja, Murtii)
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      Jecha {caseWordCount.toLocaleString()} · Qubee {caseText.length.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={handleCleanWhitespace}
                      disabled={!caseText.trim()}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-45 text-slate-200 border border-slate-700 text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      title="Bakka duwwaa fi sarara hin barbaachisne sirreessi (qabiyyee hin jijjiiru)"
                    >
                      <Eraser className="w-3 h-3 text-amber-400" />
                      <span>Bakka Duwwaa Sirreessi</span>
                    </button>
                  </div>
                </div>
                <textarea
                  value={caseText}
                  onChange={(e) => setCaseText(e.target.value)}
                  rows={6}
                  placeholder="Barruu galmee asitti barreessi/paste godhi ykn faayila ol-fe’i..."
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 p-2.5 text-xs leading-relaxed outline-none focus:border-amber-400"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Gorsa naamusaa: Dogoggora qubee fi bakka duwwaa qofa sirreessi; qabiyyee ragaa fi jecha galmee hin jijjiirin.
                </p>
              </div>

              <details className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 text-xs">
                <summary className="cursor-pointer font-semibold text-amber-300">
                  📚 Madda Seerotaa &amp; Qajeelfama (SEEROTA — Dirqama miti, qulqullina dabala)
                </summary>
                <div className="mt-2 space-y-2">
                  <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 space-y-1">
                    <div className="text-[11px] font-semibold text-sky-300">
                      Seerota Rogummaa Qaban (Barruu irraa eeraman — yaada jalqabaa qofa):
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-300">
                      {detectedLaws.map((law, idx) => (
                        <li key={idx}>{law}</li>
                      ))}
                    </ul>
                    <p className="text-[10px] text-amber-300/80">
                      Hubachiisa: Keewwata addaa madda mootummaa (Negarit / Megeleta Oromiyaa) irraa mirkaneessi.
                    </p>
                  </div>
                  <textarea
                    value={lawText}
                    onChange={(e) => setLawText(e.target.value)}
                    rows={3}
                    placeholder="Labsii, Seera Yakkaa/HH ykn Qajeelfama odiitii kanaaf barbaachisu asitti dabali..."
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 text-slate-100 p-2 text-xs outline-none focus:border-amber-400"
                  />
                </div>
              </details>

              {formKey !== 'OF-I' && caseCategory !== 'office' && (
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={includeOfficeFormInMulti}
                    onChange={(e) => setIncludeOfficeFormInMulti(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <span>Uunkaa Ofisaraa (OF-I) dabalataan waliin madaali</span>
                </label>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <button
                  type="button"
                  onClick={handleRunFullAudit}
                  disabled={isAuditing}
                  className="sm:col-span-7 py-2.5 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-colors whitespace-nowrap"
                >
                  {isAuditing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>AI’n Xiinxalaa Jira...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Odiitii AI’n Raawwadhu ({formKey})</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRunOfflineEvidenceScan}
                  disabled={isAuditing || !caseText.trim()}
                  className="sm:col-span-5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-sky-200 border border-sky-500/40 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  title="Network/API malee hima ragaa galmee keessaa barbaada (qabxii 1–5 ofumaan hin laatu)"
                >
                  <Search className="w-3.5 h-3.5 text-sky-400" />
                  <span>Ragaa Barbaadi (Offline)</span>
                </button>
              </div>

              {aiAuditLog && (
                <div className="text-[11px] font-mono text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">
                  {aiAuditLog}
                </div>
              )}
            </div>
          </div>

          {/* 3. Batch Audit Queue (ZIP / Multi-PDF/DOCX) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <FolderArchive className="w-4 h-4 text-indigo-400" />
                <span>3 · Odiitii Galmee Hedduu (Batch / ZIP)</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">ZIP · PDF · DOCX · TXT</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">Gosa Galmee Batch</label>
                <select
                  value={batchCategory}
                  onChange={(e) => handleBatchCategoryChange(e.target.value as CaseCategory)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-2.5 py-1.5"
                >
                  {(Object.keys(CASE_CATEGORY_LABELS) as CaseCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {CASE_CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Sadarkaa Batch</label>
                <select
                  value={batchLevel}
                  onChange={(e) => handleBatchLevelChange(e.target.value as CourtLevel)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-2.5 py-1.5"
                >
                  {(Object.keys(COURT_LEVEL_LABELS) as CourtLevel[]).map((k) => (
                    <option key={k} value={k}>
                      {COURT_LEVEL_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Unkaa Batch</label>
                <select
                  value={batchFormKey}
                  onChange={(e) => setBatchFormKey(e.target.value as AuditFormKey)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-2.5 py-1.5"
                >
                  {batchAllowedForms.length ? (
                    batchAllowedForms.map((k) => (
                      <option key={k} value={k}>
                        {k} — {AUDIT_FORMS_QAJEELFAMA_14[k].title.slice(0, 38)}
                      </option>
                    ))
                  ) : (
                    <option value="">Unkaan hin jiru</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Dhaddacha Batch</label>
                <input
                  type="text"
                  value={batchDivision}
                  onChange={(e) => setBatchDivision(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-2.5 py-1.5"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                ref={batchInputRef}
                type="file"
                multiple
                accept=".zip,.pdf,.docx,.txt,.md"
                className="hidden"
                onChange={handleBatchFileSelect}
              />
              <button
                type="button"
                onClick={() => batchInputRef.current?.click()}
                disabled={isBatchRunning}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                + Faayila / ZIP Dabali
              </button>
              <button
                type="button"
                onClick={handleRunBatchAll}
                disabled={isBatchRunning || !batchQueue.some((x) => x.category === batchCategory && x.status !== 'done')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
              >
                ▶ Hunda Odiitii Godhi
              </button>
              {batchQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBatchQueue((prev) => prev.filter((x) => x.status === 'done'))}
                  disabled={isBatchRunning}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  Qulqulleessi
                </button>
              )}
              <div className="ml-auto flex items-center gap-1 text-slate-400">
                <span>Cap:</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={batchMaxCap}
                  onChange={(e) => setBatchMaxCap(Math.min(100, Math.max(1, Number(e.target.value) || 100)))}
                  className="w-14 rounded bg-slate-950 border border-slate-700 px-1.5 py-0.5 text-slate-200 text-center tabular-nums"
                />
              </div>
            </div>

            {batchProgress && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>{batchProgress.label}</span>
                  <span className="font-mono tabular-nums">
                    {batchProgress.total ? Math.round((batchProgress.done / batchProgress.total) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{
                      width: `${batchProgress.total ? Math.round((batchProgress.done / batchProgress.total) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 divide-y divide-slate-800 text-xs">
              {!batchQueue.length ? (
                <div className="py-4 text-center text-slate-500">Faayilli tarree batch keessa hin jiru.</div>
              ) : (
                batchQueue.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`p-2 space-y-1 ${item.id === activeBatchId ? 'bg-indigo-950/35 ring-1 ring-inset ring-indigo-400/40' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveBatchId(item.id)}
                        className="text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <div className="font-semibold text-slate-200 truncate">
                          #{idx + 1} · {item.fileName}
                        </div>
                      </button>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          item.status === 'done'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : item.status === 'running'
                              ? 'bg-amber-500/20 text-amber-300'
                              : item.status === 'error'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={item.caseNo}
                        onChange={(e) =>
                          setBatchQueue((prev) =>
                            prev.map((x) => (x.id === item.id ? { ...x, caseNo: e.target.value } : x))
                          )
                        }
                        placeholder="Lakk. Galmee"
                        disabled={isBatchRunning}
                        className="flex-1 min-w-0 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => runSingleBatchItem(item).catch(() => {})}
                        disabled={isBatchRunning}
                        className="px-2 py-1 rounded bg-sky-600/25 text-sky-300 hover:bg-sky-600/40 cursor-pointer"
                      >
                        Run
                      </button>
                      <button
                        type="button"
                        onClick={() => setBatchQueue((prev) => prev.filter((x) => x.id !== item.id))}
                        disabled={isBatchRunning}
                        className="px-1.5 py-1 rounded text-rose-400 hover:bg-rose-950/50 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    {item.error && <p className="text-[11px] text-rose-300">{item.error}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Official Printable A4 Court Audit Sheet */}
        <section className="xl:col-span-7 flex flex-col items-center space-y-2">
          <div className="no-print w-full flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 px-1">
            <span>
              💡 Qabxii (1–5) cuqaasuun jijjiiri; &ldquo;N/A&rdquo; = ulaagaan galmee kanatti hin raawwatu (Keew. 10(6)).
            </span>
            <button
              type="button"
              onClick={handleSaveManualToRegistry}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
            >
              ➕ Galmee Kana Kuusaa Keessatti Kuusi
            </button>
          </div>

          <div
            id={printMode === 'sheet' ? 'legal-print-container' : undefined}
            className="bg-white w-full max-w-[210mm] min-h-[297mm] p-6 sm:p-10 shadow-2xl border border-slate-300 relative text-black overflow-hidden font-serif"
          >
            {/* Authentic Mana Murtii Aanaa Doobbaa Watermark */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
              <img
                src={doobbaaWatermarkImg}
                alt="Mana Murtii Aanaa Doobbaa"
                className="w-[410px] max-w-[80%] opacity-[0.07] object-contain"
              />
            </div>

            <div className="relative z-10 space-y-3">
              {/* Official Court Letterhead Banner */}
              <div className="border-b-2 border-black pb-3 text-center">
                <img
                  src={doobbaaBannerImg}
                  alt="Mana Murtii Aanaa Doobbaa"
                  className="mx-auto max-h-20 object-contain mb-1.5"
                />
                <div className="text-[11px] font-bold tracking-wide uppercase">
                  Mana Murtii Aanaa Doobbaa — Odiitii Galmee Murtiin Booda (Qajeelfama Lakk. 14/2013)
                </div>
              </div>

              <h2 className="text-center font-bold text-sm sm:text-base underline underline-offset-4 pt-1">
                {currentForm.title}
              </h2>

              {/* Metadata Block */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs pt-2">
                <div>
                  <span className="font-bold">1. Dhaddacha:</span>{' '}
                  <span className="border-b border-dotted border-black px-1">{dhaddacha || '___________________'}</span>
                </div>
                <div>
                  <span className="font-bold">2. Lakkoofsa galmee:</span>{' '}
                  <span className="border-b border-dotted border-black px-1">{lakkGalmee || '_______________'}</span>
                </div>
                <div>
                  <span className="font-bold">3. Gosa dhimmaa:</span>{' '}
                  <span className="border-b border-dotted border-black px-1">
                    {[CASE_CATEGORY_LABELS[caseCategory], gosaDhimmaa].filter(Boolean).join(' / ') || '_______________'}
                  </span>
                </div>
                <div>
                  <span className="font-bold">4. Koodii galmee:</span>{' '}
                  <span className="border-b border-dotted border-black px-1">{koodiiGalmee || '___________'}</span>
                </div>
                <div>
                  <span className="font-bold">5. Guyyaa odiitii:</span>{' '}
                  <span className="border-b border-dotted border-black px-1 tabular-nums">{auditDate || '___________'}</span>
                </div>
              </div>

              {/* Panel Table */}
              <div className="pt-1">
                <div className="font-bold text-xs mb-1">
                  6. Maqaa Miseensota Paanaalii Odiitii Galmee Gaggeessanii:
                </div>
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {[0, 1, 2].map((i) => (
                      <tr key={i}>
                        <td className="border border-black px-2 py-1 w-8 text-center font-bold">{i + 1}</td>
                        <td className="border border-black px-2 py-1">{panelMembers[i] || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Scale Legend & Completion Progress */}
              <div className="text-[11px] font-bold flex flex-wrap gap-3 bg-slate-50 border border-black/30 px-2.5 py-1.5">
                <span>1 = Daran Gad-aanaa</span>
                <span>2 = Gad-aanaa</span>
                <span>3 = Giddu-galeessa</span>
                <span>4 = Ol’aanaa</span>
                <span>5 = Daran Ol’aanaa</span>
              </div>

              <div className="no-print bg-slate-100 border border-slate-300 rounded px-2.5 py-1.5 text-[11px] font-sans space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-800 font-semibold tabular-nums">
                  <span>
                    Madaalame: {totals.completedCount}/{totals.totalCriteria} · Hafe: {totals.unscoredCount} · N/A: {totals.naCount}
                  </span>
                  <span className={totals.isComplete ? 'text-emerald-800' : 'text-amber-800'}>
                    {totals.isComplete ? '✓ Hundi guutameera' : `Ulaagaan ${totals.unscoredCount} hin guutamne`}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-300 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${totals.isComplete ? 'bg-emerald-600' : 'bg-amber-600'}`}
                    style={{
                      width: `${totals.totalCriteria ? Math.round((totals.completedCount / totals.totalCriteria) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>

              {/* Criteria Matrix */}
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black p-1.5 text-left w-[72%]">Ulaagaalee Odiitii</th>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <th key={v} className="border border-black p-1 text-center w-8 tabular-nums">
                        {v}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {currentForm.criteria.map((criterion, r) => {
                    const sc = scores[r] ?? 0;
                    const isNA = sc === -1;
                    const evList = evidences[r] || [];
                    const criterionLaw = currentForm.laws?.[r];
                    return (
                      <React.Fragment key={`${formKey}-${r}`}>
                        <tr>
                          <td
                            className={`border border-black p-1.5 leading-snug ${isNA ? 'opacity-50 line-through' : ''}`}
                          >
                            <span>
                              {r + 1}) {criterion}
                            </span>
                            <span className="no-print inline-flex items-center gap-1 ml-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setScores((prev) => prev.map((v, idx) => (idx === r ? (v === -1 ? 0 : -1) : v)))
                                }
                                className={`text-[10px] px-1.5 py-0.5 rounded border cursor-pointer ${
                                  isNA
                                    ? 'bg-amber-200 border-amber-600 text-black font-bold'
                                    : 'bg-slate-100 border-slate-300 text-slate-700'
                                }`}
                              >
                                N/A
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReAuditSingleCriterion(r)}
                                disabled={auditingCriterionIdx === r}
                                className="text-[10px] px-1.5 py-0.5 rounded border bg-indigo-50 border-indigo-300 text-indigo-800 font-semibold cursor-pointer"
                              >
                                {auditingCriterionIdx === r ? '...' : '🤖 AI'}
                              </button>
                            </span>
                            {criterionLaw && (
                              <div className="no-print text-[10px] font-sans text-slate-600 mt-0.5">
                                Seera: {criterionLaw}
                              </div>
                            )}
                          </td>
                          {[1, 2, 3, 4, 5].map((v) => {
                            const selected = sc === v;
                            return (
                              <td
                                key={v}
                                onClick={() =>
                                  setScores((prev) => prev.map((cur, idx) => (idx === r ? (cur === v ? 0 : v) : cur)))
                                }
                                className="border border-black p-1 text-center cursor-pointer select-none font-bold hover:bg-blue-100 tabular-nums"
                              >
                                {selected ? (
                                  <span className={v >= 4 ? 'text-emerald-700' : v === 3 ? 'text-amber-700' : 'text-rose-700'}>
                                    ✔
                                  </span>
                                ) : isNA && v === 3 ? (
                                  <span className="text-[10px] text-slate-500">N/A</span>
                                ) : (
                                  ''
                                )}
                              </td>
                            );
                          })}
                        </tr>
                        {evList.length > 0 && (
                          <tr className="no-print bg-slate-50">
                            <td colSpan={6} className="border border-slate-300 p-2 text-[11px] font-sans">
                              <details open={evList.some((x) => x.eval.status === 'offline_candidate')}>
                                <summary className="cursor-pointer font-semibold text-indigo-800">
                                  🔎 Ragaa &amp; Madaallii ({evList.length})
                                </summary>
                                <div className="mt-1.5 space-y-1">
                                  {evList.map((entry, k) => (
                                    <div key={k} className="leading-snug text-slate-800">
                                      <b>{entry.providerLabel}</b>:{' '}
                                      {entry.eval.status === 'no_evidence'
                                        ? '🔍 ragaan hin argamne'
                                        : entry.eval.status === 'offline_candidate'
                                          ? '🔎 Ragaa eeruu (Paanaaliin haa madaalu)'
                                          : entry.eval.status === 'not_applicable'
                                            ? 'N/A'
                                            : `${entry.eval.score}/5`}{' '}
                                      — {entry.eval.reason}{' '}
                                      {entry.eval.evidence && (
                                        <span className="italic text-slate-600">«{entry.eval.evidence}»</span>
                                      )}{' '}
                                      {entry.eval.law && (
                                        <span className="text-sky-800 font-medium">[{entry.eval.law}]</span>
                                      )}
                                      {entry.eval.pages?.length > 0 && (
                                        <span className="ml-1 font-mono text-[10px] bg-slate-200 px-1 rounded tabular-nums">
                                          Fuula: {entry.eval.pages.join(', ')}
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </details>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                  <tr className="bg-slate-50 font-bold">
                    <td className="border border-black p-1.5 text-right">
                      Ida’ama Qabxii (Applicable · N/A: {totals.naCount}):
                    </td>
                    <td colSpan={5} className="border border-black p-1.5 text-center tabular-nums">
                      {totals.sum} / {totals.maxPossible}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-bold">
                    <td className="border border-black p-1.5 text-right">Dhibbeentaa (%):</td>
                    <td colSpan={5} className="border border-black p-1.5 text-center tabular-nums">
                      {totals.pctStr}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-bold">
                    <td className="border border-black p-1.5 text-right">Sadarkaa Qulqullinaa (Keew. 10(7)):</td>
                    <td
                      colSpan={5}
                      className={`border border-black p-1.5 text-center ${
                        totals.maxPossible === 0 || !totals.isComplete
                          ? 'text-amber-800'
                          : totals.tone === 'good'
                            ? 'text-emerald-800'
                            : totals.tone === 'mid'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                      }`}
                    >
                      {totals.level}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Narrative Findings (Editable) */}
              <div className="space-y-2.5 text-xs pt-2">
                <div>
                  <label className="block font-bold mb-0.5">Ciminaalee gurguddoo galmichaa:</label>
                  <textarea
                    value={strengths}
                    onChange={(e) => setStrengths(e.target.value)}
                    rows={3}
                    className="w-full border border-black/40 p-1.5 leading-relaxed bg-transparent focus:bg-yellow-50/40 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-0.5">Hanqinaalee gurguddoo galmichaa:</label>
                  <textarea
                    value={weaknesses}
                    onChange={(e) => setWeaknesses(e.target.value)}
                    rows={3}
                    className="w-full border border-black/40 p-1.5 leading-relaxed bg-transparent focus:bg-yellow-50/40 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-0.5">
                    Yaada Sirreeffamaa / Tarkaanfii Fudhatamu:
                  </label>
                  <textarea
                    value={recommendations}
                    onChange={(e) => setRecommendations(e.target.value)}
                    rows={2}
                    placeholder="Gorsa sirreeffamaa gara fuulduraatti galmicharratti raawwatamu..."
                    className="w-full border border-black/40 p-1.5 leading-relaxed bg-transparent focus:bg-yellow-50/40 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-0.5">
                    Madda Seerota Rogummaa Qaban (Qajeelfama, Seera &amp; Murtiilee):
                  </label>
                  <textarea
                    value={legalBases}
                    onChange={(e) => setLegalBases(e.target.value)}
                    rows={3}
                    className="w-full border border-black/40 p-1.5 leading-relaxed bg-transparent focus:bg-yellow-50/40 outline-none"
                  />
                </div>
                {unverifiedNote && (
                  <div className="no-print border border-amber-500/60 bg-amber-50 text-amber-950 p-2 rounded text-[11px] whitespace-pre-wrap font-sans">
                    {unverifiedNote}
                  </div>
                )}
              </div>

              {/* Signatures */}
              <div className="pt-5 text-xs font-bold avoid-break-inside">
                <div>Mallattoo miseensota Paanaalii:</div>
                <div className="grid grid-cols-3 gap-5 mt-8">
                  <div className="border-t border-black pt-1 text-center">1. {panelMembers[0] || '____________________'}</div>
                  <div className="border-t border-black pt-1 text-center">2. {panelMembers[1] || '____________________'}</div>
                  <div className="border-t border-black pt-1 text-center">3. {panelMembers[2] || '____________________'}</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 4: Audit Registry, Court-Level Summaries, JSON/CSV Archive & 10% Sampling */}
      <section className="no-print bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-amber-400" />
            <h2 className="font-bold text-white text-sm sm:text-base">
              4 · Galmeewwan Odiitii Kuufaman &amp; Gabaasa Walitti Qabaa (Keew. 10(5), 20, 21)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleSaveManualToRegistry}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
            >
              ➕ Galmee Kuusi
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!registry.length}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 border border-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportArchiveJson}
              disabled={!registry.length}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 border border-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>Backup JSON</span>
            </button>
            <input
              ref={archiveImportRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImportArchiveJson}
            />
            <button
              type="button"
              onClick={() => archiveImportRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold cursor-pointer"
            >
              ⬆️ JSON Fe’i
            </button>
            <button
              type="button"
              onClick={handlePrintArchiveReport}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Gabaasa Walitti Qabaa</span>
            </button>
            {registry.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    message: 'Galmeewwan kuufaman hunda haquu barbaaddaa? Tarkaanfiin kun hin deebi’u.',
                    onConfirm: () => {
                      setConfirmState(null);
                      setRegistry([]);
                      saveAuditRegistry([]);
                      setLoadedAuditId(null);
                      notify('Galmeewwan kuufaman haqamaniiru.', 'ok');
                    },
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border border-rose-500/40 font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 inline mr-1" />
                <span>Haqi</span>
              </button>
            )}
          </div>
        </div>

        {/* Court-Level Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
          {levelSummaries.map((s) => (
            <div key={s.lvl} className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="font-bold text-amber-300">{s.label}</div>
              <div className="text-slate-400 mt-1 tabular-nums">
                Galmee: {s.caseCount} · Unkaa: {s.formCount}
              </div>
              <div className="font-mono font-bold text-white mt-1 tabular-nums">
                {s.sum}/{s.max} · {s.pctText}
              </div>
            </div>
          ))}
        </div>

        {/* Registry Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-950 text-slate-300">
              <tr>
                <th className="p-2.5 border-b border-slate-800">#</th>
                <th className="p-2.5 border-b border-slate-800">Lakk. Galmee</th>
                <th className="p-2.5 border-b border-slate-800">Uunkaa</th>
                <th className="p-2.5 border-b border-slate-800">Dhaddacha</th>
                <th className="p-2.5 border-b border-slate-800 tabular-nums">Qabxii</th>
                <th className="p-2.5 border-b border-slate-800 tabular-nums">%</th>
                <th className="p-2.5 border-b border-slate-800">Sadarkaa</th>
                <th className="p-2.5 border-b border-slate-800 text-right">Tarkaanfii</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-200">
              {!registry.length ? (
                <tr>
                  <td colSpan={8} className="p-5 text-center text-slate-500">
                    Galmeen kuufame hin jiru. Odiitii erga xumurtee booda &ldquo;Galmee Kuusi&rdquo; tuqi.
                  </td>
                </tr>
              ) : (
                registry.map((r, i) => {
                  const incomplete = r.scores?.some((s) => s === 0);
                  return (
                    <tr key={r.id} className="hover:bg-slate-800/40">
                      <td className="p-2.5 tabular-nums">{i + 1}</td>
                      <td className="p-2.5 font-semibold text-white">{r.lakk}</td>
                      <td className="p-2.5 font-mono text-amber-300">{r.formKey || r.form}</td>
                      <td className="p-2.5">{r.dh}</td>
                      <td className="p-2.5 font-mono tabular-nums">
                        {r.sum}/{r.max}
                      </td>
                      <td className="p-2.5 font-mono tabular-nums">
                        {incomplete ? '—' : r.max === 0 ? 'N/A' : `${Number(r.pct || 0).toFixed(1)}%`}
                      </td>
                      <td className="p-2.5">{r.level}</td>
                      <td className="p-2.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => handleLoadRegistryRecord(r)}
                          className="text-sky-400 hover:underline cursor-pointer"
                        >
                          Bani / sirreessi
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRegistryRecord(r.id)}
                          className="text-rose-400 hover:underline cursor-pointer"
                        >
                          Haqi
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 10% Reproducible Sampling Tool (Keew. 7–8) */}
        <div className="pt-3 border-t border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
              <Shuffle className="w-4 h-4 text-indigo-400" />
              <span>Baay’ina Galmee Odiitii Ta’u (Keew. 7–8): Mana Murtii Aanaa ≥ 10%</span>
            </div>
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSampleMode('count')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  sampleMode === 'count' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-300'
                }`}
              >
                Lakkoofsa (1..N)
              </button>
              <button
                type="button"
                onClick={() => setSampleMode('registry')}
                className={`px-2.5 py-1 rounded-md cursor-pointer tabular-nums ${
                  sampleMode === 'registry' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-300'
                }`}
              >
                Kuusaa Keessaa ({registry.length})
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2.5 text-xs">
            {sampleMode === 'count' && (
              <div>
                <label className="block text-slate-400 mb-1">Galmeewwan xumuraman (gosa tokko)</label>
                <input
                  type="number"
                  min={1}
                  value={sampleTotal}
                  onChange={(e) => setSampleTotal(e.target.value)}
                  placeholder="fkn: 45"
                  className="rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-1.5 w-40 outline-none focus:border-indigo-400 tabular-nums"
                />
              </div>
            )}
            <div>
              <label className="block text-slate-400 mb-1">Seed (Mirkaneessa irra-deebii)</label>
              <input
                type="text"
                value={sampleSeed}
                onChange={(e) => setSampleSeed(e.target.value)}
                placeholder="fkn: 2026-12-D45"
                className="rounded-xl bg-slate-950 border border-slate-700 text-slate-100 px-3 py-1.5 w-44 outline-none focus:border-indigo-400 font-mono"
              />
            </div>
            <button
              type="button"
              onClick={handleRunSample}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer whitespace-nowrap"
            >
              🎲 Carraan %10 Filadhu
            </button>
            {sampleResult && (
              <button
                type="button"
                onClick={handleCopySampleResult}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {sampleCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-sky-400" />}
                <span>{sampleCopied ? 'Kopii ta’e' : 'Kopii'}</span>
              </button>
            )}
          </div>
          {sampleResult && (
            <p className="text-xs text-emerald-300 font-medium font-mono bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              {sampleResult}
            </p>
          )}
        </div>
      </section>

      {/* Visual Document / PDF / Image Inspector Drawer */}
      {viewerOpen && selectedUpload && (
        <div className="no-print fixed top-16 right-0 bottom-0 w-full lg:w-[44vw] z-50 bg-slate-950 border-l border-slate-700 shadow-2xl flex flex-col">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-900 border-b border-slate-800 text-xs">
            <span className="font-bold text-white truncate">{selectedUpload.name}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              {selectedUpload.mime.startsWith('image/') && (
                <>
                  <button
                    type="button"
                    onClick={() => setImageRotation((r) => (r - 90 + 360) % 360)}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    title="Garagalchi"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageRotation((r) => (r + 90) % 360)}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    title="Garagalchi"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setViewerOpen(false)}
                className="p-1.5 rounded bg-rose-600/80 hover:bg-rose-600 text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto bg-slate-900 p-2 flex items-center justify-center">
            {selectedUpload.mime === 'application/pdf' && selectedUpload.blobUrl ? (
              <iframe
                src={selectedUpload.blobUrl}
                title={selectedUpload.name}
                className="w-full h-full min-h-[70vh] rounded bg-white"
              />
            ) : selectedUpload.blobUrl ? (
              <img
                src={selectedUpload.blobUrl}
                alt={selectedUpload.name}
                style={{ transform: `rotate(${imageRotation}deg)` }}
                className="max-w-full max-h-full object-contain transition-transform"
              />
            ) : null}
          </div>
        </div>
      )}

      {/* In-Page Confirm Modal (Replaces native confirm()) */}
      {confirmState && (
        <div className="no-print fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
              <div>
                <h3 className="font-bold text-white text-sm">Mirkaneessi</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{confirmState.message}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
              >
                Lakkii
              </button>
              <button
                type="button"
                onClick={confirmState.onConfirm}
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Eeyyee, itti fufi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Page Full Registry Print Report Modal (Replaces window.open()) */}
      {showArchiveModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4">
          <div className="bg-white text-black rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="no-print flex items-center justify-between px-5 py-3 bg-slate-100 border-b border-slate-300">
              <h3 className="font-bold text-sm text-slate-900">
                Gabaasa Odiitii Galmee Walitti Qabaa — Mana Murtii Aanaa Doobbaa
              </h3>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setPrintMode('archive');
                    setTimeout(() => window.print(), 100);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                >
                  🖨️ Maxxansi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowArchiveModal(false);
                    setPrintMode('sheet');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div
              id={printMode === 'archive' ? 'legal-print-container' : undefined}
              className="p-6 overflow-y-auto space-y-4 font-serif text-xs"
            >
              <div className="text-center border-b-2 border-black pb-2">
                <h2 className="text-base font-bold">
                  Mana Murtii Aanaa Doobbaa — Gabaasa Odiitii Galmee Murtiin Booda (Qajeelfama 14/2013)
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Guyyaa gabaasaa: {new Date().toLocaleDateString()} · Baay’ina galmeewwan kuufamanii: {registry.length}
                </p>
              </div>

              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="p-1.5 border border-black">#</th>
                    <th className="p-1.5 border border-black text-left">Lakk. Galmee</th>
                    <th className="p-1.5 border border-black text-left">Dhaddacha</th>
                    <th className="p-1.5 border border-black">Unkaa</th>
                    <th className="p-1.5 border border-black">Qabxii</th>
                    <th className="p-1.5 border border-black">%</th>
                    <th className="p-1.5 border border-black text-left">Sadarkaa</th>
                    <th className="p-1.5 border border-black text-left">Ciminaalee &amp; Hanqinaalee</th>
                  </tr>
                </thead>
                <tbody>
                  {registry.map((r, i) => {
                    const incomplete = r.scores?.some((s) => s === 0);
                    return (
                      <tr key={r.id}>
                        <td className="p-1.5 border border-black text-center tabular-nums">{i + 1}</td>
                        <td className="p-1.5 border border-black font-bold">{r.lakk}</td>
                        <td className="p-1.5 border border-black">{r.dh}</td>
                        <td className="p-1.5 border border-black text-center">{r.formKey || r.form}</td>
                        <td className="p-1.5 border border-black text-center tabular-nums">
                          {r.sum}/{r.max}
                        </td>
                        <td className="p-1.5 border border-black text-center tabular-nums">
                          {incomplete ? '—' : r.max === 0 ? 'N/A' : `${Number(r.pct || 0).toFixed(1)}%`}
                        </td>
                        <td className="p-1.5 border border-black">{r.level}</td>
                        <td className="p-1.5 border border-black">
                          {r.cim && (
                            <div>
                              <b>Cimina:</b> {r.cim}
                            </div>
                          )}
                          {r.hanq && (
                            <div className="mt-1">
                              <b>Hanqina:</b> {r.hanq}
                            </div>
                          )}
                          {r.recs && (
                            <div className="mt-1">
                              <b>Sirreeffama:</b> {r.recs}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OdiitiiGalmeeView;
