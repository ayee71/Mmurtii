import { MASTER_FILES, findRelevantTelegramPrecedents } from '../data/telegramMasterArchive';
import { CASSATION_PRECEDENTS_DATA } from '../data/cassationPrecedents';
import { OROMIA_CASSATION_VOL_7_TO_11 } from '../data/oromiaCassationVol7To11Index';
import { analyzeQueryTokens, scoreTextAgainstQuery } from '../shared/legalKeywordMatcher';
import { getStoredAiOutputLanguage } from './storage';
import { AiOutputLanguage, normalizeAiOutputLanguage } from '../shared/aiOutputLanguage';

export interface ArchiveAssistantResult {
  answer: string;
  source: 'remote-assistant' | 'local-gemini';
  endpoint: string;
  structuredSections?: {
    deebiiSeeraa?: string;
    ragummaa?: string;
    qajeeltoo?: string;
    gorsa?: string;
  };
}

export function parseArchiveAssistantResponse(text: string): {
  deebiiSeeraa?: string;
  ragummaa?: string;
  qajeeltoo?: string;
  gorsa?: string;
} {
  const sections: {
    deebiiSeeraa?: string;
    ragummaa?: string;
    qajeeltoo?: string;
    gorsa?: string;
  } = {};

  // Match 1. DEEBII SEERAA
  const m1 = text.match(/1\.\s*DEEBII SEERAA[^\n]*\n([\s\S]*?)(?=2\.\s*RAGUMMAA|$)/i);
  if (m1 && m1[1]) sections.deebiiSeeraa = m1[1].trim();

  // Match 2. RAGUMMAA SEERAA FI MURTIIWWAN IJIBBAATAA
  const m2 = text.match(/2\.\s*RAGUMMAA[^\n]*\n([\s\S]*?)(?=3\.\s*QAJEELTOO|$)/i);
  if (m2 && m2[1]) sections.ragummaa = m2[1].trim();

  // Match 3. QAJEELTOO BU'UURAA
  const m3 = text.match(/3\.\s*QAJEELTOO[^\n]*\n([\s\S]*?)(?=4\.\s*GORSA|$)/i);
  if (m3 && m3[1]) sections.qajeeltoo = m3[1].trim();

  // Match 4. GORSA QABATAMAA
  const m4 = text.match(/4\.\s*GORSA[^\n]*\n([\s\S]*?)$/i);
  if (m4 && m4[1]) sections.gorsa = m4[1].trim();

  return sections;
}

