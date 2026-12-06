import { getAuth } from 'firebase/auth';
import type {
  IngestionJobRecord,
  LegalDocumentCategory,
  LegalJurisdiction,
  LegalSearchResponse,
  LegalSourceType,
} from '../types/legalAnswer';

export interface LegalDocumentSection {
  title: string;
  chapter?: string;
  articleNumber?: string;
  pageNumber?: number;
  content: string;
}

export interface LegalSourceVersion {
  versionId: string;
  versionNumber: number;
  fileName: string;
  fileSizeBytes: number;
  fileMimeType: string;
  sha256Checksum: string;
  storagePath: string;
  extractedTextLength: number;
  ocrApplied: boolean;
  ocrConfidence?: number;
  needsHumanReview?: boolean;
  createdAt: string;
  createdByUid: string;
  createdByEmail?: string;
  amendmentType?: 'INITIAL' | 'AMENDED' | 'REPEALED' | 'SUPERSEDED' | 'CORRECTION';
  changeNote: string;
  supersededVersionId?: string;
}

export interface LegalReviewEntry {
  reviewId: string;
  reviewerUid: string;
  reviewerRole: string;
  reviewerEmail?: string;
  action:
    | 'SUBMITTED'
    | 'APPROVED'
    | 'REJECTED'
    | 'NEEDS_CORRECTION'
    | 'PUBLISHED'
    | 'UPDATED'
    | 'ARCHIVED'
    | 'VERSION_ADDED'
    | 'MARKED_AMENDED'
    | 'MARKED_REPEALED'
    | 'MARKED_SUPERSEDED';
  notes: string;
  timestamp: string;
}

export interface PermanentLegalDocument {
  id: string;
  title: string;
  titleOm?: string;
  titleAm?: string;
  titleEn?: string;
  sourceType: LegalSourceType;
  category?: LegalDocumentCategory;
  jurisdiction: 'federal' | 'oromia';
  issuingInstitution: string;
  courtName?: string;
  documentNumber?: string;
  proclamationNumber?: string;
  decisionNumber?: string;
  yearOfIssuance?: number | 'unknown';
  volume?: string;
  page?: string;
  articleNumbers?: string[];
  keywords?: string[];
  relatedLaws?: string[];
  legalIssueSummary: string;
  holdingOrRule: string;
  relevantText?: string;
  sections?: LegalDocumentSection[];
  language?: 'om' | 'am' | 'en';
  officialSourceName?: string;
  officialSourceUrl?: string;
  sourceReference?: string;
  fileName?: string;
  originalFileReference?: string;
  documentStoragePath?: string;
  dateEC?: string;
  dateGC?: string;
  effectiveDate?: string;
  uploadDate?: string;
  importDate?: string;
  status: string;
  amendmentStatus?: 'published' | 'amended' | 'repealed' | 'superseded' | 'unknown';
  workflowStatus?: string;
  authorityTier?: string;
  sha256Checksum?: string;
  ocrApplied?: boolean;
  ocrConfidence?: number;
  needsHumanReview?: boolean;
  isPublic?: boolean;
  institutionId?: string;
  uploaderUid?: string;
  uploaderRole?: string;
  uploaderEmail?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  supersededBy?: string;
  versions?: LegalSourceVersion[];
  reviewHistory?: LegalReviewEntry[];
}

export interface LegalCategoryEntry {
  id: string;
  name: string;
  isDefault: boolean;
  createdAt: string;
  createdByUid?: string;
}

export interface LegalAuditEntry {
  id: string;
  action: string;
  sourceId?: string;
  title?: string;
  uid: string;
  email?: string;
  role?: string;
  institutionId?: string | null;
  details?: string;
  timestamp: string;
}

export interface DuplicateCheckResult {
  ok: boolean;
  hasDuplicate: boolean;
  exactSha256Match?: PermanentLegalDocument;
  numberMatch?: PermanentLegalDocument;
  titleMatches: PermanentLegalDocument[];
}

