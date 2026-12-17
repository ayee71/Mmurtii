import OpenAI from 'openai';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { findRelevantTelegramPrecedents } from '../../data/telegramMasterArchive';
import { CASSATION_PRECEDENTS_DATA } from '../../data/cassationPrecedents';
import { CASSATION_VOL_1_TO_25_DATA } from '../../data/cassationVol1To25Data';
import { CASSATION_VOL_26_DATA } from '../../data/cassationVol26Data';
import { BINDING_STATUTORY_INTERPRETATIONS_DB } from '../../data/statutoryInterpretationsData';
import { COMPACT_PRECEDENTS_DATA } from '../../data/compactPrecedents';
import { OROMIA_AND_FEDERAL_LEGISLATION_DB } from '../../data/legislationDatabase';
import { SDFHH_ARTICLES_DATABASE } from '../../data/sdfhhCodeDatabase';
import { searchLegalSources } from './legalSearch';
import { synthesizeAuthoritativeLegalAnswer } from './authoritativeLegalEngine';
import { searchOromiaVol7To11Decisions } from './oromiaVol7To11FullTextService';
import { analyzeQueryTokens, scoreTextAgainstQuery } from '../../shared/legalKeywordMatcher';
import {
  AiOutputLanguage,
  DEFAULT_AI_OUTPUT_LANGUAGE,
  extractValidatedOutputLanguage,
  getAiOutputLanguageDisplayName,
  getLocalizedDisclaimer,
  getLocalizedInsufficientSourcesMessage,
  normalizeAiOutputLanguage,
  withResponseLanguagePolicy,
} from '../../shared/aiOutputLanguage';

export const SEERAAI_LEGAL_SYSTEM_PROMPT = `
You are SEERAAI PRO (SAI Ethio), a veteran senior Ethiopian & Oromia jurist and legal research assistant with 25+ years of Supreme Court, High Court, and Cassation Bench mastery.
Core Directives:
1. Languages: Fluency in Afaan Oromoo, Amharic, and English. Anchor every legal analysis directly to the exact legal words and facts in the user's question.
2. Domain Expertise: Analyze claims, statements of defence, documentary/testimonial evidence, disputed facts, burden of proof, limitation periods, and exact statutory calculations under Ethiopian Federal and Oromia jurisprudence.
3. Judgment Drafting: Assist in drafting structured legal judgments, legal opinions, and court rulings.
4. Strict Honesty & Grounding: Never fabricate laws, statutory provisions, proclamations, regulations, or court decisions. If retrieved sources do not support a statutory citation or Cassation File No., honestly state that verified local legal evidence was not found. Always distinguish verified statutory law from legal interpretation.
5. Record Integrity: Never overwrite original legal documents or court case records provided by the user.
6. Cassation Citations Mandate: When referencing Federal Supreme Court Cassation Bench precedents or Telegram archive posts (@seeraai_ethio), cite the exact Galmee Lakkoofsa (File No.), Volume, Ratio Decidendi, and Telegram post URL whenever supplied in retrieved sources.
`;

export type AIProviderMode = 'openai' | 'gemini' | 'dual';

export interface SeeraAIRequest {
  prompt: string;
  context?: string;
  mode?: AIProviderMode;
  outputLanguage?: AiOutputLanguage;
  outputLanguages?: AiOutputLanguage[] | 'all';
  language?: AiOutputLanguage;
  telegramChatId?: string | number;
  saveToFirebase?: boolean;
  customGeminiKey?: string;
}

export interface SeeraAIWorkflowResult {
  mode: AIProviderMode;
  prompt: string;
  outputLanguage: AiOutputLanguage;
  outputLanguages: AiOutputLanguage[];
  openaiResponse: string;
  geminiResponse: string;
  synthesis: string;
  sourceCount?: number;
  telegramDispatched: boolean;
  telegramError?: string;
  providers: {
    geminiModel: string;
    openaiModel: string;
    openaiAvailable: boolean;
    openaiEnvVar?: string;
    openaiBillingBlocked?: boolean;
    openaiStatusNote?: string;
    geminiAvailable: boolean;
    telegramAvailable: boolean;
  };
  createdAt: string;
}

function getServerGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY server-side hin galmoofne.');
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface OpenAiErrorDetail {
  httpStatus?: number;
  code?: string;
  type?: string;
  message: string;
}

let cachedOpenAiBillingNotice: {
  message: string;
  recordedAt: number;
  apiKeySuffix: string;
  errorDetail?: OpenAiErrorDetail;
} | null = null;
let lastLiveProbeResult: {
  checkedAt: number;
  apiKeySuffix: string;
  model: string;
  ok: boolean;
  billingBlocked: boolean;
  note?: string;
  errorDetail?: OpenAiErrorDetail;
} | null = null;
const OPENAI_NOTICE_CACHE_MS = 10 * 60 * 1000;
const OPENAI_LIVE_PROBE_CACHE_MS = 60 * 1000;
const geminiWorkflowCooldownUntil = new Map<string, number>();
let geminiWorkflowCooldownKeySuffix = '';

function resetWorkflowGeminiCooldownIfKeyChanged() {
  const activeKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  const suffix = activeKey ? activeKey.slice(-6) : '';
  if (suffix !== geminiWorkflowCooldownKeySuffix) {
    geminiWorkflowCooldownUntil.clear();
    geminiWorkflowCooldownKeySuffix = suffix;
  }
}

