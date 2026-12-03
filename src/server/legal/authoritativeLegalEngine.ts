import { findRelevantTelegramPrecedents, MasterLegalFile } from '../../data/telegramMasterArchive';
import { CASSATION_PRECEDENTS_DATA, CassationPrecedent } from '../../data/cassationPrecedents';
import { OROMIA_AND_FEDERAL_LEGISLATION_DB, LegalEnactment } from '../../data/legislationDatabase';
import { findSDFHHArticle, SDFHH_ARTICLES_DATABASE, SDFHHArticle } from '../../data/sdfhhCodeDatabase';
import { analyzeQueryTokens, scoreTextAgainstQuery } from '../../shared/legalKeywordMatcher';
import { expandLegalSynonymsAndConcepts } from './questionUnderstanding';

export interface SynthesizeLegalParams {
  prompt: string;
  context?: string;
  language?: 'om' | 'am' | 'en';
  targets?: ('om' | 'am' | 'en')[];
  taskType?: string;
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
}

interface LegalContextPackage {
  matchedPrecedents: MasterLegalFile[];
  matchedCassations: CassationPrecedent[];
  matchedEnactments: LegalEnactment[];
  matchedSdfhh: SDFHHArticle[];
  detectedTopic: string;
}

function detectTopicAndCollectSources(queryText: string): LegalContextPackage {
  const query = queryText.toLowerCase();
  const queryInfo = analyzeQueryTokens(queryText);

  // 1. Extract explicit & topic-matched SDFHH articles
  const matchedSdfhh: SDFHHArticle[] = [];
  for (const artNo of queryInfo.articleNumbers) {
    const parsed = parseInt(artNo, 10);
    if (!Number.isNaN(parsed)) {
      const art = findSDFHHArticle(parsed);
      if (art && !matchedSdfhh.some(a => a.number === art.number)) {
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
      if (!matchedSdfhh.some(a => a.number === s.art.number)) {
        matchedSdfhh.push(s.art);
        if (matchedSdfhh.length >= 3) break;
      }
    }
  }

  // 2. Precedents from Master Archive
  const matchedPrecedents = findRelevantTelegramPrecedents(queryText, 4);

  // 3. Precedents from Cassation DB scored strictly by question words, stems & numbers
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
    .filter((x) => x.evalRes.score >= 6 && (x.evalRes.substantiveHitCount > 0 || x.evalRes.exactIdHits > 0))
    .sort((a, b) => b.evalRes.score - a.evalRes.score)
    .slice(0, 3)
    .map((x) => x.cas);

  // 4. Enactments from Legislation DB scored strictly by question words, stems & numbers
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
            text: (leg.fullTextArticles || []).map((a) => `${a.articleNumber} ${a.title || ''} ${a.content?.om || ''} ${a.content?.en || ''}`).join(' '),
            weight: 4,
          },
        ],
        {
          candidateProclamationNumber: leg.number,
          candidateArticleNumbers: (leg.fullTextArticles || []).map((a) => a.articleNumber),
        }
      ),
    }))
    .filter((x) => x.evalRes.score >= 6 && (x.evalRes.substantiveHitCount > 0 || x.evalRes.exactIdHits > 0))
    .sort((a, b) => b.evalRes.score - a.evalRes.score)
    .slice(0, 3)
    .map((x) => x.leg);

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

  return {
    matchedPrecedents,
    matchedCassations,
    matchedEnactments,
    matchedSdfhh,
    detectedTopic,
  };
}

