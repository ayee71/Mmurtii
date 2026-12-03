import { FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY } from '../shared/foundationalLegalGlossary';

export interface LegalGlossaryEntry {
  id: string;
  category: 'constitutional' | 'labor' | 'commercial' | 'civilCourt';
  om: {
    term: string;
    definition: string;
    usage: string;
  };
  am: {
    term: string;
    definition: string;
    usage: string;
  };
  en: {
    term: string;
    definition: string;
    usage: string;
  };
  sourceReference: string;
}

export const LEGAL_GLOSSARY_DATA: LegalGlossaryEntry[] = FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY.map((entry) => ({
  id: entry.id,
  category: entry.legacyCategory,
  om: {
    term: entry.om.term,
    definition: entry.om.definition,
    usage: entry.om.usage,
  },
  am: {
    term: entry.am.term,
    definition: entry.am.definition,
    usage: entry.am.usage,
  },
  en: {
    term: entry.en.term,
    definition: entry.en.definition,
    usage: entry.en.usage,
  },
  sourceReference: entry.sourceReference,
}));
