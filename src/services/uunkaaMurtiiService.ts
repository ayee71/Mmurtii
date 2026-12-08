import { Language } from '../i18n/translations';
import { AiOutputLanguage } from '../shared/aiOutputLanguage';
import { getUserScopedKey } from './storage';

export type JudgmentCaseType = 'Yakka' | 'Hariiroo Hawaasaa' | 'Lafa' | 'Kan biraa';

export type JudgmentDomainMode = 'criminal' | 'civil';

export interface JudgmentIssueItem {
  id: string;
  question: string;
  leftWitness: string;
  rightWitness: string;
  analysis: string;
}

export interface JudgmentImageAttachment {
  id: string;
  name: string;
  caption: string;
  dataUrl: string;
}

export const MAX_ATTACHED_EVIDENCE_IMAGES = 12;

export interface JudgmentFormData {
  courtName: string;
  formCode: string;
  domainMode: JudgmentDomainMode;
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
  // Criminal sentencing metadata (judge-entered / reviewed)
  crimQuarter: 1 | 2 | 3 | 4;
  crimMinMonths: string;
  crimMaxMonths: string;
  crimCustodyDays: string;
  crimAggravating: string;
  crimMitigating: string;
  crimSentenceResultText: string;
  crimSuspended: boolean;
  crimProbYears: string;
  // Civil financial & execution fields
  civCategory: string;
  civPrincipal: string;
  civInterestRate: string;
  civInterestMonths: string;
  civDamages: string;
  civCourtFee: string;
  civLegalCosts: string;
  civVerdictType: string;
  civCostBearer: string;
  civExecutionOrder: string;
  // Structured issues (Bitaa / Mirgaa witnesses) & attached A4 images
  issueItems: JudgmentIssueItem[];
  attachedImages: JudgmentImageAttachment[];
  includeImagesInA4: boolean;
}

export interface FineCalculationResult {
  base: number;
  extra: number;
  deduction: number;
  total: number;
  formattedTotal: string;
}

export interface CivilCalculationResult {
  principal: number;
  rate: number;
  months: number;
  interest: number;
  damages: number;
  courtFee: number;
  legalCosts: number;
  costsTotal: number;
  grandTotal: number;
  formattedPrincipal: string;
  formattedInterest: string;
  formattedDamages: string;
  formattedCostsTotal: string;
  formattedGrandTotal: string;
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
  sourceFileName?: string;
  sourceFileType?: string;
  sourceFileSizeBytes?: number;
  extractionMethod?: string;
}

export interface CreateSampleJudgmentInput {
  title: string;
  caseType: JudgmentCaseType;
  description?: string;
  sampleJudgmentText: string;
  fields?: Partial<JudgmentFormData>;
  sourceFileName?: string;
  sourceFileType?: string;
  sourceFileSizeBytes?: number;
  extractionMethod?: string;
}

export const DOOBBAA_DEFAULT_COURT_NAME = 'Mana Murtii Aanaa Doobbaa';
export const DOOBBAA_FORM_CODE = 'Waraqaa hojii — 03/2017';
export const DOOBBAA_LEGAL_NOTICE_OM =
  "Hubachiisa seeraa: Uunkaan kun odeeffannoo galmeessuu, qindeessuu fi shallaggii herregaa qofaaf gargaara. Bu'aan shallaggii murtii seeraa ofumaan hin murteessu. Bu'uura seeraa, daangaa adabbii fi murtii dhumaa abbaa seeraatiin mirkanaa'uu qabu.";

export const JUDGMENT_FORM_STORAGE_KEY = 'doobbaaJudgmentForm';
export const CUSTOM_SAMPLES_STORAGE_KEY = 'seera_uunkaa_murtii_samples_v1';

