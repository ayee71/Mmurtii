import type { Language } from '../i18n/translations';

export interface SeparatedTrilingualVersions {
  om?: string;
  am?: string;
  en?: string;
}

/**
 * Extracts per-language sections from combined trilingual AI output.
 * Handles both standard `━━━━━━━━━━` dividers and Facebook `⚖️ MATA-DUREE` / `⚖️ ርዕስ` / `⚖️ TITLE` blocks.
 */
export function extractTrilingualSeparatedVersions(
  content: string,
  existing?: SeparatedTrilingualVersions | null
): SeparatedTrilingualVersions {
  const result: SeparatedTrilingualVersions = {};
  if (existing?.om && existing.om.trim()) result.om = existing.om.trim();
  if (existing?.am && existing.am.trim()) result.am = existing.am.trim();
  if (existing?.en && existing.en.trim()) result.en = existing.en.trim();

  const text = (content || '').trim();
  if (!text) return result;

  // 1. Standard box-drawing separator blocks (handles 10+ horizontal rule chars)
  const dividerBlockPattern =
    /━{8,}\s*(AFAN OROMOO|AFAAN OROMOO|Oromo|አማርኛ|AMHARIC|ENGLISH)\s*━{8,}\s*([\s\S]*?)(?=━{8,}\s*(?:AFAN OROMOO|AFAAN OROMOO|Oromo|አማርኛ|AMHARIC|ENGLISH)\s*━{8,}|$)/gi;

  let match: RegExpExecArray | null;
  while ((match = dividerBlockPattern.exec(text)) !== null) {
    const header = (match[1] || '').trim().toLowerCase();
    const body = (match[2] || '').replace(/\s*━{8,}\s*$/, '').trim();
    if (!body) continue;

    if ((header.includes('orom') || header === 'oromo') && !result.om) {
      result.om = body;
    } else if ((header.includes('አማርኛ') || header.includes('amharic')) && !result.am) {
      result.am = body;
    } else if (header.includes('english') && !result.en) {
      result.en = body;
    }
  }

  // 2. Facebook social post trilingual format: ⚖️ MATA-DUREE / ⚖️ ርዕስ / ⚖️ TITLE
  if (!result.om || !result.am || !result.en) {
    const fbOmMatch = text.match(/⚖️\s*MATA-DUREE[\s\S]*?(?=━{6,}|⚖️\s*ርዕስ|⚖️\s*TITLE|$)/i);
    const fbAmMatch = text.match(/⚖️\s*ርዕስ[\s\S]*?(?=━{6,}|⚖️\s*TITLE|$)/i);
    const fbEnMatch = text.match(/⚖️\s*TITLE[\s\S]*?(?=━{8,}|$)/i);

    if (fbOmMatch && !result.om) {
      result.om = fbOmMatch[0].replace(/\s*━{6,}\s*$/, '').trim();
    }
    if (fbAmMatch && !result.am) {
      result.am = fbAmMatch[0].replace(/\s*━{6,}\s*$/, '').trim();
    }
    if (fbEnMatch && !result.en) {
      result.en = fbEnMatch[0].replace(/\s*━{8,}\s*$/, '').trim();
    }
  }

  return result;
}

export function normalizeSelectedOutputLanguages(
  outputLanguages?: Language[] | 'all' | null,
  fallbackLanguage: Language = 'om'
): { languages: Language[]; mode: 'single' | 'all_3' } {
  if (outputLanguages === 'all') {
    return { languages: ['om', 'am', 'en'], mode: 'all_3' };
  }
  if (Array.isArray(outputLanguages)) {
    const valid = Array.from(
      new Set(
        outputLanguages.filter((l): l is Language => l === 'om' || l === 'am' || l === 'en')
      )
    );
    if (valid.length === 3) {
      return { languages: ['om', 'am', 'en'], mode: 'all_3' };
    }
    if (valid.length > 0) {
      return { languages: valid, mode: 'single' };
    }
  }
  return { languages: [fallbackLanguage], mode: 'single' };
}

export function hasMultipleLanguageVersions(
  separated?: SeparatedTrilingualVersions | null,
  outputLanguages?: Language[] | null
): boolean {
  const populatedCount = separated
    ? (['om', 'am', 'en'] as const).filter((lang) => Boolean(separated[lang]?.trim())).length
    : 0;
  if (populatedCount >= 2) return true;
  if (Array.isArray(outputLanguages) && outputLanguages.length >= 2) return true;
  return false;
}
