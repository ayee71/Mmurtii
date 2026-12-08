import { getUserScopedKey } from './storage';

export const CRIMINAL_JUDGMENT_SCHEMA = 'seeraai-criminal-judgment-v1' as const;
const CRIMINAL_JUDGMENT_STORAGE_BASE_KEY = 'seeraai_criminal_judgment_form_v1';

export type CriminalPleaType = '' | 'admitted' | 'denied' | 'partial' | 'silent';
export type YesNoChoice = '' | 'yes' | 'no';
export type ElementAdmissionStatus = 'unknown' | 'yes' | 'no';
export type ElementFindingStatus = 'unresolved' | 'proved' | 'not-proved';
export type CriminalVerdictType = 'pending' | 'guilty' | 'not-guilty';
export type CriminalPenaltyType = '' | 'fine' | 'prison' | 'combined' | 'other';
export type EvidenceSideType = 'prosecution' | 'defence' | 'court';

export interface CriminalEvidenceItem {
  id: string;
  side: EvidenceSideType;
  kind: string;
  source: string;
  proves: string;
  assessment: string;
}

export interface CriminalElementFinding {
  status: ElementFindingStatus;
  reason: string;
}

export interface CriminalChargeItem {
  id: string;
  count: string;
  offenceName: string;
  lawName: string;
  article: string;
  allegedFacts: string;
  chargeVerbatim: string;
  elements: string;
  plea: CriminalPleaType;
  pleaWords: string;
  chargeExplained: YesNoChoice;
  languageUnderstood: YesNoChoice;
  interpreter: string;
  voluntary: YesNoChoice;
  noReservation: YesNoChoice;
  elementAdmissions: Record<number, ElementAdmissionStatus>;
  evidence: CriminalEvidenceItem[];
  findings: Record<number, CriminalElementFinding>;
  verdict: CriminalVerdictType;
  verdictReason: string;
  penaltyType: CriminalPenaltyType;
  penaltyLaw: string;
  fineBase: string;
  fineReduction: string;
  fineIncrease: string;
  fineMin: string;
  fineMax: string;
  fineFinal: string;
  prisonMonths: string;
  otherPenalty: string;
  sentencingReason: string;
  mitigatingFactors: string;
  aggravatingFactors: string;
}

export interface CriminalCaseMetadata {
  caseNo: string;
  judgmentDate: string;
  court: string;
  caseType: string;
  prosecutor: string;
  accused: string;
  judge: string;
  clerk: string;
  offenceDate: string;
  offencePlace: string;
  accusedAge: string;
  accusedProfession: string;
  accusedAddress: string;
  accusedEducation: string;
  accusedFamilyStatus: string;
  accusedIncome: string;
  accusedMeans: string;
  accusedDependents: string;
  accusedHealth: string;
  procedureLaw: string;
  procedureArticles: string;
  preliminaryObjections: string;
  issues: string;
  prosecutorSubmission: string;
  defenceSubmission: string;
  overallReasoning: string;
  orders: string;
  signatureDate: string;
  signatureJudge: string;
}

export interface CriminalJudgmentState {
  case: CriminalCaseMetadata;
  charges: CriminalChargeItem[];
  reviewed: boolean;
  reviewerName: string;
}

export interface CriminalJudgmentPayload {
  schema: typeof CRIMINAL_JUDGMENT_SCHEMA;
  createdAt?: string;
  case: CriminalCaseMetadata;
  charges: CriminalChargeItem[];
  reviewed: boolean;
  reviewerName: string;
}

export interface CriminalJudgmentValidationResult {
  errors: string[];
  warnings: string[];
}

export const PROCEDURE_LAW_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  {
    value: 'Seera SDFY 1961 (yeroo seerri kun hojiirra turetti) — Labsii 185/1961',
    label: 'Seera SDFY 1961 (yeroo seerri kun hojiirra turetti)',
  },
  {
    value: 'Awaajjii Adeemsa Yakkaa fi Ragaa Lakk. 1410/2018 E.C. (erga hojii irra oolee booda qofa)',
    label: 'Awaajjii Adeemsa Yakkaa fi Ragaa Lakk. 1410/2018 E.C. (erga hojii irra oolee booda qofa)',
  },
  {
    value: 'Seera adeemsa naannoo / seera biraa (ibsii)',
    label: 'Seera adeemsa naannoo / seera biraa (ibsii)',
  },
];

function generateId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createBlankEvidence(id?: string): CriminalEvidenceItem {
  return {
    id: id || generateId('ev'),
    side: 'prosecution',
    kind: '',
    source: '',
    proves: '',
    assessment: '',
  };
}

