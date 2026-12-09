import {
  OROMIA_CASSATION_VOL_7_TO_11_SOURCE_FILE,
  OROMIA_CASSATION_VOL_7_TO_11,
  type OromiaCassationVol7To11Record,
} from '../data/oromiaCassationVol7To11Index';

export interface ClientOromiaFullText {
  fileNumber: string;
  volume: number;
  decisionDate: string;
  pdfPages: string;
  headerText: string;
  murtiiText: string;
  ajajaText: string;
  dissentText: string;
  fullText: string;
  record?: OromiaCassationVol7To11Record;
}

const clientCache = new Map<string, ClientOromiaFullText>();
let staticCorpusIndexPromise: Promise<Map<string, ClientOromiaFullText>> | null = null;

function splitBlockSections(
  fileNumber: string,
  volume: number,
  decisionDate: string,
  pdfPages: string,
  body: string
): ClientOromiaFullText {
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

  const record = OROMIA_CASSATION_VOL_7_TO_11.find((r) => r.fileNumber === fileNumber);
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
    record,
  };
}

async function loadFromStaticTxt(): Promise<Map<string, ClientOromiaFullText>> {
  if (staticCorpusIndexPromise) return staticCorpusIndexPromise;

  staticCorpusIndexPromise = (async () => {
    const map = new Map<string, ClientOromiaFullText>();
    const res = await fetch(OROMIA_CASSATION_VOL_7_TO_11_SOURCE_FILE);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const rawText = await res.text();
    const k2Start = rawText.indexOf('KUTAA 2: MURTIILEE');
    const k3Start = rawText.indexOf('KUTAA 3: BAAFATA HIIKOO SEERAA');
    if (k2Start === -1 || k3Start === -1) return map;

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
      const parsed = splitBlockSections(fileNumber, volume, decisionDate, pdfPages, body);
      map.set(fileNumber, parsed);
      clientCache.set(fileNumber, parsed);
    }
    return map;
  })();

  return staticCorpusIndexPromise;
}

/**
 * Fetches verbatim full judgment sections (Header, Murtii, Ajaja, YAADA ADDAA) for any
 * MMWO Vol 7-11 decision on demand without bloating the initial Vite bundle.
 */
export async function fetchOromiaVol7To11FullText(
  fileNumber: string
): Promise<ClientOromiaFullText | null> {
  const cleanFn = String(fileNumber || '').trim();
  if (!cleanFn) return null;

  const cached = clientCache.get(cleanFn);
  if (cached) return cached;

  // 1. Try fast single-case backend API first
  try {
    const resp = await fetch(`/api/cassation/mmwo-vol7-11/${encodeURIComponent(cleanFn)}`);
    if (resp.ok) {
      const json = await resp.json();
      if (json?.ok && json?.sections) {
        const result: ClientOromiaFullText = {
          fileNumber: json.sections.fileNumber,
          volume: json.sections.volume,
          decisionDate: json.sections.decisionDate,
          pdfPages: json.sections.pdfPages,
          headerText: json.sections.headerText || '',
          murtiiText: json.sections.murtiiText || '',
          ajajaText: json.sections.ajajaText || '',
          dissentText: json.sections.dissentText || '',
          fullText: json.sections.fullText || '',
          record: json.record,
        };
        clientCache.set(cleanFn, result);
        return result;
      }
    }
  } catch {
    // Fallback cleanly to static public asset file
  }

  // 2. Fallback to static public asset
  try {
    const map = await loadFromStaticTxt();
    return map.get(cleanFn) || null;
  } catch (err) {
    console.warn('[fetchOromiaVol7To11FullText] Failed to load full judgment text:', err);
    return null;
  }
}
