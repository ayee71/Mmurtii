import {
  getAllUnifiedCassationCases,
  UnifiedCassationCase,
} from './unifiedCassationService';
import { CassationPrecedent } from '../data/cassationPrecedents';
import {
  BINDING_STATUTORY_INTERPRETATIONS_DB,
  BindingStatutoryInterpretation,
  getAllStatutoryInterpretations,
} from '../data/statutoryInterpretationsData';
import {
  OROMIA_AND_FEDERAL_LEGISLATION_DB,
  LegalEnactment,
} from '../data/legislationDatabase';
import {
  SDFHH_ARTICLES_DATABASE,
  SDFHHArticle,
} from '../data/sdfhhCodeDatabase';

export interface ResolvedStatuteContext {
  query: string;
  parsedProclamations: string[];
  parsedArticles: string[];
  sdfhhArticles: SDFHHArticle[];
  matchedEnactments: {
    enactment: LegalEnactment;
    matchedArticles: NonNullable<LegalEnactment['fullTextArticles']>;
  }[];
  matchedInterpretations: BindingStatutoryInterpretation[];
  relatedCases: UnifiedCassationCase[];
  totalMatchingCases: number;
}

export function normalizeCassationFileNumber(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^[0-9][0-9\/-]*$/.test(trimmed)) {
    return trimmed;
  }
  const match = trimmed.match(/(\d[\d\/-]*)/);
  return match ? match[1].trim() : trimmed;
}

function precedentToUnifiedCase(p: CassationPrecedent): UnifiedCassationCase {
  const isOromia =
    p.courtJurisdiction === 'oromia' ||
    p.id.startsWith('oromia_') ||
    p.id.startsWith('mmwo_');
  const fileNum = normalizeCassationFileNumber(p.fileNumber) || p.fileNumber;
  const volNum = Number(p.volume) || 1;
  return {
    id: p.id,
    fileNumber: fileNum,
    volume: volNum,
    volumeLabel: isOromia ? `Jildii ${volNum}ffaa (MMWO)` : `Jildii ${volNum}ffaa (ቅጽ ${volNum})`,
    courtJurisdiction: isOromia ? 'oromia' : 'federal',
    courtName: p.courtName || {
      om: isOromia
        ? 'Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa'
        : 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
      am: isOromia
        ? 'የኦሮሚያ ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት'
        : 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
      en: isOromia
        ? 'Oromia Supreme Court Cassation Division'
        : 'Federal Supreme Court Cassation Division',
    },
    decisionDate: `${p.yearEC || 2016} E.C. / ${p.yearGC || 2024} G.C.`,
    category: (p.category as UnifiedCassationCase['category']) || 'other',
    categoryLabel: {
      om: p.category,
      am: p.category,
      en: p.category,
    },
    parties: p.parties,
    legalIssue: p.legalIssue,
    bindingPrinciple: p.bindingPrinciple,
    kutaa3OcrPrinciple: (p as any).kutaa3OcrPrinciple,
    judges: (p as any).judges,
    hasDissent: (p as any).hasDissent,
    fullDecisionAvailable: p.id.startsWith('mmwo_'),
    statutoryProvisions:
      p.statutoryProvisions && p.statutoryProvisions.length > 0
        ? p.statutoryProvisions
        : ['Seera Hariiroo Hawaasaa'],
    sourceOrigin: isOromia ? 'oromia_supreme_court' : 'federal_supreme_court',
    telegramChannel: '',
    fullCitation: `Galmee Lakk. ${fileNum} (Jildii ${volNum}) | ${p.parties.om}`,
  };
}

function interpretationToUnifiedCase(
  item: BindingStatutoryInterpretation
): UnifiedCassationCase {
  const fileNum = normalizeCassationFileNumber(item.fileNumber) || item.fileNumber;
  const isOromia = item.courtJurisdiction === 'oromia';
  return {
    id: item.id,
    fileNumber: fileNum,
    volume: item.volume,
    volumeLabel: `Jildii ${item.volume}ffaa (ቅጽ ${item.volume})`,
    courtJurisdiction: item.courtJurisdiction,
    courtName: item.courtName || {
      om: isOromia
        ? 'Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa'
        : 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
      am: isOromia
        ? 'የኦሮሚያ ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት'
        : 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
      en: isOromia
        ? 'Oromia Supreme Court Cassation Division'
        : 'Federal Supreme Court Cassation Division',
    },
    decisionDate: `${item.yearEC} E.C. / ${item.yearGC} G.C.`,
    category: 'other',
    categoryLabel: {
      om: item.statutoryProvisionInterpreted.codeOrProclamation,
      am: item.statutoryProvisionInterpreted.codeOrProclamation,
      en: item.statutoryProvisionInterpreted.codeOrProclamation,
    },
    parties: item.parties,
    legalIssue: item.legalIssue || {
      om: item.statutoryProvisionInterpreted.om,
      am: item.statutoryProvisionInterpreted.am,
      en: item.statutoryProvisionInterpreted.en,
    },
    bindingPrinciple: item.bindingInterpretationGiven,
    fullDecisionAvailable: false,
    statutoryProvisions: [item.statutoryProvisionInterpreted.codeOrProclamation],
    sourceOrigin: isOromia ? 'oromia_supreme_court' : 'federal_supreme_court',
    telegramChannel: '',
    fullCitation: `Galmee Lakk. ${fileNum} (Jildii ${item.volume}) | ${item.statutoryProvisionInterpreted.codeOrProclamation}`,
  };
}