export function createBlankCharge(countNumber = 1, id?: string): CriminalChargeItem {
  return {
    id: id || generateId('chg'),
    count: String(countNumber),
    offenceName: '',
    lawName: '',
    article: '',
    allegedFacts: '',
    chargeVerbatim: '',
    elements: '',
    plea: '',
    pleaWords: '',
    chargeExplained: '',
    languageUnderstood: '',
    interpreter: '',
    voluntary: '',
    noReservation: '',
    elementAdmissions: {},
    evidence: [],
    findings: {},
    verdict: 'pending',
    verdictReason: '',
    penaltyType: '',
    penaltyLaw: '',
    fineBase: '',
    fineReduction: '',
    fineIncrease: '',
    fineMin: '',
    fineMax: '',
    fineFinal: '',
    prisonMonths: '',
    otherPenalty: '',
    sentencingReason: '',
    mitigatingFactors: '',
    aggravatingFactors: '',
  };
}

export function createEmptyCriminalJudgmentState(): CriminalJudgmentState {
  return {
    case: {
      caseNo: '',
      judgmentDate: '',
      court: 'Mana Murtii Aanaa Doobbaa',
      caseType: 'Yakka',
      prosecutor: '',
      accused: '',
      judge: '',
      clerk: '',
      offenceDate: '',
      offencePlace: '',
      accusedAge: '',
      accusedProfession: '',
      accusedAddress: '',
      accusedEducation: '',
      accusedFamilyStatus: '',
      accusedIncome: '',
      accusedMeans: '',
      accusedDependents: '',
      accusedHealth: '',
      procedureLaw: '',
      procedureArticles: '',
      preliminaryObjections: '',
      issues: '',
      prosecutorSubmission: '',
      defenceSubmission: '',
      overallReasoning: '',
      orders: '',
      signatureDate: '',
      signatureJudge: '',
    },
    charges: [createBlankCharge(1)],
    reviewed: false,
    reviewerName: '',
  };
}

