/**
 * SEERAAI PRO — Trilingual Word, Stem, Identifier & Relevance Matcher
 *
 * Ensures legal references (wabiilee) across Q&A, Search, Citation Finder,
 * Streaming, and Telegram archive retrieval are strictly grounded in and ranked
 * by the actual words, inflections, phrases, and statutory identifiers in the
 * user's question across Afaan Oromoo, Amharic, and English.
 */

export interface QueryAnalysisTokens {
  normalizedQuery: string;
  allTokens: string[];
  substantiveTokens: string[];
  structuralTokens: string[];
  bigrams: string[];
  articleNumbers: string[];
  proclamationNumbers: string[];
  caseNumbers: string[];
}

export interface WeightedField {
  label: string;
  text: string;
  weight: number;
}

export interface WordMatchEvaluation {
  score: number;
  matchedTerms: string[];
  matchedPhrases: string[];
  exactIdHits: number;
  substantiveHitCount: number;
  structuralHitCount: number;
  coverageRatio: number;
}

const ETHIOPIC_CHAR_REGEX = /[\u1200-\u137F]/;

/**
 * Canonicalizes Ethiopic homophones (ሀ/ሐ/ኀ, ሰ/ሠ, አ/ዐ, ጸ/ፀ) so spelling
 * variations in Amharic legal questions match authoritative records reliably.
 */
export function normalizeEthiopicHomophones(input: string): string {
  return input
    // ha family -> ሀ..ሆ
    .replace(/[ሐኀሃሓኃ]/g, "ሀ")
    .replace(/[ሑኁ]/g, "ሁ")
    .replace(/[ሒኂ]/g, "ሂ")
    .replace(/[ሔኄ]/g, "ሄ")
    .replace(/[ሕኅ]/g, "ህ")
    .replace(/[ሖኆ]/g, "ሆ")
    // se family -> ሰ..ሶ
    .replace(/ሠ/g, "ሰ")
    .replace(/ሡ/g, "ሱ")
    .replace(/ሢ/g, "ሲ")
    .replace(/ሣ/g, "ሳ")
    .replace(/ሤ/g, "ሴ")
    .replace(/ሥ/g, "ስ")
    .replace(/ሦ/g, "ሶ")
    // a family -> አ..ኦ
    .replace(/[ዐኣዓ]/g, "አ")
    .replace(/ዑ/g, "ኡ")
    .replace(/ዒ/g, "ኢ")
    .replace(/ዔ/g, "ኤ")
    .replace(/ዕ/g, "እ")
    .replace(/ዖ/g, "ኦ")
    // tse family -> ጸ..ጾ
    .replace(/ፀ/g, "ጸ")
    .replace(/ፁ/g, "ጹ")
    .replace(/ፂ/g, "ጺ")
    .replace(/ፃ/g, "ጻ")
    .replace(/ፄ/g, "ጼ")
    .replace(/ፅ/g, "ጽ")
    .replace(/ፆ/g, "ጾ");
}

/**
 * Normalizes Afaan Oromoo, Amharic, and English legal text:
 * - NFKC + lowercase
 * - Ethiopic homophone normalization
 * - Oromoo apostrophe/glottal normalization (ol'iyyannoo -> oliyyannoo, gaa'ila -> gaaila)
 * - Keeps letters, digits, `/`, and `-`
 */
