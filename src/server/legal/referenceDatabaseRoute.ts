import { Router, Request, Response } from "express";
import { getSafeAdminFirestore } from "../firebase-admin-config";
import {
  FEDERAL_REFERENCE_INSTRUMENTS,
  findFederalInstrumentByNumber,
  searchFederalReferenceInstruments,
  verifyLegalTextCitations,
  type FederalDomain,
  type FederalInstrumentType,
} from "../../shared/federalReferenceDatabase";
import { OROMIA_AND_FEDERAL_LEGISLATION_DB } from "../../data/legislationDatabase";
import { SDFHH_ARTICLES_DATABASE } from "../../data/sdfhhCodeDatabase";
import { FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY } from "../../shared/foundationalLegalGlossary";
import {
  getKnownCassationFileNumbersSet,
  searchUnifiedCaseLaw,
} from "../../shared/knownCassationFiles";

const router = Router();

type SearchScope = "all" | "statutes" | "articles" | "case_law" | "terminology";

function parseScope(raw: unknown): SearchScope {
  if (
    raw === "statutes" ||
    raw === "articles" ||
    raw === "case_law" ||
    raw === "terminology"
  ) {
    return raw;
  }
  return "all";
}

function parseJurisdiction(raw: unknown): "all" | "federal" | "oromia" {
  if (raw === "federal" || raw === "oromia") return raw;
  return "all";
}

function parseStatus(raw: unknown): "all" | "active" | "repealed" {
  if (raw === "active" || raw === "repealed") return raw;
  return "all";
}