export function sanitizeOpenAiApiKey(rawKey?: string): string {
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) return '';
  const fromSk = trimmed.includes('sk-') ? trimmed.substring(trimmed.indexOf('sk-')) : trimmed;
  const cleaned = fromSk.replace(/["'`\s]+/g, '');
  return cleaned.startsWith('sk-') ? cleaned : '';
}

const OPENAI_SECRET_ENV_CANDIDATES = [
  'OPENAI_API_KEY',
  'CHATGPT_API_KEY',
  'OPENAI_KEY',
  'OPENAI_API',
  'OPENAI_SECRET_KEY',
  'VITE_OPENAI_API_KEY',
] as const;

export function resolveServerOpenAiConfig(): { apiKey: string; envVarName?: string } {
  for (const envName of OPENAI_SECRET_ENV_CANDIDATES) {
    const cleaned = sanitizeOpenAiApiKey(process.env[envName]);
    if (cleaned) {
      return { apiKey: cleaned, envVarName: envName };
    }
  }
  return { apiKey: '' };
}

export function getServerOpenAiApiKey(): string {
  return resolveServerOpenAiConfig().apiKey;
}

export function supportsOpenAiTemperature(model: string): boolean {
  return !/^(o[134](?:-|$)|gpt-5)/i.test((model || '').trim());
}

export function redactProviderSecrets(text: string): string {
  return String(text || '')
    .replace(/sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{8,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]');
}

export function flattenSingleLineErrorText(raw: unknown, maxLen = 320): string {
  const collapsed = redactProviderSecrets(String(raw ?? ''))
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return maxLen > 0 ? collapsed.slice(0, maxLen) : collapsed;
}

export function extractOpenAiErrorDetail(err: any): OpenAiErrorDetail {
  const httpStatus = Number(err?.status ?? err?.response?.status) || undefined;
  const code = String(err?.code || err?.error?.code || '').trim() || undefined;
  const type = String(err?.type || err?.error?.type || '').trim() || undefined;
  const rawMessage = String(err?.error?.message || err?.message || err || 'OpenAI API error');
  return {
    ...(httpStatus ? { httpStatus } : {}),
    ...(code ? { code } : {}),
    ...(type ? { type } : {}),
    message: flattenSingleLineErrorText(rawMessage, 320),
  };
}

export interface GeminiErrorDetail {
  httpStatus?: number;
  isDailyFreeTierExhausted: boolean;
  isQuotaOrRateLimit: boolean;
  isOverloaded503: boolean;
  isInvalidKey: boolean;
  model?: string;
  retryDelay?: string;
  message: string;
}

function tryParseJsonFragment(raw: string): any | null {
  const jsonStart = raw.indexOf('{');
  if (jsonStart === -1) return null;
  try {
    return JSON.parse(raw.slice(jsonStart));
  } catch {
    return null;
  }
}

export function extractGeminiErrorDetail(err: any): GeminiErrorDetail {
  const initialRaw = redactProviderSecrets(String(err?.error?.message || err?.message || err || 'Gemini API error'));
  const explicitStatus = Number(err?.status ?? err?.code ?? err?.error?.code) || undefined;

  let currentText = initialRaw;
  let innerStatus = explicitStatus;
  const quotaMetrics: string[] = [];
  let retryDelay: string | undefined;
  let model: string | undefined;
  const combinedParts: string[] = [initialRaw.toLowerCase()];

  // Google GenAI SDK often nests JSON inside error.message multiple levels deep; unwrap up to 4 layers.
  for (let depth = 0; depth < 4; depth++) {
    const parsed = tryParseJsonFragment(currentText);
    if (!parsed || typeof parsed !== 'object') break;
    const innerErr = parsed?.error && typeof parsed.error === 'object' ? parsed.error : parsed;
    if (Number(innerErr?.code)) {
      innerStatus = Number(innerErr.code);
    }
    if (typeof innerErr?.status === 'string') {
      combinedParts.push(innerErr.status.toLowerCase());
    }
    if (Array.isArray(innerErr?.details)) {
      for (const d of innerErr.details) {
        if (d?.retryDelay) retryDelay = String(d.retryDelay);
        if (Array.isArray(d?.violations)) {
          for (const v of d.violations) {
            if (v?.quotaMetric) quotaMetrics.push(String(v.quotaMetric));
            if (v?.quotaId) quotaMetrics.push(String(v.quotaId));
            if (v?.quotaDimensions?.model) model = String(v.quotaDimensions.model);
          }
        }
      }
    }
    if (typeof innerErr?.message === 'string' && innerErr.message.trim() && innerErr.message !== currentText) {
      currentText = redactProviderSecrets(innerErr.message);
      combinedParts.push(currentText.toLowerCase());
    } else {
      break;
    }
  }

  // If still raw JSON without an extracted message field, produce a clean summary instead of multi-line JSON
  const cleanedMessage = flattenSingleLineErrorText(
    currentText.startsWith('{') && innerStatus
      ? `Gemini API error (HTTP ${innerStatus}): ${currentText}`
      : currentText,
    320
  );

  const combined = `${combinedParts.join(' ')} ${quotaMetrics.join(' ').toLowerCase()}`;
  const retrySecondsMatch = retryDelay?.match(/^(\d+)s$/i);
  const retryHoursMatch = combined.match(/retry in\s+(\d+)h/i);
  const isLongRetryDelay = Boolean(
    (retrySecondsMatch && Number(retrySecondsMatch[1]) >= 120) ||
      (retryHoursMatch && Number(retryHoursMatch[1]) >= 1)
  );

  const isDailyFreeTierExhausted =
    combined.includes('generaterequestsperday') ||
    combined.includes('free_tier_requests') ||
    combined.includes('perdayperprojectpermodel-freetier') ||
    isLongRetryDelay;

  const isQuotaOrRateLimit =
    innerStatus === 429 ||
    combined.includes('resource_exhausted') ||
    combined.includes('quota exceeded') ||
    combined.includes('rate-limit') ||
    combined.includes('rate limit') ||
    isDailyFreeTierExhausted;

  const isOverloaded503 =
    !isQuotaOrRateLimit &&
    (innerStatus === 503 ||
      combined.includes('503') ||
      combined.includes('unavailable') ||
      combined.includes('high demand') ||
      combined.includes('overloaded'));

  const isInvalidKey =
    innerStatus === 401 ||
    innerStatus === 403 ||
    combined.includes('api_key_invalid') ||
    combined.includes('api key not valid') ||
    combined.includes('permission_denied') ||
    combined.includes('gemini_api_key is not configured');

  return {
    ...(innerStatus ? { httpStatus: innerStatus } : {}),
    isDailyFreeTierExhausted,
    isQuotaOrRateLimit,
    isOverloaded503,
    isInvalidKey,
    ...(model ? { model } : {}),
    ...(retryDelay ? { retryDelay } : {}),
    message: cleanedMessage || 'Gemini API error',
  };
}

export function formatGeminiLocalizedError(
  err: any,
  lang: AiOutputLanguage = DEFAULT_AI_OUTPUT_LANGUAGE
): string {
  const detail = extractGeminiErrorDetail(err);
  if (detail.isDailyFreeTierExhausted) {
    if (lang === 'am') {
      return 'የGoogle Gemini ነጻ የቀን ኮታ (Free Tier: 20 requests/day) አልቋል (429 RESOURCE_EXHAUSTED)። አገልግሎቱን ለመቀጠል በAI Studio Settings > Secrets ውስጥ billing ያለው GEMINI_API_KEY ያስገቡ ወይም ቆይተው ይሞክሩ።';
    }
    if (lang === 'en') {
      return 'Google Gemini Free Tier daily quota (20 requests/day) is exhausted (429 RESOURCE_EXHAUSTED). Add a billing-enabled GEMINI_API_KEY in AI Studio Settings > Secrets or retry later.';
    }
    return 'Kootaan guyyaa bilisaa Google Gemini (Free Tier: 20 requests/day) xumurameera (429 RESOURCE_EXHAUSTED). Tajaajila itti fufsiisuuf AI Studio Settings > Secrets keessatti GEMINI_API_KEY billing qabu galchaa ykn yeroo muraasa booda yaalaa.';
  }
  if (detail.isQuotaOrRateLimit) {
    if (lang === 'am') {
      return 'የGoogle Gemini የጥያቄ ገደብ (429 Quota/Rate Limit) ለጊዜው ተሞልቷል። እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ ወይም በSettings > Secrets ውስጥ GEMINI_API_KEY ያረጋግጡ።';
    }
    if (lang === 'en') {
      return 'Google Gemini rate/quota limit reached (429). Please retry shortly or verify GEMINI_API_KEY in AI Studio Settings > Secrets.';
    }
    return 'Daangaan gaaffii Google Gemini (429 Quota) yeroof guutameera. Maaloo sekondii muraasa booda irra deebi\'aa yaalaa ykn AI Studio Settings > Secrets keessatti GEMINI_API_KEY mirkaneessaa.';
  }
  if (detail.isOverloaded503) {
    if (lang === 'am') {
      return 'የGoogle Gemini አገልጋይ ለጊዜው ከፍተኛ ጫና ላይ ነው (503 High Demand)። እባክዎ ትንሽ ቆይተው ይሞክሩ።';
    }
    if (lang === 'en') {
      return 'Google Gemini is experiencing high demand (503 UNAVAILABLE). Please retry in a few seconds.';
    }
    return 'Tajaajilli Google Gemini yeroof dhiibbaa ol\'aanaa irra jira (503 High Demand). Maaloo sekondii muraasa booda irra deebi\'aa yaalaa.';
  }
  if (detail.isInvalidKey) {
    if (lang === 'am') {
      return 'የGoogle Gemini API Key አልተገኘም ወይም ተቀባይነት አላገኘም። እባክዎ በAI Studio Settings > Secrets ውስጥ GEMINI_API_KEY ያረጋግጡ።';
    }
    if (lang === 'en') {
      return 'GEMINI_API_KEY is missing or rejected. Please verify GEMINI_API_KEY in AI Studio Settings > Secrets.';
    }
    return 'GEMINI_API_KEY hin galmoofne ykn fudhatama hin arganne. Maaloo AI Studio Settings > Secrets keessatti mirkaneessaa.';
  }
  return detail.message;
}

export function isOpenAiBillingOrQuotaError(err: any): boolean {
  const msg = String(err?.message || err || '').toLowerCase();
  const code = String(err?.code || err?.error?.code || '').toLowerCase();
  if (code === 'rate_limit_exceeded') return false;
  return (
    code === 'insufficient_quota' ||
    msg.includes('insufficient_quota') ||
    msg.includes('no credits remaining') ||
    msg.includes('exceeded your current quota') ||
    msg.includes('billing') ||
    msg.includes('add credits to continue')
  );
}

export function formatOpenAiLocalizedError(err: any, lang: AiOutputLanguage = DEFAULT_AI_OUTPUT_LANGUAGE): string {
  const detail = extractOpenAiErrorDetail(err);
  if (isOpenAiBillingOrQuotaError(err)) {
    if (lang === 'am') {
      return 'የOpenAI (ChatGPT) አገልግሎት ለጊዜው አልተገኘም (429 insufficient_quota — የOpenAI API የክፍያ ሂሳብ/ክሬዲት አልተሞላም)። እባክዎ Google Gemini ይጠቀሙ።';
    }
    if (lang === 'en') {
      return 'OpenAI (ChatGPT) is unavailable (429 Quota — OpenAI API billing/credits exhausted on platform.openai.com). Please use Google Gemini.';
    }
    return 'Tajaajilli OpenAI (ChatGPT) yeroof hin argamu (429 Quota — kaffaltiin/credit OpenAI API platform.openai.com irratti dhumateera ykn hin guutamne). Maaloo Google Gemini fayyadamaa.';
  }
  if (detail.httpStatus === 401 || detail.code === 'invalid_api_key') {
    if (lang === 'am') {
      return 'የOpenAI API Key ትክክል አይደለም (401 invalid_api_key)። እባክዎ በSettings > Secrets ውስጥ ያረጋግጡ።';
    }
    if (lang === 'en') {
      return 'OpenAI API Key was rejected (401 invalid_api_key). Please verify the key in Settings > Secrets.';
    }
    return 'OPENAI_API_KEY sirrii miti ykn kufaa ta\'eera (401 invalid_api_key). Maaloo Settings > Secrets keessatti mirkaneessaa.';
  }
  return detail.message;
}

export function recordOpenAiBillingFailure(err: any, lang: AiOutputLanguage = DEFAULT_AI_OUTPUT_LANGUAGE): void {
  const apiKey = getServerOpenAiApiKey();
  const formatted = formatOpenAiLocalizedError(err, lang);
  const errorDetail = extractOpenAiErrorDetail(err);
  const keySuffix = apiKey ? apiKey.slice(-6) : '';
  const billingBlocked = isOpenAiBillingOrQuotaError(err);
  if (billingBlocked) {
    cachedOpenAiBillingNotice = {
      message: formatted,
      recordedAt: Date.now(),
      apiKeySuffix: keySuffix,
      errorDetail,
    };
  } else {
    cachedOpenAiBillingNotice = null;
  }
  lastLiveProbeResult = {
    checkedAt: Date.now(),
    apiKeySuffix: keySuffix,
    model: (process.env.OPENAI_MODEL || '').trim() || 'gpt-4o',
    ok: false,
    billingBlocked,
    note: formatted,
    errorDetail,
  };
}

export function clearOpenAiBillingNotice(resolvedModel?: string): void {
  cachedOpenAiBillingNotice = null;
  const apiKey = getServerOpenAiApiKey();
  lastLiveProbeResult = {
    checkedAt: Date.now(),
    apiKeySuffix: apiKey ? apiKey.slice(-6) : '',
    model: resolvedModel || (process.env.OPENAI_MODEL || '').trim() || 'gpt-4o',
    ok: true,
    billingBlocked: false,
  };
}

interface GroundedContextResult {
  groundingText: string;
  sourceCount: number;
}

async function getGroundedContextSnippet(query: string): Promise<GroundedContextResult> {
  const queryInfo = analyzeQueryTokens(query);
  if (!queryInfo.normalizedQuery) {
    return { groundingText: '', sourceCount: 0 };
  }

  const seenKeys = new Set<string>();
  const snippets: string[] = [];

  // 1. Primary hybrid authoritative retrieval (includes Vol 1-25, Binding Interpretations, Compact Precedents, & Concept Graph)
  try {
    const hybrid = await searchLegalSources(null, {
      query,
      outputLanguage: 'om',
      jurisdiction: 'both',
      maxResults: 6,
      verificationFilter: 'verified',
    });
    for (const src of hybrid.results) {
      const dedupKey = src.decisionNumber
        ? `fn_${src.decisionNumber}`
        : src.proclamationNumber
          ? `proc_${src.proclamationNumber}`
          : src.id;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);
      const ref = src.decisionNumber
        ? `Galmee Lakk. ${src.decisionNumber}${src.volume ? ` (${src.volume})` : ''}`
        : src.proclamationNumber || src.sourceType;
      const arts = src.articleNumbers?.length ? ` | Articles: ${src.articleNumbers.slice(0, 6).join(', ')}` : '';
      const passage = (src.matchedPassages?.[0]?.snippet || src.holdingOrRule || src.legalIssueSummary || '').slice(0, 380);
      const tg = src.telegramPostUrl ? ` | ${src.telegramPostUrl}` : '';
      snippets.push(`[Hybrid Verified: ${src.title} | ${ref}${arts}${tg}] ${passage}`);
    }
  } catch {
    // Non-fatal fallback to direct static corpus scoring below
  }

  try {
    const tgMatches = findRelevantTelegramPrecedents(query, 4);
    for (const item of tgMatches) {
      const key = `fn_${item.fileNumber}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const postUrl =
        item.postUrl ||
        (item.postNumber
          ? `https://t.me/seeraai_ethio/${item.postNumber}`
          : 'https://t.me/seeraai_ethio');
      snippets.push(
        `[Telegram @seeraai_ethio | ${item.postNumber ? `Post #${item.postNumber} | ` : ''}File #${item.fileNumber} | ${postUrl}] ${item.title.om}: ${item.summary.om.slice(0, 380)} | Principle: ${item.principle.om.slice(0, 240)}`
      );
    }
  } catch {
    // Non-fatal fallback
  }

  try {
    const scoredCassations = CASSATION_PRECEDENTS_DATA
      .map((c) => {
        const evalRes = scoreTextAgainstQuery(
          queryInfo,
          [
            { label: 'issue', text: `${c.legalIssue.om} ${c.legalIssue.am} ${c.legalIssue.en}`, weight: 7 },
            { label: 'provisions', text: (c.statutoryProvisions || []).join(' '), weight: 6 },
            { label: 'principle', text: `${c.bindingPrinciple.om} ${c.bindingPrinciple.am} ${c.bindingPrinciple.en}`, weight: 5 },
          ],
          {
            candidateDecisionNumber: c.fileNumber,
            candidateArticleNumbers: c.statutoryProvisions,
          }
        );
        return { item: c, evalRes };
      })
      .filter((x) => x.evalRes.score >= 5 && (x.evalRes.substantiveHitCount > 0 || x.evalRes.exactIdHits > 0))
      .sort((a, b) => b.evalRes.score - a.evalRes.score)
      .slice(0, 3);

    for (const { item: c, evalRes } of scoredCassations) {
      if (seenKeys.has(`fn_${c.fileNumber}`)) continue;
      seenKeys.add(`fn_${c.fileNumber}`);
      snippets.push(
        `[Cassation Galmee Lakk. ${c.fileNumber} | Vol. ${c.volume} | Matched: ${evalRes.matchedTerms.join(', ')}] ${c.legalIssue.om} — ${c.bindingPrinciple.om}`
      );
    }

    // Binding Statutory Interpretations DB
    if (Array.isArray(BINDING_STATUTORY_INTERPRETATIONS_DB)) {
      const interpHits = BINDING_STATUTORY_INTERPRETATIONS_DB
        .map((it) => {
          const cleanFn = String(it.fileNumber || '').replace(/^Galmee\s*Lakk\.?\s*/i, '').trim();
          const evalRes = scoreTextAgainstQuery(
            queryInfo,
            [
              { label: 'file', text: it.fileNumber, weight: 10 },
              { label: 'prov', text: `${it.statutoryProvisionInterpreted.codeOrProclamation} ${it.statutoryProvisionInterpreted.om} ${it.statutoryProvisionInterpreted.am} ${it.statutoryProvisionInterpreted.en}`, weight: 9 },
              { label: 'hold', text: `${it.bindingInterpretationGiven.om} ${it.bindingInterpretationGiven.am} ${it.bindingInterpretationGiven.en}`, weight: 8 },
            ],
            { candidateDecisionNumber: cleanFn, candidateArticleNumbers: it.specificArticles || [] }
          );
          return { it, cleanFn, evalRes };
        })
        .filter((x) => x.evalRes.exactIdHits > 0 || (x.evalRes.substantiveHitCount >= 1 && x.evalRes.score >= 8))
        .sort((a, b) => b.evalRes.score - a.evalRes.score)
        .slice(0, 2);
      for (const hit of interpHits) {
        if (seenKeys.has(`fn_${hit.cleanFn}`)) continue;
        seenKeys.add(`fn_${hit.cleanFn}`);
        snippets.push(
          `[Binding Statutory Interpretation ${hit.it.fileNumber}, Vol. ${hit.it.volume}] ${hit.it.statutoryProvisionInterpreted.om}: ${hit.it.bindingInterpretationGiven.om}`
        );
      }
    }

    // Cassation Vol 1-26 (742 + 80 Cases)
    const combinedVolCats = [
      ...(Array.isArray(CASSATION_VOL_1_TO_25_DATA) ? CASSATION_VOL_1_TO_25_DATA : []),
      ...(Array.isArray(CASSATION_VOL_26_DATA) ? CASSATION_VOL_26_DATA : []),
    ];
    if (combinedVolCats.length > 0) {
      const volHits: Array<{ m: (typeof CASSATION_VOL_1_TO_25_DATA)[number]['murtiilee'][number]; score: number; matched: string[] }> = [];
      for (const cat of combinedVolCats) {
        for (const m of cat.murtiilee || []) {
          const statutesJoined = [m.seera_caqasame || '', m.seera_caqasame_am || ''].filter(Boolean).join(' | ');
          const evalRes = scoreTextAgainstQuery(
            queryInfo,
            [
              { label: 'file', text: m.lakk_galmee, weight: 10 },
              { label: 'statutes', text: statutesJoined, weight: 9 },
              { label: 'issue', text: `${m.qabxii_ijoo_om || ''} ${m.qabxii_ijoo || ''}`, weight: 8 },
            ],
            { candidateDecisionNumber: m.lakk_galmee }
          );
          if (evalRes.exactIdHits > 0 || (evalRes.substantiveHitCount >= 2 && evalRes.score >= 11)) {
            volHits.push({ m, score: evalRes.score, matched: evalRes.matchedTerms });
          }
        }
      }
      volHits.sort((a, b) => b.score - a.score);
      for (const hit of volHits.slice(0, 3)) {
        if (seenKeys.has(`fn_${hit.m.lakk_galmee}`)) continue;
        seenKeys.add(`fn_${hit.m.lakk_galmee}`);
        const volTag = hit.m.fuula_jildii === '26' ? `Cassation Vol 26 (Fuula ${hit.m.fuula})` : 'Cassation Vol 1-25';
        snippets.push(
          `[${volTag} | Galmee Lakk. ${hit.m.lakk_galmee} | ${hit.m.guyyaa_murtii} | Matched: ${hit.matched.slice(0, 5).join(', ')}] ${hit.m.qabxii_ijoo_om || hit.m.qabxii_ijoo} | Law: ${hit.m.seera_caqasame || 'N/A'}`
        );
      }
    }

    // Compact Precedents Data
    if (Array.isArray(COMPACT_PRECEDENTS_DATA)) {
      for (const cp of COMPACT_PRECEDENTS_DATA) {
        if (seenKeys.has(`fn_${cp.caseNumber}`)) continue;
        const evalRes = scoreTextAgainstQuery(
          queryInfo,
          [
            { label: 'file', text: cp.caseNumber, weight: 10 },
            { label: 'tags', text: (cp.tags || []).join(' '), weight: 8 },
            { label: 'issue', text: `${cp.legalIssueOm} ${cp.legalIssueAm}`, weight: 8 },
            { label: 'holding', text: `${cp.holdingOm} ${cp.holdingAm}`, weight: 7 },
          ],
          { candidateDecisionNumber: cp.caseNumber }
        );
        if (evalRes.exactIdHits > 0 || (evalRes.substantiveHitCount >= 2 && evalRes.score >= 11)) {
          seenKeys.add(`fn_${cp.caseNumber}`);
          snippets.push(
            `[Cassation Compact Vol. ${cp.volume} | Galmee Lakk. ${cp.caseNumber}] ${cp.titleOm}: ${cp.holdingOm}`
          );
        }
      }
    }

    // MMWO Oromia Supreme Court Cassation Vol 7-11 (148 Binding Decisions)
    const mmwoHits = searchOromiaVol7To11Decisions(query, 3);
    for (const mh of mmwoHits) {
      if (seenKeys.has(`fn_${mh.record.fileNumber}`)) continue;
      seenKeys.add(`fn_${mh.record.fileNumber}`);
      snippets.push(
        `[MMWO Oromia Cassation Jildii ${mh.record.volume} | Galmee Lakk. ${mh.record.fileNumber} | ${mh.record.decisionDate} (${mh.record.pdfPages}) | Matched: ${mh.matchedTerms.slice(0, 5).join(', ')}] ${mh.record.holdingOrRule} | Passage: ${mh.bestPassage.slice(0, 260)} | Law: ${mh.record.statutoryProvisions.join(', ') || 'Labsii 216/2011 Kwt. 29(1)'}`
      );
    }

    const scoredLegislation = OROMIA_AND_FEDERAL_LEGISLATION_DB
      .map((l) => {
        const evalRes = scoreTextAgainstQuery(
          queryInfo,
          [
            { label: 'title', text: `${l.number} ${l.title.om} ${l.title.am} ${l.title.en}`, weight: 8 },
            { label: 'tags', text: (l.tags || []).join(' '), weight: 6 },
            { label: 'summary', text: `${l.summary.om} ${l.summary.am} ${l.summary.en}`, weight: 5 },
          ],
          {
            candidateProclamationNumber: l.number,
            candidateArticleNumbers: (l.fullTextArticles || []).map((a) => a.articleNumber),
          }
        );
        return { item: l, evalRes };
      })
      .filter((x) => x.evalRes.score >= 5 && (x.evalRes.substantiveHitCount > 0 || x.evalRes.exactIdHits > 0))
      .sort((a, b) => b.evalRes.score - a.evalRes.score)
      .slice(0, 3);

    for (const { item: l, evalRes } of scoredLegislation) {
      if (seenKeys.has(`proc_${l.number}`)) continue;
      seenKeys.add(`proc_${l.number}`);
      snippets.push(
        `[Legislation ${l.number} (${l.jurisdiction}) | Matched: ${evalRes.matchedTerms.join(', ')}] ${l.title.om} — ${l.summary.om}`
      );
    }

    const scoredSdfhh = SDFHH_ARTICLES_DATABASE
      .map((a) => {
        const evalRes = scoreTextAgainstQuery(
          queryInfo,
          [
            { label: 'title', text: `${a.articleLabel} ${a.titleOm} ${a.titleAm} ${a.titleEn}`, weight: 8 },
            { label: 'summary', text: `${a.summaryOm} ${a.summaryAm} ${a.summaryEn}`, weight: 5 },
            { label: 'rules', text: (a.keyRulesOm || []).join(' '), weight: 4 },
          ],
          {
            candidateArticleNumbers: [String(a.number), a.articleLabel],
          }
        );
        return { item: a, evalRes };
      })
      .filter((x) => x.evalRes.score >= 7 && (x.evalRes.substantiveHitCount > 0 || x.evalRes.exactIdHits > 0))
      .sort((a, b) => b.evalRes.score - a.evalRes.score)
      .slice(0, 3);

    for (const { item: a, evalRes } of scoredSdfhh) {
      if (seenKeys.has(`sdfhh_${a.number}`)) continue;
      seenKeys.add(`sdfhh_${a.number}`);
      snippets.push(
        `[SDFHH ${a.articleLabel} | Matched: ${evalRes.matchedTerms.join(', ')}] ${a.titleOm} — ${a.summaryOm}`
      );
    }
  } catch {
    // Non-fatal fallback
  }

  const limitedSnippets = snippets.slice(0, 10);
  if (limitedSnippets.length === 0) {
    return { groundingText: '', sourceCount: 0 };
  }
  return {
    groundingText: `\n\n[VERIFIED ETHIOPIAN & OROMIA LEGAL GROUNDING]:\n${limitedSnippets.join('\n')}`,
    sourceCount: limitedSnippets.length,
  };
}

