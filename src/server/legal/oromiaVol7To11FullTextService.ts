import fs from 'node:fs';
import path from 'node:path';
import {
  OROMIA_CASSATION_VOL_7_TO_11,
  type OromiaCassationVol7To11Record,
} from '../../data/oromiaCassationVol7To11Index';
import {
  analyzeQueryTokens,
  getTokenStems,
  normalizeLegalText,
  scoreTextAgainstQuery,
} from '../../shared/legalKeywordMatcher';

export interface OromiaFullTextSections {
  fileNumber: string;
  volume: number;
  decisionDate: string;
  pdfPages: string;
  headerText: string;
  murtiiText: string;
  ajajaText: string;
  dissentText: string;
  fullText: string;
  paragraphs: string[];
}

export interface OromiaVol7To11SearchHit {
  record: OromiaCassationVol7To11Record;
  score: number;
  matchedTerms: string[];
  whyRelevant: string;
  bestPassage: string;
  sections?: OromiaFullTextSections;
}

const SOURCE_FILE_CANDIDATES = [
  path.resolve('public/assets/aistudio/Murtiilee_Barsiisoo_MMWO_Jildii_7-11_Baafata_fi_Murtiilee_49c5ddd9.txt'),
  path.resolve(process.cwd(), 'public/assets/aistudio/Murtiilee_Barsiisoo_MMWO_Jildii_7-11_Baafata_fi_Murtiilee_49c5ddd9.txt'),
];

let fullTextCache: Map<string, OromiaFullTextSections> | null = null;

function splitSectionsFromBlock(
  fileNumber: string,
  volume: number,
  decisionDate: string,
  pdfPages: string,
  body: string
): OromiaFullTextSections {
  const murtiiMatch = body.match(/\n\s*(?:Murtii|MURTII|Murti|MURTI)\s*\n/);
  const headerText = (murtiiMatch ? body.slice(0, murtiiMatch.index) : body.slice(0, 600)).trim();
  const murtiiFull = murtiiMatch ? body.slice(murtiiMatch.index! + murtiiMatch[0].length) : body;

  let beforeDissent = murtiiFull;
  let dissentText = '';
  const dissentMatch = murtiiFull.match(/\n\s*YAADA\s+ADDAA\b[\s\S]*/i);
  if (dissentMatch && dissentMatch.index !== undefined) {
    beforeDissent = murtiiFull.slice(0, dissentMatch.index);
    dissentText = dissentMatch[0].trim();
  }

  let murtiiText = beforeDissent;
  let ajajaText = '';
  const ajajaLineMatch = beforeDissent.match(/\n\s*(?:Ajaja|AJAJA)\b[\s:.\-]*/);
  const ajajaInlineMatch = beforeDissent.match(/\s+(?:Ajaja|AJAJA)\s+(?=1\.)/);
  const chosenAjaja = ajajaLineMatch || ajajaInlineMatch;

  if (chosenAjaja && chosenAjaja.index !== undefined) {
    murtiiText = beforeDissent.slice(0, chosenAjaja.index).trim();
    ajajaText = beforeDissent.slice(chosenAjaja.index).trim();
  } else {
    const altOrderMatch = beforeDissent.match(/\n\s*1\.\s+Murtii\s+Mann/i);
    if (altOrderMatch && altOrderMatch.index !== undefined) {
      murtiiText = beforeDissent.slice(0, altOrderMatch.index).trim();
      ajajaText = beforeDissent.slice(altOrderMatch.index).trim();
    } else {
      murtiiText = beforeDissent.trim();
    }
  }

  const paragraphs = murtiiText
    .replace(/\r/g, '')
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 20 && !/^(?:\.|\d{1,2}\.|Mallattoon|Malattoo|1 1 1 2 3|me \/MMWO)/.test(p));

  return {
    fileNumber,
    volume,
    decisionDate,
    pdfPages,
    headerText,
    murtiiText,
    ajajaText,
    dissentText,
    fullText: body.trim(),
    paragraphs,
  };
}