export interface UploadLegalIngestionPayload {
  title?: string;
  category?: LegalDocumentCategory;
  sourceType?: LegalSourceType;
  jurisdiction?: LegalJurisdiction;
  issuingInstitution?: string;
  courtName?: string;
  decisionDate?: string;
  dateEC?: string;
  effectiveDate?: string;
  yearOfIssuance?: number | 'unknown';
  caseNumber?: string;
  documentNumber?: string;
  proclamationNumber?: string;
  legalSubject?: string;
  keywords?: string[];
  relatedLaws?: string[];
  articleNumbers?: string[];
  verificationStatus?: 'VERIFIED' | 'UNVERIFIED' | 'UNDER_REVIEW';
  isPublic?: boolean;
  fileName: string;
  mimeType: string;
  fileBase64?: string;
  textContent?: string;
  language?: 'om' | 'am' | 'en';
  officialSourceName?: string;
  sourceReference?: string;
  allowNewVersion?: boolean;
  targetSourceId?: string;
  changeNote?: string;
}

async function getAuthHeaders(includeJsonContentType = true): Promise<Record<string, string>> {
  const headers: Record<string, string> = includeJsonContentType
    ? { 'Content-Type': 'application/json' }
    : {};
  try {
    const user = getAuth().currentUser;
    if (user) {
      const token = await user.getIdToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
  } catch {
    // Caller remains unauthenticated; server will enforce 401/403 where required
  }
  return headers;
}

async function parseJsonOrThrow(res: Response, fallbackMsg: string): Promise<any> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `${fallbackMsg} (HTTP ${res.status})`);
  }
  return data;
}

export async function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = raw.indexOf(',');
      resolve(commaIdx >= 0 ? raw.slice(commaIdx + 1) : raw);
    };
    reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export async function computeFileSha256Hex(file: File): Promise<string | undefined> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return undefined;
  }
  const buffer = await file.arrayBuffer();
  const digest = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function listLibrarySources(filters?: {
  status?: string;
  jurisdiction?: string;
  category?: string;
  search?: string;
}): Promise<PermanentLegalDocument[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.jurisdiction && filters.jurisdiction !== 'all') params.set('jurisdiction', filters.jurisdiction);
  if (filters?.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters?.search?.trim()) params.set('search', filters.search.trim());

  const headers = await getAuthHeaders(false);
  const res = await fetch(`/api/legal/sources?${params.toString()}`, { headers });
  const data = await parseJsonOrThrow(res, 'Failed to load legal library sources');
  return Array.isArray(data?.sources) ? data.sources : [];
}

export async function searchLibraryDocuments(
  query: string,
  options?: { jurisdiction?: LegalJurisdiction; category?: LegalDocumentCategory; verificationFilter?: 'verified' | 'all' }
): Promise<LegalSearchResponse> {
  const headers = await getAuthHeaders(true);
  const res = await fetch('/api/legal/search', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query,
      jurisdiction: options?.jurisdiction || 'both',
      category: options?.category,
      verificationFilter: options?.verificationFilter || 'all',
      mode: 'deep',
      maxResults: 25,
    }),
  });
  return parseJsonOrThrow(res, 'Legal library search failed');
}

export async function checkSourceDuplicates(args: {
  sha256Checksum?: string;
  documentNumber?: string;
  title?: string;
}): Promise<DuplicateCheckResult> {
  const headers = await getAuthHeaders(true);
  const res = await fetch('/api/legal/sources/check-duplicate', {
    method: 'POST',
    headers,
    body: JSON.stringify(args),
  });
  return parseJsonOrThrow(res, 'Duplicate check failed');
}

export async function uploadDocumentsBatch(
  files: UploadLegalIngestionPayload[]
): Promise<{ ok: boolean; jobs: IngestionJobRecord[] }> {
  const headers = await getAuthHeaders(true);
  const res = await fetch('/api/legal/ingestion/upload', {
    method: 'POST',
    headers,
    body: JSON.stringify({ files }),
  });
  return parseJsonOrThrow(res, 'Document upload failed');
}

