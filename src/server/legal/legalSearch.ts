import { randomUUID } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import type {
  AuthorityTier,
  CassationComparison,
  LegalJurisdiction,
  LegalQuestionAnalysis,
  LegalSearchRequest,
  LegalSearchResponse,
  LegalSourceRecord,
  MatchedPassage,
  RetrievedLegalSource,
} from "./legalTypes";
import { OROMIA_AND_FEDERAL_LEGISLATION_DB } from "../../data/legislationDatabase";
import { CASSATION_PRECEDENTS_DATA } from "../../data/cassationPrecedents";
import { CASSATION_VOL_1_TO_25_DATA } from "../../data/cassationVol1To25Data";
import { CASSATION_VOL_26_DATA } from "../../data/cassationVol26Data";
import { BINDING_STATUTORY_INTERPRETATIONS_DB } from "../../data/statutoryInterpretationsData";
import { COMPACT_PRECEDENTS_DATA } from "../../data/compactPrecedents";
import { MASTER_FILES } from "../../data/telegramMasterArchive";
import { SDFHH_ARTICLES_DATABASE } from "../../data/sdfhhCodeDatabase";
import { OROMIA_CASSATION_VOL_7_TO_11 } from "../../data/oromiaCassationVol7To11Index";
import { FEDERAL_REFERENCE_INSTRUMENTS } from "../../shared/federalReferenceDatabase";
import { loadOromiaVol7To11FullTextMap } from "./oromiaVol7To11FullTextService";
import { getLocalCachedLegalSources } from "./legalSourceWorkflowService";
import {
  getIndexVersion,
  getIndexedChunksForSource,
} from "./documentIngestionPipeline";
import {
  analyzeLegalQuestion,
  expandLegalSynonymsAndConcepts,
} from "./questionUnderstanding";
import {
  analyzeQueryTokens,
  containsWholeIdentifier,
  getTokenStems,
  normalizeLegalText,
  scoreTextAgainstQuery,
  type QueryAnalysisTokens,
} from "../../shared/legalKeywordMatcher";

const LAW_COLLECTION = "legal_sources";
const CASSATION_COLLECTION = "cassation_decisions";
const TELEGRAM_COLLECTION = "telegram_legal_documents";
const QNA_COLLECTION = "legal_qna_repository";

const MAX_QUERY_TOKENS = 20;
const MAX_RESULTS_PER_COLLECTION = 40;

// Safe query cache keyed cleanly by indexVersion + tenant scope + parameters (§14)
const queryCache = new Map<string, { expiresAt: number; response: LegalSearchResponse }>();
const CACHE_TTL_MS = 30_000;

function normalizeText(value: string): string {
  return normalizeLegalText(value);
}

function extractTokens(question: string): string[] {
  const analyzed = analyzeQueryTokens(question);
  const combined = analyzed.substantiveTokens.length > 0
    ? [...analyzed.substantiveTokens, ...analyzed.structuralTokens]
    : analyzed.allTokens;
  return [...new Set(combined)].slice(0, MAX_QUERY_TOKENS);
}

function jurisdictionMatches(
  sourceJurisdiction: string,
  requested: LegalJurisdiction
): boolean {
  if (requested === "unknown" || requested === "both") return true;
  return sourceJurisdiction === requested;
}

function resolveAuthorityTier(source: LegalSourceRecord): AuthorityTier {
  if (source.authorityTier) return source.authorityTier;
  if (source.status === "UNVERIFIED" || source.status === "UNDER_REVIEW" || source.status === "REJECTED") {
    return "unverified_material";
  }
  switch (source.sourceType) {
    case "cassation_decision":
      return "binding_precedent";
    case "proclamation":
    case "civil_code":
    case "criminal_code":
      return "statutory_primary";
    case "court_decision":
      return "persuasive_authority";
    case "regulation":
    case "directive":
    case "official_guideline":
      return "statutory_secondary";
    default:
      return "commentary";
  }
}

function authorityRankWeight(tier: AuthorityTier): number {
  switch (tier) {
    case "binding_precedent":
      return 14;
    case "statutory_primary":
      return 12;
    case "persuasive_authority":
      return 8;
    case "statutory_secondary":
      return 7;
    case "commentary":
      return 3;
    case "unverified_material":
      return 1;
    case "user_discussion":
      return 0;
  }
}

function courtHierarchyWeight(source: LegalSourceRecord): number {
  const text = `${source.courtName || ""} ${source.issuingInstitution || ""}`.toLowerCase();
  if (/federal supreme court cassation|mana murtii waliigalaa federaalaa dhaddacha ijibbaataa|ሰበር/.test(text)) {
    return 6;
  }
  if (/oromia supreme court|mana murtii waliigalaa oromiyaa|fdre|house of peoples|caffee/.test(text)) {
    return 5;
  }
  if (/high court|mana murtii ol['’]?aanaa/.test(text)) {
    return 3;
  }
  return 1;
}

function isUsableSource(source: LegalSourceRecord, allowUnverified: boolean): boolean {
  if (source.archived || source.workflowStatus === "ARCHIVED" || source.status === "REJECTED") {
    return false;
  }
  if (!source.title || !source.issuingInstitution || !source.legalIssueSummary || !source.holdingOrRule) {
    return false;
  }
  if (source.sourceType === "cassation_decision" && !source.decisionNumber) {
    return false;
  }
  if (allowUnverified) {
    return true;
  }
  return (
    (source.status === "VERIFIED" || source.status === "AMENDED" || source.status === "REPEALED") &&
    source.sourceAuthenticityConfirmed === true
  );
}

function isTenantAccessible(source: LegalSourceRecord, callerInstitutionId?: string): boolean {
  if (source.isPublic === false || (source.institutionId && source.institutionId.trim().length > 0)) {
    return Boolean(callerInstitutionId && source.institutionId === callerInstitutionId);
  }
  return true;
}

function buildMatchedPassages(
  source: LegalSourceRecord,
  tokens: string[],
  synonyms: string[]
): MatchedPassage[] {
  const passages: MatchedPassage[] = [];
  const tokenStems = tokens.flatMap((t) => getTokenStems(t));
  const searchPool = [
    ...new Set([
      ...tokens.map((t) => normalizeText(t)),
      ...tokenStems,
      ...synonyms.map((s) => normalizeText(s)),
    ]),
  ].filter((t) => t.length >= 2);
  const chunks = getIndexedChunksForSource(source.id);

  if (chunks.length > 0) {
    const scoredChunks = chunks
      .map((c) => {
        const lower = normalizeText(c.text);
        const hits = searchPool.filter((tok) => lower.includes(tok)).length;
        return { chunk: c, hits };
      })
      .filter((x) => x.hits > 0)
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 3);

    for (const sc of scoredChunks) {
      passages.push({
        page: sc.chunk.pageNumber,
        section: `Kutaa ${sc.chunk.sectionIndex}`,
        snippet: sc.chunk.text.slice(0, 360),
        citationLabel: `[${source.title}, Fuula ${sc.chunk.pageNumber}, Kutaa ${sc.chunk.sectionIndex}]`,
      });
    }
  }

  if (passages.length === 0 && (source.relevantText || source.holdingOrRule)) {
    const body = (source.relevantText || source.holdingOrRule).trim();
    const lines = body.split(/\n+/).filter((l) => l.trim().length > 10);
    const rankedLines = lines
      .map((l) => {
        const normLine = normalizeText(l);
        const tokenScore = tokens.filter((t) =>
          getTokenStems(t).some((st) => normLine.includes(st))
        ).length * 2;
        const synScore = searchPool.filter((tok) => normLine.includes(tok)).length;
        return { line: l, score: tokenScore + synScore };
      })
      .sort((a, b) => b.score - a.score);
    const hitLine = rankedLines[0]?.line || lines[0];
    if (hitLine) {
      passages.push({
        page: source.page ? parseInt(source.page, 10) || 1 : 1,
        section: "Kutaa 1",
        snippet: hitLine.slice(0, 360),
        citationLabel: `[${source.title}, Fuula ${source.page || 1}, Kutaa 1]`,
      });
    }
  }

  return passages;
}