async function handleUnifiedSearch(req: Request, res: Response) {
  try {
    const src = req.method === "POST" ? req.body || {} : req.query || {};
    const q = typeof src.q === "string" ? src.q.trim() : typeof src.query === "string" ? src.query.trim() : "";
    const scope = parseScope(src.scope);
    const jurisdiction = parseJurisdiction(src.jurisdiction);
    const status = parseStatus(src.status);
    const domain =
      typeof src.domain === "string" && src.domain.trim()
        ? (src.domain.trim() as FederalDomain | "all")
        : "all";
    const instrumentType =
      typeof src.instrumentType === "string" && src.instrumentType.trim()
        ? (src.instrumentType.trim() as FederalInstrumentType | "all")
        : "all";
    const rawLimit = Number(src.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(80, Math.floor(rawLimit)) : 40;

    // 1. Statutes & Verified Articles from authoritative Federal Reference DB
    const includeStatutes = scope === "all" || scope === "statutes" || scope === "articles";
    const federalHits = includeStatutes
      ? searchFederalReferenceInstruments({
          query: q,
          jurisdiction,
          domain,
          instrumentType,
          status,
          limit,
        })
      : [];

    const seenProcKeys = new Set(
      federalHits.map((h) => h.instrument.canonicalNumber.split("/")[0].trim().toLowerCase())
    );

    // Merge Oromia regional & supplemental enactments from OROMIA_AND_FEDERAL_LEGISLATION_DB
    const supplementalStatutes: typeof federalHits = [];
    if (includeStatutes && Array.isArray(OROMIA_AND_FEDERAL_LEGISLATION_DB)) {
      const qLower = q.toLowerCase();
      for (const leg of OROMIA_AND_FEDERAL_LEGISLATION_DB) {
        const stem = (leg.number || "").split("/")[0].replace(/[^\d]/g, "").toLowerCase();
        if (stem && seenProcKeys.has(stem)) continue;
        if (jurisdiction !== "all" && leg.jurisdiction !== jurisdiction) continue;
        const isRepealed = leg.status === "repealed";
        if (status === "active" && isRepealed) continue;
        if (status === "repealed" && !isRepealed) continue;

        const bag = `${leg.number} ${leg.title?.om || ""} ${leg.title?.am || ""} ${leg.title?.en || ""} ${leg.summary?.om || ""} ${leg.summary?.am || ""} ${leg.summary?.en || ""} ${(leg.tags || []).join(" ")}`.toLowerCase();
        if (qLower && !bag.includes(qLower)) {
          const toks = qLower.split(/[\s,;()]+/).filter((t: string) => t.length >= 2);
          if (toks.length === 0 || !toks.some((t: string) => bag.includes(t))) continue;
        }

        const matchedArticles = (leg.fullTextArticles || [])
          .filter((a) => {
            if (!qLower) return true;
            const ab = `${a.articleNumber} ${a.title || ""} ${a.content?.om || ""} ${a.content?.am || ""} ${a.content?.en || ""}`.toLowerCase();
            return ab.includes(qLower) || qLower.split(/\s+/).some((t: string) => t.length >= 2 && ab.includes(t));
          })
          .slice(0, 4)
          .map((a) => ({
            articleNumber: String(a.articleNumber),
            label: {
              om: `Keewwata ${a.articleNumber}`,
              am: `አንቀጽ ${a.articleNumber}`,
              en: `Article ${a.articleNumber}`,
            },
            title: {
              om: a.title || `Keewwata ${a.articleNumber}`,
              am: a.title || `አንቀጽ ${a.articleNumber}`,
              en: a.title || `Article ${a.articleNumber}`,
            },
            ruleSummary: {
              om: a.content?.om || a.content?.en || "",
              am: a.content?.am || a.content?.om || "",
              en: a.content?.en || a.content?.om || "",
            },
          }));

        supplementalStatutes.push({
          instrument: {
            id: leg.id,
            instrumentType:
              leg.type === "regulation"
                ? "regulation"
                : leg.type === "directive"
                  ? "directive"
                  : "proclamation",
            jurisdiction: leg.jurisdiction === "oromia" ? "oromia" : "federal",
            canonicalNumber: leg.number,
            numberEC: leg.yearEC ? `${leg.number.split("/")[0]}/${leg.yearEC}` : undefined,
            aliases: [leg.number],
            yearGC: leg.yearGC || 0,
            yearEC: leg.yearEC || 0,
            domain:
              leg.category === "criminal"
                ? "criminal"
                : leg.category === "family"
                  ? "family"
                  : leg.category === "labor"
                    ? "labor"
                    : leg.category === "property_land"
                      ? "land_property"
                      : leg.category === "commercial_tax"
                        ? "commercial"
                        : leg.category === "procedure_evidence"
                          ? "civil_procedure"
                          : leg.category === "constitutional_admin"
                            ? "constitutional"
                            : "civil",
            status: isRepealed ? "repealed" : "active",
            repealedBy: leg.amendedBy,
            issuingBody: {
              om: leg.authority?.om || "Qaama Seera Baasaa",
              am: leg.authority?.am || leg.authority?.om || "ሕግ አውጪ አካል",
              en: leg.authority?.en || leg.authority?.om || "Legislative Authority",
            },
            officialSource:
              leg.jurisdiction === "oromia"
                ? "Megeleta Oromia / Oromia Regional Law"
                : "Federal Negarit Gazette",
            title: {
              om: leg.title?.om || leg.number,
              am: leg.title?.am || leg.title?.om || leg.number,
              en: leg.title?.en || leg.title?.om || leg.number,
            },
            summary: {
              om: leg.summary?.om || "",
              am: leg.summary?.am || leg.summary?.om || "",
              en: leg.summary?.en || leg.summary?.om || "",
            },
            keywords: leg.tags || [],
            verifiedArticles: matchedArticles,
          },
          matchedArticles,
          score: qLower && (leg.number || "").toLowerCase().includes(qLower) ? 35 : 8,
        });
      }
    }

    const statutes = [...federalHits, ...supplementalStatutes]
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    // 2. Standalone Article Hits (SDFHH + Federal Verified Articles)
    const articleHits: Array<{
      id: string;
      instrumentId: string;
      canonicalNumber: string;
      instrumentTitle: { om: string; am: string; en: string };
      jurisdiction: "federal" | "oromia";
      articleNumber: string;
      label: { om: string; am: string; en: string };
      title: { om: string; am: string; en: string };
      ruleSummary: { om: string; am: string; en: string };
      status: string;
      linkedCassationFiles?: string[];
      score: number;
    }> = [];

    if (scope === "all" || scope === "articles") {
      const qLower = q.toLowerCase();
      for (const hit of statutes) {
        const list = qLower ? hit.matchedArticles : hit.instrument.verifiedArticles.slice(0, 3);
        for (const art of list) {
          articleHits.push({
            id: `${hit.instrument.id}_art_${art.articleNumber}`,
            instrumentId: hit.instrument.id,
            canonicalNumber: hit.instrument.canonicalNumber,
            instrumentTitle: hit.instrument.title,
            jurisdiction: hit.instrument.jurisdiction,
            articleNumber: art.articleNumber,
            label: art.label,
            title: art.title,
            ruleSummary: art.ruleSummary,
            status: hit.instrument.status,
            linkedCassationFiles: art.linkedCassationFiles,
            score: hit.score,
          });
        }
      }

      if (jurisdiction !== "oromia" && Array.isArray(SDFHH_ARTICLES_DATABASE)) {
        for (const art of SDFHH_ARTICLES_DATABASE) {
          if (articleHits.some((x) => x.canonicalNumber === "52/1965" && x.articleNumber === String(art.number))) {
            continue;
          }
          const bag = `${art.number} ${art.articleLabel} ${art.titleOm} ${art.titleAm || ""} ${art.titleEn || ""} ${art.summaryOm}`.toLowerCase();
          if (qLower && !bag.includes(qLower)) continue;
          articleHits.push({
            id: `sdfhh_${art.number}`,
            instrumentId: "fed_civproc_decree_52_1965",
            canonicalNumber: "Decree 52/1965",
            instrumentTitle: {
              om: "Seera Adeemsa Falmii Hariiroo Hawaasaa (SDFHH)",
              am: "የፍትሐ ብሔር ሥነ ሥርዓት ሕግ",
              en: "Civil Procedure Code of Ethiopia (Decree No. 52/1965)",
            },
            jurisdiction: "federal",
            articleNumber: String(art.number),
            label: {
              om: `Keewwata ${art.number}`,
              am: `አንቀጽ ${art.number}`,
              en: `Article ${art.number}`,
            },
            title: {
              om: art.titleOm,
              am: art.titleAm || art.titleOm,
              en: art.titleEn || art.titleOm,
            },
            ruleSummary: {
              om: art.summaryOm,
              am: art.summaryAm || art.summaryOm,
              en: art.summaryEn || art.summaryOm,
            },
            status: "active",
            linkedCassationFiles: art.crossReferences,
            score: qLower && String(art.number) === qLower ? 45 : 10,
          });
        }
      }
    }

    // 3. Case Law (Federal Cassation Vol 1–26, Oromia MMWO Vol 7–11, Telegram Archive Leads)
    const caseLaw =
      scope === "all" || scope === "case_law"
        ? searchUnifiedCaseLaw({
            query: q,
            jurisdiction,
            limit: Math.min(limit, 30),
          })
        : [];

    // 4. Trilingual Terminology Glossary
    const terminology = (() => {
      if (scope !== "all" && scope !== "terminology") return [];
      const qLower = q.toLowerCase();
      return FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY.filter((term) => {
        if (!qLower) return Boolean(term.isCorePinned);
        const bag = [
          term.id,
          term.domain,
          term.om.term,
          ...term.om.synonyms,
          term.om.definition,
          term.am.term,
          ...term.am.synonyms,
          term.am.definition,
          term.en.term,
          ...term.en.synonyms,
          term.en.definition,
          term.sourceReference,
        ]
          .join(" ")
          .toLowerCase();
        return bag.includes(qLower) || qLower.split(/\s+/).some((t: string) => t.length >= 2 && bag.includes(t));
      }).slice(0, Math.min(limit, 25));
    })();

    // 5. Optional best-effort live Firestore verified public documents merge
    const firestoreDocs: Array<Record<string, unknown>> = [];
    if (includeStatutes && q.length >= 2) {
      try {
        const db = getSafeAdminFirestore();
        if (db) {
          const snap = await db
            .collection("legal_sources")
            .where("status", "==", "VERIFIED")
            .limit(25)
            .get();
          const qLower = q.toLowerCase();
          snap.forEach((doc) => {
            const d = doc.data() || {};
            if (d.isPublic === false || d.archived) return;
            if (jurisdiction !== "all" && d.jurisdiction && d.jurisdiction !== jurisdiction) return;
            const textBag = `${d.title || ""} ${d.proclamationNumber || ""} ${d.decisionNumber || ""} ${d.legalIssueSummary || ""}`.toLowerCase();
            if (textBag.includes(qLower)) {
              firestoreDocs.push({
                id: doc.id,
                title: d.title,
                proclamationNumber: d.proclamationNumber,
                decisionNumber: d.decisionNumber,
                jurisdiction: d.jurisdiction || "federal",
                sourceType: d.sourceType || "proclamation",
                officialSourceName: d.officialSourceName || "Firestore Verified Legal Library",
              });
            }
          });
        }
      } catch {
        // Non-blocking: local authoritative registry still responds reliably
      }
    }

    const totalHits =
      statutes.length +
      articleHits.slice(0, limit).length +
      caseLaw.length +
      terminology.length +
      firestoreDocs.length;

    return res.json({
      ok: true,
      query: q,
      scope,
      jurisdiction,
      status,
      totalHits,
      registryStats: {
        federalInstrumentsCount: FEDERAL_REFERENCE_INSTRUMENTS.length,
        cassationCaseCount: getKnownCassationFileNumbersSet().size,
        glossaryTermCount: FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY.length,
      },
      countsByScope: {
        statutes: statutes.length,
        articles: Math.min(articleHits.length, limit),
        case_law: caseLaw.length,
        terminology: terminology.length,
        firestore: firestoreDocs.length,
      },
      statutes,
      articles: articleHits.sort((a, b) => b.score - a.score).slice(0, limit),
      caseLaw,
      terminology,
      firestoreDocs,
    });
  } catch (err: any) {
    return res.status(500).json({
      ok: false,
      error: err?.message || "Reference database search failed",
    });
  }
}

router.get("/search", handleUnifiedSearch);
router.post("/search", handleUnifiedSearch);

router.post("/verify", (req: Request, res: Response) => {
  try {
    const text = typeof req.body?.text === "string" ? req.body.text : "";
    if (!text.trim()) {
      return res.status(400).json({
        ok: false,
        error: "Text field is required for citation verification.",
      });
    }
    if (text.length > 50_000) {
      return res.status(400).json({
        ok: false,
        error: "Text exceeds maximum allowed verification length (50,000 characters).",
      });
    }

    const knownCassationFiles = getKnownCassationFileNumbersSet();
    const audit = verifyLegalTextCitations(text, { knownCassationFiles });

    return res.json({
      ok: true,
      audit,
    });
  } catch (err: any) {
    return res.status(500).json({
      ok: false,
      error: err?.message || "Citation verification failed",
    });
  }
});

router.get("/instrument/:idOrNumber", (req: Request, res: Response) => {
  try {
    const raw = decodeURIComponent(req.params.idOrNumber || "").trim();
    if (!raw) {
      return res.status(400).json({ ok: false, error: "Instrument ID or number is required." });
    }

    const normalizedSlash = raw.replace(/[-_]/g, "/");
    const byId = FEDERAL_REFERENCE_INSTRUMENTS.find((i) => i.id === raw);
    const byNum =
      byId ||
      findFederalInstrumentByNumber(raw) ||
      findFederalInstrumentByNumber(normalizedSlash);

    if (!byNum) {
      return res.status(404).json({
        ok: false,
        error: `Instrument '${raw}' not found in the verified Federal Reference Registry.`,
      });
    }

    const relatedCaseLaw = searchUnifiedCaseLaw({
      query: byNum.canonicalNumber,
      limit: 12,
    });

    return res.json({
      ok: true,
      instrument: byNum,
      relatedCaseLaw,
    });
  } catch (err: any) {
    return res.status(500).json({
      ok: false,
      error: err?.message || "Failed to load reference instrument",
    });
  }
});

export default router;
