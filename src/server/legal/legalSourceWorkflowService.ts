import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Firestore } from 'firebase-admin/firestore';
import {
  PERMANENT_LEGAL_CATEGORIES,
  type AmendmentStatus,
  type AuthorityTier,
  type ExtractedLegalStructure,
  type ExtractedPageEntry,
  type LegalDocumentCategory,
  type LegalDocumentSection,
  type LegalReviewEntry,
  type LegalSourceRecord,
  type LegalSourceType,
  type LegalSourceVersion,
  type LegalWorkflowStatus,
  type VerificationStatus,
} from './legalTypes';

export interface UploadLegalSourcePayload {
  title: string;
  sourceType: LegalSourceType;
  category?: LegalDocumentCategory;
  jurisdiction: 'federal' | 'oromia';
  issuingInstitution: string;
  courtName?: string;
  proclamationNumber?: string;
  decisionNumber?: string;
  documentNumber?: string;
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
  fileName: string;
  fileMimeType: string;
  fileBase64?: string;
  fileSizeBytes?: number;
  sha256Checksum?: string;
  dateEC?: string;
  dateGC?: string;
  effectiveDate?: string;
  originalDateTime?: string;
  importDate?: string;
  officialSourceName?: string;
  officialSourceUrl?: string;
  sourceReference?: string;
  channelHandle?: string;
  telegramPostUrl?: string;
  messageId?: string;
  ocrApplied?: boolean;
  ocrConfidence?: number;
  needsHumanReview?: boolean;
  structuredExtraction?: ExtractedLegalStructure;
  verificationStatus?: VerificationStatus;
  amendmentStatus?: AmendmentStatus;
  workflowStatus?: LegalWorkflowStatus;
  isPublic?: boolean;
  institutionId?: string;
  uploaderUid: string;
  uploaderRole: string;
  uploaderEmail?: string;
  allowNewVersion?: boolean;
  targetSourceId?: string;
  changeNote?: string;
}

export interface ReviewLegalSourcePayload {
  sourceId: string;
  action:
    | 'APPROVE'
    | 'REJECT'
    | 'REQUEST_CORRECTION'
    | 'PUBLISH'
    | 'ARCHIVE'
    | 'MARK_AMENDED'
    | 'MARK_REPEALED'
    | 'MARK_SUPERSEDED';
  reviewerUid: string;
  reviewerRole: string;
  reviewerEmail?: string;
  reviewNotes: string;
  supersededBy?: string;
  enforceTwoPersonReview?: boolean;
}

export interface UpdateSourceMetadataPayload {
  sourceId: string;
  title?: string;
  category?: LegalDocumentCategory;
  sourceType?: LegalSourceType;
  jurisdiction?: 'federal' | 'oromia';
  issuingInstitution?: string;
  courtName?: string;
  proclamationNumber?: string;
  decisionNumber?: string;
  documentNumber?: string;
  yearOfIssuance?: number | 'unknown';
  volume?: string;
  page?: string;
  articleNumbers?: string[];
  keywords?: string[];
  relatedLaws?: string[];
  legalIssueSummary?: string;
  holdingOrRule?: string;
  relevantText?: string;
  sections?: LegalDocumentSection[];
  language?: 'om' | 'am' | 'en';
  dateEC?: string;
  dateGC?: string;
  effectiveDate?: string;
  officialSourceName?: string;
  officialSourceUrl?: string;
  sourceReference?: string;
  status?: VerificationStatus;
  amendmentStatus?: AmendmentStatus;
  supersededBy?: string;
  editorUid: string;
  editorRole: string;
  editorEmail?: string;
  changeNote?: string;
}