/**
 * Resolves a Cassation ruling across MMWO Vol 7-11 (full verbatim), Federal Vol 1-25,
 * Curated Precedents, Telegram Master Archive, runtime extra precedents, and Curated Statutory Interpretations.
 */
export function resolveCassationCaseByFileNumber(
  rawFileNumber: string,
  extraPrecedents?: CassationPrecedent[]
): UnifiedCassationCase | null {
  const raw = String(rawFileNumber || '').trim();
  if (!raw) return null;
  const clean = normalizeCassationFileNumber(raw);
  const digitsOnly = clean.replace(/\D/g, '');

  const unified = getAllUnifiedCassationCases();

  // 1. Exact file number match (preferring entries that have full verbatim court decision on disk)
  const exactMatches = unified.filter(
    (c) => c.fileNumber.trim() === clean || c.fileNumber.trim() === raw
  );
  if (exactMatches.length > 0) {
    const withFullText = exactMatches.find((c) => c.fullDecisionAvailable);
    return withFullText || exactMatches[0];
  }

  // 2. Digit-normalized or joined-file-number match (e.g., "208644" matching "208644 fi 208645")
  if (digitsOnly.length >= 4) {
    const digitMatches = unified.filter((c) => {
      const tokens = c.fileNumber.split(/[\s,;/&fiእና]+/i).map((t) => t.replace(/\D/g, '')).filter(Boolean);
      return c.fileNumber.replace(/\D/g, '') === digitsOnly || tokens.includes(digitsOnly);
    });
    if (digitMatches.length > 0) {
      const withFullText = digitMatches.find((c) => c.fullDecisionAvailable);
      return withFullText || digitMatches[0];
    }
  }

  // 3. Extra runtime precedents (e.g. Firestore-synced / user merged precedents)
  if (extraPrecedents && extraPrecedents.length > 0) {
    const extraMatch = extraPrecedents.find(
      (p) =>
        p.fileNumber.trim() === clean ||
        p.fileNumber.trim() === raw ||
        (digitsOnly.length >= 4 && p.fileNumber.replace(/\D/g, '') === digitsOnly)
    );
    if (extraMatch) {
      return precedentToUnifiedCase(extraMatch);
    }
  }

  // 4. Fallback to curated BINDING_STATUTORY_INTERPRETATIONS_DB
  const interpMatch = BINDING_STATUTORY_INTERPRETATIONS_DB.find((item) => {
    const itemClean = normalizeCassationFileNumber(item.fileNumber);
    const itemDigits = itemClean.replace(/\D/g, '');
    return (
      itemClean === clean ||
      item.fileNumber.trim() === raw ||
      (digitsOnly.length >= 4 && itemDigits === digitsOnly)
    );
  });
  if (interpMatch) {
    return interpretationToUnifiedCase(interpMatch);
  }

  return null;
}

/**
 * Extracts proclamation numbers (e.g. "1156", "72/1995") and article numbers (e.g. "1723", "358", "15")
 * from a user-clicked statutory reference string.
 */
