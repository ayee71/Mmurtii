/**
 * SEERAAI PRO — Typed Offline Vault, Directory Summary, Article Lookup & Quick Legal Notes Service
 *
 * Replaces static placeholder counts & ungrounded HTML stubs with live calculations
 * strictly bound to SEERAAI PRO's unified cassation index, federal reference database,
 * real IndexedDB offline PDF vault (`seeraai_pdf_db`), and local legal notes (`seeraai_notes`).
 */

import type { UnifiedCassationCase } from './unifiedCassationService';
import {
  FEDERAL_REFERENCE_INSTRUMENTS,
  searchFederalReferenceInstruments,
  type FederalVerifiedArticle,
  type ReferenceInstrumentSearchHit,
} from '../shared/federalReferenceDatabase';

export type OfflinePdfCategory =
  | 'published'
  | 'criminal'
  | 'seven_judges'
  | 'women_children'
  | 'unpublished'
  | 'hof'
  | 'forms';

export type DirectorySectionId =
  | OfflinePdfCategory
  | 'by_article'
  | 'fee_calc'
  | 'about'
  | 'notes';

export interface OfflinePdfRecord {
  id: string;
  category: OfflinePdfCategory;
  title: string;
  caseNo: string;
  fileName: string;
  size: number;
  dateStr: string;
  createdAt: number;
  blob: Blob;
}

export interface QuickLegalNote {
  id: string;
  text: string;
  caseNo?: string;
  dateStr: string;
  createdAt: number;
}

export interface DirectorySectionSummary {
  id: DirectorySectionId;
  group: 'decisions' | 'tools';
  featured?: boolean;
  title: { om: string; am: string; en: string };
  description: { om: string; am: string; en: string };
  indexedCount: number | null;
  userPdfCount: number;
  supportsPdf: boolean;
  keywords: string;
  accentColor: string;
}

export interface ArticleLookupHit {
  id: string;
  instrumentId: string;
  canonicalNumber: string;
  instrumentTitle: { om: string; am: string; en: string };
  jurisdiction: 'federal' | 'oromia';
  article: FederalVerifiedArticle;
}

export const OFFLINE_PDF_CATEGORIES: Record<
  OfflinePdfCategory,
  { om: string; am: string; en: string }
> = {
  published: {
    om: 'Murteewwan Ijibbaataa Maxxanfaman',
    am: 'የታተሙ የሰበር ውሳኔዎች',
    en: 'Published Cassation Rulings',
  },
  criminal: {
    om: 'Maxxansa Addaa Yakkaa',
    am: 'የወንጀል ልዩ እትም',
    en: 'Criminal Law Special Edition',
  },
  seven_judges: {
    om: 'Murteewwan Abbootii Seeraa 7',
    am: 'የ7 ዳኞች ችሎት ውሳኔዎች',
    en: 'Seven-Judge Full Bench Rulings',
  },
  women_children: {
    om: "Maxxansa Addaa Daa'immanii fi Dubartootaa",
    am: 'የሕፃናትና ሴቶች ልዩ እትም',
    en: 'Women & Children Special Edition',
  },
  unpublished: {
    om: 'Murteewwan Hin Maxxanfamne',
    am: 'ያልታተሙ የሰበር ውሳኔዎች',
    en: 'Unpublished Bench Decisions',
  },
  hof: {
    om: 'Murteewwan Mana Maree Federeeshinii',
    am: 'የፌዴሬሽን ምክር ቤት ውሳኔዎች',
    en: 'House of Federation Constitutional Rulings',
  },
  forms: {
    om: 'Unkaalee Himannaa',
    am: 'የክስና የአቤቱታ ቅጾች',
    en: 'Court Pleading Templates',
  },
};

export const STORAGE_KEY_NOTES = 'seeraai_notes';
export const STORAGE_KEY_HUB_SCALE = 'seeraai_hub_font_scale';
export const STORAGE_KEY_HUB_SURFACE = 'seeraai_hub_surface_theme';
export const PDF_DB_NAME = 'seeraai_pdf_db';
export const PDF_DB_VERSION = 1;
export const PDF_STORE_NAME = 'pdfs';
export const MAX_OFFLINE_PDF_BYTES = 50 * 1024 * 1024; // 50 MB

export function clampHubFontScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(1.25, Math.max(0.85, Number(value.toFixed(2))));
}