let cachedStaticLocalCorpus: LegalSourceRecord[] | null = null;

function buildStaticLocalLegalCorpus(): LegalSourceRecord[] {
  if (cachedStaticLocalCorpus) return cachedStaticLocalCorpus;
  const staticCorpus: LegalSourceRecord[] = [];

  // 1. Legislation DB (Oromia & Federal)
  if (Array.isArray(OROMIA_AND_FEDERAL_LEGISLATION_DB)) {
    for (const leg of OROMIA_AND_FEDERAL_LEGISLATION_DB) {
      const title = leg.title.om || leg.title.en || leg.title.am || leg.number;
      const summary = leg.summary.om || leg.summary.en || leg.summary.am || "";
      const authority = leg.authority.om || leg.authority.en || leg.authority.am || "FDRE Legislative Body";
      const articlesList = (leg.fullTextArticles || []).map((a) => `Kwt. ${a.articleNumber}`);

      const fedMatch = FEDERAL_REFERENCE_INSTRUMENTS.find((f) => {
        const legStem = (leg.number || "").split("/")[0].replace(/[^\d]/g, "");
        const fedStem = f.canonicalNumber.split("/")[0].replace(/[^\d]/g, "");
        return Boolean(legStem && fedStem && legStem === fedStem);
      });
      const isRepealed = leg.status === "repealed" || fedMatch?.status === "repealed" || fedMatch?.status === "superseded";
      const procDisplay = fedMatch?.numberEC && !String(leg.number).includes(fedMatch.numberEC)
        ? `${leg.number} / E.C. ${fedMatch.numberEC}`
        : leg.number;

      staticCorpus.push({
        id: `local_leg_${leg.id}`,
        title,
        titleOm: leg.title.om,
        titleAm: leg.title.am,
        titleEn: leg.title.en,
        sourceType: leg.type === "cassation_decision" ? "cassation_decision" : leg.type === "regulation" ? "regulation" : leg.type === "directive" ? "directive" : "proclamation",
        category:
          leg.jurisdiction === "oromia"
            ? "Oromia Regional Laws and Regulations"
            : "Federal Laws and Proclamations",
        jurisdiction: leg.jurisdiction as "federal" | "oromia",
        issuingInstitution: authority,
        proclamationNumber: procDisplay,
        articleNumbers: articlesList,
        keywords: [
          ...(leg.tags || []),
          ...(fedMatch ? [fedMatch.canonicalNumber, fedMatch.numberEC || "", ...fedMatch.aliases] : []),
        ].filter(Boolean),
        effectiveDate: leg.yearGC ? `${leg.yearGC}-01-01` : undefined,
        issueDate: leg.yearGC ? String(leg.yearGC) : undefined,
        repealDate: isRepealed ? (leg.amendedBy || fedMatch?.repealedBy || "Repealed") : undefined,
        supersededBy: isRepealed ? (leg.amendedBy || fedMatch?.repealedBy) : undefined,
        amendmentStatus: isRepealed ? "repealed" : "published",
        status: isRepealed ? "REPEALED" : "VERIFIED",
        authorityTier: leg.type === "regulation" || leg.type === "directive" ? "statutory_secondary" : "statutory_primary",
        legalIssueSummary: summary,
        holdingOrRule: isRepealed && (leg.amendedBy || fedMatch?.repealedBy)
          ? `[REPEALED — Replaced by: ${leg.amendedBy || fedMatch?.repealedBy}] ${summary}`
          : summary,
        relevantText: [
          leg.summary.om,
          leg.summary.am,
          leg.summary.en,
          leg.keyPrinciples?.om,
          leg.keyPrinciples?.am,
          leg.keyPrinciples?.en,
          ...(leg.tags || []),
          ...(fedMatch ? [fedMatch.canonicalNumber, fedMatch.numberEC || "", ...fedMatch.aliases] : []),
          ...(leg.fullTextArticles || []).map(
            (a) => `[Kwt. ${a.articleNumber}] ${a.title || ""} ${a.content.om || ""} ${a.content.am || ""} ${a.content.en || ""}`
          ),
        ]
          .filter(Boolean)
          .join("\n\n"),
        searchTokens: [],
        isPublic: true,
        sourceAuthenticityConfirmed: true,
        officialSourceName: fedMatch?.officialSource || `Official Ethiopian Gazette / Labsii ${leg.number}`,
        verifiedBy: "SEERAAI Senior Legal Review Board",
      });
    }
  }

  // 2. Civil Procedure Code (SDFHH)
  if (Array.isArray(SDFHH_ARTICLES_DATABASE)) {
    for (const art of SDFHH_ARTICLES_DATABASE) {
      staticCorpus.push({
        id: `sdfhh_art_${art.number}`,
        title: `Seera Adeemsa Falmii Hariiroo Hawaasaa (SDFHH) — ${art.articleLabel}: ${art.titleOm}`,
        titleOm: `${art.articleLabel} - ${art.titleOm}`,
        titleAm: `${art.articleLabel} - ${art.titleAm || art.titleOm}`,
        titleEn: `Civil Procedure Code Art. ${art.number} - ${art.titleEn || art.titleOm}`,
        sourceType: "civil_code",
        category: "Civil Code and Civil Procedure Materials",
        jurisdiction: "federal",
        issuingInstitution: "Civil Procedure Code of Ethiopia (1965 Decree No. 52)",
        proclamationNumber: "Decree 52/1965 (SDFHH)",
        articleNumbers: [String(art.number), art.articleLabel],
        keywords: [art.bookTitleOm, art.chapterTitleOm || "", ...(art.crossReferences || [])].filter(Boolean),
        status: "VERIFIED",
        authorityTier: "statutory_primary",
        legalIssueSummary: art.summaryOm || art.titleOm,
        holdingOrRule: art.summaryOm || art.titleOm,
        relevantText: [
          `[${art.articleLabel}] ${art.titleOm} | ${art.titleAm || ""} | ${art.titleEn || ""}`,
          art.summaryOm,
          art.summaryAm,
          art.summaryEn,
          ...(art.keyRulesOm || []),
        ]
          .filter(Boolean)
          .join("\n"),
        searchTokens: [],
        isPublic: true,
        sourceAuthenticityConfirmed: true,
        officialSourceName: "Civil Procedure Code (SDFHH)",
        verifiedBy: "SEERAAI Codified Statute Index",
      });
    }
  }

  // 3. Curated Cassation Precedents DB
  if (Array.isArray(CASSATION_PRECEDENTS_DATA)) {
    for (const cas of CASSATION_PRECEDENTS_DATA) {
      const jur = cas.courtJurisdiction || "federal";
      const decisionNo = cas.fileNumber || cas.id;
      const title = `Galmee Lakk. ${decisionNo} (Jildii ${cas.volume}) - ${cas.legalIssue?.om || "Murtii Dhaddacha Ijibbaataa"}`;
      const summary = cas.legalIssue?.om || cas.legalIssue?.en || cas.legalIssue?.am || "";
      const principle = cas.bindingPrinciple?.om || cas.bindingPrinciple?.en || cas.bindingPrinciple?.am || summary;
      const courtNameStr =
        cas.courtName?.om ||
        (jur === "oromia"
          ? "Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa"
          : "Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa");

      const channel = (cas as any).channel || "seeraai_ethio";
      const explicitPostNo = (cas as any).postNumber;
      const postUrl =
        (cas as any).telegramUrl ||
        (explicitPostNo ? `https://t.me/${channel.replace("@", "")}/${explicitPostNo}` : undefined);

      staticCorpus.push({
        id: `local_cas_${cas.id}`,
        title,
        titleOm: cas.legalIssue?.om,
        titleAm: cas.legalIssue?.am,
        titleEn: cas.legalIssue?.en,
        sourceType: "cassation_decision",
        category:
          jur === "oromia"
            ? "Oromia Supreme Court Decisions"
            : "Federal Supreme Court Cassation Decisions",
        jurisdiction: jur,
        issuingInstitution: courtNameStr,
        courtName: courtNameStr,
        decisionNumber: String(decisionNo),
        volume: String(cas.volume || "18"),
        articleNumbers: cas.statutoryProvisions || [],
        keywords: [
          cas.category,
          cas.parties?.om || "",
          cas.parties?.am || "",
          cas.parties?.en || "",
          ...(cas.statutoryProvisions || []),
        ].filter(Boolean),
        status: "VERIFIED",
        authorityTier: jur === "federal" ? "binding_precedent" : "persuasive_authority",
        legalIssueSummary: summary,
        holdingOrRule: principle,
        relevantText: [
          `Qajeeltoo Dirqisiisaa: ${principle}`,
          cas.parties?.om || "",
          cas.parties?.am || "",
          cas.parties?.en || "",
          cas.legalIssue?.am || "",
          cas.bindingPrinciple?.am || "",
          cas.legalIssue?.en || "",
          cas.bindingPrinciple?.en || "",
          (cas.statutoryProvisions || []).join(", "),
          postUrl ? `Madda Telegram: @${channel.replace("@", "")} (${postUrl})` : "",
        ]
          .filter(Boolean)
          .join("\n"),
        searchTokens: [],
        isPublic: true,
        channelHandle: postUrl ? channel.replace("@", "") : undefined,
        telegramPostUrl: postUrl,
        sourceAuthenticityConfirmed: true,
        officialSourceName: `Dhaddacha Ijibbaataa Vol ${cas.volume}`,
        officialSourceUrl: postUrl,
        verifiedBy: "SEERAAI Cassation Review Board",
      });
    }
  }

  // 3b. Binding Statutory Interpretations DB
  if (Array.isArray(BINDING_STATUTORY_INTERPRETATIONS_DB)) {
    for (const interp of BINDING_STATUTORY_INTERPRETATIONS_DB) {
      const jur = interp.courtJurisdiction || "federal";
      const cleanFileNo = String(interp.fileNumber || interp.id).replace(/^Galmee\s*Lakk\.?\s*/i, "").trim();
      const courtNameStr =
        interp.courtName?.om ||
        (jur === "oromia"
          ? "Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa"
          : "Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa");
      const summary =
        interp.legalIssue?.om ||
        interp.legalIssue?.en ||
        interp.legalIssue?.am ||
        interp.statutoryProvisionInterpreted.om;
      const principle =
        interp.bindingInterpretationGiven.om ||
        interp.bindingInterpretationGiven.en ||
        interp.bindingInterpretationGiven.am;

      staticCorpus.push({
        id: `stat_interp_${interp.id}`,
        title: `Hiikkoo Seeraa Dirqisiisaa — ${interp.fileNumber} (Jildii ${interp.volume}) | ${interp.statutoryProvisionInterpreted.codeOrProclamation}`,
        titleOm: `${interp.statutoryProvisionInterpreted.om} (${interp.fileNumber})`,
        titleAm: `${interp.statutoryProvisionInterpreted.am} (${interp.fileNumber})`,
        titleEn: `${interp.statutoryProvisionInterpreted.en} (${interp.fileNumber})`,
        sourceType: "cassation_decision",
        category:
          jur === "oromia"
            ? "Oromia Supreme Court Decisions"
            : "Federal Supreme Court Cassation Decisions",
        jurisdiction: jur,
        issuingInstitution: courtNameStr,
        courtName: courtNameStr,
        decisionNumber: cleanFileNo,
        volume: String(interp.volume),
        dateGC: interp.yearGC ? String(interp.yearGC) : undefined,
        articleNumbers: interp.specificArticles || [],
        keywords: [
          interp.statutoryProvisionInterpreted.codeOrProclamation,
          interp.category,
          interp.parties?.om || "",
          interp.parties?.am || "",
          interp.parties?.en || "",
          ...(interp.specificArticles || []),
        ].filter(Boolean),
        status: "VERIFIED",
        authorityTier: jur === "federal" ? "binding_precedent" : "persuasive_authority",
        legalIssueSummary: summary,
        holdingOrRule: principle,
        relevantText: [
          interp.statutoryProvisionInterpreted.om,
          interp.statutoryProvisionInterpreted.am,
          interp.statutoryProvisionInterpreted.en,
          interp.bindingInterpretationGiven.om,
          interp.bindingInterpretationGiven.am,
          interp.bindingInterpretationGiven.en,
          interp.parties?.om || "",
          interp.parties?.am || "",
        ]
          .filter(Boolean)
          .join("\n"),
        searchTokens: [],
        isPublic: true,
        sourceAuthenticityConfirmed: true,
        officialSourceName: `Dhaddacha Ijibbaataa Vol ${interp.volume}`,
        verifiedBy: "SEERAAI Binding Interpretation Index",
      });
    }
  }

  // 3c. Federal Supreme Court Cassation Vol 1–25 Master Index (742 Decisions)
  if (Array.isArray(CASSATION_VOL_1_TO_25_DATA)) {
    for (const cat of CASSATION_VOL_1_TO_25_DATA) {
      if (!Array.isArray(cat.murtiilee)) continue;
      for (const m of cat.murtiilee) {
        const cleanFileNo = String(m.lakk_galmee || "").trim();
        if (!cleanFileNo || !m.qabxii_ijoo) continue;
        const issue = (m.qabxii_ijoo_om || m.qabxii_ijoo).trim();
        const citedArts = (m.seera_caqasame || "")
          .split(/[,፣;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 10);

        staticCorpus.push({
          id: `vol1_25_${cleanFileNo}_${m.fuula || 0}`,
          title: `Galmee Lakk. ${cleanFileNo} (${m.guyyaa_murtii || "Vol 1-25"}) - ${cat.categoryOm}`,
          titleOm: `${cat.categoryOm} — Galmee ${cleanFileNo}`,
          titleAm: `${cat.category} — መዝገብ ${cleanFileNo}`,
          titleEn: `${cat.categoryEn} — File ${cleanFileNo}`,
          sourceType: "cassation_decision",
          category: "Federal Supreme Court Cassation Decisions",
          jurisdiction: "federal",
          issuingInstitution: m.court || "Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa",
          courtName: m.court || "Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa",
          decisionNumber: cleanFileNo,
          volume: m.guyyaa_murtii || "Vol 1-25",
          page: m.fuula_jildii || String(m.fuula || ""),
          articleNumbers: citedArts,
          keywords: [
            cat.category,
            cat.categoryOm,
            cat.categoryEn,
            m.falmitoota || "",
            m.falmitoota_om || "",
            m.seera_caqasame || "",
          ].filter(Boolean),
          status: "VERIFIED",
          authorityTier: "binding_precedent",
          legalIssueSummary: issue,
          holdingOrRule: issue,
          relevantText: [
            `Galmee Lakk. ${cleanFileNo} (${m.guyyaa_murtii})`,
            m.falmitoota_om || m.falmitoota || "",
            m.qabxii_ijoo_om || "",
            m.qabxii_ijoo || "",
            m.seera_caqasame ? `Seera Caqasame: ${m.seera_caqasame}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          searchTokens: [],
          isPublic: true,
          sourceAuthenticityConfirmed: true,
          officialSourceName: `Federal Cassation Master Index Vol 1-25 (${m.guyyaa_murtii || ""})`,
          verifiedBy: "SEERAAI Vol 1-25 Cassation Index",
        });
      }
    }
  }

  // 3c-bis. Federal Supreme Court Cassation Vol 26 (80 Binding Decisions — Adoolessa 2016)
  if (Array.isArray(CASSATION_VOL_26_DATA)) {
    for (const cat of CASSATION_VOL_26_DATA) {
      if (!Array.isArray(cat.murtiilee)) continue;
      for (const m of cat.murtiilee) {
        const cleanFileNo = String(m.lakk_galmee || "").trim();
        if (!cleanFileNo || !(m.qabxii_ijoo_om || m.qabxii_ijoo)) continue;
        const issue = (m.qabxii_ijoo_om || m.qabxii_ijoo).trim();
        const citedArts = [m.seera_caqasame || "", m.seera_caqasame_am || ""]
          .join(", ")
          .split(/[,፣;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 14);

        staticCorpus.push({
          id: `vol26_${cleanFileNo.replace(/\s+/g, "_")}_${m.fuula || 0}`,
          title: `Galmee Lakk. ${cleanFileNo} (Jildii 26ffaa — ${m.guyyaa_murtii}) - ${cat.categoryOm}`,
          titleOm: `${cat.categoryOm} — Galmee ${cleanFileNo}`,
          titleAm: `${cat.category} — መዝገብ ${cleanFileNo}`,
          titleEn: `${cat.categoryEn} — File ${cleanFileNo}`,
          sourceType: "cassation_decision",
          category: "Federal Supreme Court Cassation Decisions",
          jurisdiction: "federal",
          issuingInstitution: m.court || "Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa",
          courtName: m.court || "Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa",
          decisionNumber: cleanFileNo,
          volume: "Jildii 26ffaa (ቅጽ 26)",
          page: String(m.fuula || ""),
          articleNumbers: citedArts,
          keywords: [
            cat.category,
            cat.categoryOm,
            cat.categoryEn,
            m.falmitoota || "",
            m.falmitoota_om || "",
            m.seera_caqasame || "",
            m.seera_caqasame_am || "",
          ].filter(Boolean),
          status: "VERIFIED",
          authorityTier: "binding_precedent",
          legalIssueSummary: issue,
          holdingOrRule: issue,
          relevantText: [
            `Galmee Lakk. ${cleanFileNo} (Jildii 26ffaa, Fuula ${m.fuula}, ${m.guyyaa_murtii})`,
            m.falmitoota_om || m.falmitoota || "",
            m.falmitoota && m.falmitoota !== m.falmitoota_om ? m.falmitoota : "",
            m.qabxii_ijoo_om || "",
            m.qabxii_ijoo && m.qabxii_ijoo !== m.qabxii_ijoo_om ? m.qabxii_ijoo : "",
            m.seera_caqasame ? `Seera Caqasame: ${m.seera_caqasame}` : "",
            m.seera_caqasame_am ? `የተጠቀሱ ሕጎች: ${m.seera_caqasame_am}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          searchTokens: [],
          isPublic: true,
          sourceAuthenticityConfirmed: true,
          officialSourceName: `Federal Supreme Court Cassation Vol. 26 (Adoolessa 2016, p. ${m.fuula})`,
          verifiedBy: "SEERAAI Vol 26 Cassation Index",
        });
      }
    }
  }

  // 3d. Compact Recent Precedents (Vol 29-31)
  if (Array.isArray(COMPACT_PRECEDENTS_DATA)) {
    for (const cp of COMPACT_PRECEDENTS_DATA) {
      staticCorpus.push({
        id: `compact_${cp.id}`,
        title: `Galmee Lakk. ${cp.caseNumber} (Jildii ${cp.volume}) - ${cp.titleOm}`,
        titleOm: cp.titleOm,
        titleAm: cp.titleAm,
        titleEn: cp.titleOm,
        sourceType: "cassation_decision",
        category: "Federal Supreme Court Cassation Decisions",
        jurisdiction: "federal",
        issuingInstitution: cp.court || "Federal Supreme Court Cassation Bench",
        courtName: cp.court || "Federal Supreme Court Cassation Bench",
        decisionNumber: String(cp.caseNumber),
        volume: String(cp.volume),
        dateGC: cp.yearGc ? String(cp.yearGc) : undefined,
        articleNumbers: cp.tags || [],
        keywords: [cp.category, ...(cp.tags || [])].filter(Boolean),
        status: "VERIFIED",
        authorityTier: "binding_precedent",
        legalIssueSummary: cp.legalIssueOm || cp.summaryOm,
        holdingOrRule: cp.holdingOm || cp.summaryOm,
        relevantText: [
          cp.titleOm,
          cp.titleAm,
          cp.summaryOm,
          cp.summaryAm,
          cp.legalIssueOm,
          cp.legalIssueAm,
          cp.holdingOm,
          cp.holdingAm,
        ]
          .filter(Boolean)
          .join("\n"),
        searchTokens: [],
        isPublic: true,
        sourceAuthenticityConfirmed: true,
        officialSourceName: `Dhaddacha Ijibbaataa Vol ${cp.volume}`,
        verifiedBy: "SEERAAI Cassation Review Board",
      });
    }
  }

  // 3e. Oromia Supreme Court Cassation Vol 7-11 (148 Binding Decisions under Labsii 216/2011 Kwt. 29(1))
  if (Array.isArray(OROMIA_CASSATION_VOL_7_TO_11)) {
    const mmwoFullTextMap = loadOromiaVol7To11FullTextMap();
    for (const rec of OROMIA_CASSATION_VOL_7_TO_11) {
      const sec = mmwoFullTextMap.get(rec.fileNumber);
      const bodyExcerpt = sec
        ? `${sec.murtiiText.slice(0, 9000)}\n${sec.ajajaText.slice(0, 2000)}`.trim()
        : "";
      const courtNameStr = "Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa";
      const title = `MMWO Dhaddacha Ijibbaataa Jildii ${rec.volume} — Galmee Lakk. ${rec.fileNumber} (${rec.partiesSummary})`;

      staticCorpus.push({
        id: rec.id,
        title,
        titleOm: `Galmee Lakk. ${rec.fileNumber} (MMWO Jildii ${rec.volume}): ${rec.legalIssueSummary.slice(0, 140)}`,
        titleAm: `መዝገብ ${rec.fileNumber} (MMWO ቅጽ ${rec.volume}): ${rec.legalIssueSummary.slice(0, 120)}`,
        titleEn: `Oromia Cassation Vol. ${rec.volume} File ${rec.fileNumber}: ${rec.legalIssueSummary.slice(0, 140)}`,
        sourceType: "cassation_decision",
        category: "Oromia Supreme Court Decisions",
        jurisdiction: "oromia",
        issuingInstitution: courtNameStr,
        courtName: courtNameStr,
        decisionNumber: rec.fileNumber,
        volume: String(rec.volume),
        page: rec.pdfPages,
        dateGC: String(rec.yearGC),
        articleNumbers: rec.statutoryProvisions || [],
        keywords: [
          rec.category,
          rec.tocCategoryRaw || "",
          rec.partiesSummary,
          ...(rec.judges || []),
          ...(rec.keywords || []),
          ...(rec.statutoryProvisions || []),
        ].filter(Boolean),
        status: "VERIFIED",
        authorityTier: "binding_precedent",
        legalIssueSummary: rec.legalIssueSummary,
        holdingOrRule: rec.holdingOrRule,
        relevantText: [
          `Galmee Lakk. ${rec.fileNumber} | MMWO Jildii ${rec.volume} (${rec.pdfPages}) | Guyyaa ${rec.decisionDate}`,
          `Falmitoota: ${rec.partiesSummary}`,
          `Qabxii Seeraa: ${rec.legalIssueSummary}`,
          `Qajeeltoo / Murtii: ${rec.holdingOrRule}`,
          rec.kutaa3OcrPrinciple ? `Baafata Hiikoo Seeraa (OCR): ${rec.kutaa3OcrPrinciple}` : "",
          rec.statutoryProvisions.length > 0 ? `Wabii Seeraa: ${rec.statutoryProvisions.join(", ")}` : "",
          bodyExcerpt,
        ]
          .filter(Boolean)
          .join("\n"),
        searchTokens: [],
        isPublic: true,
        sourceAuthenticityConfirmed: true,
        officialSourceName: `MMWO Murtiilee Barsiisoo Jildii ${rec.volume} (${rec.pdfPages})`,
        verifiedBy:
          rec.judges && rec.judges.length > 0
            ? `Abbootii Seeraa: ${rec.judges.join(", ")}`
            : "Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa",
      });
    }
  }

  // 4. Authentic Curated Telegram Archive (exclude synthetic template index entries)
  if (Array.isArray(MASTER_FILES)) {
    for (const file of MASTER_FILES) {
      if (file.isSyntheticTemplate) continue;
      const decisionNo = file.fileNumber;
      const channel = file.channelHandle || "seeraai_ethio";
      const postUrl = file.postUrl || (file.postNumber ? `https://t.me/${channel}/${file.postNumber}` : undefined);
      const title = `Galmee Lakk. ${decisionNo} (${file.volume}) - ${file.title?.om || "Murtii Dhaddacha Ijibbaataa"}`;
      const summary = file.summary?.om || file.summary?.en || "";
      const principle = file.principle?.om || file.principle?.en || summary;

      staticCorpus.push({
        id: `tg_archive_${file.id}`,
        title,
        titleOm: file.title?.om,
        titleAm: file.title?.om,
        titleEn: file.title?.en,
        sourceType: "cassation_decision",
        category: "Federal Supreme Court Cassation Decisions",
        jurisdiction: "federal",
        issuingInstitution: `Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa (${file.volume})`,
        courtName: "Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa",
        decisionNumber: String(decisionNo),
        volume: file.volume,
        articleNumbers: file.keyArticles?.om ? [file.keyArticles.om] : [],
        keywords: [file.category, file.keyArticles?.om || "", file.keyArticles?.en || ""].filter(Boolean),
        status: "VERIFIED",
        authorityTier: "binding_precedent",
        legalIssueSummary: summary,
        holdingOrRule: principle,
        relevantText: `Murtii Dhaddacha Ijibbaataa Galmee Lakk. ${decisionNo}:\n${summary}\nQajeeltoo Dirqisiisaa: ${principle}\n${file.title?.en || ""}\n${file.summary?.en || ""}${postUrl ? `\nMadda Telegram: @${channel} (${postUrl})` : ""}`,
        searchTokens: [],
        isPublic: true,
        channelHandle: channel,
        telegramPostUrl: postUrl,
        sourceAuthenticityConfirmed: true,
        officialSourceName: `Telegram Legal Archive (@${channel})`,
        officialSourceUrl: postUrl,
        verifiedBy: "SEERAAI Official Telegram Archive",
      });
    }
  }

  cachedStaticLocalCorpus = staticCorpus;
  return staticCorpus;
}

/**
 * Loads structured local repositories + uploaded/ingested cache into searchable LegalSourceRecord[].
 */
function gatherLocalLegalCorpus(
  requestedJurisdiction: LegalJurisdiction,
  includeTelegramArchive = true
): LegalSourceRecord[] {
  const corpus: LegalSourceRecord[] = [];

  // 0. Recently ingested & workflow sources (PDF, DOCX, OCR, Telegram Exports)
  const cachedIds = new Set<string>();
  for (const s of getLocalCachedLegalSources()) {
    corpus.push(s);
    cachedIds.add(s.id);
  }

  // 1..4 Indexed static verified datasets
  for (const src of buildStaticLocalLegalCorpus()) {
    if (src.id.startsWith("local_leg_") && cachedIds.has(src.id.replace(/^local_leg_/, ""))) continue;
    if (!includeTelegramArchive && src.id.startsWith("tg_archive_")) continue;
    if (!jurisdictionMatches(src.jurisdiction, requestedJurisdiction)) continue;
    corpus.push(src);
  }

  return corpus;
}

/**
 * Multi-factor word-grounded legal relevance & authority scorer (§6, §8).
 * Ranks and filters citations strictly by the words, stems, phrases, and
 * statutory/case identifiers in the user's question before applying scaled
 * authority modifiers.
 */
function evaluateCandidateRelevance(
  source: LegalSourceRecord,
  tokens: string[],
  queryInfo: QueryAnalysisTokens,
  analysis: LegalQuestionAnalysis,
  request: LegalSearchRequest
): {
  score: number;
  whyRelevant: string;
  matchedTerms: string[];
  matchedPhrases: string[];
  matchedPassages: MatchedPassage[];
} {
  const titleText = [source.title, source.titleOm, source.titleAm, source.titleEn].filter(Boolean).join(" ");
  const titleNorm = normalizeText(titleText);
  const bodyText = [source.legalIssueSummary, source.holdingOrRule, source.relevantText].filter(Boolean).join(" ");
  const bodyNorm = normalizeText(bodyText);
  const fullNorm = `${titleNorm} ${bodyNorm}`.trim();

  const reasons: string[] = [];
  const matchedTermsSet = new Set<string>();
  let matchScore = 0;

  // 1. Word- and stem-level evaluation across weighted fields
  const wordEval = scoreTextAgainstQuery(
    queryInfo,
    [
      { label: "title", text: titleText, weight: 7 },
      { label: "keywords", text: (source.keywords || []).join(" "), weight: 6 },
      { label: "summary", text: `${source.legalIssueSummary} ${source.holdingOrRule}`, weight: 4.5 },
      { label: "body", text: source.relevantText || "", weight: 3 },
    ],
    {
      candidateDecisionNumber: source.decisionNumber,
      candidateProclamationNumber: source.proclamationNumber,
      candidateArticleNumbers: source.articleNumbers,
    }
  );
  matchScore += wordEval.score;
  for (const mt of wordEval.matchedTerms) matchedTermsSet.add(mt);

  // 2. Explicit Case Number Match from request/analysis
  let exactCaseMatched = false;
  const requestedCases = [
    ...(request.caseNumber ? [request.caseNumber.trim()] : []),
    ...analysis.extractedCaseNumbers,
  ];
  for (const cNo of requestedCases) {
    if (cNo && source.decisionNumber && containsWholeIdentifier(normalizeText(source.decisionNumber), cNo)) {
      exactCaseMatched = true;
      if (!matchedTermsSet.has(cNo)) {
        matchScore += 35;
        matchedTermsSet.add(cNo);
      }
      reasons.push(`Cassation/Case File No. ${source.decisionNumber}`);
    }
  }

  // 3. Exact Proclamation Number Match (boundary-safe)
  let exactProcMatched = false;
  for (const pNo of analysis.extractedProclamationNumbers) {
    const normPNo = normalizeText(pNo);
    const baseNum = normPNo.split("/")[0];
    const procFieldNorm = source.proclamationNumber ? normalizeText(source.proclamationNumber) : "";
    const hasProcFieldMatch =
      procFieldNorm.length > 0 &&
      (containsWholeIdentifier(procFieldNorm, normPNo) ||
        (baseNum.length >= 2 && containsWholeIdentifier(procFieldNorm, baseNum)));
    const hasStatuteTitleMatch =
      source.sourceType !== "cassation_decision" &&
      baseNum.length >= 2 &&
      new RegExp(
        `(?:labsii|proclamation|proc|dambii|regulation|አዋጅ|ደንብ|lakk)\\s*[^\\d]{0,14}\\b${baseNum.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\\/\\d{4})?\\b`
      ).test(titleNorm);

    if (hasProcFieldMatch) {
      exactProcMatched = true;
      matchScore += 36;
      matchedTermsSet.add(pNo);
      reasons.push(`Proclamation/Statute No. ${pNo}`);
    } else if (hasStatuteTitleMatch) {
      exactProcMatched = true;
      matchScore += 26;
      matchedTermsSet.add(pNo);
      reasons.push(`Proclamation/Statute No. ${pNo}`);
    }
  }

  // 4. Exact Legal Article Match (boundary-safe — never matches "6" inside "62")
  const requestedArts = [
    ...(request.legalArticle ? [request.legalArticle.trim()] : []),
    ...analysis.extractedArticleNumbers,
  ];
  for (const art of requestedArts) {
    const cleanArt = normalizeText(art).replace(/^(kwt|keeyyata|keewwata|art|article)\s*/i, "");
    if (!cleanArt) continue;
    const escapedArt = cleanArt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const inArticleList = source.articleNumbers?.some(
      (a) =>
        containsWholeIdentifier(normalizeText(a), cleanArt) ||
        containsWholeIdentifier(normalizeText(a), `kwt ${cleanArt}`) ||
        containsWholeIdentifier(normalizeText(a), `art ${cleanArt}`)
    );
    const inContextualText = new RegExp(
      `(?:kwt|keeyyata|keewwata|art|article|አንቀጽ|አንቀፅ)[.\\s]*${escapedArt}(?:$|[^\\d])`
    ).test(fullNorm);
    if (inArticleList || inContextualText) {
      matchScore += 16;
      matchedTermsSet.add(`Kwt. ${cleanArt}`);
      reasons.push(`Article ${cleanArt}`);
    }
  }

  // 5. Semantic Concept & Trilingual Synonym Overlap (§5 + §6) — fixed dead-zone!
  const { detectedConcepts: srcConcepts } = expandLegalSynonymsAndConcepts(fullNorm);
  const sharedConcepts = analysis.detectedConcepts.filter((c) => srcConcepts.includes(c));
  if (sharedConcepts.length > 0) {
    matchScore += Math.min(20, sharedConcepts.length * 8);
    reasons.push(`Legal concept (${sharedConcepts.join(", ")})`);
  }

  const synNorms = [
    ...new Set(
      analysis.expandedSynonyms
        .map((s) => normalizeText(s))
        .filter((s) => s.length >= 3)
    ),
  ];
  let synHits = 0;
  for (const syn of synNorms) {
    if (syn.includes(" ")) {
      if (fullNorm.includes(syn)) synHits++;
    } else if (containsWholeIdentifier(fullNorm, syn)) {
      synHits++;
    }
  }
  if (synHits > 0) {
    matchScore += Math.min(14, synHits * 2.5);
    if (wordEval.substantiveHitCount === 0) {
      reasons.push("Trilingual legal synonym match");
    }
  }

  if (request.keyword && fullNorm.includes(normalizeText(request.keyword))) {
    matchScore += 10;
    matchedTermsSet.add(request.keyword);
    reasons.push(`Explicit keyword "${request.keyword}"`);
  }

  // Strict Anti-Noise & Missing-Source Relevance Gate:
  // 1) Must have positive relevance from words, concepts, or explicit identifiers
  if (matchScore <= 0) {
    return { score: 0, whyRelevant: "", matchedTerms: [], matchedPhrases: [], matchedPassages: [] };
  }

  // 2) If user specified a specific Proclamation or 5+ digit Case No. that did NOT match
  //    this candidate, reject weak/tangential matches so non-existent laws trigger INSUFFICIENT_SOURCES.
  if (
    analysis.extractedProclamationNumbers.length > 0 &&
    !exactProcMatched &&
    (sharedConcepts.length === 0 || wordEval.substantiveHitCount < 3)
  ) {
    return { score: 0, whyRelevant: "", matchedTerms: [], matchedPhrases: [], matchedPassages: [] };
  }
  if (
    analysis.extractedCaseNumbers.length > 0 &&
    !exactCaseMatched &&
    wordEval.substantiveHitCount < 2 &&
    sharedConcepts.length === 0
  ) {
    return { score: 0, whyRelevant: "", matchedTerms: [], matchedPhrases: [], matchedPassages: [] };
  }

  // 3) If user entered substantive words, require real word/stem/concept evidence (never rank pure boilerplate)
  if (
    queryInfo.substantiveTokens.length >= 1 &&
    wordEval.exactIdHits === 0 &&
    wordEval.substantiveHitCount === 0 &&
    sharedConcepts.length === 0 &&
    synHits < 2
  ) {
    return { score: 0, whyRelevant: "", matchedTerms: [], matchedPhrases: [], matchedPassages: [] };
  }

  // 4) On long full-text judgments (such as complete MMWO Vol 7-11 rulings), require either
  //    an exact statutory/file hit, >= 2 substantive word hits, >= 2 synonym hits, or shared domain concept + >= 1 substantive hit.
  if (
    source.id.startsWith("mmwo_") &&
    wordEval.exactIdHits === 0 &&
    queryInfo.substantiveTokens.length >= 2 &&
    wordEval.substantiveHitCount < 2 &&
    synHits < 2 &&
    !(sharedConcepts.length > 0 && wordEval.substantiveHitCount >= 1)
  ) {
    return { score: 0, whyRelevant: "", matchedTerms: [], matchedPhrases: [], matchedPassages: [] };
  }

  // 6. Stage B Authority, Court Level & Verification Modifiers (§8)
  //    Crucial: scale authority bonuses by actual question-word relevance so an off-topic
  //    binding Cassation case NEVER outranks a directly matching statute or precedent!
  const tier = resolveAuthorityTier(source);
  const relevanceScale = Math.min(1, matchScore / 14);
  const rawAuthorityBonus =
    authorityRankWeight(tier) +
    courtHierarchyWeight(source) +
    (source.structuredExtraction?.holdingAndFinalOrder || source.relevantText ? 3 : 0) +
    (source.status === "VERIFIED" && source.sourceAuthenticityConfirmed ? 5 : -2);
  const scaledAuthorityBonus = rawAuthorityBonus * relevanceScale;

  // Prefer active statutes over repealed laws unless user explicitly asked for the repealed number
  const repealPenalty = source.repealDate && !exactProcMatched ? -10 : 0;

  // Domain mismatch dampening & tort alignment: when query is a tort wrongful-death/maintenance claim
  // (beenyaa du'aa / qallaba) without expropriation, lease, or inheritance indicators, prevent expropriation,
  // investment-land cancellation, urban lease, or estate-partition records from outranking tort/maintenance authorities.
  let tortAlignmentBoost = 0;
  const qNorm = normalizeText(analysis.originalQuestion || "");
  const isTortDeathMaintenanceQuery =
    analysis.detectedConcepts.includes("tort_extra_contractual_liability") &&
    /(beenyaa\s+du|qallaba|wrongful\s+death|death\s+compensation|dependents\s+maintenance|የሞት\s*ካሳ|በልጅ\s*ቀለብ)/.test(qNorm);
  if (isTortDeathMaintenanceQuery) {
    const queryMentionsExpropriation = /(gadhiisiis|faayidaa\s+ummataa|misooma|invastimant|kiraa\s+lafa|lease|expropriat|1161|455|472|242\/2014)/.test(qNorm);
    const queryMentionsInheritance = /(dhaala|dhaalt|dhaamoo|ውርስ|ወራሽ|inherit|succession)/.test(qNorm);
    const isExpropriationOrLeaseRecord =
      !queryMentionsExpropriation &&
      /(1161\/2011|1161\/2019|472\/2012|472\/2020|242\/2014|05\/2015|expropriat|gadhiisiis|faayidaa uummaataa|faayidaa ummataa|lafa misooma|lafa invastimant|kiraa lafa magaal|lease adjustment|ልማት|መነሳት)/.test(
        `${titleNorm} ${normalizeText(source.proclamationNumber || "")}`
      );
    const isInheritancePartitionRecord =
      !queryMentionsInheritance &&
      srcConcepts.includes("inheritance_succession") &&
      !srcConcepts.includes("tort_extra_contractual_liability");
    if (isExpropriationOrLeaseRecord || isInheritancePartitionRecord) {
      return { score: 0, whyRelevant: "", matchedTerms: [], matchedPhrases: [], matchedPassages: [] };
    }
    if (
      srcConcepts.includes("tort_extra_contractual_liability") ||
      /(2091|2092|2095|2140|2141|799\/2005|በልጅ ቀለብ|የጉዳት ካሳ|ካሣ|ቀለብ)/.test(fullNorm)
    ) {
      tortAlignmentBoost = 28;
      reasons.push("Tort/Maintenance compensation alignment");
    }
  }

  const totalScore = Number(Math.max(0.5, matchScore + scaledAuthorityBonus + repealPenalty + tortAlignmentBoost).toFixed(2));
  const matchedTerms = [...matchedTermsSet].slice(0, 10);

  if (matchedTerms.length > 0) {
    reasons.unshift(`Matched query terms: ${matchedTerms.slice(0, 6).join(", ")}`);
  }
  if (wordEval.matchedPhrases.length > 0) {
    reasons.push(`Matched phrases: "${wordEval.matchedPhrases.slice(0, 2).join('", "')}"`);
  }
  if (tier === "binding_precedent") reasons.push("Binding Cassation authority");
  if (source.repealDate) reasons.push(`Status note: Superseded/Repealed (${source.repealDate})`);
  if (source.status !== "VERIFIED") reasons.push("Status: UNVERIFIED (requires human legal confirmation)");

  const matchedPassages = buildMatchedPassages(source, tokens, analysis.expandedSynonyms);

  return {
    score: totalScore,
    whyRelevant: reasons.join(" · "),
    matchedTerms,
    matchedPhrases: wordEval.matchedPhrases,
    matchedPassages,
  };
}

/**
 * Searches for contrary authorities, exceptions, or limiting interpretations (§6).
 */
function findContraryAuthorities(
  corpus: LegalSourceRecord[],
  primaryIds: Set<string>,
  analysis: LegalQuestionAnalysis,
  callerInstitutionId?: string
): RetrievedLegalSource[] {
  const contraryMarkers = [
    "except", "unless", "however", "provided that", "time bar", "limitation",
    "burden", "inadmissible", "null and void", "distinguish", "overrule",
    "malee", "yoo ta'e malee", "darbiinsa yeroo", "haquu", "mormii", "faallaa",
    "ካልሆነ በስተቀር", "ይርጋ", "ተቃራኒ", "ልዩ ሁኔታ", "ውድቅ",
  ];

  const found: RetrievedLegalSource[] = [];
  for (const src of corpus) {
    if (primaryIds.has(src.id)) continue;
    if (!isTenantAccessible(src, callerInstitutionId)) continue;
    if (!isUsableSource(src, false)) continue;

    const fullText = normalizeText(`${src.title} ${src.legalIssueSummary} ${src.holdingOrRule} ${src.relevantText || ""}`);
    const { detectedConcepts } = expandLegalSynonymsAndConcepts(fullText);
    const sameDomain =
      analysis.detectedConcepts.length === 0 ||
      detectedConcepts.some((c) => analysis.detectedConcepts.includes(c));
    if (!sameDomain) continue;

    const hitMarkers = contraryMarkers.filter((m) => fullText.includes(m));
    if (hitMarkers.length >= 1) {
      found.push({
        ...src,
        score: hitMarkers.length * 4 + authorityRankWeight(resolveAuthorityTier(src)),
        authorityTier: resolveAuthorityTier(src),
        isContraryAuthority: true,
        whyRelevant: `Potential exception / contrary limitation or distinguishing rule (${hitMarkers.slice(0, 3).join(", ")})`,
        matchedPassages: buildMatchedPassages(src, [], analysis.expandedSynonyms),
      });
    }
  }

  return found.sort((a, b) => b.score - a.score).slice(0, 3);
}

/**
 * Builds structured Cassation Precedent Comparison (§7) for verified & candidate decisions.
 */
export function buildCassationComparisons(
  results: RetrievedLegalSource[],
  contrary: RetrievedLegalSource[],
  analysis: LegalQuestionAnalysis
): CassationComparison[] {
  const cassationSources = results.filter((r) => r.sourceType === "cassation_decision").slice(0, 4);
  return cassationSources.map((src) => {
    const similarFacts: string[] = [];
    const differentFacts: string[] = [];

    if (analysis.detectedConcepts.length > 0) {
      similarFacts.push(`Shared legal domain: ${analysis.subjectDomain} (${analysis.detectedConcepts.join(", ")})`);
    }
    if (analysis.extractedArticleNumbers.length > 0 && src.articleNumbers?.length) {
      similarFacts.push(`Interprets overlapping provision(s): ${src.articleNumbers.join(", ")}`);
    }
    if (analysis.suppliedFacts.length > 0) {
      similarFacts.push(`Requires comparison against user-supplied facts (${analysis.suppliedFacts.length} element(s))`);
    } else {
      differentFacts.push("User did not supply complete evidentiary timeline or document record for one-to-one fact matching.");
    }

    if (src.jurisdiction !== analysis.jurisdiction && analysis.jurisdiction !== "both") {
      differentFacts.push(`Decision jurisdictional origin (${src.jurisdiction}) vs requested jurisdiction (${analysis.jurisdiction}).`);
    }
    if (analysis.missingFacts.length > 0) {
      differentFacts.push(`Missing case facts could alter outcome: ${analysis.missingFacts[0]}`);
    }

    const ruleApplies: CassationComparison["ruleApplies"] =
      src.status !== "VERIFIED"
        ? "UNCERTAIN"
        : differentFacts.length > similarFacts.length
          ? "DISTINGUISHABLE"
          : "APPLIES";

    const contraryHit = contrary.find((c) => c.id !== src.id);
    return {
      sourceId: src.id,
      caseNumber: src.decisionNumber || src.id,
      volume: src.volume,
      page: src.page || (src.matchedPassages?.[0]?.page ? String(src.matchedPassages[0].page) : undefined),
      decisionDate: src.dateGC || src.effectiveDate || src.issueDate,
      court: src.courtName || src.issuingInstitution,
      legalIssue: src.legalIssueSummary,
      whyRelevant: src.whyRelevant || "Addresses analogous legal issue and statutory provision.",
      similarFacts,
      differentFacts,
      ruleApplies,
      contraryApproachNotes: contraryHit
        ? `Compare with ${contraryHit.decisionNumber ? `Galmee ${contraryHit.decisionNumber}` : contraryHit.title}: ${contraryHit.legalIssueSummary.slice(0, 140)}`
        : undefined,
      verificationStatus: src.status,
      sourceDocumentAndPage: `[${src.title}, Fuula ${src.page || src.matchedPassages?.[0]?.page || 1}]`,
      channelHandle: src.channelHandle,
      telegramPostUrl: src.telegramPostUrl,
    };
  });
}

export async function retrieveLegalSources(
  db: Firestore | null,
  question: string,
  requestedJurisdiction: LegalJurisdiction,
  maxSources = 12,
  options?: {
    mode?: "fast" | "deep";
    callerInstitutionId?: string;
    includeUnverified?: boolean;
  }
): Promise<RetrievedLegalSource[]> {
  const results = await searchLegalSources(db, {
    query: question,
    jurisdiction: requestedJurisdiction,
    maxResults: maxSources,
    mode: options?.mode,
    callerInstitutionId: options?.callerInstitutionId,
    verificationFilter: options?.includeUnverified ? "all" : "verified",
  });
  return results.results;
}

export async function searchLegalSources(
  db: Firestore | null,
  request: LegalSearchRequest
): Promise<LegalSearchResponse> {
  const startedAt = Date.now();
  const requestId = randomUUID();
  const indexVersion = getIndexVersion();
  const mode = request.mode || "deep";
  const allowUnverified = request.verificationFilter === "all" || request.verificationFilter === "unverified";

  const cacheKey = JSON.stringify({
    q: request.query,
    j: request.jurisdiction,
    c: request.category,
    cn: request.caseNumber,
    art: request.legalArticle,
    ct: request.court,
    kw: request.keyword,
    vf: request.verificationFilter,
    m: mode,
    lg: Boolean(request.liveGrounding),
    inst: request.callerInstitutionId || "public",
    iv: indexVersion,
  });

  if (!request.liveGrounding) {
    const cached = queryCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        ...cached.response,
        requestId,
        latencyMs: Date.now() - startedAt,
      };
    }
  }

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
    return { ok: true, results: [], totalCount: 0, requestId, indexVersion, latencyMs: 0 };
  }

  const analysis = analyzeLegalQuestion({
    question: combinedQuery,
    jurisdiction: request.jurisdiction || "both",
  });
  const queryInfo = analyzeQueryTokens(combinedQuery);
  const tokens = extractTokens(combinedQuery);
  const querySearchTokens = [
    ...new Set([
      ...tokens,
      ...analysis.expandedSynonyms.map((s) => normalizeText(s)).slice(0, 10),
    ]),
  ].slice(0, 10);

  let candidates: LegalSourceRecord[] = [];

  try {
    // Stage A.1: Firestore retrieval (if admin SDK active)
    if (db) {
      try {
        const collections = [LAW_COLLECTION, CASSATION_COLLECTION];
        if (request.includeTelegramArchive !== false) {
          collections.push(TELEGRAM_COLLECTION);
        }

        const snapshots = await Promise.all(
          collections.map((col) => {
            let q: any = db.collection(col);
            if (!allowUnverified && col !== TELEGRAM_COLLECTION) {
              q = q.where("status", "==", "VERIFIED");
            }
            if (querySearchTokens.length > 0 && col !== TELEGRAM_COLLECTION) {
              q = q.where("searchTokens", "array-contains-any", querySearchTokens);
            }
            return q.limit(MAX_RESULTS_PER_COLLECTION).get();
          })
        );

        for (const snap of snapshots) {
          for (const d of snap.docs) {
            const data = d.data() as LegalSourceRecord;
            candidates.push({ ...data, id: d.id });
          }
        }

        if (allowUnverified) {
          const qnaSnap = await db.collection(QNA_COLLECTION).limit(10).get();
          for (const d of qnaSnap.docs) {
            const qd = d.data() as any;
            if (qd.question && qd.answer) {
              candidates.push({
                id: `qna_${d.id}`,
                title: String(qd.question).slice(0, 120),
                sourceType: "other",
                category: "Other verified legal materials",
                jurisdiction: "federal",
                issuingInstitution: "SEERAAI Legal Q&A Repository",
                status: qd.isVerifiedByExpert ? "VERIFIED" : "UNVERIFIED",
                authorityTier: qd.isVerifiedByExpert ? "commentary" : "user_discussion",
                legalIssueSummary: String(qd.question),
                holdingOrRule: typeof qd.answer === "string" ? qd.answer : String(qd.answer?.om || qd.answer?.en || ""),
                searchTokens: [],
                isPublic: true,
                sourceAuthenticityConfirmed: Boolean(qd.isVerifiedByExpert),
              });
            }
          }
        }
      } catch (dbErr) {
        console.warn("[searchLegalSources] Firestore query unavailable, continuing with local & ingested index:", dbErr instanceof Error ? dbErr.message : dbErr);
      }
    }

    // Stage A.2: Local + Ingested Docs + Telegram Master Archive
    const localCorpus = gatherLocalLegalCorpus(
      request.jurisdiction || "both",
      request.includeTelegramArchive !== false
    );
    candidates = [...candidates, ...localCorpus];

    // Stage A.3 + Stage B: Filtering, Relevance Scoring & Authority Ranking
    const unique = new Map<string, RetrievedLegalSource>();
    for (const source of candidates) {
      if (!isTenantAccessible(source, request.callerInstitutionId)) continue;
      if (!isUsableSource(source, allowUnverified)) continue;

      if (request.verificationFilter === "verified" && source.status !== "VERIFIED" && source.status !== "AMENDED") continue;
      if (request.verificationFilter === "unverified" && (source.status === "VERIFIED" || source.status === "AMENDED")) continue;

      if (request.jurisdiction && !jurisdictionMatches(source.jurisdiction, request.jurisdiction)) continue;

      if (request.languages && request.languages.length > 0) {
        const hasLang = request.languages.some(
          (lang) =>
            source.language === lang ||
            (lang === "om" && source.titleOm) ||
            (lang === "am" && source.titleAm) ||
            (lang === "en" && source.titleEn) ||
            !source.language
        );
        if (!hasLang) continue;
      }

      if (request.sourceTypes && request.sourceTypes.length > 0) {
        if (!request.sourceTypes.includes(source.sourceType)) continue;
      }

      if (request.category && source.category !== request.category) {
        continue;
      }

      if (request.court?.trim()) {
        const cNorm = normalizeText(request.court);
        const srcCourt = normalizeText(`${source.courtName || ""} ${source.issuingInstitution}`);
        if (!srcCourt.includes(cNorm)) continue;
      }

      if (request.caseNumber?.trim()) {
        const cn = normalizeText(request.caseNumber);
        const srcNo = normalizeText(`${source.decisionNumber || ""} ${source.proclamationNumber || ""} ${source.title}`);
        if (!srcNo.includes(cn)) continue;
      }

      if (request.legalArticle?.trim()) {
        const art = normalizeText(request.legalArticle).replace(/^(kwt|keeyyata|keewwata|art|article)\s*/i, "");
        const srcText = normalizeText(`${(source.articleNumbers || []).join(" ")} ${source.relevantText || ""} ${source.title}`);
        if (!containsWholeIdentifier(srcText, art)) continue;
      }

      if (request.dateRange) {
        const docDate = source.effectiveDate || source.dateGC || source.issueDate;
        if (docDate) {
          if (request.dateRange.start && docDate < request.dateRange.start) continue;
          if (request.dateRange.end && docDate > request.dateRange.end) continue;
        }
      }

      if (request.topics && request.topics.length > 0) {
        const searchable = normalizeText(
          [source.title, source.legalIssueSummary, source.holdingOrRule, ...(source.keywords || [])].join(" ")
        );
        const hasTopic = request.topics.some((t) => searchable.includes(normalizeText(t)));
        if (!hasTopic) continue;
      }

      const evaluated = evaluateCandidateRelevance(source, tokens, queryInfo, analysis, request);
      if (evaluated.score <= 0) continue;

      const existing = unique.get(source.id);
      if (!existing || evaluated.score > existing.score) {
        unique.set(source.id, {
          ...source,
          authorityTier: resolveAuthorityTier(source),
          score: evaluated.score,
          whyRelevant: evaluated.whyRelevant,
          matchedTerms: evaluated.matchedTerms,
          matchedPhrases: evaluated.matchedPhrases,
          matchedPassages: evaluated.matchedPassages,
        });
      }
    }

    const limit = request.maxResults || (mode === "fast" ? 8 : 20);
    const sortedCandidates = [...unique.values()].sort((a, b) => b.score - a.score);
    const ranked: RetrievedLegalSource[] = [];
    const seenDecisionNos = new Set<string>();
    const seenTitleKeys = new Set<string>();

    for (const item of sortedCandidates) {
      const decKey = item.decisionNumber ? normalizeText(item.decisionNumber) : "";
      const titleKey = normalizeText(
        item.title
          .replace(/\s*\((?:Telegram\s+)?Post\s*#\d+[^)]*\)/gi, "")
          .replace(/^Galmee Lakk\.\s*\S+\s*(?:\([^)]*\))?\s*-\s*/i, "")
      );
      if (decKey && seenDecisionNos.has(decKey)) continue;
      if (titleKey && seenTitleKeys.has(titleKey)) continue;
      if (decKey) seenDecisionNos.add(decKey);
      if (titleKey) seenTitleKeys.add(titleKey);
      ranked.push(item);
      if (ranked.length >= limit) break;
    }

    const primaryIds = new Set(ranked.map((r) => r.id));
    const contraryAuthorities =
      mode === "deep" && ranked.length > 0
        ? findContraryAuthorities(candidates, primaryIds, analysis, request.callerInstitutionId)
        : [];

    const cassationComparisons =
      mode === "deep" && ranked.length > 0
        ? buildCassationComparisons(ranked, contraryAuthorities, analysis)
        : [];

    const response: LegalSearchResponse = {
      ok: true,
      results: ranked,
      contraryAuthorities,
      questionAnalysis: analysis,
      cassationComparisons,
      totalCount: unique.size,
      latencyMs: Date.now() - startedAt,
      indexVersion,
      requestId,
    };

    if (!request.liveGrounding) {
      queryCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        response,
      });
    }

    return response;
  } catch (err) {
    console.error("[searchLegalSources] error:", err);
    return {
      ok: false,
      results: [],
      totalCount: 0,
      latencyMs: Date.now() - startedAt,
      indexVersion,
      requestId,
    };
  }
}
