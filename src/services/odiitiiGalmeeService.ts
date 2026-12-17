import { Language } from '../i18n/translations';
import { getApiHeaders } from './api';
import { AuditCriterionEvaluation } from '../data/odiitiiFormsQajeelfama14';

export interface EvaluateAuditRequest {
  formKey: string;
  formTitle: string;
  criteria: string[];
  caseText: string;
  lawText?: string;
  formFocus?: string;
  strictMode?: boolean;
  providers: ('gemini' | 'openai')[];
  outputLanguage?: Language;
  singleCriterionIndex?: number;
  files?: Array<{ name: string; mime: string; b64: string }>;
}

export interface ProviderAuditResult {
  provider: 'gemini' | 'openai';
  model: string;
  status: 'fulfilled' | 'error';
  data?: {
    meta?: {
      dhaddacha?: string;
      lakkGalmee?: string;
      gosaDhimmaa?: string;
    };
    evaluations: AuditCriterionEvaluation[];
    ciminaalee?: string;
    hanqinaalee?: string;
  };
  error?: string;
}

export interface EvaluateAuditResponse {
  success: boolean;
  formKey: string;
  providerResults: ProviderAuditResult[];
  error?: string;
}

export interface ScanPageResponse {
  success: boolean;
  page: number;
  modelUsed?: string;
  data: {
    raw: string;
    docType?: string;
    caseNo?: string;
    dhaddacha?: string;
    parties?: string;
    quotes: string[];
    flags: string[];
    lawsCited?: string[];
    unreadable: boolean;
  };
  error?: string;
}

export interface AuditProviderStatus {
  geminiReady: boolean;
  openaiReady: boolean;
  openaiModel?: string;
  openaiBillingBlocked?: boolean;
  message?: string;
}

export async function fetchAuditProviderStatus(lang: Language = 'om'): Promise<AuditProviderStatus> {
  try {
    const res = await fetch(`/api/seeraai/workflow/status?live=true&lang=${encodeURIComponent(lang)}`);
    const json = await res.json();
    const s = json?.status || {};
    const geminiOk = Boolean(s.geminiAvailable ?? s.geminiConfigured ?? true);
    const openaiConfigOk = Boolean(s.openaiAvailable ?? s.openaiConfigured);
    return {
      geminiReady: geminiOk,
      openaiReady: Boolean(openaiConfigOk && s.openaiLiveVerified && !s.openaiBillingBlocked),
      openaiModel: s.openaiModel || 'gpt-4o',
      openaiBillingBlocked: Boolean(s.openaiBillingBlocked),
      message: s.openaiNotice || undefined,
    };
  } catch {
    return {
      geminiReady: true,
      openaiReady: false,
    };
  }
}

export async function evaluatePostJudgmentAudit(
  payload: EvaluateAuditRequest
): Promise<EvaluateAuditResponse> {
  const headers = await getApiHeaders();
  const res = await fetch('/api/odiitii-galmee/evaluate', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'evaluate_form',
      ...payload,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Server error (${res.status}) during Odiitii Galmee evaluation.`);
  }
  return data as EvaluateAuditResponse;
}

export async function scanAuditImagePage(
  base64: string,
  mimeType: string,
  pageNumber: number,
  outputLanguage: Language = 'om'
): Promise<ScanPageResponse> {
  const headers = await getApiHeaders();
  const res = await fetch('/api/odiitii-galmee/evaluate', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'scan_page',
      base64,
      mimeType,
      pageNumber,
      outputLanguage,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Fuula ${pageNumber} dubbisuun hin milkoofne.`);
  }
  return data as ScanPageResponse;
}