export function formatOfflineFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export function validatePdfFileForVault(file: {
  name: string;
  type: string;
  size: number;
}): { valid: boolean; reasonOm?: string; reasonEn?: string } {
  const lowerName = (file.name || '').toLowerCase();
  const isPdfMime = file.type === 'application/pdf' || file.type === '';
  const isPdfExt = lowerName.endsWith('.pdf');
  if (!isPdfExt && file.type !== 'application/pdf') {
    return {
      valid: false,
      reasonOm: `Faayilli "${file.name}" PDF miti. Faayila .pdf qofa galchi.`,
      reasonEn: `File "${file.name}" is not a PDF document.`,
    };
  }
  if (!isPdfMime && !isPdfExt) {
    return {
      valid: false,
      reasonOm: `Gosti faayila "${file.name}" hin deggeramu.`,
      reasonEn: `Unsupported file type for "${file.name}".`,
    };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return {
      valid: false,
      reasonOm: `Faayilli "${file.name}" duwwaa dha.`,
      reasonEn: `File "${file.name}" is empty.`,
    };
  }
  if (file.size > MAX_OFFLINE_PDF_BYTES) {
    return {
      valid: false,
      reasonOm: `Faayilli "${file.name}" 50 MB ni caala.`,
      reasonEn: `File "${file.name}" exceeds the 50 MB offline vault limit.`,
    };
  }
  return { valid: true };
}

function getCombinedCaseSearchText(c: UnifiedCassationCase): string {
  return [
    c.fileNumber,
    c.volumeLabel,
    c.category,
    c.categoryLabel.om,
    c.categoryLabel.am,
    c.categoryLabel.en,
    c.parties.om,
    c.parties.am,
    c.parties.en,
    c.legalIssue.om,
    c.legalIssue.am,
    c.legalIssue.en,
    c.bindingPrinciple.om,
    c.bindingPrinciple.am,
    c.bindingPrinciple.en,
    c.kutaa3OcrPrinciple || '',
    ...(c.keywords || []),
    ...c.statutoryProvisions,
  ]
    .join(' ')
    .toLowerCase();
}

export function filterCasesForDirectorySection(
  sectionId: OfflinePdfCategory,
  cases: UnifiedCassationCase[]
): UnifiedCassationCase[] {
  switch (sectionId) {
    case 'published':
      return cases.filter((c) => c.volume >= 1);

    case 'criminal':
      return cases.filter((c) => {
        if (c.category === 'criminal') return true;
        const txt = getCombinedCaseSearchText(c);
        return (
          txt.includes('seera yakkaa') ||
          txt.includes('sdfy') ||
          txt.includes('criminal code') ||
          txt.includes('የወንጀል')
        );
      });

    case 'seven_judges':
      return cases.filter((c) => {
        const txt = getCombinedCaseSearchText(c);
        return (
          txt.includes('abbootii seeraa 7') ||
          txt.includes('abbootii seeraa torba') ||
          txt.includes('seven judges') ||
          txt.includes('7 judges') ||
          txt.includes('full bench') ||
          txt.includes('ሰባት ዳኞች')
        );
      });

    case 'women_children':
      return cases.filter((c) => {
        if (c.category === 'family') return true;
        const txt = getCombinedCaseSearchText(c);
        return (
          txt.includes("daa'im") ||
          txt.includes('dubart') ||
          txt.includes('nafaqaa') ||
          txt.includes('gaa\'el') ||
          txt.includes('maatii') ||
          txt.includes('maintenance') ||
          txt.includes('child') ||
          txt.includes('women') ||
          txt.includes('ሕፃናት') ||
          txt.includes('ሴቶች')
        );
      });

    case 'unpublished':
      return cases.filter(
        (c) => c.volume === 0 || c.decisionDate.toLowerCase().includes('unpublished')
      );

    case 'hof':
      return cases.filter((c) => {
        const txt = getCombinedCaseSearchText(c);
        return (
          txt.includes('mana maree federeeshinii') ||
          txt.includes('house of federation') ||
          txt.includes('hiika heeraa') ||
          txt.includes('የፌዴሬሽን ምክር ቤት') ||
          txt.includes('constitutional inquiry')
        );
      });

    case 'forms':
      return [];
  }
}

