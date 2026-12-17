import type { CitationVerificationSummary } from "../../shared/federalReferenceDatabase";
export type LegalLanguage = "om" | "am" | "en";
export type LegalJurisdiction = "federal" | "oromia" | "both" | "unknown";
export type ResearchMode = "fast" | "deep";

export const PERMANENT_LEGAL_CATEGORIES = [
  "Federal Constitution",
  "Federal Proclamations",
  "Federal Regulations",
  "Federal Directives",
  "Oromia Regional Laws",
  "Oromia Regional Regulations",
  "Oromia Regional Directives",
  "Federal Cassation Decisions",
  "Oromia Court Decisions",
  "Court Judgments",
  "Legal Textbooks",
  "Legal Research Papers",
  "Land Administration Documents",
  "Evidence and Legal Reference Documents",
  "Other Legal Documents",
] as const;

export type PermanentLegalCategory = (typeof PERMANENT_LEGAL_CATEGORIES)[number];

export type LegalDocumentCategory =
  | "Federal Supreme Court Cassation Decisions"
  | "Oromia Supreme Court Decisions"
  | "Oromia High Court Decisions"
  | "Federal Laws and Proclamations"
  | "Oromia Regional Laws and Regulations"
  | "Civil Code and Civil Procedure Materials"
  | "Criminal Code and Criminal Procedure Materials"
  | "Administrative and Constitutional Law"
  | "Land and Property Law"
  | "Family and Inheritance Law"
  | "Evidence and Procedure"
  | "Other verified legal materials"
  | PermanentLegalCategory
  | (string & {});

export const LEGAL_DOCUMENT_CATEGORIES: LegalDocumentCategory[] = [
  ...PERMANENT_LEGAL_CATEGORIES,
  "Federal Supreme Court Cassation Decisions",
  "Oromia Supreme Court Decisions",
  "Oromia High Court Decisions",
  "Federal Laws and Proclamations",
  "Oromia Regional Laws and Regulations",
  "Civil Code and Civil Procedure Materials",
  "Criminal Code and Criminal Procedure Materials",
  "Administrative and Constitutional Law",
  "Land and Property Law",
  "Family and Inheritance Law",
  "Evidence and Procedure",
  "Other verified legal materials",
];

export type AuthorityTier =
  | "binding_precedent"
  | "persuasive_authority"
  | "statutory_primary"
  | "statutory_secondary"
  | "commentary"
  | "unverified_material"
  | "user_discussion";

export type LegalSourceType =
  | "constitution"
  | "proclamation"
  | "regulation"
  | "directive"
  | "civil_code"
  | "criminal_code"
  | "cassation_decision"
  | "court_decision"
  | "court_judgment"
  | "legal_textbook"
  | "research_paper"
  | "land_administration"
  | "evidence_reference"
  | "official_guideline"
  | "other";

export type VerificationStatus =
  | "VERIFIED"
  | "UNVERIFIED"
  | "REPEALED"
  | "AMENDED"
  | "HISTORICAL"
  | "UNDER_REVIEW"
  | "REJECTED"
  | "SUPERSEDED"
  | "ARCHIVED";

export type LegalWorkflowStatus =
  | "DRAFT"
  | "UPLOADED"
  | "PROCESSING"
  | "PENDING_OCR"
  | "NEEDS_REVIEW"
  | "APPROVED"
  | "PUBLISHED"
  | "REJECTED"
  | "NEEDS_CORRECTION"
  | "PROCESSING_FAILED"
  | "AMENDED"
  | "REPEALED"
  | "SUPERSEDED"
  | "ARCHIVED";

export type AmendmentStatus =
  | "published"
  | "amended"
  | "repealed"
  | "superseded"
  | "unknown"
  | (string & {});

export interface LegalDocumentSection {
  title: string;
  chapter?: string;
  articleNumber?: string;
  clause?: string;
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
  amendmentType?: "INITIAL" | "AMENDED" | "REPEALED" | "SUPERSEDED" | "CORRECTION";
  changeNote?: string;
  supersededVersionId?: string;
}

export interface LegalReviewEntry {
  reviewId: string;
  reviewerUid: string;
  reviewerRole: string;
  reviewerEmail?: string;
  action:
    | "SUBMITTED"
    | "APPROVED"
    | "REJECTED"
    | "NEEDS_CORRECTION"
    | "PUBLISHED"
    | "ARCHIVED"
    | "UPDATED"
    | "VERSION_ADDED"
    | "MARKED_AMENDED"
    | "MARKED_REPEALED"
    | "MARKED_SUPERSEDED";
  notes: string;
  timestamp: string;
}

export interface ExtractedPageEntry {
  pageNumber: number;
  text: string;
  ocrApplied: boolean;
  ocrConfidence?: number;
  needsHumanReview: boolean;
}