export function getChargeElements(charge: Pick<CriminalChargeItem, 'elements'>): string[] {
  return (charge.elements || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function formatCriminalMoney(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value).trim();
  if (!str) return '—';
  const n = Number(str);
  return Number.isFinite(n)
    ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '—';
}

export function calculateChargeFineAmount(
  charge: Pick<CriminalChargeItem, 'fineBase' | 'fineReduction' | 'fineIncrease'>
): number | null {
  const vals = [charge.fineBase, charge.fineReduction, charge.fineIncrease];
  if (!vals.some((v) => String(v ?? '').trim() !== '')) {
    return null;
  }
  const base = Number(charge.fineBase || 0);
  const reduction = Number(charge.fineReduction || 0);
  const increase = Number(charge.fineIncrease || 0);
  if (!Number.isFinite(base) || !Number.isFinite(reduction) || !Number.isFinite(increase)) {
    return null;
  }
  return base - reduction + increase;
}

export function isChargeAdmissionValid(charge: CriminalChargeItem): boolean {
  const els = getChargeElements(charge);
  return (
    charge.plea === 'admitted' &&
    els.length > 0 &&
    charge.chargeExplained === 'yes' &&
    charge.languageUnderstood === 'yes' &&
    charge.voluntary === 'yes' &&
    charge.noReservation === 'yes' &&
    els.every((_, i) => charge.elementAdmissions?.[i] === 'yes') &&
    String(charge.pleaWords || '').trim().length > 0
  );
}

export function isChargeContested(charge: CriminalChargeItem): boolean {
  const admission = charge.plea === 'admitted';
  return (
    ['denied', 'partial', 'silent'].includes(charge.plea) ||
    (admission && !isChargeAdmissionValid(charge))
  );
}

export function buildCriminalJudgmentDraft(state: CriminalJudgmentState): string {
  const x = state.case;
  const out: string[] = [];
  const put = (v?: string | null) => {
    if (v && String(v).trim()) out.push(String(v).trim());
  };

  out.push((x.court || 'MANA MURTII') + '\nUUNKAA MURTII YAKKAA');
  out.push(
    'Haala barruu: ' +
      (state.reviewed
        ? 'Mirkaneessa abbaa seeraa irratti mallattoo kennaniiru — ragaa fi seera jalqaba irraa mirkaneessi'
        : 'DRAFT — ABBAA SEERAAN HIN MIRKANEEFFAMNE')
  );
  out.push('');
  out.push('I. ODEEFFANNOO DHIMMAA');

  const metadataPairs: ReadonlyArray<[string, string]> = [
    ['Lakkoofsa galmee', x.caseNo],
    ['Guyyaa murtii', x.judgmentDate],
    ['Gosa dhimmaa', x.caseType],
    ['Abbaa alangaa', x.prosecutor],
    ['Himatamaa', x.accused],
    ['Abbaa seeraa', x.judge],
    ['Barreessaa', x.clerk],
    ['Guyyaa gochaa', x.offenceDate],
    ['Bakka gochaa', x.offencePlace],
    ['Umurii himatamaa', x.accusedAge],
    ['Hojii himatamaa', x.accusedProfession],
    ['Teessoo himatamaa', x.accusedAddress],
    ['Sadarkaa barnootaa', x.accusedEducation],
    ['Haala maatii', x.accusedFamilyStatus],
    ['Galii / mindaa', x.accusedIncome],
    ['Humna galii / qabeenya', x.accusedMeans],
    ['Namoota itti gaafatamummaa qabu', x.accusedDependents],
    ['Haala fayyaa', x.accusedHealth],
    ['Seera adeemsa yakkaa hojiirra oolu', x.procedureLaw],
    ['Keewwata adeemsaa', x.procedureArticles],
  ];
  metadataPairs.forEach(([label, val]) => {
    if (val && String(val).trim()) out.push(`${label}: ${String(val).trim()}`);
  });

  out.push('');
  out.push('II. MORMII SADARKAA DURAA');
  put(
    x.preliminaryObjections ||
      '[Mormii sadarkaa duraa jiraachuu ykn dhabuu galmee irraa mirkaneessi.]'
  );

  out.push('');
  out.push('III. HIMANNAWWAN FI DEEBII HIMATAMAA');

  state.charges.forEach((c, i) => {
    const els = getChargeElements(c);
    out.push('');
    out.push(`HIMANNAA ${i + 1} — ${c.count || i + 1}`);
    if (c.offenceName.trim()) put('Gosa yakkaa: ' + c.offenceName.trim());
    if (c.lawName.trim()) put('Seera / Labsii: ' + c.lawName.trim());
    if (c.article.trim()) put('Keewwata: ' + c.article.trim());
    if ((c.chargeVerbatim || '').trim()) {
      put('Himannaa akkuma jirutti: ' + c.chargeVerbatim.trim());
    }
    if (c.allegedFacts.trim()) put('Cuunfaa himannaa: ' + c.allegedFacts.trim());
    if (els.length > 0) {
      out.push('Qaamolee yakkaa:');
      els.forEach((e, j) => out.push(`  ${j + 1}. ${e}`));
    }

    const pleaMap: Record<string, string> = {
      admitted: 'Guutumaan guutuutti amane',
      denied: 'Himatannaa waakkate',
      partial: 'Gariin amane / mormii qaba',
      silent: 'Deebii hin kennine / cal’ise',
    };
    const pleaText = pleaMap[c.plea] || 'Deebiin hin galmoofne';
    out.push('Deebii himatamaa: ' + pleaText);
    if (c.pleaWords.trim()) {
      put('Jechoota himatamaa akkuma inni jedhe: ' + c.pleaWords.trim());
    }

    if (c.plea === 'admitted') {
      out.push('MIRKANEESSA AMANTAA:');
      out.push(
        'Himatannoon ibsame: ' +
          (c.chargeExplained === 'yes'
            ? 'Eeyyee'
            : c.chargeExplained === 'no'
            ? 'Lakki'
            : 'Hin galmoofne')
      );
      out.push(
        'Afaan hubate: ' +
          (c.languageUnderstood === 'yes'
            ? 'Eeyyee'
            : c.languageUnderstood === 'no'
            ? 'Lakki'
            : 'Hin galmoofne')
      );
      if (c.interpreter.trim()) {
        out.push('Hiikkaa: ' + c.interpreter.trim());
      }
      out.push(
        'Fedhii bilisaa: ' +
          (c.voluntary === 'yes' ? 'Eeyyee' : c.voluntary === 'no' ? 'Lakki' : 'Hin galmoofne')
      );
      out.push(
        'Hanbifannaa malee: ' +
          (c.noReservation === 'yes'
            ? 'Eeyyee'
            : c.noReservation === 'no'
            ? 'Lakki'
            : 'Hin galmoofne')
      );
      els.forEach((e, j) =>
        out.push(
          `  Qaama yakkaa ${j + 1} — ${
            c.elementAdmissions?.[j] === 'yes'
              ? 'Amane'
              : c.elementAdmissions?.[j] === 'no'
              ? 'Hin amanne / morme'
              : 'Hin mirkanoofne'
          }: ${e}`
        )
      );
      out.push(
        'Bu’aa sakatta’iinsa amantaa: ' +
          (isChargeAdmissionValid(c)
            ? 'Ulaagaaleen galmaa’an guutaman; amantaan guutuu ta’uu abbaa seeraa mirkaneessuu qaba.'
            : 'Amantaa guutuu ta’uun hin mirkanoofne; qaama yakkaa hundaa, hubannoo, fedhii bilisaa fi hanbifannaa dhabuu qorachuun barbaachisa.')
      );
    }

    if (isChargeContested(c)) {
      out.push('RAGAAWWAN GALMEE:');
      (c.evidence || []).forEach((e, j) => {
        const sideLabel =
          e.side === 'prosecution' ? 'Himannaa' : e.side === 'defence' ? 'Ittisa' : 'Manni murtii';
        out.push(`Ragaa ${j + 1} (${sideLabel}): ${e.kind || ''}`);
        if (e.source.trim()) put('Madda: ' + e.source.trim());
        if (e.proves.trim()) put('Waan mirkaneessu: ' + e.proves.trim());
        if (e.assessment.trim()) put('Madaallii / amanamummaa: ' + e.assessment.trim());
      });
      out.push('MADAALLII QAAMA YAKKAA TOKKOON TOKKOONII:');
      els.forEach((e, j) => {
        const f = c.findings?.[j] || { status: 'unresolved', reason: '' };
        const statusLabel =
          f.status === 'proved'
            ? 'Ragaan mirkanaa’e'
            : f.status === 'not-proved'
            ? 'Ragaan hin mirkaneessine'
            : 'Hin murtoofne';
        out.push(`${j + 1}. ${e} — ${statusLabel}`);
        if (f.reason && f.reason.trim()) put('Sababii: ' + f.reason.trim());
      });
    }

    const verdictLabel =
      c.verdict === 'guilty'
        ? 'Balleessaa dha'
        : c.verdict === 'not-guilty'
        ? 'Balleessaa miti / qulqullaa’e'
        : 'Hin murtoofne';
    out.push('MURTII ABBAA SEERAA: ' + verdictLabel);
    if (c.verdictReason.trim()) put('Sababeeffannaa murtii: ' + c.verdictReason.trim());

    if (c.verdict === 'guilty') {
      out.push('ADABBII:');
      if (c.penaltyLaw.trim()) put('Seera / qajeelfama adabbii: ' + c.penaltyLaw.trim());
      if (c.penaltyType) put('Gosa adabbii: ' + c.penaltyType);
      const calc = calculateChargeFineAmount(c);
      if (calc !== null) {
        out.push(
          `Herrega: ${formatCriminalMoney(c.fineBase)} - ${formatCriminalMoney(
            c.fineReduction
          )} + ${formatCriminalMoney(c.fineIncrease)} = ${formatCriminalMoney(calc)} Birrii`
        );
      }
      if (String(c.fineFinal ?? '').trim() !== '') {
        put(`Adabbii maallaqaa dhumaa: ${formatCriminalMoney(c.fineFinal)} Birrii`);
      } else if (calc !== null) {
        put(`Adabbii maallaqaa shallagame: ${formatCriminalMoney(calc)} Birrii`);
      }
      if (String(c.prisonMonths ?? '').trim() !== '') {
        put(`Hidhaa: ${String(c.prisonMonths).trim()} ji’a`);
      }
      if (c.otherPenalty.trim()) put('Adabbii biraa: ' + c.otherPenalty.trim());
      if ((c.mitigatingFactors || '').trim()) {
        put('Sababoota salphisan: ' + c.mitigatingFactors.trim());
      }
      if ((c.aggravatingFactors || '').trim()) {
        put('Sababoota cimsan: ' + c.aggravatingFactors.trim());
      }
      if (c.sentencingReason.trim()) {
        put('Sababeeffannaa adabbii: ' + c.sentencingReason.trim());
      }
    }
  });

  out.push('');
  out.push('IV. DHIMMOOTA MURTII');
  put(x.issues);
  out.push('');
  out.push('V. YAADA GAREEWWANII');
  if (x.prosecutorSubmission.trim()) {
    put('Yaada abbaa alangaa: ' + x.prosecutorSubmission.trim());
  }
  if (x.defenceSubmission.trim()) {
    put('Deebii ittisaa: ' + x.defenceSubmission.trim());
  }
  out.push('');
  out.push('VI. XIINXALA WALIIGALAA MANAA MURTII');
  put(x.overallReasoning || '[Xiinxala ragaa fi seeraa abbaa seeraa irraa guutamuu qaba.]');
  out.push('');
  out.push('VII. AJAAJA');
  put(x.orders || '[Ajajni murtii abbaa seeraa irraa guutamuu qaba.]');
  out.push('');
  out.push('VIII. MIRKANEEFFANNAA FI MALLATTOO');
  if (x.signatureDate.trim()) put('Guyyaa mallattoo: ' + x.signatureDate.trim());
  const signJudge = (x.signatureJudge || x.judge || '').trim();
  if (signJudge) put('Abbaa seeraa: ' + signJudge);
  if (state.reviewerName.trim()) {
    put('Maqaa mirkaneessaa galmee kana ilaale: ' + state.reviewerName.trim());
  }
  out.push('');
  out.push(
    'HUBACHIISA: Barruun kun galmee seeraa qindeessuuf gargaaru qofa. Appiin balleessummaa, qulqullummaa ragaa, seera hojii irra oolu ykn adabbii hin murteessu. Murtiin dhumaa abbaa seeraatiin sababeeffamee mallatteeffamuu qaba.'
  );

  return out.join('\n');
}

export function validateCriminalJudgment(
  state: CriminalJudgmentState
): CriminalJudgmentValidationResult {
  const x = state.case;
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!x.caseNo.trim()) errors.push('Lakkoofsa galmee hin guutamne.');
  if (!x.accused.trim()) errors.push('Maqaan himatamaa hin guutamne.');
  if (!x.judge.trim()) errors.push('Maqaan abbaa seeraa hin guutamne.');
  if (!x.procedureLaw) errors.push('Seerri adeemsaa hojiirra jiru hin filatamne.');

  state.charges.forEach((c, i) => {
    const p = `Himannaa ${i + 1}: `;
    if (!c.offenceName.trim() || !c.lawName.trim() || !c.allegedFacts.trim()) {
      errors.push(p + 'maqaa yakkaa, seera fi cuunfaa himannaa guuti.');
    }
    const els = getChargeElements(c);
    if (!els.length) errors.push(p + 'qaamolee yakkaa adda baasi.');
    if (!c.plea) errors.push(p + 'deebii himatamaa galchi.');

    if (c.plea === 'admitted' && !isChargeAdmissionValid(c)) {
      warnings.push(
        p + 'amantaan guutuu ta’uun hin mirkanoofne; ragaa irratti adeemsa falmii itti fufi.'
      );
    }

    if (isChargeContested(c)) {
      if (!c.evidence || !c.evidence.length) {
        errors.push(p + 'himannaa/waakkannaa irratti ragaa galchi.');
      }
      els.forEach((_, j) => {
        const f = c.findings?.[j];
        if (!f || !f.status || f.status === 'unresolved' || !String(f.reason || '').trim()) {
          errors.push(p + `qaama yakkaa ${j + 1} irratti bu’aa madaallii fi sababii guuti.`);
        }
      });
    }

    if (c.verdict === 'pending') errors.push(p + 'murtii abbaa seeraa hin filatamne.');
    if (!String(c.verdictReason || '').trim()) {
      errors.push(p + 'sababeeffannaa murtii hin guutamne.');
    }

    if (c.verdict === 'guilty') {
      if (!c.penaltyLaw.trim()) errors.push(p + 'bu’uura seeraa adabbii hin galchine.');
      if (!c.penaltyType) errors.push(p + 'gosa adabbii hin filanne.');

      if (c.plea !== 'admitted' || !isChargeAdmissionValid(c)) {
        if (els.some((_, j) => c.findings?.[j]?.status !== 'proved')) {
          errors.push(
            p +
              'balleessaa murteessuuf qaama yakkaa hunda mirkanaa’uu isaa tokko tokkoon mirkaneessi.'
          );
        }
      }

      const calc = calculateChargeFineAmount(c);
      if (calc !== null) {
        if (calc < 0) errors.push(p + 'herregni adabbii maallaqaa gadi-aanaa (negative) ta’e.');
        if (String(c.fineMin ?? '').trim() !== '' && calc < Number(c.fineMin)) {
          warnings.push(p + 'herregni maallaqaa daangaa seeraan galchite gadi dha.');
        }
        if (String(c.fineMax ?? '').trim() !== '' && calc > Number(c.fineMax)) {
          warnings.push(p + 'herregni maallaqaa daangaa seeraan galchite ol dha.');
        }
        if (
          String(c.fineFinal ?? '').trim() !== '' &&
          Math.abs(Number(c.fineFinal) - calc) > 0.009
        ) {
          errors.push(p + 'adabbii dhumaa fi herregni bu’uuraa wal hin siman.');
        }
      }

      if (c.penaltyType === 'fine' || c.penaltyType === 'combined') {
        if (String(c.fineFinal ?? '').trim() === '' && calc === null) {
          errors.push(p + 'adabbii maallaqaa dhumaa hin galchine.');
        }
      }

      if (
        (c.penaltyType === 'prison' || c.penaltyType === 'combined') &&
        String(c.prisonMonths ?? '').trim() === ''
      ) {
        errors.push(p + 'baay’ina yeroo hidhaa hin galchine.');
      }

      if (!String(c.sentencingReason || '').trim()) {
        errors.push(p + 'sababeeffannaa adabbii guuti.');
      }
    }
  });

  if (!state.reviewed) errors.push('Mirkaneessa abbaa seeraa hin kennine.');
  if (!state.reviewerName.trim()) errors.push('Maqaa mirkaneessaa hin galchine.');

  return { errors, warnings };
}