export function buildRealCassationDirectorySummary(params: {
  cases: UnifiedCassationCase[];
  pdfs: Array<Pick<OfflinePdfRecord, 'category'>>;
  notesCount: number;
  verifiedArticlesCount: number;
  templatesCount: number;
}): DirectorySectionSummary[] {
  const { cases, pdfs, notesCount, verifiedArticlesCount, templatesCount } = params;

  const pdfCounts: Record<OfflinePdfCategory, number> = {
    published: 0,
    criminal: 0,
    seven_judges: 0,
    women_children: 0,
    unpublished: 0,
    hof: 0,
    forms: 0,
  };

  for (const p of pdfs) {
    if (p.category in pdfCounts) {
      pdfCounts[p.category] += 1;
    }
  }

  const publishedCount = filterCasesForDirectorySection('published', cases).length;
  const criminalCount = filterCasesForDirectorySection('criminal', cases).length;
  const sevenJudgesCount = filterCasesForDirectorySection('seven_judges', cases).length;
  const womenChildrenCount = filterCasesForDirectorySection('women_children', cases).length;
  const unpublishedCount = filterCasesForDirectorySection('unpublished', cases).length;
  const hofCount = filterCasesForDirectorySection('hof', cases).length;

  return [
    {
      id: 'published',
      group: 'decisions',
      featured: true,
      title: OFFLINE_PDF_CATEGORIES.published,
      description: {
        om: 'Murteewwan Dhaddacha Ijibbaataa Federaalaa (Jildii 1–26) fi Oromiyaa (MMWO Jildii 7–11) baafata qabatamaa keessa jiran.',
        am: 'በስርዓቱ ውስጥ የተመዘገቡ የፌዴራል (ቅጽ 1–26) እና የኦሮሚያ (ቅጽ 7–11) የሰበር ውሳኔዎች።',
        en: 'Indexed Federal (Vol. 1–26) and Oromia (MMWO Vol. 7–11) published Cassation rulings.',
      },
      indexedCount: publishedCount,
      userPdfCount: pdfCounts.published,
      supportsPdf: true,
      keywords: 'murteewwan ijibbaataa maxxanfaman jildii published federal oromia mmwo',
      accentColor: '#d97706',
    },
    {
      id: 'criminal',
      group: 'decisions',
      title: OFFLINE_PDF_CATEGORIES.criminal,
      description: {
        om: 'Murteewwan dirqisiisoo dhaddacha ijibbaataa dhimma yakkaa, adabbii fi adeemsa yakkaa irratti kennaman.',
        am: 'በወንጀል ሕግ፣ ቅጣትና ሥነ-ሥርዓት ላይ የተሰጡ አስገዳጅ የሰበር ውሳኔዎች።',
        en: 'Binding Cassation rulings on Ethiopian Criminal Code, sentencing, and criminal procedure.',
      },
      indexedCount: criminalCount,
      userPdfCount: pdfCounts.criminal,
      supportsPdf: true,
      keywords: 'yakka maxxansa addaa criminal adabbii sdfy penal',
      accentColor: '#dc2626',
    },
    {
      id: 'seven_judges',
      group: 'decisions',
      title: OFFLINE_PDF_CATEGORIES.seven_judges,
      description: {
        om: 'Murteewwan dhaddacha abbootii seeraa 7 yoo kuusaa keessa jiraatan ykn PDF dhuunfaa galchite agarsiisa.',
        am: 'የሰባት ዳኞች ችሎት ውሳኔዎች እና በግል የተጫኑ PDF ሰነዶች።',
        en: 'Full seven-judge bench rulings indexed or stored in your offline PDF vault.',
      },
      indexedCount: sevenJudgesCount,
      userPdfCount: pdfCounts.seven_judges,
      supportsPdf: true,
      keywords: 'abbootii seeraa 7 seven judges full bench dhaddacha torba',
      accentColor: '#7c3aed',
    },
    {
      id: 'women_children',
      group: 'decisions',
      title: OFFLINE_PDF_CATEGORIES.women_children,
      description: {
        om: "Murteewwan mirga daa'immanii, maatii, qooddii qabeenyaa fi dubartootaa irratti xiyyeeffatan.",
        am: 'በሕፃናት፣ ቤተሰብ፣ ንብረት ክፍፍልና ሴቶች መብት ላይ የተሰጡ ውሳኔዎች።',
        en: 'Decisions protecting family, child best-interest, maintenance, and women property rights.',
      },
      indexedCount: womenChildrenCount,
      userPdfCount: pdfCounts.women_children,
      supportsPdf: true,
      keywords: "daa'imman dubartoota maatii family children women nafaqaa",
      accentColor: '#be185d',
    },
    {
      id: 'unpublished',
      group: 'decisions',
      title: OFFLINE_PDF_CATEGORIES.unpublished,
      description: {
        om: 'Murteewwan jildii idilee hin maxxanfamne kan Archive Telegram ykn PDF dhuunfaa keetti kuufatte.',
        am: 'በመደበኛ ቅጽ ያልታተሙ ውሳኔዎችና የራስዎ የግል PDF መዝገቦች።',
        en: 'Unpublished court decisions from archived feeds or your personal offline PDF vault.',
      },
      indexedCount: unpublishedCount,
      userPdfCount: pdfCounts.unpublished,
      supportsPdf: true,
      keywords: 'hin maxxanfamne unpublished archive pdf dhuunfaa',
      accentColor: '#b45309',
    },
    {
      id: 'hof',
      group: 'decisions',
      title: OFFLINE_PDF_CATEGORIES.hof,
      description: {
        om: 'Murteewwan hiika heera mootummaa Mana Maree Federeeshinii fi PDF kuusaa keessaa.',
        am: 'የፌዴሬሽን ምክር ቤት ሕገ-መንግሥታዊ ትርጉም ውሳኔዎችና የተቀመጡ PDF ሰነዶች።',
        en: 'Constitutional interpretation rulings by the House of Federation and uploaded PDFs.',
      },
      indexedCount: hofCount,
      userPdfCount: pdfCounts.hof,
      supportsPdf: true,
      keywords: 'mana maree federeeshinii hof heera constitutional federation',
      accentColor: '#2563eb',
    },
    {
      id: 'by_article',
      group: 'decisions',
      title: {
        om: 'Keewwataan Barbaadi',
        am: 'በአንቀጽ ፈልግ',
        en: 'Search by Legal Article',
      },
      description: {
        om: 'Lakkoofsa keewwataa (fkn: 1723, 323, 6, 39) ykn labsii barreessitee tumaalee mirkanaa\'oo fi murteewwan walqabatan argadhu.',
        am: 'የሕግ አንቀጽ ቁጥር ወይም አዋጅ በመጻፍ የተረጋገጡ ድንጋጌዎችንና ውሳኔዎችን ይፈልጉ።',
        en: 'Search exact statutory articles across Federal Codes, Proclamations, and linked Cassation cases.',
      },
      indexedCount: verifiedArticlesCount,
      userPdfCount: 0,
      supportsPdf: false,
      keywords: 'keewwataan barbaadi baafata keewwata seeraa article statute civil criminal',
      accentColor: '#059669',
    },
    {
      id: 'forms',
      group: 'tools',
      title: OFFLINE_PDF_CATEGORIES.forms,
      description: {
        om: 'Unkaalee himannaa, deebii, ol-iyyannoo fi waliigaltee qophaa\'oo SEERAAI PRO akkasumas PDF foormii dhuunfaa.',
        am: 'በSEERAAI PRO የተዘጋጁ የክስ፣ የመልስና የውል ቅጾች እንዲሁም የግል PDF ቅጾች።',
        en: 'Ready pleading, appeal, and legal contract templates plus your uploaded PDF forms.',
      },
      indexedCount: templatesCount,
      userPdfCount: pdfCounts.forms,
      supportsPdf: true,
      keywords: 'unkaalee himannaa foormii templates pleading appeal',
      accentColor: '#0f766e',
    },
    {
      id: 'fee_calc',
      group: 'tools',
      title: {
        om: 'Herrega Kaffaltii Abbaa Seerummaa',
        am: 'የዳኝነት ክፍያ ማስያ',
        en: 'Statutory Court Fee Calculator',
      },
      description: {
        om: 'Shallaggii dhugaa bu\'uura Dambii Kaffaltii Tajaajila Abbaa Seerummaa Manneen Murtii Oromiyaa Bara 2015/2016.',
        am: 'በኦሮሚያ ፍርድ ቤቶች የዳኝነት አገልግሎት ክፍያ ደንብ 2015/2016 መሠረት የሚሰላ ትክክለኛ ስሌት።',
        en: 'Progressive statutory fee calculation under Oromia Court Fee Regulation 2015/2016.',
      },
      indexedCount: null,
      userPdfCount: 0,
      supportsPdf: false,
      keywords: 'herrega kaffaltii abbaa seerummaa dambii 2015 court fee calculator',
      accentColor: '#16a34a',
    },
    {
      id: 'notes',
      group: 'tools',
      title: {
        om: 'Yaadannoo Koo',
        am: 'ማስታወሻዎቼ',
        en: 'My Legal Notes',
      },
      description: {
        om: 'Yaadannoo falmii fi galmeewwan dhaddachaa offline keessatti ol-kaa\'uuf fi barbaaduuf.',
        am: 'የችሎትና የመዝገብ ማስታወሻዎችን ከመስመር ውጭ ለማስቀመጥና ለመፈለግ።',
        en: `Private offline legal notes and case reminders (${notesCount} saved).`,
      },
      indexedCount: notesCount,
      userPdfCount: 0,
      supportsPdf: false,
      keywords: 'yaadannoo koo notes galmee case reminders',
      accentColor: '#0284c7',
    },
    {
      id: 'about',
      group: 'tools',
      title: {
        om: "Waa'ee Baafataa fi Madda Seeraa",
        am: 'ስለ መረጃ ምንጮችና አጠቃቀም',
        en: 'Sources & Offline Notice',
      },
      description: {
        om: 'Ibsa qabatamaa madda murteewwan Federaalaa fi Oromiyaa, kuusaa PDF offline (IndexedDB) fi mirkaneessa wabii.',
        am: 'ስለ ፌዴራልና ኦሮሚያ የውሳኔ ምንጮች እና ከመስመር ውጭ (IndexedDB) አጠቃቀም መረጃ።',
        en: 'Verified Federal/Oromia provenance standards and offline IndexedDB vault guidance.',
      },
      indexedCount: null,
      userPdfCount: 0,
      supportsPdf: false,
      keywords: "waa'ee keenya madda seeraa provenance offline indexeddb",
      accentColor: '#1d4ed8',
    },
  ];
}