export interface ExtractedLegalStructure {
  courtName?: string;
  caseNumber?: string;
  decisionDate?: string;
  parties?: string;
  legalIssues: string[];
  facts?: string;
  proceduralHistory?: string;
  applicableLaw: string[];
  legalReasoning?: string;
  holdingAndFinalOrder?: string;
  dissentingOpinion?: string;
  citedPrecedents: string[];
  relevantArticles: string[];
  pageCount: number;
  pageMap: ExtractedPageEntry[];
  sections?: LegalDocumentSection[];
  detectedLanguage?: LegalLanguage;
  ocrApplied: boolean;
  ocrConfidence?: number;
  needsHumanReview: boolean;
  warnings: string[];
}

export interface LegalQuestionAnalysis {
  originalQuestion: string;
  language: LegalLanguage;
  actualLegalQuestion: string;
  requestedRemedy: string;
  suppliedFacts: string[];
  missingFacts: string[];
  subjectDomain: string;
  detectedConcepts: string[];
  jurisdiction: LegalJurisdiction;
  applicablePeriodOrLawVersion?: string;
  proceduralStage?: string;
  partiesAndRelationships?: string;
  terminology: string[];
  expandedSynonyms: string[];
  extractedCaseNumbers: string[];
  extractedProclamationNumbers: string[];
  extractedArticleNumbers: string[];
  complexity: "simple" | "moderate" | "complex";
  recommendedMode: ResearchMode;
  complexityReason?: string;
}

export interface CassationComparison {
  sourceId: string;
  caseNumber: string;
  volume?: string;
  page?: string;
  decisionDate?: string;
  court: string;
  legalIssue: string;
  whyRelevant: string;
  similarFacts: string[];
  differentFacts: string[];
  ruleApplies: "APPLIES" | "DISTINGUISHABLE" | "UNCERTAIN";
  contraryApproachNotes?: string;
  verificationStatus: VerificationStatus;
  sourceDocumentAndPage: string;
  channelHandle?: string;
  telegramPostUrl?: string;
}

export interface AnswerQualityChecklist {
  understoodQuestion: boolean;
  identifiedJurisdiction: boolean;
  retrievedOriginalSources: boolean;
  verifiedLegalArticle: boolean;
  verifiedCassationReference: boolean;
  readRelevantPassage: boolean;
  comparedMaterialFacts: boolean;
  searchedContraryAuthority: boolean;
  distinguishedFactsFromAssumptions: boolean;
  conclusionsSupported: boolean;
  requestedLanguageMatched: boolean;
  proportionateAndRelevant: boolean;
  passedCount: number;
  totalChecks: number;
  warnings: string[];
}

export interface MatchedPassage {
  page?: number;
  section?: string;
  snippet: string;
  citationLabel: string;
}

export interface LegalSourceRecord {
  id: string;
  title: string;
  titleOm?: string;
  titleAm?: string;
  titleEn?: string;

  sourceType: LegalSourceType;
  category?: LegalDocumentCategory;
  jurisdiction: "federal" | "oromia";
  issuingInstitution: string;
  courtName?: string;

  proclamationNumber?: string;
  decisionNumber?: string;
  documentNumber?: string;
  yearOfIssuance?: number | "unknown";
  volume?: string;
  page?: string;
  articleNumbers?: string[];
  paragraphNumbers?: string[];
  keywords?: string[];
  relatedLaws?: string[];

  issueDate?: string;
  effectiveDate?: string;
  repealDate?: string;
  importDate?: string;
  uploadDate?: string;
  originalDateTime?: string;
  status: VerificationStatus;
  amendmentStatus?: AmendmentStatus;
  supersededBy?: string;
  supersedesSourceId?: string;
  authorityTier?: AuthorityTier;

  legalIssueSummary: string;
  holdingOrRule: string;
  relevantText?: string;
  sections?: LegalDocumentSection[];

  language?: LegalLanguage;
  searchTokens: string[];

  officialSourceName?: string;
  officialSourceUrl?: string;
  sourceReference?: string;
  channelHandle?: string;
  telegramPostUrl?: string;
  messageId?: string;
  fileName?: string;
  documentStoragePath?: string;
  originalFileReference?: string;

  institutionId?: string;
  isPublic?: boolean;
  archived?: boolean;

  verifiedBy?: string;
  verifiedAt?: string;
  lastReviewedAt?: string;

  sourceAuthenticityConfirmed?: boolean;

  workflowStatus?: LegalWorkflowStatus;
  sha256Checksum?: string;
  ocrApplied?: boolean;
  ocrConfidence?: number;
  needsHumanReview?: boolean;
  structuredExtraction?: ExtractedLegalStructure;
  versions?: LegalSourceVersion[];
  reviewHistory?: LegalReviewEntry[];
  dateEC?: string;
  dateGC?: string;
  uploaderUid?: string;
  uploaderRole?: string;
  uploaderEmail?: string;
}