export function parseStatutoryReference(statuteQuery: string): {
  proclamations: string[];
  articles: string[];
} {
  const q = String(statuteQuery || '').trim();
  const proclamations = new Set<string>();
  const articles = new Set<string>();

  // Match explicit proclamation/regulation numbers: e.g., Labsii 1156/2011, Proc. 454/97, Dambii 151/2005, Lakk. 72/1995
  const procRegex =
    /(?:Labsii|Proc\.?|Proclamation|Awaaj|አዋጅ|Dambii|Reg\.?|Regulation|ደንብ|Qajeelfama)(?:\s+(?:Lakk\.?|No\.?|ቁጥር))?\s*(\d{2,4}(?:\/\d{2,4})?)/gi;
  let pm: RegExpExecArray | null;
  while ((pm = procRegex.exec(q)) !== null) {
    if (pm[1]) {
      proclamations.add(pm[1]);
      const base = pm[1].split('/')[0];
      if (base) proclamations.add(base);
    }
  }

  // Also standalone year-slashed numbers like 454/97, 216/2011 if not following Kwt/Art
  const slashProcRegex = /\b(\d{2,4}\/(?:19\d\d|20\d\d|\d{2}))\b/g;
  while ((pm = slashProcRegex.exec(q)) !== null) {
    if (pm[1]) {
      proclamations.add(pm[1]);
      proclamations.add(pm[1].split('/')[0]);
    }
  }

  // Match article lists following Kwt., K., Art., Keeyyata, አንቀጽ (including comma/fi/and lists like "K. 6, 41, 197, 358" or "Kwt 13(2) fi 30")
  const artListRegex =
    /(?:Kwt\.?|K\.?|Art\.?|Arts\.?|Article|Articles|Keeyyata|Keewwata|Anqats|አንቀጽ|ቁጥር)\s*([\d,\s()a-zA-Z\-fiእና&and]+)/gi;
  let am: RegExpExecArray | null;
  while ((am = artListRegex.exec(q)) !== null) {
    const tail = am[1] || '';
    const numMatches = tail.match(/\b\d{1,4}\b/g);
    if (numMatches) {
      for (const n of numMatches) {
        if (!proclamations.has(n)) {
          articles.add(n);
        }
      }
    }
  }

  // Handle ranges like 154-159
  const rangeRegex = /\b(\d{1,4})\s*-\s*(\d{1,4})\b/g;
  let rm: RegExpExecArray | null;
  while ((rm = rangeRegex.exec(q)) !== null) {
    const start = parseInt(rm[1], 10);
    const end = parseInt(rm[2], 10);
    if (start > 0 && end >= start && end - start <= 15) {
      for (let i = start; i <= end; i++) {
        articles.add(String(i));
      }
    }
  }

  // If caller passed just a bare number like "1723" or "323"
  if (proclamations.size === 0 && articles.size === 0 && /^\d{1,4}$/.test(q)) {
    articles.add(q);
  }

  return {
    proclamations: Array.from(proclamations),
    articles: Array.from(articles),
  };
}

/**
 * Resolves statutory texts (SDFHH + Oromia/Federal Legislation DB), binding interpretations,
 * and all linked Cassation decisions for a clicked statutory law or article badge.
 */
