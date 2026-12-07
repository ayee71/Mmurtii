import { Language } from '../i18n/translations';
import { AiOutputLanguage } from '../shared/aiOutputLanguage';
import { getUserScopedKey } from './storage';

export type JudgmentCaseType = 'Yakka' | 'Hariiroo Hawaasaa' | 'Lafa' | 'Kan biraa';

export interface JudgmentFormData {
  courtName: string;
  formCode: string;
  caseNo: string;
  decisionDate: string;
  defendant: string;
  prosecutor: string;
  judge: string;
  caseType: JudgmentCaseType;
  legalBasis: string;
  claim: string;
  defence: string;
  issues: string;
  evidence: string;
  analysis: string;
  decision: string;
  signDate: string;
  clerk: string;
  fineBasis: string;
  baseFine: string;
  extraFine: string;
  deduction: string;
  deductionReason: string;
  ocrText: string;
}

export interface FineCalculationResult {
  base: number;
  extra: number;
  deduction: number;
  total: number;
  formattedTotal: string;
}

export interface SampleJudgmentFormat {
  id: string;
  title: string;
  caseType: JudgmentCaseType;
  description: string;
  isBuiltIn: boolean;
  createdAt: string;
  sampleJudgmentText: string;
  fields: Partial<JudgmentFormData>;
}

export interface CreateSampleJudgmentInput {
  title: string;
  caseType: JudgmentCaseType;
  description?: string;
  sampleJudgmentText: string;
  fields?: Partial<JudgmentFormData>;
}

export const DOOBBAA_DEFAULT_COURT_NAME = 'Mana Murtii Aanaa Doobbaa';
export const DOOBBAA_FORM_CODE = 'Waraqaa hojii — 03/2017';
export const DOOBBAA_LEGAL_NOTICE_OM =
  "Hubachiisa seeraa: Uunkaan kun odeeffannoo galmeessuu, qindeessuu fi shallaggii herregaa qofaaf gargaara. Bu'aan shallaggii murtii seeraa ofumaan hin murteessu. Bu'uura seeraa, daangaa adabbii fi murtii dhumaa abbaa seeraatiin mirkanaa'uu qabu.";

export const JUDGMENT_FORM_STORAGE_KEY = 'doobbaaJudgmentForm';
export const CUSTOM_SAMPLES_STORAGE_KEY = 'seera_uunkaa_murtii_samples_v1';

export function createEmptyJudgmentForm(): JudgmentFormData {
  return {
    courtName: DOOBBAA_DEFAULT_COURT_NAME,
    formCode: DOOBBAA_FORM_CODE,
    caseNo: '',
    decisionDate: '',
    defendant: '',
    prosecutor: '',
    judge: '',
    caseType: 'Yakka',
    legalBasis: '',
    claim: '',
    defence: '',
    issues: '',
    evidence: '',
    analysis: '',
    decision: '',
    signDate: '',
    clerk: '',
    fineBasis: '',
    baseFine: '0',
    extraFine: '0',
    deduction: '0',
    deductionReason: '',
    ocrText: '',
  };
}

/**
 * Computes monetary penalty arithmetic using the exact rule from Doobbaa form:
 * total = max(0, max(0, baseFine) + max(0, extraFine) - max(0, deduction))
 */
export function calculateFineTotals(
  baseFine: string | number,
  extraFine: string | number,
  deduction: string | number
): FineCalculationResult {
  const safeNum = (val: string | number): number => {
    const parsed = Number(val);
    if (!Number.isFinite(parsed) || parsed < 0) return 0;
    return parsed;
  };
  const base = safeNum(baseFine);
  const extra = safeNum(extraFine);
  const ded = safeNum(deduction);
  const total = Math.max(0, base + extra - ded);
  const formattedTotal = total.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return {
    base,
    extra,
    deduction: ded,
    total,
    formattedTotal,
  };
}