export function createEmptyIssueItem(): JudgmentIssueItem {
  return {
    id: `iss_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    question: '',
    leftWitness: '',
    rightWitness: '',
    analysis: '',
  };
}

export function createEmptyJudgmentForm(): JudgmentFormData {
  return {
    courtName: DOOBBAA_DEFAULT_COURT_NAME,
    formCode: DOOBBAA_FORM_CODE,
    domainMode: 'criminal',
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
    crimQuarter: 1,
    crimMinMonths: '',
    crimMaxMonths: '',
    crimCustodyDays: '0',
    crimAggravating: '',
    crimMitigating: '',
    crimSentenceResultText: '',
    crimSuspended: false,
    crimProbYears: '2',
    civCategory: 'Falmii Waliigaltee fi Maallaqaa',
    civPrincipal: '0',
    civInterestRate: '0',
    civInterestMonths: '0',
    civDamages: '0',
    civCourtFee: '0',
    civLegalCosts: '0',
    civVerdictType: 'Himannaan Guutummaatti Fudhatama Argateera',
    civCostBearer: 'Himatamaan',
    civExecutionOrder: '',
    issueItems: [
      {
        id: 'iss_1',
        question: '',
        leftWitness: '',
        rightWitness: '',
        analysis: '',
      },
    ],
    attachedImages: [],
    includeImagesInA4: true,
  };
}

function safeNonNegativeNumber(val: string | number | undefined): number {
  const parsed = Number(val ?? 0);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

export function formatEtbAmount(val: number): string {
  const safe = Number.isFinite(val) && val >= 0 ? val : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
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
  const base = safeNonNegativeNumber(baseFine);
  const extra = safeNonNegativeNumber(extraFine);
  const ded = safeNonNegativeNumber(deduction);
  const total = Math.max(0, base + extra - ded);
  const formattedTotal = formatEtbAmount(total);

  return {
    base,
    extra,
    deduction: ded,
    total,
    formattedTotal,
  };
}

/**
 * Computes civil monetary & legal costs arithmetic:
 * interest = principal * (rate / 100) * (months / 12)
 * costsTotal = courtFee + legalCosts
 * grandTotal = principal + interest + damages + costsTotal
 */
export function calculateCivilMonetaryTotals(input: {
  principal: string | number;
  interestRate: string | number;
  interestMonths: string | number;
  damages: string | number;
  courtFee: string | number;
  legalCosts: string | number;
}): CivilCalculationResult {
  const principal = safeNonNegativeNumber(input.principal);
  const rate = safeNonNegativeNumber(input.interestRate);
  const months = safeNonNegativeNumber(input.interestMonths);
  const damages = safeNonNegativeNumber(input.damages);
  const courtFee = safeNonNegativeNumber(input.courtFee);
  const legalCosts = safeNonNegativeNumber(input.legalCosts);

  const interest = principal * (rate / 100) * (months / 12);
  const costsTotal = courtFee + legalCosts;
  const grandTotal = principal + interest + damages + costsTotal;

  return {
    principal,
    rate,
    months,
    interest,
    damages,
    courtFee,
    legalCosts,
    costsTotal,
    grandTotal,
    formattedPrincipal: formatEtbAmount(principal),
    formattedInterest: formatEtbAmount(interest),
    formattedDamages: formatEtbAmount(damages),
    formattedCostsTotal: formatEtbAmount(costsTotal),
    formattedGrandTotal: formatEtbAmount(grandTotal),
  };
}

export function getPopulatedIssues(items: JudgmentIssueItem[] | undefined): JudgmentIssueItem[] {
  if (!Array.isArray(items)) return [];
  return items.filter(
    (it) =>
      Boolean(it) &&
      (it.question.trim() ||
        it.leftWitness.trim() ||
        it.rightWitness.trim() ||
        it.analysis.trim())
  );
}

export const DOOBBAA_GUILTY_PLEA_SAMPLE_ID = 'sample_criminal_guilty_plea_doobbaa_v1';

export const DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT = `A/Murtii Ayyalaa Balaayinah
Himataan Mana Hojii Abbaa Alangaa Aanaa Doobbaa Aa dhihaate
Himatamaan  dhihaatee
Umriin 22
Hojiin mootaraan konkolaachisa
Teessoon Magaalaa Doobbaa lakk 01
Haala maati hin fuune
Sadarkaa barnootaa kutaa 8 baradheera
Galmee banamee dhaddacharratti kan dhihaatuudhaa danda;eef himanni manni hojii abbaa alangaa lakk GAA AD/83/2018 tahe gaafa 29/1/2018 itti barreessee dhiheessee yemmu tahu eenyummaa himatamaa erga qulqulleessanneen booda garagalchi himannaa abbaa alangaa laatameefi dhimma kana dhuunfaan falmatta moo abukaattoo dhuunfaa ykn ittisaatiin falmatta jedhamee gaafatamee dhimma kana dhuunfaan akka falmatuu barbaaduu ibseera kanumaan himannaa dhihaatee afaan isaaf galuu danda’uun dubbisneefii himannoon ifa naaf galeera jedhee MSD gaafatamee hin kaasnee jecha amantaa fi waakkii gaafatamee gaafa guyyaa 29/1/2018 naannoo sa’aati 2:00 magaalaa Doobbaa naannoo waajjira pooliisii aanaa Doobbaa fuula duratti anaa mootara Adii booksarii taatee uwwisa inshuraansii qaama sadaffaa hin qabne konkolaachisaa turee yeruma sanittiin qabame jedhee gochaa amma itti himatame kana raawwadheera balleessaa kiyya jedhee ibseera
Abbaan alangaa yaada laataniin himatamaan akkaatuma himannaa keenyaatiin waan amanee akkaatuma amantaa isaatiin adabbiin akka laatamuufi kan gaafate.
Kanumaa nutiis ajaja gadii laanneera.
Ajaja
Galmee keessa qorachuuf beellamni gaafa guyyaa arraa daqiiqaa 30 boodatti qabameera.


















A/Murtii Ayyalaa Balaayinah
Himataan Mana Hojii Abbaa Alangaa Aanaa Doobbaa Aa Abdunaasir Ahmad dhihaate
Himatamaan Yaassiin Saanii dhihaatee
Galmeen Qoratamee Murtiin Gadii Kun Laatameera
Murtii
Ka’umsi murtii kanaa himannaa manni hojii abbaa alangaa gaafa guyyaa 29.1.2018 itti barreessee dhiheesseen yemmu tahu ijoon himanaa abbaa alangaatiis himatamaan gaafa guyyaa 29/1/2018 itti ganama irraa tilmaamaan naannoo sa;aati 2:00 yemmu tahu Godina Harargee lixaa aanaa Doobbaa Magaalaa Doobbaa 01 naannoo waajjira Poolisii duratti mootara Boxer bifti ishee adii taatee uwwisa Inshuraansii qaama sadaffaa osoo hin maxxanfatin osoo konkolaachisaa jiru harkaaf harkatti waan qabameef Labsii lakk 799/2005 kwt 13(2) fi 30 bira taruu balaa konkolaachisummaa fi uwwisa inshuraansi bira darbuun raawwateera jechuun dhihaateera.
Himatamaaniis dhaddacha guyyaa araa dhihaateen eenyummaan isaa erga qulqullaayee booda garagalchi himannaa abbaa alangaa dhaddacharratti laatameefii himannaan afaan galuufii danda;uun erga dubbifameef booda himannoon ifa naaf galeera jedhee mormii sadarkaa duraa hin qabu erga jedheen booda jecha amantaa fi waakkii gaafatameen gochaa itti himatame kana raawwadheera jedhee haala gocha yakkichaa yemmu ibsu 
Gaafa guyyaa 29/1/2018 naannoo sa’aati 2:00 magaalaa Doobbaa naannoo waajjira pooliisii aanaa Doobbaa fuula duratti anaa mootara Adii booksarii taatee uwwisa inshuraansii qaama sadaffaa hin qabne konkolaachisaa turee yeruma sanittiin qabame jedhee gochaa amma itti himatame kana raawwadheera balleessaa kiyya jedhee ibseera. 
Abbaan alangaatiis himatamaan gochaa yakkaa itti himatame guutumaa guutuutti waan amaneef akkaataa SDFY kwt 134(1)tiin akka murtiin laatamuuf gaafateera
Akka waliigalaattii himatamaan himannaa irratti dhihaatee hanbifannaa tokko malee kan amane waan taheef akkaataa SDFY kwt 134(1)tiin yakka ittiin himatameen balleessaadha jechudhaan murtii balleessummaa laanneera.
	Adabbii Ka’umsaa
Yakki himatamaa jalatti balleessaadha ittiin jedhame yakka adabbiin isaa adabbii maallaqaa qarshii 3000-5000 tahe ykn adabbii hidhaa waggaa 1-2 taheen kan adabsiisuu yemmu tahu adabbii filannoo teechisame keessaa akkaataa himatamaan yakkicha itti raawwate bu’aa yakkicha irraa argame fi haala himatamaa jiddu galeessa godhachuudhaan adabbii hidhaa caalaa adabbiin maallaqaa isa ni barsiisti jechudhaan adabbii maallaaqaa filanneera.
Adabbiin maallaqaatiis akkaataa qajeelfama adabbii lakk 03/2017 kwt 112 tiin gulantaa fi sadarkaa yemmu baasnuus Haala raawwii yakkichaa Gosaa fi hanga miidhaa qaqqabee  Hanga bu’aa argamee irratti hundaa’uun sadarkaa yakkichaa sadarkaa jiddu galeessaa tahe  adabbii maallaqaa miltoo 2ffaa gulantaa 3ffaa jalatti kan kufu qarshii 4000 qabanneera.
	Yaada adabbii
Yaada adabbii abbaan alangaa hi kaasnee
Himatamaan kanaan dura yakkaan himatamees tahe adabamee hin beekuu yakka amma raawwadhe kanaas amaneera jechudhaan yaada adabbii salphisu lama kaaseera.
	Adabbii 
Yaada adabbii bitaa fi mirgaan dhihaatee seera faana yemmu ilaallu yaada adabbii cimsuu hin kaane yaada adabbii salphisu 2 inniis akkaataa SY kwt 82(1A) fi 82(1e)tiin himatamaan kanaa dura yakkaan himatamees tahe adabamee kan hin beekne tahu fi yakka ittiin himatame kanaas kan amane waan taheef akka sababa adabbii salphisu lamaatti qabaneefiira. Kanaafuu adabbiin himatamaa kanaa adabbii maallaqaa gulantaa 1faa jalatti kan kufuudha.
Akkaataa SY kwt 90 tiin maddii galii himatamaa, hojii galii irraa argatu dirqama guddistummaa haala fayyaa isaa akkasumas haala raawwii yakkichaa jiddu galeessa godhachuudhaan  adabbii himatamaa kanaa fi fakkaattoota isaa ni barsiisa jannee itti amanee adabbii maallaqaa miltoo 2ffaa gulantaa 1ffaa jalatti kufu adabbii maallaqaa qarshii 1000 adabameera
	Ajaja
Himatamaan adabbii maallaqaa qarshii 1000 adabameera.
Waajjirri Galii aanaa Doobbaa adabbii himatamaa kanarratti darbe akka hordofee raawwatuuf ajajni haa barraa’uuf janneera.
Garee komateef ol’iyyanni heeraan eeggamaadha
Galmeen murtiidhaan xumura argateera cufamee mana galmeetti haa deebi’u janneera.`;

export const BUILT_IN_SAMPLE_FORMATS: SampleJudgmentFormat[] = [
  {
    id: DOOBBAA_GUILTY_PLEA_SAMPLE_ID,
    title: 'Murtii Yakkaa Himannaa Amaname — Mana Murtii Aanaa Doobbaa (Akka Jiruutti)',
    caseType: 'Yakka',
    description:
      'Bifa murtii yakkaa himannaa amaname kan Mana Murtii Aanaa Doobbaa (Ajaja beellama daqiiqaa 30, Murtii balleessummaa SDFY kwt 134(1), Adabbii Ka’umsaa Qajeelfama 03/2017 kwt 112, Yaada Adabbii SY kwt 82(1A) fi 82(1e), Adabbii SY kwt 90, fi Ajaja) — akkuma jiruutti osoo hin hanbisin fi hin jijjiirin itti fayyadamuuf.',
    isBuiltIn: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    sampleJudgmentText: DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT,
    fields: {
      domainMode: 'criminal',
      caseType: 'Yakka',
      caseNo: 'GAA AD/83/2018',
      judge: 'A/Murtii Ayyalaa Balaayinah',
      prosecutor: 'Mana Hojii Abbaa Alangaa Aanaa Doobbaa Aa Abdunaasir Ahmad',
      defendant: 'Yaassiin Saanii',
      legalBasis: 'Labsii lakk 799/2005 kwt 13(2) fi 30; SDFY kwt 134(1)',
      claim:
        'Himatamaan gaafa guyyaa 29/1/2018 itti ganama irraa tilmaamaan naannoo sa;aati 2:00 yemmu tahu Godina Harargee lixaa aanaa Doobbaa Magaalaa Doobbaa 01 naannoo waajjira Poolisii duratti mootara Boxer bifti ishee adii taatee uwwisa Inshuraansii qaama sadaffaa osoo hin maxxanfatin osoo konkolaachisaa jiru harkaaf harkatti waan qabameef Labsii lakk 799/2005 kwt 13(2) fi 30 bira taruu balaa konkolaachisummaa fi uwwisa inshuraansi bira darbuun raawwateera.',
      defence:
        'Himatamaan mormii sadarkaa duraa hin kaasne; jecha amantaa fi waakkii gaafatameen gochaa itti himatame kana hanbifannaa tokko malee raawwadheera balleessaa kiyya jedhee amaneera.',
      issues:
        '1. Himatamaan himannaa irratti dhiyaate hanbifannaa tokko malee amaneeraa?\n2. Akkaataa SDFY kwt 134(1)tiin murtii balleessummaa fi qajeelfama adabbii lakk 03/2017 kwt 112 fi SY kwt 82(1A), 82(1e) fi 90 tiin adabbiin maal ta’uu qaba?',
      evidence:
        'Himatamaan dhaddacharratti eenyummaan isaa qulqullaa’ee garagalchi himannaa laatameefii afaan isaaf galuun erga dubbifameefii booda gochaa itti himatame guutummaa guutuutti amaneera.',
      analysis:
        'Himatamaan himannaa irratti dhihaatee hanbifannaa tokko malee kan amane waan taheef akkaataa SDFY kwt 134(1)tiin yakka ittiin himatameen balleessaadha. Adabbii ka’umsaa qarshii 3000-5000 keessaa Qajeelfama 03/2017 kwt 112 tiin sadarkaa jiddu galeessaa miltoo 2ffaa gulantaa 3ffaa qarshii 4000 qabamee, sababa adabbii salphisu 2 (SY kwt 82(1A) fi 82(1e)) fi SY kwt 90 tiin gara miltoo 2ffaa gulantaa 1ffaa qarshii 1000tti gadi buufameera.',
      decision:
        'Himatamaan adabbii maallaqaa qarshii 1000 adabameera. Waajjirri Galii aanaa Doobbaa adabbii himatamaa kanarratti darbe akka hordofee raawwatuuf ajajni haa barraa’uuf. Garee komateef ol’iyyanni heeraan eeggamaadha. Galmeen murtiidhaan xumura argateera cufamee mana galmeetti haa deebi’u.',
      fineBasis:
        'Qajeelfama adabbii lakk 03/2017 kwt 112 (miltoo 2ffaa gulantaa 3ffaa -> gulantaa 1ffaa); SY kwt 82(1A), 82(1e) fi 90',
      crimAggravating: 'Yaada adabbii abbaan alangaa hi kaasnee',
      crimMitigating:
        '1) Kanaan dura yakkaan himatamees tahe adabamee hin beeku; 2) Yakka amma raawwadhe kanaas amaneera (SY kwt 82(1A) fi 82(1e))',
      crimSentenceResultText: 'Adabbii maallaqaa qarshii 1000 adabameera',
      baseFine: '4000',
      extraFine: '0',
      deduction: '3000',
      deductionReason:
        'Sababa adabbii salphisu 2 (SY kwt 82(1A) fi 82(1e)) fi SY kwt 90 tiin miltoo 2ffaa gulantaa 3ffaa qarshii 4000 irraa gara gulantaa 1ffaa qarshii 1000tti gadi buufame',
    },
  },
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

    const defaults = createEmptyJudgmentForm();
    const domainMode: JudgmentDomainMode = parsed.domainMode === 'civil' ? 'civil' : 'criminal';
    const rawQuarter = Number(parsed.crimQuarter);
    const crimQuarter: 1 | 2 | 3 | 4 =
      rawQuarter === 2 || rawQuarter === 3 || rawQuarter === 4 ? rawQuarter : 1;

    const issueItems: JudgmentIssueItem[] =
      Array.isArray(parsed.issueItems) && parsed.issueItems.length > 0
        ? parsed.issueItems
            .filter((it: any) => it && typeof it === 'object')
            .map((it: any, idx: number) => ({
              id: typeof it.id === 'string' && it.id ? it.id : `iss_${idx + 1}`,
              question: typeof it.question === 'string' ? it.question : '',
              leftWitness: typeof it.leftWitness === 'string' ? it.leftWitness : '',
              rightWitness: typeof it.rightWitness === 'string' ? it.rightWitness : '',
              analysis: typeof it.analysis === 'string' ? it.analysis : '',
            }))
        : defaults.issueItems;

    const attachedImages: JudgmentImageAttachment[] = Array.isArray(parsed.attachedImages)
      ? parsed.attachedImages
          .filter(
            (img: any) =>
              img &&
              typeof img === 'object' &&
              typeof img.dataUrl === 'string' &&
              img.dataUrl.startsWith('data:image/')
          )
          .slice(0, MAX_ATTACHED_EVIDENCE_IMAGES)
          .map((img: any, idx: number) => ({
            id: typeof img.id === 'string' && img.id ? img.id : `img_${idx + 1}`,
            name: typeof img.name === 'string' ? img.name : `Suuraa_${idx + 1}`,
            caption: typeof img.caption === 'string' ? img.caption : '',
            dataUrl: img.dataUrl,
          }))
      : [];

    return {
      ...defaults,
      ...parsed,
      domainMode,
      crimQuarter,
      crimSuspended: Boolean(parsed.crimSuspended),
      includeImagesInA4: parsed.includeImagesInA4 !== false,
      issueItems: issueItems.length > 0 ? issueItems : defaults.issueItems,
      attachedImages,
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
      (input.sourceFileName
        ? `Fakkeenya bifa murtii faayila (${input.sourceFileName}) irraa fe'ame.`
        : 'Fakkeenya bifa murtii fayyadamaan dabale (Custom Judgment Format).'),
    isBuiltIn: false,
    createdAt: new Date().toISOString(),
    sampleJudgmentText: sampleText,
    fields: {
      ...(input.fields || {}),
      caseType: input.caseType || input.fields?.caseType || 'Yakka',
    },
    ...(input.sourceFileName ? { sourceFileName: input.sourceFileName } : {}),
    ...(input.sourceFileType ? { sourceFileType: input.sourceFileType } : {}),
    ...(typeof input.sourceFileSizeBytes === 'number'
      ? { sourceFileSizeBytes: input.sourceFileSizeBytes }
      : {}),
    ...(input.extractionMethod ? { extractionMethod: input.extractionMethod } : {}),
  };

  if (isStorageAvailable()) {
    const existing = getCustomSampleJudgments();
    const updated = [created, ...existing];
    window.localStorage.setItem(getUserScopedKey(CUSTOM_SAMPLES_STORAGE_KEY), JSON.stringify(updated));
  }

  return created;
}

