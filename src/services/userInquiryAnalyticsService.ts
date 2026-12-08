/**
 * SEERAAI PRO — User Legal Inquiry Analytics Service
 *
 * Tracks, categorizes, and aggregates user legal inquiries across Ethiopian
 * Federal and Oromia Regional jurisdictions, providing normalized dataset
 * structures optimized for Recharts visualizations.
 */

import { Language } from '../i18n/translations';
import { getRecentSearches, getUserScopedKey } from './storage';

export type LegalInquiryCategory =
  | 'labor'
  | 'land_property'
  | 'contracts_commercial'
  | 'family_inheritance'
  | 'criminal_procedure'
  | 'cassation_civil'
  | 'constitutional_admin'
  | 'general_statutory';

export interface UserLegalInquiry {
  id: string;
  userId?: string;
  query: string;
  category: LegalInquiryCategory;
  categoryLabel: {
    om: string;
    am: string;
    en: string;
  };
  timestamp: number; // Unix ms
  dateString: string; // YYYY-MM-DD
  hourOfDay: number; // 0-23
  jurisdiction: 'federal' | 'oromia' | 'both';
  groundedSourcesCount: number;
  responseDurationMs?: number;
  status: 'grounded' | 'completed' | 'in_progress';
}

export interface CategoryDistributionItem {
  key: LegalInquiryCategory;
  name: string;
  nameOm: string;
  nameAm: string;
  count: number;
  percentage: number;
  color: string;
}

export interface FrequencyTimelinePoint {
  date: string;
  dayLabel: string;
  totalInquiries: number;
  labor: number;
  land_property: number;
  contracts_commercial: number;
  criminal_procedure: number;
  cassation_civil: number;
  others: number;
}

export interface JurisdictionDistributionPoint {
  jurisdiction: string;
  labelOm: string;
  labelAm: string;
  labelEn: string;
  count: number;
  fill: string;
}

export interface InquiryKpiSummary {
  totalInquiries: number;
  topCategoryKey: LegalInquiryCategory;
  topCategoryLabel: { om: string; am: string; en: string };
  avgDailyCount: number;
  groundedRate: number; // percentage e.g. 94.5
  activeDaysCount: number;
  mostActiveDay: string;
}

const STORAGE_INQUIRY_JOURNAL_KEY = 'seera_user_legal_inquiries_journal_v2';

export const CATEGORY_COLOR_MAP: Record<LegalInquiryCategory, string> = {
  labor: '#f59e0b', // Amber
  land_property: '#10b981', // Emerald
  contracts_commercial: '#38bdf8', // Sky Blue
  family_inheritance: '#ec4899', // Pink
  criminal_procedure: '#ef4444', // Red
  cassation_civil: '#8b5cf6', // Violet
  constitutional_admin: '#6366f1', // Indigo
  general_statutory: '#94a3b8', // Slate
};

export const CATEGORY_LABELS_MAP: Record<
  LegalInquiryCategory,
  { om: string; am: string; en: string }
> = {
  labor: {
    om: 'Seera Hojjetaa fi Hojjechiisaa',
    am: 'የአሠሪና ሠራተኛ ሕግ',
    en: 'Labor & Employment',
  },
  land_property: {
    om: 'Lafa fi Qabiyyee Qabeenyaa',
    am: 'የመሬትና የንብረት ይዞታ',
    en: 'Land & Real Property',
  },
  contracts_commercial: {
    om: 'Waliigaltee fi Daldala',
    am: 'ውል እና የንግድ ሕግ',
    en: 'Contracts & Commercial',
  },
  family_inheritance: {
    om: 'Maatii, Fuudha fi Dhaala',
    am: 'የቤተሰብ፣ ጋብቻ እና ውርስ ሕግ',
    en: 'Family & Inheritance',
  },
  criminal_procedure: {
    om: 'Seera Yakkaa fi Qorannoo',
    am: 'የወንጀል ሕግ እና ሥነ-ሥርዓት',
    en: 'Criminal Law & Procedure',
  },
  cassation_civil: {
    om: 'Dhaddacha Ijibbaataa fi Falmii Siivilii',
    am: 'የሰበር ችሎት እና ፍትሐብሔር',
    en: 'Cassation & Civil Procedure',
  },
  constitutional_admin: {
    om: 'Heera fi Aangoo Bulchiinsaa',
    am: 'ሕገ-መንግሥታዊ እና አስተዳደር',
    en: 'Constitutional & Administrative',
  },
  general_statutory: {
    om: 'Seera Waliigalaa & Qorannoo',
    am: 'አጠቃላይ የሕግ ጥናት',
    en: 'General Statutory Inquiries',
  },
};