export const BUILT_IN_SAMPLE_FORMATS: SampleJudgmentFormat[] = [
  {
    id: 'sample_criminal_structure_v1',
    title: 'Fakkeenya Bifa Murtii Yakkaa (Criminal Judgment Template)',
    caseType: 'Yakka',
    description:
      'Caasaa murtii yakkaa: himannaa abbaa alangaa, deebii himatamaa, dhimmoota falmii, madaallii ragaa, xiinxala seeraa, murtii fi shallaggii adabbii. (Fakkeenya qofa — ragaan dhugaa abbaa seeraatiin guutama.)',
    isBuiltIn: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    sampleJudgmentText: `MANA MURTII AANAA DOOBBAA
WARAQAA MURTII DHIMMA YAKKAA (FAKKKEENYA CAASAA QOFA)
Lakkoofsa Galmee: [Lakkoofsa Galmee Galchi]
Guyyaa Murtii: [Guyyaa Murtii]
Himataa: Abbaa Alangaa Aanaa [Maqaa / Waajjira]
Himatamaa: [Maqaa Guutuu Himatamaa]
Abbaa Seeraa: [Maqaa Abbaa Seeraa]

1. CUUNFAA HIMANNAA
Abbaan Alangaa himannaa guyyaa [Guyyaa] dhiyeesseen, himatamaan [Maqaa Himatamaa] gaafa [Guyyaa Gochaa] bakka [Bakka] jedhamutti gocha [Ibsa Gochaa] raawwateera jechuun [Seera Yakkaa / Labsii Keewwata Mirkanaa'e] jalatti himateera.

2. DEEBII HIMATAMAA
Himatamaan himannaa dhiyaate erga dubbifameefii booda: "[Deebii / mormii / himatamaan gocha kana haale ykn amane]" jechuun deebii kenneera.

3. DHIMMOOTA FALMII (GAAFFILEE MURTII)
1) Himatamaan gocha itti himatame ragaan mirkanaa'eeraa?
2) Yoo mirkanaa'e, keewwata seeraa itti himatame jalatti badii qabaataa?
3) Adabbiin madaalawaa ta'e maal ta'uu qaba?

4. XIINXALA RAGAA FI MADAALLII ISAA
Manichi murtii ragaa barreeffamaa fi ragaa namaa [Lakk. Ragaa] himataan dhiyeesse akkasumas ragaa ittisaa himatamaa wal bira qabuun madaaleera: [Madaallii amanamummaa fi wal-simannaa ragaa].

5. XIINXALA SEERAA
Haala ragaa mirkanaa'e irraa ka'uun, ulaagaa seeraa [Seera / Keewwata Mirkanaa'e] jalatti tumame waliin yoo madaalamu: [Wal-simannaa seeraa fi sababa murtii].

6. MURTII FI SHALLAGGII ADABBII
Manichi murtii dhimma kana qulqullinaan qoratee murteessee jira:
- Murtee balleessummaa / bilisa baasuu: [Murtee]
- Bu'uura seeraa adabbii: [Keewwata fi sadarkaa adabbii]
- Adabbii maallaqaa (yoo jiraate): Adabbii bu'uuraa + dabalataa − hir'ina = [Ida'ama] Birrii.
- Mirgi oliyyannoo seeraan eegamaadha.`,
    fields: {
      caseType: 'Yakka',
      legalBasis: '[Seera Yakkaa / Labsii fi Keewwata mirkanaa’e asitti galchi]',
      claim:
        'Abbaan Alangaa himannaa guyyaa [Guyyaa] dhiyeesseen, himatamaan [Maqaa] bakka [Bakka] jedhamutti gocha [Ibsa Gochaa] raawwateera jechuun himateera.',
      defence:
        'Himatamaan himannaa irratti deebii kenneen: [Amanuu / haaluu fi sababa ittisaa asitti ibsi].',
      issues:
        '1. Gochi himatame ragaan mirkanaa’eeraa?\n2. Keewwata himannaa jalatti itti gaafatamummaan seeraa ni jiraataa?\n3. Adabbiin seeraa fi sababoonni salphisoo/cimsoo maal ta’u?',
      evidence:
        'Ragaaleen himataa fi ittisaa dhiyaatan: [Tarreeffama ragaa fi madaallii amanamummaa isaa].',
      analysis:
        'Ragaalee mirkanaa’an tumaa seeraa [Keewwata] waliin wal-bira qabamanii yoo xiinxalaman: [Xiinxala seeraa].',
      decision:
        '1. Himatamaan keewwata [Keewwata] jalatti [balleessaa dha / bilisa].\n2. Adabbiin seeraan murtaa’e: [Murtee adabbii fi shallaggii].\n3. Mirgi oliyyannoo guyyaa seeraan murtaa’e keessatti eegamaadha.',
      fineBasis: '[Keewwata adabbii fi qajeelfama murtee adabbii galchi]',
    },
  },
  {
    id: 'sample_civil_structure_v1',
    title: 'Fakkeenya Bifa Murtii Hariiroo Hawaasaa (Civil Judgment Template)',
    caseType: 'Hariiroo Hawaasaa',
    description:
      'Caasaa murtii hariiroo hawaasaa: falmii waliigaltee, beenyaa, fi mirga qabeenyaa (SDFHH fi Koodii Siivilii bu’uura godhatee kan guutamu).',
    isBuiltIn: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    sampleJudgmentText: `MANA MURTII AANAA DOOBBAA
WARAQAA MURTII HARIIROO HAWAASAA (FAKKEENYA CAASAA QOFA)
Lakkoofsa Galmee: [Lakkoofsa Galmee Galchi]
Guyyaa Murtii: [Guyyaa Murtii]
Himataa: [Maqaa Himataa]
Himatamaa: [Maqaa Himatamaa]
Abbaa Seeraa: [Maqaa Abbaa Seeraa]

1. CUUNFAA HIMANNAA
Himataan iyyannoo guyyaa [Guyyaa] dhiyeesseen, himatamaa waliin [dhimma waliigaltee / qabeenyaa / beenyaa] irratti mirgi koo sarbameera waan ta’eef [gaaffii murtaa’e] akka naaf murtaa’u gaafateera.

2. DEEBII HIMATAMAA
Himatamaan deebii barreeffamaa dhiyeesseen: mormii sadarkaa duraa (yoo jiraate) fi deebii ijoo irratti "[Deebii himatamaa]" jechuun falmateera.

3. DHIMMOOTA FALMII (ISSUES)
1) Himataan mirga gaafate ragaan mirkaneesseeraa?
2) Himatamaan dirqama seeraa ykn waliigaltee raawwachuu qaba turee?
3) Hangi beenyaa ykn baasii fi kisaaraan kaffalamu meeqa ta’uu qaba?

4. XIINXALA RAGAA FI MADAALLII ISAA
Sanadoonni fi ragaaleen gama lamaaniin dhiyaatan [Tarreeffama Ragaa] bu’uura seera ragaa fi SDFHH tiin madaalamaniiru.

5. XIINXALA SEERAA
Dhugaawwan ragaan mirkanaa’an tumaa Koodii Siivilii / SDFHH [Keewwata mirkanaa’e] waliin madaalamaniiru.

6. MURTII / AJAJA
Manichi murtii dhimma kana qulqullinaan qoratee ajaja armaan gadii kenneera:
- [Murtee ijoo]
- Baasii fi kisaaraa: [Murtee baasii]`,
    fields: {
      caseType: 'Hariiroo Hawaasaa',
      legalBasis: '[Koodii Siivilii fi SDFHH keewwata mirkanaa’e galchi]',
      claim:
        'Himataan iyyannoo dhiyeesseen [dhimma falmii] irratti mirgi koo akka kabajamu fi [gaaffii kaffaltii/qabeenyaa] akka murtaa’u gaafateera.',
      defence:
        'Himatamaan deebii barreeffamaa dhiyeesseen mormii fi falmii isaa dhiyeesseera: [Deebii gabaabaa].',
      issues:
        '1. Mirgi himataan gaafatu ragaa fi seeraan ni deeggaramaa?\n2. Deebiin himatamaa kufaa dha moo fudhatama qaba?\n3. Kaffaltiin ykn ajajni raawwii maal ta’uu qaba?',
      evidence:
        'Ragaalee barreeffamaa fi ragaa namaa gama himataa fi himatamaatiin dhiyaatan: [Madaallii ragaa].',
      analysis:
        'Dhugaawwan mirkanaa’an tumaa seeraa [Keewwata] waliin wal-simsiisuun xiinxala taasifame.',
      decision:
        '1. [Murtee ijoo himannaa irratti kenname].\n2. Baasii fi kisaaraan: [Murtee baasii].',
      fineBasis: '[Yoo kaffaltiin ykn adabbiin dabalataa jiraate tumaa seeraa galchi]',
    },
  },
  {
    id: 'sample_land_structure_v1',
    title: 'Fakkeenya Bifa Murtii Falmii Lafaa (Land Dispute Template)',
    caseType: 'Lafa',
    description:
      'Caasaa murtii falmii qabiyyee fi daangaa lafaa: safara lafaa, waraqaa qabiyyee, fi tumaa seera lafaa Oromiyaa/Federaalaa mirkanaa’e.',
    isBuiltIn: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    sampleJudgmentText: `MANA MURTII AANAA DOOBBAA
WARAQAA MURTII FALMII LAFAA (FAKKEENYA CAASAA QOFA)
Lakkoofsa Galmee: [Lakkoofsa Galmee Galchi]
Guyyaa Murtii: [Guyyaa Murtii]
Himataa: [Maqaa Himataa]
Himatamaa: [Maqaa Himatamaa]
Abbaa Seeraa: [Maqaa Abbaa Seeraa]

1. CUUNFAA HIMANNAA
Himataan lafa [Aanaa / Ganda / Bal'ina fi Daangaa] irratti mirga qabiyyee koo himatamaan seeraan ala qabateera / daangaa darbeera jechuun himateera.

2. DEEBII HIMATAMAA
Himatamaan deebii kenneen lafichi qabiyyee koo seera qabeessa ta’uu ykn daangaan hin darbamne jechuun falmateera.

3. DHIMMOOTA FALMII
1) Qabiyyeen lafa falmii kaasee seeraan eenyuun galmaa’eera?
2) Daangaan lafaa darbamuun ragaan mirkanaa’eeraa?

4. XIINXALA RAGAA FI MADAALLII ISAA
Waraqaa ragaa qabiyyee lafaa (green card/kaartaa), gabaasa ogeessa bulchiinsa lafaa, fi ragaa namaa bakka lafaatti ilaalaman waliin madaalaman.

5. XIINXALA SEERAA
Labsii bulchiinsaa fi itti fayyadama lafaa mirkanaa’e [Labsii fi Keewwata Mirkanaa'e] bu’uuraan xiinxalame.

6. MURTII / AJAJA
- [Ajaja qabiyyee / daangaa deebisuu ykn himannaa kufaa gochuu]
- Ajaja raawwii waajjira lafaaf (yoo barbaachise).`,
    fields: {
      caseType: 'Lafa',
      legalBasis: '[Labsii Bulchiinsa fi Itti Fayyadama Lafaa mirkanaa’e galchi]',
      claim:
        'Himataan lafa ganda [Maqaa Gandaa] daangaa [Baha/Lixa/Kaaba/Kibba] keessatti argamu irratti qabiyyee koo sarbameera jechuun iyyateera.',
      defence:
        'Himatamaan lafichi qabiyyee seera qabeessa isaa ta’uu fi ragaa qabiyyee qabaachuu ibsuun deebii kenneera.',
      issues:
        '1. Lafa falmii kaase irratti ragaan qabiyyee seera qabeessi eenyuu dha?\n2. Sarbamsi daangaa ykn qabiyyee ni jiraataa?',
      evidence:
        'Gabaasa safaraa waajjira bulchiinsa lafaa, waraqaa qabiyyee fi ragaalee namaa bakka lafaatti dhagahaman.',
      analysis:
        'Ragaa qabiyyee fi tumaa seera lafaa mirkanaa’e waliin wal-bira qabuun xiinxala taasifame.',
      decision:
        '1. Mirga qabiyyee lafichaa irratti murteen kenname: [Murtee].\n2. Ajajni raawwii qaama dhimmi ilaallatuuf haa ergamu.',
      fineBasis: '[Kaffaltii beenyaa ykn baasii yoo jiraate ibsi]',
    },
  },
];

function isStorageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function saveJudgmentFormLocal(data: JudgmentFormData): boolean {
  if (!isStorageAvailable()) return false;
  try {
    const serialized = JSON.stringify(data);
    window.localStorage.setItem(getUserScopedKey(JUDGMENT_FORM_STORAGE_KEY), serialized);
    // Keep compatibility with the standalone HTML key name as well
    window.localStorage.setItem(JUDGMENT_FORM_STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function loadJudgmentFormLocal(): JudgmentFormData | null {
  if (!isStorageAvailable()) return null;
  try {
    const scopedRaw = window.localStorage.getItem(getUserScopedKey(JUDGMENT_FORM_STORAGE_KEY));
    const fallbackRaw = scopedRaw || window.localStorage.getItem(JUDGMENT_FORM_STORAGE_KEY);
    if (!fallbackRaw) return null;
    const parsed = JSON.parse(fallbackRaw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      ...createEmptyJudgmentForm(),
      ...parsed,
    };
  } catch {
    return null;
  }
}

export function getCustomSampleJudgments(): SampleJudgmentFormat[] {
  if (!isStorageAvailable()) return [];
  try {
    const raw = window.localStorage.getItem(getUserScopedKey(CUSTOM_SAMPLES_STORAGE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SampleJudgmentFormat =>
        Boolean(item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.sampleJudgmentText === 'string')
    );
  } catch {
    return [];
  }
}

export function getAllSampleJudgments(): SampleJudgmentFormat[] {
  return [...getCustomSampleJudgments(), ...BUILT_IN_SAMPLE_FORMATS];
}

export function saveCustomSampleJudgment(input: CreateSampleJudgmentInput): SampleJudgmentFormat {
  const title = input.title.trim();
  const sampleText = input.sampleJudgmentText.trim();
  if (!title) {
    throw new Error('Maqaa fakkeenya murtii galchi.');
  }
  if (!sampleText) {
    throw new Error('Barruu fakkeenya bifa murtii galchi.');
  }

  const created: SampleJudgmentFormat = {
    id: `custom_sample_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title,
    caseType: input.caseType || 'Yakka',
    description:
      (input.description || '').trim() ||
      'Fakkeenya bifa murtii fayyadamaan dabale (Custom Judgment Format).',
    isBuiltIn: false,
    createdAt: new Date().toISOString(),
    sampleJudgmentText: sampleText,
    fields: {
      ...(input.fields || {}),
      caseType: input.caseType || input.fields?.caseType || 'Yakka',
    },
  };

  if (isStorageAvailable()) {
    const existing = getCustomSampleJudgments();
    const updated = [created, ...existing];
    window.localStorage.setItem(getUserScopedKey(CUSTOM_SAMPLES_STORAGE_KEY), JSON.stringify(updated));
  }

  return created;
}

export function deleteCustomSampleJudgment(id: string): boolean {
  if (!isStorageAvailable()) return false;
  try {
    const existing = getCustomSampleJudgments();
    const updated = existing.filter((s) => s.id !== id);
    if (updated.length === existing.length) return false;
    window.localStorage.setItem(getUserScopedKey(CUSTOM_SAMPLES_STORAGE_KEY), JSON.stringify(updated));
    return true;
  } catch {
    return false;
  }
}

export function compileStructuredJudgmentText(form: JudgmentFormData): string {
  const fine = calculateFineTotals(form.baseFine, form.extraFine, form.deduction);
  const courtHeader = (form.courtName || DOOBBAA_DEFAULT_COURT_NAME).trim().toUpperCase();
  const formCode = (form.formCode || DOOBBAA_FORM_CODE).trim();

  const lines: string[] = [
    courtHeader,
    'UUNKAA MURTII FI SHALLAGGII ADABBII',
    formCode,
    '='.repeat(56),
    '',
    '1. ODEEFFANNOO DHIMMAA',
    `• Lakkoofsa galmee: ${form.caseNo.trim() || '[Hin galchine]'}`,
    `• Guyyaa murtii: ${form.decisionDate.trim() || '[Hin galchine]'}`,
    `• Gosa dhimmaa: ${form.caseType}`,
    `• Himataa / Abbaa alangaa: ${form.prosecutor.trim() || '[Hin galchine]'}`,
    `• Himata / Himatamaa: ${form.defendant.trim() || '[Hin galchine]'}`,
    `• Abbaa seeraa: ${form.judge.trim() || '[Hin galchine]'}`,
    `• Seera / Labsii / Keewwata himatni irratti hundaa'e:`,
    `  ${form.legalBasis.trim() || '[Hin galchine]'}`,
    '',
    '2. QABIYYEE MURTII',
    `• Cuunfaa himannaa:`,
    `  ${form.claim.trim() || '[Hin galchine]'}`,
    '',
    `• Deebii himatamaa:`,
    `  ${form.defence.trim() || '[Hin galchine]'}`,
    '',
    `• Dhimmoota falmii / gaaffilee murtii:`,
    `  ${form.issues.trim() || '[Hin galchine]'}`,
    '',
    `• Xiinxala ragaa fi madaallii isaa:`,
    `  ${form.evidence.trim() || '[Hin galchine]'}`,
    '',
    `• Xiinxala seeraa:`,
    `  ${form.analysis.trim() || '[Hin galchine]'}`,
    '',
    `• Murtii / Ajaja:`,
    `  ${form.decision.trim() || '[Hin galchine]'}`,
    '',
    '3. SHALLAGGII ADABBII MAALLAQAA',
    `• Bu'uura seeraa adabbii: ${form.fineBasis.trim() || '[Hin galchine]'}`,
    `• Adabbii bu'uuraa: ${fine.base.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Birrii`,
    `• Adabbii dabalataa: ${fine.extra.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Birrii`,
    `• Hir'ina / kaffaltii duraan raawwatame: ${fine.deduction.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Birrii`,
    ...(form.deductionReason.trim() ? [`• Sababa hir'inaa: ${form.deductionReason.trim()}`] : []),
    `• IDA'AMA ADABBII: ${fine.formattedTotal} Birrii`,
    '',
    '4. MIRKANEEFFANNAA FI MALLATTOO',
    `• Guyyaa mallattoo: ${form.signDate.trim() || '[Hin galchine]'}`,
    `• Maqaa abbaa seeraa: ${form.judge.trim() || '[Hin galchine]'}`,
    `• Maqaa barreessaa / galmeessaa: ${form.clerk.trim() || '[Hin galchine]'}`,
    '',
    '-'.repeat(56),
    DOOBBAA_LEGAL_NOTICE_OM,
  ];

  return lines.join('\n');
}

export function buildJudgmentDraftPrompt(
  form: JudgmentFormData,
  activeSample: SampleJudgmentFormat | null,
  outputLanguage: AiOutputLanguage | Language
): string {
  const fine = calculateFineTotals(form.baseFine, form.extraFine, form.deduction);
  const langName =
    outputLanguage === 'am'
      ? 'Amharic (አማርኛ)'
      : outputLanguage === 'en'
      ? 'English'
      : 'Afaan Oromoo';

  const sampleSection = activeSample
    ? `\nFAKKKEENYA BIFA MURTII FILATAME (STRUCTURAL STYLE REFERENCE ONLY — DO NOT COPY SAMPLE FACTS OR PLACEHOLDERS):\nTitle: ${activeSample.title}\n---\n${activeSample.sampleJudgmentText}\n---\n`
    : '';

  return `You are assisting an Ethiopian judge/legal drafter preparing a structured court judgment draft for ${
    form.courtName || DOOBBAA_DEFAULT_COURT_NAME
  } (${form.formCode || DOOBBAA_FORM_CODE}).

STRICT LEGAL ACCURACY & INTEGRITY RULES:
1. Write the judgment draft in ${langName}.
2. Use ONLY the facts, parties, evidence, and statutory provisions explicitly provided below.
3. NEVER invent proclamation numbers, article numbers, sub-articles, case numbers, dates, witness testimonies, or Supreme Court Cassation decisions that are not supplied in the input below.
4. If statutory basis or evidence is missing/insufficient, explicitly write "[Madda seeraa / ragaa dabalataa abbaa seeraatiin mirkanaa'uu qabu]" instead of guessing.
5. Clearly label the output at the top as a DRAFT FOR JUDICIAL REVIEW (Wixinee Murtii — Abbaa Seeraatiin Mirkanaa'uu Qaba).
6. If a Sample Judgment Format is provided below, follow its exact headings, judicial tone, and structural layout while populating it strictly with the user's real case details.
${sampleSection}
CASE INPUT DETAILS:
- Mana Murtii (Court): ${form.courtName || DOOBBAA_DEFAULT_COURT_NAME}
- Lakkoofsa Galmee (Case No): ${form.caseNo || 'Hin kennamne'}
- Guyyaa Murtii (Decision Date): ${form.decisionDate || 'Hin kennamne'}
- Gosa Dhimmaa (Case Type): ${form.caseType}
- Himataa / Abbaa Alangaa (Plaintiff / Prosecutor): ${form.prosecutor || 'Hin kennamne'}
- Himata / Himatamaa (Defendant): ${form.defendant || 'Hin kennamne'}
- Abbaa Seeraa (Judge): ${form.judge || 'Hin kennamne'}
- Seera / Labsii / Keewwata (Legal Basis Provided): ${form.legalBasis || 'Hin kennamne'}
- Cuunfaa Himannaa (Summary of Claim/Charge): ${form.claim || 'Hin kennamne'}
- Deebii Himatamaa (Defence): ${form.defence || 'Hin kennamne'}
- Dhimmoota Falmii (Issues Framed): ${form.issues || 'Hin kennamne'}
- Xiinxala Ragaa fi Madaallii Isaa (Evidence Evaluation): ${form.evidence || 'Hin kennamne'}
- Xiinxala Seeraa (Legal Analysis): ${form.analysis || 'Hin kennamne'}
- Murtii / Ajaja Duraa (Preliminary Decision Notes): ${form.decision || 'Hin kennamne'}
- Shallaggii Adabbii Maallaqaa (Monetary Fine Arithmetic):
  * Bu'uura seeraa adabbii: ${form.fineBasis || 'Hin kennamne'}
  * Adabbii bu'uuraa: ${fine.base.toFixed(2)} Birrii
  * Adabbii dabalataa: ${fine.extra.toFixed(2)} Birrii
  * Hir'ina: ${fine.deduction.toFixed(2)} Birrii (${form.deductionReason || 'Sababni hin ibsamne'})
  * Ida'ama herregaa: ${fine.formattedTotal} Birrii

REQUIRED OUTPUT SECTIONS:
1. Mataduree Mana Murtii fi Odeeffannoo Dhimmaa
2. Cuunfaa Himannaa fi Deebii Himatamaa
3. Dhimmoota Falmii (Gaaffilee Murtii)
4. Xiinxala Ragaa fi Madaallii Isaa
5. Xiinxala Seeraa (tumaawwan dhiyaatan qofa irratti hundaa'e)
6. Murtii / Ajaja fi Shallaggii Adabbii (yoo ilaallatu)
7. Dhimmoota Mirkaneessa Abbaa Seeraa Barbaadan (Verification Checklist)`;
}