export function buildCriminalJudgmentJsonPayload(
  state: CriminalJudgmentState
): CriminalJudgmentPayload {
  return {
    schema: CRIMINAL_JUDGMENT_SCHEMA,
    createdAt: new Date().toISOString(),
    case: structuredClone(state.case),
    charges: structuredClone(state.charges),
    reviewed: Boolean(state.reviewed),
    reviewerName: state.reviewerName || '',
  };
}

export function parseImportedCriminalJudgmentJson(rawJson: string): CriminalJudgmentState {
  const parsed = JSON.parse(rawJson);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    parsed.schema !== CRIMINAL_JUDGMENT_SCHEMA ||
    !parsed.case ||
    typeof parsed.case !== 'object' ||
    !Array.isArray(parsed.charges) ||
    parsed.charges.length === 0
  ) {
    throw new Error('Faayila kanaaf hin taane.');
  }

  const base = createEmptyCriminalJudgmentState();
  const mergedCase: CriminalCaseMetadata = {
    ...base.case,
    ...Object.fromEntries(
      Object.keys(base.case).map((k) => [
        k,
        typeof parsed.case[k] === 'string' ? parsed.case[k] : base.case[k as keyof CriminalCaseMetadata],
      ])
    ),
  };

  const normalizedCharges: CriminalChargeItem[] = parsed.charges.map(
    (rawCharge: Partial<CriminalChargeItem>, idx: number) => {
      const template = createBlankCharge(idx + 1, typeof rawCharge?.id === 'string' ? rawCharge.id : undefined);
      return {
        ...template,
        ...rawCharge,
        id: typeof rawCharge?.id === 'string' && rawCharge.id ? rawCharge.id : template.id,
        count: typeof rawCharge?.count === 'string' ? rawCharge.count : String(idx + 1),
        elementAdmissions:
          rawCharge?.elementAdmissions && typeof rawCharge.elementAdmissions === 'object'
            ? rawCharge.elementAdmissions
            : {},
        evidence: Array.isArray(rawCharge?.evidence)
          ? rawCharge.evidence.map((ev: Partial<CriminalEvidenceItem>) => ({
              ...createBlankEvidence(typeof ev?.id === 'string' ? ev.id : undefined),
              ...ev,
              side:
                ev?.side === 'defence' || ev?.side === 'court' || ev?.side === 'prosecution'
                  ? ev.side
                  : 'prosecution',
            }))
          : [],
        findings:
          rawCharge?.findings && typeof rawCharge.findings === 'object' ? rawCharge.findings : {},
      };
    }
  );

  return {
    case: mergedCase,
    charges: normalizedCharges,
    reviewed: Boolean(parsed.reviewed),
    reviewerName: typeof parsed.reviewerName === 'string' ? parsed.reviewerName : '',
  };
}

