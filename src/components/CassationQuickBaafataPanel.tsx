import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Calculator,
  Check,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  Gavel,
  Info,
  Landmark,
  Moon,
  NotebookPen,
  Plus,
  Scale,
  Search,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { getAllUnifiedCassationCases, type UnifiedCassationCase } from '../services/unifiedCassationService';
import { FEDERAL_REFERENCE_INSTRUMENTS } from '../shared/federalReferenceDatabase';
import {
  buildRealCassationDirectorySummary,
  clampHubFontScale,
  filterCasesForDirectorySection,
  formatOfflineFileSize,
  listOfflinePdfs,
  loadQuickLegalNotes,
  OFFLINE_PDF_CATEGORIES,
  putOfflinePdfRecord,
  removeOfflinePdfRecord,
  saveQuickLegalNotes,
  searchVaultAndNotes,
  searchVerifiedArticlesAndCases,
  STORAGE_KEY_HUB_SCALE,
  STORAGE_KEY_HUB_SURFACE,
  validatePdfFileForVault,
  type DirectorySectionId,
  type DirectorySectionSummary,
  type OfflinePdfCategory,
  type OfflinePdfRecord,
  type QuickLegalNote,
} from '../services/cassationOfflineToolsService';
import { generateSingleFileCassationHtml } from '../services/singleIndexHtmlGenerator';
import { CourtFeeCalculator } from './CourtFeeCalculator';

export interface CassationQuickBaafataPanelProps {
  currentLang: Language;
  onOpenFullDecision?: (caseItem: UnifiedCassationCase) => void;
  onOpenStatute?: (statuteQuery: string, preferredFileNumber?: string) => void;
  onSendToExplain?: (query: string) => void;
  onNavigateToTemplates?: () => void;
  onNavigateToFeedSearch?: (query: string) => void;
}

type ActiveModalState =
  | null
  | { type: 'category'; sectionId: OfflinePdfCategory }
  | { type: 'add_pdf'; defaultCat: OfflinePdfCategory }
  | { type: 'pdf_viewer'; pdf: OfflinePdfRecord; returnTo: 'all' | OfflinePdfCategory }
  | { type: 'by_article' }
  | { type: 'fee_calc' }
  | { type: 'notes' }
  | { type: 'about' };

const INDEXED_TEMPLATE_COUNT = 6; // Verified built-in template categories in DocumentTemplatesView