function buildOromoContent(prompt: string, pkg: LegalContextPackage): string {
  const p = pkg.matchedPrecedents[0];
  const postUrl = p ? (p.postUrl || (p.postNumber ? `https://t.me/${p.channelHandle || 'seeraai_ethio'}/${p.postNumber}` : '')) : '';
  const articles = p?.keyArticles?.om || '';

  const secondPrecedent = pkg.matchedPrecedents[1] ? `
• Galmee Lakkoofsa: Galmee Lakk. ${pkg.matchedPrecedents[1].fileNumber}
• Mana Murtii & Jildii: Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa (${pkg.matchedPrecedents[1].volume})
• Madda Telegram: @${pkg.matchedPrecedents[1].channelHandle || 'seeraai_ethio'}${pkg.matchedPrecedents[1].postUrl || pkg.matchedPrecedents[1].postNumber ? `\n• Linkii Postii Telegram: ${pkg.matchedPrecedents[1].postUrl || `https://t.me/${pkg.matchedPrecedents[1].channelHandle || 'seeraai_ethio'}/${pkg.matchedPrecedents[1].postNumber}`}` : ''}
• Qajeeltoo Dirqisiisaa (Ratio Decidendi): ${pkg.matchedPrecedents[1].principle.om}${pkg.matchedPrecedents[1].keyArticles?.om ? `\n• Wabii Seeraa: ${pkg.matchedPrecedents[1].keyArticles.om}` : ''}` : '';

  let specificStatutes = '';
  if (pkg.matchedSdfhh.length > 0) {
    specificStatutes += `\n- Tumaalee Seera Adeemsa Falmii Hariiroo Hawaasaa (SDFHH):\n` +
      pkg.matchedSdfhh.map(a => `  • ${a.articleLabel} (${a.titleOm}): ${a.summaryOm}`).join('\n');
  }
  if (pkg.matchedEnactments.length > 0) {
    specificStatutes += `\n- Labsii fi Dambiiwwan Rogummaa Qaban:\n` +
      pkg.matchedEnactments.map(e => `  • ${e.title.om} (${e.number}): ${e.summary.om}`).join('\n');
  }
  if (pkg.matchedCassations.length > 0) {
    specificStatutes += `\n- Murtiilee Dhaddacha Ijibbaataa Kuusaa keessatti argaman:\n` +
      pkg.matchedCassations.map(c => `  • Galmee Lakk. ${c.fileNumber} (Jildii ${c.volume}): ${c.bindingPrinciple?.om || c.legalIssue?.om || ''}`).join('\n');
  }

  const precedentSection = p
    ? `🏛️ MURTIILEE DHADDACHA IJIBBAATAA DIRQISIISOO (BINDING CASSATION PRECEDENTS):
• Galmee Lakkoofsa: Galmee Lakk. ${p.fileNumber}
• Mana Murtii & Jildii: Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa (${p.volume})
• Madda Telegram: @${p.channelHandle || 'seeraai_ethio'}${postUrl ? `\n• Linkii Postii Telegram: ${postUrl}` : ''}
• Qajeeltoo Dirqisiisaa (Ratio Decidendi): ${p.principle.om}${articles ? `\n• Wabii Seeraa: ${articles}` : ''}${secondPrecedent}`
    : `🏛️ MURTIILEE DHADDACHA IJIBBAATAA:
• Murtii Dhaddacha Ijibbaataa kallattiin gaaffii kana waliin wal-simu kuusaa naannawaa keessatti hin argamne (Maddi seeraa dabalataa ni barbaachisa).`;

  return `1. Ibsa Gabaabaa:
Dhimmi seeraa dhiyaate kun gaaffii: "${prompt.trim().slice(0, 180)}${prompt.length > 180 ? '...' : ''}" irratti kan xiyyeeffatu yoo ta'u; mirga, dirqama fi qajeeltoowwan seeraa kuusaa seeraa keessatti argaman bu'uureffatee xiinxalameera.

2. Xiinxala Seeraa:
Bu'uura Heera Mootummaa Federaalawaa Dimokraatawaa Rippaablikii Itoophiyaa (RDFI), seera hariiroo hawaasaa, fi labsiiwwan rogummaa qabaniin, dhimmi dhiyaate kun ragaalee fi sanadoota seera duratti dhiyaatan qulqulleessuun ilaalamuu qaba.${specificStatutes}

${precedentSection}

3. Furmaata / Tarkaanfii:
1. Ragaalee fi Sanadoota Qopheeffachuu: Sanadoota, waraqaa ragaa mirkaneessaa, waliigalteewwan barreeffamaa fi ragaalee namaa dhimma kana deeggaran qindeessuun barbaachisaadha.
2. Sadarkaa Mana Murtiitti Iyyannoo Dhiyeessuu: Bu'uura seera adeemsa falmiitiin mana murtii aangoo qabutti iyyannoo ykn deebii seeraa qabxiiwwan mirkanaa'an caqasuun dhiyeessuu.
3. Darbiinsa Yeroo Eeguu: Mirga ofii eegsisuuf yeroo seeraan murtaa'e keessatti tarkaanfii seeraa fudhachuu.

4. Akeekkachiisa:
Kun hubannoo seeraatiif kan qophaa'e qofa; gorsa ogeessa seeraa (abukaatoo) bakka hin bu'u.`;
}

