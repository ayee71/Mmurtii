import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { createHash } from "node:crypto";
import type {
  LegalJurisdiction,
  LegalLanguage,
  LegalSearchRequest,
  LiveGroundingWebSource,
  RetrievedLegalSource,
} from "./legalTypes";

const LIVE_GROUNDING_MODELS = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"] as const;
const LIVE_GROUNDING_TIMEOUT_MS = 18_000;

export interface LiveAmendmentGroundingResult {
  used: boolean;
  results: RetrievedLegalSource[];
  webSources: LiveGroundingWebSource[];
  searchQueries: string[];
  summary?: string;
  error?: string;
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = "";

function getGroundingClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server for Google Search Grounding.");
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function redactError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "Unknown error");
  let formatted = raw;
  for (let depth = 0; depth < 4; depth++) {
    const idx = formatted.indexOf("{");
    if (idx === -1) break;
    try {
      const parsed = JSON.parse(formatted.slice(idx));
      const apiErr = parsed?.error || parsed;
      if (apiErr && typeof apiErr.message === "string" && apiErr.message !== formatted) {
        if (apiErr.code === 429 || apiErr.status === "RESOURCE_EXHAUSTED") {
          formatted = "Gemini Google Search Grounding quota limit reached (429). Please retry later or check your Gemini API plan.";
          break;
        }
        formatted = apiErr.message;
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  if (formatted.includes("429") || formatted.includes("RESOURCE_EXHAUSTED")) {
    formatted = "Gemini Google Search Grounding quota limit reached (429). Please retry later or check your Gemini API plan.";
  }
  return formatted
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/sk-[0-9A-Za-z_-]{16,}/g, "[REDACTED_SECRET]")
    .replace(/\r?\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (value) => {
        if (timer) clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (timer) clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function extractWebSources(chunks: unknown[]): LiveGroundingWebSource[] {
  const seen = new Set<string>();
  const out: LiveGroundingWebSource[] = [];
  for (const chunk of chunks) {
    const web = (chunk as any)?.web;
    const url = typeof web?.uri === "string" ? web.uri.trim() : "";
    if (!url || !/^https?:\/\//i.test(url) || seen.has(url)) continue;
    seen.add(url);
    const title =
      typeof web?.title === "string" && web.title.trim().length > 0
        ? web.title.trim()
        : (() => {
            try {
              return new URL(url).hostname;
            } catch {
              return url;
            }
          })();
    out.push({ title, url });
  }
  return out;
}

function stripJsonFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
}

function parseGroundingJson(rawText: string): {
  summary?: string;
  amendments?: Array<Record<string, unknown>>;
} | null {
  const cleaned = stripJsonFences(rawText);
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
    if (Array.isArray(parsed)) {
      return { amendments: parsed };
    }
  } catch {
    const startObj = cleaned.indexOf("{");
    const endObj = cleaned.lastIndexOf("}");
    if (startObj >= 0 && endObj > startObj) {
      try {
        const parsed = JSON.parse(cleaned.slice(startObj, endObj + 1));
        if (parsed && typeof parsed === "object") return parsed;
      } catch {
        // Ignore parse fallback failure
      }
    }
  }
  return null;
}

function resolveLanguageLabel(request: LegalSearchRequest): string {
  const lang: LegalLanguage = request.outputLanguage || request.languages?.[0] || "en";
  if (lang === "om") return "Afaan Oromoo (preserve exact proclamation numbers and English/Amharic titles if needed)";
  if (lang === "am") return "Amharic (አማርኛ, preserve exact proclamation numbers)";
  return "English";
}

function normalizeJurisdiction(val: unknown, fallback?: LegalJurisdiction): "federal" | "oromia" {
  const s = typeof val === "string" ? val.toLowerCase() : "";
  if (s.includes("oromia") || s.includes("oromiyaa") || s.includes("caffee")) return "oromia";
  if (fallback === "oromia") return "oromia";
  return "federal";
}

export async function fetchLiveAmendmentGrounding(
  request: LegalSearchRequest
): Promise<LiveAmendmentGroundingResult> {
  const combinedQuery = [
    request.query,
    request.caseNumber,
    request.legalArticle,
    request.court,
    request.keyword,
    ...(request.topics || []),
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (!combinedQuery) {
    return {
      used: false,
      results: [],
      webSources: [],
      searchQueries: [],
      error: "A search query is required for Google Search Grounding.",
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getGroundingClient();
  } catch (err) {
    return {
      used: false,
      results: [],
      webSources: [],
      searchQueries: [],
      error: redactError(err),
    };
  }

  const jurisdictionHint =
    request.jurisdiction === "oromia"
      ? "Oromia Regional State (Caffee Oromiyaa / Megeleta Oromia)"
      : request.jurisdiction === "federal"
      ? "Federal Democratic Republic of Ethiopia (FDRE / Federal Negarit Gazeta / House of Peoples' Representatives)"
      : "Ethiopia (both FDRE Federal Negarit Gazeta and Oromia Regional Caffee Oromiyaa)";

  const responseLanguage = resolveLanguageLabel(request);

  const prompt = `You are a strict Ethiopian legal research engine performing LIVE Google Search Grounding for the most recent proclamation amendments, revisions, repealing laws, and statutory updates.

User Search Query: "${combinedQuery}"
Jurisdiction Focus: ${jurisdictionHint}
Preferred Summary Language: ${responseLanguage}

CRITICAL ACCURACY RULES:
1. Use Google Search to locate the MOST RECENT official amendments, amending proclamations, repealing proclamations, or updated regulations in Ethiopia relevant to the query.
2. NEVER invent, guess, or fabricate proclamation numbers, enactment years, articles, dates, or amendments.
3. Only report amendments or updates that are directly supported by Google Search results retrieved in this call. If no recent amendment is confirmed in search results, state that clearly in "summary" and return an empty "amendments" array.

Return ONLY valid raw JSON (no markdown backticks) with this exact shape:
{
  "summary": "Brief grounded overview of the most recent verified amendment findings or explicit statement if no recent amendment was found in search results.",
  "amendments": [
    {
      "title": "Official title of the amending or updated proclamation/regulation",
      "proclamationNumber": "Exact proclamation/regulation number (e.g. Proclamation No. 1324/2024 or empty string if unknown)",
      "jurisdiction": "federal" | "oromia",
      "amendmentStatus": "AMENDED" | "REPEALED" | "NEW_PROCLAMATION" | "UPDATED",
      "effectiveDate": "YYYY-MM-DD or year if verified, else empty string",
      "issuingInstitution": "Issuing body (e.g. House of Peoples' Representatives or Caffee Oromiyaa)",
      "legalIssueSummary": "Concise summary of what this recent amendment changed or introduced",
      "holdingOrRule": "Key statutory update or amended provision summary",
      "sourceUrl": "Direct URL from search results if available"
    }
  ]
}`;

  let responseText = "";
  let groundingMetadata: any = null;
  let lastError: unknown = null;

  for (const model of LIVE_GROUNDING_MODELS) {
    try {
      const config: Record<string, unknown> = {
        tools: [{ googleSearch: {} }],
      };
      if (model.startsWith("gemini-4")) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      } else {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
      }

      const resp = await withTimeout(
        ai.models.generateContent({
          model,
          contents: prompt,
          config,
        }),
        LIVE_GROUNDING_TIMEOUT_MS,
        `Google Search Grounding (${model})`
      );

      if (resp?.text && resp.text.trim().length > 0) {
        responseText = resp.text.trim();
        groundingMetadata = (resp as any)?.candidates?.[0]?.groundingMetadata || null;
        break;
      }
    } catch (err) {
      lastError = err;
      console.warn(`[SEERAAI Live Grounding] Model ${model} failed:`, redactError(err));
    }
  }

  if (!responseText) {
    return {
      used: false,
      results: [],
      webSources: [],
      searchQueries: [],
      error:
        redactError(lastError) ||
        "Google Search Grounding could not retrieve live amendment results at this time.",
    };
  }

  const webSources = extractWebSources(groundingMetadata?.groundingChunks || []);
  const searchQueries = Array.isArray(groundingMetadata?.webSearchQueries)
    ? groundingMetadata.webSearchQueries.filter(
        (q: unknown): q is string => typeof q === "string" && q.trim().length > 0
      )
    : [];

  const parsed = parseGroundingJson(responseText);
  const rawItems = Array.isArray(parsed?.amendments) ? parsed.amendments : [];
  const summary =
    typeof parsed?.summary === "string" && parsed.summary.trim().length > 0
      ? parsed.summary.trim()
      : !parsed
      ? responseText.slice(0, 800)
      : undefined;

  const groundedResults: RetrievedLegalSource[] = [];

  for (let idx = 0; idx < rawItems.length; idx++) {
    const item = rawItems[idx];
    if (!item || typeof item !== "object") continue;

    const title = typeof item.title === "string" ? item.title.trim() : "";
    const legalIssueSummary =
      typeof item.legalIssueSummary === "string" ? item.legalIssueSummary.trim() : "";
    const holdingOrRule =
      typeof item.holdingOrRule === "string" ? item.holdingOrRule.trim() : "";

    if (!title && !legalIssueSummary) continue;

    const rawUrl = typeof item.sourceUrl === "string" ? item.sourceUrl.trim() : "";
    const matchedWebSource =
      webSources.find((src) => rawUrl && src.url === rawUrl) || webSources[0];
    const resolvedUrl =
      rawUrl && /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : matchedWebSource?.url;

    const amendmentStatus =
      typeof item.amendmentStatus === "string" && item.amendmentStatus.trim()
        ? item.amendmentStatus.trim().toUpperCase()
        : "UPDATED";

    const mappedStatus =
      amendmentStatus === "REPEALED"
        ? "REPEALED"
        : amendmentStatus === "AMENDED"
        ? "AMENDED"
        : "UNDER_REVIEW";

    const procNum =
      typeof item.proclamationNumber === "string" && item.proclamationNumber.trim()
        ? item.proclamationNumber.trim()
        : undefined;

    const idHash = createHash("sha1")
      .update(`${title}|${procNum || ""}|${idx}`)
      .digest("hex")
      .slice(0, 12);

    groundedResults.push({
      id: `live_grounding_${idHash}`,
      title: title || procNum || "Grounded Proclamation Update",
      sourceType: "proclamation",
      jurisdiction: normalizeJurisdiction(item.jurisdiction, request.jurisdiction),
      issuingInstitution:
        typeof item.issuingInstitution === "string" && item.issuingInstitution.trim()
          ? item.issuingInstitution.trim()
          : "Google Search Grounded Source",
      proclamationNumber: procNum,
      effectiveDate:
        typeof item.effectiveDate === "string" && item.effectiveDate.trim()
          ? item.effectiveDate.trim()
          : undefined,
      status: mappedStatus,
      authorityTier: webSources.length > 0 ? "statutory_secondary" : "unverified_material",
      legalIssueSummary: legalIssueSummary || holdingOrRule || summary || "",
      holdingOrRule: holdingOrRule || legalIssueSummary || "",
      relevantText: holdingOrRule || legalIssueSummary,
      searchTokens: [],
      officialSourceName: matchedWebSource?.title || "Google Search Grounding",
      officialSourceUrl: resolvedUrl,
      isPublic: true,
      isLiveGrounded: true,
      amendmentStatus,
      groundedSources: webSources.slice(0, 5),
      whyRelevant: "Fetched via Live Google Search Grounding for recent proclamation amendments",
      score: Math.max(90, 105 - idx * 3),
    });
  }

  // If Gemini returned grounded web sources and prose without structured array items,
  // expose a single honest grounded summary entry backed by the retrieved webSources.
  if (groundedResults.length === 0 && webSources.length > 0 && summary) {
    const idHash = createHash("sha1").update(`${combinedQuery}|${webSources[0].url}`).digest("hex").slice(0, 12);
    groundedResults.push({
      id: `live_grounding_${idHash}`,
      title: `Live Amendment Search: ${combinedQuery}`,
      sourceType: "proclamation",
      jurisdiction: request.jurisdiction === "oromia" ? "oromia" : "federal",
      issuingInstitution: webSources[0].title,
      status: "UNDER_REVIEW",
      authorityTier: "statutory_secondary",
      legalIssueSummary: summary,
      holdingOrRule: summary,
      searchTokens: [],
      officialSourceName: webSources[0].title,
      officialSourceUrl: webSources[0].url,
      isPublic: true,
      isLiveGrounded: true,
      amendmentStatus: "LIVE_WEB_SUMMARY",
      groundedSources: webSources.slice(0, 5),
      whyRelevant: "Fetched via Live Google Search Grounding",
      score: 95,
    });
  }

  return {
    used: true,
    results: groundedResults,
    webSources,
    searchQueries,
    summary,
  };
}