export interface LegalCitation {
  sourceId: string;
  title: string;
  sourceType: LegalSourceType;
  category?: LegalDocumentCategory;
  jurisdiction: "federal" | "oromia";
  issuingInstitution: string;
  proclamationNumber?: string;
  decisionNumber?: string;
  volume?: string;
  page?: string;
  articleNumbers?: string[];
  status: VerificationStatus;
  authorityTier?: AuthorityTier;
  officialSourceName?: string;
  officialSourceUrl?: string;
  channelHandle?: string;
  telegramPostUrl?: string;
  messageId?: string;
  originalDateTime?: string;
  pinpointCitation?: string;
  matchedTerms?: string[];
  whyRelevant?: string;
  relevanceScore?: number;
}

export interface LegalAnswerRequest {
  question: string;
  outputLanguage?: LegalLanguage;
  language?: LegalLanguage;
  jurisdiction?: LegalJurisdiction;
  relevantDate?: string;
  facts?: string;
  mode?: ResearchMode;
  callerInstitutionId?: string;
  includeUnverifiedWarnings?: boolean;
}

export interface LegalAnswerResponse {
  ok: boolean;
  answer: string;
  language: LegalLanguage;
  jurisdiction: LegalJurisdiction;
  mode?: ResearchMode;
  recommendedMode?: ResearchMode;
  preliminaryNotice?: string;
  unverifiedWarning?: string;
  citations: LegalCitation[];
  sourceCount: number;
  verification: "SOURCE_GROUNDED" | "INSUFFICIENT_SOURCES" | "AI_ERROR";
  questionAnalysis?: LegalQuestionAnalysis;
  cassationComparisons?: CassationComparison[];
  contraryAuthorities?: RetrievedLegalSource[];
  qualityChecklist?: AnswerQualityChecklist;
  citationAudit?: CitationVerificationSummary;
  latencyMs?: number;
  disclaimer: string;
  requestId: string;
}

export interface LiveGroundingWebSource {
  title: string;
  url: string;
}

export interface LegalSearchRequest {
  query: string;
  languages?: LegalLanguage[];
  outputLanguage?: LegalLanguage;
  jurisdiction?: LegalJurisdiction;
  dateRange?: {
    start?: string;
    end?: string;
  };
  topics?: string[];
  sourceTypes?: LegalSourceType[];
  category?: LegalDocumentCategory;
  caseNumber?: string;
  legalArticle?: string;
  court?: string;
  keyword?: string;
  verificationFilter?: "all" | "verified" | "unverified";
  mode?: ResearchMode;
  liveGrounding?: boolean;
  callerInstitutionId?: string;
  includeTelegramArchive?: boolean;
  maxResults?: number;
}

export interface LegalSearchResponse {
  ok: boolean;
  results: RetrievedLegalSource[];
  contraryAuthorities?: RetrievedLegalSource[];
  questionAnalysis?: LegalQuestionAnalysis;
  cassationComparisons?: CassationComparison[];
  totalCount: number;
  latencyMs?: number;
  indexVersion?: string;
  requestId: string;
  liveGroundingUsed?: boolean;
  liveGroundingError?: string;
  liveSearchQueries?: string[];
  liveGroundingSources?: LiveGroundingWebSource[];
  liveAmendmentSummary?: string;
}

export interface RetrievedLegalSource extends LegalSourceRecord {
  score: number;
  whyRelevant?: string;
  matchedTerms?: string[];
  matchedPhrases?: string[];
  authorityTier?: AuthorityTier;
  matchedPassages?: MatchedPassage[];
  isContraryAuthority?: boolean;
  isLiveGrounded?: boolean;
  amendmentStatus?: AmendmentStatus;
  groundedSources?: LiveGroundingWebSource[];
}

export interface TelegramCoverageReport {
  channelHandle: string;
  earliestDate: string | null;
  latestDate: string | null;
  recordCount: number;
  missingPeriods: Array<{ from: string; to: string; gapDays: number; note: string }>;
  unavailableNotes: string[];
  incomplete: boolean;
  lastUpdatedAt: string;
}

export interface IngestionJobRecord {
  jobId: string;
  sourceOrigin: "upload" | "telegram_export" | "telegram_api";
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  sha256Checksum: string;
  status: "queued" | "processing" | "completed" | "needs_review" | "duplicate" | "failed";
  progressPct: number;
  retries: number;
  error?: string;
  warnings: string[];
  sourceId?: string;
  channelHandle?: string;
  messageId?: string;
  originalDateTime?: string;
  telegramPostUrl?: string;
  ocrApplied: boolean;
  ocrConfidence?: number;
  needsHumanReview: boolean;
  chunkCount: number;
  indexVersion: string;
  createdAt: string;
  updatedAt: string;
  createdByUid?: string;
  institutionId?: string;
}