export const SAMPLE_UPLOAD_MAX_BYTES = 25 * 1024 * 1024;

export type SampleUploadFileType = 'docx' | 'doc' | 'pdf' | 'txt' | 'other';

export function validateSampleJudgmentFile(file: {
  name: string;
  type?: string;
  size: number;
}): { valid: boolean; fileType: SampleUploadFileType; error?: string } {
  const lower = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  let fileType: SampleUploadFileType = 'other';
  if (lower.endsWith('.docx') || mime.includes('wordprocessingml')) {
    fileType = 'docx';
  } else if (lower.endsWith('.doc') || mime === 'application/msword') {
    fileType = 'doc';
  } else if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    fileType = 'pdf';
  } else if (lower.endsWith('.txt') || lower.endsWith('.md') || mime === 'text/plain') {
    fileType = 'txt';
  }

  if (fileType === 'other') {
    return {
      valid: false,
      fileType,
      error: 'Maaloo faayila Word (.docx / .doc), PDF (.pdf), ykn TXT (.txt) qofa filadhu.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      fileType,
      error: 'Faayiliin filatame duwwaa dha.',
    };
  }
  if (file.size > SAMPLE_UPLOAD_MAX_BYTES) {
    return {
      valid: false,
      fileType,
      error: 'Guddinni faayilaa fakkeenya murtii 25 MB caaluu hin qabu.',
    };
  }
  return { valid: true, fileType };
}

