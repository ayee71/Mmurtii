import React, { useEffect, useMemo, useState } from 'react';
import { Language } from '../i18n/translations';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderPlus,
  History,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Tag,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  checkSourceDuplicates,
  computeFileSha256Hex,
  createCustomLegalCategory,
  downloadOriginalSourceBinary,
  fetchDocumentContentDetails,
  fetchIngestionConfig,
  fetchIngestionJobs,
  fetchLegalAuditTrail,
  fetchLegalCategories,
  listLibrarySources,
  readFileAsBase64,
  retryIngestionJob,
  reviewLibraryDocument,
  searchLibraryDocuments,
  updateLibraryDocumentMetadata,
  updateMaxUploadBytesConfig,
  uploadDocumentsBatch,
  uploadNewDocumentVersion,
  type DuplicateCheckResult,
  type LegalAuditEntry,
  type LegalCategoryEntry,
  type PermanentLegalDocument,
  type UploadLegalIngestionPayload,
} from '../services/permanentLegalDocumentService';
import type { IngestionJobRecord, LegalDocumentCategory } from '../types/legalAnswer';
import { RecentSearches } from '../components/RecentSearches';
import { saveRecentSearch } from '../services/storage';

interface PermanentDocumentManagementViewProps {
  currentLang: Language;
}

type DashboardTab =
  | 'library'
  | 'upload'
  | 'batch'
  | 'pendingOcr'
  | 'pendingVerification'
  | 'published'
  | 'rejected'
  | 'categories'
  | 'history'
  | 'errors';

const ACCEPTED_FORMATS = '.pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.tiff,.tif,.xlsx,.xls,.pptx,.ppt';

