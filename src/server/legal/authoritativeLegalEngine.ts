import { findRelevantTelegramPrecedents, MasterLegalFile } from '../../data/telegramMasterArchive';
import { CASSATION_PRECEDENTS_DATA, CassationPrecedent } from '../../data/cassationPrecedents';
import { CASSATION_VOL_1_TO_25_DATA } from '../../data/cassationVol1To25Data';
import { CASSATION_VOL_26_DATA } from '../../data/cassationVol26Data';
import { BINDING_STATUTORY_INTERPRETATIONS_DB } from '../../data/statutoryInterpretationsData';
import { COMPACT_PRECEDENTS_DATA } from '../../data/compactPrecedents';
import { OROMIA_AND_FEDERAL_LEGISLATION_DB, LegalEnactment } from '../../data/legislationDatabase';
import { findSDFHHArticle, SDFHH_ARTICLES_DATABASE, SDFHHArticle } from '../../data/sdfhhCodeDatabase';
import { analyzeQueryTokens, scoreTextAgainstQuery } from '../../shared/legalKeywordMatcher';
import {
  getLocalizedDisclaimer,
  getLocalizedInsufficientSourcesMessage,
} from '../../shared/aiOutputLanguage';
import { expandLegalSynonymsAndConcepts } from './questionUnderstanding';
import { getLocalCachedLegalSources } from './legalSourceWorkflowService';
import { searchOromiaVol7To11Decisions } from './oromiaVol7To11FullTextService';
import { searchFederalReferenceInstruments } from '../../shared/federalReferenceDatabase';
import type { RetrievedLegalSource } from './legalTypes';

export interface SynthesizeLegalParams {
  prompt: string;
  context?: string;
  language?: 'om' | 'am' | 'en';
  targets?: ('om' | 'am' | 'en')[];
  taskType?: string;
  hybridSources?: RetrievedLegalSource[];
  noBillingMode?: boolean;
}

export interface SynthesizedLegalResult {
  text: string;
  separatedVersions: {
    om?: string;
    am?: string;
    en?: string;
  };
  citations: Array<{
    fileNumber: string;
    volume: string;
    postNumber: number;
    telegramUrl: string;
    principle: string;
    articles: string;
  }>;
  sourceCount: number;
  hasVerifiedEvidence: boolean;
}

interface MatchedVolCassation {
  fileNumber: string;
  date: string;
  issueOm: string;
  issueAm: string;
  statutes: string;
}

interface MatchedInterpretation {
  fileNumber: string;
  volume: string;
  provisionLabel: string;
  interpretationOm: string;
  interpretationAm: string;
  interpretationEn: string;
}

interface LegalContextPackage {
  matchedPrecedents: MasterLegalFile[];
  matchedCassations: CassationPrecedent[];
  matchedVolCassations: MatchedVolCassation[];
  matchedInterpretations: MatchedInterpretation[];
  matchedEnactments: LegalEnactment[];
  matchedSdfhh: SDFHHArticle[];
  hybridExtras: RetrievedLegalSource[];
  detectedTopic: string;
  totalSourceCount: number;
}