export function inferJudgmentSampleMetadata(
  fileName: string,
  extractedText: string
): {
  suggestedTitle: string;
  suggestedCaseType: JudgmentCaseType;
} {
  const cleanedBase = (fileName || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const suggestedTitle = cleanedBase || 'Fakkeenya Bifa Murtii';

  const haystack = `${cleanedBase}\n${(extractedText || '').slice(0, 4000)}`.toLowerCase();

  const criminalScore = [
    'yakka',
    'abbaa alangaa',
    'himatamaa',
    'adabbii',
    'hidhaa',
    'seera yakkaa',
    'criminal',
    'prosecutor',
    'ወንጀል',
    'ዓቃቤ ሕግ',
  ].reduce((acc, kw) => (haystack.includes(kw) ? acc + 1 : acc), 0);

  const civilScore = [
    'hariiroo hawaasaa',
    'sdfhh',
    'koodii siivilii',
    'waliigaltee',
    'beenyaa',
    'dhala',
    'baasii fi kisaaraa',
    'civil',
    'contract',
    'ፍትሐብሔር',
    'ውል',
  ].reduce((acc, kw) => (haystack.includes(kw) ? acc + 1 : acc), 0);

  const landScore = [
    'falmii lafaa',
    'qabiyyee lafaa',
    'daangaa lafaa',
    'kaartaa',
    'safara lafaa',
    'land dispute',
  ].reduce((acc, kw) => (haystack.includes(kw) ? acc + 1 : acc), 0);

  let suggestedCaseType: JudgmentCaseType = 'Yakka';
  if (landScore > criminalScore && landScore > civilScore) {
    suggestedCaseType = 'Lafa';
  } else if (civilScore > criminalScore) {
    suggestedCaseType = 'Hariiroo Hawaasaa';
  }

  return {
    suggestedTitle,
    suggestedCaseType,
  };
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
  const civil = calculateCivilMonetaryTotals({
    principal: form.civPrincipal,
    interestRate: form.civInterestRate,
    interestMonths: form.civInterestMonths,
    damages: form.civDamages,
    courtFee: form.civCourtFee,
    legalCosts: form.civLegalCosts,
  });
  const validIssues = getPopulatedIssues(form.issueItems);
  const courtHeader = (form.courtName || DOOBBAA_DEFAULT_COURT_NAME).trim().toUpperCase();
  const formCode = (form.formCode || DOOBBAA_FORM_CODE).trim();
  const isCivil = form.domainMode === 'civil';

  const issueLines: string[] =
    validIssues.length > 0
      ? [
          '',
          '• Ijoo Dubbii Qabame, Jecha Ragootaa (Bitaa fi Mirgaa) fi Xiinxala Isaa:',
          ...validIssues.flatMap((it, idx) => [
            `  [Ijoo ${idx + 1}ffaa] ${it.question.trim() || '[Gaaffiin hin galchine]'}`,
            `    - Jecha Ragootaa Himataa (Bitaa): ${it.leftWitness.trim() || 'Hin dhiyaanne'}`,
            `    - Jecha Ragootaa Himatamaa (Mirgaa): ${it.rightWitness.trim() || 'Hin dhiyaanne'}`,
            `    - Xiinxala Seeraa Ijoo ${idx + 1}ffaa: ${it.analysis.trim() || '[Hin galchine]'}`,
          ]),
        ]
      : [];

  const criminalSectionLines: string[] = [
    '3. SHALLAGGII ADABBII YAKKAA FI MAALLAQAA',
    `• Bu'uura seeraa adabbii: ${form.fineBasis.trim() || '[Hin galchine]'}`,
    ...(form.crimMinMonths.trim() || form.crimMaxMonths.trim()
      ? [
          `• Daangaa hidhaa seeraa: Ji'a ${form.crimMinMonths.trim() || '?'} hanga Ji'a ${form.crimMaxMonths.trim() || '?'} (Nuusa ${form.crimQuarter}ffaa)`,
        ]
      : []),
    ...(form.crimAggravating.trim()
      ? [`• Sababoota cimsan: ${form.crimAggravating.trim()}`]
      : []),
    ...(form.crimMitigating.trim()
      ? [`• Sababoota salphisan: ${form.crimMitigating.trim()}`]
      : []),
    ...(Number(form.crimCustodyDays) > 0
      ? [`• To'annoo duraa hir'ifamu: Guyyaa ${form.crimCustodyDays.trim()}`]
      : []),
    ...(form.crimSentenceResultText.trim()
      ? [`• Adabbii hidhaa abbaa seeraatiin murtaa'e: ${form.crimSentenceResultText.trim()}`]
      : []),
    ...(form.crimSuspended
      ? [`• Daangaa yeroo: Waggaa ${form.crimProbYears.trim() || '2'}f daangaa yeroon akka turu`]
      : []),
    `• Adabbii bu'uuraa: ${fine.base.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Birrii`,
    `• Adabbii dabalataa: ${fine.extra.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Birrii`,
    `• Hir'ina / kaffaltii duraan raawwatame: ${fine.deduction.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Birrii`,
    ...(form.deductionReason.trim() ? [`• Sababa hir'inaa: ${form.deductionReason.trim()}`] : []),
    `• IDA'AMA ADABBII: ${fine.formattedTotal} Birrii`,
  ];

  const civilSectionLines: string[] = [
    '3. GABATEE SHALLAGGII MAALLAQAA FI BAASII (HARIIROO HAWAASAA)',
    `• Maallaqa Bu'uuraa (Principal): ${civil.formattedPrincipal} Birrii`,
    `• Dhala Seeraa (${civil.rate}% waggaatti, ji'a ${civil.months}f): ${civil.formattedInterest} Birrii`,
    `• Beenyaa Miidhaa: ${civil.formattedDamages} Birrii`,
    `• Kaffaltii Mana Murtii fi Baasii Kisaaraa: ${civil.formattedCostsTotal} Birrii`,
    `• IDA'AMA WALIIGALAA MURTII: ${civil.formattedGrandTotal} Birrii`,
    `• Gosa Murtii: ${form.civVerdictType.trim() || '[Hin galchine]'}`,
    `• Baasii fi Kisaaraa Kan Kaffalu: ${form.civCostBearer.trim() || '[Hin galchine]'}`,
    ...(form.civExecutionOrder.trim()
      ? [`• Ajaja Raawwii: ${form.civExecutionOrder.trim()}`]
      : []),
  ];

  const imageLines: string[] =
    form.includeImagesInA4 && form.attachedImages.length > 0
      ? [
          '',
          `5. MIILTOO SUURAALEE RAGAA (${form.attachedImages.length})`,
          ...form.attachedImages.map(
            (img, idx) => `• Suuraa ${idx + 1}: ${img.caption.trim() || img.name}`
          ),
        ]
      : [];

  const lines: string[] = [
    courtHeader,
    isCivil
      ? 'UUNKAA MURTII DHIMMA HARIIROO HAWAASAA'
      : 'UUNKAA MURTII FI SHALLAGGII ADABBII',
    formCode,
    '='.repeat(56),
    '',
    '1. ODEEFFANNOO DHIMMAA',
    `• Lakkoofsa galmee: ${form.caseNo.trim() || '[Hin galchine]'}`,
    `• Guyyaa murtii: ${form.decisionDate.trim() || '[Hin galchine]'}`,
    `• Gosa dhimmaa: ${isCivil ? form.civCategory.trim() || form.caseType : form.caseType}`,
    `• ${isCivil ? 'Himataa' : 'Himataa / Abbaa alangaa'}: ${form.prosecutor.trim() || '[Hin galchine]'}`,
    `• ${isCivil ? 'Himatamaa' : 'Himata / Himatamaa'}: ${form.defendant.trim() || '[Hin galchine]'}`,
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
    ...issueLines,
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
    ...(isCivil ? civilSectionLines : criminalSectionLines),
    '',
    '4. MIRKANEEFFANNAA FI MALLATTOO',
    `• Guyyaa mallattoo: ${form.signDate.trim() || '[Hin galchine]'}`,
    `• Maqaa abbaa seeraa: ${form.judge.trim() || '[Hin galchine]'}`,
    `• Maqaa barreessaa / galmeessaa: ${form.clerk.trim() || '[Hin galchine]'}`,
    ...imageLines,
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
  const civil = calculateCivilMonetaryTotals({
    principal: form.civPrincipal,
    interestRate: form.civInterestRate,
    interestMonths: form.civInterestMonths,
    damages: form.civDamages,
    courtFee: form.civCourtFee,
    legalCosts: form.civLegalCosts,
  });
  const validIssues = getPopulatedIssues(form.issueItems);
  const isCivil = form.domainMode === 'civil';
  const langName =
    outputLanguage === 'am'
      ? 'Amharic (አማርኛ)'
      : outputLanguage === 'en'
      ? 'English'
      : 'Afaan Oromoo';

  const sampleSection = activeSample
    ? `\nFAKKKEENYA BIFA MURTII FILATAME (STRUCTURAL STYLE REFERENCE ONLY — DO NOT COPY SAMPLE FACTS OR PLACEHOLDERS):\nTitle: ${activeSample.title}\n---\n${activeSample.sampleJudgmentText}\n---\n`
    : '';

  const structuredIssuesSection =
    validIssues.length > 0
      ? `\n- Structured Issue-by-Issue Witness Testimony (Bitaa vs Mirgaa):\n${validIssues
          .map(
            (it, idx) =>
              `  * Ijoo ${idx + 1}: ${it.question || 'Hin kennamne'}\n    - Jecha Ragootaa Himataa (Bitaa): ${it.leftWitness || 'Hin dhiyaanne'}\n    - Jecha Ragootaa Himatamaa (Mirgaa): ${it.rightWitness || 'Hin dhiyaanne'}\n    - Xiinxala Seeraa: ${it.analysis || 'Hin kennamne'}`
          )
          .join('\n')}`
      : '';

  const financialSection = isCivil
    ? `- Shallaggii Maallaqaa fi Baasii (Civil Financial Arithmetic):
  * Gosa Dhimmaa: ${form.civCategory || form.caseType}
  * Maallaqa Bu'uuraa (Principal): ${civil.formattedPrincipal} Birrii
  * Dhala Seeraa (${civil.rate}% waggaatti, ji'a ${civil.months}f): ${civil.formattedInterest} Birrii
  * Beenyaa Miidhaa: ${civil.formattedDamages} Birrii
  * Kaffaltii Mana Murtii fi Baasii Kisaaraa: ${civil.formattedCostsTotal} Birrii
  * Ida'ama Waliigalaa: ${civil.formattedGrandTotal} Birrii
  * Gosa Murtii: ${form.civVerdictType}
  * Baasii Kan Kaffalu: ${form.civCostBearer}
  * Ajaja Raawwii: ${form.civExecutionOrder || 'Hin kennamne'}`
    : `- Shallaggii Adabbii Maallaqaa fi Hidhaa (Criminal Penalty Arithmetic):
  * Bu'uura seeraa adabbii: ${form.fineBasis || 'Hin kennamne'}
  * Daangaa hidhaa: Ji'a ${form.crimMinMonths || '?'} - ${form.crimMaxMonths || '?'} (Nuusa ${form.crimQuarter}ffaa)
  * To'annoo duraa: Guyyaa ${form.crimCustodyDays || '0'}
  * Adabbii hidhaa abbaa seeraatiin murtaa'e: ${form.crimSentenceResultText || 'Abbaa seeraatiin mirkanaa\'a'}
  * Adabbii bu'uuraa: ${fine.base.toFixed(2)} Birrii
  * Adabbii dabalataa: ${fine.extra.toFixed(2)} Birrii
  * Hir'ina: ${fine.deduction.toFixed(2)} Birrii (${form.deductionReason || 'Sababni hin ibsamne'})
  * Ida'ama herregaa: ${fine.formattedTotal} Birrii`;

  return `You are assisting an Ethiopian judge/legal drafter preparing a structured court judgment draft for ${
    form.courtName || DOOBBAA_DEFAULT_COURT_NAME
  } (${form.formCode || DOOBBAA_FORM_CODE}).

STRICT LEGAL ACCURACY & INTEGRITY RULES:
1. Write the judgment draft in ${langName}.
2. Use ONLY the facts, parties, witness testimonies, evidence, and statutory provisions explicitly provided below.
3. NEVER invent proclamation numbers, article numbers, sub-articles, case numbers, dates, witness testimonies, or Supreme Court Cassation decisions that are not supplied in the input below.
4. NEVER fabricate a finding when witness testimonies or statutory provisions are missing; write "[Madda seeraa / ragaa dabalataa abbaa seeraatiin mirkanaa'uu qabu]" instead of guessing.
5. Clearly label the output at the top as a DRAFT FOR JUDICIAL REVIEW (Wixinee Murtii — Abbaa Seeraatiin Mirkanaa'uu Qaba).
6. If a Sample Judgment Format is provided below, follow its exact headings, judicial tone, and structural layout while populating it strictly with the user's real case details.
${sampleSection}
CASE INPUT DETAILS (${isCivil ? 'Dhimma Hariiroo Hawaasaa' : 'Dhimma Yakkaa'}):
- Mana Murtii (Court): ${form.courtName || DOOBBAA_DEFAULT_COURT_NAME}
- Lakkoofsa Galmee (Case No): ${form.caseNo || 'Hin kennamne'}
- Guyyaa Murtii (Decision Date): ${form.decisionDate || 'Hin kennamne'}
- Gosa Dhimmaa (Case Type): ${isCivil ? form.civCategory || form.caseType : form.caseType}
- Himataa / Abbaa Alangaa (Plaintiff / Prosecutor): ${form.prosecutor || 'Hin kennamne'}
- Himata / Himatamaa (Defendant): ${form.defendant || 'Hin kennamne'}
- Abbaa Seeraa (Judge): ${form.judge || 'Hin kennamne'}
- Seera / Labsii / Keewwata (Legal Basis Provided): ${form.legalBasis || 'Hin kennamne'}
- Cuunfaa Himannaa (Summary of Claim/Charge): ${form.claim || 'Hin kennamne'}
- Deebii Himatamaa (Defence): ${form.defence || 'Hin kennamne'}
- Dhimmoota Falmii (Issues Framed): ${form.issues || 'Hin kennamne'}${structuredIssuesSection}
- Xiinxala Ragaa fi Madaallii Isaa (Evidence Evaluation): ${form.evidence || 'Hin kennamne'}
- Xiinxala Seeraa (Legal Analysis): ${form.analysis || 'Hin kennamne'}
- Murtii / Ajaja Duraa (Preliminary Decision Notes): ${form.decision || 'Hin kennamne'}
${financialSection}

REQUIRED OUTPUT SECTIONS:
1. Mataduree Mana Murtii fi Odeeffannoo Dhimmaa
2. Cuunfaa Himannaa fi Deebii Himatamaa
3. Dhimmoota Falmii fi Madaallii Jecha Ragootaa (Bitaa vs Mirgaa)
4. Xiinxala Ragaa fi Seeraa (tumaawwan dhiyaatan qofa irratti hundaa'e)
5. Murtii / Ajaja fi Shallaggii Maallaqaa / Adabbii (yoo ilaallatu)
6. Dhimmoota Mirkaneessa Abbaa Seeraa Barbaadan (Verification Checklist)`;
}

export function buildIssueAnalysisPrompt(
  issue: JudgmentIssueItem,
  form: JudgmentFormData,
  outputLanguage: AiOutputLanguage | Language
): string {
  const langName =
    outputLanguage === 'am'
      ? 'Amharic (አማርኛ)'
      : outputLanguage === 'en'
      ? 'English'
      : 'Afaan Oromoo';

  return `You are assisting an Ethiopian judge analyzing ONE specific framed legal issue (Ijoo Dubbii) in ${langName}.

STRICT LEGAL INTEGRITY RULES:
- Base your evaluation STRICTLY on the framed question, the plaintiff/prosecution witness testimony (Bitaa), the defendant witness testimony (Mirgaa), and the statutory basis explicitly supplied below.
- Do NOT automatically rule in favor of either party unless the supplied testimonies clearly show preponderance/proof, and NEVER invent statute articles, case numbers, or testimony facts that are not written below.
- If testimony from either side or statutory basis is missing, state explicitly what remains unverified for the judge to decide.
- Output ONLY 1 concise judicial paragraph (3-6 sentences) suitable for the issue analysis field (no extra titles or disclaimers beyond a brief "[Wixinee XIinxala Ijoo — Abbaa Seeraatiin Mirkanaa'a]" prefix).

CONTEXT:
- Domain: ${form.domainMode === 'civil' ? 'Hariiroo Hawaasaa (Civil)' : 'Yakka (Criminal)'}
- Legal Basis Provided: ${form.legalBasis || 'Hin kennamne'}
- Framed Issue (Ijoo Qabame): ${issue.question || 'Hin kennamne'}
- Jecha Ragootaa Himataa (Bitaa): ${issue.leftWitness || 'Hin dhiyaanne'}
- Jecha Ragootaa Himatamaa (Mirgaa): ${issue.rightWitness || 'Hin dhiyaanne'}`;
}

export type PleadingUploadFileType = 'docx' | 'doc' | 'pdf' | 'txt' | 'image' | 'other';

export function validatePleadingInputFile(file: {
  name: string;
  type?: string;
  size: number;
}): { valid: boolean; fileType: PleadingUploadFileType; error?: string } {
  const lower = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  let fileType: PleadingUploadFileType = 'other';
  if (lower.endsWith('.docx') || mime.includes('wordprocessingml')) {
    fileType = 'docx';
  } else if (lower.endsWith('.doc') || mime === 'application/msword') {
    fileType = 'doc';
  } else if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    fileType = 'pdf';
  } else if (lower.endsWith('.txt') || lower.endsWith('.md') || mime === 'text/plain') {
    fileType = 'txt';
  } else if (
    mime.startsWith('image/') ||
    /\.(jpg|jpeg|png|webp|bmp|tif|tiff)$/i.test(lower)
  ) {
    fileType = 'image';
  }

  if (fileType === 'other') {
    return {
      valid: false,
      fileType,
      error: 'Maaloo faayila Word (.docx/.doc), PDF (.pdf), Text (.txt), ykn Suuraa (JPG/PNG) qofa filadhu.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      fileType,
      error: 'Faayiliin filatame duwwaa dha.',
    };
  }
  if (file.size > SAMPLE_UPLOAD_MAX_BYTES) {
    return {
      valid: false,
      fileType,
      error: 'Guddinni faayilaa 25 MB caaluu hin qabu.',
    };
  }
  return { valid: true, fileType };
}

export const UUNKAA_EXTRACTED_FIELD_KEYS = [
  'caseNo',
  'decisionDate',
  'defendant',
  'prosecutor',
  'judge',
  'caseType',
  'legalBasis',
  'claim',
  'defence',
  'issues',
  'evidence',
  'analysis',
  'decision',
  'signDate',
  'clerk',
  'fineBasis',
  'baseFine',
  'extraFine',
  'deduction',
  'deductionReason',
] as const;

export type UunkaaExtractedFieldKey = (typeof UUNKAA_EXTRACTED_FIELD_KEYS)[number];

const VALID_CASE_TYPES: JudgmentCaseType[] = ['Yakka', 'Hariiroo Hawaasaa', 'Lafa', 'Kan biraa'];

function normalizeIsoDateOrEmpty(value: unknown): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

function normalizeFineNumberString(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return String(value);
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/,/g, '').trim();
    if (!cleaned) return '';
    const num = Number(cleaned);
    if (Number.isFinite(num) && num >= 0) {
      return String(num);
    }
  }
  return '';
}