export function saveCriminalJudgmentLocal(state: CriminalJudgmentState): boolean {
  try {
    const key = getUserScopedKey(CRIMINAL_JUDGMENT_STORAGE_BASE_KEY);
    localStorage.setItem(key, JSON.stringify(buildCriminalJudgmentJsonPayload(state)));
    return true;
  } catch {
    return false;
  }
}

export function loadCriminalJudgmentLocal(): CriminalJudgmentState | null {
  try {
    const key = getUserScopedKey(CRIMINAL_JUDGMENT_STORAGE_BASE_KEY);
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return parseImportedCriminalJudgmentJson(raw);
  } catch {
    return null;
  }
}

function sanitizeOptionalPositiveNumericString(val: unknown): string {
  if (val === null || val === undefined) return '';
  const cleaned = String(val).replace(/,/g, '').trim();
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return '';
  return String(num);
}

const VALID_PLEAS = new Set<CriminalPleaType>(['admitted', 'denied', 'partial', 'silent']);

export function mergeExtractedCriminalJudgment(
  current: CriminalJudgmentState,
  rawExtracted: {
    case?: Record<string, unknown>;
    charges?: Array<Record<string, unknown>>;
  } | null | undefined,
  fillEmptyOnly = false
): { nextState: CriminalJudgmentState; populatedCount: number } {
  if (!rawExtracted || typeof rawExtracted !== 'object') {
    return { nextState: current, populatedCount: 0 };
  }

  let populatedCount = 0;
  const nextCase: CriminalCaseMetadata = { ...current.case };

  // NEVER auto-populate procedureLaw — judge must verify and select applicable procedural law
  const allowedCaseKeys: ReadonlyArray<keyof CriminalCaseMetadata> = [
    'caseNo',
    'judgmentDate',
    'court',
    'prosecutor',
    'accused',
    'judge',
    'clerk',
    'offenceDate',
    'offencePlace',
    'accusedAge',
    'accusedProfession',
    'accusedAddress',
    'accusedEducation',
    'accusedFamilyStatus',
    'accusedIncome',
    'accusedMeans',
    'accusedDependents',
    'accusedHealth',
    'procedureArticles',
    'preliminaryObjections',
    'issues',
    'prosecutorSubmission',
    'defenceSubmission',
    'orders',
  ];

  const rawCase = rawExtracted.case && typeof rawExtracted.case === 'object' ? rawExtracted.case : {};
  for (const key of allowedCaseKeys) {
    const rawVal = typeof rawCase[key] === 'string' ? rawCase[key].trim() : '';
    if (!rawVal) continue;
    const existingVal = String(nextCase[key] || '').trim();
    const isDefaultCourt = key === 'court' && existingVal === 'Mana Murtii Aanaa Doobbaa';
    if (!fillEmptyOnly || !existingVal || isDefaultCourt) {
      nextCase[key] = rawVal;
      populatedCount++;
    }
  }

  const rawCharges = Array.isArray(rawExtracted.charges) ? rawExtracted.charges : [];
  const normalizedIncomingCharges: CriminalChargeItem[] = rawCharges
    .filter((rc) => rc && typeof rc === 'object')
    .map((rc, idx) => {
      const blank = createBlankCharge(idx + 1);
      const rawPlea = typeof rc.plea === 'string' ? (rc.plea.trim() as CriminalPleaType) : '';
      const safePlea: CriminalPleaType = VALID_PLEAS.has(rawPlea) ? rawPlea : '';
      return {
        ...blank,
        count: typeof rc.count === 'string' && rc.count.trim() ? rc.count.trim() : String(idx + 1),
        offenceName: typeof rc.offenceName === 'string' ? rc.offenceName.trim() : '',
        lawName: typeof rc.lawName === 'string' ? rc.lawName.trim() : '',
        article: typeof rc.article === 'string' ? rc.article.trim() : '',
        chargeVerbatim: typeof rc.chargeVerbatim === 'string' ? rc.chargeVerbatim.trim() : '',
        allegedFacts: typeof rc.allegedFacts === 'string' ? rc.allegedFacts.trim() : '',
        elements: typeof rc.elements === 'string' ? rc.elements.trim() : '',
        plea: safePlea,
        pleaWords: typeof rc.pleaWords === 'string' ? rc.pleaWords.trim() : '',
        penaltyLaw: typeof rc.penaltyLaw === 'string' ? rc.penaltyLaw.trim() : '',
        fineMin: sanitizeOptionalPositiveNumericString(rc.fineMin),
        fineMax: sanitizeOptionalPositiveNumericString(rc.fineMax),
        mitigatingFactors:
          typeof rc.mitigatingFactors === 'string' ? rc.mitigatingFactors.trim() : '',
        aggravatingFactors:
          typeof rc.aggravatingFactors === 'string' ? rc.aggravatingFactors.trim() : '',
        // Always enforce non-automated safeguard defaults
        verdict: 'pending',
        elementAdmissions: {},
        findings: {},
      };
    });

  let nextCharges = current.charges;
  if (normalizedIncomingCharges.length > 0) {
    const firstExistingBlank =
      current.charges.length === 1 &&
      !current.charges[0].offenceName.trim() &&
      !current.charges[0].lawName.trim() &&
      !current.charges[0].allegedFacts.trim();

    if (!fillEmptyOnly || firstExistingBlank) {
      nextCharges = normalizedIncomingCharges;
    } else {
      nextCharges = [...current.charges, ...normalizedIncomingCharges];
    }
    populatedCount += normalizedIncomingCharges.length;
  }

  return {
    nextState: {
      case: nextCase,
      charges: nextCharges,
      reviewed: false,
      reviewerName: current.reviewerName,
    },
    populatedCount,
  };
}