export function getWorkflowEngineStatus() {
  const { apiKey: normalizedOpenAi, envVarName } = resolveServerOpenAiConfig();
  const hasOpenAI = Boolean(normalizedOpenAi);
  const hasGemini = Boolean((process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim());
  const hasTelegram = Boolean((process.env.TELEGRAM_BOT_TOKEN || '').trim());
  const configuredOpenAiModel = (process.env.OPENAI_MODEL || '').trim() || 'gpt-4o';

  const keySuffix = normalizedOpenAi ? normalizedOpenAi.slice(-6) : '';
  const hasFreshBillingNotice = Boolean(
    hasOpenAI &&
      cachedOpenAiBillingNotice &&
      cachedOpenAiBillingNotice.apiKeySuffix === keySuffix &&
      Date.now() - cachedOpenAiBillingNotice.recordedAt < OPENAI_NOTICE_CACHE_MS
  );
  const hasFreshProbe = Boolean(
    hasOpenAI &&
      lastLiveProbeResult &&
      lastLiveProbeResult.apiKeySuffix === keySuffix &&
      Date.now() - lastLiveProbeResult.checkedAt < OPENAI_LIVE_PROBE_CACHE_MS
  );
  const hasFreshProbeIssue = Boolean(hasFreshProbe && !lastLiveProbeResult?.ok && lastLiveProbeResult?.note);
  const activeOpenAiModel =
    hasFreshProbe && lastLiveProbeResult?.ok && lastLiveProbeResult.model
      ? lastLiveProbeResult.model
      : configuredOpenAiModel;

  return {
    geminiAvailable: hasGemini,
    openaiAvailable: hasOpenAI,
    ...(envVarName ? { openaiEnvVar: envVarName } : {}),
    openaiBillingBlocked: hasFreshBillingNotice || Boolean(hasFreshProbeIssue && lastLiveProbeResult?.billingBlocked),
    openaiStatusNote: hasFreshBillingNotice
      ? cachedOpenAiBillingNotice?.message
      : hasFreshProbeIssue
        ? lastLiveProbeResult?.note
        : undefined,
    openaiErrorDetail: hasFreshProbeIssue
      ? lastLiveProbeResult?.errorDetail
      : hasFreshBillingNotice
        ? cachedOpenAiBillingNotice?.errorDetail
        : undefined,
    openaiLiveVerified: Boolean(hasFreshProbe && lastLiveProbeResult?.ok),
    telegramAvailable: hasTelegram,
    geminiModel: 'gemini-4-hydrogen',
    openaiModel: activeOpenAiModel,
  };
}

export async function probeWorkflowEngineStatus(
  lang: AiOutputLanguage = DEFAULT_AI_OUTPUT_LANGUAGE,
  forceRefresh = false
) {
  const apiKey = getServerOpenAiApiKey();
  if (!apiKey) {
    cachedOpenAiBillingNotice = null;
    lastLiveProbeResult = null;
    return getWorkflowEngineStatus();
  }

  const keySuffix = apiKey.slice(-6);
  const configuredModel = (process.env.OPENAI_MODEL || '').trim() || 'gpt-4o';
  if (forceRefresh) {
    cachedOpenAiBillingNotice = null;
    lastLiveProbeResult = null;
  } else if (
    lastLiveProbeResult &&
    lastLiveProbeResult.apiKeySuffix === keySuffix &&
    Date.now() - lastLiveProbeResult.checkedAt < OPENAI_LIVE_PROBE_CACHE_MS
  ) {
    return getWorkflowEngineStatus();
  }

  const candidateModels =
    configuredModel === 'gpt-4o-mini' ? ['gpt-4o-mini'] : [configuredModel, 'gpt-4o-mini'];
  const openai = new OpenAI({ apiKey, timeout: 12000, maxRetries: 0 });
  let lastErr: any = null;

  for (const model of candidateModels) {
    try {
      const params: any = {
        model,
        messages: [{ role: 'user', content: 'ok' }],
      };
      if (supportsOpenAiTemperature(model)) {
        params.max_tokens = 1;
      } else {
        params.max_completion_tokens = 1;
      }
      await openai.chat.completions.create(params);
      clearOpenAiBillingNotice(model);
      return getWorkflowEngineStatus();
    } catch (err: any) {
      lastErr = err;
      const code = String(err?.code || err?.error?.code || '').toLowerCase();
      const status = Number(err?.status ?? err?.response?.status);
      // Only fall back to gpt-4o-mini if the primary model itself was not found / unsupported
      if (code === 'model_not_found' || status === 404) {
        continue;
      }
      break;
    }
  }

  recordOpenAiBillingFailure(lastErr, lang);
  return getWorkflowEngineStatus();
}

export async function sendTelegramMessage(chatId: string | number, text: string) {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken) {
    throw new Error('TELEGRAM_BOT_TOKEN server-side hin galmoofne.');
  }

  const normalizedChatId = String(chatId ?? '').trim();
  if (!normalizedChatId || !/^(-?\d{5,20}|@[a-zA-Z0-9_]{5,32})$/.test(normalizedChatId)) {
    throw new Error('Telegram Chat ID sirrii miti (fakkeenya: 123456789 ykn @channel).');
  }

  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: normalizedChatId,
      text: text.slice(0, 4000),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Telegram API dogoggora (${res.status}): ${errText}`);
  }

  return await res.json();
}

export async function executeSeeraAIWorkflow(payload: SeeraAIRequest): Promise<SeeraAIWorkflowResult> {
  const {
    prompt,
    context = '',
    mode = 'dual',
    telegramChatId,
  } = payload;

  const langExtraction = extractValidatedOutputLanguage(payload, DEFAULT_AI_OUTPUT_LANGUAGE);
  const outputLang = langExtraction.language;
  const targets = langExtraction.targets;
  const isMultiLang = targets.length > 1;

  const governedSystemPrompt = isMultiLang
    ? SEERAAI_LEGAL_SYSTEM_PROMPT
    : withResponseLanguagePolicy(SEERAAI_LEGAL_SYSTEM_PROMPT, outputLang);

  const cleanPrompt = (prompt || '').trim();
  if (!cleanPrompt) {
    throw new Error('Gaaffii seeraa (prompt) galchuun dirqama.');
  }

  const { groundingText, sourceCount } = await getGroundedContextSnippet(
    context ? `${cleanPrompt}\n${context.slice(0, 600)}` : cleanPrompt
  );

  const evidenceDirective =
    sourceCount > 0
      ? `EVIDENCE_STATUS: VERIFIED_SOURCES_RETRIEVED (${sourceCount} verified sources). Cite proclamations, code articles, and Cassation File Numbers strictly from the grounded sources below and anchor your analysis directly to the exact words and facts of User Query.`
      : `EVIDENCE_STATUS: NO_VERIFIED_SOURCES_RETRIEVED.
CRITICAL ANTI-FABRICATION RULE: No matching statute article or Cassation decision was retrieved from the local Ethiopian/Oromia repository for this exact query.
- Begin with: "${getLocalizedInsufficientSourcesMessage(outputLang)}"
- Do NOT invent, guess, or fabricate Proclamation numbers, Article numbers, or Cassation File Numbers.
- You may explain general Ethiopian legal framework only if clearly labeled as general doctrinal guidance pending verification of the official statute.`;

  let languageDirective = '';
  if (targets.length === 1) {
    languageDirective = `Generate the entire deep veteran-jurist legal analysis strictly in ${getAiOutputLanguageDisplayName(outputLang)} (${outputLang}).`;
  } else if (targets.length === 2) {
    const t1 = targets[0] === 'om' ? 'AFAN OROMOO' : targets[0] === 'am' ? 'አማርኛ' : 'ENGLISH';
    const t2 = targets[1] === 'om' ? 'AFAN OROMOO' : targets[1] === 'am' ? 'አማርኛ' : 'ENGLISH';
    languageDirective = `Generate TWO complete, clearly separated versions preserving identical legal citations:\n━━━━━━━━━━━━━━━━━━\n${t1}\n━━━━━━━━━━━━━━━━━━\n...\n\n━━━━━━━━━━━━━━━━━━\n${t2}\n━━━━━━━━━━━━━━━━━━\n...`;
  } else {
    languageDirective = `Generate THREE complete, clearly separated veteran-jurist versions (Afaan Oromoo, Amharic, English), preserving exact statutory/Cassation numbers across all 3:\n━━━━━━━━━━━━━━━━━━\nAFAN OROMOO\n━━━━━━━━━━━━━━━━━━\n[Full response in Afaan Oromoo]\n\n━━━━━━━━━━━━━━━━━━\nአማርኛ\n━━━━━━━━━━━━━━━━━━\n[Full response in Amharic]\n\n━━━━━━━━━━━━━━━━━━\nENGLISH\n━━━━━━━━━━━━━━━━━━\n[Full response in English]`;
  }

  const fullPrompt = [
    languageDirective,
    evidenceDirective,
    context ? `Context / Case Documents:\n${context.trim()}` : '',
    groundingText ? groundingText : '',
    `User Query:\n${cleanPrompt}`,
    `Conclude with disclaimer: "${getLocalizedDisclaimer(outputLang)}"`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const status = getWorkflowEngineStatus();

  const callOpenAI = async (): Promise<string> => {
    const apiKey = getServerOpenAiApiKey();
    if (!apiKey) {
      const err: any = new Error('OPENAI_API_KEY server-side Secrets keessatti hin galmoofne.');
      err.status = 503;
      throw err;
    }

    const candidateModels =
      status.openaiModel === 'gpt-4o-mini' ? ['gpt-4o-mini'] : [status.openaiModel, 'gpt-4o-mini'];
    const openai = new OpenAI({ apiKey, timeout: 28000, maxRetries: 1 });
    let lastOaErr: any = null;

    for (const modelName of candidateModels) {
      try {
        const completionParams: any = {
          model: modelName,
          messages: [
            { role: 'system', content: governedSystemPrompt },
            { role: 'user', content: fullPrompt },
          ],
        };
        if (supportsOpenAiTemperature(modelName)) {
          completionParams.temperature = 0.2;
        }

        const completion = await openai.chat.completions.create(completionParams);
        const text = completion.choices[0]?.message?.content?.trim() || '';
        if (!text) {
          throw new Error('OpenAI returned an empty response.');
        }
        clearOpenAiBillingNotice(modelName);
        return text;
      } catch (oaErr: any) {
        lastOaErr = oaErr;
        const code = String(oaErr?.code || oaErr?.error?.code || '').toLowerCase();
        const httpSt = Number(oaErr?.status ?? oaErr?.response?.status);
        if (code === 'model_not_found' || httpSt === 404) {
          continue;
        }
        break;
      }
    }

    recordOpenAiBillingFailure(lastOaErr, outputLang);
    const formatted = formatOpenAiLocalizedError(lastOaErr, outputLang);
    const wrapped: any = new Error(formatted);
    wrapped.status = isOpenAiBillingOrQuotaError(lastOaErr) ? 429 : (lastOaErr?.status || 502);
    throw wrapped;
  };

  const callGemini = async (): Promise<string> => {
    const ai = getServerGeminiClient();
    resetWorkflowGeminiCooldownIfKeyChanged();
    const baseCandidates = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
    const now = Date.now();
    const candidates = [
      ...baseCandidates.filter((m) => (geminiWorkflowCooldownUntil.get(m) || 0) <= now),
      ...baseCandidates.filter((m) => (geminiWorkflowCooldownUntil.get(m) || 0) > now),
    ];
    let lastErr: any = null;
    for (const modelName of candidates) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const config: any = {
            systemInstruction: governedSystemPrompt,
          };
          if (modelName.startsWith('gemini-4')) {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          } else {
            config.temperature = 0.2;
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
          }
          const response = await ai.models.generateContent({
            model: modelName,
            contents: fullPrompt,
            config,
          });
          const text = (response.text || '').trim();
          if (text) return text;
          break;
        } catch (err: any) {
          lastErr = err;
          const detail = extractGeminiErrorDetail(err);
          if (detail.isDailyFreeTierExhausted) {
            geminiWorkflowCooldownUntil.set(modelName, Date.now() + 10 * 60 * 1000);
            break;
          }
          if (detail.isQuotaOrRateLimit) {
            geminiWorkflowCooldownUntil.set(modelName, Date.now() + 15 * 1000);
            break;
          }
          if (detail.isOverloaded503 && attempt === 0) {
            await new Promise((r) => setTimeout(r, 600));
            continue;
          }
          if (detail.isOverloaded503) {
            geminiWorkflowCooldownUntil.set(modelName, Date.now() + 15 * 1000);
          }
          break;
        }
      }
    }
    const detail = extractGeminiErrorDetail(lastErr);
    const wrapped: any = new Error(formatGeminiLocalizedError(lastErr, outputLang));
    wrapped.status = detail.isQuotaOrRateLimit ? 429 : detail.isOverloaded503 ? 503 : detail.httpStatus || 503;
    wrapped.isUpstreamQuotaOrOverload = Boolean(detail.isQuotaOrRateLimit || detail.isOverloaded503);
    throw wrapped;
  };

  let openaiResponse = '';
  let geminiResponse = '';
  let synthesis = '';
  let oaFulfilled = false;
  let gemFulfilled = false;

  if (mode === 'openai') {
    openaiResponse = await callOpenAI();
    oaFulfilled = true;
  } else if (mode === 'gemini') {
    try {
      geminiResponse = await callGemini();
      gemFulfilled = true;
    } catch (gemErr: any) {
      if (!gemErr?.isUpstreamQuotaOrOverload && gemErr?.status !== 429 && gemErr?.status !== 503) {
        throw gemErr;
      }
      const localFallback = synthesizeAuthoritativeLegalAnswer({
        prompt: cleanPrompt,
        context,
        language: outputLang,
        targets,
        noBillingMode: true,
      });
      geminiResponse = localFallback.text;
      gemFulfilled = true;
      synthesis =
        outputLang === 'am'
          ? 'Google Gemini ለጊዜው የ429/503 ገደብ ስለደረሰበት፣ ከአካባቢው የተረጋገጠ የኢትዮጵያ የሕግ ማህደር (No-Billing Archive) መልስ ተዘጋጅቷል።'
          : outputLang === 'en'
            ? 'Cloud Gemini hit quota/demand limits (429/503); served grounded response from the local Ethiopian Legal Archive (No-Billing Mode).'
            : 'Google Gemini yeroof daangaa (429/503) waan ga\'eef, deebiin kun kuusaa seeraa Itoophiyaa mirkanaa\'aa (No-Billing Archive) irraa dhiyaateera.';
    }
  } else {
    const [oaRes, gemRes] = await Promise.allSettled([callOpenAI(), callGemini()]);
    oaFulfilled = oaRes.status === 'fulfilled';
    gemFulfilled = gemRes.status === 'fulfilled';

    openaiResponse =
      oaRes.status === 'fulfilled'
        ? oaRes.value
        : `[OpenAI Notice]: ${oaRes.reason?.message || 'OpenAI error'}`;
    geminiResponse =
      gemRes.status === 'fulfilled'
        ? gemRes.value
        : `[Gemini Notice]: ${gemRes.reason?.message || 'Gemini error'}`;

    if (oaRes.status === 'fulfilled' && gemRes.status === 'fulfilled') {
      try {
        const targetLangName = getAiOutputLanguageDisplayName(outputLang);
        const synLanguageRule = isMultiLang
          ? 'Produce the synthesis in THREE clearly separated sections (AFAN OROMOO, አማርኛ, ENGLISH) preserving identical legal citations.'
          : `Respond strictly in ${targetLangName} (${outputLang}).`;
        const synthesisPrompt = `
Compare Provider A (OpenAI ${status.openaiModel}) and Provider B (Google Gemini 4 Hydrogen) for this Ethiopian & Oromia legal query:
"${cleanPrompt}"

Provider A (OpenAI ${status.openaiModel}):
${openaiResponse}

Provider B (Google Gemini):
${geminiResponse}

${synLanguageRule}
Structure each version with 4 clear headings:
1. Similarities & Shared Legal Citations
2. Differences in Interpretation or Statutory Emphasis
3. Verification Needed & Grounded Caution
4. Unified Legal Synthesis & Disclaimer
`;
        const ai = getServerGeminiClient();
        const synBaseSystem =
          'You are SEERAAI Master Legal Supervisor. Reconcile two independent legal AI analyses objectively without fabricating laws or citations.';
        const synConfig: any = isMultiLang
          ? {
              systemInstruction: synBaseSystem,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            }
          : {
              systemInstruction: withResponseLanguagePolicy(synBaseSystem, outputLang),
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            };
        const synRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: synthesisPrompt,
          config: synConfig,
        });
        synthesis = synRes.text || '';
      } catch (synErr: any) {
        console.warn('[SEERAAI Workflow] Synthesis warning:', synErr?.message || synErr);
      }
    } else if (gemRes.status === 'fulfilled' && oaRes.status === 'rejected') {
      synthesis =
        outputLang === 'am'
          ? `የGemini 4 Hydrogen ትንተና በተሳካ ሁኔታ ተዘጋጅቷል። OpenAI (${status.openaiModel}) ለዚህ ጥያቄ አልተገኘም።`
          : outputLang === 'en'
            ? `Gemini 4 Hydrogen legal analysis completed. OpenAI (${status.openaiModel}) was unavailable for this request.`
            : `Xiinxalli Gemini 4 Hydrogen milkaa'inaan qophaa'eera. OpenAI (${status.openaiModel}) gaaffii kanaaf yeroof hin argamne.`;
    } else if (oaRes.status === 'fulfilled' && gemRes.status === 'rejected') {
      synthesis =
        outputLang === 'am'
          ? 'የOpenAI ChatGPT ትንተና በተሳካ ሁኔታ ተዘጋጅቷል። Google Gemini ለጊዜው አልተገኘም።'
          : outputLang === 'en'
            ? 'OpenAI ChatGPT legal analysis completed. Google Gemini was unavailable for this request.'
            : "Xiinxalli OpenAI ChatGPT milkaa'inaan qophaa'eera. Google Gemini yeroof hin argamne.";
    } else {
      const localFallback = synthesizeAuthoritativeLegalAnswer({
        prompt: cleanPrompt,
        context,
        language: outputLang,
        targets,
        noBillingMode: true,
      });
      synthesis = localFallback.text;
    }
  }

  let telegramDispatched = false;
  let telegramError: string | undefined;

  if (telegramChatId !== undefined && telegramChatId !== null && String(telegramChatId).trim() !== '') {
    try {
      const validBody =
        (oaFulfilled && gemFulfilled && synthesis) ||
        (gemFulfilled ? geminiResponse : '') ||
        (oaFulfilled ? openaiResponse : '');
      if (!validBody) {
        throw new Error('Xiinxalli mirkanaa\'e Telegram irratti ergamu hin argamne.');
      }
      await sendTelegramMessage(telegramChatId, `⚖️ SEERAAI:\n\n${validBody}`);
      telegramDispatched = true;
    } catch (tgErr: any) {
      telegramError = tgErr?.message || 'Telegram erguun hin milkoofne.';
    }
  }

  return {
    mode,
    prompt: cleanPrompt,
    outputLanguage: outputLang,
    outputLanguages: targets,
    openaiResponse,
    geminiResponse,
    synthesis,
    sourceCount,
    telegramDispatched,
    telegramError,
    providers: getWorkflowEngineStatus(),
    createdAt: new Date().toISOString(),
  };
}