export async function uploadNewDocumentVersion(
  sourceId: string,
  payload: UploadLegalIngestionPayload & {
    amendmentType?: 'AMENDED' | 'REPEALED' | 'SUPERSEDED' | 'CORRECTION';
    changeNote: string;
  }
): Promise<{ ok: boolean; job: IngestionJobRecord; source: PermanentLegalDocument }> {
  const headers = await getAuthHeaders(true);
  const res = await fetch(`/api/legal/sources/${encodeURIComponent(sourceId)}/versions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res, 'Version upload failed');
}

export async function reviewLibraryDocument(
  sourceId: string,
  payload: {
    action:
      | 'APPROVE'
      | 'REJECT'
      | 'REQUEST_CORRECTION'
      | 'PUBLISH'
      | 'ARCHIVE'
      | 'MARK_AMENDED'
      | 'MARK_REPEALED'
      | 'MARK_SUPERSEDED';
    reviewNotes: string;
    supersededBy?: string;
  }
): Promise<{ ok: boolean; sourceId: string; status: string; message: string; source: PermanentLegalDocument }> {
  const headers = await getAuthHeaders(true);
  const res = await fetch(`/api/legal/sources/${encodeURIComponent(sourceId)}/review`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res, 'Document review transition failed');
}

export async function updateLibraryDocumentMetadata(
  sourceId: string,
  updates: Record<string, unknown>
): Promise<{ ok: boolean; source: PermanentLegalDocument }> {
  const headers = await getAuthHeaders(true);
  const res = await fetch(`/api/legal/sources/${encodeURIComponent(sourceId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(updates),
  });
  return parseJsonOrThrow(res, 'Document metadata update failed');
}

export async function fetchDocumentContentDetails(sourceId: string): Promise<{
  ok: boolean;
  source: PermanentLegalDocument;
  chunks: Array<{ chunkId: string; pageNumber: number; sectionIndex: number; text: string }>;
  hasOriginalBinary: boolean;
  downloadUrl?: string;
}> {
  const headers = await getAuthHeaders(false);
  const res = await fetch(`/api/legal/sources/${encodeURIComponent(sourceId)}/content`, { headers });
  return parseJsonOrThrow(res, 'Failed to fetch document content');
}

export async function downloadOriginalSourceBinary(sourceId: string, fallbackFileName: string): Promise<void> {
  const headers = await getAuthHeaders(false);
  const res = await fetch(`/api/legal/sources/${encodeURIComponent(sourceId)}/content?download=1`, { headers });
  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(errBody?.message || errBody?.error || `Download failed (HTTP ${res.status})`);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fallbackFileName || `${sourceId}.bin`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
}

export async function fetchLegalCategories(): Promise<LegalCategoryEntry[]> {
  const res = await fetch('/api/legal/categories');
  const data = await parseJsonOrThrow(res, 'Failed to load legal categories');
  return Array.isArray(data?.categories) ? data.categories : [];
}

export async function createCustomLegalCategory(name: string): Promise<LegalCategoryEntry> {
  const headers = await getAuthHeaders(true);
  const res = await fetch('/api/legal/categories', {
    method: 'POST',
    headers,
    body: JSON.stringify({ name }),
  });
  const data = await parseJsonOrThrow(res, 'Failed to create category');
  return data.category;
}

export async function fetchIngestionJobs(): Promise<IngestionJobRecord[]> {
  const headers = await getAuthHeaders(false);
  const res = await fetch('/api/legal/ingestion/jobs', { headers });
  const data = await parseJsonOrThrow(res, 'Failed to load ingestion jobs');
  return Array.isArray(data?.jobs) ? data.jobs : [];
}

export async function retryIngestionJob(jobId: string): Promise<IngestionJobRecord> {
  const headers = await getAuthHeaders(true);
  const res = await fetch(`/api/legal/ingestion/jobs/${encodeURIComponent(jobId)}/retry`, {
    method: 'POST',
    headers,
  });
  const data = await parseJsonOrThrow(res, 'Retry failed');
  return data.job;
}

export async function fetchIngestionConfig(): Promise<{ maxUploadBytes: number; supportedExtensions: string[] }> {
  const headers = await getAuthHeaders(false);
  const res = await fetch('/api/legal/ingestion/config', { headers });
  return parseJsonOrThrow(res, 'Failed to load ingestion settings');
}

export async function updateMaxUploadBytesConfig(maxUploadBytes: number): Promise<number> {
  const headers = await getAuthHeaders(true);
  const res = await fetch('/api/legal/ingestion/config', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ maxUploadBytes }),
  });
  const data = await parseJsonOrThrow(res, 'Failed to update upload size limit');
  return data.maxUploadBytes;
}

export async function fetchLegalAuditTrail(limit = 100): Promise<LegalAuditEntry[]> {
  const headers = await getAuthHeaders(false);
  const res = await fetch(`/api/legal/audit?limit=${limit}`, { headers });
  const data = await parseJsonOrThrow(res, 'Failed to load audit log');
  return Array.isArray(data?.entries) ? data.entries : [];
}