export function syncFromBasicJudgmentForm(
  current: CriminalJudgmentState,
  basicForm: {
    courtName?: string;
    caseNo?: string;
    decisionDate?: string;
    prosecutor?: string;
    defendant?: string;
    judge?: string;
    clerk?: string;
    signDate?: string;
    preliminaryObjections?: string;
  }
): { nextState: CriminalJudgmentState; copiedFields: number } {
  const nextCase: CriminalCaseMetadata = { ...current.case };
  let copiedFields = 0;

  const mapPairs: ReadonlyArray<[keyof CriminalCaseMetadata, string | undefined]> = [
    ['court', basicForm.courtName],
    ['caseNo', basicForm.caseNo],
    ['judgmentDate', basicForm.decisionDate],
    ['prosecutor', basicForm.prosecutor],
    ['accused', basicForm.defendant],
    ['judge', basicForm.judge],
    ['clerk', basicForm.clerk],
    ['signatureDate', basicForm.signDate],
    ['signatureJudge', basicForm.judge],
  ];

  for (const [targetKey, sourceVal] of mapPairs) {
    const trimmed = String(sourceVal || '').trim();
    if (!trimmed) continue;
    const existing = String(nextCase[targetKey] || '').trim();
    const isDefaultCourt = targetKey === 'court' && existing === 'Mana Murtii Aanaa Doobbaa';
    if (!existing || isDefaultCourt) {
      nextCase[targetKey] = trimmed;
      copiedFields++;
    }
  }

  return {
    nextState: { ...current, case: nextCase },
    copiedFields,
  };
}