export function loadOromiaVol7To11FullTextMap(): Map<string, OromiaFullTextSections> {
  if (fullTextCache) return fullTextCache;
  const map = new Map<string, OromiaFullTextSections>();

  const existingPath = SOURCE_FILE_CANDIDATES.find((p) => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  });

  if (!existingPath) {
    fullTextCache = map;
    return map;
  }

  try {
    const rawText = fs.readFileSync(existingPath, 'utf8');
    const k2Start = rawText.indexOf('KUTAA 2: MURTIILEE');
    const k3Start = rawText.indexOf('KUTAA 3: BAAFATA HIIKOO SEERAA');
    if (k2Start === -1 || k3Start === -1) {
      fullTextCache = map;
      return map;
    }

    const k2Text = rawText.slice(k2Start, k3Start);
    const blockRegex =
      /#{10,}\nMURTII (\d+)\/148 \| Jildii (\d+) tart\. (\d+) \| Lakk\. Galmee ([^\s|]+) \| Guyyaa ([^\n]+)\n\(PDF ([^)]+)\)\n#{10,}\n([\s\S]*?)(?=(?:#{10,}\nMURTII \d+\/148|\s*$))/g;

    let m: RegExpExecArray | null;
    while ((m = blockRegex.exec(k2Text)) !== null) {
      const volume = parseInt(m[2], 10);
      const fileNumber = m[4].trim();
      const decisionDate = m[5].trim();
      const pdfPages = m[6].trim();
      const body = m[7];
      const sections = splitSectionsFromBlock(fileNumber, volume, decisionDate, pdfPages, body);
      map.set(fileNumber, sections);
      map.set(`mmwo_j${volume}_${fileNumber}`, sections);
    }
  } catch (err) {
    console.warn('[OromiaVol7To11FullTextService] Could not load full text file:', err instanceof Error ? err.message : err);
  }

  fullTextCache = map;
  return map;
}

export function getOromiaVol7To11FullText(fileNumberOrId: string): {
  record: OromiaCassationVol7To11Record;
  sections: OromiaFullTextSections | null;
} | null {
  const cleanKey = String(fileNumberOrId || '').trim();
  if (!cleanKey) return null;

  const record = OROMIA_CASSATION_VOL_7_TO_11.find(
    (r) => r.fileNumber === cleanKey || r.id === cleanKey
  );
  if (!record) return null;

  const map = loadOromiaVol7To11FullTextMap();
  const sections = map.get(record.fileNumber) || map.get(record.id) || null;
  return { record, sections };
}

function pickBestParagraph(
  sections: OromiaFullTextSections | undefined,
  substantiveTokens: string[],
  fallbackText: string
): { paragraph: string; paraHits: number } {
  if (!sections || sections.paragraphs.length === 0) {
    return { paragraph: fallbackText, paraHits: 0 };
  }
  const stemPool = Array.from(
    new Set(substantiveTokens.flatMap((t) => getTokenStems(t)))
  ).filter((s) => s.length >= 3);

  let bestPara = sections.paragraphs[sections.paragraphs.length - 1] || fallbackText;
  let bestScore = -1;

  for (const p of sections.paragraphs) {
    if (p.length < 40) continue;
    const norm = normalizeLegalText(p);
    let hits = 0;
    for (const tok of substantiveTokens) {
      const stems = getTokenStems(tok);
      if (stems.some((st) => st.length >= 3 && norm.includes(st))) {
        hits++;
      }
    }
    const stemHits = stemPool.filter((st) => norm.includes(st)).length;
    const total = hits * 3 + stemHits;
    if (total > bestScore) {
      bestScore = total;
      bestPara = p;
    }
  }

  return {
    paragraph: bestPara.slice(0, 520),
    paraHits: Math.max(0, Math.floor(bestScore / 3)),
  };
}