export interface CreateVersionPayload {
  targetSourceId: string;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  sha256Checksum: string;
  storagePath: string;
  relevantText: string;
  sections?: LegalDocumentSection[];
  structuredExtraction?: ExtractedLegalStructure;
  ocrApplied?: boolean;
  ocrConfidence?: number;
  needsHumanReview?: boolean;
  amendmentType?: 'AMENDED' | 'REPEALED' | 'SUPERSEDED' | 'CORRECTION';
  changeNote: string;
  relatedLaws?: string[];
  effectiveDate?: string;
  uploaderUid: string;
  uploaderRole: string;
  uploaderEmail?: string;
  publishImmediately?: boolean;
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

// In-memory backing caches for fast local retrieval & Starter-tier resilient operation
const localSourcesCache = new Map<string, LegalSourceRecord>();
const checksumIndex = new Map<string, string>(); // sha256 -> sourceId
const localAuditTrail: LegalAuditEntry[] = [];
const customCategoriesMap = new Map<string, LegalCategoryEntry>();

// Optional callback registered by documentIngestionPipeline.ts to keep search chunks fresh without circular imports
let chunkReindexerCallback: ((source: LegalSourceRecord, pages?: ExtractedPageEntry[]) => void) | null = null;

export function registerChunkReindexer(
  fn: (source: LegalSourceRecord, pages?: ExtractedPageEntry[]) => void
): void {
  chunkReindexerCallback = fn;
}

function recordAuditEvent(
  db: Firestore | null,
  event: Omit<LegalAuditEntry, 'id' | 'timestamp'>
): void {
  const entry: LegalAuditEntry = {
    ...event,
    id: `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    timestamp: new Date().toISOString(),
  };
  localAuditTrail.unshift(entry);
  if (localAuditTrail.length > 500) {
    localAuditTrail.length = 500;
  }

  if (db) {
    void db
      .collection('legal_sources_audit')
      .add({
        action: entry.action,
        sourceId: entry.sourceId || null,
        title: entry.title || null,
        uid: entry.uid,
        email: entry.email || null,
        role: entry.role || null,
        institutionId: entry.institutionId || null,
        details: entry.details || null,
        timestamp: entry.timestamp,
      })
      .catch(() => {
        // Non-fatal in Starter Tier / local dev
      });
  }
}

export async function getLegalAuditHistory(
  db: Firestore | null,
  limit = 100
): Promise<LegalAuditEntry[]> {
  const combined = [...localAuditTrail];
  if (db) {
    try {
      const snap = await db
        .collection('legal_sources_audit')
        .orderBy('timestamp', 'desc')
        .limit(limit)
        .get();
      for (const doc of snap.docs) {
        const d = doc.data() as any;
        if (!combined.some((x) => x.timestamp === d.timestamp && x.action === d.action && x.sourceId === d.sourceId)) {
          combined.push({
            id: doc.id,
            action: d.action || 'EVENT',
            sourceId: d.sourceId || undefined,
            title: d.title || undefined,
            uid: d.uid || 'unknown',
            email: d.email || undefined,
            role: d.role || undefined,
            institutionId: d.institutionId || null,
            details: d.details || undefined,
            timestamp: d.timestamp || new Date().toISOString(),
          });
        }
      }
    } catch {
      // Offline / restricted IAM fallback
    }
  }
  return combined
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

export function calculateSha256(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function isAuthorizedLegalEditor(role?: string, email?: string): boolean {
  if (email && (email === 'ayeledha@gmail.com' || email.endsWith('@saiethio.com'))) return true;
  if (!role) return false;
  const normalized = role.toLowerCase().trim();
  return [
    'admin',
    'superadmin',
    'super_admin',
    'court_admin',
    'judge',
    'legal_expert',
    'prosecutor',
    'registrar',
  ].includes(normalized);
}

function inferAuthorityTier(sourceType: LegalSourceType, status: VerificationStatus, jurisdiction: string): AuthorityTier {
  if (
    status === 'UNVERIFIED' ||
    status === 'UNDER_REVIEW' ||
    status === 'REJECTED' ||
    status === 'REPEALED' ||
    status === 'SUPERSEDED'
  ) {
    return 'unverified_material';
  }
  if (sourceType === 'cassation_decision') return 'binding_precedent';
  if (sourceType === 'court_decision' || sourceType === 'court_judgment') return 'persuasive_authority';
  if (
    sourceType === 'constitution' ||
    sourceType === 'proclamation' ||
    sourceType === 'civil_code' ||
    sourceType === 'criminal_code'
  ) {
    return 'statutory_primary';
  }
  if (
    sourceType === 'regulation' ||
    sourceType === 'directive' ||
    sourceType === 'official_guideline' ||
    sourceType === 'land_administration'
  ) {
    return 'statutory_secondary';
  }
  return jurisdiction === 'federal' ? 'commentary' : 'commentary';
}

function buildSearchTokens(payload: Partial<LegalSourceRecord>): string[] {
  const tokens = new Set<string>();
  const fields = [
    payload.title,
    payload.issuingInstitution,
    payload.courtName,
    payload.category,
    payload.documentNumber,
    payload.proclamationNumber,
    payload.decisionNumber,
    payload.volume,
    ...(payload.articleNumbers || []),
    ...(payload.keywords || []),
    ...(payload.relatedLaws || []),
  ];
  for (const field of fields) {
    if (!field) continue;
    const norm = String(field).toLowerCase().trim();
    if (norm && norm !== 'unknown') tokens.add(norm);
    for (const part of norm.split(/[\s,;/()-]+/)) {
      if (part.length >= 2 && part !== 'unknown') tokens.add(part);
    }
  }
  return [...tokens].slice(0, 60);
}

function initDefaultCategories() {
  for (const catName of PERMANENT_LEGAL_CATEGORIES) {
    const id = catName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (!customCategoriesMap.has(id)) {
      customCategoriesMap.set(id, {
        id,
        name: catName,
        isDefault: true,
        createdAt: '2026-01-01T00:00:00.000Z',
      });
    }
  }
}
initDefaultCategories();

export async function listLegalCategories(db: Firestore | null): Promise<LegalCategoryEntry[]> {
  initDefaultCategories();
  if (db) {
    try {
      const snap = await db.collection('legal_categories').limit(100).get();
      for (const d of snap.docs) {
        const data = d.data() as any;
        if (data?.name && !customCategoriesMap.has(d.id)) {
          customCategoriesMap.set(d.id, {
            id: d.id,
            name: String(data.name),
            isDefault: Boolean(data.isDefault),
            createdAt: data.createdAt || new Date().toISOString(),
            createdByUid: data.createdByUid,
          });
        }
      }
    } catch {
      // fallback to in-memory categories
    }
  }
  return [...customCategoriesMap.values()];
}

export async function addCustomLegalCategory(
  db: Firestore | null,
  args: { name: string; uid: string; role: string; email?: string }
): Promise<LegalCategoryEntry> {
  if (!isAuthorizedLegalEditor(args.role, args.email)) {
    throw new Error('UNAUTHORIZED: Caller lacks permission to create legal categories.');
  }
  const cleanName = args.name.trim();
  if (cleanName.length < 3 || cleanName.length > 80) {
    throw new Error('INVALID_CATEGORY_NAME: Category name must be between 3 and 80 characters.');
  }
  const existing = [...customCategoriesMap.values()].find(
    (c) => c.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (existing) return existing;

  const id = `custom_${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
  const entry: LegalCategoryEntry = {
    id,
    name: cleanName,
    isDefault: false,
    createdAt: new Date().toISOString(),
    createdByUid: args.uid,
  };
  customCategoriesMap.set(id, entry);

  if (db) {
    try {
      await db.collection('legal_categories').doc(id).set(entry);
    } catch {
      // non-fatal
    }
  }
  recordAuditEvent(db, {
    action: 'CATEGORY_CREATED',
    uid: args.uid,
    email: args.email,
    role: args.role,
    details: `Created category "${cleanName}" (${id})`,
  });
  return entry;
}

/**
 * Parses numbered articles cleanly into structured LegalDocumentSection entries without altering original text.
 */
export function parseLegalSectionsFromText(text: string): LegalDocumentSection[] {
  const lines = text.split('\n');
  const sections: LegalDocumentSection[] = [];
  let currentChapter: string | undefined;
  let currentSection: LegalDocumentSection | null = null;
  let currentPage = 1;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const pageMarker = line.match(/^\[Page\s+(\d+)\]$/i);
    if (pageMarker) {
      currentPage = parseInt(pageMarker[1], 10) || currentPage;
      continue;
    }

    const chapterMatch = line.match(/^(?:Boqonnaa|Chapter|Part|Kutaa|ምዕራፍ)\s+([A-Za-z0-9IVX]+(?:[:.\s-]+.*)?)$/i);
    if (chapterMatch) {
      currentChapter = line;
      continue;
    }

    const artMatch = line.match(
      /^(?:(\d{1,3})\)\s+(.+)|(?:Keewwata|Keeyyata|Art\.?|Article|አንቀጽ|አንቀፅ)\s+(\d+(?:\(\d+\))?)[:.\-\s]*(.*))$/i
    );
    if (artMatch && line.length < 180) {
      if (currentSection && currentSection.content.trim()) {
        sections.push({
          ...currentSection,
          content: currentSection.content.trim(),
        });
      }
      const artNo = artMatch[1] || artMatch[3];
      const artTitle = (artMatch[2] || artMatch[4] || `Article ${artNo}`).trim();
      currentSection = {
        title: artTitle || `Article ${artNo}`,
        chapter: currentChapter,
        articleNumber: artNo,
        pageNumber: currentPage,
        content: rawLine,
      };
      continue;
    }

    if (currentSection) {
      currentSection.content += `\n${rawLine}`;
    } else if (line.length > 0) {
      currentSection = {
        title: 'Preamble / Header',
        chapter: currentChapter,
        pageNumber: currentPage,
        content: rawLine,
      };
    }
  }

  if (currentSection && currentSection.content.trim()) {
    sections.push({
      ...currentSection,
      content: currentSection.content.trim(),
    });
  }

  return sections;
}

function seedOfficialOromiaDirective01_2009() {
  const docId = 'oro_dir_01_2009_bbiflb_132';
  if (localSourcesCache.has(docId)) return;

  const candidatePaths = [
    path.resolve(process.cwd(), 'public/assets/aistudio/Qajeelfama_Waraqaa_Ragaa_Seeraan_Ala_Kenname_Haquu_Sirreeffame_958a3cec.txt'),
  ];

  let rawText = '';
  for (const p of candidatePaths) {
    try {
      if (fs.existsSync(p)) {
        rawText = fs.readFileSync(p, 'utf8').trim();
        break;
      }
    } catch {
      // skip
    }
  }

  if (!rawText) return;

  const checksum = calculateSha256(Buffer.from(rawText, 'utf8'));
  const sections = parseLegalSectionsFromText(rawText);
  const articleNumbers = sections
    .map((s) => s.articleNumber)
    .filter((a): a is string => Boolean(a));

  const record: LegalSourceRecord = {
    id: docId,
    title: 'Qajeelfama waraqaan ragaa abbaa qabiyyummaa lafa baadiyyaa naannoo Oromiyaa seeraan ala kenname haala ittiin haqamu lakk. 01/2009',
    titleOm: 'Qajeelfama waraqaan ragaa abbaa qabiyyummaa lafa baadiyyaa naannoo Oromiyaa seeraan ala kenname haala ittiin haqamu lakk. 01/2009',
    titleEn: 'Oromia Rural Land Illegal Holding Certificate Cancellation Directive No. 01/2009',
    sourceType: 'directive',
    category: 'Oromia Regional Directives',
    jurisdiction: 'oromia',
    issuingInstitution: 'Biiroo Bulchiinsaa fi Itti Fayyadama Lafa Baadiyyaa Oromiyaa',
    documentNumber: 'Qajeelfama Lakk. 01/2009 (BBIFLB/132)',
    proclamationNumber: 'Qajeelfama 01/2009',
    yearOfIssuance: 2009,
    articleNumbers: [...new Set(articleNumbers)],
    keywords: [
      'lafa baadiyyaa',
      'waraqaa ragaa',
      'seeraan ala',
      'haquu',
      'qajeelfama 01/2009',
      'BBIFLB/132',
      'Dambii 151/2005',
      'qabiyyee lafaa',
      'oromiyaa',
    ],
    relatedLaws: ['Dambii Bulchiinsaa fi Itti Fayyadama Lafa Baadiyyaa Naannoo Oromiyaa Lakk. 151/2005 Keewwata 25(1) fi 34'],
    dateEC: '14/09/2009 (Adoolessa 04/2009)',
    effectiveDate: 'Adoolessa 04/2009 (E.C.)',
    issueDate: '14/09/2009 (E.C.)',
    importDate: '2026-12-05T00:00:00.000Z',
    uploadDate: '2026-12-05T00:00:00.000Z',
    status: 'VERIFIED',
    amendmentStatus: 'published',
    workflowStatus: 'PUBLISHED',
    authorityTier: 'statutory_secondary',
    legalIssueSummary:
      'Dambii Lakk. 151/2005 keewwata 25(1) fi 34 raawwachiisuuf, waraqaan ragaa abbaa qabiyyummaa lafa baadiyyaa naannoo Oromiyaa namoota mirga hin qabneef seeraan ala kenname haala ittiin qulqullaa\'ee haqamu (void) fi darbiinsa yeroo ji\'a 6 murteessa.',
    holdingOrRule:
      'Waajjirri Lafa Baadiyyaa Aanaa iyyata guyyoota 20 keessatti qulqulleessee furmaata kennuu qaba; abbaan qabiyyee guyyaa beeke irraa ji\'a 6 keessatti dhiyeeffachuu qaba; waraqaan ragaa seeraan ala kenname keewwata 5 jalatti tarreeffameen ni haqama.',
    relevantText: rawText,
    sections,
    language: 'om',
    searchTokens: [],
    officialSourceName: 'Biiroo Bulchiinsaa fi Itti Fayyadama Lafa Baadiyyaa Oromiyaa (Lakk: BBIFLB/132)',
    sourceReference: '/assets/aistudio/Qajeelfama_Waraqaa_Ragaa_Seeraan_Ala_Kenname_Haquu_Sirreeffame_958a3cec.txt',
    fileName: 'Qajeelfama_Waraqaa_Ragaa_Seeraan_Ala_Kenname_Haquu_Sirreeffame.txt',
    originalFileReference: '/assets/aistudio/Qajeelfama_Waraqaa_Ragaa_Seeraan_Ala_Kenname_Haquu_Sirreeffame_958a3cec.txt',
    sha256Checksum: checksum,
    ocrApplied: false,
    ocrConfidence: 1.0,
    needsHumanReview: false,
    isPublic: true,
    archived: false,
    sourceAuthenticityConfirmed: true,
    verifiedBy: 'System Official Repository Seed',
    verifiedAt: '2026-12-05T00:00:00.000Z',
    uploaderUid: 'system_official_seed',
    uploaderRole: 'admin',
    versions: [
      {
        versionId: 'v1_oro_dir_01_2009',
        versionNumber: 1,
        fileName: 'Qajeelfama_Waraqaa_Ragaa_Seeraan_Ala_Kenname_Haquu_Sirreeffame.txt',
        fileSizeBytes: Buffer.byteLength(rawText, 'utf8'),
        fileMimeType: 'text/plain',
        sha256Checksum: checksum,
        storagePath: `public_legal_repository/${docId}/Qajeelfama_01_2009.txt`,
        extractedTextLength: rawText.length,
        ocrApplied: false,
        ocrConfidence: 1.0,
        needsHumanReview: false,
        createdAt: '2026-12-05T00:00:00.000Z',
        createdByUid: 'system_official_seed',
        amendmentType: 'INITIAL',
        changeNote: 'Verified official regional directive BBIFLB/132 (Qajeelfama Lakk. 01/2009) indexed verbatim.',
      },
    ],
    reviewHistory: [
      {
        reviewId: 'rev_oro_dir_01_2009',
        reviewerUid: 'system_official_seed',
        reviewerRole: 'admin',
        action: 'PUBLISHED',
        notes: 'Official Oromia Regional Directive BBIFLB/132 verified and published to AI legal knowledge library.',
        timestamp: '2026-12-05T00:00:00.000Z',
      },
    ],
  };
  record.searchTokens = buildSearchTokens(record);
  localSourcesCache.set(docId, record);
  checksumIndex.set(checksum, docId);
}
seedOfficialOromiaDirective01_2009();

/**
 * Checks potential duplicates by SHA-256 checksum, document/proclamation/decision number, and title.
 */
export function checkPotentialDuplicates(args: {
  sha256Checksum?: string;
  documentNumber?: string;
  title?: string;
}): {
  hasDuplicate: boolean;
  exactSha256Match?: LegalSourceRecord;
  numberMatch?: LegalSourceRecord;
  titleMatches: LegalSourceRecord[];
} {
  const exactShaId = args.sha256Checksum ? checksumIndex.get(args.sha256Checksum) : undefined;
  const exactSha256Match = exactShaId ? localSourcesCache.get(exactShaId) : undefined;

  const normNum = args.documentNumber?.trim().toLowerCase();
  const cleanNum = normNum && normNum !== 'unknown' ? normNum : '';
  let numberMatch: LegalSourceRecord | undefined;

  const normTitle = args.title?.trim().toLowerCase().replace(/\s+/g, ' ');
  const titleMatches: LegalSourceRecord[] = [];

  for (const src of localSourcesCache.values()) {
    if (cleanNum) {
      const candidates = [src.documentNumber, src.proclamationNumber, src.decisionNumber]
        .filter(Boolean)
        .map((s) => String(s).toLowerCase().trim());
      if (candidates.some((c) => c === cleanNum)) {
        numberMatch = src;
      }
    }
    if (normTitle && normTitle.length >= 6) {
      const srcTitle = src.title.toLowerCase().replace(/\s+/g, ' ');
      if (srcTitle === normTitle || (normTitle.length > 15 && srcTitle.includes(normTitle))) {
        titleMatches.push(src);
      }
    }
  }

  return {
    hasDuplicate: Boolean(exactSha256Match || numberMatch || titleMatches.length > 0),
    exactSha256Match,
    numberMatch,
    titleMatches: titleMatches.slice(0, 5),
  };
}

/**
 * Appends a new version to an existing legal document without overwriting previous versions.
 */
export async function createNewLegalSourceVersion(
  db: Firestore | null,
  payload: CreateVersionPayload
): Promise<{ ok: boolean; source: LegalSourceRecord; versionNumber: number }> {
  if (!isAuthorizedLegalEditor(payload.uploaderRole, payload.uploaderEmail)) {
    throw new Error('UNAUTHORIZED: Caller lacks permission to upload a new document version.');
  }

  const existing = await getLegalSourceById(db, payload.targetSourceId);
  if (!existing) {
    throw new Error(`NOT_FOUND: Target legal source ${payload.targetSourceId} not found.`);
  }

  const now = new Date().toISOString();
  const prevVersions = existing.versions || [];
  const nextNumber = prevVersions.length + 1;
  const lastVersion = prevVersions[prevVersions.length - 1];

  const newVersion: LegalSourceVersion = {
    versionId: `v${nextNumber}_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    versionNumber: nextNumber,
    fileName: payload.fileName,
    fileSizeBytes: payload.fileSizeBytes,
    fileMimeType: payload.fileMimeType,
    sha256Checksum: payload.sha256Checksum,
    storagePath: payload.storagePath,
    extractedTextLength: payload.relevantText.length,
    ocrApplied: Boolean(payload.ocrApplied),
    ocrConfidence: payload.ocrConfidence,
    needsHumanReview: Boolean(payload.needsHumanReview),
    createdAt: now,
    createdByUid: payload.uploaderUid,
    createdByEmail: payload.uploaderEmail,
    amendmentType: payload.amendmentType || 'AMENDED',
    changeNote: payload.changeNote.trim() || `Uploaded version v${nextNumber}`,
    supersededVersionId: lastVersion?.versionId,
  };

  const nextAmendmentStatus: AmendmentStatus =
    payload.amendmentType === 'REPEALED'
      ? 'repealed'
      : payload.amendmentType === 'SUPERSEDED'
        ? 'superseded'
        : payload.amendmentType === 'AMENDED'
          ? 'amended'
          : existing.amendmentStatus || 'published';

  const nextStatus: VerificationStatus = payload.publishImmediately ? 'VERIFIED' : 'UNDER_REVIEW';
  const nextWorkflow: LegalWorkflowStatus = payload.publishImmediately ? 'PUBLISHED' : 'NEEDS_REVIEW';

  const updated: LegalSourceRecord = {
    ...existing,
    fileName: payload.fileName,
    documentStoragePath: payload.storagePath,
    originalFileReference: payload.storagePath,
    sha256Checksum: payload.sha256Checksum,
    relevantText: payload.relevantText,
    sections: payload.sections || parseLegalSectionsFromText(payload.relevantText),
    structuredExtraction: payload.structuredExtraction ?? existing.structuredExtraction,
    ocrApplied: Boolean(payload.ocrApplied),
    ocrConfidence: payload.ocrConfidence,
    needsHumanReview: Boolean(payload.needsHumanReview),
    relatedLaws: payload.relatedLaws
      ? [...new Set([...(existing.relatedLaws || []), ...payload.relatedLaws])]
      : existing.relatedLaws,
    effectiveDate: payload.effectiveDate || existing.effectiveDate,
    amendmentStatus: nextAmendmentStatus,
    status: nextStatus,
    workflowStatus: nextWorkflow,
    sourceAuthenticityConfirmed: payload.publishImmediately ? true : existing.sourceAuthenticityConfirmed,
    lastReviewedAt: now,
    versions: [...prevVersions, newVersion],
    reviewHistory: [
      ...(existing.reviewHistory || []),
      {
        reviewId: `rev_${Date.now()}`,
        reviewerUid: payload.uploaderUid,
        reviewerRole: payload.uploaderRole,
        reviewerEmail: payload.uploaderEmail,
        action: 'VERSION_ADDED',
        notes: `Version v${nextNumber} (${newVersion.amendmentType}): ${newVersion.changeNote}`,
        timestamp: now,
      },
    ],
  };
  updated.authorityTier = inferAuthorityTier(updated.sourceType, updated.status, updated.jurisdiction);
  updated.searchTokens = buildSearchTokens(updated);

  localSourcesCache.set(existing.id, updated);
  checksumIndex.set(payload.sha256Checksum, existing.id);

  if (chunkReindexerCallback) {
    chunkReindexerCallback(updated, updated.structuredExtraction?.pageMap);
  }

  if (db) {
    try {
      const firestoreSafe = {
        ...updated,
        relevantText: updated.relevantText ? updated.relevantText.slice(0, 50_000) : undefined,
      };
      const col = updated.sourceType === 'cassation_decision' ? 'cassation_decisions' : 'legal_sources';
      await db.collection(col).doc(updated.id).set(firestoreSafe, { merge: true });
    } catch {
      // non-fatal
    }
  }

  recordAuditEvent(db, {
    action: 'SOURCE_VERSION_ADDED',
    sourceId: updated.id,
    title: updated.title,
    uid: payload.uploaderUid,
    email: payload.uploaderEmail,
    role: payload.uploaderRole,
    institutionId: updated.institutionId || null,
    details: `Version v${nextNumber} added (${newVersion.amendmentType}): ${newVersion.changeNote}`,
  });

  return { ok: true, source: updated, versionNumber: nextNumber };
}

/**
 * Registers an automatically extracted/ingested source into workflow storage.
 * Never fabricates missing metadata — marks unavailable identifiers explicitly as "unknown" or undefined.
 */
export async function registerOrGetIngestedSource(
  db: Firestore | null,
  payload: UploadLegalSourcePayload
): Promise<{
  ok: boolean;
  sourceId: string;
  status: LegalWorkflowStatus;
  duplicate?: boolean;
  message?: string;
  record?: LegalSourceRecord;
}> {
  if (!isAuthorizedLegalEditor(payload.uploaderRole, payload.uploaderEmail)) {
    throw new Error('UNAUTHORIZED: Caller does not possess legal repository uploader privileges.');
  }

  const checksum =
    payload.sha256Checksum ||
    (payload.fileBase64
      ? calculateSha256(Buffer.from(payload.fileBase64, 'base64'))
      : calculateSha256(`${payload.title}_${payload.proclamationNumber || payload.decisionNumber || payload.documentNumber || ''}_${payload.relevantText || ''}`));

  if (payload.targetSourceId && payload.allowNewVersion) {
    const versionRes = await createNewLegalSourceVersion(db, {
      targetSourceId: payload.targetSourceId,
      fileName: payload.fileName || 'source_document.txt',
      fileMimeType: payload.fileMimeType || 'text/plain',
      fileSizeBytes: payload.fileSizeBytes || 0,
      sha256Checksum: checksum,
      storagePath: `public_legal_repository/${payload.targetSourceId}/${payload.fileName || 'source_document.txt'}`,
      relevantText: payload.relevantText?.trim() || payload.holdingOrRule.trim(),
      sections: payload.sections,
      structuredExtraction: payload.structuredExtraction,
      ocrApplied: payload.ocrApplied,
      ocrConfidence: payload.ocrConfidence,
      needsHumanReview: payload.needsHumanReview,
      changeNote: payload.changeNote || 'New version uploaded via ingestion pipeline',
      relatedLaws: payload.relatedLaws,
      effectiveDate: payload.effectiveDate,
      uploaderUid: payload.uploaderUid,
      uploaderRole: payload.uploaderRole,
      uploaderEmail: payload.uploaderEmail,
      publishImmediately: payload.verificationStatus === 'VERIFIED',
    });
    return {
      ok: true,
      sourceId: versionRes.source.id,
      status: versionRes.source.workflowStatus || 'NEEDS_REVIEW',
      record: versionRes.source,
    };
  }

  const existingId = checksumIndex.get(checksum);
  if (existingId && !payload.allowNewVersion) {
    return {
      ok: false,
      sourceId: existingId,
      status: localSourcesCache.get(existingId)?.workflowStatus || 'DRAFT',
      duplicate: true,
      message: `Duplicate document detected (matches source ${existingId} with identical SHA-256 checksum).`,
      record: localSourcesCache.get(existingId),
    };
  }

  const sourceId = `src_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();
  const initialVerification: VerificationStatus = payload.verificationStatus || 'UNDER_REVIEW';
  const initialWorkflow: LegalWorkflowStatus =
    payload.workflowStatus ||
    (initialVerification === 'VERIFIED'
      ? 'PUBLISHED'
      : payload.ocrApplied && payload.needsHumanReview
        ? 'PENDING_OCR'
        : 'NEEDS_REVIEW');

  const resolvedDocNumber =
    payload.documentNumber?.trim() ||
    payload.proclamationNumber?.trim() ||
    payload.decisionNumber?.trim() ||
    'unknown';

  const parsedTextSections =
    payload.sections && payload.sections.length > 0
      ? payload.sections
      : payload.relevantText
        ? parseLegalSectionsFromText(payload.relevantText)
        : [];

  const initialVersion: LegalSourceVersion = {
    versionId: `v1_${Date.now()}`,
    versionNumber: 1,
    fileName: payload.fileName || 'source_document.txt',
    fileSizeBytes: payload.fileSizeBytes || 0,
    fileMimeType: payload.fileMimeType || 'text/plain',
    sha256Checksum: checksum,
    storagePath: `public_legal_repository/${sourceId}/${payload.fileName || 'source_document.txt'}`,
    extractedTextLength: payload.relevantText?.length || 0,
    ocrApplied: Boolean(payload.ocrApplied),
    ocrConfidence: payload.ocrConfidence,
    needsHumanReview: payload.needsHumanReview,
    createdAt: now,
    createdByUid: payload.uploaderUid,
    createdByEmail: payload.uploaderEmail,
    amendmentType: 'INITIAL',
    changeNote: payload.changeNote || 'Initial ingestion and extraction',
  };

  const initialReview: LegalReviewEntry = {
    reviewId: `rev_${Date.now()}`,
    reviewerUid: payload.uploaderUid,
    reviewerRole: payload.uploaderRole,
    reviewerEmail: payload.uploaderEmail,
    action: initialVerification === 'VERIFIED' ? 'PUBLISHED' : 'SUBMITTED',
    notes: 'Ingested via SEERAAI Permanent Document Library Pipeline',
    timestamp: now,
  };

  const record: LegalSourceRecord = {
    id: sourceId,
    title: payload.title.trim(),
    titleOm: payload.language === 'om' ? payload.title.trim() : undefined,
    titleAm: payload.language === 'am' ? payload.title.trim() : undefined,
    titleEn: payload.language === 'en' ? payload.title.trim() : undefined,
    sourceType: payload.sourceType,
    category: payload.category,
    jurisdiction: payload.jurisdiction,
    issuingInstitution: payload.issuingInstitution?.trim() || 'unknown',
    courtName: payload.courtName?.trim() || payload.structuredExtraction?.courtName,
    documentNumber: resolvedDocNumber,
    proclamationNumber: payload.proclamationNumber?.trim(),
    decisionNumber: payload.decisionNumber?.trim() || payload.structuredExtraction?.caseNumber,
    yearOfIssuance: payload.yearOfIssuance ?? 'unknown',
    volume: payload.volume?.trim(),
    page: payload.page?.trim(),
    articleNumbers: payload.articleNumbers || payload.structuredExtraction?.relevantArticles || [],
    keywords: payload.keywords || [],
    relatedLaws: payload.relatedLaws || [],
    legalIssueSummary: payload.legalIssueSummary.trim(),
    holdingOrRule: payload.holdingOrRule.trim(),
    relevantText: payload.relevantText?.trim() || payload.holdingOrRule.trim(),
    sections: parsedTextSections,
    language: payload.language || 'om',
    searchTokens: [],
    officialSourceName: payload.officialSourceName,
    officialSourceUrl: payload.officialSourceUrl,
    sourceReference: payload.sourceReference || payload.officialSourceName || payload.fileName || 'unknown',
    channelHandle: payload.channelHandle,
    telegramPostUrl: payload.telegramPostUrl,
    messageId: payload.messageId,
    fileName: payload.fileName,
    originalFileReference: initialVersion.storagePath,
    documentStoragePath: initialVersion.storagePath,
    importDate: payload.importDate || now,
    uploadDate: now,
    originalDateTime: payload.originalDateTime,
    status: initialVerification,
    amendmentStatus: payload.amendmentStatus || (initialVerification === 'VERIFIED' ? 'published' : 'unknown'),
    authorityTier: inferAuthorityTier(payload.sourceType, initialVerification, payload.jurisdiction),
    workflowStatus: initialWorkflow,
    sha256Checksum: checksum,
    ocrApplied: Boolean(payload.ocrApplied),
    ocrConfidence: payload.ocrConfidence,
    needsHumanReview: Boolean(payload.needsHumanReview),
    structuredExtraction: payload.structuredExtraction,
    versions: [initialVersion],
    reviewHistory: [initialReview],
    dateEC: payload.dateEC || 'unknown',
    dateGC: payload.dateGC || 'unknown',
    effectiveDate: payload.effectiveDate || payload.dateGC || payload.dateEC || payload.originalDateTime?.slice(0, 10) || 'unknown',
    uploaderUid: payload.uploaderUid,
    uploaderRole: payload.uploaderRole,
    uploaderEmail: payload.uploaderEmail,
    institutionId: payload.institutionId,
    isPublic: payload.isPublic !== false,
    archived: false,
    sourceAuthenticityConfirmed: initialVerification === 'VERIFIED',
    verifiedAt: initialVerification === 'VERIFIED' ? now : undefined,
    verifiedBy: initialVerification === 'VERIFIED' ? payload.uploaderUid : undefined,
  };
  record.searchTokens = buildSearchTokens(record);

  localSourcesCache.set(sourceId, record);
  checksumIndex.set(checksum, sourceId);

  if (db) {
    try {
      const firestoreSafeRecord = {
        ...record,
        relevantText: record.relevantText ? record.relevantText.slice(0, 50_000) : undefined,
      };
      const col = record.sourceType === 'cassation_decision' ? 'cassation_decisions' : 'legal_sources';
      await db.collection(col).doc(sourceId).set(firestoreSafeRecord);
    } catch (dbErr) {
      console.warn('[registerOrGetIngestedSource] Firestore write notice, cached in-memory:', dbErr);
    }
  }

  recordAuditEvent(db, {
    action: initialVerification === 'VERIFIED' ? 'SOURCE_UPLOADED_AND_PUBLISHED' : 'SOURCE_UPLOADED',
    sourceId,
    title: record.title,
    uid: payload.uploaderUid,
    email: payload.uploaderEmail,
    role: payload.uploaderRole,
    institutionId: payload.institutionId || null,
    details: `Checksum ${checksum.slice(0, 16)}... | Workflow=${initialWorkflow}`,
  });

  return {
    ok: true,
    sourceId,
    status: initialWorkflow,
    record,
  };
}

/**
 * Creates or stages a new legal source document in the review pipeline.
 */
export async function stageLegalSource(
  db: Firestore | null,
  payload: UploadLegalSourcePayload
): Promise<{ ok: boolean; sourceId: string; status: LegalWorkflowStatus; duplicate?: boolean; message?: string }> {
  if (!isAuthorizedLegalEditor(payload.uploaderRole, payload.uploaderEmail)) {
    throw new Error('UNAUTHORIZED: Caller does not possess legal repository uploader privileges.');
  }

  if (!payload.title?.trim()) throw new Error('MISSING_TITLE: Document title is required.');
  if (!payload.issuingInstitution?.trim()) throw new Error('MISSING_INSTITUTION: Issuing body/court is required.');
  if (!payload.legalIssueSummary?.trim()) throw new Error('MISSING_SUMMARY: Legal issue summary is required.');

  let checksum = '';
  if (payload.fileBase64) {
    const buf = Buffer.from(payload.fileBase64, 'base64');
    checksum = calculateSha256(buf);
  } else {
    checksum = calculateSha256(`${payload.title}_${payload.proclamationNumber || payload.decisionNumber || payload.documentNumber || ''}_${payload.relevantText || Date.now()}`);
  }

  const res = await registerOrGetIngestedSource(db, {
    ...payload,
    sha256Checksum: checksum,
    verificationStatus: payload.verificationStatus || 'UNDER_REVIEW',
  });

  return {
    ok: res.ok,
    sourceId: res.sourceId,
    status: res.status,
    duplicate: res.duplicate,
    message: res.message,
  };
}

/**
 * Executes a review or lifecycle action (Approve, Reject, Request Correction, Publish, Archive, Amend, Repeal, Supersede).
 */
export async function reviewLegalSource(
  db: Firestore | null,
  payload: ReviewLegalSourcePayload
): Promise<{ ok: boolean; sourceId: string; status: LegalWorkflowStatus; message: string; source: LegalSourceRecord }> {
  if (!isAuthorizedLegalEditor(payload.reviewerRole, payload.reviewerEmail)) {
    throw new Error('UNAUTHORIZED: Caller does not possess legal source review privileges.');
  }

  if (!payload.reviewNotes?.trim()) {
    throw new Error('MISSING_NOTES: Review comments and evidence notes are required for this action.');
  }

  let record = (await getLegalSourceById(db, payload.sourceId)) || undefined;
  let collectionName = record?.sourceType === 'cassation_decision' ? 'cassation_decisions' : 'legal_sources';

  if (!record) {
    throw new Error(`NOT_FOUND: Legal source ${payload.sourceId} does not exist.`);
  }

  if (payload.enforceTwoPersonReview && payload.action === 'APPROVE') {
    if (record.uploaderUid && record.uploaderUid === payload.reviewerUid) {
      throw new Error('TWO_PERSON_REVIEW_VIOLATION: An uploader cannot approve their own legal source submission.');
    }
  }

  const now = new Date().toISOString();
  let nextStatus: LegalWorkflowStatus = record.workflowStatus || 'NEEDS_REVIEW';
  let nextVerification: VerificationStatus = record.status || 'UNDER_REVIEW';
  let isAuthentic = record.sourceAuthenticityConfirmed || false;
  let reviewAction: LegalReviewEntry['action'] = 'UPDATED';

  switch (payload.action) {
    case 'APPROVE':
      nextStatus = 'APPROVED';
      nextVerification = 'UNDER_REVIEW';
      reviewAction = 'APPROVED';
      break;
    case 'PUBLISH':
      if (
        record.workflowStatus !== 'APPROVED' &&
        record.workflowStatus !== 'NEEDS_REVIEW' &&
        record.workflowStatus !== 'PENDING_OCR' &&
        record.workflowStatus !== 'NEEDS_CORRECTION'
      ) {
        throw new Error(`INVALID_TRANSITION: Cannot publish a document from status ${record.workflowStatus}.`);
      }
      nextStatus = 'PUBLISHED';
      nextVerification = 'VERIFIED';
      record.amendmentStatus = 'published';
      record.needsHumanReview = false;
      isAuthentic = true;
      record.verifiedBy = payload.reviewerUid;
      record.verifiedAt = now;
      reviewAction = 'PUBLISHED';
      break;
    case 'REJECT':
      nextStatus = 'REJECTED';
      nextVerification = 'REJECTED';
      isAuthentic = false;
      reviewAction = 'REJECTED';
      break;
    case 'REQUEST_CORRECTION':
      nextStatus = 'NEEDS_CORRECTION';
      nextVerification = 'UNDER_REVIEW';
      reviewAction = 'NEEDS_CORRECTION';
      break;
    case 'MARK_AMENDED':
      nextStatus = 'AMENDED';
      nextVerification = 'AMENDED';
      record.amendmentStatus = 'amended';
      isAuthentic = true;
      reviewAction = 'MARKED_AMENDED';
      break;
    case 'MARK_REPEALED':
      nextStatus = 'REPEALED';
      nextVerification = 'REPEALED';
      record.amendmentStatus = 'repealed';
      record.repealDate = now.slice(0, 10);
      reviewAction = 'MARKED_REPEALED';
      break;
    case 'MARK_SUPERSEDED':
      nextStatus = 'SUPERSEDED';
      nextVerification = 'SUPERSEDED';
      record.amendmentStatus = 'superseded';
      if (payload.supersededBy?.trim()) {
        record.supersededBy = payload.supersededBy.trim();
      }
      reviewAction = 'MARKED_SUPERSEDED';
      break;
    case 'ARCHIVE':
      nextStatus = 'ARCHIVED';
      nextVerification = 'ARCHIVED';
      record.archived = true;
      reviewAction = 'ARCHIVED';
      break;
  }

  const reviewEntry: LegalReviewEntry = {
    reviewId: `rev_${Date.now()}`,
    reviewerUid: payload.reviewerUid,
    reviewerRole: payload.reviewerRole,
    reviewerEmail: payload.reviewerEmail,
    action: reviewAction,
    notes: payload.reviewNotes.trim(),
    timestamp: now,
  };

  record.workflowStatus = nextStatus;
  record.status = nextVerification;
  record.authorityTier = inferAuthorityTier(record.sourceType, nextVerification, record.jurisdiction);
  record.sourceAuthenticityConfirmed = isAuthentic;
  record.lastReviewedAt = now;
  record.reviewHistory = [...(record.reviewHistory || []), reviewEntry];

  localSourcesCache.set(payload.sourceId, record);

  if (chunkReindexerCallback) {
    chunkReindexerCallback(record, record.structuredExtraction?.pageMap);
  }

  if (db) {
    try {
      await db.collection(collectionName).doc(payload.sourceId).set(record, { merge: true });
    } catch (dbErr) {
      console.warn('[reviewLegalSource] Firestore update notice:', dbErr);
    }
  }

  recordAuditEvent(db, {
    action: `SOURCE_${payload.action}`,
    sourceId: payload.sourceId,
    title: record.title,
    uid: payload.reviewerUid,
    email: payload.reviewerEmail,
    role: payload.reviewerRole,
    institutionId: record.institutionId || null,
    details: `${nextStatus}: ${payload.reviewNotes.trim()}`,
  });

  return {
    ok: true,
    sourceId: payload.sourceId,
    status: nextStatus,
    message: `Legal source status successfully transitioned to ${nextStatus}.`,
    source: record,
  };
}

/**
 * Updates metadata and/or extracted text on an existing legal source with role-based authorization,
 * chunk re-indexing, and audit logging.
 */
export async function updateLegalSourceMetadata(
  db: Firestore | null,
  payload: UpdateSourceMetadataPayload
): Promise<{ ok: boolean; source: LegalSourceRecord }> {
  if (!isAuthorizedLegalEditor(payload.editorRole, payload.editorEmail)) {
    throw new Error('UNAUTHORIZED: Caller lacks metadata update permission.');
  }

  const record = await getLegalSourceById(db, payload.sourceId);
  if (!record) {
    throw new Error(`NOT_FOUND: Legal source ${payload.sourceId} does not exist.`);
  }

  const collectionName = record.sourceType === 'cassation_decision' ? 'cassation_decisions' : 'legal_sources';
  const now = new Date().toISOString();
  const nextRelevantText =
    typeof payload.relevantText === 'string' && payload.relevantText.trim().length > 0
      ? payload.relevantText.trim()
      : record.relevantText;

  const updated: LegalSourceRecord = {
    ...record,
    title: payload.title?.trim() || record.title,
    category: payload.category ?? record.category,
    sourceType: payload.sourceType ?? record.sourceType,
    jurisdiction: payload.jurisdiction ?? record.jurisdiction,
    issuingInstitution: payload.issuingInstitution?.trim() || record.issuingInstitution,
    courtName: payload.courtName?.trim() ?? record.courtName,
    documentNumber: payload.documentNumber?.trim() ?? record.documentNumber,
    proclamationNumber: payload.proclamationNumber?.trim() ?? record.proclamationNumber,
    decisionNumber: payload.decisionNumber?.trim() ?? record.decisionNumber,
    yearOfIssuance: payload.yearOfIssuance !== undefined ? payload.yearOfIssuance : record.yearOfIssuance,
    volume: payload.volume?.trim() ?? record.volume,
    page: payload.page?.trim() ?? record.page,
    articleNumbers: payload.articleNumbers ?? record.articleNumbers,
    keywords: payload.keywords ?? record.keywords,
    relatedLaws: payload.relatedLaws ?? record.relatedLaws,
    legalIssueSummary: payload.legalIssueSummary?.trim() || record.legalIssueSummary,
    holdingOrRule: payload.holdingOrRule?.trim() || record.holdingOrRule,
    relevantText: nextRelevantText,
    sections:
      payload.sections ??
      (typeof payload.relevantText === 'string' && payload.relevantText.trim().length > 0
        ? parseLegalSectionsFromText(payload.relevantText)
        : record.sections),
    language: payload.language ?? record.language,
    dateEC: payload.dateEC ?? record.dateEC,
    dateGC: payload.dateGC ?? record.dateGC,
    effectiveDate: payload.effectiveDate || payload.dateGC || payload.dateEC || record.effectiveDate,
    officialSourceName: payload.officialSourceName ?? record.officialSourceName,
    officialSourceUrl: payload.officialSourceUrl ?? record.officialSourceUrl,
    sourceReference: payload.sourceReference ?? record.sourceReference,
    status: payload.status ?? record.status,
    amendmentStatus: payload.amendmentStatus ?? record.amendmentStatus,
    supersededBy: payload.supersededBy ?? record.supersededBy,
    lastReviewedAt: now,
  };

  if (payload.status === 'VERIFIED') {
    updated.sourceAuthenticityConfirmed = true;
    updated.workflowStatus = 'PUBLISHED';
    updated.amendmentStatus = updated.amendmentStatus && updated.amendmentStatus !== 'unknown' ? updated.amendmentStatus : 'published';
    updated.verifiedBy = payload.editorUid;
    updated.verifiedAt = now;
  } else if (payload.status === 'AMENDED') {
    updated.workflowStatus = 'AMENDED';
    updated.amendmentStatus = 'amended';
  } else if (payload.status === 'REPEALED') {
    updated.workflowStatus = 'REPEALED';
    updated.amendmentStatus = 'repealed';
  } else if (payload.status === 'SUPERSEDED') {
    updated.workflowStatus = 'SUPERSEDED';
    updated.amendmentStatus = 'superseded';
  }

  updated.authorityTier = inferAuthorityTier(updated.sourceType, updated.status, updated.jurisdiction);
  updated.searchTokens = buildSearchTokens(updated);
  updated.reviewHistory = [
    ...(updated.reviewHistory || []),
    {
      reviewId: `rev_${Date.now()}`,
      reviewerUid: payload.editorUid,
      reviewerRole: payload.editorRole,
      reviewerEmail: payload.editorEmail,
      action: 'UPDATED',
      notes: payload.changeNote?.trim() || 'Metadata / extracted text updated by authorized legal editor.',
      timestamp: now,
    },
  ];

  localSourcesCache.set(payload.sourceId, updated);
  if (chunkReindexerCallback) {
    chunkReindexerCallback(updated, updated.structuredExtraction?.pageMap);
  }

  if (db) {
    try {
      await db.collection(collectionName).doc(payload.sourceId).set(updated, { merge: true });
    } catch {
      // non-fatal
    }
  }

  recordAuditEvent(db, {
    action: 'SOURCE_METADATA_UPDATED',
    sourceId: payload.sourceId,
    title: updated.title,
    uid: payload.editorUid,
    email: payload.editorEmail,
    role: payload.editorRole,
    institutionId: updated.institutionId || null,
    details: payload.changeNote?.trim() || 'Metadata updated',
  });

  return { ok: true, source: updated };
}

export async function getLegalSourceById(
  db: Firestore | null,
  sourceId: string
): Promise<LegalSourceRecord | null> {
  const cached = localSourcesCache.get(sourceId);
  if (cached) return cached;
  if (db) {
    try {
      let snap = await db.collection('legal_sources').doc(sourceId).get();
      if (!snap.exists) {
        snap = await db.collection('cassation_decisions').doc(sourceId).get();
      }
      if (snap.exists) {
        const rec = { id: snap.id, ...snap.data() } as LegalSourceRecord;
        localSourcesCache.set(rec.id, rec);
        return rec;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export function getLocalCachedLegalSources(): LegalSourceRecord[] {
  return [...localSourcesCache.values()];
}

/**
 * Lists legal sources from cache and database with filtering & institution isolation.
 */
export async function listWorkflowLegalSources(
  db: Firestore | null,
  filters?: {
    status?: LegalWorkflowStatus | 'ALL' | 'VERIFIED' | 'UNVERIFIED';
    jurisdiction?: 'federal' | 'oromia' | 'all';
    sourceType?: LegalSourceType | 'all';
    category?: LegalDocumentCategory | 'all';
    searchTerm?: string;
    callerInstitutionId?: string;
    includeArchived?: boolean;
  }
): Promise<LegalSourceRecord[]> {
  const sources: LegalSourceRecord[] = [];

  for (const src of localSourcesCache.values()) {
    sources.push(src);
  }

  if (db) {
    try {
      const snap = await db.collection('legal_sources').limit(80).get();
      for (const d of snap.docs) {
        if (!localSourcesCache.has(d.id)) {
          sources.push({ id: d.id, ...d.data() } as LegalSourceRecord);
        }
      }
    } catch {
      // offline fallback
    }
  }

  return sources.filter((s) => {
    if (!filters?.includeArchived && (s.archived || s.workflowStatus === 'ARCHIVED') && filters?.status !== 'ARCHIVED') {
      return false;
    }

    // Tenant isolation: private/institutional sources stay isolated to matching institution
    if (s.isPublic === false || s.institutionId) {
      if (!filters?.callerInstitutionId || s.institutionId !== filters.callerInstitutionId) {
        return false;
      }
    }

    if (filters?.status && filters.status !== 'ALL') {
      if (filters.status === 'VERIFIED' || filters.status === 'PUBLISHED') {
        if (s.status !== 'VERIFIED' && s.workflowStatus !== 'PUBLISHED' && s.status !== 'AMENDED') return false;
      } else if (filters.status === 'UNVERIFIED') {
        if (s.status === 'VERIFIED' && s.workflowStatus === 'PUBLISHED') return false;
      } else if (filters.status === 'PENDING_OCR') {
        if (s.workflowStatus !== 'PENDING_OCR' && !(s.ocrApplied && s.needsHumanReview && s.status !== 'VERIFIED')) {
          return false;
        }
      } else if (s.workflowStatus !== filters.status && s.status !== filters.status) {
        return false;
      }
    }
    if (filters?.jurisdiction && filters.jurisdiction !== 'all') {
      if (s.jurisdiction !== filters.jurisdiction) return false;
    }
    if (filters?.sourceType && filters.sourceType !== 'all') {
      if (s.sourceType !== filters.sourceType) return false;
    }
    if (filters?.category && filters.category !== 'all') {
      if (s.category !== filters.category) return false;
    }
    if (filters?.searchTerm?.trim()) {
      const term = filters.searchTerm.toLowerCase().trim();
      const match =
        s.title.toLowerCase().includes(term) ||
        (s.documentNumber && s.documentNumber.toLowerCase().includes(term)) ||
        (s.proclamationNumber && s.proclamationNumber.toLowerCase().includes(term)) ||
        (s.decisionNumber && s.decisionNumber.toLowerCase().includes(term)) ||
        (s.courtName && s.courtName.toLowerCase().includes(term)) ||
        (s.issuingInstitution && s.issuingInstitution.toLowerCase().includes(term)) ||
        (s.keywords && s.keywords.some((k) => k.toLowerCase().includes(term))) ||
        s.legalIssueSummary.toLowerCase().includes(term) ||
        (s.relevantText && s.relevantText.toLowerCase().includes(term));
      if (!match) return false;
    }
    return true;
  });
}