export function resolveStatutoryProvisionDetails(
  statuteQuery: string,
  extraPrecedents?: CassationPrecedent[],
  preferredFileNumber?: string
): ResolvedStatuteContext {
  const q = String(statuteQuery || '').trim();
  const qLower = q.toLowerCase();
  const { proclamations, articles } = parseStatutoryReference(q);

  // 1. SDFHH Civil Procedure Articles
  const isExplicitNonCivilProc =
    /\b(sy|sdfy|yakka|ወንጀል|criminal|hojjetaa|labor|1156|maatii|family|daldala|commercial|bosona|72\/1995|inshuraansii|799\/2005|koodii siiviilii|civil code)\b/i.test(
      qLower
    );
  const isExplicitCivilProc =
    /\b(sdfhh|sddh|adeemsa|procedure|ፍ\/ሥ\/ሥ|ሥነ-?ሥርዓት|52\/1958)\b/i.test(
      qLower
    );

  const sdfhhArticles: SDFHHArticle[] = [];
  if (isExplicitCivilProc || (!isExplicitNonCivilProc && articles.length > 0 && proclamations.length === 0)) {
    for (const artNum of articles) {
      const n = parseInt(artNum, 10);
      const found = SDFHH_ARTICLES_DATABASE.find((a) => a.number === n);
      if (found) sdfhhArticles.push(found);
    }
  }

  // 2. Oromia & Federal Legislation Enactments
  const matchedEnactments: ResolvedStatuteContext['matchedEnactments'] = [];
  for (const en of OROMIA_AND_FEDERAL_LEGISLATION_DB) {
    const enText = `${en.number} ${en.title.om} ${en.title.am} ${en.title.en} ${en.tags.join(' ')}`.toLowerCase();
    const procHit = proclamations.some((p) => {
      const pLow = p.toLowerCase();
      return en.number.toLowerCase().includes(pLow) || enText.includes(pLow);
    });

    const titleKeywordHit =
      (qLower.includes('lafa baadiyyaa') && enText.includes('lafa baadiyyaa')) ||
      (qLower.includes('lafa magaalaa') && enText.includes('lafa magaalaa')) ||
      (qLower.includes('hojjetaa') && enText.includes('1156')) ||
      (qLower.includes('maatii') && enText.includes('maatii')) ||
      (qLower.includes('216/2011') && enText.includes('216')) ||
      (qLower.includes('454') && enText.includes('454')) ||
      (qLower.includes('1243') && enText.includes('1243'));

    if (procHit || titleKeywordHit) {
      const matchingArts = (en.fullTextArticles || []).filter((fa) =>
        articles.some((a) => new RegExp(`\\b${a}\\b`).test(fa.articleNumber))
      );
      matchedEnactments.push({
        enactment: en,
        matchedArticles:
          matchingArts.length > 0 ? matchingArts : (en.fullTextArticles || []).slice(0, 4),
      });
    }
  }

  // 3. Binding Statutory Interpretations
  const allInterps = getAllStatutoryInterpretations(extraPrecedents);
  const preferredClean = preferredFileNumber
    ? normalizeCassationFileNumber(preferredFileNumber)
    : '';

  const matchedInterpretations = allInterps.filter((item) => {
    const itemFileClean = normalizeCassationFileNumber(item.fileNumber);
    if (preferredClean && itemFileClean === preferredClean) return true;

    const hay = [
      item.statutoryProvisionInterpreted.codeOrProclamation,
      item.statutoryProvisionInterpreted.om,
      item.statutoryProvisionInterpreted.am,
      item.statutoryProvisionInterpreted.en,
      (item.specificArticles || []).join(' '),
    ]
      .join(' ')
      .toLowerCase();

    if (qLower.length >= 3 && hay.includes(qLower)) return true;

    const procMatch =
      proclamations.length > 0 &&
      proclamations.some((p) => new RegExp(`\\b${p.replace('/', '\\/')}\\b`, 'i').test(hay));
    if (procMatch) {
      if (articles.length === 0) return true;
      return articles.some((a) => new RegExp(`\\b${a}\\b`).test(hay));
    }

    if (articles.length > 0 && proclamations.length === 0) {
      return articles.some((a) => new RegExp(`\\b${a}\\b`).test(hay));
    }

    return false;
  });

  // 4. Related Cassation Rulings across unified archive
  const allCases = getAllUnifiedCassationCases();
  const scoredCases: { item: UnifiedCassationCase; score: number }[] = [];

  for (const c of allCases) {
    const cClean = normalizeCassationFileNumber(c.fileNumber);
    let score = 0;

    if (preferredClean && cClean === preferredClean) {
      score += 1000;
    }

    const provText = c.statutoryProvisions.join(' | ').toLowerCase();
    const fullHay = `${provText} ${c.bindingPrinciple.om} ${c.legalIssue.om}`.toLowerCase();

    if (qLower.length >= 4 && provText.includes(qLower)) {
      score += 120;
    }

    if (proclamations.length > 0) {
      for (const p of proclamations) {
        const re = new RegExp(`\\b${p.replace('/', '\\/')}\\b`, 'i');
        if (re.test(provText)) score += 60;
        else if (re.test(fullHay)) score += 25;
      }
    }

    if (articles.length > 0) {
      for (const a of articles) {
        const re = new RegExp(`(?:kwt\\.?|k\\.?|art\\.?|keeyyata|አንቀጽ)?\\s*\\b${a}\\b`, 'i');
        if (re.test(provText)) score += 35;
        else if (re.test(fullHay)) score += 12;
      }
    }

    // Require BOTH proclamation & article when both exist unless query itself is tiny
    if (proclamations.length > 0 && articles.length > 0 && score < 80 && score !== 1000) {
      const hasAnyProc = proclamations.some((p) =>
        new RegExp(`\\b${p.replace('/', '\\/')}\\b`, 'i').test(fullHay)
      );
      if (!hasAnyProc) {
        score = 0;
      }
    }

    if (score > 0) {
      if (c.fullDecisionAvailable) score += 15;
      scoredCases.push({ item: c, score });
    }
  }

  scoredCases.sort((a, b) => b.score - a.score || b.item.volume - a.item.volume);

  return {
    query: q,
    parsedProclamations: proclamations,
    parsedArticles: articles,
    sdfhhArticles,
    matchedEnactments,
    matchedInterpretations: matchedInterpretations.slice(0, 15),
    relatedCases: scoredCases.slice(0, 30).map((s) => s.item),
    totalMatchingCases: scoredCases.length,
  };
}
