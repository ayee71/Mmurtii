import {
  FEDERAL_REFERENCE_INSTRUMENTS,
  findFederalInstrumentByNumber,
} from '../shared/federalReferenceDatabase';

/**
 * Service utility for regex-scanning legal text for standard Ethiopian proclamation formats
 * (e.g. 'Proclamation No. 123/2010', 'Labsii Lakk. 1156/2019', 'አዋጅ ቁጥር 123/2010')
 * and providing interactive summaries and lookup data.
 */

export interface ProclamationSummary {
  proclamationNumber: string;
  canonicalNumber?: string;
  numberEC?: string;
  status?: 'active' | 'amended' | 'repealed' | 'superseded';
  repealedBy?: string;
  title: {
    om: string;
    am: string;
    en: string;
  };
  summary: {
    om: string;
    am: string;
    en: string;
  };
  yearEnacted: number;
}

// Database of Ethiopian Proclamations & Major Codes (supports both G.C. and E.C. numbers)
export const ETHIOPIAN_PROCLAMATIONS_DB: Record<string, ProclamationSummary> = {};

for (const inst of FEDERAL_REFERENCE_INSTRUMENTS) {
  const entry: ProclamationSummary = {
    proclamationNumber: inst.canonicalNumber,
    canonicalNumber: inst.canonicalNumber,
    numberEC: inst.numberEC,
    status: inst.status,
    repealedBy: inst.repealedBy,
    title: inst.title,
    summary: inst.summary,
    yearEnacted: inst.yearGC,
  };
  ETHIOPIAN_PROCLAMATIONS_DB[inst.canonicalNumber] = entry;
  if (inst.numberEC && !ETHIOPIAN_PROCLAMATIONS_DB[inst.numberEC]) {
    ETHIOPIAN_PROCLAMATIONS_DB[inst.numberEC] = entry;
  }
}

export interface ScannedProclamationMatch {
  raw: string;
  proclamationNumber: string;
  summaryData?: ProclamationSummary;
  index: number;
  length: number;
}

/**
 * Scans legal text using regular expressions to detect standard Ethiopian Proclamation citations
 * (e.g. 'Proclamation No. 1156/2019', 'Labsii Lakk. 1234/2021', 'አዋጅ ቁጥር 410/2004')
 */
export function scanProclamationsInText(text: string): ScannedProclamationMatch[] {
  if (!text) return [];

  const proclamationRegex =
    /(?:Proclamation\s+No\.?|Proc\.?\s*(?:No\.?)?|Decree\s+No\.?|Labsii\s+(?:Lakk\.?)?|Koodii\s+[A-Za-zÀ-ÿ]+\s*(?:Lakk\.?)?|አዋጅ\s*(?:ቁጥር)?)\s*(\d+\/\d{4})/gi;
  const matches: ScannedProclamationMatch[] = [];

  let match: RegExpExecArray | null;
  while ((match = proclamationRegex.exec(text)) !== null) {
    const raw = match[0];
    const num = match[1];
    const inst = findFederalInstrumentByNumber(num);
    const summaryData =
      ETHIOPIAN_PROCLAMATIONS_DB[num] ||
      (inst ? ETHIOPIAN_PROCLAMATIONS_DB[inst.canonicalNumber] : undefined);

    matches.push({
      raw,
      proclamationNumber: num,
      summaryData,
      index: match.index,
      length: raw.length,
    });
  }

  return matches;
}

/**
 * Looks up a verified proclamation summary from the local statutory dictionary (returns null if unverified).
 */
export async function fetchProclamationSummaryAsync(proclamationNum: string): Promise<ProclamationSummary | null> {
  const cleanNum = proclamationNum.trim();
  const inst = findFederalInstrumentByNumber(cleanNum);
  return (
    ETHIOPIAN_PROCLAMATIONS_DB[cleanNum] ||
    (inst ? ETHIOPIAN_PROCLAMATIONS_DB[inst.canonicalNumber] : null)
  );
}