export function normalizeExtractedUunkaaFields(
  raw: Record<string, unknown> | null | undefined
): Partial<JudgmentFormData> {
  if (!raw || typeof raw !== 'object') return {};

  const out: Partial<JudgmentFormData> = {};
  const str = (key: string) =>
    typeof raw[key] === 'string' ? (raw[key] as string).trim() : '';

  if (str('caseNo')) out.caseNo = str('caseNo');
  const decDate = normalizeIsoDateOrEmpty(raw.decisionDate);
  if (decDate) out.decisionDate = decDate;
  if (str('defendant')) out.defendant = str('defendant');
  if (str('prosecutor')) out.prosecutor = str('prosecutor');
  if (str('judge')) out.judge = str('judge');

  const rawCaseType = str('caseType');
  if (VALID_CASE_TYPES.includes(rawCaseType as JudgmentCaseType)) {
    out.caseType = rawCaseType as JudgmentCaseType;
  }

  if (str('legalBasis')) out.legalBasis = str('legalBasis');
  if (str('claim')) out.claim = str('claim');
  if (str('defence')) out.defence = str('defence');
  if (str('issues')) out.issues = str('issues');
  if (str('evidence')) out.evidence = str('evidence');
  if (str('analysis')) out.analysis = str('analysis');
  if (str('decision')) out.decision = str('decision');

  const signDate = normalizeIsoDateOrEmpty(raw.signDate);
  if (signDate) out.signDate = signDate;
  if (str('clerk')) out.clerk = str('clerk');
  if (str('fineBasis')) out.fineBasis = str('fineBasis');

  const baseFine = normalizeFineNumberString(raw.baseFine);
  if (baseFine && Number(baseFine) > 0) out.baseFine = baseFine;
  const extraFine = normalizeFineNumberString(raw.extraFine);
  if (extraFine && Number(extraFine) > 0) out.extraFine = extraFine;
  const deduction = normalizeFineNumberString(raw.deduction);
  if (deduction && Number(deduction) > 0) out.deduction = deduction;
  if (str('deductionReason')) out.deductionReason = str('deductionReason');

  return out;
}