/**
 * Categorizes a raw user inquiry query string using trilingual keyword heuristics.
 */
export function categorizeLegalQuery(query: string): LegalInquiryCategory {
  const q = query.toLowerCase();

  // Labor & Employment
  if (
    /hojjat|hojjechiis|mindaa|ari'am|labsii 1156|1156\/2011|severance|dismissal|employment|labor|labour|ሠራተኛ|አሠሪ|የስራ ውል|ማባረር/.test(
      q
    )
  ) {
    return 'labor';
  }

  // Land & Real Property
  if (
    /lafa|qabiyyee|baadiyyaa|magaalaa|labsii 248|248\/2015|130\/1999|qonnaa|land|property|lease|real estate|መሬት|ይዞታ|የገጠር መሬት|የከተማ ሊዝ/.test(
      q
    )
  ) {
    return 'land_property';
  }

  // Contracts & Commercial
  if (
    /waliigal|kireess|daldala|liqii|baankii|contract|commercial|breach|agreement|lease agreement|ውል|ንግድ|ኪራይ|ብድር|የንግድ ሕግ/.test(
      q
    )
  ) {
    return 'contracts_commercial';
  }

  // Family & Inheritance
  if (
    /maatii|dhaala|fuudha|heeruma|wal-hiik|walhiik|ijoollee|family|inheritance|succession|divorce|marriage|child custody|ቤተሰብ|ውርስ|ጋብቻ|ፍቺ|የልጆች አስተዳደግ/.test(
      q
    )
  ) {
    return 'family_inheritance';
  }

  // Criminal Procedure
  if (
    /yakka|yakkamaa|hidhaa|wabii|adabbii|turtii|qorannoo poolisii|criminal|penal|bail|arrest|custody|warrant|ወንጀል|ዋስትና|እስር|የወንጀል ምርመራ/.test(
      q
    )
  ) {
    return 'criminal_procedure';
  }

  // Cassation & Civil Procedure
  if (
    /dhaddacha|ijibbaata|galmee|jildii|oliyyannoo|murtii bu'uuraa|sdfhh|kwt 80|cassation|precedent|ratio decidendi|civil procedure|ሰበር|ሰበር ሰሚ|የሰበር መዝገብ|ይግባኝ|ፍትሐብሔር ሥነ-ሥርዓት/.test(
      q
    )
  ) {
    return 'cassation_civil';
  }

  // Constitutional & Administrative
  if (
    /heera|aangoo|mirga namoomaa|bulchiinsa|paarlaamaa|caffee|constitution|constitutional|human rights|administrative law|ሕገ መንግሥት|የሰብዓዊ መብት|የአስተዳደር ስልጣን/.test(
      q
    )
  ) {
    return 'constitutional_admin';
  }

  return 'general_statutory';
}

/**
 * Loads all real user legal inquiries, combining local journal and recent searches,
 * excluding any legacy synthetic seed entries.
 */
export function getAllUserLegalInquiries(): UserLegalInquiry[] {
  if (typeof window === 'undefined') return [];

  const scopedKey = getUserScopedKey(STORAGE_INQUIRY_JOURNAL_KEY);
  let journal: UserLegalInquiry[] = [];

  try {
    const raw = localStorage.getItem(scopedKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        journal = parsed.filter((item) => !String(item?.id || '').startsWith('seed_inquiry_'));
      }
    }
  } catch (err) {
    console.warn('[InquiryAnalytics] Failed reading journal cache', err);
  }

  // Merge real RecentSearches entries
  const recentSearches = getRecentSearches();
  const existingQueries = new Set(journal.map((j) => j.query.trim().toLowerCase()));

  for (const s of recentSearches) {
    const qLower = s.query.trim().toLowerCase();
    if (!existingQueries.has(qLower)) {
      existingQueries.add(qLower);
      const cat = categorizeLegalQuery(s.query);
      const d = new Date(s.timestamp);
      journal.push({
        id: s.id,
        query: s.query,
        category: cat,
        categoryLabel: CATEGORY_LABELS_MAP[cat],
        timestamp: s.timestamp,
        dateString: d.toISOString().split('T')[0],
        hourOfDay: d.getHours(),
        jurisdiction: s.query.toLowerCase().includes('oromi') ? 'oromia' : 'both',
        groundedSourcesCount: typeof s.resultCount === 'number' ? s.resultCount : 0,
        status: typeof s.resultCount === 'number' && s.resultCount > 0 ? 'grounded' : 'completed',
      });
    }
  }

  // Sort chronologically descending (newest first)
  journal.sort((a, b) => b.timestamp - a.timestamp);
  return journal;
}

