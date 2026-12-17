/**
 * SEERAAI PRO — Shared Cassation File Registry & Unified Case Law Search
 *
 * Aggregates authentic Federal Supreme Court Cassation Decisions (Vol 1–26 + Curated + Statutory Interpretations),
 * Oromia Supreme Court Cassation Decisions (MMWO Vol 7–11), and Telegram Archive Leads
 * while strictly preserving authority-tier distinction.
 */

import { CASSATION_PRECEDENTS_DATA } from '../data/cassationPrecedents';
import { CASSATION_VOL_1_TO_25_DATA } from '../data/cassationVol1To25Data';
import { CASSATION_VOL_26_DATA } from '../data/cassationVol26Data';
import { BINDING_STATUTORY_INTERPRETATIONS_DB } from '../data/statutoryInterpretationsData';
import { OROMIA_CASSATION_VOL_7_TO_11 } from '../data/oromiaCassationVol7To11Index';
import { MASTER_FILES } from '../data/telegramMasterArchive';

export type CaseLawAuthorityTier =
  | 'binding_cassation_federal'
  | 'binding_cassation_oromia'
  | 'telegram_archive_lead';

export interface UnifiedCaseLawHit {
  id: string;
  fileNumber: string;
  jurisdiction: 'federal' | 'oromia';
  authorityTier: CaseLawAuthorityTier;
  courtName: { om: string; am: string; en: string };
  volume: string;
  page?: string;
  decisionDate?: string;
  parties?: string;
  legalIssue: { om: string; am: string; en: string };
  holdingOrPrinciple: { om: string; am: string; en: string };
  statutoryProvisions: string[];
  sourceOrigin: string;
  postUrl?: string;
  score: number;
}

let cachedCaseNumberSet: Set<string> | null = null;