export const CassationQuickBaafataPanel: React.FC<CassationQuickBaafataPanelProps> = ({
  currentLang,
  onOpenFullDecision,
  onOpenStatute,
  onSendToExplain,
  onNavigateToTemplates,
  onNavigateToFeedSearch,
}) => {
  const allCases = useMemo(() => getAllUnifiedCassationCases(), []);
  const totalVerifiedArticles = useMemo(
    () => FEDERAL_REFERENCE_INSTRUMENTS.reduce((acc, inst) => acc + inst.verifiedArticles.length, 0),
    []
  );

  // Scoped typography & reading contrast preferences
  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const saved = parseFloat(localStorage.getItem(STORAGE_KEY_HUB_SCALE) || '1');
      return clampHubFontScale(saved);
    } catch {
      return 1;
    }
  });
  const [paperLightMode, setPaperLightMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_HUB_SURFACE) === 'light';
    } catch {
      return false;
    }
  });

  // Search & modal state
  const [globalQuery, setGlobalQuery] = useState('');
  const [activeModal, setActiveModal] = useState<ActiveModalState>(null);

  // IndexedDB PDF Vault state
  const [pdfs, setPdfs] = useState<OfflinePdfRecord[]>([]);
  const [isLoadingPdfs, setIsLoadingPdfs] = useState(true);
  const [uploadCategory, setUploadCategory] = useState<OfflinePdfCategory>('published');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCaseNo, setUploadCaseNo] = useState('');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadFeedback, setUploadFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);
  const [confirmDeletePdfId, setConfirmDeletePdfId] = useState<string | null>(null);
  const [modalPdfFilter, setModalPdfFilter] = useState('');
  const [modalCaseFilter, setModalCaseFilter] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Blob Object URL lifecycle management for PDF preview
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  useEffect(() => {
    if (activeModal?.type === 'pdf_viewer') {
      const url = URL.createObjectURL(activeModal.pdf.blob);
      setPreviewObjectUrl(url);
      return () => {
        URL.revokeObjectURL(url);
        setPreviewObjectUrl(null);
      };
    }
    setPreviewObjectUrl(null);
    return undefined;
  }, [activeModal]);

  // Article lookup state
  const [articleQuery, setArticleQuery] = useState('');

  // Quick Notes state
  const [notes, setNotes] = useState<QuickLegalNote[]>(() => loadQuickLegalNotes());
  const [noteInputText, setNoteInputText] = useState('');
  const [noteCaseInput, setNoteCaseInput] = useState('');
  const [noteSearchQuery, setNoteSearchQuery] = useState('');
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setIsLoadingPdfs(true);
    listOfflinePdfs()
      .then((records) => {
        if (mounted) setPdfs(records);
      })
      .finally(() => {
        if (mounted) setIsLoadingPdfs(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const updateScale = (delta: number) => {
    const next = clampHubFontScale(fontScale + delta);
    setFontScale(next);
    try {
      localStorage.setItem(STORAGE_KEY_HUB_SCALE, String(next));
    } catch {
      // ignore
    }
  };

  const toggleSurfaceTheme = () => {
    const next = !paperLightMode;
    setPaperLightMode(next);
    try {
      localStorage.setItem(STORAGE_KEY_HUB_SURFACE, next ? 'light' : 'dark');
    } catch {
      // ignore
    }
  };

  const sections = useMemo(
    () =>
      buildRealCassationDirectorySummary({
        cases: allCases,
        pdfs,
        notesCount: notes.length,
        verifiedArticlesCount: totalVerifiedArticles,
        templatesCount: INDEXED_TEMPLATE_COUNT,
      }),
    [allCases, pdfs, notes.length, totalVerifiedArticles]
  );

  // Global search across sections, offline PDFs, notes, and direct cases
  const filteredSections = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((s) => {
      const hay = `${s.title.om} ${s.title.am} ${s.title.en} ${s.description.om} ${s.keywords}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });
  }, [sections, globalQuery]);

  const vaultSearchMatches = useMemo(() => {
    if (!globalQuery.trim()) return { pdfs: [] as OfflinePdfRecord[], notes: [] as QuickLegalNote[], cases: [] as UnifiedCassationCase[] };
    const vn = searchVaultAndNotes(globalQuery, pdfs, notes);
    const { cases } = searchVerifiedArticlesAndCases(globalQuery, allCases, 0, 8);
    return { pdfs: vn.pdfs.slice(0, 8), notes: vn.notes.slice(0, 8), cases };
  }, [globalQuery, pdfs, notes, allCases]);

  const articleLookupResults = useMemo(
    () => searchVerifiedArticlesAndCases(articleQuery, allCases, 24, 24),
    [articleQuery, allCases]
  );

  const filteredNotesInModal = useMemo(() => {
    const q = noteSearchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) => `${n.text} ${n.caseNo || ''} ${n.dateStr}`.toLowerCase().includes(q));
  }, [notes, noteSearchQuery]);

  const openSectionModal = (id: DirectorySectionId) => {
    setModalPdfFilter('');
    setModalCaseFilter('');
    setConfirmDeletePdfId(null);
    setConfirmDeleteNoteId(null);
    if (id === 'by_article') {
      setActiveModal({ type: 'by_article' });
      return;
    }
    if (id === 'fee_calc') {
      setActiveModal({ type: 'fee_calc' });
      return;
    }
    if (id === 'notes') {
      setActiveModal({ type: 'notes' });
      return;
    }
    if (id === 'about') {
      setActiveModal({ type: 'about' });
      return;
    }
    setActiveModal({ type: 'category', sectionId: id });
  };

  const handleSavePdfUpload = async () => {
    if (pendingFiles.length === 0) {
      setUploadFeedback({
        kind: 'err',
        text: currentLang === 'am' ? 'እባክዎ መጀመሪያ PDF ፋይል ይምረጡ።' : 'Maaloo dura faayila PDF filadhu.',
      });
      return;
    }

    for (const file of pendingFiles) {
      const check = validatePdfFileForVault(file);
      if (!check.valid) {
        setUploadFeedback({
          kind: 'err',
          text: currentLang === 'en' ? check.reasonEn || 'Invalid PDF file' : check.reasonOm || 'Faayilli sirrii miti.',
        });
        return;
      }
    }

    setIsSavingPdf(true);
    setUploadFeedback(null);
    try {
      const dateStr = new Date().toLocaleDateString('en-GB');
      for (let i = 0; i < pendingFiles.length; i += 1) {
        const file = pendingFiles[i];
        await putOfflinePdfRecord({
          id: `pdf_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          category: uploadCategory,
          title:
            pendingFiles.length === 1 && uploadTitle.trim()
              ? uploadTitle.trim()
              : file.name.replace(/\.pdf$/i, ''),
          caseNo: uploadCaseNo.trim(),
          fileName: file.name,
          size: file.size,
          dateStr,
          createdAt: Date.now() + i,
          blob: file,
        });
      }

      const fresh = await listOfflinePdfs();
      setPdfs(fresh);
      setPendingFiles([]);
      setUploadTitle('');
      setUploadCaseNo('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadFeedback({
        kind: 'ok',
        text: `${pendingFiles.length} faayilli PDF milkaa'inaan kuufameera.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'PDF kuusuun hin danda\'amne.';
      setUploadFeedback({ kind: 'err', text: msg });
    } finally {
      setIsSavingPdf(false);
    }
  };

  const handleDownloadPdf = (pdf: OfflinePdfRecord) => {
    const url = URL.createObjectURL(pdf.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = pdf.fileName || 'murtee.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownloadSingleFile = (asText: boolean) => {
    const html = generateSingleFileCassationHtml({ cases: allCases });
    const blob = new Blob([html], {
      type: asText ? 'text/plain;charset=utf-8' : 'text/html;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = asText ? 'SeeraAI_Pro_Single_Index_HTML.txt' : 'index.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDeletePdf = async (id: string) => {
    await removeOfflinePdfRecord(id);
    const fresh = await listOfflinePdfs();
    setPdfs(fresh);
    setConfirmDeletePdfId(null);
  };

  const handleAddNote = () => {
    const cleanText = noteInputText.trim();
    if (!cleanText) return;
    const next: QuickLegalNote[] = [
      {
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: cleanText,
        caseNo: noteCaseInput.trim() || undefined,
        dateStr: new Date().toLocaleDateString('en-GB'),
        createdAt: Date.now(),
      },
      ...notes,
    ];
    setNotes(next);
    saveQuickLegalNotes(next);
    setNoteInputText('');
    setNoteCaseInput('');
  };

  const handleDeleteNote = (id: string) => {
    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    saveQuickLegalNotes(next);
    setConfirmDeleteNoteId(null);
  };

  const getSectionIcon = (id: DirectorySectionId) => {
    switch (id) {
      case 'published':
        return <BookOpen className="w-5 h-5" />;
      case 'criminal':
        return <Gavel className="w-5 h-5" />;
      case 'seven_judges':
        return <Landmark className="w-5 h-5" />;
      case 'women_children':
        return <Users className="w-5 h-5" />;
      case 'unpublished':
        return <FolderOpen className="w-5 h-5" />;
      case 'hof':
        return <FileText className="w-5 h-5" />;
      case 'by_article':
        return <Search className="w-5 h-5" />;
      case 'forms':
        return <FileCheck2 className="w-5 h-5" />;
      case 'fee_calc':
        return <Calculator className="w-5 h-5" />;
      case 'notes':
        return <NotebookPen className="w-5 h-5" />;
      case 'about':
        return <Info className="w-5 h-5" />;
      default:
        return <Scale className="w-5 h-5" />;
    }
  };

  const formatSectionMetaLine = (sec: DirectorySectionSummary): string => {
    const parts: string[] = [];
    if (sec.id === 'fee_calc') {
      parts.push('Oromiyaa Dambii 2015/2016');
      return parts.join(' · ');
    }
    if (sec.id === 'about') {
      parts.push('Federaala · Oromiyaa · Offline');
      return parts.join(' · ');
    }
    if (sec.id === 'by_article') {
      parts.push(`${sec.indexedCount ?? 0} Keewwata Mirkanaa'e`);
      return parts.join(' · ');
    }
    if (sec.id === 'forms') {
      parts.push(`${sec.indexedCount ?? 0} Gosa Unkaa`);
      if (sec.userPdfCount > 0) parts.push(`${sec.userPdfCount} PDF`);
      return parts.join(' · ');
    }
    if (sec.id === 'notes') {
      parts.push(`${sec.indexedCount ?? 0} Yaadannoo`);
      return parts.join(' · ');
    }
    parts.push(`${sec.indexedCount ?? 0} Galmee Indexii`);
    if (sec.supportsPdf) {
      parts.push(`${sec.userPdfCount} PDF Offline`);
    }
    return parts.join(' · ');
  };

  const decisionSections = filteredSections.filter((s) => s.group === 'decisions');
  const featuredDecision = decisionSections.find((s) => s.featured);
  const gridDecisions = decisionSections.filter((s) => !s.featured);
  const toolSections = filteredSections.filter((s) => s.group === 'tools');

  // Theme tokens scoped cleanly to this container
  const surfaceShell = paperLightMode
    ? 'bg-slate-50 text-slate-900 border-slate-200'
    : 'bg-slate-900 text-slate-100 border-slate-800';
  const surfaceCard = paperLightMode
    ? 'bg-white text-slate-900 border-slate-200 hover:border-amber-500/70'
    : 'bg-slate-950 text-slate-100 border-slate-800 hover:border-amber-500/60';
  const surfaceMuted = paperLightMode ? 'text-slate-600' : 'text-slate-400';
  const inputClasses = paperLightMode
    ? 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
    : 'bg-slate-950 border-slate-800 text-slate-100 placeholder-slate-500';
  const controlBtn = paperLightMode
    ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
    : 'bg-slate-950 border-slate-800 text-slate-200 hover:bg-slate-800';

  const currentModalCategoryCases = useMemo(() => {
    if (activeModal?.type !== 'category') return [];
    const base = filterCasesForDirectorySection(activeModal.sectionId, allCases);
    const q = modalCaseFilter.trim().toLowerCase();
    if (!q) return base;
    return base.filter((c) =>
      `${c.fileNumber} ${c.volumeLabel} ${c.parties.om} ${c.legalIssue.om} ${c.bindingPrinciple.om} ${c.statutoryProvisions.join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [activeModal, allCases, modalCaseFilter]);

  const currentModalCategoryPdfs = useMemo(() => {
    if (activeModal?.type !== 'category') return [];
    const base = pdfs.filter((p) => p.category === activeModal.sectionId);
    const q = modalPdfFilter.trim().toLowerCase();
    if (!q) return base;
    return base.filter((p) => `${p.title} ${p.caseNo} ${p.fileName}`.toLowerCase().includes(q));
  }, [activeModal, pdfs, modalPdfFilter]);

  return (
    <div
      className={`rounded-3xl border p-6 sm:p-8 shadow-xl space-y-6 transition-colors ${surfaceShell}`}
      style={{ fontSize: `${Math.round(fontScale * 100)}%` }}
    >
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200/20">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight" style={{ textWrap: 'balance' }}>
            {currentLang === 'am'
              ? 'የሰበር ውሳኔዎች ማውጫና ከመስመር ውጭ PDF መዝገብ'
              : currentLang === 'en'
              ? 'Cassation Directory, Offline PDF Vault & Court Tools'
              : 'Baafata Murteewwan Ijibbaataa fi Kuusaa PDF Offline'}
          </h2>
          <p className={`text-xs sm:text-sm tabular-nums ${surfaceMuted}`}>
            {allCases.length.toLocaleString()} Galmee Indexii · {totalVerifiedArticles} Keewwata Mirkanaa&apos;e · {pdfs.length} PDF Offline · {notes.length} Yaadannoo
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => updateScale(-0.08)}
            title="Qubee xiqqeessi"
            aria-label="Qubee xiqqeessi"
            className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${controlBtn}`}
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => updateScale(0.08)}
            title="Qubee guddisi"
            aria-label="Qubee guddisi"
            className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${controlBtn}`}
          >
            A+
          </button>
          <button
            type="button"
            onClick={toggleSurfaceTheme}
            title={paperLightMode ? 'Dark mode' : 'Light paper mode'}
            aria-label="Toggle reading contrast mode"
            className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${controlBtn}`}
          >
            {paperLightMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            <span>{paperLightMode ? 'Dark' : 'Light'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadSingleFile(false)}
            title="App guutuu akka index.html tokkootti buufadhu"
            className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${controlBtn}`}
          >
            <Download className="w-4 h-4" />
            <span>index.html</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadSingleFile(true)}
            title="Koodii single index.html guutuu bifa .txt buufadhu"
            className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${controlBtn}`}
          >
            <Download className="w-4 h-4" />
            <span>HTML (.txt)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setUploadCategory('published');
              setUploadFeedback(null);
              setActiveModal({ type: 'add_pdf', defaultCat: 'published' });
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Plus className="w-4 h-4" />
            <span>PDF Dabali</span>
          </button>
        </div>
      </div>

      {/* Unified Search Input */}
      <div className="space-y-3">
        <div className="relative">
          <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${surfaceMuted}`} />
          <input
            type="text"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="Kutaalee, PDF dhuunfaa, yaadannoo, ykn lakk. galmee barbaadi..."
            aria-label="Kutaalee, PDF fi galmee barbaadi"
            className={`w-full pl-10 pr-10 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${inputClasses}`}
          />
          {globalQuery && (
            <button
              type="button"
              onClick={() => setGlobalQuery('')}
              aria-label="Barbaacha haqi"
              className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg cursor-pointer ${surfaceMuted}`}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Direct cross-vault hits when user types */}
        {globalQuery.trim().length > 0 &&
          (vaultSearchMatches.cases.length > 0 ||
            vaultSearchMatches.pdfs.length > 0 ||
            vaultSearchMatches.notes.length > 0) && (
            <div className={`rounded-2xl border p-4 space-y-3 ${surfaceCard}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
                  Bu&apos;aa Barbaachaa Kallattii (Galmee, PDF & Yaadannoo)
                </span>
                {onNavigateToFeedSearch && (
                  <button
                    type="button"
                    onClick={() => onNavigateToFeedSearch(globalQuery.trim())}
                    className="text-xs font-semibold text-amber-500 hover:underline cursor-pointer"
                  >
                    Barbaacha Guutuutti Bani →
                  </button>
                )}
              </div>

              {vaultSearchMatches.cases.length > 0 && (
                <div className="space-y-1.5">
                  <p className={`text-xs font-semibold ${surfaceMuted}`}>
                    Murteewwan Indexii ({vaultSearchMatches.cases.length})
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {vaultSearchMatches.cases.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onOpenFullDecision?.(c)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${surfaceCard}`}
                      >
                        <div className="text-xs font-bold tabular-nums">
                          Galmee Lakk. {c.fileNumber} · {c.volumeLabel}
                        </div>
                        <div className={`text-xs truncate mt-0.5 ${surfaceMuted}`}>
                          {c.parties.om} — {c.bindingPrinciple.om}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {vaultSearchMatches.pdfs.length > 0 && (
                <div className="space-y-1.5">
                  <p className={`text-xs font-semibold ${surfaceMuted}`}>
                    Faayiloota PDF Offline ({vaultSearchMatches.pdfs.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {vaultSearchMatches.pdfs.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setActiveModal({ type: 'pdf_viewer', pdf: p, returnTo: p.category })}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${surfaceCard}`}
                      >
                        <Eye className="w-3.5 h-3.5 text-amber-500" />
                        <span>{p.title}</span>
                        {p.caseNo && <span className={surfaceMuted}>· #{p.caseNo}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {vaultSearchMatches.notes.length > 0 && (
                <div className="space-y-1.5">
                  <p className={`text-xs font-semibold ${surfaceMuted}`}>
                    Yaadannoo Koo ({vaultSearchMatches.notes.length})
                  </p>
                  <div className="space-y-1">
                    {vaultSearchMatches.notes.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => setActiveModal({ type: 'notes' })}
                        className={`w-full p-2.5 rounded-xl border text-left text-xs cursor-pointer ${surfaceCard}`}
                      >
                        <span className="font-semibold">{n.text}</span>
                        <span className={`ml-2 ${surfaceMuted}`}>
                          {n.caseNo ? `Galmee ${n.caseNo} · ` : ''}
                          {n.dateStr}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
      </div>

      {/* Section 1: Decisions */}
      {decisionSections.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-500" />
              <span>Murteewwan & Keewwataan Barbaadi</span>
            </h3>
            <span className={`text-xs tabular-nums ${surfaceMuted}`}>
              {isLoadingPdfs ? 'Kuusaa PDF dubbisaa jira...' : `${pdfs.length} PDF kuufame`}
            </span>
          </div>

          {featuredDecision && (
            <button
              type="button"
              onClick={() => openSectionModal(featuredDecision.id)}
              className={`w-full p-5 rounded-2xl border text-left cursor-pointer transition-colors flex items-center gap-4 ${surfaceCard}`}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white"
                style={{ backgroundColor: featuredDecision.accentColor }}
              >
                {getSectionIcon(featuredDecision.id)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-base font-bold">
                  {featuredDecision.title[currentLang] || featuredDecision.title.om}
                </div>
                <p className={`text-xs mt-0.5 tabular-nums ${surfaceMuted}`}>
                  {formatSectionMetaLine(featuredDecision)}
                </p>
                <p className={`text-xs mt-1 line-clamp-1 ${surfaceMuted}`}>
                  {featuredDecision.description[currentLang] || featuredDecision.description.om}
                </p>
              </div>
            </button>
          )}

          {gridDecisions.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {gridDecisions.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => openSectionModal(sec.id)}
                  className={`p-4 rounded-2xl border text-left cursor-pointer transition-colors flex flex-col justify-between gap-3 ${surfaceCard}`}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                    style={{ backgroundColor: sec.accentColor }}
                  >
                    {getSectionIcon(sec.id)}
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold leading-snug">
                      {sec.title[currentLang] || sec.title.om}
                    </h4>
                    <p className={`text-xs tabular-nums ${surfaceMuted}`}>
                      {formatSectionMetaLine(sec)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Section 2: Legal Tools */}
      {toolSections.length > 0 && (
        <section className="space-y-4 pt-2">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-emerald-500" />
              <span>Meeshaalee Seeraa</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {toolSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => openSectionModal(sec.id)}
                className={`p-4 rounded-2xl border text-left cursor-pointer transition-colors flex flex-col justify-between gap-3 ${surfaceCard}`}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                  style={{ backgroundColor: sec.accentColor }}
                >
                  {getSectionIcon(sec.id)}
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold leading-snug">
                    {sec.title[currentLang] || sec.title.om}
                  </h4>
                  <p className={`text-xs tabular-nums ${surfaceMuted}`}>
                    {formatSectionMetaLine(sec)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {filteredSections.length === 0 &&
        vaultSearchMatches.cases.length === 0 &&
        vaultSearchMatches.pdfs.length === 0 &&
        vaultSearchMatches.notes.length === 0 && (
          <div className={`p-8 rounded-2xl border text-center space-y-2 ${surfaceCard}`}>
            <p className="text-sm font-bold">Kutaan ykn galmeen barbaaddan hin argamne.</p>
            <p className={`text-xs ${surfaceMuted}`}>Jecha biraa yaalaa yookiin barbaacha haqaa.</p>
          </div>
        )}

      {/* Interactive Modal Sheet */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div
            className={`w-full max-w-4xl max-h-[88vh] overflow-hidden rounded-3xl border shadow-2xl flex flex-col ${surfaceShell}`}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200/20 flex items-center justify-between gap-4">
              <h3 className="text-base sm:text-lg font-bold truncate">
                {activeModal.type === 'category'
                  ? OFFLINE_PDF_CATEGORIES[activeModal.sectionId][currentLang] ||
                    OFFLINE_PDF_CATEGORIES[activeModal.sectionId].om
                  : activeModal.type === 'add_pdf'
                  ? 'PDF Murtee Offline Dabali'
                  : activeModal.type === 'pdf_viewer'
                  ? activeModal.pdf.title || activeModal.pdf.fileName
                  : activeModal.type === 'by_article'
                  ? 'Keewwataan Barbaadi (Federal Reference & Cassation)'
                  : activeModal.type === 'fee_calc'
                  ? 'Herrega Kaffaltii Abbaa Seerummaa (Dambii 2015/2016)'
                  : activeModal.type === 'notes'
                  ? 'Yaadannoo Koo (Offline Notes)'
                  : "Waa'ee Baafataa fi Madda Seeraa"}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Cufi"
                className={`p-2 rounded-xl border cursor-pointer transition-colors ${controlBtn}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* 1. CATEGORY MODAL (Real Cases + Real Offline PDFs) */}
              {activeModal.type === 'category' && (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className={`text-xs sm:text-sm ${surfaceMuted}`}>
                      {sections.find((s) => s.id === activeModal.sectionId)?.description[currentLang] ||
                        sections.find((s) => s.id === activeModal.sectionId)?.description.om}
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      {activeModal.sectionId === 'forms' && onNavigateToTemplates && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            onNavigateToTemplates();
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Unkaalee Guutuu Bani</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUploadCategory(activeModal.sectionId);
                          setUploadFeedback(null);
                          setActiveModal({ type: 'add_pdf', defaultCat: activeModal.sectionId });
                        }}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>PDF Dabali</span>
                      </button>
                    </div>
                  </div>

                  {/* Offline PDFs in this category */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider">
                        Faayiloota PDF Offline ({currentModalCategoryPdfs.length})
                      </h4>
                      {pdfs.some((p) => p.category === activeModal.sectionId) && (
                        <input
                          type="text"
                          value={modalPdfFilter}
                          onChange={(e) => setModalPdfFilter(e.target.value)}
                          placeholder="PDF kana keessa barbaadi..."
                          className={`px-3 py-1.5 rounded-lg border text-xs w-56 ${inputClasses}`}
                        />
                      )}
                    </div>

                    {currentModalCategoryPdfs.length === 0 ? (
                      <p className={`text-xs ${surfaceMuted}`}>
                        Kutaa kana keessa hanga ammaatti faayilli PDF dhuunfaa hin dabalame.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {currentModalCategoryPdfs.map((pdf) => (
                          <div key={pdf.id} className={`p-3.5 rounded-2xl border space-y-2.5 ${surfaceCard}`}>
                            <div>
                              <div className="text-sm font-bold truncate">{pdf.title || pdf.fileName}</div>
                              <div className={`text-xs tabular-nums ${surfaceMuted}`}>
                                {pdf.caseNo ? `Galmee ${pdf.caseNo} · ` : ''}
                                {formatOfflineFileSize(pdf.size)} · {pdf.dateStr}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveModal({
                                    type: 'pdf_viewer',
                                    pdf,
                                    returnTo: activeModal.sectionId,
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Ilaali / Bani</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadPdf(pdf)}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${controlBtn}`}
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Buufadhu</span>
                              </button>
                              {confirmDeletePdfId === pdf.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePdf(pdf.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                                  >
                                    Mirkaneessi
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeletePdfId(null)}
                                    className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${controlBtn}`}
                                  >
                                    Dhiisi
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePdfId(pdf.id)}
                                  className="px-2.5 py-1.5 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Haqi</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Indexed Cases in this category */}
                  {activeModal.sectionId !== 'forms' && (
                    <div className="space-y-3 pt-2 border-t border-slate-200/20">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider tabular-nums">
                          Murteewwan Indexii Qabatamaa ({currentModalCategoryCases.length})
                        </h4>
                        <input
                          type="text"
                          value={modalCaseFilter}
                          onChange={(e) => setModalCaseFilter(e.target.value)}
                          placeholder="Lakk. galmee ykn jechaan calali..."
                          className={`px-3 py-1.5 rounded-lg border text-xs sm:w-64 ${inputClasses}`}
                        />
                      </div>

                      {currentModalCategoryCases.length === 0 ? (
                        <div className={`p-4 rounded-2xl border text-xs ${surfaceCard}`}>
                          <p className="font-semibold">
                            Kuusaa JSON yeroo ammaa keessatti kutaan kun galmee addaa hin argamsiisne.
                          </p>
                          <p className={`mt-1 ${surfaceMuted}`}>
                            Faayiloota PDF kutaa kanaa qabdu yoo ta&apos;e, qabduu &ldquo;+ PDF Dabali&rdquo; fayyadamuun offline kuusuu dandeessa.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                          {currentModalCategoryCases.slice(0, 60).map((c) => (
                            <div key={c.id} className={`p-4 rounded-2xl border space-y-1.5 ${surfaceCard}`}>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="text-xs font-bold tabular-nums">
                                  Galmee Lakk. {c.fileNumber} · {c.volumeLabel} ·{' '}
                                  {c.courtJurisdiction === 'oromia' ? 'MMWO' : 'MMWF'}
                                </div>
                                <div className="flex items-center gap-2">
                                  {onOpenFullDecision && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenFullDecision(c)}
                                      className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                                    >
                                      Murtii Bani
                                    </button>
                                  )}
                                  {onSendToExplain && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onSendToExplain(
                                          `Murtii Dhaddacha Ijibbaataa Galmee Lakk. ${c.fileNumber} (${c.volumeLabel}): ${c.bindingPrinciple.om}`
                                        )
                                      }
                                      className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${controlBtn}`}
                                    >
                                      AI Ibsi
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="text-xs font-semibold">{c.parties.om}</div>
                              <p className={`text-xs leading-relaxed line-clamp-2 ${surfaceMuted}`}>
                                {c.bindingPrinciple.om}
                              </p>
                            </div>
                          ))}
                          {currentModalCategoryCases.length > 60 && (
                            <p className={`text-xs text-center pt-1 ${surfaceMuted}`}>
                              Jalqaba irraa galmeewwan 60 agarsiifamaa jiru — lakkoofsa galmee barreessuun dabalata calali.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* 2. UPLOAD PDF MODAL */}
              {activeModal.type === 'add_pdf' && (
                <div className="space-y-5">
                  <div className={`p-4 rounded-2xl border space-y-3 ${surfaceCard}`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-bold">Kutaa Murtee Filadhu</label>
                        <select
                          value={uploadCategory}
                          onChange={(e) => setUploadCategory(e.target.value as OfflinePdfCategory)}
                          className={`w-full px-3 py-2.5 rounded-xl border text-xs font-medium ${inputClasses}`}
                        >
                          {(Object.keys(OFFLINE_PDF_CATEGORIES) as OfflinePdfCategory[]).map((k) => (
                            <option key={k} value={k}>
                              {OFFLINE_PDF_CATEGORIES[k].om}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-bold">Lakkoofsa Galmee (dirqama miti)</label>
                        <input
                          type="text"
                          value={uploadCaseNo}
                          onChange={(e) => setUploadCaseNo(e.target.value)}
                          placeholder="Fkn: 215678"
                          className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputClasses}`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold">Mata-duree Murtee (dirqama miti)</label>
                      <input
                        type="text"
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder="Fkn: Falmii Lafa Qonnaa - Murtee Ijibbaataa"
                        className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputClasses}`}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold">Faayila PDF Filadhu (.pdf, max 50 MB)</label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/pdf,.pdf"
                        multiple
                        onChange={(e) => setPendingFiles(Array.from(e.target.files || []))}
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputClasses}`}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isSavingPdf}
                      onClick={handleSavePdfUpload}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{isSavingPdf ? 'Kuusaa jira...' : 'PDF Appii Keessatti Kuusi (Offline)'}</span>
                    </button>

                    {uploadFeedback && (
                      <div
                        className={`p-3 rounded-xl border text-xs font-semibold ${
                          uploadFeedback.kind === 'ok'
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-500'
                            : 'bg-rose-500/10 border-rose-500/40 text-rose-500'
                        }`}
                      >
                        {uploadFeedback.text}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider tabular-nums">
                      PDF Offline Kuufame Hunda ({pdfs.length})
                    </h4>
                    {pdfs.length === 0 ? (
                      <p className={`text-xs ${surfaceMuted}`}>Faayilli PDF kuufame hin jiru.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {pdfs.map((pdf) => (
                          <div key={pdf.id} className={`p-3.5 rounded-2xl border space-y-2 ${surfaceCard}`}>
                            <div className="text-sm font-bold truncate">{pdf.title || pdf.fileName}</div>
                            <div className={`text-xs tabular-nums ${surfaceMuted}`}>
                              {OFFLINE_PDF_CATEGORIES[pdf.category]?.om} · {formatOfflineFileSize(pdf.size)} · {pdf.dateStr}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setActiveModal({ type: 'pdf_viewer', pdf, returnTo: 'all' })}
                                className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                              >
                                Ilaali / Bani
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadPdf(pdf)}
                                className={`px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${controlBtn}`}
                              >
                                Buufadhu
                              </button>
                              {confirmDeletePdfId === pdf.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePdf(pdf.id)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                                  >
                                    Mirkaneessi
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeletePdfId(null)}
                                    className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${controlBtn}`}
                                  >
                                    Dhiisi
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePdfId(pdf.id)}
                                  className="px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer"
                                >
                                  Haqi
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 3. PDF VIEWER MODAL */}
              {activeModal.type === 'pdf_viewer' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        activeModal.returnTo === 'all'
                          ? setActiveModal({ type: 'add_pdf', defaultCat: 'published' })
                          : setActiveModal({ type: 'category', sectionId: activeModal.returnTo })
                      }
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${controlBtn}`}
                    >
                      ← Deebi&apos;i
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(activeModal.pdf)}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Buufadhu</span>
                    </button>
                  </div>
                  <p className={`text-xs tabular-nums ${surfaceMuted}`}>
                    {activeModal.pdf.caseNo ? `Galmee: ${activeModal.pdf.caseNo} · ` : ''}
                    {formatOfflineFileSize(activeModal.pdf.size)} · {activeModal.pdf.dateStr}
                  </p>
                  {previewObjectUrl && (
                    <iframe
                      src={previewObjectUrl}
                      title={activeModal.pdf.title || activeModal.pdf.fileName}
                      className="w-full h-[60vh] rounded-2xl border border-slate-300/30 bg-white"
                    />
                  )}
                </div>
              )}

              {/* 4. REAL ARTICLE LOOKUP MODAL */}
              {activeModal.type === 'by_article' && (
                <div className="space-y-4">
                  <div className="relative">
                    <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${surfaceMuted}`} />
                    <input
                      type="text"
                      value={articleQuery}
                      onChange={(e) => setArticleQuery(e.target.value)}
                      placeholder="Lakkoofsa keewwataa ykn seera barreessi (fkn: 1723, 323, 6, Labsii 1156, Seera Yakkaa)..."
                      className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm ${inputClasses}`}
                    />
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider tabular-nums">
                      Tumaalee Seeraa Mirkanaa&apos;oo ({articleLookupResults.articles.length})
                    </h4>
                    {articleLookupResults.articles.length === 0 ? (
                      <p className={`text-xs ${surfaceMuted}`}>Keewwanni barbaadame hin argamne.</p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {articleLookupResults.articles.map((hit) => (
                          <div key={hit.id} className={`p-3.5 rounded-2xl border space-y-1 ${surfaceCard}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-amber-500">
                                {hit.instrumentTitle[currentLang] || hit.instrumentTitle.om} ({hit.canonicalNumber}) · Kwt. {hit.article.articleNumber}
                              </span>
                              {onOpenStatute && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenStatute(
                                      `${hit.canonicalNumber} Kwt. ${hit.article.articleNumber}`,
                                      hit.article.linkedCassationFiles?.[0]
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${controlBtn}`}
                                >
                                  Murtii Walqabatu Bani
                                </button>
                              )}
                            </div>
                            <div className="text-xs font-semibold">
                              {hit.article.title[currentLang] || hit.article.title.om}
                            </div>
                            <p className={`text-xs leading-relaxed ${surfaceMuted}`}>
                              {hit.article.ruleSummary[currentLang] || hit.article.ruleSummary.om}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {articleQuery.trim().length > 0 && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200/20">
                      <h4 className="text-xs font-bold uppercase tracking-wider tabular-nums">
                        Murteewwan Ijibbaataa Keewwata Kana Caqasan ({articleLookupResults.cases.length})
                      </h4>
                      {articleLookupResults.cases.length === 0 ? (
                        <p className={`text-xs ${surfaceMuted}`}>
                          Murtiin dhaddacha ijibbaataa keewwata kana waliin argame hin jiru.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                          {articleLookupResults.cases.map((c) => (
                            <div key={c.id} className={`p-3.5 rounded-2xl border space-y-1 ${surfaceCard}`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold tabular-nums">
                                  Galmee Lakk. {c.fileNumber} · {c.volumeLabel}
                                </span>
                                {onOpenFullDecision && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenFullDecision(c)}
                                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                                  >
                                    Murtii Bani
                                  </button>
                                )}
                              </div>
                              <p className={`text-xs ${surfaceMuted}`}>{c.bindingPrinciple.om}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 5. REAL STATUTORY COURT FEE CALCULATOR */}
              {activeModal.type === 'fee_calc' && (
                <CourtFeeCalculator
                  currentLang={currentLang}
                  onClose={() => setActiveModal(null)}
                />
              )}

              {/* 6. OFFLINE PERSONAL LEGAL NOTES */}
              {activeModal.type === 'notes' && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-2xl border space-y-3 ${surfaceCard}`}>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold">Lakkoofsa Galmee (dirqama miti)</label>
                      <input
                        type="text"
                        value={noteCaseInput}
                        onChange={(e) => setNoteCaseInput(e.target.value)}
                        placeholder="Fkn: 378431"
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputClasses}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold">Yaadannoo Haaraa Galchi</label>
                      <textarea
                        rows={3}
                        value={noteInputText}
                        onChange={(e) => setNoteInputText(e.target.value)}
                        placeholder="Fkn: Dhimma falmii lafaa fi qajeelfama murtee..."
                        className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputClasses}`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddNote}
                      disabled={!noteInputText.trim()}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Yaadannoo Kuusi
                    </button>
                  </div>

                  {notes.length > 0 && (
                    <input
                      type="text"
                      value={noteSearchQuery}
                      onChange={(e) => setNoteSearchQuery(e.target.value)}
                      placeholder="Yaadannoo keessa barbaadi..."
                      className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputClasses}`}
                    />
                  )}

                  {filteredNotesInModal.length === 0 ? (
                    <p className={`text-xs ${surfaceMuted}`}>
                      Hanga ammaatti yaadannoon galmaa&apos;e hin jiru.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredNotesInModal.map((n) => (
                        <div key={n.id} className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 ${surfaceCard}`}>
                          <div className="space-y-1 min-w-0 flex-1">
                            <p className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">{n.text}</p>
                            <div className={`text-xs tabular-nums ${surfaceMuted}`}>
                              {n.caseNo ? `Galmee ${n.caseNo} · ` : ''}
                              {n.dateStr}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(n.text);
                                setCopiedNoteId(n.id);
                                window.setTimeout(() => setCopiedNoteId(null), 1500);
                              }}
                              aria-label="Yaadannoo waraabi"
                              className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${controlBtn}`}
                            >
                              {copiedNoteId === n.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : 'Waraabi'}
                            </button>
                            {confirmDeleteNoteId === n.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNote(n.id)}
                                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                                >
                                  Mirkaneessi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteNoteId(null)}
                                  className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${controlBtn}`}
                                >
                                  Dhiisi
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteNoteId(n.id)}
                                className="px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer"
                              >
                                Haqi
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 7. SOURCES & OFFLINE NOTICE MODAL */}
              {activeModal.type === 'about' && (
                <div className="space-y-4 text-xs sm:text-sm leading-relaxed">
                  <div className={`p-4 rounded-2xl border space-y-2 ${surfaceCard}`}>
                    <h4 className="font-bold text-sm">Madda Daataa Qabatamaa (Source Transparency)</h4>
                    <p className={surfaceMuted}>
                      Baafanni kun lakkoofsota tilmaamaa osoo hin taane, baay&apos;ina galmeewwan dhugaa
                      SEERAAI PRO keessatti indexii ta&apos;anii jiranii ({allCases.length.toLocaleString()} galmee),
                      tumaalee mirkanaa&apos;oo ({totalVerifiedArticles} keewwata), fi faayiloota PDF dhuunfaa
                      meeshaa keessan irratti offline kuufaman (IndexedDB) qofa agarsiisa.
                    </p>
                  </div>
                  <div className={`p-4 rounded-2xl border space-y-2 ${surfaceCard}`}>
                    <h4 className="font-bold text-sm">Kuusaa PDF Offline (seeraai_pdf_db)</h4>
                    <p className={surfaceMuted}>
                      Faayiloonni PDF isin dabaltan biraawuzarii/meeshaa keessan irratti IndexedDB keessa
                      kaa&apos;amu; interneetii malee ilaalamuu fi buufamuu danda&apos;u. Tumaaleen dhugaa
                      ta&apos;uu isaanii yeroo hunda madda mootummaa (Negarit Gazeta / Megeleta Oromiyaa) waliin mirkaneessaa.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CassationQuickBaafataPanel;