/**
 * Records a new legal inquiry made by the user in real time.
 */
export function recordUserLegalInquiry(
  query: string,
  options?: {
    jurisdiction?: 'federal' | 'oromia' | 'both';
    sourcesCount?: number;
    durationMs?: number;
  }
): UserLegalInquiry {
  const trimmed = query.trim();
  const category = categorizeLegalQuery(trimmed);
  const now = Date.now();
  const d = new Date(now);
  const sourcesCount = typeof options?.sourcesCount === 'number' ? options.sourcesCount : 0;

  const entry: UserLegalInquiry = {
    id: `inq_${now}_${crypto.randomUUID().slice(0, 6)}`,
    query: trimmed,
    category,
    categoryLabel: CATEGORY_LABELS_MAP[category],
    timestamp: now,
    dateString: d.toISOString().split('T')[0],
    hourOfDay: d.getHours(),
    jurisdiction: options?.jurisdiction || (trimmed.toLowerCase().includes('oromi') ? 'oromia' : 'both'),
    groundedSourcesCount: sourcesCount,
    responseDurationMs: options?.durationMs,
    status: sourcesCount > 0 ? 'grounded' : 'completed',
  };

  if (typeof window !== 'undefined') {
    try {
      const scopedKey = getUserScopedKey(STORAGE_INQUIRY_JOURNAL_KEY);
      const raw = localStorage.getItem(scopedKey);
      const parsed: UserLegalInquiry[] = raw ? JSON.parse(raw) : [];
      const existing = Array.isArray(parsed)
        ? parsed.filter((item) => !String(item?.id || '').startsWith('seed_inquiry_'))
        : [];
      const filtered = existing.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase());
      const updated = [entry, ...filtered].slice(0, 100);
      localStorage.setItem(scopedKey, JSON.stringify(updated));

      window.dispatchEvent(new CustomEvent('seera:inquiry_logged', { detail: entry }));
    } catch (e) {
      console.warn('[InquiryAnalytics] Failed to save inquiry journal', e);
    }
  }

  return entry;
}

/**
 * Returns timeline frequency data aggregated per day for the requested time window (e.g. 7, 14, 30 days).
 */
export function getInquiryFrequencyTimeline(days = 14): FrequencyTimelinePoint[] {
  const all = getAllUserLegalInquiries();
  const result: FrequencyTimelinePoint[] = [];

  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const targetDate = new Date(now.getTime() - i * 86400000);
    const dateStr = targetDate.toISOString().split('T')[0];

    const dayName = targetDate.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });

    const dayItems = all.filter((item) => item.dateString === dateStr);

    let labor = 0;
    let land = 0;
    let contracts = 0;
    let criminal = 0;
    let cassation = 0;
    let others = 0;

    for (const item of dayItems) {
      switch (item.category) {
        case 'labor':
          labor++;
          break;
        case 'land_property':
          land++;
          break;
        case 'contracts_commercial':
          contracts++;
          break;
        case 'criminal_procedure':
          criminal++;
          break;
        case 'cassation_civil':
          cassation++;
          break;
        default:
          others++;
          break;
      }
    }

    result.push({
      date: dateStr,
      dayLabel: dayName,
      totalInquiries: dayItems.length,
      labor,
      land_property: land,
      contracts_commercial: contracts,
      criminal_procedure: criminal,
      cassation_civil: cassation,
      others,
    });
  }

  return result;
}

/**
 * Returns the percentage and count distribution of inquiries grouped by category.
 */
export function getCategoryDistribution(
  currentLang: Language = 'om',
  inquiries?: UserLegalInquiry[]
): CategoryDistributionItem[] {
  const items = inquiries || getAllUserLegalInquiries();
  const total = items.length || 1;

  const counts: Record<LegalInquiryCategory, number> = {
    labor: 0,
    land_property: 0,
    contracts_commercial: 0,
    family_inheritance: 0,
    criminal_procedure: 0,
    cassation_civil: 0,
    constitutional_admin: 0,
    general_statutory: 0,
  };

  for (const item of items) {
    counts[item.category] = (counts[item.category] || 0) + 1;
  }

  const categories: LegalInquiryCategory[] = [
    'labor',
    'land_property',
    'contracts_commercial',
    'cassation_civil',
    'criminal_procedure',
    'family_inheritance',
    'constitutional_admin',
    'general_statutory',
  ];

  return categories.map((catKey) => {
    const count = counts[catKey];
    const pct = Math.round((count / total) * 100);
    const labels = CATEGORY_LABELS_MAP[catKey];

    const localizedName =
      currentLang === 'am' ? labels.am : currentLang === 'en' ? labels.en : labels.om;

    return {
      key: catKey,
      name: localizedName,
      nameOm: labels.om,
      nameAm: labels.am,
      count,
      percentage: pct,
      color: CATEGORY_COLOR_MAP[catKey],
    };
  });
}