/**
 * Evaluates all 148 MMWO Vol 7-11 binding decisions against a user's legal question using
 * BOTH structured metadata (file no., statutes, issue, holding, Kutaa 3 OCR headnotes) AND
 * lazy-loaded full KUTAA 2 judgment paragraphs, with strict anti-noise gating.
 */
export function searchOromiaVol7To11Decisions(
  query: string,
  maxResults = 6
): OromiaVol7To11SearchHit[] {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) return [];

  const queryInfo = analyzeQueryTokens(cleanQuery);
  const fullMap = loadOromiaVol7To11FullTextMap();
  const hits: OromiaVol7To11SearchHit[] = [];

  for (const rec of OROMIA_CASSATION_VOL_7_TO_11) {
    const sections = fullMap.get(rec.fileNumber);
    const fullTextNormSnippet = sections
      ? `${sections.murtiiText.slice(0, 12000)} ${sections.ajajaText.slice(0, 2000)}`
      : '';

    const evalRes = scoreTextAgainstQuery(
      queryInfo,
      [
        { label: 'file', text: `${rec.fileNumber} Jildii ${rec.volume}`, weight: 10 },
        { label: 'statutes', text: rec.statutoryProvisions.join(' '), weight: 9 },
        { label: 'holding', text: `${rec.holdingOrRule} ${rec.kutaa3OcrPrinciple || ''}`, weight: 8 },
        { label: 'issue', text: rec.legalIssueSummary, weight: 6.5 },
        { label: 'category', text: `${rec.tocCategoryRaw} ${rec.category} ${rec.partiesSummary}`, weight: 4.5 },
        ...(fullTextNormSnippet ? [{ label: 'fulltext', text: fullTextNormSnippet, weight: 3.5 }] : []),
      ],
      {
        candidateDecisionNumber: rec.fileNumber,
        candidateArticleNumbers: rec.statutoryProvisions,
      }
    );

    if (evalRes.score <= 0) continue;

    // Anti-noise gating so weak boilerplate hits on full judgment text are never returned:
    const hasExactCase = queryInfo.caseNumbers.some((cn) => rec.fileNumber === cn);
    const hasExactProc = queryInfo.proclamationNumbers.some((pn) => {
      const base = pn.split('/')[0];
      return (
        rec.statutoryProvisions.some((s) => s.includes(pn) || (base.length >= 2 && s.includes(base))) ||
        rec.holdingOrRule.includes(pn) ||
        (sections?.fullText || '').includes(pn)
      );
    });

    if (queryInfo.caseNumbers.length > 0 && !hasExactCase && evalRes.substantiveHitCount < 2) {
      continue;
    }
    if (queryInfo.proclamationNumbers.length > 0 && !hasExactProc && evalRes.substantiveHitCount < 3) {
      continue;
    }
    if (
      evalRes.exactIdHits === 0 &&
      queryInfo.substantiveTokens.length >= 1 &&
      (evalRes.substantiveHitCount < 1 || evalRes.score < 8.5)
    ) {
      continue;
    }
    // When multiple substantive tokens are present without exact ID hits, require at least 2 matching substantive tokens OR strong score >= 14
    if (
      evalRes.exactIdHits === 0 &&
      queryInfo.substantiveTokens.length >= 3 &&
      evalRes.substantiveHitCount < 2 &&
      evalRes.score < 14
    ) {
      continue;
    }

    const { paragraph } = pickBestParagraph(
      sections,
      queryInfo.substantiveTokens,
      rec.holdingOrRule
    );

    hits.push({
      record: rec,
      score: Number(evalRes.score.toFixed(2)),
      matchedTerms: evalRes.matchedTerms,
      whyRelevant:
        evalRes.matchedTerms.length > 0
          ? `MMWO Jildii ${rec.volume} (Galmee ${rec.fileNumber}) — Wal-simannaa: ${evalRes.matchedTerms.slice(0, 6).join(', ')}`
          : `MMWO Jildii ${rec.volume} (Galmee ${rec.fileNumber})`,
      bestPassage: paragraph,
      sections,
    });
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, maxResults);
}