export async function askArchiveAssistant(
  question: string,
  language?: AiOutputLanguage,
  providedContextCases?: any[]
): Promise<ArchiveAssistantResult> {
  const resolvedLang = normalizeAiOutputLanguage(language, getStoredAiOutputLanguage()).language;

  if (!question || !question.trim()) {
    throw new Error(
      resolvedLang === 'am'
        ? 'የሕግ ጥያቄው ባዶ መሆን አይችልም'
        : resolvedLang === 'en'
          ? 'Legal question cannot be empty'
          : 'Gaaffiin seeraa hin ibsamne'
    );
  }

  // 1. Gather context from Telegram Master files
  const matchedTelegram = providedContextCases && providedContextCases.length > 0
    ? providedContextCases
    : findRelevantTelegramPrecedents(question, 8);

  const telegramSummary = matchedTelegram
    .map(
      (f: any) =>
        `• Telegram Galmee #${f.fileNumber} (${f.volume}): ${f.title?.[resolvedLang] || f.title?.om || f.title?.en || ''} - Principle: ${f.principle?.[resolvedLang] || f.principle?.om || f.principle?.en || ''} (Articles: ${f.keyArticles?.[resolvedLang] || f.keyArticles?.om || f.keyArticles?.en || ''})`
    )
    .join('\n');

  // 2. Gather context from Federal Cassation Precedents & MMWO Vol 7-11 Oromia Cassation Decisions
  const queryTokens = analyzeQueryTokens(question);
  const scoredFederal = CASSATION_PRECEDENTS_DATA.map((c) => {
    const ev = scoreTextAgainstQuery(
      queryTokens,
      [
        { label: 'file', text: c.fileNumber, weight: 8 },
        { label: 'issue', text: `${c.legalIssue.om} ${c.legalIssue.am} ${c.legalIssue.en}`, weight: 4 },
        { label: 'holding', text: `${c.bindingPrinciple.om} ${c.bindingPrinciple.am} ${c.bindingPrinciple.en}`, weight: 5 },
        { label: 'statutes', text: c.statutoryProvisions.join(' '), weight: 4.5 },
      ],
      {
        candidateDecisionNumber: c.fileNumber,
        candidateArticleNumbers: c.statutoryProvisions,
      }
    );
    return { c, ev };
  })
    .filter((x) => x.ev.exactIdHits > 0 || (x.ev.substantiveHitCount >= 2 && x.ev.score >= 7))
    .sort((a, b) => b.ev.score - a.ev.score)
    .slice(0, 3);

  const cassationSummary = scoredFederal
    .map(
      ({ c }) =>
        `• Federal Cassation File #${c.fileNumber} (Vol. ${c.volume}, Year ${c.yearEC}): Issue: ${c.legalIssue?.[resolvedLang] || c.legalIssue.om} - Holding: ${c.bindingPrinciple?.[resolvedLang] || c.bindingPrinciple.om} (Provisions: ${c.statutoryProvisions.join(', ')})`
    )
    .join('\n');

  const scoredOromia = OROMIA_CASSATION_VOL_7_TO_11.map((rec) => {
    const ev = scoreTextAgainstQuery(
      queryTokens,
      [
        { label: 'file', text: rec.fileNumber, weight: 8 },
        { label: 'parties', text: rec.partiesSummary, weight: 2.5 },
        { label: 'issue', text: rec.legalIssueSummary, weight: 4.5 },
        { label: 'holding', text: rec.holdingOrRule, weight: 5 },
        { label: 'ocr', text: rec.kutaa3OcrPrinciple || '', weight: 4 },
        { label: 'statutes', text: rec.statutoryProvisions.join(' '), weight: 4.5 },
        { label: 'keywords', text: rec.keywords.join(' '), weight: 3.5 },
      ],
      {
        candidateDecisionNumber: rec.fileNumber,
        candidateArticleNumbers: rec.statutoryProvisions,
      }
    );
    return { rec, ev };
  })
    .filter((x) => x.ev.exactIdHits > 0 || (x.ev.substantiveHitCount >= 2 && x.ev.score >= 7.5))
    .sort((a, b) => b.ev.score - a.ev.score)
    .slice(0, 4);

  const oromiaSummary = scoredOromia
    .map(
      ({ rec }) =>
        `• Oromia Supreme Court Cassation (MMWO) Jildii ${rec.volume} — Galmee Lakk. ${rec.fileNumber} (Guyyaa ${rec.decisionDate}, ${rec.pdfPages}): Parties: ${rec.partiesSummary} | Issue: ${rec.legalIssueSummary} | Holding: ${rec.holdingOrRule} | Provisions: ${rec.statutoryProvisions.join(', ')}`
    )
    .join('\n');

  const contextPrecedents = [telegramSummary, cassationSummary, oromiaSummary].filter(Boolean).join('\n\n');

  // Call the server proxy endpoint which executes the local Gemini archive assistant
  const response = await fetch('/api/gemini/archive-assistant', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      question,
      language: resolvedLang,
      outputLanguage: resolvedLang,
      contextCases: matchedTelegram,
      contextPrecedents,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Server request failed with status ${response.status}`);
  }

  const data = await response.json();
  const rawAnswer = data.answer || '';
  const structuredSections = parseArchiveAssistantResponse(rawAnswer);

  return {
    answer: rawAnswer,
    source: data.source || 'local-gemini',
    endpoint: data.endpoint || 'local-gemini-archive-assistant',
    structuredSections,
  };
}

/**
 * Universal helper matching Wako Legal Studio client API pattern:
 * askWakoLegalAI("Darbiinsi yeroo falmii lafa baadiyaa Oromiyaa keessatti waggaa meeqa?")
 */
export async function askWakoLegalAI(
  question: string,
  language?: AiOutputLanguage,
  contextCases?: any[]
): Promise<string> {
  const res = await askArchiveAssistant(question, language, contextCases);
  return res.answer;
}