function detectTopicAndCollectSources(
  queryText: string,
  hybridSources: RetrievedLegalSource[] = []
): LegalContextPackage {
  const query = queryText.toLowerCase();
  const queryInfo = analyzeQueryTokens(queryText);
  const seenFileNumbers = new Set<string>();
  const seenProclamations = new Set<string>();

  // 1. Extract explicit & topic-matched SDFHH articles
  const matchedSdfhh: SDFHHArticle[] = [];
  for (const artNo of queryInfo.articleNumbers) {
    const parsed = parseInt(artNo, 10);
    if (!Number.isNaN(parsed)) {
      const art = findSDFHHArticle(parsed);
      if (art && !matchedSdfhh.some((a) => a.number === art.number)) {
        matchedSdfhh.push(art);
      }
    }
  }
  if (matchedSdfhh.length < 3 && queryInfo.substantiveTokens.length > 0) {
    const scoredSdfhh = SDFHH_ARTICLES_DATABASE
      .map((art) => ({
        art,
        evalRes: scoreTextAgainstQuery(
          queryInfo,
          [
            { label: 'title', text: `${art.articleLabel} ${art.titleOm} ${art.titleAm} ${art.titleEn}`, weight: 8 },
            { label: 'summary', text: `${art.summaryOm} ${art.summaryAm} ${art.summaryEn}`, weight: 5 },
            { label: 'rules', text: (art.keyRulesOm || []).join(' '), weight: 4 },
          ],
          { candidateArticleNumbers: [String(art.number), art.articleLabel] }
        ),
      }))
      .filter((x) => x.evalRes.score >= 7 && (x.evalRes.substantiveHitCount > 0 || x.evalRes.exactIdHits > 0))
      .sort((a, b) => b.evalRes.score - a.evalRes.score);
    for (const s of scoredSdfhh) {
      if (!matchedSdfhh.some((a) => a.number === s.art.number)) {
        matchedSdfhh.push(s.art);
        if (matchedSdfhh.length >= 3) break;
      }
    }
  }

  // 2. Precedents from Telegram Master Archive (@seeraai_ethio)
  const matchedPrecedents = findRelevantTelegramPrecedents(queryText, 4);
  for (const mp of matchedPrecedents) {
    if (mp.fileNumber) seenFileNumbers.add(String(mp.fileNumber).trim());
  }

  // 3. Precedents from Cassation DB
  const matchedCassations: CassationPrecedent[] = CASSATION_PRECEDENTS_DATA
    .map((cas) => ({
      cas,
      evalRes: scoreTextAgainstQuery(
        queryInfo,
        [
          { label: 'issue', text: `${cas.legalIssue?.om || ''} ${cas.legalIssue?.am || ''} ${cas.legalIssue?.en || ''}`, weight: 7 },
          { label: 'provisions', text: (cas.statutoryProvisions || []).join(' '), weight: 6 },
          { label: 'principle', text: `${cas.bindingPrinciple?.om || ''} ${cas.bindingPrinciple?.am || ''} ${cas.bindingPrinciple?.en || ''}`, weight: 5 },
          { label: 'parties', text: `${cas.parties?.om || ''} ${cas.parties?.am || ''} ${cas.parties?.en || ''}`, weight: 3 },
        ],
        {
          candidateDecisionNumber: cas.fileNumber,
          candidateArticleNumbers: cas.statutoryProvisions,
        }
      ),
    }))
    .filter((x) => {
      if (x.evalRes.exactIdHits > 0) return true;
      if (queryInfo.proclamationNumbers.length > 0 && x.evalRes.substantiveHitCount < 3) return false;
      if (queryInfo.caseNumbers.length > 0 && x.evalRes.substantiveHitCount < 2) return false;
      if (queryInfo.substantiveTokens.length >= 2 && x.evalRes.substantiveHitCount < 2 && x.evalRes.score < 12) return false;
      return x.evalRes.score >= 7 && x.evalRes.substantiveHitCount > 0;
    })
    .sort((a, b) => b.evalRes.score - a.evalRes.score)
    .slice(0, 3)
    .map((x) => x.cas);
  for (const mc of matchedCassations) {
    if (mc.fileNumber) seenFileNumbers.add(String(mc.fileNumber).trim());
  }

  // 4. Binding Statutory Interpretations DB
  const matchedInterpretations: MatchedInterpretation[] = [];
  if (Array.isArray(BINDING_STATUTORY_INTERPRETATIONS_DB)) {
    const scoredInterp = BINDING_STATUTORY_INTERPRETATIONS_DB
      .map((it) => {
        const cleanFn = String(it.fileNumber || '').replace(/^Galmee\s*Lakk\.?\s*/i, '').trim();
        const evalRes = scoreTextAgainstQuery(
          queryInfo,
          [
            { label: 'file', text: it.fileNumber, weight: 10 },
            {
              label: 'prov',
              text: `${it.statutoryProvisionInterpreted.codeOrProclamation} ${it.statutoryProvisionInterpreted.om} ${it.statutoryProvisionInterpreted.am} ${it.statutoryProvisionInterpreted.en}`,
              weight: 9,
            },
            {
              label: 'hold',
              text: `${it.bindingInterpretationGiven.om} ${it.bindingInterpretationGiven.am} ${it.bindingInterpretationGiven.en}`,
              weight: 8,
            },
          ],
          { candidateDecisionNumber: cleanFn, candidateArticleNumbers: it.specificArticles || [] }
        );
        return { it, cleanFn, evalRes };
      })
      .filter((x) => x.evalRes.exactIdHits > 0 || (x.evalRes.substantiveHitCount >= 1 && x.evalRes.score >= 8))
      .sort((a, b) => b.evalRes.score - a.evalRes.score)
      .slice(0, 3);

    for (const h of scoredInterp) {
      if (h.cleanFn) seenFileNumbers.add(h.cleanFn);
      matchedInterpretations.push({
        fileNumber: h.it.fileNumber,
        volume: String(h.it.volume || ''),
        provisionLabel: `${h.it.statutoryProvisionInterpreted.codeOrProclamation} (${h.it.statutoryProvisionInterpreted.om})`,
        interpretationOm: h.it.bindingInterpretationGiven.om,
        interpretationAm: h.it.bindingInterpretationGiven.am || h.it.bindingInterpretationGiven.om,
        interpretationEn: h.it.bindingInterpretationGiven.en || h.it.bindingInterpretationGiven.om,
      });
    }
  }

  // 5. Cassation Vol 1-26 (742 + 80 cases) + Compact Precedents
  const volCandidates: Array<{ item: MatchedVolCassation; score: number }> = [];
  const combinedVolCategories = [
    ...(Array.isArray(CASSATION_VOL_1_TO_25_DATA) ? CASSATION_VOL_1_TO_25_DATA : []),
    ...(Array.isArray(CASSATION_VOL_26_DATA) ? CASSATION_VOL_26_DATA : []),
  ];
  for (const cat of combinedVolCategories) {
    for (const m of cat.murtiilee || []) {
      const fn = String(m.lakk_galmee || '').trim();
      if (!fn || seenFileNumbers.has(fn)) continue;
      const statutesJoined = [m.seera_caqasame || '', m.seera_caqasame_am || ''].filter(Boolean).join(' | ');
      const evalRes = scoreTextAgainstQuery(
        queryInfo,
        [
          { label: 'file', text: fn, weight: 10 },
          { label: 'statutes', text: statutesJoined, weight: 9 },
          { label: 'issue', text: `${m.qabxii_ijoo_om || ''} ${m.qabxii_ijoo || ''}`, weight: 8 },
        ],
        { candidateDecisionNumber: fn }
      );
      if (evalRes.exactIdHits > 0 || (evalRes.substantiveHitCount >= 2 && evalRes.score >= 10)) {
        volCandidates.push({
          score: evalRes.score,
          item: {
            fileNumber: m.fuula_jildii === '26' ? `${fn} (Jildii 26, Fuula ${m.fuula})` : fn,
            date: m.guyyaa_murtii || '',
            issueOm: m.qabxii_ijoo_om || m.qabxii_ijoo || '',
            issueAm: m.qabxii_ijoo || m.qabxii_ijoo_om || '',
            statutes: m.seera_caqasame || m.seera_caqasame_am || '',
          },
        });
      }
    }
  }
  if (Array.isArray(COMPACT_PRECEDENTS_DATA)) {
    for (const cp of COMPACT_PRECEDENTS_DATA) {
      const fn = String(cp.caseNumber || '').trim();
      if (!fn || seenFileNumbers.has(fn)) continue;
      const evalRes = scoreTextAgainstQuery(
        queryInfo,
        [
          { label: 'file', text: fn, weight: 10 },
          { label: 'tags', text: (cp.tags || []).join(' '), weight: 8 },
          { label: 'issue', text: `${cp.legalIssueOm} ${cp.legalIssueAm}`, weight: 8 },
          { label: 'holding', text: `${cp.holdingOm} ${cp.holdingAm}`, weight: 7 },
        ],
        { candidateDecisionNumber: fn }
      );
      if (evalRes.exactIdHits > 0 || (evalRes.substantiveHitCount >= 2 && evalRes.score >= 10)) {
        volCandidates.push({
          score: evalRes.score,
          item: {
            fileNumber: `${fn} (Compact Vol. ${cp.volume})`,
            date: '',
            issueOm: `${cp.titleOm}: ${cp.holdingOm}`,
            issueAm: `${cp.titleAm}: ${cp.holdingAm}`,
            statutes: (cp.tags || []).join(', '),
          },
        });
      }
    }
  }
  // 5b. MMWO Oromia Supreme Court Cassation Vol 7-11 (148 Decisions)
  const mmwoHits = searchOromiaVol7To11Decisions(queryText, 3);
  for (const mh of mmwoHits) {
    const fn = String(mh.record.fileNumber || '').trim();
    if (!fn || seenFileNumbers.has(fn)) continue;
    volCandidates.push({
      score: mh.score,
      item: {
        fileNumber: `${fn} (MMWO Jildii ${mh.record.volume}, ${mh.record.pdfPages})`,
        date: mh.record.decisionDate || '',
        issueOm: `${mh.record.holdingOrRule}${mh.bestPassage ? ` — Kutaa Murtii: ${mh.bestPassage.slice(0, 220)}` : ''}`,
        issueAm: `${mh.record.holdingOrRule} (ኦሮሚያ ሰበር ቅጽ ${mh.record.volume})`,
        statutes: mh.record.statutoryProvisions.join(', '),
      },
    });
  }

  volCandidates.sort((a, b) => b.score - a.score);
  const matchedVolCassations: MatchedVolCassation[] = [];
  for (const vc of volCandidates.slice(0, 5)) {
    seenFileNumbers.add(vc.item.fileNumber);
    matchedVolCassations.push(vc.item);
  }

  // 6. Enactments from Legislation DB
  const matchedEnactments: LegalEnactment[] = OROMIA_AND_FEDERAL_LEGISLATION_DB
    .map((leg) => ({
      leg,
      evalRes: scoreTextAgainstQuery(
        queryInfo,
        [
          { label: 'title', text: `${leg.number} ${leg.title?.om || ''} ${leg.title?.am || ''} ${leg.title?.en || ''}`, weight: 8 },
          { label: 'tags', text: (leg.tags || []).join(' '), weight: 6 },
          { label: 'summary', text: `${leg.summary?.om || ''} ${leg.summary?.am || ''} ${leg.summary?.en || ''}`, weight: 5 },
          {
            label: 'articles',
            text: (leg.fullTextArticles || [])
              .map((a) => `${a.articleNumber} ${a.title || ''} ${a.content?.om || ''} ${a.content?.en || ''}`)
              .join(' '),
            weight: 4,
          },
        ],
        {
          candidateProclamationNumber: leg.number,
          candidateArticleNumbers: (leg.fullTextArticles || []).map((a) => a.articleNumber),
        }
      ),
    }))
    .filter((x) => {
      if (x.evalRes.exactIdHits > 0) return true;
      if (queryInfo.proclamationNumbers.length > 0 && x.evalRes.substantiveHitCount < 3) return false;
      return x.evalRes.score >= 6 && x.evalRes.substantiveHitCount > 0;
    })
    .sort((a, b) => b.evalRes.score - a.evalRes.score)
    .slice(0, 3)
    .map((x) => x.leg);
  for (const me of matchedEnactments) {
    if (me.number) seenProclamations.add(String(me.number).trim());
  }

  // 6b. Dual E.C./G.C. & Federal Reference DB match fallback
  if (matchedEnactments.length < 3) {
    const fedRefHits = searchFederalReferenceInstruments({
      query: queryText,
      status: 'all',
      limit: 4,
    });
    for (const hit of fedRefHits) {
      if (matchedEnactments.length >= 4) break;
      const stem = hit.instrument.canonicalNumber.split('/')[0].replace(/[^\d]/g, '');
      const already = matchedEnactments.some(
        (m) => (m.number || '').split('/')[0].replace(/[^\d]/g, '') === stem
      );
      if (already) continue;
      const matchingLeg = OROMIA_AND_FEDERAL_LEGISLATION_DB.find(
        (l) => (l.number || '').split('/')[0].replace(/[^\d]/g, '') === stem
      );
      if (matchingLeg) {
        matchedEnactments.push(matchingLeg);
        if (matchingLeg.number) seenProclamations.add(String(matchingLeg.number).trim());
      }
    }
  }

  // 7. Extra verified hybrid results + published uploaded library sources not already included
  const hybridExtras: RetrievedLegalSource[] = [];
  const seenTitles = new Set<string>(
    [
      ...matchedEnactments.map((e) => e.title.om.toLowerCase()),
      ...matchedPrecedents.map((p) => p.title.om.toLowerCase()),
    ].filter(Boolean)
  );
  for (const hs of hybridSources) {
    const fn = hs.decisionNumber ? String(hs.decisionNumber).trim() : '';
    const proc = hs.proclamationNumber ? String(hs.proclamationNumber).trim() : '';
    if (fn && seenFileNumbers.has(fn)) continue;
    if (proc && seenProclamations.has(proc)) continue;
    if (fn) seenFileNumbers.add(fn);
    if (proc) seenProclamations.add(proc);
    seenTitles.add(hs.title.toLowerCase());
    hybridExtras.push(hs);
    if (hybridExtras.length >= 4) break;
  }

  if (hybridExtras.length < 4 && queryInfo.substantiveTokens.length > 0) {
    const uploadedPublished = getLocalCachedLegalSources()
      .filter((s) => !s.archived && s.isPublic !== false && (s.status === 'VERIFIED' || s.status === 'AMENDED' || s.workflowStatus === 'PUBLISHED'))
      .map((s) => ({
        src: s,
        evalRes: scoreTextAgainstQuery(
          queryInfo,
          [
            { label: 'title', text: `${s.documentNumber || ''} ${s.proclamationNumber || ''} ${s.title} ${s.titleEn || ''}`, weight: 9 },
            { label: 'keywords', text: (s.keywords || []).join(' '), weight: 6 },
            { label: 'body', text: `${s.legalIssueSummary} ${s.holdingOrRule} ${(s.relevantText || '').slice(0, 6000)}`, weight: 5 },
          ],
          {
            candidateProclamationNumber: s.proclamationNumber || s.documentNumber,
            candidateDecisionNumber: s.decisionNumber,
            candidateArticleNumbers: s.articleNumbers || [],
          }
        ),
      }))
      .filter((x) => x.evalRes.score >= 6 && (x.evalRes.substantiveHitCount > 0 || x.evalRes.exactIdHits > 0))
      .sort((a, b) => b.evalRes.score - a.evalRes.score);

    for (const hit of uploadedPublished) {
      const s = hit.src;
      const fn = s.decisionNumber ? String(s.decisionNumber).trim() : '';
      const proc = (s.proclamationNumber || s.documentNumber || '').trim();
      if (fn && seenFileNumbers.has(fn)) continue;
      if (proc && proc !== 'unknown' && seenProclamations.has(proc)) continue;
      if (seenTitles.has(s.title.toLowerCase())) continue;
      if (fn) seenFileNumbers.add(fn);
      if (proc && proc !== 'unknown') seenProclamations.add(proc);
      seenTitles.add(s.title.toLowerCase());
      hybridExtras.push({
        ...s,
        score: hit.evalRes.score,
        whyRelevant: 'Matched from Permanent Legal Document Library',
        matchedTerms: hit.evalRes.matchedTerms,
        matchedPhrases: [],
        matchedPassages: [],
      });
      if (hybridExtras.length >= 4) break;
    }
  }

  // Detect dominant topic using concept graph + trilingual keywords
  const { detectedConcepts } = expandLegalSynonymsAndConcepts(queryText);
  let detectedTopic = 'civil';
  if (detectedConcepts.includes('land_boundary_disputes') || detectedConcepts.includes('ownership_possession') || /(lafa|qabiyy|baadiyy|መሬት|ይዞታ|land)/.test(query)) {
    detectedTopic = 'land';
  } else if (detectedConcepts.includes('labor_employment') || /(hojjat|hojjet|hojjach|hojjech|beenyaa|ሠራተኛ|ሰራተኛ|አሰሪ|labor|employment)/.test(query)) {
    detectedTopic = 'labor';
  } else if (detectedConcepts.includes('family_marital_property') || detectedConcepts.includes('inheritance_succession') || /(gaa'il|gaail|dhaala|maatii|ጋብቻ|ውርስ|family|divorce)/.test(query)) {
    detectedTopic = 'family';
  } else if (detectedConcepts.includes('appeal_cassation') || detectedConcepts.includes('jurisdiction') || /(sdfhh|falmii|oliyyannoo|ol'iyyannoo|araara|ስነ-ስርዓት|ይግባኝ|procedure)/.test(query)) {
    detectedTopic = 'procedure';
  } else if (detectedConcepts.includes('criminal_procedure_bail') || detectedConcepts.includes('criminal_offenses_theft_fraud') || /(yakka|hidhaa|qorannoo|wabii|ወንጀል|ዋስትና|criminal)/.test(query)) {
    detectedTopic = 'criminal';
  } else if (detectedConcepts.includes('contract_validity') || /(waliigaltee|bittaa|gurgurtaa|ውል|ግዥ|contract)/.test(query)) {
    detectedTopic = 'contract';
  }

  const totalSourceCount =
    matchedSdfhh.length +
    matchedEnactments.length +
    matchedInterpretations.length +
    matchedCassations.length +
    matchedVolCassations.length +
    matchedPrecedents.length +
    hybridExtras.length;

  return {
    matchedPrecedents,
    matchedCassations,
    matchedVolCassations,
    matchedInterpretations,
    matchedEnactments,
    matchedSdfhh,
    hybridExtras,
    detectedTopic,
    totalSourceCount,
  };
}

function buildNoBillingBanner(lang: 'om' | 'am' | 'en'): string {
  if (lang === 'am') {
    return `📚 የተረጋገጠ የሕግ ማህደር ምላሽ (ያለ ክፍያ / No-Billing Local Archive)\nየነጻ AI አገልግሎት ለጊዜው በኮታ ወይም በከፍተኛ ጫና ምክንያት ስለተገደበ፣ ይህ ምላሽ ከተረጋገጠው የSEERAAI የሕግና የሰበር ውሳኔ ማህደር የተገኙ ትክክለኛ ምንጮችን ብቻ በቀጥታ ያቀርባል።\n\n`;
  }
  if (lang === 'en') {
    return `📚 VERIFIED LOCAL LEGAL ARCHIVE (No-Billing Mode)\nFree Tier AI models are currently at temporary quota or capacity limits. Below are the exact verified Ethiopian/Oromia statutes and Cassation decisions retrieved directly from the SEERAAI repository without fabrication.\n\n`;
  }
  return `📚 DEEBII KUUSAA SEERAA MIRKANAA'AA (Billing Malee / Free Local Archive)\nTajaajilli AI bilisaa yeroof daangaa quota ykn dhiibbaa irra waan jiruuf, deebiin kun maddoota seeraa fi murtiiwwan dhaddacha ijibbaataa kuusaa SEERAAI mirkanaa'e keessaa argaman qofa bu'uura godhachuun dhiyaateera.\n\n`;
}

function formatPrecedentEntry(p: MasterLegalFile, lang: 'om' | 'am' | 'en'): string {
  const postUrl = p.postUrl || (p.postNumber ? `https://t.me/${p.channelHandle || 'seeraai_ethio'}/${p.postNumber}` : '');
  const titleObj = p.title as { om: string; en: string; am?: string };
  const principleObj = p.principle as { om: string; en: string; am?: string };
  const articlesObj = p.keyArticles as { om: string; en: string; am?: string } | undefined;
  const title = (lang === 'am' ? titleObj.am : lang === 'en' ? titleObj.en : titleObj.om) || titleObj.om;
  const principle = (lang === 'am' ? principleObj.am : lang === 'en' ? principleObj.en : principleObj.om) || principleObj.om;
  const articles = (lang === 'am' ? articlesObj?.am : lang === 'en' ? articlesObj?.en : articlesObj?.om) || articlesObj?.om || '';

  if (lang === 'am') {
    return `• መዝገብ ቁጥር ${p.fileNumber} (${p.volume}) — ${title}\n  - የቴሌግራም ምንጭ፡ @${p.channelHandle || 'seeraai_ethio'}${postUrl ? ` (${postUrl})` : ''}\n  - አስገዳጅ መርህ (Ratio Decidendi)፡ ${principle}${articles ? `\n  - የሕግ ድንጋጌዎች፡ ${articles}` : ''}`;
  }
  if (lang === 'en') {
    return `• File No. ${p.fileNumber} (${p.volume}) — ${title}\n  - Telegram Source: @${p.channelHandle || 'seeraai_ethio'}${postUrl ? ` (${postUrl})` : ''}\n  - Binding Principle (Ratio Decidendi): ${principle}${articles ? `\n  - Statutory Basis: ${articles}` : ''}`;
  }
  return `• Galmee Lakk. ${p.fileNumber} (${p.volume}) — ${title}\n  - Madda Telegram: @${p.channelHandle || 'seeraai_ethio'}${postUrl ? ` (${postUrl})` : ''}\n  - Qajeeltoo Dirqisiisaa (Ratio Decidendi): ${principle}${articles ? `\n  - Wabii Seeraa: ${articles}` : ''}`;
}

function buildOromoContent(prompt: string, pkg: LegalContextPackage, noBillingMode: boolean): string {
  const banner = noBillingMode ? buildNoBillingBanner('om') : '';
  if (pkg.totalSourceCount === 0) {
    return `${banner}MAADDI SEERAA GAHAA HIN JIRU.\n${getLocalizedInsufficientSourcesMessage('om')}\n\nGaaffii: "${prompt.trim().slice(0, 220)}"\n\nIbsa Waliigalaa (Madda Kuusaa Alaa): Kuusaa seeraa SEERAAI keessatti gaaffii kanaaf labsii, keewwata ykn galmee ijibbaataa kallattiin walsimu hin argamne. Lakkoofsa labsii, keewwata (fakkeenyaaf: Labsii 1156/2019, SDFHH Kwt 244, Seera Lafa Baadiyyaa 130/1999) ykn ibsa bal'aa galchuun irra deebi'aa yaalaa.\n\n${getLocalizedDisclaimer('om')}`;
  }

  let statutoryLines = '';
  if (pkg.matchedEnactments.length > 0) {
    statutoryLines += `\n• Labsiiwwan & Seerota Rogummaa Qaban:\n` +
      pkg.matchedEnactments.map((e) => `  - ${e.title.om} (${e.number} · ${e.jurisdiction}): ${e.summary.om}`).join('\n');
  }
  if (pkg.matchedSdfhh.length > 0) {
    statutoryLines += `\n• Tumaalee SDFHH (Seera Adeemsa Falmii Hariiroo Hawaasaa):\n` +
      pkg.matchedSdfhh.map((a) => `  - ${a.articleLabel} (${a.titleOm}): ${a.summaryOm}`).join('\n');
  }
  if (pkg.matchedInterpretations.length > 0) {
    statutoryLines += `\n• Hiika Seeraa Dirqisiisaa Dhaddacha Ijibbaataa:\n` +
      pkg.matchedInterpretations.map((i) => `  - ${i.fileNumber} (Jildii ${i.volume}) · ${i.provisionLabel}: ${i.interpretationOm}`).join('\n');
  }

  const precedentLines: string[] = [];
  for (const p of pkg.matchedPrecedents.slice(0, 3)) {
    precedentLines.push(formatPrecedentEntry(p, 'om'));
  }
  for (const c of pkg.matchedCassations) {
    precedentLines.push(`• Galmee Lakk. ${c.fileNumber} (Jildii ${c.volume}): ${c.bindingPrinciple?.om || c.legalIssue?.om || ''}`);
  }
  for (const v of pkg.matchedVolCassations) {
    precedentLines.push(`• Galmee Lakk. ${v.fileNumber}${v.date ? ` (${v.date})` : ''}: ${v.issueOm}${v.statutes ? ` [Seera: ${v.statutes}]` : ''}`);
  }
  for (const h of pkg.hybridExtras) {
    const ref = h.decisionNumber ? `Galmee Lakk. ${h.decisionNumber}` : h.proclamationNumber || h.title;
    precedentLines.push(`• ${h.title} (${ref}): ${String(h.holdingOrRule || h.legalIssueSummary || '').slice(0, 280)}`);
  }

  const precedentSection = precedentLines.length > 0
    ? `3. Murtiiwwan Dhaddacha Ijibbaataa & Maddoota Dabalataa:\n${precedentLines.join('\n')}`
    : `3. Murtiiwwan Dhaddacha Ijibbaataa:\n• Murtii Dhaddacha Ijibbaataa dabalataa hin argamne; tumaaleen labsii armaan olii irratti hundaa'aa.`;

  return `${banner}1. Gaaffii ykn Dhimma Seeraa:
"${prompt.trim().slice(0, 240)}${prompt.length > 240 ? '...' : ''}"

2. Seera & Tumaalee Madda Mirkanaa'e Irraa Argaman (${pkg.totalSourceCount} maddoota):${statutoryLines || '\n• Maddi seeraa murtii dhaddacha ijibbaataa gadii keessatti mul\'ata.'}

${precedentSection}

4. Tarkaanfiiwwan Qabatamaa (Legal Guidance):
• Ragaalee barreeffamaa, waraqaa mirkaneessaa, fi sanadoota dhimmicha deeggaran qindeessaa.
• Bu'uura SDFHH fi keewwattoota labsii armaan oliitiin mana murtii aangoo qabutti iyyannoo ykn deebii dhiyeessaa, darbiinsa yeroo mirkaneessaa.

5. Akeekkachiisa:
${getLocalizedDisclaimer('om')}`;
}

function buildAmharicContent(prompt: string, pkg: LegalContextPackage, noBillingMode: boolean): string {
  const banner = noBillingMode ? buildNoBillingBanner('am') : '';
  if (pkg.totalSourceCount === 0) {
    return `${banner}MAADDI SEERAA GAHAA HIN JIRU.\n${getLocalizedInsufficientSourcesMessage('am')}\n\nጥያቄ፡ "${prompt.trim().slice(0, 220)}"\n\nጠቅላላ ማብራሪያ፡ ከዚህ ጥያቄ ጋር በቀጥታ የሚዛመድ አዋጅ፣ አንቀጽ ወይም የሰበር ውሳኔ በSEERAAI ማህደር ውስጥ አልተገኘም። እባክዎ የአዋጅ ቁጥር ወይም አንቀጽ (ለምሳሌ፡ አዋጅ 1156/2019፣ ፍ/ሥ/ሥ/ሕግ አንቀጽ 244) በመጥቀስ እንደገና ይፈልጉ።\n\n${getLocalizedDisclaimer('am')}`;
  }

  let statutoryLines = '';
  if (pkg.matchedEnactments.length > 0) {
    statutoryLines += `\n• አግባብነት ያላቸው አዋጆችና ሕጎች:\n` +
      pkg.matchedEnactments.map((e) => `  - ${e.title.am || e.title.en || e.title.om} (${e.number} · ${e.jurisdiction}): ${e.summary.am || e.summary.en || e.summary.om}`).join('\n');
  }
  if (pkg.matchedSdfhh.length > 0) {
    statutoryLines += `\n• የፍትሐብሔር ሥነ-ሥርዓት ሕግ (SDFHH) ድንጋጌዎች:\n` +
      pkg.matchedSdfhh.map((a) => `  - አንቀጽ ${a.number} (${a.titleAm || a.titleOm}): ${a.summaryAm || a.summaryOm}`).join('\n');
  }
  if (pkg.matchedInterpretations.length > 0) {
    statutoryLines += `\n• አስገዳጅ የሕግ ትርጉሞች:\n` +
      pkg.matchedInterpretations.map((i) => `  - ${i.fileNumber} (ቅጽ ${i.volume}) · ${i.provisionLabel}: ${i.interpretationAm}`).join('\n');
  }

  const precedentLines: string[] = [];
  for (const p of pkg.matchedPrecedents.slice(0, 3)) {
    precedentLines.push(formatPrecedentEntry(p, 'am'));
  }
  for (const c of pkg.matchedCassations) {
    precedentLines.push(`• መዝገብ ቁጥር ${c.fileNumber} (ቅጽ ${c.volume}): ${c.bindingPrinciple?.am || c.bindingPrinciple?.om || c.legalIssue?.am || ''}`);
  }
  for (const v of pkg.matchedVolCassations) {
    precedentLines.push(`• መዝገብ ቁጥር ${v.fileNumber}${v.date ? ` (${v.date})` : ''}: ${v.issueAm}${v.statutes ? ` [ሕግ: ${v.statutes}]` : ''}`);
  }
  for (const h of pkg.hybridExtras) {
    const ref = h.decisionNumber ? `መዝገብ ቁጥር ${h.decisionNumber}` : h.proclamationNumber || h.title;
    precedentLines.push(`• ${h.title} (${ref}): ${String(h.holdingOrRule || h.legalIssueSummary || '').slice(0, 280)}`);
  }

  const precedentSection = precedentLines.length > 0
    ? `3. የሰበር ችሎት ውሳኔዎችና ተጨማሪ ምንጮች:\n${precedentLines.join('\n')}`
    : `3. የሰበር ችሎት ውሳኔዎች:\n• ተጨማሪ የሰበር ውሳኔ አልተገኘም፤ ከላይ በተጠቀሱት የሕግ ድንጋጌዎች ይመሩ።`;

  return `${banner}1. የቀረበው የሕግ ጥያቄ:
"${prompt.trim().slice(0, 240)}${prompt.length > 240 ? '...' : ''}"

2. ከተረጋገጠው ማህደር የተገኙ ሕጎችና ድንጋጌዎች (${pkg.totalSourceCount} ምንጮች):${statutoryLines || '\n• ዝርዝር ምንጮች ከታች በቀረቡት የሰበር ውሳኔዎች ውስጥ ይገኛሉ።'}

${precedentSection}

4. ተግባራዊ የመፍትሔ እርምጃዎች:
• ተጨባጭ የጽሑፍ ማስረጃዎችን፣ ውሎችንና የይዞታ ሰነዶችን ያደራጁ።
• ከላይ የተጠቀሱትን የሕግ ድንጋጌዎችና የሰበር ውሳኔዎች በመጥቀስ ሥልጣን ላለው ፍርድ ቤት ማመልከቻ ያቅርቡ።

5. ማሳሰቢያ:
${getLocalizedDisclaimer('am')}`;
}

function buildEnglishContent(prompt: string, pkg: LegalContextPackage, noBillingMode: boolean): string {
  const banner = noBillingMode ? buildNoBillingBanner('en') : '';
  if (pkg.totalSourceCount === 0) {
    return `${banner}MAADDI SEERAA GAHAA HIN JIRU.\n${getLocalizedInsufficientSourcesMessage('en')}\n\nQuery: "${prompt.trim().slice(0, 220)}"\n\nGeneral Note: No matching proclamation, code article, or Cassation decision was retrieved from the verified SEERAAI repository for these terms. Try including a specific Proclamation/Article reference (e.g., Proc. 1156/2019, Civil Procedure Code Art. 244, Oromia Rural Land Proc. 130/1999) or retry shortly.\n\n${getLocalizedDisclaimer('en')}`;
  }

  let statutoryLines = '';
  if (pkg.matchedEnactments.length > 0) {
    statutoryLines += `\n• Retrieved Proclamations & Statutes:\n` +
      pkg.matchedEnactments.map((e) => `  - ${e.title.en || e.title.om} (${e.number} · ${e.jurisdiction}): ${e.summary.en || e.summary.om}`).join('\n');
  }
  if (pkg.matchedSdfhh.length > 0) {
    statutoryLines += `\n• Civil Procedure Code (SDFHH) Provisions:\n` +
      pkg.matchedSdfhh.map((a) => `  - ${a.articleLabel} (${a.titleEn || a.titleOm}): ${a.summaryEn || a.summaryOm}`).join('\n');
  }
  if (pkg.matchedInterpretations.length > 0) {
    statutoryLines += `\n• Binding Statutory Interpretations:\n` +
      pkg.matchedInterpretations.map((i) => `  - ${i.fileNumber} (Vol. ${i.volume}) · ${i.provisionLabel}: ${i.interpretationEn}`).join('\n');
  }

  const precedentLines: string[] = [];
  for (const p of pkg.matchedPrecedents.slice(0, 3)) {
    precedentLines.push(formatPrecedentEntry(p, 'en'));
  }
  for (const c of pkg.matchedCassations) {
    precedentLines.push(`• File No. ${c.fileNumber} (Vol. ${c.volume}): ${c.bindingPrinciple?.en || c.bindingPrinciple?.om || c.legalIssue?.en || ''}`);
  }
  for (const v of pkg.matchedVolCassations) {
    precedentLines.push(`• File No. ${v.fileNumber}${v.date ? ` (${v.date})` : ''}: ${v.issueOm}${v.statutes ? ` [Statutes: ${v.statutes}]` : ''}`);
  }
  for (const h of pkg.hybridExtras) {
    const ref = h.decisionNumber ? `File No. ${h.decisionNumber}` : h.proclamationNumber || h.title;
    precedentLines.push(`• ${h.title} (${ref}): ${String(h.holdingOrRule || h.legalIssueSummary || '').slice(0, 280)}`);
  }

  const precedentSection = precedentLines.length > 0
    ? `3. Binding Cassation Decisions & Retrieved Precedents:\n${precedentLines.join('\n')}`
    : `3. Cassation Decisions:\n• No additional Cassation decision matched; rely on the retrieved statutory provisions above.`;

  return `${banner}1. Legal Inquiry:
"${prompt.trim().slice(0, 240)}${prompt.length > 240 ? '...' : ''}"

2. Verified Statutes & Provisions Retrieved (${pkg.totalSourceCount} sources):${statutoryLines || '\n• Statutory authorities appear within the Cassation precedents below.'}

${precedentSection}

4. Practical Next Steps:
• Compile primary documentary evidence, contracts, official registrations, and witness affidavits.
• Present verified statutory citations and Cassation file numbers before the competent court while observing statutory limitation periods.

5. Disclaimer:
${getLocalizedDisclaimer('en')}`;
}

export function synthesizeAuthoritativeLegalAnswer(params: SynthesizeLegalParams): SynthesizedLegalResult {
  const {
    prompt,
    context = '',
    targets = ['om'],
    hybridSources = [],
    noBillingMode = false,
  } = params;
  const fullQuery = `${prompt} ${context}`.trim();
  const pkg = detectTopicAndCollectSources(fullQuery, hybridSources);

  const omText = buildOromoContent(prompt, pkg, noBillingMode);
  const amText = buildAmharicContent(prompt, pkg, noBillingMode);
  const enText = buildEnglishContent(prompt, pkg, noBillingMode);

  let outputText = '';
  const separatedVersions: { om?: string; am?: string; en?: string } = {};

  if (targets.length === 1) {
    if (targets[0] === 'am') {
      outputText = amText;
      separatedVersions.am = amText;
    } else if (targets[0] === 'en') {
      outputText = enText;
      separatedVersions.en = enText;
    } else {
      outputText = omText;
      separatedVersions.om = omText;
    }
  } else {
    const parts: string[] = [];
    if (targets.includes('om')) {
      parts.push(`━━━━━━━━━━━━━━━━━━\nAFAN OROMOO\n━━━━━━━━━━━━━━━━━━\n${omText}`);
      separatedVersions.om = omText;
    }
    if (targets.includes('am')) {
      parts.push(`━━━━━━━━━━━━━━━━━━\nአማርኛ\n━━━━━━━━━━━━━━━━━━\n${amText}`);
      separatedVersions.am = amText;
    }
    if (targets.includes('en')) {
      parts.push(`━━━━━━━━━━━━━━━━━━\nENGLISH\n━━━━━━━━━━━━━━━━━━\n${enText}`);
      separatedVersions.en = enText;
    }
    outputText = parts.join('\n\n');
  }

  const citations = pkg.matchedPrecedents.map((f) => ({
    fileNumber: f.fileNumber,
    volume: f.volume,
    postNumber: f.postNumber,
    telegramUrl: f.postUrl || (f.postNumber ? `https://t.me/${f.channelHandle || 'seeraai_ethio'}/${f.postNumber}` : ''),
    principle: f.principle.om,
    articles: f.keyArticles?.om || '',
  }));

  return {
    text: outputText,
    separatedVersions,
    citations,
    sourceCount: pkg.totalSourceCount,
    hasVerifiedEvidence: pkg.totalSourceCount > 0,
  };
}