export function normalizeLegalText(value: unknown): string {
  const raw = String(value ?? "").normalize("NFKC").toLowerCase();
  const ethiopicNorm = normalizeEthiopicHomophones(raw);
  return ethiopicNorm
    .replace(/['’`ʻʼ]/g, "")
    .replace(/[^\p{L}\p{N}\s/-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Pure grammatical particles, conjunctions, pronouns, and interrogative words
 * that carry zero legal topic specificity.
 * IMPORTANT: Substantive constitutional/procedural concepts like `heera`, `mirga`,
 * `dambii`, `falmii`, `wabii`, `dhaddacha`, `ijibbaataa`, `መብት`, `ሰበር`, `right`,
 * `rights`, `constitution`, `regulation`, `cassation` are intentionally NOT here!
 */
export const PURE_GRAMMATICAL_STOPWORDS = new Set([
  // English grammatical words
  "the", "and", "for", "with", "from", "that", "this", "what", "when",
  "where", "which", "who", "whom", "whose", "how", "can", "may", "might",
  "does", "do", "did", "into", "about", "are", "is", "was", "were", "be",
  "been", "being", "have", "has", "had", "under", "over", "will", "would",
  "should", "could", "to", "of", "in", "on", "at", "by", "or", "as", "an",
  "if", "not", "no", "yes", "it", "its", "they", "their", "them", "than",
  "then", "such", "any", "all", "one", "two", "also", "only", "between",
  "during", "without", "within", "whether", "explain", "tell", "give", "show",

  // Afaan Oromoo grammatical particles & auxiliaries
  "akka", "akkas", "akkasumas", "maal", "maali", "maaliif", "maaloo", "eessa",
  "yoom", "eenyu", "akkam", "jedha", "jedhamu", "jedhame", "jedhan", "jedhu",
  "irraa", "irratti", "keessa", "keessatti", "keessaa", "kana", "kun", "kuni",
  "kan", "kanaaf", "kanaafuu", "sana", "sun", "qaba", "qabu", "qabdu", "qaban",
  "qabaata", "qabaa", "qabuuf", "tahe", "tahu", "tae", "tau", "tauu", "taan",
  "taanaan", "taasisa", "taasisuu", "malee", "fi", "ykn", "yookaan", "yoo",
  "erga", "booda", "dura", "gara", "waliin", "isaa", "isaan", "isii", "isaanii",
  "hunda", "hundi", "kamiyyuu", "kamuu", "meeqa", "jira", "jiru", "jiraa",
  "jiran", "ture", "tura", "turan", "dandaa", "dandaan", "dandaama", "dandau",
  "buura", "buuraa", "buuura", "buuureffachuun", "ilaalchisee", "ilaala",
  "ilaalamu", "ibsi", "naa", "qopheessi", "qopheeysi", "hojjatu", "hojjata",

  // Amharic grammatical particles (Ethiopic homophone-normalized)
  "እና", "ወይም", "ምን", "እንዴት", "ለምን", "ይላል", "ነው", "ናት", "ናቸው",
  "ላይ", "ውስጥ", "ጋር", "ስለ", "በኩል", "ማለት", "ይቻላል", "አለበት", "አለባቸው",
  "የተባለ", "ሆኖ", "ከሆነ", "ነገር", "ግን", "ብቻ", "ሁሉ", "ማንኛውም", "እንደ",
  "ወደ", "አንድ", "ይህ", "ያ", "እነዚህ", "ምንድን", "ይሆናል", "አይችልም", "የሚል",
]);

/**
 * High-frequency structural legal terms that appear across most records.
 * Kept at reduced scoring weight rather than dropped, so phrases like
 * "mana murtii" or "seera hojjetaa" retain full context without drowning
 * specific legal terms.
 */
export const STRUCTURAL_LEGAL_TERMS = new Set([
  "law", "laws", "legal", "court", "courts", "case", "cases", "article", "articles",
  "proclamation", "code", "federal", "oromia", "ethiopia", "ethiopian", "section",
  "seera", "seeraa", "seeraan", "mana", "manni", "manneen", "murtii", "murtiin",
  "labsii", "labsiin", "kwt", "keeyyata", "keewwata", "lakk", "lakkoofsa",
  "federaalaa", "oromiyaa", "itoophiyaa", "hawaasaa", "hariiroo", "dhimma", "dhimmi",
  "አዋጅ", "ህግ", "አንቀጽ", "ፍርድ", "ቤት", "ጉዳይ", "ፌዴራል", "ኦሮሚያ", "ኢትዮጵያ", "ቁጥር",
]);

const OR_SUFFIXES = [
  "ootaaf", "ootatti", "ootaan", "ootaa", "oota",
  "wwaniif", "wwan", "ummaan", "ummaa", "iinsaan", "iinsa",
  "chiisaa", "chiisa", "siisuu", "siisa",
  "tootaa", "toota", "tootni", "totni", "tota",
  "taniin", "tanii", "chuun", "chuuf", "chuu",
  "amuu", "aman", "amte", "ame",
  "dhaa", "dhaan", "dhaaf", "dha",
  "irraa", "rraa", "tti", "iin", "eef", "aaf", "oof", "uuf",
  "icha", "ittii",
];

/**
 * Generates normalized morphological stems/variants for a single token
 * across Afaan Oromoo, Amharic, and English.
 */
export function getTokenStems(rawToken: string): string[] {
  const token = normalizeLegalText(rawToken);
  if (!token) return [];
  const variants = new Set<string>([token]);

  // Digits / statutory numbers stay exact
  if (/^\d+(?:\/\d+)?$/.test(token)) {
    return [token];
  }

  if (ETHIOPIC_CHAR_REGEX.test(token)) {
    // Strip common Amharic prefixes & suffixes
    let cur = token;
    const prefixStripped = cur.length >= 3 && /^(?:የ|በ|ለ|ከ|ስለ|ወደ)/.test(cur)
      ? cur.replace(/^(?:የ|በ|ለ|ከ|ስለ|ወደ)/, "")
      : cur;
    if (prefixStripped.length >= 2) variants.add(prefixStripped);

    for (const candidate of [cur, prefixStripped]) {
      if (candidate.length >= 3) {
        const sufStripped = candidate.replace(/(?:ዎች|ኦች|ነት|ነቱ|ውን|ው|ዋ|ን|ም)$/, "");
        if (sufStripped.length >= 2) {
          variants.add(sufStripped);
        }
      }
    }
    return [...variants];
  }

  // Oromoo orthographic & vowel-harmonization normalizations
  const oromoNorm = token
    .replace(/keewwat/g, "keeyyat")
    .replace(/hojjat/g, "hojjet")
    .replace(/hojjach/g, "hojjech")
    .replace(/abbumma/g, "abbaa")
    .replace(/baadiyaa/g, "baadiyyaa")
    .replace(/qabiyye/g, "qabiyy");
  variants.add(oromoNorm);

  for (const base of [token, oromoNorm]) {
    if (base.length >= 5) {
      for (const suffix of OR_SUFFIXES) {
        if (base.endsWith(suffix) && base.length - suffix.length >= 3) {
          const stem = base.slice(0, base.length - suffix.length);
          variants.add(stem);
          if (stem.endsWith("at")) variants.add(`${stem.slice(0, -2)}et`);
        }
      }
      // Gentle final case vowel / -n / -f trim when stem remains specific (>= 4 chars)
      const shortTrim = base.replace(/(?:aa|ee|oo|uu|n|f)$/, "");
      if (shortTrim.length >= 4) {
        variants.add(shortTrim);
      }
    }

    // English lightweight stemmer
    if (base.length >= 4 && /^[a-z]+$/.test(base)) {
      const enStem = base
        .replace(/(?:ations|ation)$/, "at")
        .replace(/(?:ments|ment)$/, "")
        .replace(/(?:iness|ness)$/, "")
        .replace(/(?:ities|ity)$/, "")
        .replace(/(?:ings|ing)$/, "")
        .replace(/ies$/, "y")
        .replace(/ied$/, "y")
        .replace(/(?:ed|es|s)$/, "");
      if (enStem.length >= 3) {
        variants.add(enStem);
      }
    }
  }

  return [...variants];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Checks whether `needle` appears in `normalizedHaystack` at word/clause boundaries.
 * Prevents short article numbers like "27" from falsely matching "2027" or "127",
 * and prevents "6" from falsely matching "62" or "16".
 */
export function containsWholeIdentifier(normalizedHaystack: string, needle: string): boolean {
  const cleanNeedle = normalizeLegalText(needle);
  if (!cleanNeedle || !normalizedHaystack) return false;
  const escaped = escapeRegExp(cleanNeedle);
  const pattern = new RegExp(`(?:^|[\\s/(\\[\\-:])${escaped}(?:$|[\\s/)\\]\\-:])`);
  return pattern.test(normalizedHaystack);
}

/**
 * Parses a legal query into substantive words, structural words, bigrams,
 * article numbers, proclamation numbers, and case file numbers.
 */
export function analyzeQueryTokens(queryText: string): QueryAnalysisTokens {
  const normalizedQuery = normalizeLegalText(queryText);
  if (!normalizedQuery) {
    return {
      normalizedQuery: "",
      allTokens: [],
      substantiveTokens: [],
      structuralTokens: [],
      bigrams: [],
      articleNumbers: [],
      proclamationNumbers: [],
      caseNumbers: [],
    };
  }

  // Extract explicit article numbers including chained lists (e.g., "Keeyyata 27", "kwt 2146 fi 2147", "Arts. 2071, 2095 and 2146", "አንቀጽ 2146 እና 2147")
  const articleSet = new Set<string>();
  const artClauseRegex = /(?:kwt\.?|keeyyata|keewwata|keyyata|art\.?|articles?|sdfhh|አንቀጽ|አንቀፅ|አንቀጾች)\s*[:#-]?\s*(\d{1,4}(?:\(\d+\))?(?:\s*(?:,|;|fi|ykn|and|or|እና|ወይም)\s*\d{1,4}(?:\(\d+\))?)*)/gi;
  let am: RegExpExecArray | null;
  while ((am = artClauseRegex.exec(normalizedQuery)) !== null) {
    if (!am[1]) continue;
    const nums = am[1].match(/\d{1,4}/g);
    if (nums) {
      for (const n of nums) articleSet.add(n);
    }
  }

  // Extract proclamation / regulation slash numbers or keyword-preceded numbers (e.g. "1156/2019", "labsii 248")
  const procSet = new Set<string>();
  const slashRegex = /\b(\d{2,6}\/\d{4})\b/g;
  let sm: RegExpExecArray | null;
  while ((sm = slashRegex.exec(normalizedQuery)) !== null) {
    if (sm[1]) procSet.add(sm[1]);
  }
  const procKeywordRegex = /(?:labsii|proclamation|proc|dambii|regulation|qajeelfama|directive|አዋጅ|ደንብ|መመሪያ)\s*(?:lakk|lakkoofsa|no|number|ቁጥር)?\s*[:#-]?\s*(\d{2,8}(?:\/\d{4})?)/gi;
  let pm: RegExpExecArray | null;
  while ((pm = procKeywordRegex.exec(normalizedQuery)) !== null) {
    if (pm[1]) procSet.add(pm[1]);
  }

  // Extract 5-7 digit Cassation / Case file numbers
  const caseSet = new Set<string>();
  const caseKeywordRegex = /(?:galmee|file|case|መዝገብ)\s*(?:lakk|lakkoofsa|no|number|ቁጥር)?\s*[:#-]?\s*(\d{4,8})/gi;
  let cm: RegExpExecArray | null;
  while ((cm = caseKeywordRegex.exec(normalizedQuery)) !== null) {
    if (cm[1]) caseSet.add(cm[1]);
  }
  const longDigitRegex = /\b(\d{5,8})\b/g;
  let dm: RegExpExecArray | null;
  while ((dm = longDigitRegex.exec(normalizedQuery)) !== null) {
    if (dm[1]) caseSet.add(dm[1]);
  }

  const rawWords = normalizedQuery
    .split(" ")
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);

  const allTokens: string[] = [];
  const substantiveTokens: string[] = [];
  const structuralTokens: string[] = [];
  const seen = new Set<string>();

  for (const word of rawWords) {
    if (PURE_GRAMMATICAL_STOPWORDS.has(word)) continue;
    if (seen.has(word)) continue;
    seen.add(word);
    allTokens.push(word);
    if (STRUCTURAL_LEGAL_TERMS.has(word)) {
      structuralTokens.push(word);
    } else {
      substantiveTokens.push(word);
    }
  }

  // Build bigrams from consecutive non-grammatical tokens
  const bigrams: string[] = [];
  const contentStream = rawWords.filter((w) => !PURE_GRAMMATICAL_STOPWORDS.has(w));
  for (let i = 0; i < contentStream.length - 1; i++) {
    const pair = `${contentStream[i]} ${contentStream[i + 1]}`;
    if (!bigrams.includes(pair)) {
      bigrams.push(pair);
    }
  }

  return {
    normalizedQuery,
    allTokens,
    substantiveTokens: substantiveTokens.slice(0, 22),
    structuralTokens: structuralTokens.slice(0, 10),
    bigrams: bigrams.slice(0, 14),
    articleNumbers: [...articleSet],
    proclamationNumbers: [...procSet],
    caseNumbers: [...caseSet],
  };
}

/**
 * Scores a candidate legal record's weighted text fields strictly against the
 * words, stems, bigrams, and identifiers extracted from the user's question.
 */
export function scoreTextAgainstQuery(
  queryTokens: QueryAnalysisTokens,
  fields: WeightedField[],
  options?: {
    candidateArticleNumbers?: string[];
    candidateProclamationNumber?: string;
    candidateDecisionNumber?: string;
  }
): WordMatchEvaluation {
  if (!queryTokens.normalizedQuery) {
    return {
      score: 0,
      matchedTerms: [],
      matchedPhrases: [],
      exactIdHits: 0,
      substantiveHitCount: 0,
      structuralHitCount: 0,
      coverageRatio: 0,
    };
  }

  const normalizedFields = fields
    .map((f) => {
      const norm = normalizeLegalText(f.text);
      const wordSet = new Set(norm.split(" ").filter(Boolean));
      const stemSet = new Set<string>();
      for (const w of wordSet) {
        for (const s of getTokenStems(w)) {
          stemSet.add(s);
        }
      }
      return {
        label: f.label,
        norm,
        weight: f.weight,
        wordSet,
        stemSet,
      };
    })
    .filter((f) => f.norm.length > 0);

  const combinedNorm = normalizedFields.map((f) => f.norm).join(" ");
  let score = 0;
  const matchedTerms: string[] = [];
  const matchedPhrases: string[] = [];
  let exactIdHits = 0;
  let substantiveHitCount = 0;
  let structuralHitCount = 0;

  // 1. Exact Case Number match
  if (options?.candidateDecisionNumber) {
    const decNorm = normalizeLegalText(options.candidateDecisionNumber);
    for (const cNo of queryTokens.caseNumbers) {
      if (containsWholeIdentifier(decNorm, cNo)) {
        score += 38;
        exactIdHits++;
        if (!matchedTerms.includes(cNo)) matchedTerms.push(cNo);
      }
    }
  }

  // 2. Exact Proclamation / Regulation Number match
  if (options?.candidateProclamationNumber) {
    const procNorm = normalizeLegalText(options.candidateProclamationNumber);
    for (const pNo of queryTokens.proclamationNumbers) {
      const pNorm = normalizeLegalText(pNo);
      const pBase = pNorm.split("/")[0];
      if (
        containsWholeIdentifier(procNorm, pNorm) ||
        (pBase.length >= 2 && containsWholeIdentifier(procNorm, pBase))
      ) {
        score += 36;
        exactIdHits++;
        if (!matchedTerms.includes(pNo)) matchedTerms.push(pNo);
      }
    }
  }

  // 3. Exact Article Number match (boundary-safe!)
  const candArtText = normalizeLegalText((options?.candidateArticleNumbers || []).join(" "));
  for (const artNo of queryTokens.articleNumbers) {
    const hasFieldArt =
      candArtText.length > 0 &&
      (containsWholeIdentifier(candArtText, artNo) ||
        containsWholeIdentifier(candArtText, `kwt ${artNo}`) ||
        containsWholeIdentifier(candArtText, `art ${artNo}`));
    const hasContextualTextArt = new RegExp(
      `(?:kwt|keeyyata|keewwata|art|article|አንቀጽ|አንቀፅ)[.\\s]*${escapeRegExp(artNo)}(?:$|[^\\d])`
    ).test(combinedNorm);

    if (hasFieldArt || hasContextualTextArt) {
      score += 20;
      exactIdHits++;
      if (!matchedTerms.includes(`Kwt. ${artNo}`)) matchedTerms.push(`Kwt. ${artNo}`);
    }
  }

  // 4. Substantive query words & morphological stems
  for (const qTok of queryTokens.substantiveTokens) {
    const qStems = getTokenStems(qTok);
    let bestFieldScore = 0;
    let isExactMatch = false;

    for (const field of normalizedFields) {
      if (field.wordSet.has(qTok) || (qTok.length >= 4 && field.norm.includes(qTok))) {
        const pts = field.wordSet.has(qTok) ? field.weight * 1.3 : field.weight;
        if (pts > bestFieldScore) {
          bestFieldScore = pts;
          isExactMatch = true;
        }
      } else {
        const stemMatched = qStems.some(
          (qs) => qs.length >= 3 && (field.stemSet.has(qs) || field.wordSet.has(qs))
        );
        if (stemMatched) {
          const pts = field.weight * 0.9;
          if (pts > bestFieldScore) bestFieldScore = pts;
        }
      }
    }

    if (bestFieldScore > 0) {
      score += bestFieldScore;
      substantiveHitCount++;
      matchedTerms.push(isExactMatch ? qTok : `${qTok}*`);
    }
  }

  // 5. Low-weight structural terms (contribute gently so generic words don't dominate)
  for (const sTok of queryTokens.structuralTokens) {
    const hitField = normalizedFields.find((f) => f.wordSet.has(sTok));
    if (hitField) {
      score += Math.min(1.2, hitField.weight * 0.15);
      structuralHitCount++;
      if (!matchedTerms.includes(sTok)) matchedTerms.push(sTok);
    }
  }

  // 6. Bigram / multi-word phrase coherence bonus
  for (const bigram of queryTokens.bigrams) {
    for (const field of normalizedFields) {
      if (field.norm.includes(bigram)) {
        score += Math.min(10, field.weight * 0.9);
        if (!matchedPhrases.includes(bigram)) matchedPhrases.push(bigram);
        break;
      }
    }
  }

  const totalSubstantive = queryTokens.substantiveTokens.length;
  const coverageRatio =
    totalSubstantive > 0
      ? Number((substantiveHitCount / totalSubstantive).toFixed(2))
      : exactIdHits > 0
        ? 1
        : 0;

  return {
    score: Number(score.toFixed(2)),
    matchedTerms,
    matchedPhrases,
    exactIdHits,
    substantiveHitCount,
    structuralHitCount,
    coverageRatio,
  };
}