function buildAmharicContent(prompt: string, pkg: LegalContextPackage): string {
  const p = pkg.matchedPrecedents[0];
  const postUrl = p ? (p.postUrl || (p.postNumber ? `https://t.me/${p.channelHandle || 'seeraai_ethio'}/${p.postNumber}` : '')) : '';
  const articles = p?.keyArticles?.om || '';

  const precedentSection = p
    ? `🏛️ አስገዳጅ የሰበር ችሎት ውሳኔዎች (BINDING CASSATION PRECEDENTS):
• የመዝገብ ቁጥር፡ መዝገብ ቁጥር ${p.fileNumber}
• ፍርድ ቤትና ቅጽ፡ የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት (${p.volume})
• የቴሌግራም ምንጭ፡ @${p.channelHandle || 'seeraai_ethio'}${postUrl ? `\n• የቴሌግራም ፖስት ሊንክ፡ ${postUrl}` : ''}
• አስገዳጅ የሕግ ትርጉም (Ratio Decidendi)፡ ${p.principle.om}${articles ? `\n• የሕግ ድንጋጌዎች፡ ${articles}` : ''}`
    : `🏛️ የሰበር ችሎት ውሳኔዎች:
• ከዚህ ጥያቄ ጋር በቀጥታ የሚገናኝ የተመዘገበ የሰበር ውሳኔ በአካባቢያዊ ማህደር ውስጥ አልተገኘም (ተጨማሪ የሕግ ምንጭ ያስፈልጋል)።`;

  return `1. አጭር ማብራሪያ:
የቀረበው የሕግ ጉዳይ: "${prompt.trim().slice(0, 180)}${prompt.length > 180 ? '...' : ''}" በሚለው ጥያቄ ላይ ያተኮረ ሲሆን፤ በማህደሩ ውስጥ የተገኙ የሕግ መብቶችና መርሆዎችን መሠረት በማድረግ የተተነተነ ነው።

2. የሕግ ትንታኔ:
በኢትዮጵያ ፌዴራላዊ ዴሞክራሲያዊ ሪፐብሊክ ሕገ-መንግሥት፣ በፍትሐብሔር ሕግ እና አግባብነት ባላቸው አዋጆች መሠረት ማንኛውም የሕግ ግንኙነትና ማስረጃ በሕጉ የተደነገገውን የአሰራር ሥርዓትና የይርጋ ጊዜ ማሟላት ይኖርበታል።

${precedentSection}

3. የመፍትሔ እርምጃዎች:
1. ተጨባጭ ማስረጃዎችን ማደራጀት፡ የጽሑፍ ውሎችን፣ የይዞታ ማረጋገጫዎችን እና ደጋፊ የሰው ማስረጃዎችን ማሟላት።
2. ሥልጣን ላለው ፍርድ ቤት ማመልከቻ ማቅረብ፡ የተረጋገጡ የሕግ ድንጋጌዎችንና የሰበር ውሳኔዎችን በመጥቀስ ጥያቄን ማቅረብ።
3. የይርጋ ጊዜን ማክበር፡ መብትን ለማስከበር በሕግ የተወሰነውን የጊዜ ገደብ ጠብቆ እርምጃ መውሰድ።

4. ማሳሰቢያ:
ይህ ለሕግ ግንዛቤ የተዘጋጀ ብቻ ሲሆን፤ የሕግ ባለሙያ (ጠበቃ) ቀጥተኛ ምክርን አይተካም።`;
}

function buildEnglishContent(prompt: string, pkg: LegalContextPackage): string {
  const p = pkg.matchedPrecedents[0];
  const postUrl = p ? (p.postUrl || (p.postNumber ? `https://t.me/${p.channelHandle || 'seeraai_ethio'}/${p.postNumber}` : '')) : '';
  const articles = p?.keyArticles?.en || p?.keyArticles?.om || '';

  const precedentSection = p
    ? `🏛️ BINDING CASSATION PRECEDENT:
• File Number: File No. ${p.fileNumber}
• Court & Volume: Federal Supreme Court Cassation Division (${p.volume})
• Official Telegram Source: @${p.channelHandle || 'seeraai_ethio'}${postUrl ? `\n• Telegram Direct Post Link: ${postUrl}` : ''}
• Binding Principle (Ratio Decidendi): ${p.principle.en || p.principle.om}${articles ? `\n• Statutory Citations: ${articles}` : ''}`
    : `🏛️ CASSATION PRECEDENTS:
• No directly matching Cassation decision was found in the local archive for this specific query (additional statutory or judicial sources required).`;

  return `1. Executive Summary:
This legal analysis addresses the inquiry regarding: "${prompt.trim().slice(0, 180)}${prompt.length > 180 ? '...' : ''}". The matter is evaluated against verified constitutional principles, statutory proclamations, and archived precedent records.

2. Legal Analysis & Cassation Precedents:
Under the Constitution of the Federal Democratic Republic of Ethiopia (FDRE) and applicable federal and regional enactments:
- Documentary and statutory compliance: Rights and claims must conform strictly to formal registration, procedural thresholds, and valid certification.
- Statutory limitation and judicial enforceability: Claims must be asserted within the prescribed statutory period of limitation.

${precedentSection}

3. Actionable Remedies & Procedural Steps:
1. Evidence Compilation: Organize primary documentary records, contracts, certifications, and witness affidavits.
2. Court/Administrative Filing: File appropriate pleadings or statements of defense before the competent jurisdiction citing verified statutes and precedents.
3. Observance of Limitation Periods: Ensure statutory limitation periods are respected to preclude summary procedural dismissal.

4. Mandatory Disclaimer:
This analysis is provided for legal informational and judicial guidance purposes only; it does not substitute formal licensed attorney consultation.`;
}

export function synthesizeAuthoritativeLegalAnswer(params: SynthesizeLegalParams): SynthesizedLegalResult {
  const { prompt, context = '', targets = ['om'] } = params;
  const fullQuery = `${prompt} ${context}`.trim();
  const pkg = detectTopicAndCollectSources(fullQuery);

  const omText = buildOromoContent(prompt, pkg);
  const amText = buildAmharicContent(prompt, pkg);
  const enText = buildEnglishContent(prompt, pkg);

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
    // Multi-language output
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

  const citations = pkg.matchedPrecedents.map(f => ({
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
  };
}