export function createDoobbaaGuiltyPleaReferenceState(): CriminalJudgmentState {
  const charge = createBlankCharge(1, 'doobbaa_ref_83_2018');
  charge.count = '1';
  charge.offenceName = 'Uwwisa inshuraansii qaama sadaffaa malee konkolaachisuu';
  charge.lawName = 'Labsii lakk. 799/2005';
  charge.article = 'Kwt. 13(2) fi 30';
  charge.allegedFacts =
    'Himatamaan gaafa guyyaa 29/1/2018 ganama naannoo sa’aatii 2:00 Godina Harargee Lixaa Aanaa Doobbaa Magaalaa Doobbaa 01 naannoo waajjira Poolisii duratti mootara Boxer bifti ishee adii taate uwwisa inshuraansii qaama sadaffaa osoo hin maxxanfatin osoo konkolaachisaa jiru harkaaf harkatti qabame.';
  charge.elements =
    'Mootara Boxer adii daandii irratti konkolaachisuu\nUwwisa inshuraansii qaama sadaffaa seeraan barbaachisu dhabuu fi osoo hin maxxanfatin konkolaachisuu';
  charge.plea = 'admitted';
  charge.pleaWords =
    'Gaafa guyyaa 29/1/2018 naannoo sa’aati 2:00 magaalaa Doobbaa naannoo waajjira pooliisii aanaa Doobbaa fuula duratti anaa mootara Adii booksarii taatee uwwisa inshuraansii qaama sadaffaa hin qabne konkolaachisaa turee yeruma sanittiin qabame; gochaa amma itti himatame kana raawwadheera balleessaa kiyya.';
  charge.penaltyLaw = 'Qajeelfama Adabbii lakk. 03/2017 kwt. 112 fi SY kwt. 82(1)(a)/(e), kwt. 90';
  charge.fineMin = '3000';
  charge.fineMax = '5000';
  charge.fineBase = '4000';
  charge.fineReduction = '3000';
  charge.fineIncrease = '0';
  charge.fineFinal = '1000';
  charge.mitigatingFactors =
    'Kanaan dura yakkaan himatamees ta’e adabamee kan hin beekne fi yakka itti himatame amanuun isaa (SY kwt. 82(1)(a) fi 82(1)(e) abbaa seeraatiin mirkanaa’uu qaba).';

  return {
    case: {
      caseNo: 'GAA AD/83/2018',
      judgmentDate: '29/1/2018 E.C.',
      court: 'Mana Murtii Aanaa Doobbaa',
      caseType: 'Yakka',
      prosecutor: 'Mana Hojii Abbaa Alangaa Aanaa Doobbaa (Aa Abdunaasir Ahmad)',
      accused: 'Yaassiin Saanii',
      judge: 'A/Murtii Ayyalaa Balaayinah',
      clerk: '',
      offenceDate: '29/1/2018 E.C.',
      offencePlace: 'Godina Harargee Lixaa, Aanaa Doobbaa, Magaalaa Doobbaa 01 (naannoo waajjira Poolisii)',
      accusedAge: '22',
      accusedProfession: 'Mootaraan konkolaachisa',
      accusedAddress: 'Magaalaa Doobbaa lakk 01',
      accusedEducation: 'Kutaa 8',
      accusedFamilyStatus: 'Hin fuune',
      accusedIncome: '',
      accusedMeans: '',
      accusedDependents: '',
      accusedHealth: '',
      // Judge must explicitly confirm procedural law; left blank intentionally
      procedureLaw: '',
      procedureArticles: 'SDFY kwt. 134(1)',
      preliminaryObjections: 'Himatamaan mormii sadarkaa duraa hin kaasne.',
      issues:
        '1. Himatamaan uwwisa inshuraansii qaama sadaffaa malee mootara konkolaachisuu isaa?\n2. Amantaan himatamaa haal-duree malee fi qaama yakkaa hunda irratti guutuu dhaa?',
      prosecutorSubmission:
        'Himatamaan akkaatuma himannaa keenyaatiin waan amaneef akkaatuma SDFY kwt. 134(1)tiin adabbiin akka laatamuufi gaafate.',
      defenceSubmission:
        'Kanaan dura yakkaan himatamees ta’e adabamee hin beeku; yakka amma raawwadhe kanaas amaneera jechuun sababa adabbii salphisu kaaseera.',
      overallReasoning: '',
      orders:
        'Waajjirri Galii Aanaa Doobbaa adabbii maallaqaa qarshii 1000 akka hordofee raawwatu ajajni haa barraa’uuf; garee komateef ol’iyyanni heeraan eeggamaadha; galmeen cufamee mana galmeetti haa deebi’u.',
      signatureDate: '29/1/2018 E.C.',
      signatureJudge: 'A/Murtii Ayyalaa Balaayinah',
    },
    charges: [charge],
    reviewed: false,
    reviewerName: '',
  };
}