export function searchVerifiedArticlesAndCases(
  query: string,
  cases: UnifiedCassationCase[],
  maxArticles = 30,
  maxCases = 30
): {
  articles: ArticleLookupHit[];
  cases: UnifiedCassationCase[];
} {
  const raw = (query || '').trim().toLowerCase();
  if (!raw) {
    // Return flagship verified articles as starter index when empty
    const starter: ArticleLookupHit[] = [];
    for (const inst of FEDERAL_REFERENCE_INSTRUMENTS.slice(0, 6)) {
      for (const art of inst.verifiedArticles.slice(0, 3)) {
        starter.push({
          id: `${inst.id}_${art.articleNumber}`,
          instrumentId: inst.id,
          canonicalNumber: inst.canonicalNumber,
          instrumentTitle: inst.title,
          jurisdiction: inst.jurisdiction,
          article: art,
        });
        if (starter.length >= 12) break;
      }
      if (starter.length >= 12) break;
    }
    return { articles: starter, cases: [] };
  }

  const normalizedQuery = raw
    .replace(/\b(?:kwt|k|art|article|keeyyata|anqats|አንቀጽ)\.?\s*(\d+)/gi, '$1')
    .trim();
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  const matchedInstruments = new Set<string>(
    searchFederalReferenceInstruments({ query: raw }).map(
      (hit: ReferenceInstrumentSearchHit) => hit.instrument.id
    )
  );

  const articleHits: Array<{ score: number; hit: ArticleLookupHit }> = [];

  for (const inst of FEDERAL_REFERENCE_INSTRUMENTS) {
    const instText = [
      inst.canonicalNumber,
      inst.title.om,
      inst.title.am,
      inst.title.en,
      ...inst.aliases,
      ...inst.keywords,
    ]
      .join(' ')
      .toLowerCase();

    for (const art of inst.verifiedArticles) {
      const artNumClean = art.articleNumber.toLowerCase();
      const artHaystack = [
        artNumClean,
        art.label.om,
        art.label.am,
        art.label.en,
        art.title.om,
        art.title.am,
        art.title.en,
        art.ruleSummary.om,
        art.ruleSummary.am,
        art.ruleSummary.en,
        instText,
      ]
        .join(' ')
        .toLowerCase();

      const allMatch = tokens.every((tok) => artHaystack.includes(tok));
      if (!allMatch) continue;

      let score = matchedInstruments.has(inst.id) ? 2 : 0;
      if (tokens.some((tok) => artNumClean === tok || artNumClean.startsWith(`${tok}(`))) {
        score += 10;
      } else if (tokens.some((tok) => artNumClean.includes(tok))) {
        score += 4;
      }

      articleHits.push({
        score,
        hit: {
          id: `${inst.id}_${art.articleNumber}`,
          instrumentId: inst.id,
          canonicalNumber: inst.canonicalNumber,
          instrumentTitle: inst.title,
          jurisdiction: inst.jurisdiction,
          article: art,
        },
      });
    }
  }

  articleHits.sort((a, b) => b.score - a.score);

  const matchedCases = cases
    .filter((c) => {
      const caseHaystack = [
        c.fileNumber,
        c.volumeLabel,
        c.parties.om,
        c.legalIssue.om,
        c.bindingPrinciple.om,
        ...c.statutoryProvisions,
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((tok) => caseHaystack.includes(tok));
    })
    .slice(0, maxCases);

  return {
    articles: articleHits.slice(0, maxArticles).map((x) => x.hit),
    cases: matchedCases,
  };
}

export function searchVaultAndNotes(
  query: string,
  pdfs: OfflinePdfRecord[],
  notes: QuickLegalNote[]
): {
  pdfs: OfflinePdfRecord[];
  notes: QuickLegalNote[];
} {
  const q = (query || '').trim().toLowerCase();
  if (!q) {
    return { pdfs, notes };
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  return {
    pdfs: pdfs.filter((p) => {
      const cat = OFFLINE_PDF_CATEGORIES[p.category];
      const text = [p.title, p.caseNo, p.fileName, p.dateStr, cat?.om || '', cat?.en || '']
        .join(' ')
        .toLowerCase();
      return tokens.every((tok) => text.includes(tok));
    }),
    notes: notes.filter((n) => {
      const text = [n.text, n.caseNo || '', n.dateStr].join(' ').toLowerCase();
      return tokens.every((tok) => text.includes(tok));
    }),
  };
}

export function loadQuickLegalNotes(): QuickLegalNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NOTES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((n) => n && typeof n.text === 'string' && n.text.trim().length > 0)
      .map((n, idx) => ({
        id: String(n.id || `note_${idx}_${Date.now()}`),
        text: String(n.text),
        caseNo: typeof n.caseNo === 'string' ? n.caseNo : undefined,
        dateStr: String(n.dateStr || n.date || new Date().toLocaleDateString('en-GB')),
        createdAt: typeof n.createdAt === 'number' ? n.createdAt : Date.now() - idx,
      }));
  } catch {
    return [];
  }
}