export function mergeExtractedFieldsIntoForm(
  current: JudgmentFormData,
  extracted: Partial<JudgmentFormData>,
  fillEmptyOnly: boolean = false
): { nextForm: JudgmentFormData; populatedKeys: (keyof JudgmentFormData)[] } {
  const nextForm: JudgmentFormData = { ...current };
  const populatedKeys: (keyof JudgmentFormData)[] = [];

  for (const key of UUNKAA_EXTRACTED_FIELD_KEYS) {
    const incoming = extracted[key];
    if (incoming === undefined || incoming === null) continue;
    const incomingTrimmed = String(incoming).trim();
    if (!incomingTrimmed) continue;

    if (key === 'caseType') {
      if (!fillEmptyOnly || current.caseType === 'Yakka') {
        nextForm.caseType = incoming as JudgmentCaseType;
        populatedKeys.push(key);
      }
      continue;
    }

    const isFineNum = key === 'baseFine' || key === 'extraFine' || key === 'deduction';
    const currentTrimmed = String(current[key] || '').trim();
    const isCurrentlyEmpty = isFineNum
      ? !currentTrimmed || currentTrimmed === '0' || currentTrimmed === '0.00'
      : !currentTrimmed;

    if (!fillEmptyOnly || isCurrentlyEmpty) {
      (nextForm as any)[key] = incomingTrimmed;
      populatedKeys.push(key);
    }
  }

  return { nextForm, populatedKeys };
}