export const PermanentDocumentManagementView: React.FC<PermanentDocumentManagementViewProps> = ({ currentLang }) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('library');
  const [sources, setSources] = useState<PermanentLegalDocument[]>([]);
  const [categories, setCategories] = useState<LegalCategoryEntry[]>([]);
  const [jobs, setJobs] = useState<IngestionJobRecord[]>([]);
  const [auditEntries, setAuditEntries] = useState<LegalAuditEntry[]>([]);
  const [maxUploadBytes, setMaxUploadBytes] = useState<number>(25 * 1024 * 1024);
  const [maxMbInput, setMaxMbInput] = useState<string>('25');

  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Filters & semantic search
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string>('all');
  const [semanticSearchResults, setSemanticSearchResults] = useState<any[] | null>(null);

  // Single Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDocNumber, setUploadDocNumber] = useState('');
  const [uploadYear, setUploadYear] = useState('');
  const [uploadAuthority, setUploadAuthority] = useState('');
  const [uploadJurisdiction, setUploadJurisdiction] = useState<'oromia' | 'federal'>('oromia');
  const [uploadCategory, setUploadCategory] = useState<string>('Oromia Regional Directives');
  const [uploadDateEC, setUploadDateEC] = useState('');
  const [uploadEffectiveDate, setUploadEffectiveDate] = useState('');
  const [uploadLanguage, setUploadLanguage] = useState<'om' | 'am' | 'en'>(currentLang === 'am' ? 'am' : currentLang === 'en' ? 'en' : 'om');
  const [uploadKeywords, setUploadKeywords] = useState('');
  const [uploadRelatedLaws, setUploadRelatedLaws] = useState('');
  const [uploadSourceRef, setUploadSourceRef] = useState('');
  const [uploadSummary, setUploadSummary] = useState('');
  const [uploadRawText, setUploadRawText] = useState('');
  const [uploadIsPublic, setUploadIsPublic] = useState(true);
  const [publishImmediately, setPublishImmediately] = useState(false);
  const [duplicateCheck, setDuplicateCheck] = useState<DuplicateCheckResult | null>(null);
  const [targetVersionSourceId, setTargetVersionSourceId] = useState<string>('');
  const [versionChangeNote, setVersionChangeNote] = useState('');
  const [uploading, setUploading] = useState(false);

  // Batch Upload State
  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [batchCategory, setBatchCategory] = useState<string>('Oromia Regional Directives');
  const [batchJurisdiction, setBatchJurisdiction] = useState<'oromia' | 'federal'>('oromia');
  const [batchAuthority, setBatchAuthority] = useState('');
  const [batchResults, setBatchResults] = useState<IngestionJobRecord[]>([]);
  const [batchUploading, setBatchUploading] = useState(false);

  // Custom Category State
  const [newCategoryName, setNewCategoryName] = useState('');

  // Preview & Lifecycle Modal State
  const [previewDoc, setPreviewDoc] = useState<PermanentLegalDocument | null>(null);
  const [previewChunks, setPreviewChunks] = useState<Array<{ chunkId: string; pageNumber: number; sectionIndex: number; text: string }>>([]);
  const [hasOriginalBinary, setHasOriginalBinary] = useState(false);
  const [editingText, setEditingText] = useState('');
  const [editingTitle, setEditingTitle] = useState('');
  const [editingDocNo, setEditingDocNo] = useState('');
  const [editingAuthority, setEditingAuthority] = useState('');
  const [editingCategory, setEditingCategory] = useState('');
  const [editingKeywords, setEditingKeywords] = useState('');
  const [editingRelatedLaws, setEditingRelatedLaws] = useState('');
  const [editingEffectiveDate, setEditingEffectiveDate] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [supersededByInput, setSupersededByInput] = useState('');
  const [versionFile, setVersionFile] = useState<File | null>(null);
  const [versionAmendmentType, setVersionAmendmentType] = useState<'AMENDED' | 'REPEALED' | 'SUPERSEDED' | 'CORRECTION'>('AMENDED');
  const [modalBusy, setModalBusy] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cats, srcs] = await Promise.all([
        fetchLegalCategories(),
        listLibrarySources({ status: 'ALL' }).catch(() => listLibrarySources({ status: 'PUBLISHED' })),
      ]);
      setCategories(cats);
      setSources(srcs);

      const [jobList, audits, cfg] = await Promise.all([
        fetchIngestionJobs().catch(() => [] as IngestionJobRecord[]),
        fetchLegalAuditTrail(100).catch(() => [] as LegalAuditEntry[]),
        fetchIngestionConfig().catch(() => null),
      ]);
      setJobs(jobList);
      setAuditEntries(audits);
      if (cfg?.maxUploadBytes) {
        setMaxUploadBytes(cfg.maxUploadBytes);
        setMaxMbInput(String(Math.round(cfg.maxUploadBytes / (1024 * 1024))));
      }
    } catch (err: any) {
      setBanner({ text: err?.message || 'Unable to load Legal Document Library.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const queueCounts = useMemo(() => {
    const pendingOcr = sources.filter(
      (s) => s.workflowStatus === 'PENDING_OCR' || (s.ocrApplied && s.needsHumanReview && s.status !== 'VERIFIED')
    ).length;
    const pendingVerification = sources.filter(
      (s) =>
        s.workflowStatus === 'NEEDS_REVIEW' ||
        s.workflowStatus === 'APPROVED' ||
        s.workflowStatus === 'NEEDS_CORRECTION' ||
        s.status === 'UNDER_REVIEW' ||
        s.status === 'UNVERIFIED'
    ).length;
    const published = sources.filter(
      (s) => s.workflowStatus === 'PUBLISHED' || s.status === 'VERIFIED' || s.status === 'AMENDED'
    ).length;
    const rejected = sources.filter(
      (s) =>
        s.workflowStatus === 'REJECTED' ||
        s.status === 'REJECTED' ||
        s.status === 'REPEALED' ||
        s.status === 'SUPERSEDED'
    ).length;
    const errors = jobs.filter((j) => j.status === 'failed' || j.status === 'needs_review').length;
    return { pendingOcr, pendingVerification, published, rejected, errors };
  }, [sources, jobs]);

  const filteredSources = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return sources.filter((s) => {
      if (activeTab === 'pendingOcr') {
        const isOcr = s.workflowStatus === 'PENDING_OCR' || (s.ocrApplied && s.needsHumanReview && s.status !== 'VERIFIED');
        if (!isOcr) return false;
      } else if (activeTab === 'pendingVerification') {
        const isPending =
          s.workflowStatus === 'NEEDS_REVIEW' ||
          s.workflowStatus === 'APPROVED' ||
          s.workflowStatus === 'NEEDS_CORRECTION' ||
          s.status === 'UNDER_REVIEW' ||
          s.status === 'UNVERIFIED';
        if (!isPending) return false;
      } else if (activeTab === 'published') {
        if (s.workflowStatus !== 'PUBLISHED' && s.status !== 'VERIFIED' && s.status !== 'AMENDED') return false;
      } else if (activeTab === 'rejected') {
        if (s.workflowStatus !== 'REJECTED' && s.status !== 'REJECTED' && s.status !== 'REPEALED' && s.status !== 'SUPERSEDED') return false;
      }

      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (jurisdictionFilter !== 'all' && s.jurisdiction !== jurisdictionFilter) return false;

      if (q) {
        const hay = [
          s.title,
          s.documentNumber,
          s.proclamationNumber,
          s.decisionNumber,
          s.issuingInstitution,
          s.category,
          ...(s.keywords || []),
          s.legalIssueSummary,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sources, activeTab, categoryFilter, jurisdictionFilter, searchQuery]);

  const handleSemanticSearch = async () => {
    if (!searchQuery.trim()) {
      setSemanticSearchResults(null);
      return;
    }
    setLoading(true);
    try {
      const res = await searchLibraryDocuments(searchQuery.trim(), {
        jurisdiction: jurisdictionFilter === 'all' ? 'both' : (jurisdictionFilter as any),
        category: categoryFilter === 'all' ? undefined : (categoryFilter as LegalDocumentCategory),
        verificationFilter: 'all',
      });
      setSemanticSearchResults(res.results || []);
      saveRecentSearch(searchQuery.trim(), 'documents', {
        resultCount: (res.results || []).length,
        itemType: 'inquiry',
        tab: 'permanentDocuments',
      });
    } catch (err: any) {
      setBanner({ text: err?.message || 'Search failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSingleFileSelected = async (file: File | null) => {
    setSelectedFile(file);
    setDuplicateCheck(null);
    setTargetVersionSourceId('');
    if (!file) return;

    if (file.size > maxUploadBytes) {
      setBanner({
        text: `File "${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds configured limit (${Math.round(maxUploadBytes / (1024 * 1024))} MB).`,
        type: 'error',
      });
      return;
    }

    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }

    try {
      const sha = await computeFileSha256Hex(file);
      const dup = await checkSourceDuplicates({
        sha256Checksum: sha,
        documentNumber: uploadDocNumber.trim() || undefined,
        title: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
      });
      setDuplicateCheck(dup);
      if (dup.hasDuplicate && (dup.numberMatch || dup.titleMatches[0] || dup.exactSha256Match)) {
        const matched = dup.exactSha256Match || dup.numberMatch || dup.titleMatches[0];
        if (matched) setTargetVersionSourceId(matched.id);
      }
    } catch {
      // Non-fatal pre-check
    }
  };

  const handleSingleUpload = async (e: React.FormEvent, asNewVersion = false) => {
    e.preventDefault();
    if (!selectedFile && !uploadRawText.trim()) {
      setBanner({ text: 'Please select a legal document file or paste extracted text.', type: 'error' });
      return;
    }

    setUploading(true);
    setBanner(null);
    try {
      const fileBase64 = selectedFile ? await readFileAsBase64(selectedFile) : undefined;
      const parsedYear = uploadYear.trim() && /^\d{4}$/.test(uploadYear.trim()) ? Number(uploadYear.trim()) : 'unknown';
      const payload: UploadLegalIngestionPayload = {
        title: uploadTitle.trim() || selectedFile?.name || 'Untitled Legal Document',
        category: uploadCategory as LegalDocumentCategory,
        jurisdiction: uploadJurisdiction,
        issuingInstitution: uploadAuthority.trim() || 'unknown',
        documentNumber: uploadDocNumber.trim() || 'unknown',
        proclamationNumber: uploadDocNumber.trim() || undefined,
        yearOfIssuance: parsedYear,
        dateEC: uploadDateEC.trim() || 'unknown',
        effectiveDate: uploadEffectiveDate.trim() || 'unknown',
        language: uploadLanguage,
        keywords: uploadKeywords.split(',').map((k) => k.trim()).filter(Boolean),
        relatedLaws: uploadRelatedLaws.split(',').map((r) => r.trim()).filter(Boolean),
        sourceReference: uploadSourceRef.trim() || 'unknown',
        legalSubject: uploadSummary.trim() || undefined,
        isPublic: uploadIsPublic,
        verificationStatus: publishImmediately ? 'VERIFIED' : 'UNDER_REVIEW',
        fileName: selectedFile?.name || `${(uploadTitle || 'document').replace(/\s+/g, '_')}.txt`,
        mimeType: selectedFile?.type || 'text/plain',
        fileBase64,
        textContent: selectedFile ? undefined : uploadRawText.trim(),
      };

      if (asNewVersion && targetVersionSourceId) {
        const res = await uploadNewDocumentVersion(targetVersionSourceId, {
          ...payload,
          amendmentType: 'AMENDED',
          changeNote: versionChangeNote.trim() || 'Uploaded updated version after duplicate match.',
        });
        setBanner({
          text: `Version v${res.source?.versions?.length || ''} added to "${res.source?.title}".`,
          type: 'success',
        });
      } else {
        const res = await uploadDocumentsBatch([payload]);
        const job = res.jobs[0];
        if (job?.status === 'failed') {
          throw new Error(job.error || 'Document processing failed.');
        }
        if (job?.status === 'duplicate') {
          setBanner({
            text: `Duplicate detected (${job.warnings.join(' ')}). Use "Upload as New Version" to keep version history.`,
            type: 'info',
          });
        } else {
          setBanner({
            text: `Processed "${job?.fileName}" (${job?.chunkCount} searchable chunks indexed, status: ${job?.status}).`,
            type: 'success',
          });
        }
      }

      setSelectedFile(null);
      setUploadTitle('');
      setUploadDocNumber('');
      setUploadRawText('');
      setDuplicateCheck(null);
      setVersionChangeNote('');
      await loadAll();
    } catch (err: any) {
      setBanner({ text: err?.message || 'Upload failed.', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleBatchUpload = async () => {
    if (batchFiles.length === 0) {
      setBanner({ text: 'Select one or more supported files for batch upload.', type: 'error' });
      return;
    }
    setBatchUploading(true);
    setBanner(null);
    try {
      const payloads: UploadLegalIngestionPayload[] = [];
      for (const file of batchFiles.slice(0, 20)) {
        if (file.size > maxUploadBytes) {
          throw new Error(`File "${file.name}" exceeds max allowed size (${Math.round(maxUploadBytes / (1024 * 1024))} MB).`);
        }
        const fileBase64 = await readFileAsBase64(file);
        payloads.push({
          title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
          category: batchCategory as LegalDocumentCategory,
          jurisdiction: batchJurisdiction,
          issuingInstitution: batchAuthority.trim() || 'unknown',
          documentNumber: 'unknown',
          yearOfIssuance: 'unknown',
          effectiveDate: 'unknown',
          sourceReference: file.name,
          verificationStatus: 'UNDER_REVIEW',
          isPublic: true,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileBase64,
        });
      }
      const res = await uploadDocumentsBatch(payloads);
      setBatchResults(res.jobs || []);
      setBatchFiles([]);
      setBanner({
        text: `Batch completed: ${res.jobs.filter((j) => j.status === 'completed' || j.status === 'needs_review').length}/${res.jobs.length} processed.`,
        type: 'success',
      });
      await loadAll();
    } catch (err: any) {
      setBanner({ text: err?.message || 'Batch upload failed.', type: 'error' });
    } finally {
      setBatchUploading(false);
    }
  };

  const openDocumentPreview = async (doc: PermanentLegalDocument) => {
    setPreviewDoc(doc);
    saveRecentSearch(doc.documentNumber || doc.proclamationNumber || doc.title || doc.id, 'documents', {
      itemType: 'document',
      documentId: doc.id,
      title: doc.title,
      sourceType: doc.sourceType,
      jurisdiction: doc.jurisdiction,
      tab: 'permanentDocuments',
    });
    setEditingText(doc.relevantText || '');
    setEditingTitle(doc.title || '');
    setEditingDocNo(doc.documentNumber || doc.proclamationNumber || '');
    setEditingAuthority(doc.issuingInstitution || '');
    setEditingCategory(doc.category || '');
    setEditingKeywords((doc.keywords || []).join(', '));
    setEditingRelatedLaws((doc.relatedLaws || []).join(', '));
    setEditingEffectiveDate(doc.effectiveDate || '');
    setReviewNotes('');
    setSupersededByInput(doc.supersededBy || '');
    setVersionFile(null);
    setVersionChangeNote('');
    setPreviewChunks([]);
    setHasOriginalBinary(false);

    try {
      const details = await fetchDocumentContentDetails(doc.id);
      if (details?.source) {
        setPreviewDoc(details.source);
        setEditingText(details.source.relevantText || '');
      }
      setPreviewChunks(details.chunks || []);
      setHasOriginalBinary(Boolean(details.hasOriginalBinary));
    } catch {
      // Keep summary preview if restricted
    }
  };

  const handleSaveExtractedAndMetadata = async () => {
    if (!previewDoc) return;
    setModalBusy(true);
    try {
      const res = await updateLibraryDocumentMetadata(previewDoc.id, {
        title: editingTitle.trim() || previewDoc.title,
        documentNumber: editingDocNo.trim() || 'unknown',
        proclamationNumber: editingDocNo.trim() !== 'unknown' ? editingDocNo.trim() : undefined,
        issuingInstitution: editingAuthority.trim() || 'unknown',
        category: editingCategory || previewDoc.category,
        keywords: editingKeywords.split(',').map((k) => k.trim()).filter(Boolean),
        relatedLaws: editingRelatedLaws.split(',').map((r) => r.trim()).filter(Boolean),
        effectiveDate: editingEffectiveDate.trim() || 'unknown',
        relevantText: editingText,
        changeNote: 'Edited metadata / extracted text prior to publication',
      });
      setPreviewDoc(res.source);
      setBanner({ text: 'Metadata and extracted text updated and re-indexed.', type: 'success' });
      await loadAll();
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to save changes.', type: 'error' });
    } finally {
      setModalBusy(false);
    }
  };

  const handleLifecycleAction = async (
    action:
      | 'APPROVE'
      | 'PUBLISH'
      | 'REJECT'
      | 'REQUEST_CORRECTION'
      | 'MARK_AMENDED'
      | 'MARK_REPEALED'
      | 'MARK_SUPERSEDED'
  ) => {
    if (!previewDoc) return;
    const notes = reviewNotes.trim() || `${action} executed by administrator via Legal Document Library.`;
    setModalBusy(true);
    try {
      const res = await reviewLibraryDocument(previewDoc.id, {
        action,
        reviewNotes: notes,
        supersededBy: action === 'MARK_SUPERSEDED' ? supersededByInput.trim() : undefined,
      });
      setPreviewDoc(res.source);
      setBanner({ text: res.message, type: 'success' });
      await loadAll();
    } catch (err: any) {
      setBanner({ text: err?.message || `Action ${action} failed.`, type: 'error' });
    } finally {
      setModalBusy(false);
    }
  };

  const handleModalUploadNewVersion = async () => {
    if (!previewDoc || !versionFile) {
      setBanner({ text: 'Choose a file to upload as a new version.', type: 'error' });
      return;
    }
    setModalBusy(true);
    try {
      const fileBase64 = await readFileAsBase64(versionFile);
      const res = await uploadNewDocumentVersion(previewDoc.id, {
        fileName: versionFile.name,
        mimeType: versionFile.type || 'application/octet-stream',
        fileBase64,
        amendmentType: versionAmendmentType,
        changeNote: versionChangeNote.trim() || `Updated version (${versionAmendmentType})`,
      });
      setPreviewDoc(res.source);
      setVersionFile(null);
      setVersionChangeNote('');
      setBanner({ text: `Uploaded new version v${res.source?.versions?.length || ''} successfully.`, type: 'success' });
      await loadAll();
    } catch (err: any) {
      setBanner({ text: err?.message || 'Version upload failed.', type: 'error' });
    } finally {
      setModalBusy(false);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      await createCustomLegalCategory(newCategoryName.trim());
      setNewCategoryName('');
      setBanner({ text: 'Custom legal category added.', type: 'success' });
      await loadAll();
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to add category.', type: 'error' });
    }
  };

  const handleSaveUploadLimit = async () => {
    const mb = Number(maxMbInput);
    if (!Number.isFinite(mb) || mb < 1 || mb > 100) {
      setBanner({ text: 'Upload size limit must be between 1 MB and 100 MB.', type: 'error' });
      return;
    }
    try {
      const updated = await updateMaxUploadBytesConfig(mb * 1024 * 1024);
      setMaxUploadBytes(updated);
      setBanner({ text: `Server max upload limit updated to ${Math.round(updated / (1024 * 1024))} MB.`, type: 'success' });
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to update limit.', type: 'error' });
    }
  };

  const handleRetryJob = async (jobId: string) => {
    try {
      await retryIngestionJob(jobId);
      setBanner({ text: `Re-processed job ${jobId}.`, type: 'success' });
      await loadAll();
    } catch (err: any) {
      setBanner({ text: err?.message || 'Retry failed.', type: 'error' });
    }
  };

  const versionEvents = useMemo(() => {
    const list: Array<{ sourceId: string; title: string; versionNumber: number; amendmentType: string; fileName: string; changeNote: string; createdAt: string; sha256: string }> = [];
    for (const src of sources) {
      for (const v of src.versions || []) {
        list.push({
          sourceId: src.id,
          title: src.title,
          versionNumber: v.versionNumber,
          amendmentType: v.amendmentType || 'INITIAL',
          fileName: v.fileName,
          changeNote: v.changeNote,
          createdAt: v.createdAt,
          sha256: v.sha256Checksum,
        });
      }
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [sources]);

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/30 rounded-3xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Shield className="w-4 h-4" />
              <span>SEERAAI PRO · Permanent Legal Knowledge Library</span>
            </div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Legal Document Upload &amp; Knowledge Management
            </h1>
            <p className="text-xs text-slate-300 max-w-3xl">
              Upload, OCR-extract, verify, version-control, and publish Federal &amp; Oromia laws, directives, court judgments, and Cassation decisions directly into the live AI legal research index.
            </p>
          </div>
          <button
            onClick={() => void loadAll()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Library
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-800">
          {([
            { id: 'library', label: `Document Library (${sources.length})`, icon: BookOpen },
            { id: 'upload', label: 'Upload New Document', icon: Upload },
            { id: 'batch', label: 'Batch Upload', icon: Layers },
            { id: 'pendingOcr', label: `Pending OCR (${queueCounts.pendingOcr})`, icon: Eye },
            { id: 'pendingVerification', label: `Pending Verification (${queueCounts.pendingVerification})`, icon: Clock },
            { id: 'published', label: `Published (${queueCounts.published})`, icon: CheckCircle2 },
            { id: 'rejected', label: `Rejected / Repealed (${queueCounts.rejected})`, icon: XCircle },
            { id: 'categories', label: `Categories (${categories.length})`, icon: Tag },
            { id: 'history', label: 'Version & Upload History', icon: History },
            { id: 'errors', label: `Processing Errors (${queueCounts.errors})`, icon: AlertCircle },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {banner && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs ${
            banner.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
              : banner.type === 'error'
                ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
          }`}
        >
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Document Lists & Queue Tabs */}
      {(['library', 'pendingOcr', 'pendingVerification', 'published', 'rejected'] as DashboardTab[]).includes(activeTab) && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!e.target.value.trim()) setSemanticSearchResults(null);
                  }}
                  placeholder="Search documents, number (e.g. 01/2009), keywords..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-500 outline-none"
                />
              </div>
              <button
                onClick={() => void handleSemanticSearch()}
                className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold"
              >
                AI Search
              </button>
            </div>
            <div className="md:col-span-4">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                value={jurisdictionFilter}
                onChange={(e) => setJurisdictionFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="all">All Jurisdictions</option>
                <option value="federal">Federal (FDRE)</option>
                <option value="oromia">Oromia Regional State</option>
              </select>
            </div>
            <div className="md:col-span-12">
              <RecentSearches
                currentLang={currentLang}
                categories={['documents', 'legislation']}
                mode="under-search"
                maxDisplay={6}
                onSelectSearch={(q) => setSearchQuery(q)}
                onSelectItem={(entry) => {
                  if (entry.documentId) {
                    const match = sources.find((s) => s.id === entry.documentId);
                    if (match) void openDocumentPreview(match);
                  }
                }}
              />
            </div>
          </div>

          {semanticSearchResults && (
            <div className="bg-slate-900/80 border border-amber-500/30 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-amber-300">
                  Live Engine Search Matches ({semanticSearchResults.length})
                </h3>
                <button onClick={() => setSemanticSearchResults(null)} className="text-xs text-slate-400 hover:text-white">
                  Clear AI Search
                </button>
              </div>
              {semanticSearchResults.length === 0 ? (
                <p className="text-xs text-slate-400">MAADDI SEERAA GAHAA HIN JIRU — No indexed documents matched that query.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {semanticSearchResults.slice(0, 8).map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                      <div className="font-semibold text-white">{r.title}</div>
                      <div className="text-slate-400">
                        {r.category || r.sourceType} · {r.jurisdiction} · Score {r.score}
                      </div>
                      {r.matchedPassages?.[0]?.snippet && (
                        <p className="text-slate-300 line-clamp-2">{r.matchedPassages[0].snippet}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {filteredSources.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
              No documents match the current tab or filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSources.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-4 space-y-3 transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-amber-300 font-semibold">
                          {doc.category || doc.sourceType}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 uppercase">
                          {doc.jurisdiction}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md font-semibold ${
                            doc.status === 'VERIFIED' || doc.workflowStatus === 'PUBLISHED'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                              : doc.status === 'REJECTED' || doc.status === 'REPEALED'
                                ? 'bg-rose-950 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-950 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {doc.workflowStatus || doc.status}
                        </span>
                        {doc.amendmentStatus && doc.amendmentStatus !== 'unknown' && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-950 text-indigo-300">
                            {doc.amendmentStatus}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white leading-snug">{doc.title}</h3>
                    </div>
                    <button
                      onClick={() => void openDocumentPreview(doc)}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-2">{doc.legalIssueSummary}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                    <span>No: {doc.documentNumber || doc.proclamationNumber || doc.decisionNumber || 'unknown'}</span>
                    <span>Authority: {doc.issuingInstitution || 'unknown'}</span>
                    <span>Versions: {doc.versions?.length || 1}</span>
                    {doc.ocrApplied && <span>OCR: {Math.round((doc.ocrConfidence || 0) * 100)}%</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Upload New Document Tab */}
      {activeTab === 'upload' && (
        <form onSubmit={(e) => void handleSingleUpload(e, false)} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Upload Legal Document</h2>
              <p className="text-xs text-slate-400">
                Supports PDF, DOC, DOCX, TXT, JPG, JPEG, PNG, TIFF, XLSX, XLS, PPTX, PPT (Max {Math.round(maxUploadBytes / (1024 * 1024))} MB). Unavailable metadata stays marked as &ldquo;unknown&rdquo;.
              </p>
            </div>
          </div>

          <div className="border-2 border-dashed border-slate-700 hover:border-amber-500/60 rounded-2xl p-5 bg-slate-950/60">
            <label className="block text-xs font-semibold text-slate-200 mb-2">
              Select Legal Source File (Original Binary Preserved)
            </label>
            <input
              type="file"
              accept={ACCEPTED_FORMATS}
              onChange={(e) => void handleSingleFileSelected(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-amber-500 file:text-slate-950 hover:file:bg-amber-400"
            />
            {selectedFile && (
              <p className="mt-2 text-xs text-emerald-300">
                Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>

          {duplicateCheck?.hasDuplicate && (
            <div className="p-4 rounded-2xl bg-amber-950/50 border border-amber-500/40 space-y-2 text-xs text-amber-200">
              <div className="font-bold">Possible Existing Document Match Detected</div>
              {duplicateCheck.exactSha256Match && (
                <p>Exact SHA-256 checksum matches: {duplicateCheck.exactSha256Match.title}</p>
              )}
              {duplicateCheck.numberMatch && (
                <p>Document number matches: {duplicateCheck.numberMatch.title}</p>
              )}
              {duplicateCheck.titleMatches.map((m) => (
                <p key={m.id}>Title match: {m.title} ({m.documentNumber || m.id})</p>
              ))}
              {targetVersionSourceId && (
                <div className="pt-2 space-y-2">
                  <input
                    value={versionChangeNote}
                    onChange={(e) => setVersionChangeNote(e.target.value)}
                    placeholder="Version / amendment note (e.g., Amended by Proclamation...)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/40 text-white"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={(e) => void handleSingleUpload(e, true)}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold"
                  >
                    Upload as New Version (Preserve Previous Version)
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 mb-1">Document Title *</label>
              <input
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Official document title"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Document / Proclamation Number</label>
              <input
                value={uploadDocNumber}
                onChange={(e) => setUploadDocNumber(e.target.value)}
                placeholder="unknown if unavailable"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Year of Issuance</label>
              <input
                value={uploadYear}
                onChange={(e) => setUploadYear(e.target.value)}
                placeholder="e.g. 2009 or unknown"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Issuing Authority</label>
              <input
                value={uploadAuthority}
                onChange={(e) => setUploadAuthority(e.target.value)}
                placeholder="unknown if unavailable"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Jurisdiction</label>
              <select
                value={uploadJurisdiction}
                onChange={(e) => setUploadJurisdiction(e.target.value as 'oromia' | 'federal')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                <option value="oromia">Oromia Regional State</option>
                <option value="federal">Federal (FDRE)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Legal Document Category</label>
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Date of Issuance (E.C. / G.C.)</label>
              <input
                value={uploadDateEC}
                onChange={(e) => setUploadDateEC(e.target.value)}
                placeholder="unknown"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Effective Date</label>
              <input
                value={uploadEffectiveDate}
                onChange={(e) => setUploadEffectiveDate(e.target.value)}
                placeholder="unknown"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Language</label>
              <select
                value={uploadLanguage}
                onChange={(e) => setUploadLanguage(e.target.value as 'om' | 'am' | 'en')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                <option value="om">Afaan Oromoo (om)</option>
                <option value="am">አማርኛ (am)</option>
                <option value="en">English (en)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Keywords (comma-separated)</label>
              <input
                value={uploadKeywords}
                onChange={(e) => setUploadKeywords(e.target.value)}
                placeholder="rural land, certificate, cancellation"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Related Laws (comma-separated)</label>
              <input
                value={uploadRelatedLaws}
                onChange={(e) => setUploadRelatedLaws(e.target.value)}
                placeholder="Dambii 151/2005"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Source / Reference</label>
              <input
                value={uploadSourceRef}
                onChange={(e) => setUploadSourceRef(e.target.value)}
                placeholder="Negarit Gazeta / Official Bureau"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
          </div>

          <div className="text-xs space-y-2">
            <label className="block text-slate-300">Legal Issue Summary (optional — extracted automatically if omitted)</label>
            <input
              value={uploadSummary}
              onChange={(e) => setUploadSummary(e.target.value)}
              placeholder="Concise summary of the legal scope"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>

          {!selectedFile && (
            <div className="text-xs space-y-2">
              <label className="block text-slate-300">Or Paste Verbatim Legal Text (optional when uploading file)</label>
              <textarea
                rows={6}
                value={uploadRawText}
                onChange={(e) => setUploadRawText(e.target.value)}
                placeholder="Paste exact verbatim legal text..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={uploadIsPublic} onChange={(e) => setUploadIsPublic(e.target.checked)} />
              Public Legal Library (uncheck for Institution-Restricted confidential documents)
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={publishImmediately} onChange={(e) => setPublishImmediately(e.target.checked)} />
              Verify &amp; Publish immediately after extraction (otherwise stage in Pending Verification)
            </label>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Processing & Indexing...' : 'Upload, Extract & Index Document'}
          </button>
        </form>
      )}

      {/* Batch Upload Tab */}
      {activeTab === 'batch' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 text-xs">
          <h2 className="text-base font-bold text-white">Batch Legal Document Upload</h2>
          <p className="text-slate-400">
            Upload up to 20 legal files at once. Each file undergoes server validation, SHA-256 deduplication, text/OCR extraction, language detection, sectioning, and review staging.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              value={batchCategory}
              onChange={(e) => setBatchCategory(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
            <select
              value={batchJurisdiction}
              onChange={(e) => setBatchJurisdiction(e.target.value as 'oromia' | 'federal')}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="oromia">Oromia Regional State</option>
              <option value="federal">Federal (FDRE)</option>
            </select>
            <input
              value={batchAuthority}
              onChange={(e) => setBatchAuthority(e.target.value)}
              placeholder="Issuing Authority (optional)"
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>

          <input
            type="file"
            multiple
            accept={ACCEPTED_FORMATS}
            onChange={(e) => setBatchFiles(Array.from(e.target.files || []))}
            className="block w-full text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:font-semibold file:bg-amber-500 file:text-slate-950"
          />

          {batchFiles.length > 0 && (
            <div className="space-y-1 text-slate-300">
              {batchFiles.map((f, idx) => (
                <div key={idx}>{f.name} · {(f.size / 1024).toFixed(1)} KB</div>
              ))}
            </div>
          )}

          <button
            onClick={() => void handleBatchUpload()}
            disabled={batchUploading || batchFiles.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-50"
          >
            <Layers className="w-4 h-4" />
            {batchUploading ? 'Running Batch Ingestion...' : `Start Batch Upload (${batchFiles.length})`}
          </button>

          {batchResults.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-slate-800">
              {batchResults.map((job) => (
                <div key={job.jobId} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-white">{job.fileName}</div>
                    <div className="text-slate-400">
                      Status: {job.status} · Chunks: {job.chunkCount} {job.warnings.length > 0 ? `· ${job.warnings.join('; ')}` : ''}
                    </div>
                  </div>
                  <span className="font-mono text-amber-300">{job.sha256Checksum.slice(0, 12)}...</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Categories & Settings Tab */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-amber-400" />
              Legal Document Categories ({categories.length})
            </h2>
            <div className="flex gap-2">
              <input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="New category name (e.g., Tax Directives)"
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <button
                onClick={() => void handleAddCategory()}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {categories.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <span className="text-white font-medium">{c.name}</span>
                  <span className="text-[11px] text-slate-400">{c.isDefault ? 'Official Default' : 'Admin Custom'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Administrative Upload Limits</h2>
            <p className="text-slate-400">
              Configure server-enforced maximum upload file size (1 MB to 100 MB) within infrastructure bounds.
            </p>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                min={1}
                max={100}
                value={maxMbInput}
                onChange={(e) => setMaxMbInput(e.target.value)}
                className="w-28 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <span className="text-slate-300">MB</span>
              <button
                onClick={() => void handleSaveUploadLimit()}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold"
              >
                Save Limit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Version & Upload History Tab */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Version History ({versionEvents.length})</h2>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {versionEvents.map((v, idx) => (
                <div key={`${v.sourceId}_${v.versionNumber}_${idx}`} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-white font-semibold">
                    <span>v{v.versionNumber} · {v.title}</span>
                    <span className="text-amber-300">{v.amendmentType}</span>
                  </div>
                  <div className="text-slate-400">{v.fileName} · {v.changeNote}</div>
                  <div className="text-[11px] text-slate-500 font-mono">SHA-256: {v.sha256.slice(0, 20)}... · {v.createdAt}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Upload &amp; Governance Audit Log ({auditEntries.length})</h2>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {auditEntries.length === 0 ? (
                <p className="text-slate-400">No audit entries available (or login as authorized editor to inspect).</p>
              ) : (
                auditEntries.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-white font-semibold">
                      <span>{a.action}</span>
                      <span className="text-slate-400 text-[11px]">{a.timestamp}</span>
                    </div>
                    {a.title && <div className="text-amber-300">{a.title}</div>}
                    <div className="text-slate-400">{a.details}</div>
                    <div className="text-[11px] text-slate-500">Actor: {a.email || a.uid} ({a.role || 'editor'})</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Processing Errors & Ingestion Jobs Tab */}
      {activeTab === 'errors' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="text-base font-bold text-white">Ingestion Jobs &amp; Processing Errors ({jobs.length})</h2>
          {jobs.length === 0 ? (
            <p className="text-slate-400">No ingestion jobs recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {jobs.map((job) => (
                <div key={job.jobId} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-semibold text-white">
                      {job.fileName} · <span className="text-amber-300 uppercase">{job.status}</span>
                    </div>
                    {job.error && <div className="text-rose-300">{job.error}</div>}
                    {job.warnings.length > 0 && <div className="text-amber-200">{job.warnings.join(' | ')}</div>}
                    <div className="text-slate-400">
                      Size: {(job.fileSizeBytes / 1024).toFixed(1)} KB · Chunks: {job.chunkCount} · Retries: {job.retries}
                    </div>
                  </div>
                  {(job.status === 'failed' || job.status === 'needs_review') && (
                    <button
                      onClick={() => void handleRetryJob(job.jobId)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retry Processing
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Document Inspection, Metadata Edit & Lifecycle Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 text-xs">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-white">{previewDoc.title}</h2>
                <p className="text-slate-400">
                  ID: {previewDoc.id} · Status: {previewDoc.workflowStatus || previewDoc.status} · Amendment: {previewDoc.amendmentStatus || 'unknown'}
                </p>
              </div>
              <button onClick={() => setPreviewDoc(null)} className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Metadata & Hash Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
              <div>
                <span className="text-slate-400">Document No:</span>{' '}
                <span className="text-white font-semibold">{previewDoc.documentNumber || previewDoc.proclamationNumber || 'unknown'}</span>
              </div>
              <div>
                <span className="text-slate-400">Language:</span>{' '}
                <span className="text-white font-semibold uppercase">{previewDoc.language || 'unknown'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">SHA-256:</span>
                <span className="font-mono text-amber-300">{(previewDoc.sha256Checksum || 'unknown').slice(0, 16)}...</span>
                {previewDoc.sha256Checksum && (
                  <button
                    onClick={() => {
                      void navigator.clipboard.writeText(previewDoc.sha256Checksum || '');
                      setCopiedHash(true);
                      setTimeout(() => setCopiedHash(false), 1500);
                    }}
                    className="text-slate-400 hover:text-white"
                    title="Copy full SHA-256"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
                {copiedHash && <span className="text-emerald-400">Copied</span>}
              </div>
            </div>

            {hasOriginalBinary && (
              <button
                onClick={() => void downloadOriginalSourceBinary(previewDoc.id, previewDoc.fileName || `${previewDoc.id}.bin`)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold"
              >
                <Download className="w-4 h-4" /> Download Preserved Original ({previewDoc.fileName})
              </button>
            )}

            {/* Metadata & Extracted Text Editor */}
            <div className="space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
              <div className="font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-400" />
                Inspect &amp; Edit Metadata / Extracted Text Before Publication
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input value={editingTitle} onChange={(e) => setEditingTitle(e.target.value)} placeholder="Title" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
                <input value={editingDocNo} onChange={(e) => setEditingDocNo(e.target.value)} placeholder="Document Number" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
                <input value={editingAuthority} onChange={(e) => setEditingAuthority(e.target.value)} placeholder="Issuing Authority" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
                <select value={editingCategory} onChange={(e) => setEditingCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white">
                  {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
                <input value={editingEffectiveDate} onChange={(e) => setEditingEffectiveDate(e.target.value)} placeholder="Effective Date" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
                <input value={editingRelatedLaws} onChange={(e) => setEditingRelatedLaws(e.target.value)} placeholder="Related Laws (comma-separated)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
              </div>
              <input value={editingKeywords} onChange={(e) => setEditingKeywords(e.target.value)} placeholder="Keywords (comma-separated)" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
              <textarea
                rows={10}
                value={editingText}
                onChange={(e) => setEditingText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono"
              />
              <button
                onClick={() => void handleSaveExtractedAndMetadata()}
                disabled={modalBusy}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                Save Edits &amp; Re-Index Chunks
              </button>
            </div>

            {/* Structured Sections & Indexed Chunks */}
            {(previewDoc.sections?.length || previewChunks.length) > 0 && (
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
                <div className="font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-400" />
                  Indexed Legal Sections ({previewDoc.sections?.length || previewChunks.length})
                </div>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {(previewDoc.sections || []).slice(0, 20).map((s, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="font-semibold text-amber-300">
                        {s.articleNumber ? `Art. ${s.articleNumber} · ` : ''}{s.title} {s.pageNumber ? `(Page ${s.pageNumber})` : ''}
                      </div>
                      <div className="text-slate-300 line-clamp-2">{s.content}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Governance, Approval & Lifecycle Transitions */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="font-bold text-white">Verification, Publication &amp; Amendment Lifecycle</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Review / amendment / repeal notes (required for audit log)"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                />
                <input
                  value={supersededByInput}
                  onChange={(e) => setSupersededByInput(e.target.value)}
                  placeholder="Superseded By (Document ID or Proclamation No.)"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button disabled={modalBusy} onClick={() => void handleLifecycleAction('APPROVE')} className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold">Approve</button>
                <button disabled={modalBusy} onClick={() => void handleLifecycleAction('PUBLISH')} className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">Verify &amp; Publish</button>
                <button disabled={modalBusy} onClick={() => void handleLifecycleAction('REQUEST_CORRECTION')} className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold">Request Correction</button>
                <button disabled={modalBusy} onClick={() => void handleLifecycleAction('REJECT')} className="px-3 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-semibold">Reject</button>
                <button disabled={modalBusy} onClick={() => void handleLifecycleAction('MARK_AMENDED')} className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold">Mark Amended</button>
                <button disabled={modalBusy} onClick={() => void handleLifecycleAction('MARK_REPEALED')} className="px-3 py-2 rounded-xl bg-rose-900 hover:bg-rose-800 text-white font-semibold">Mark Repealed</button>
                <button disabled={modalBusy} onClick={() => void handleLifecycleAction('MARK_SUPERSEDED')} className="px-3 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-semibold">Mark Superseded</button>
              </div>
            </div>

            {/* Upload New Version Directly (Preserves Previous Versions) */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="font-bold text-white">Upload New Version (Preserves Existing Versions v1..v{previewDoc.versions?.length || 1})</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="file"
                  accept={ACCEPTED_FORMATS}
                  onChange={(e) => setVersionFile(e.target.files?.[0] || null)}
                  className="text-slate-300"
                />
                <select
                  value={versionAmendmentType}
                  onChange={(e) => setVersionAmendmentType(e.target.value as any)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                >
                  <option value="AMENDED">AMENDED</option>
                  <option value="CORRECTION">CORRECTION</option>
                  <option value="SUPERSEDED">SUPERSEDED</option>
                  <option value="REPEALED">REPEALED</option>
                </select>
                <input
                  value={versionChangeNote}
                  onChange={(e) => setVersionChangeNote(e.target.value)}
                  placeholder="Amendment / change summary"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <button
                disabled={modalBusy || !versionFile}
                onClick={() => void handleModalUploadNewVersion()}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold disabled:opacity-50"
              >
                Upload New Version
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default PermanentDocumentManagementView;