export function saveQuickLegalNotes(notes: QuickLegalNote[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_NOTES, JSON.stringify(notes));
  } catch {
    // Ignore quota errors cleanly
  }
}

// -----------------------------------------------------------------------------
// IndexedDB Offline PDF Vault (`seeraai_pdf_db`)
// -----------------------------------------------------------------------------
let cachedPdfDb: IDBDatabase | null = null;

export function openOfflinePdfDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (cachedPdfDb) {
      resolve(cachedPdfDb);
      return;
    }
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB hin deggeramu (Unsupported in this environment).'));
      return;
    }
    const req = window.indexedDB.open(PDF_DB_NAME, PDF_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PDF_STORE_NAME)) {
        const store = db.createObjectStore(PDF_STORE_NAME, { keyPath: 'id' });
        store.createIndex('category', 'category', { unique: false });
      }
    };
    req.onsuccess = () => {
      cachedPdfDb = req.result;
      resolve(cachedPdfDb);
    };
    req.onerror = () => {
      reject(req.error || new Error('Kuusaa PDF offline banuun hin danda\'amne.'));
    };
  });
}

export async function listOfflinePdfs(): Promise<OfflinePdfRecord[]> {
  try {
    const db = await openOfflinePdfDb();
    return await new Promise<OfflinePdfRecord[]>((resolve, reject) => {
      const tx = db.transaction(PDF_STORE_NAME, 'readonly');
      const req = tx.objectStore(PDF_STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = ((req.result || []) as OfflinePdfRecord[]).sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function putOfflinePdfRecord(record: OfflinePdfRecord): Promise<OfflinePdfRecord> {
  const db = await openOfflinePdfDb();
  return await new Promise<OfflinePdfRecord>((resolve, reject) => {
    const tx = db.transaction(PDF_STORE_NAME, 'readwrite');
    tx.objectStore(PDF_STORE_NAME).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error || new Error('PDF kuusuun hin milkoofne.'));
  });
}

export async function removeOfflinePdfRecord(id: string): Promise<void> {
  const db = await openOfflinePdfDb();
  return await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PDF_STORE_NAME, 'readwrite');
    tx.objectStore(PDF_STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('PDF haquun hin milkoofne.'));
  });
}