export function buildAppJudgmentWorkflowSampleTxt(): string {
  const sample = BUILT_IN_SAMPLE_FORMATS.find(
    (s) => s.id === DOOBBAA_GUILTY_PLEA_SAMPLE_ID
  );
  const demoForm: JudgmentFormData = {
    ...createEmptyJudgmentForm(),
    ...(sample?.fields || {}),
  };
  const compiledByApp = compileStructuredJudgmentText(demoForm);

  return [
    'SEERAAI PRO — MANA MURTII AANAA DOOBBAA',
    'FAKKEENYA AKKAATAA APPIIN KUN MURTII ITTI QOPHEESSU (TEXT / .TXT)',
    '====================================================================',
    '',
    'KUTAA 1: ADEEMSA HOJII APPICHAA (WORKFLOW)',
    '--------------------------------------------------------------------',
    '1. Odeeffannoo galchuu (Tab 1):',
    '   - Dhimma Yakkaa ykn Hariiroo Hawaasaa filachuun maqaa himataa, himatamaa,',
    '     lakk. galmee fi keewwata seeraa galchita — ykn faayila Word/PDF/Text/Suuraa',
    '     Himannaa fi Deebii olkaaftee "Ofumaan Uunkaa Guuti" cuqaasta.',
    '2. Qabiyyee & Ijoo Dubbii (Tab 2):',
    '   - Cuunfaa himannaa, deebii himatamaa, ijoo falmii (Bitaa/Mirgaa) fi xiinxala galchita.',
    '3. Shallaggii Adabbii / Maallaqaa (Tab 3):',
    '   - Adabbii bu’uuraa (fkn. 4,000 Birrii) + dabalataa (0) − hir’ina (3,000 Birrii) = 1,000.00 Birrii.',
    '4. Fakkeenya & Waraqaa Murtii A4 (Tab 5):',
    '   - "Akka Jiruutti Fayyadami": barruu murtii Mana Murtii osoo hin jijjiirin baasa.',
    '   - "Foormii Irraa Qindeessi": uunkaa A4 Mana Murtii fi mallattoo/chaappaa wajjin qindeessa.',
    '   - "Wixinee Murtii AI’n Laadhu": bifa fakkeenya kanaa hordofee galmee haaraaf wixinee qopheessa.',
    '',
    '====================================================================',
    'KUTAA 2: BU’AA APPIIN QINDEESSE (APP STRUCTURED FORMAT — GAA AD/83/2018)',
    '====================================================================',
    '',
    compiledByApp,
    '',
    '====================================================================',
    'KUTAA 3: MURTII YAKKAA HIMANNAA AMANAME — AKKA JIRUUTTI (VERBATIM)',
    '====================================================================',
    '',
    DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT,
    '',
  ].join('\n');
}