function cleanFileNumber(raw: string | undefined | null): string {
  if (!raw) return '';
  return String(raw)
    .replace(/^(?:Galmee\s*Lakk\.?|Lakk\.?\s*Galmee|File\s*No\.?|መዝገብ\s*ቁጥር)\s*[:#]?\s*/i, '')
    .trim();
}

export function getKnownCassationFileNumbersSet(): Set<string> {
  if (cachedCaseNumberSet) return cachedCaseNumberSet;
  const set = new Set<string>();

  if (Array.isArray(CASSATION_PRECEDENTS_DATA)) {
    for (const c of CASSATION_PRECEDENTS_DATA) {
      const fn = cleanFileNumber(c.fileNumber);
      if (fn) set.add(fn);
    }
  }
  if (Array.isArray(BINDING_STATUTORY_INTERPRETATIONS_DB)) {
    for (const b of BINDING_STATUTORY_INTERPRETATIONS_DB) {
      const fn = cleanFileNumber(b.fileNumber);
      if (fn) set.add(fn);
    }
  }
  if (Array.isArray(CASSATION_VOL_1_TO_25_DATA)) {
    for (const cat of CASSATION_VOL_1_TO_25_DATA) {
      for (const m of cat.murtiilee || []) {
        const fn = cleanFileNumber(m.lakk_galmee);
        if (fn) set.add(fn);
      }
    }
  }
  if (Array.isArray(CASSATION_VOL_26_DATA)) {
    for (const cat of CASSATION_VOL_26_DATA) {
      for (const m of cat.murtiilee || []) {
        const fn = cleanFileNumber(m.lakk_galmee);
        if (fn) set.add(fn);
      }
    }
  }
  if (Array.isArray(OROMIA_CASSATION_VOL_7_TO_11)) {
    for (const rec of OROMIA_CASSATION_VOL_7_TO_11) {
      const fn = cleanFileNumber(rec.fileNumber);
      if (fn) set.add(fn);
    }
  }
  if (Array.isArray(MASTER_FILES)) {
    for (const mf of MASTER_FILES) {
      if (mf.isSyntheticTemplate) continue;
      const fn = cleanFileNumber(mf.fileNumber);
      if (fn) set.add(fn);
    }
  }

  cachedCaseNumberSet = set;
  return set;
}

export function searchUnifiedCaseLaw(options?: {
  query?: string;
  jurisdiction?: 'all' | 'federal' | 'oromia';
  limit?: number;
}): UnifiedCaseLawHit[] {
  const q = (options?.query || '').normalize('NFKC').toLowerCase().trim();
  const tokens = q ? q.split(/[\s,;()]+/).filter((t) => t.length >= 2) : [];
  const jurFilter = options?.jurisdiction || 'all';
  const limit = options?.limit || 30;

  const hits: UnifiedCaseLawHit[] = [];
  const seenKeys = new Set<string>();

  const scoreBag = (fileNo: string, provisions: string, body: string): number => {
    if (!q) return 5;
    const fnLower = fileNo.toLowerCase();
    const provLower = provisions.toLowerCase();
    const bodyLower = body.toLowerCase();
    let score = 0;

    if (fnLower === q) score += 60;
    else if (q.length >= 4 && fnLower.includes(q)) score += 38;
    if (provLower.includes(q)) score += 26;
    if (bodyLower.includes(q)) score += 16;

    for (const tok of tokens) {
      if (fnLower === tok) score += 35;
      else if (fnLower.includes(tok)) score += 16;
      else if (provLower.includes(tok)) score += 12;
      else if (bodyLower.includes(tok)) score += 5;
    }
    return score;
  };

  // 1. Curated Cassation Precedents
  if (Array.isArray(CASSATION_PRECEDENTS_DATA)) {
    for (const cas of CASSATION_PRECEDENTS_DATA) {
      const jur = cas.courtJurisdiction === 'oromia' ? 'oromia' : 'federal';
      if (jurFilter !== 'all' && jur !== jurFilter) continue;
      const fn = cleanFileNumber(cas.fileNumber);
      const provText = (cas.statutoryProvisions || []).join(', ');
      const bodyText = `${cas.parties?.om || ''} ${cas.parties?.am || ''} ${cas.parties?.en || ''} ${cas.legalIssue?.om || ''} ${cas.legalIssue?.am || ''} ${cas.legalIssue?.en || ''} ${cas.bindingPrinciple?.om || ''} ${cas.bindingPrinciple?.am || ''} ${cas.bindingPrinciple?.en || ''}`;
      const score = scoreBag(fn, provText, bodyText);
      if (score <= 0) continue;

      const dedupKey = `${jur}:${fn}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      hits.push({
        id: cas.id,
        fileNumber: fn,
        jurisdiction: jur,
        authorityTier: jur === 'oromia' ? 'binding_cassation_oromia' : 'binding_cassation_federal',
        courtName: cas.courtName || {
          om: jur === 'oromia' ? 'Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa' : 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
          am: jur === 'oromia' ? 'የኦሮሚያ ጠቅላይ ፍርድ ቤት ሰበር ችሎት' : 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
          en: jur === 'oromia' ? 'Oromia Supreme Court Cassation Bench' : 'Federal Supreme Court Cassation Division',
        },
        volume: `Jildii ${cas.volume}`,
        decisionDate: cas.yearEC ? `${cas.yearEC} E.C. (${cas.yearGC} G.C.)` : undefined,
        parties: cas.parties?.om || cas.parties?.en,
        legalIssue: {
          om: cas.legalIssue?.om || cas.legalIssue?.en || '',
          am: cas.legalIssue?.am || cas.legalIssue?.om || '',
          en: cas.legalIssue?.en || cas.legalIssue?.om || '',
        },
        holdingOrPrinciple: {
          om: cas.bindingPrinciple?.om || cas.bindingPrinciple?.en || '',
          am: cas.bindingPrinciple?.am || cas.bindingPrinciple?.om || '',
          en: cas.bindingPrinciple?.en || cas.bindingPrinciple?.om || '',
        },
        statutoryProvisions: cas.statutoryProvisions || [],
        sourceOrigin: `Federal/Oromia Cassation Curated Vol. ${cas.volume}`,
        score: score + 6,
      });
    }
  }

  // 2. Binding Statutory Interpretations
  if (Array.isArray(BINDING_STATUTORY_INTERPRETATIONS_DB)) {
    for (const it of BINDING_STATUTORY_INTERPRETATIONS_DB) {
      const jur = it.courtJurisdiction === 'oromia' ? 'oromia' : 'federal';
      if (jurFilter !== 'all' && jur !== jurFilter) continue;
      const fn = cleanFileNumber(it.fileNumber);
      const provText = `${it.statutoryProvisionInterpreted.codeOrProclamation} ${(it.specificArticles || []).join(' ')}`;
      const bodyText = `${it.statutoryProvisionInterpreted.om} ${it.statutoryProvisionInterpreted.am} ${it.statutoryProvisionInterpreted.en} ${it.bindingInterpretationGiven.om} ${it.bindingInterpretationGiven.am} ${it.bindingInterpretationGiven.en}`;
      const score = scoreBag(fn, provText, bodyText);
      if (score <= 0) continue;

      const dedupKey = `${jur}:${fn}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      hits.push({
        id: it.id,
        fileNumber: fn,
        jurisdiction: jur,
        authorityTier: jur === 'oromia' ? 'binding_cassation_oromia' : 'binding_cassation_federal',
        courtName: it.courtName || {
          om: 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
          am: 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
          en: 'Federal Supreme Court Cassation Division',
        },
        volume: `Jildii ${it.volume}`,
        decisionDate: it.yearEC ? `${it.yearEC} E.C. (${it.yearGC} G.C.)` : undefined,
        parties: it.parties?.om || it.parties?.en,
        legalIssue: {
          om: it.statutoryProvisionInterpreted.om,
          am: it.statutoryProvisionInterpreted.am,
          en: it.statutoryProvisionInterpreted.en,
        },
        holdingOrPrinciple: {
          om: it.bindingInterpretationGiven.om,
          am: it.bindingInterpretationGiven.am,
          en: it.bindingInterpretationGiven.en,
        },
        statutoryProvisions: [it.statutoryProvisionInterpreted.codeOrProclamation, ...(it.specificArticles || [])],
        sourceOrigin: `Binding Statutory Interpretation Vol. ${it.volume}`,
        score: score + 5,
      });
    }
  }

  // 3. Federal Cassation Vol 1-25 & Vol 26
  const volSets = [
    ...(Array.isArray(CASSATION_VOL_1_TO_25_DATA) ? CASSATION_VOL_1_TO_25_DATA : []),
    ...(Array.isArray(CASSATION_VOL_26_DATA) ? CASSATION_VOL_26_DATA : []),
  ];
  if (jurFilter === 'all' || jurFilter === 'federal') {
    for (const cat of volSets) {
      for (const m of cat.murtiilee || []) {
        const fn = cleanFileNumber(m.lakk_galmee);
        if (!fn) continue;
        const dedupKey = `federal:${fn}`;
        if (seenKeys.has(dedupKey)) continue;

        const provText = `${m.seera_caqasame || ''} ${m.seera_caqasame_am || ''}`;
        const bodyText = `${cat.categoryOm} ${cat.categoryEn} ${cat.category} ${m.falmitoota_om || ''} ${m.falmitoota || ''} ${m.qabxii_ijoo_om || ''} ${m.qabxii_ijoo || ''}`;
        const score = scoreBag(fn, provText, bodyText);
        if (score <= 0) continue;

        seenKeys.add(dedupKey);
        hits.push({
          id: `fed_vol_${m.fuula_jildii}_${fn}`,
          fileNumber: fn,
          jurisdiction: 'federal',
          authorityTier: 'binding_cassation_federal',
          courtName: {
            om: 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
            am: 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
            en: 'Federal Supreme Court Cassation Division',
          },
          volume: `Jildii ${m.fuula_jildii}`,
          page: m.fuula ? String(m.fuula) : undefined,
          decisionDate: m.guyyaa_murtii || m.guyyaa_murtii_am,
          parties: m.falmitoota_om || m.falmitoota,
          legalIssue: {
            om: m.qabxii_ijoo_om || m.qabxii_ijoo || '',
            am: m.qabxii_ijoo || m.qabxii_ijoo_om || '',
            en: m.qabxii_ijoo_om || m.qabxii_ijoo || '',
          },
          holdingOrPrinciple: {
            om: m.qabxii_ijoo_om || m.qabxii_ijoo || '',
            am: m.qabxii_ijoo || m.qabxii_ijoo_om || '',
            en: m.qabxii_ijoo_om || m.qabxii_ijoo || '',
          },
          statutoryProvisions: [m.seera_caqasame, m.seera_caqasame_am].filter(Boolean) as string[],
          sourceOrigin: `Federal Cassation Decisions Index Vol. ${m.fuula_jildii}`,
          score: score + 2,
        });
      }
    }
  }

  // 4. Oromia Supreme Court Cassation Vol 7-11
  if ((jurFilter === 'all' || jurFilter === 'oromia') && Array.isArray(OROMIA_CASSATION_VOL_7_TO_11)) {
    for (const rec of OROMIA_CASSATION_VOL_7_TO_11) {
      const fn = cleanFileNumber(rec.fileNumber);
      if (!fn) continue;
      const dedupKey = `oromia:${fn}`;
      if (seenKeys.has(dedupKey)) continue;

      const provText = (rec.statutoryProvisions || []).join(', ');
      const bodyText = `${rec.partiesSummary} ${rec.legalIssueSummary} ${rec.holdingOrRule} ${rec.kutaa3OcrPrinciple || ''} ${(rec.keywords || []).join(' ')}`;
      const score = scoreBag(fn, provText, bodyText);
      if (score <= 0) continue;

      seenKeys.add(dedupKey);
      hits.push({
        id: rec.id,
        fileNumber: fn,
        jurisdiction: 'oromia',
        authorityTier: 'binding_cassation_oromia',
        courtName: {
          om: 'Mana Murtii Waliigalaa Oromiyaa Dhaddacha Ijibbaataa',
          am: 'የኦሮሚያ ጠቅላይ ፍርድ ቤት ሰበር ችሎት',
          en: 'Oromia Supreme Court Cassation Bench',
        },
        volume: `MMWO Jildii ${rec.volume}`,
        page: rec.pdfPages,
        decisionDate: rec.decisionDate,
        parties: rec.partiesSummary,
        legalIssue: {
          om: rec.legalIssueSummary,
          am: `${rec.legalIssueSummary} (MMWO ቅጽ ${rec.volume})`,
          en: rec.legalIssueSummary,
        },
        holdingOrPrinciple: {
          om: rec.holdingOrRule,
          am: rec.holdingOrRule,
          en: rec.holdingOrRule,
        },
        statutoryProvisions: rec.statutoryProvisions || ['Labsii 216/2011 Kwt. 29(1)'],
        sourceOrigin: `Oromia Supreme Court Murtiilee Barsiisoo Vol. ${rec.volume} (${rec.pdfPages})`,
        score: score + 3,
      });
    }
  }

  // 5. Telegram Archive Leads (clearly labeled as archive lead, NOT automatically equal to official gazette)
  if ((jurFilter === 'all' || jurFilter === 'federal') && Array.isArray(MASTER_FILES)) {
    for (const mf of MASTER_FILES) {
      if (mf.isSyntheticTemplate) continue;
      const fn = cleanFileNumber(mf.fileNumber);
      if (!fn) continue;
      const dedupKey = `federal:${fn}`;
      if (seenKeys.has(dedupKey)) continue;

      const provText = `${mf.keyArticles?.om || ''} ${mf.keyArticles?.en || ''}`;
      const bodyText = `${mf.title?.om || ''} ${mf.title?.en || ''} ${mf.summary?.om || ''} ${mf.summary?.en || ''} ${mf.principle?.om || ''} ${mf.principle?.en || ''}`;
      const score = scoreBag(fn, provText, bodyText);
      if (score <= 0) continue;

      seenKeys.add(dedupKey);
      const ch = mf.channelHandle || 'seeraai_ethio';
      hits.push({
        id: mf.id,
        fileNumber: fn,
        jurisdiction: 'federal',
        authorityTier: 'telegram_archive_lead',
        courtName: {
          om: `Kuusaa Telegram @${ch} (Madda Qorannoo)`,
          am: `የቴሌግራም ማህደር @${ch}`,
          en: `Telegram Legal Archive Lead (@${ch})`,
        },
        volume: mf.volume,
        legalIssue: {
          om: mf.title?.om || mf.summary?.om || '',
          am: mf.title?.om || mf.summary?.om || '',
          en: mf.title?.en || mf.summary?.en || '',
        },
        holdingOrPrinciple: {
          om: mf.principle?.om || mf.summary?.om || '',
          am: mf.principle?.om || mf.summary?.om || '',
          en: mf.principle?.en || mf.summary?.en || '',
        },
        statutoryProvisions: [mf.keyArticles?.om || mf.keyArticles?.en || ''].filter(Boolean),
        sourceOrigin: `Telegram Legal Archive (@${ch}, Post #${mf.postNumber})`,
        postUrl: mf.postUrl || (mf.postNumber ? `https://t.me/${ch}/${mf.postNumber}` : undefined),
        score,
      });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}