/**
 * Returns breakdown by legal jurisdiction (Federal vs Oromia Regional vs Both).
 */
export function getJurisdictionDistribution(inquiries?: UserLegalInquiry[]): JurisdictionDistributionPoint[] {
  const items = inquiries || getAllUserLegalInquiries();

  let federal = 0;
  let oromia = 0;
  let both = 0;

  for (const item of items) {
    if (item.jurisdiction === 'oromia') oromia++;
    else if (item.jurisdiction === 'federal') federal++;
    else both++;
  }

  return [
    {
      jurisdiction: 'oromia',
      labelOm: 'Naannoo Oromiyaa',
      labelAm: 'የኦሮሚያ ክልል',
      labelEn: 'Oromia Regional State',
      count: oromia,
      fill: '#10b981', // Emerald
    },
    {
      jurisdiction: 'federal',
      labelOm: 'Mana Murtii Waliigalaa Federaalaa',
      labelAm: 'የፌዴራል ፍርድ ቤቶች',
      labelEn: 'Federal Courts & Cassation',
      count: federal,
      fill: '#f59e0b', // Amber
    },
    {
      jurisdiction: 'both',
      labelOm: 'Waliigala (Federaala & Oromiyaa)',
      labelAm: 'የጋራ (ፌዴራል እና ኦሮሚያ)',
      labelEn: 'Dual Jurisdiction / Statutory',
      count: both,
      fill: '#38bdf8', // Sky Blue
    },
  ];
}

/**
 * Returns peak inquiry times across the 24 hours of the day.
 */
export function getHourlyInquiryActivity(inquiries?: UserLegalInquiry[]): Array<{ hour: string; count: number }> {
  const items = inquiries || getAllUserLegalInquiries();
  const bins = new Array(24).fill(0);

  for (const item of items) {
    const h = item.hourOfDay >= 0 && item.hourOfDay < 24 ? item.hourOfDay : 10;
    bins[h]++;
  }

  return bins.map((count, hour) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;
    return {
      hour: `${displayHour} ${period}`,
      count,
    };
  });
}

/**
 * Computes high-level KPI cards metrics for the inquiry dashboard.
 */
export function getInquiryKpiSummary(inquiries?: UserLegalInquiry[]): InquiryKpiSummary {
  const items = inquiries || getAllUserLegalInquiries();
  const total = items.length;

  if (total === 0) {
    return {
      totalInquiries: 0,
      topCategoryKey: 'general_statutory',
      topCategoryLabel: {
        om: 'Gaaffiin Hin Galmoofne',
        am: 'ምንም ጥያቄ አልተመዘገበም',
        en: 'No Inquiries Logged Yet',
      },
      avgDailyCount: 0,
      groundedRate: 0,
      activeDaysCount: 0,
      mostActiveDay: '—',
    };
  }

  const categoryDistribution = getCategoryDistribution('en', items);
  const sorted = [...categoryDistribution].sort((a, b) => b.count - a.count);
  const topCatKey = sorted[0]?.key || 'general_statutory';

  // Unique active days
  const uniqueDays = new Set(items.map((i) => i.dateString));
  const activeDaysCount = uniqueDays.size;
  const avgDailyCount = activeDaysCount > 0 ? Number((total / activeDaysCount).toFixed(1)) : 0;

  // Verified grounding rate
  const groundedCount = items.filter((i) => i.status === 'grounded' && i.groundedSourcesCount > 0).length;
  const groundedRate = Math.round((groundedCount / total) * 100);

  // Most active day calculation
  const dayCounts: Record<string, number> = {};
  for (const item of items) {
    dayCounts[item.dateString] = (dayCounts[item.dateString] || 0) + 1;
  }
  let mostActiveDay = '';
  let maxDayCount = -1;
  for (const [dStr, c] of Object.entries(dayCounts)) {
    if (c > maxDayCount) {
      maxDayCount = c;
      mostActiveDay = dStr;
    }
  }

  return {
    totalInquiries: total,
    topCategoryKey: topCatKey,
    topCategoryLabel: CATEGORY_LABELS_MAP[topCatKey],
    avgDailyCount,
    groundedRate,
    activeDaysCount,
    mostActiveDay: mostActiveDay || '—',
  };
}
