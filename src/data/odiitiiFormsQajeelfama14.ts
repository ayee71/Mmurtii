// Official 12 Audit Forms from:
// Qajeelfama Odiitii Galmee Murtiin Booda Manneen Murtii Oromiyaa Lakk. 14/2013
// Integrated into SEERAAI PRO for Mana Murtii Aanaa Doobbaa

export type AuditFormKey =
  | 'HH-I'
  | 'M-I'
  | 'HH-II'
  | 'HH-III'
  | 'HH-IV'
  | 'Y-I'
  | 'Y-II'
  | 'Y-III'
  | 'IJ-I'
  | 'IJ-II'
  | 'IJ-III'
  | 'OF-I';

export type CaseCategory =
  | 'civil'
  | 'family'
  | 'criminal'
  | 'execution'
  | 'cassation'
  | 'office';

export type CourtLevel =
  | 'district'
  | 'appeal'
  | 'cassation'
  | 'execution'
  | 'office';

export interface AuditFormDefinition {
  key: AuditFormKey;
  title: string;
  criteria: string[];
  laws: string[];
  focusPrompt: string;
}

const W1 = 'Waamichi adeemsa seeraa eege taasifamuu,';
const WD = 'Waamichi himatamaa/deebii kennaaf taasifamu adeemsa seeraan taa’e hordofuu,';
const AJ = 'Ajajni ijoo dubbii walin rogummaa qabu hundi bakka tokkotti dugugamee kennamuu isaa,';
const BE =
  'Beellamni kennamu sababa gahaan kan deggarame fi daangaa yeroo jiru keessatti ta’uu (sababa gahaan daangaa yeroo jiru ala kan bahe ta’uu),';
const AR = 'Bu’aan araaraa akkaataa seerri Deemsa Falmii Hariiroo Hawaasaa ajajuun galmeeffamuu,';
const CM =
  'Murtiin (ajajni) kenname murtii jalaa waliin yeroo ilaalamu cimuun isaa sababni gahaan akka fooya’u yookiin diigamu kan hin jirre ta’uu fi seera rogummaa qabuun kan deggarame fi sirnaan kan xiinxalame ta’uu,';
const SL = 'Seer-lugni afaanii fi sirni barreeffamaa kan eegame ta’uu;';
const SO = 'Seer-luga afaan Oromoo fi sirna barreeffamaa kan eegame ta’uu,';

export const OFI_FOCUS_PROMPT =
  'UUNKA OF-I — QORANNOO BULCHIINSA GALMEE OFISARAA QOFA: galmee banamuu, kaffaltii abbaa seerummaa fi qalaaxa, nagahee, tartiiba/lakkoofsa fuulaa, qabiinsa galmee, galmee daataa beezii, qarshii imaanaa, mallattoo fi maqaa abbaa seeraa, qophii ol’iyyannoo, beellama, seer-luga Afaan Oromoo. Dhimma murtii qaama abbaa seeraa irratti madaallii uunkaa biroo wajjin walitti hin makiin.';

export const AUDIT_FORMS_QAJEELFAMA_14: Record<AuditFormKey, AuditFormDefinition> = {
  'HH-I': {
    key: 'HH-I',
    title: '1. Uunkaa Odiitii Galmee Dhimmoota Hariiroo Hawaasaa (Uunkaa HH-I)',
    criteria: [
      'Waamichi fi falmiin afaanii adeemsa seeraa hordofuu,',
      'Mormii Sadarkaa Duraa irratti yeroon jal-murtiin bu’uura seeraa qabu kennamuu,',
      'Ijoon dubbii yookiin seeraa addaan baatee wal falmitootaa bu’uraffatee qabamuu fi ajajni ijoo dubbii walin rogummaa qabu hundi bakka tokkotti dugugamee kennamuu isaa,',
      'Ragaan ijoo dubbii irratti fuulleffate fuudhamuu;',
      'Beellamni kennamu sababa gahaan kan deggaramee fi daangaa yeroo jiru keessatti ta’uu (sababa gahaan daangaa yeroo jiru ala kan bahe ta’uu), seer-lugni afaanii fi sirni barreeffamaa kan eegame ta’uu;',
      'Murtiin kenname ulaagaa barreessa murtii kan eege ta’uu yookiin galmeen sababa biroon kan cufame yoo ta’e sababa gahaa seeraan deggarame ta’uu yookiin bu’aan araaraa akkaataa seerri Deemsa Falmii Hariiroo Hawaasaa ajajuun galmeeffamuu,',
      'Murtiin Kenname haqa kan mirkaneesse ta’uu;',
    ],
    laws: [
      'SDFHH (52/1965) Kwt 94–110 & 241–243',
      'SDFHH (52/1965) Kwt 244–245; Qajeelfama 14/2013 Keew. 10(6)',
      'SDFHH (52/1965) Kwt 246–248',
      'SDFHH (52/1965) Kwt 249–271',
      'SDFHH (52/1965) Kwt 197–199; Heera MNO Kwt 5',
      'SDFHH (52/1965) Kwt 180–183 & 277–278',
      'Heera RDFI (1/1995) Kwt 37 & 79; Seera Hariiroo Hawaasaa (165/1960)',
    ],
    focusPrompt:
      'Focus: CIVIL (hariiroo hawaasaa) first-instance file — summons and oral argument, preliminary objection ruling, framing of issues, focused evidence, orders, adjournments, judgment form, reconciliation record, and justice under the Civil Procedure Code.',
  },
  'M-I': {
    key: 'M-I',
    title: '2. Uunkaa Odiitii Galmee Dhimma Maatii - Falmii Dhirsaa fi Niitii (Uunkaa M-I)',
    criteria: [
      'Waamichi fi falmiin afaanii adeemsa seeraa hordofuu,',
      'Gaaffii hiikkaa gaa’eelaa irratti gorsaa fi yaaliin araaraa taasifamuu; haala jireenya Abbaa warraa fi haadha warraa tilmaama keessa galcheen haala jireenya ijoollee akkasumas bulchiinsa qabeenya isaanii irratti ajajni malu yeroon kennamuu;',
      'Mormii Sadarkaa Duraa irratti yeroon jal-murtiin bu’uura seeraa qabu kennamuu,',
      'Ijoon dubbii yookiin seeraa addaan baatee wal falmitootaa bu’uraffatee ajajni ijoo dubbii walin rogummaa qabu hundi bakka tokkotti dugugamee kennamuu isaa,',
      'Ragaan ijoo dubbii irratti fuulleffate fuudhamuu;',
      'Beellamni kennamu sababa gahaan kan deggaramee fi daangaa yeroo jiru keessatti ta’uu (sababa gahaan daangaa yeroo jiru ala kan bahe ta’uu), seer-lugni afaanii fi sirni barreeffamaa kan eegame ta’uu;',
      'Murtiin kenname ulaagaa barreessa murtii kan eege ta’uu yookiin galmeen sababa biroon kan cufame yoo ta’e sababa gahaa seeraan deggarame ta’uu yookiin bu’aan araaraa akkaataa seerri Deemsa Falmii Hariiroo Hawaasaa ajajuun galmeeffamuu,',
      'Murtiin Kenname haqa kan mirkaneesse ta’uu;',
    ],
    laws: [
      'SDFHH (52/1965) Kwt 94–110 & 241',
      'Seera Maatii MNO (69/1995 & 83/1996 B.A.) Kwt 77–83, 102, 198; Heera RDFI Kwt 36',
      'SDFHH (52/1965) Kwt 244–245',
      'SDFHH (52/1965) Kwt 246–248',
      'SDFHH (52/1965) Kwt 249–271',
      'SDFHH (52/1965) Kwt 197–199; Heera MNO Kwt 5',
      'SDFHH (52/1965) Kwt 180–183 & 277; Seera Maatii MNO Kwt 82–83',
      'Seera Maatii MNO Kwt 62 & 90–113; Heera RDFI Kwt 35(7), 36(2)',
    ],
    focusPrompt:
      'Focus: FAMILY (dhimma maatii) file — summons, reconciliation (araara) attempts & counseling, timely orders on children & marital property, preliminary objections, issues, evidence, judgment form, and fairness under the Oromia Family Code & Civil Procedure Code.',
  },
  'HH-II': {
    key: 'HH-II',
    title: '3. Uunkaa Hariiroo Hawaasaa - Falmii Ol’iyyannoo dhiyeessisu (Uunkaa HH-II)',
    criteria: [
      WD,
      'Ijoon dubbii yookiin seera sirnaan qabamuu;',
      AJ,
      BE,
      AR,
      'Murtiin kenname ulaagaa barreessa murtii kan eege ta’uu, galmeen sababa biroon kan cufame yoo ta’e sababa gahaa seeraan deggarame ta’uu; (hir’ina yookiin dogoggora seeraa yookiin ijoo dubbii, walumatti hir’ina murtiin Mana Murtii jalaa qabu sirreessuu isaa)',
      'Dhimmi Qajeelfamaan bu’uura Seera Deemsa Falmii Hariiroo Hawaasaa keewwata 341(1) yookiin 343(1)tiin mana murtii jalaatti gadi debii’e bu’uura tumamee kanaatiin ta’uu isaa,',
      SL,
    ],
    laws: [
      'SDFHH (52/1965) Kwt 94–110 & 338',
      'SDFHH (52/1965) Kwt 327 & 339–340',
      'SDFHH (52/1965) Kwt 340–344',
      'SDFHH (52/1965) Kwt 197–199',
      'SDFHH (52/1965) Kwt 277–278',
      'SDFHH (52/1965) Kwt 182 & 344–348',
      'SDFHH (52/1965) Kwt 341(1) & 343(1)',
      'Heera MNO Kwt 5',
    ],
    focusPrompt:
      'Focus: CIVIL APPEAL ALLOWED (Ol’iyyannoo dhiyeessisu) — appeal procedure, correction of lower court legal/factual errors, remand orders under Civil Procedure Code Art. 341(1)/343(1), judgment quality, and orthography.',
  },
  'HH-III': {
    key: 'HH-III',
    title: '4. Uunkaa Hariiroo Hawaasaa - Falmii Ol’iyyannoo hin dhiyeessifne (Uunkaa HH-III)',
    criteria: [BE, CM, SO],
    laws: [
      'SDFHH (52/1965) Kwt 197–199 & 337',
      'SDFHH (52/1965) Kwt 337 & 182',
      'Heera MNO Kwt 5',
    ],
    focusPrompt:
      'Focus: CIVIL APPEAL DISMISSED AT SCREENING (Ol’iyyannoo hin dhiyeessifne) — adjournment justification, legal sufficiency of upholding lower court judgment, and Afaan Oromoo orthography.',
  },
  'HH-IV': {
    key: 'HH-IV',
    title: '5. Uunkaa Hariiroo Hawaasaa — Dhimma Raawwii (Uunkaa HH-IV)',
    criteria: [
      'Waamichi adeemsa seeraa eege taasifamuu, dandeettii raawwachuu qabaachuu, fedhii raawwachuu qabaachuu fi dhabuu murtiin Abbaa idaa adda baasuu,',
      'Mormiiwwan raawwii irratti dhiyaatan sirnaan keessummeessuu fi akkaataa seeraan tumameen furmaata itti kennuu,',
      'Adeemsi caalbaasii akkaataa seeraan tumameen hojii irra ooluu isaa,',
      'Beellamni kennamu sababa gahaan kan deggaramee fi daangaa yeroo jiru keessatti ta’uu (sababa gahaan daangaa yeroo jiru ala kan bahe ta’uu), Seer-lugni afaanii fi sirni barreeffamaa kan eegame ta’uu;',
      'Ajajni murtii murtaa’e raawwachiisuuf rogummaa qabu dugugamee kennamuu isaa; galmeen raawwii cufamuun dura raawwiin akkaataa murtii kennameen dugugamee raawwatamuu isaa adda baafachuu,',
    ],
    laws: [
      'SDFHH (52/1965) Kwt 386–391',
      'SDFHH (52/1965) Kwt 407, 418–421',
      'SDFHH (52/1965) Kwt 422–439',
      'SDFHH (52/1965) Kwt 197–199; Heera MNO Kwt 5',
      'SDFHH (52/1965) Kwt 378, 392–394 & 440–449',
    ],
    focusPrompt:
      'Focus: CIVIL EXECUTION (Dhimma Raawwii) — summons to judgment debtor, ability/willingness assessment, execution objections, auction (caalbaasii) legality, execution orders, and complete execution before closure.',
  },
  'Y-I': {
    key: 'Y-I',
    title: '6. Uunkaa Yakka Falmii Duraa (Uunkaa Y-I)',
    criteria: [
      'Waamichi adeemsa seeraa eege taasifamuu; eenyummaan himatamaa, jechi amantaa fi waakkii isaa sirnaan galmaa’uu, himatamaan dandeettii abukaattoo dhuunfaan falmachuu qabaachuu fi dhiisuun addaan baafamuu;',
      'Mormii sadarkaa duraa sirnaan galmaa’ee jal-murtiin seera irratti hundaa’e haala ifa ta’een kennamuu,',
      'Mirgi wabii sababa gahaan hayyamamuu yookiin dhorkamuu;',
      'Jechi ragaa A/Alangaa fi ragaa ittisaa sirnaan galmaa’uu (sababa gahaan kan hin dhaga’amne ta’uu); ajajni ijoo dubbii walin rogummaa qabu hundi bakka tokkotti dugugamee kennamuu isaa,',
      'Beellamni kennamu sababa gahaan kan deggaramee fi daangaa yeroo jiru keessatti ta’uu (sababa gahaan daangaa yeroo jiru ala kan bahe ta’uu); seer-lugni afaanii fi sirni barreeffamaa kan eegame ta’uu;',
      'Murtiin kenname ulaagaa barreessa murtii kan eege ta’uu yookiin galmeen sababa biroon kan cufame yoo ta’e sababa gahaa seeraan deggarame ta’uu; murtiin adabbii kenname akkaataa Seera yakkaa fi qajeelfama adabbii kan hordofe ta’uu,',
      'Murtiin Kenname haqa kan mirkaneesse ta’uu',
    ],
    laws: [
      'SDFY (185/1961) Kwt 123–127 & 132–134; Heera RDFI Kwt 20(5)',
      'SDFY (185/1961) Kwt 130–131',
      'Heera RDFI Kwt 19(6); SDFY (185/1961) Kwt 63–79',
      'SDFY (185/1961) Kwt 136–147',
      'SDFY (185/1961) Kwt 94; Heera MNO Kwt 5',
      'SDFY (185/1961) Kwt 149; Seera Yakkaa (414/2004 / 1996 B.A.) Kwt 82–90; Qajeelfama Adabbii MMWF',
      'Heera RDFI Kwt 20 & 37; Seera Yakkaa Lakk. 414/2004 (1996 B.A.)',
    ],
    focusPrompt:
      'Focus: CRIMINAL FIRST-INSTANCE (Yakka Falmii Duraa) — summons, accused identity, plea recording, right to defense counsel, preliminary objection, bail decision, prosecution/defence witness recording, adjournments, judgment standards, sentencing under Criminal Code & Sentencing Guideline.',
  },
  'Y-II': {
    key: 'Y-II',
    title: '7. Uunkaa Yakka (Falmii Ol’iyyannoo dhiyeessisu) - (Uunkaa Y-II)',
    criteria: [
      'Ijoon dubbii sirnaan qabamuu;',
      'Waamichi taasifamu adeemsa seeraan taa’e hordofuu,',
      AJ,
      BE,
      'Murtiin kenname ulaagaa barreessa murtii kan eege ta’uu yookiin galmeen sababa biroon kan cufame yoo ta’e sababa gahaa seeraan deggarame ta’uu; (hir’ina yookiin dogoggora seeraa yookiin ijoo dubbii, walumatti hir’ina murtiin Mana Murtii jalaa qabu sirreessuu isaa)',
      'Dhimmi Qajeelfamaan bu’uura Seera Deemsa Falmii Yakkaatiin mana murtii jalaatti gadi debi’e bu’uura seeraatiin ta’uu isaa,',
      SL,
    ],
    laws: [
      'SDFY (185/1961) Kwt 185–192',
      'SDFY (185/1961) Kwt 192–193',
      'SDFY (185/1961) Kwt 193–195',
      'SDFY (185/1961) Kwt 94',
      'SDFY (185/1961) Kwt 149 & 195; Qajeelfama Adabbii MMWF',
      'SDFY (185/1961) Kwt 195(2)',
      'Heera MNO Kwt 5',
    ],
    focusPrompt:
      'Focus: CRIMINAL APPEAL ALLOWED (Yakka Ol’iyyannoo dhiyeessisu) — issue framing, summons, orders, remand under Criminal Procedure Code, judgment structure, and error correction.',
  },
  'Y-III': {
    key: 'Y-III',
    title: '8. Uunkaa Yakka - Falmii Ol’iyyannoo hin dhiyeessifne (Uunkaa Y-III)',
    criteria: [BE, CM, SO],
    laws: [
      'SDFY (185/1961) Kwt 94 & 195',
      'SDFY (185/1961) Kwt 195(2)(a) & Seera Yakkaa 414/2004',
      'Heera MNO Kwt 5',
    ],
    focusPrompt:
      'Focus: CRIMINAL APPEAL DISMISSED AT SCREENING (Yakka Ol’iyyannoo hin dhiyeessifne) — adjournment justification, legal sufficiency of upholding lower criminal court judgment, and Afaan Oromoo orthography.',
  },
  'IJ-I': {
    key: 'IJ-I',
    title: '9. Uunkaa Dhimma Ijibbaataa - Qorannoo Boodaa (Uunkaa IJ-I)',
    criteria: [
      'Waamichi taasifamu adeemsa seeraan taa’e hordofuu,',
      BE,
      'Murtiin kenname ulaagaa barreessa murtii kan eege ta’uu, galmeen sababa biroon kan cufame yoo ta’e sababa gahaa seeraan deggarame ta’uu;',
      'Dogoggorri seeraa isa bu’uura murtii jalaa irratti uumame sirnaan fi gadi fageenyaan xiinxalamuun hiikoon seeraa kennamee kaayyoo seerichi tumameef kan milkeesse ta’uu yookiin dhama qabeessa ta’ee fi murtiin kenname sirna seeraa dabe sirreessuu keessatti gahumsi qabu,',
      SL,
    ],
    laws: [
      'SDFHH (52/1965) / SDFY (185/1961)',
      'SDFHH Kwt 197–199 / SDFY Kwt 94',
      'SDFHH Kwt 182 / SDFY Kwt 149',
      'Heera RDFI Kwt 80(3); Labsii Manneen Murtii Fed. 1234/2021 (2013 B.A.) Kwt 10; Labsii MMWO 216/2011 B.A.',
      'Heera MNO Kwt 5',
    ],
    focusPrompt:
      'Focus: CASSATION FULL REVIEW (Ijibbaata Qorannoo Boodaa) — service of summons, adjournment justification, fundamental error of law analysis, purposive statutory interpretation, and judgment drafting.',
  },
  'IJ-II': {
    key: 'IJ-II',
    title: '10. Uunkaa Ijibbaata – Qorannoo Duraa (kan ni dhiheessisa jedhame) (Uunkaa IJ-II)',
    criteria: [
      BE,
      'Ijoon dubbii murtii dhumaa argate irratti qabamu dogoggorri bu’uura seeraa jiraachuu sirnaan kan ibse ta’uu',
      SO,
    ],
    laws: [
      'SDFHH Kwt 197–199 / SDFY Kwt 94',
      'Heera RDFI Kwt 80(3); Labsii 1234/2021 (2013 B.A.) & Labsii MMWO 216/2011 B.A.',
      'Heera MNO Kwt 5',
    ],
    focusPrompt:
      'Focus: CASSATION SCREENING ADMITTED (Ijibbaata Qorannoo Duraa — kan ni dhiheessisa jedhame) — clear identification of fundamental error of law in final judgment.',
  },
  'IJ-III': {
    key: 'IJ-III',
    title: '11. Uunkaa Ijibbaata – Qorannoo Duraa (kan cime) (Uunkaa IJ-III)',
    criteria: [
      BE,
      'Murtiin (ajajni) kenname cimuun isaa sababni gahaan murtichi dogoggora bu’uura seeraa qaba jechisiisu kan hin qabne ta’uu fi seera rogummaa qabuun kan deggarame fi sirnaan kan xiinxalame ta’uu,',
      SO,
    ],
    laws: [
      'SDFHH Kwt 197–199 / SDFY Kwt 94',
      'Heera RDFI Kwt 80(3); Labsii 1234/2021 (2013 B.A.) & Labsii MMWO 216/2011 B.A.',
      'Heera MNO Kwt 5',
    ],
    focusPrompt:
      'Focus: CASSATION SCREENING REJECTED / UPHELD (Ijibbaata Qorannoo Duraa — kan cime) — reasoned finding showing absence of fundamental error of law.',
  },
  'OF-I': {
    key: 'OF-I',
    title: '12. Uunkaa Ofisaraa (Uunkaa OF-I)',
    criteria: [
      'Galmeen ulaagaa guutee banamuu isaa (kaffaltii Abbaa Seerummaa fi qalaaxa taarifaan kaffalamuu fi koppiin nagahee galmee keessa jiraachuu, ulaagaa teekinikaa);',
      'Galmeen banamee hanga gaafa murtiitti (sababa biroon cufamutti) sirnaan bulfamuu isaa (qabiinsa galmichaa, odeeffannoo guutame, bulchiinsa ciraa fi qarshii imaanaa; mallattoo fi maqaa abbaa seeraa qabaachuu, fuulli sirnaan galmaa’uu isaa mirkaneessuu);',
      'Galmeen banamee hanga gaafa murtiitti (sababa biroon cufamutti) sirnaan daataa beezii galuu isaa;',
      'Ol’iyyannoo sirnaan qophaa’ee kennamuu isaa;',
      'Ajajni hojii dhaddachaa walin rogummaa qabu barreeffamuu isaa,',
      'Beellamni kennamu sababa gahaan kan deggaramee fi daangaa yeroo jiru keessatti ta’uu (sababa gahaan daangaa yeroo jiru ala kan bahe ta’uu),',
      'Seer-luga afaan Oromoo fi sirna barreeffamaa kan eegame ta’uu,',
    ],
    laws: [
      'SDFHH (52/1965) Kwt 215–221 & Taarifa Kaffaltii Abbaa Seerummaa',
      'Qajeelfama Bulchiinsa Galmee Manneen Murtii Oromiyaa',
      'Qajeelfama Daataa Beezii Manneen Murtii Oromiyaa',
      'SDFHH Kwt 323–330 / SDFY Kwt 187',
      'Qajeelfama Hojii Dhaddachaa MNO',
      'SDFHH Kwt 197–199 / SDFY Kwt 94',
      'Heera MNO Kwt 5',
    ],
    focusPrompt: OFI_FOCUS_PROMPT,
  },
};

export const CASE_CATEGORY_LABELS: Record<CaseCategory, string> = {
  civil: 'Hariiroo Hawaasaa',
  family: 'Maatii',
  criminal: 'Yakkaa',
  execution: 'Raawwii',
  cassation: 'Ijibbaata',
  office: 'Ofisara Seeraa',
};

export const COURT_LEVEL_LABELS: Record<CourtLevel, string> = {
  district: 'Mana Murtii Aanaa',
  appeal: 'Ol’iyyannoo',
  cassation: 'Ijibbaata',
  execution: 'Raawwii Murtii',
  office: 'Ofisaraa',
};

export function getAllowedFormsForCategoryAndLevel(
  category: CaseCategory | '',
  level: CourtLevel
): AuditFormKey[] {
  if (!category) {
    return (Object.keys(AUDIT_FORMS_QAJEELFAMA_14) as AuditFormKey[]).filter((k) => k !== 'OF-I');
  }
  if (level === 'district') {
    if (category === 'civil') return ['HH-I'];
    if (category === 'family') return ['M-I'];
    if (category === 'criminal') return ['Y-I'];
    return [];
  }
  if (level === 'appeal') {
    if (category === 'civil') return ['HH-II', 'HH-III'];
    if (category === 'criminal') return ['Y-II', 'Y-III'];
    return [];
  }
  if (level === 'cassation' && category === 'cassation') return ['IJ-I', 'IJ-II', 'IJ-III'];
  if (level === 'execution' && category === 'execution') return ['HH-IV'];
  if (level === 'office' && category === 'office') return ['OF-I'];
  return [];
}

export function inferCourtLevelForForm(key: AuditFormKey): CourtLevel {
  if (key === 'HH-IV') return 'execution';
  if (key === 'OF-I') return 'office';
  if (key.startsWith('IJ-')) return 'cassation';
  if (key === 'HH-II' || key === 'HH-III' || key === 'Y-II' || key === 'Y-III') return 'appeal';
  return 'district';
}

export function inferCategoryForForm(key: AuditFormKey): CaseCategory {
  if (key.startsWith('Y-')) return 'criminal';
  if (key === 'M-I') return 'family';
  if (key === 'HH-IV') return 'execution';
  if (key.startsWith('IJ-')) return 'cassation';
  if (key === 'OF-I') return 'office';
  return 'civil';
}

export const AUDIT_QUALITY_LEVELS: ReadonlyArray<{ min: number; label: string; tone: 'good' | 'mid' | 'bad' }> = [
  { min: 90, label: 'Daran ol’aanaa', tone: 'good' },
  { min: 80, label: 'Ol’aanaa', tone: 'good' },
  { min: 60, label: 'Giddu-galeessa', tone: 'mid' },
  { min: 50, label: 'Gad-aanaa', tone: 'bad' },
  { min: 0, label: 'Daran Gad-aanaa', tone: 'bad' },
];

export function getAuditQualityLevel(pct: number): { label: string; tone: 'good' | 'mid' | 'bad' } {
  const match = AUDIT_QUALITY_LEVELS.find((lvl) => pct >= lvl.min) || AUDIT_QUALITY_LEVELS[AUDIT_QUALITY_LEVELS.length - 1];
  return { label: match.label, tone: match.tone };
}

export interface AuditCriterionEvaluation {
  i: number;
  score: number | null;
  status: 'scored' | 'not_applicable' | 'no_evidence' | 'offline_candidate';
  reason: string;
  evidence: string;
  law: string;
  pages: number[];
  evidenceVerified?: boolean;
  pageReferenceNote?: string;
}

export interface ProviderEvaluationEntry {
  providerLabel: string;
  model: string;
  eval: AuditCriterionEvaluation;
}

export interface PageTextEntry {
  pageNumber: number;
  text: string;
  quotes?: string[];
}

export function parseStructuredPagesFromText(text: string): PageTextEntry[] {
  const source = String(text || '').trim();
  if (!source) return [];

  const markerRegex = /(?:^|\n)(?:\[Page\s+(\d+)\]|===\s*F\.(\d+)(?:\s*\([^)]*\))?\s*===)\s*\n?/gi;
  const matches = [...source.matchAll(markerRegex)];
  if (!matches.length) return [];

  const pageMap = new Map<number, string[]>();
  for (let i = 0; i < matches.length; i += 1) {
    const m = matches[i];
    const pageNum = Number(m[1] || m[2]);
    if (!Number.isInteger(pageNum) || pageNum <= 0) continue;
    const bodyStart = (m.index ?? 0) + m[0].length;
    const bodyEnd = i + 1 < matches.length ? (matches[i + 1].index ?? source.length) : source.length;
    const body = source.slice(bodyStart, bodyEnd).trim();
    if (!body) continue;
    const bucket = pageMap.get(pageNum) || [];
    bucket.push(body);
    pageMap.set(pageNum, bucket);
  }

  return Array.from(pageMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([pageNumber, chunks]) => ({
      pageNumber,
      text: chunks.join('\n\n'),
    }));
}

export function normalizeEvidenceText(value: string): string {
  return String(value || '')
    .normalize('NFC')
    .toLocaleLowerCase('om')
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function verifyAuditEvidenceAgainstSource(
  evalItem: AuditCriterionEvaluation,
  caseText: string,
  pages: PageTextEntry[] = []
): AuditCriterionEvaluation {
  if (
    !evalItem ||
    evalItem.status === 'no_evidence' ||
    evalItem.status === 'not_applicable' ||
    evalItem.status === 'offline_candidate'
  ) {
    return {
      ...evalItem,
      score: null,
      evidence: evalItem.status === 'offline_candidate' ? evalItem.evidence || '' : '',
      pages: evalItem.status === 'offline_candidate' ? evalItem.pages || [] : [],
    };
  }

  const quote = String(evalItem.evidence || '').trim();
  if (quote.length < 6) {
    return {
      ...evalItem,
      status: 'no_evidence',
      score: null,
      evidence: '',
      pages: [],
      evidenceVerified: false,
      reason: `${evalItem.reason || ''} Ragaan jecha-jechaan dhiyaate hin jiru; kanaaf qabxiin hin mirkanoofne.`.trim(),
    };
  }

  const normalizedQuote = normalizeEvidenceText(quote);
  const pageMap = new Map<number, { raw: string; quotes: string[] }>();
  for (const p of pages) {
    pageMap.set(Number(p.pageNumber), {
      raw: p.text || '',
      quotes: p.quotes || [],
    });
  }

  const requestedPages = Array.isArray(evalItem.pages)
    ? evalItem.pages.map(Number).filter((n) => Number.isInteger(n) && n > 0)
    : [];
  const matches: number[] = [];

  for (const [num, src] of pageMap.entries()) {
    if (requestedPages.length && !requestedPages.includes(num)) continue;
    const rawNorm = normalizeEvidenceText(src.raw);
    const quoteNorms = (src.quotes || []).map(normalizeEvidenceText);
    if (
      (rawNorm && rawNorm.includes(normalizedQuote)) ||
      quoteNorms.some((x) => x && (x.includes(normalizedQuote) || normalizedQuote.includes(x)))
    ) {
      matches.push(num);
    }
  }

  const normalizedSource = normalizeEvidenceText(caseText);
  const textOnlyVerified = pageMap.size === 0 && normalizedSource.includes(normalizedQuote);

  // Relaxed token-window check if punctuation differed slightly in OCR/PDF text
  let fuzzyVerified = false;
  if (!matches.length && !textOnlyVerified && normalizedQuote.length >= 12) {
    const tokens = normalizedQuote.split(' ').filter((w) => w.length >= 3);
    if (tokens.length >= 3) {
      const hitCount = tokens.filter((t) => normalizedSource.includes(t)).length;
      if (hitCount / tokens.length >= 0.85) {
        fuzzyVerified = true;
      }
    }
  }

  if (matches.length > 0) {
    return {
      ...evalItem,
      pages: matches.sort((a, b) => a - b),
      evidenceVerified: true,
    };
  }

  if (textOnlyVerified || fuzzyVerified) {
    return {
      ...evalItem,
      pages: requestedPages,
      evidenceVerified: true,
      pageReferenceNote: pageMap.size === 0 ? 'Ragaan barruu galmee irratti mirkanaa’e.' : undefined,
    };
  }

  return {
    ...evalItem,
    status: 'no_evidence',
    score: null,
    evidence: '',
    pages: [],
    evidenceVerified: false,
    reason: `${evalItem.reason || ''} Ciroon ragaa dhiyaate barruu galmee irratti jecha-jechaan hin mirkanoofne; qabxiin isaa hin fudhatamne.`.trim(),
  };
}

export function medianScore(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  return Math.max(1, Math.min(5, Math.floor(med)));
}

export function buildEvidenceBalancedSummary(
  criteria: string[],
  scores: number[],
  evidenceRows: Record<number, ProviderEvaluationEntry[]>
): { strengths: string; weaknesses: string; unverified: string } {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const unverified: string[] = [];

  criteria.forEach((criterion, i) => {
    const sc = scores[i] ?? 0;
    if (sc === -1) return;
    if (sc === 0) {
      unverified.push(
        `Ulaagaa #${i + 1}: ${criterion} — ragaan gahaan galmee dhiyaate keessatti hin argamne; kun hanqina mirkanaa’e jechuu miti.`
      );
      return;
    }

    const entries = (evidenceRows[i] || [])
      .map((x) => x.eval)
      .filter((e) => e && e.status === 'scored' && String(e.evidence || '').trim());

    if (!entries.length) {
      if (sc >= 4) {
        unverified.push(
          `Ulaagaa #${i + 1}: ${criterion} — qabxiin ragaa jecha-jechaan mirkanaa’e hin deeggaramne; paanaaliin haa mirkaneessu.`
        );
      } else {
        unverified.push(
          `Ulaagaa #${i + 1}: ${criterion} — hanqinni qabxii keessatti mul’ate ragaa jecha-jechaan hin mirkanoofne; murtii dura irra deebi’amee haa ilaalamu.`
        );
      }
      return;
    }

    const e = entries[0];
    const pagesNote =
      Array.isArray(e.pages) && e.pages.length
        ? `Fuula: ${e.pages.join(', ')}.`
        : 'Fuula addaa hin mirkanoofne.';
    const line = `Ulaagaa #${i + 1} (${sc}/5): ${e.reason || criterion} Ragaa: «${e.evidence}» ${pagesNote}`;
    if (sc >= 4) {
      strengths.push(line);
    } else {
      weaknesses.push(line);
    }
  });

  return {
    strengths: strengths.length
      ? strengths.join('\n\n')
      : 'Cimina ragaa galmee irratti mirkanaa’e hin argamne.',
    weaknesses: weaknesses.length
      ? weaknesses.join('\n\n')
      : 'Hanqinni ragaa galmee irratti deeggarame hin mirkanaa’in.',
    unverified: unverified.length
      ? `MIRKANA’EESSUU HIN DANDA’AMNE (hanqina mirkanaa’e miti):\n${unverified.join('\n')}`
      : '',
  };
}

export function buildLegalBasisSummary(
  criteria: string[],
  evidenceRows: Record<number, ProviderEvaluationEntry[]>
): string {
  const sections: string[] = [];
  criteria.forEach((criterion, i) => {
    const entries = (evidenceRows[i] || [])
      .map((x) => ({
        law: String(x.eval?.law || '').trim(),
        status: x.eval?.status || '',
      }))
      .filter((x) => x.law && x.status !== 'not_applicable');
    const unique = [...new Set(entries.map((x) => x.law))];
    if (unique.length) {
      sections.push(
        `Ulaagaa #${i + 1}: ${criterion}\n${unique
          .map((law) => `Bu’uura seeraa / rogummaa: ${law}`)
          .join('\n')}`
      );
    }
  });

  return sections.length
    ? sections.join('\n\n')
    : 'Madda seeraa gahaa fi rogummaa isaa mirkaneessu hin argamne. Keewwata ykn seera hin tilmaamin; madda seeraa jalqabaa irraa mirkaneessi.';
}

export interface AuditFormSavedState {
  scores: number[];
  strengths: string;
  weaknesses: string;
  recs?: string;
  legalBases: string;
  evidences?: Record<number, ProviderEvaluationEntry[]>;
}

export interface AuditRegistryRecord {
  id: string;
  caseKey: string;
  lakk: string;
  dh: string;
  gosa: string;
  caseCategory: CaseCategory;
  courtLevel: CourtLevel;
  koodii: string;
  auditDate?: string;
  form: AuditFormKey;
  formKey: AuditFormKey;
  title: string;
  scores: number[];
  sum: number;
  max: number;
  pct: number;
  level: string;
  cim: string;
  hanq: string;
  recs?: string;
  legalBases: string;
  panels: [string, string, string];
  evidences: Record<number, ProviderEvaluationEntry[]>;
  allForms?: Partial<Record<AuditFormKey, AuditFormSavedState>>;
  sourceFiles: string[];
  savedAt: string;
}

export const ODIITII_REGISTRY_STORAGE_KEY = 'odiitiReg';
const LEGACY_STORAGE_KEYS = ['odiitii_doobbaa_reg_v2', 'odiitii_standalone_reg_v1'] as const;

export function normalizeCaseIdentity(value: string): string {
  return String(value || '')
    .trim()
    .toLocaleLowerCase('om')
    .replace(/\s+/g, ' ');
}

export function todayAuditIsoDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function cleanAuditTextWhitespace(raw: string): string {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function detectRelevantLaws(formKey: AuditFormKey, text: string): string[] {
  const lower = String(text || '').toLocaleLowerCase('om');
  const list = [
    'Qajeelfama Odiitii Galmee Murtiin Booda Lakk. 14/2013 (Keew. 7–8, 10(3), 10(6), 10(7))',
  ];

  if (/^Y-/.test(formKey)) {
    list.push(
      'Seera Yakkaa RDFI Lakk. 414/2004 (1996 B.A.)',
      'Seera Deemsa Falmii Yakkaa (SDFY 185/1961)',
      'Qajeelfama Adabbii MMWF',
      'Heera RDFI Kwt 19–20'
    );
  } else {
    list.push('Seera Deemsa Falmii Hariiroo Hawaasaa (SDFHH 52/1965)');
  }

  if (/\blafa\b|baadiyyaa|qonnaa|130\/1999|151\/2005|248\/2015|1324\/2016|1324\/2024/.test(lower)) {
    list.push(
      'Labsii Lafa Baadiyyaa MNO Lakk. 248/2023 (2015 B.A. — Labsii 130/1999 haqe; dhimma duraaf yeroo gochaa mirkaneessi)',
      'Labsii Lafa Baadiyyaa Federaalaa Lakk. 1324/2024 (2016 B.A. — Labsii 456/2005 haqe)'
    );
  }

  if (formKey === 'M-I' || /hiikkaa|gaa'?e?la|qallaba|ijoollee|qabeenya waliinii/.test(lower)) {
    list.push('Seera Maatii MNO (Labsii 69/1995 & 83/1996 B.A. Kwt 62, 77–83, 90)');
  }

  if (/dhaala|dhaaltota/.test(lower)) {
    list.push('Seera Dhaalaa — Seera Hariiroo Hawaasaa (165/1960) Kwt 826–1125');
  }

  if (/waliigaltee|liqii|\bidaa\b|kiraa|beenyaa/.test(lower)) {
    list.push('Seera Hariiroo Hawaasaa (165/1960) Kwt 1675–2161');
  }

  if (/mana murtii aadaa|jaarsummaa|araara/.test(lower)) {
    list.push('Labsii Mana Murtii Aadaa MNO 240/2013 B.A. & SDFHH Kwt 277');
  }

  if (/^IJ-/.test(formKey) || /ijibbaata|dogoggora bu'uura seeraa|dogoggora bu’uura seeraa/.test(lower)) {
    list.push('Heera RDFI Kwt 80(3), Labsii MMWO 216/2011 B.A. & Labsii Manneen Murtii Fed. 1234/2021 (2013 B.A.) Kwt 10');
  }

  return Array.from(new Set(list));
}

const OFFLINE_CRITERION_KW_GROUPS: Array<[RegExp, string[]]> = [
  [/mormii.*sadarkaa duraa|mormiiwwan raawwii/i, ['mormii', 'sadarkaa duraa', 'jal-murtii', 'dandeettii']],
  [/wabii/i, ['wabii', 'mirgi wabii', 'qarshii', 'wabiin']],
  [/araara|gorsaa|hiikkaa/i, ['araara', 'araarri', 'gorsa', 'jaarsummaa', 'hiikkaa', 'ijoollee', 'qabeenya']],
  [/caalbaasii/i, ['caalbaasii', 'gurgurtaa']],
  [/341|343|gadi debi/i, ['341', '343', 'gadi deeb', 'gadi debi']],
  [
    /waamich|eenyummaa|amantaa|waakkii|abukaattoo|falmii afaanii|banamuu/i,
    ['waamich', 'nagahee', 'poolis', 'eenyummaa', 'amantaa', 'waakkii', 'abukaattoo', 'kaffaltii', 'banam'],
  ],
  [
    /daataa beezii|bulfamuu|ciraa|imaanaa|ol’iyyannoo sirnaan|ajajni hojii dhaddachaa/i,
    ['daataa', 'ciraa', 'imaanaa', 'mallattoo', "ol'iyyannoo", 'ol’iyyannoo', 'dhaddacha'],
  ],
  [/ijoo dubbii|ragaa|jecha ragaa/i, ['ijoo', 'ragaa', 'abbaa alangaa', 'ittisaa', 'ajaja', 'fuudham']],
  [/beellam|yeroo/i, ['beellam', 'guyyaa', 'yeroo', 'daangaa']],
  [/dogoggor|cimuun/i, ['dogoggor', 'cime', 'cimuun', 'diigam', 'fooya']],
  [
    /murtii|adabbii|barreessa|cufame|raawwii/i,
    ['murtii', 'murtaa', 'adabbii', 'qajeelfama', 'hidhaa', 'keewwata', 'seera', 'cufam', 'raawwat'],
  ],
  [/seer-lug|afaan|haqa/i, ['seer-lug', 'afaan oromoo', 'barreeffam', 'haqa', 'xiinxal']],
];

export interface OfflineEvidenceScanResult {
  matchedCriteriaCount: number;
  totalCriteriaCount: number;
  evidences: Record<number, ProviderEvaluationEntry[]>;
  detectedLaws: string[];
}

/**
 * 100% browser-local evidence locator ported from the reviewed Qajeelfama 14/2013 audit tool.
 * Extracts candidate verbatim sentences & statutory references for panel verification — NEVER fabricates 1–5 scores.
 */
export function runOfflineEvidenceScan(
  formKey: AuditFormKey,
  caseText: string,
  extraLawText = ''
): OfflineEvidenceScanResult {
  const def = AUDIT_FORMS_QAJEELFAMA_14[formKey];
  const sentences = String(caseText || '')
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  const evidences: Record<number, ProviderEvaluationEntry[]> = {};
  let matchedCriteriaCount = 0;

  def.criteria.forEach((criterion, idx) => {
    const grp =
      OFFLINE_CRITERION_KW_GROUPS.find(([rx]) => rx.test(criterion)) ||
      OFFLINE_CRITERION_KW_GROUPS[OFFLINE_CRITERION_KW_GROUPS.length - 1];
    const hit = sentences.find((s) => grp[1].some((kw) => s.toLocaleLowerCase('om').includes(kw))) || '';
    if (hit) matchedCriteriaCount++;

    const pageMatches: number[] = [];
    const pageRegex = /(?:=== F\.|f\.|fuula)\s*(\d+)/gi;
    let pm: RegExpExecArray | null;
    while ((pm = pageRegex.exec(hit)) !== null) {
      const p = Number(pm[1]);
      if (Number.isInteger(p) && p > 0 && !pageMatches.includes(p)) {
        pageMatches.push(p);
      }
    }

    const baseLaw = def.laws[idx] || 'Qajeelfama 14/2013';
    const combinedLaw = extraLawText.trim() ? `${baseLaw} · ${extraLawText.trim().slice(0, 60)}` : baseLaw;

    evidences[idx] = [
      {
        providerLabel: 'Barbaacha Ragaa (Offline)',
        model: 'qajeelfama-14-rule-scan',
        eval: {
          i: idx,
          score: null,
          status: hit ? 'offline_candidate' : 'no_evidence',
          reason: hit
            ? 'Hima wal qabatu galmee keessatti argame (qabxii 1–5 paanaaliin haa mirkaneessu):'
            : 'Jechi wal qabatu ofumaan hin argamne; galmee guutuu harkaan ilaalaa.',
          evidence: hit.slice(0, 180),
          law: combinedLaw,
          pages: pageMatches,
          evidenceVerified: Boolean(hit),
        },
      },
    ];
  });

  return {
    matchedCriteriaCount,
    totalCriteriaCount: def.criteria.length,
    evidences,
    detectedLaws: detectRelevantLaws(formKey, caseText),
  };
}

function hashSeedString(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createMulberry32(seedInt: number): () => number {
  let a = seedInt >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ReproducibleSampleResult {
  totalCount: number;
  pickedCount: number;
  seed: string;
  pickedNumbers: number[];
  pickedLabels: string[];
  summaryText: string;
}

/**
 * Deterministic reproducible ≥10% sample selector (Qajeelfama 14/2013 Keew. 7–8).
 * Any second auditor given the same total/pool + seed will verify the exact same random sample.
 */
export function generateDeterministicSample(options: {
  totalCount: number;
  seed?: string;
  caseLabels?: string[];
}): ReproducibleSampleResult {
  const N = Math.max(1, Math.min(10000, Math.floor(options.totalCount)));
  const k = Math.max(1, Math.ceil(N * 0.1));
  const seed = (options.seed || '').trim() || `${todayAuditIsoDate()}-D${N}`;
  const rng = createMulberry32(hashSeedString(`${seed}::${N}`));

  const pool = Array.from({ length: N }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const pickedNumbers = pool.slice(0, k).sort((a, b) => a - b);
  const pickedLabels = pickedNumbers.map((n) => {
    const lbl = options.caseLabels?.[n - 1];
    return lbl ? `#${n} (${lbl})` : `#${n}`;
  });

  const summaryText = `Saamuda %10 (${k}/${N} · Seed: ${seed}): ${pickedLabels.join(', ')}`;
  return {
    totalCount: N,
    pickedCount: k,
    seed,
    pickedNumbers,
    pickedLabels,
    summaryText,
  };
}

export function exportSingleAuditTxtString(params: {
  formKey: AuditFormKey;
  dhaddacha: string;
  lakkGalmee: string;
  gosaDhimmaa: string;
  koodiiGalmee: string;
  auditDate: string;
  scores: number[];
  evidences: Record<number, ProviderEvaluationEntry[]>;
  strengths: string;
  weaknesses: string;
  recommendations: string;
  legalBases: string;
  panelMembers: [string, string, string];
  sum: number;
  maxPossible: number;
  pctStr: string;
  level: string;
}): string {
  const def = AUDIT_FORMS_QAJEELFAMA_14[params.formKey];
  const criterionLines = def.criteria.map((c, i) => {
    const s = params.scores[i] ?? 0;
    const scoreText = s === -1 ? 'N/A (Hin ilaallatu)' : s === 0 ? 'Hin madaalamne (0/5)' : `${s}/5`;
    const ev = params.evidences[i]?.[0]?.eval;
    const law = ev?.law || def.laws[i] || '-';
    const reason = ev?.reason || '-';
    const evidenceLine = ev?.evidence ? `\n   Ragaa: «${ev.evidence}»` : '';
    return `${i + 1}) ${c}\n   Qabxii: ${scoreText} | Seera: ${law}\n   Sababa: ${reason}${evidenceLine}`;
  });

  return [
    'MANA MURTII AANAA DOOBBAA — ODIITII GALMEE MURTIIN BOODA (QAJEELFAMA 14/2013)',
    def.title,
    `Dhaddacha: ${params.dhaddacha || '-'} | Lakk. Galmee: ${params.lakkGalmee || '-'} | Guyyaa Odiitii: ${params.auditDate || '-'}`,
    `Gosa Dhimmaa: ${params.gosaDhimmaa || '-'} | Koodii Addaa: ${params.koodiiGalmee || '-'}`,
    '------------------------------------------------------------------------',
    ...criterionLines,
    '------------------------------------------------------------------------',
    `Ida'ama Qabxii: ${params.sum} / ${params.maxPossible}`,
    `Dhibbeentaa: ${params.pctStr} | Sadarkaa Qulqullinaa (Keew. 10(7)): ${params.level}`,
    '',
    `Ciminaalee gurguddoo:\n${params.strengths || '-'}`,
    '',
    `Hanqinaalee gurguddoo:\n${params.weaknesses || '-'}`,
    '',
    `Yaada Sirreeffamaa / Tarkaanfii Fudhatamu:\n${params.recommendations || '-'}`,
    '',
    `Madda Seerota Rogummaa Qaban:\n${params.legalBases || '-'}`,
    '',
    `Miseensota Paanaalii: 1) ${params.panelMembers[0] || '____'}  2) ${params.panelMembers[1] || '____'}  3) ${params.panelMembers[2] || '____'}`,
  ].join('\n');
}

export function loadAuditRegistry(): AuditRegistryRecord[] {
  try {
    const primaryRaw = localStorage.getItem(ODIITII_REGISTRY_STORAGE_KEY);
    const parsedPrimary: AuditRegistryRecord[] = primaryRaw ? JSON.parse(primaryRaw) : [];
    const records: AuditRegistryRecord[] = Array.isArray(parsedPrimary) ? [...parsedPrimary] : [];

    // Non-destructively surface legacy standalone HTML audit entries if present
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (!legacyRaw) continue;
      try {
        const legacyArr = JSON.parse(legacyRaw);
        if (!Array.isArray(legacyArr)) continue;
        for (const row of legacyArr) {
          if (!row || typeof row !== 'object') continue;
          const fk = (AUDIT_FORMS_QAJEELFAMA_14[row.form as AuditFormKey] ? row.form : 'Y-I') as AuditFormKey;
          const lakk = String(row.lakk || '').trim();
          const dh = String(row.dhaddacha || row.dh || '').trim();
          const already = records.some(
            (r) => (r.id && r.id === row.id) || (lakk && normalizeCaseIdentity(r.lakk) === normalizeCaseIdentity(lakk) && (r.formKey || r.form) === fk)
          );
          if (already) continue;
          const sc: number[] = Array.isArray(row.scores) ? row.scores : [];
          const appCount = sc.filter((x) => x !== -1).length;
          const maxP = appCount * 5;
          const sumP = sc.reduce((a, b) => a + (b > 0 ? b : 0), 0);
          const left = sc.filter((x) => x === 0).length;
          const pct = maxP > 0 && left === 0 ? (sumP / maxP) * 100 : 0;
          records.push({
            id: String(row.id || `legacy-${legacyKey}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
            caseKey: `${lakk.toLowerCase()}|${dh.toLowerCase()}`,
            lakk: lakk || '—',
            dh: dh || '—',
            gosa: String(row.gosa || CASE_CATEGORY_LABELS[inferCategoryForForm(fk)]),
            caseCategory: inferCategoryForForm(fk),
            courtLevel: inferCourtLevelForForm(fk),
            koodii: String(row.koodii || ''),
            auditDate: String(row.guyyaa || todayAuditIsoDate()),
            form: fk,
            formKey: fk,
            title: AUDIT_FORMS_QAJEELFAMA_14[fk].title,
            scores: sc,
            sum: sumP,
            max: maxP,
            pct,
            level: maxP > 0 && left === 0 ? getAuditQualityLevel(pct).label : 'Hin xumuramne',
            cim: String(row.strengths || row.cim || ''),
            hanq: String(row.weaknesses || row.hanq || ''),
            recs: String(row.recs || ''),
            legalBases: '',
            panels: ['', '', ''],
            evidences: {},
            sourceFiles: [],
            savedAt: String(row.guyyaa || new Date().toISOString()),
          });
        }
      } catch {
        // Ignore malformed legacy entry
      }
    }
    return records;
  } catch {
    return [];
  }
}

export function saveAuditRegistry(records: AuditRegistryRecord[]): boolean {
  try {
    localStorage.setItem(ODIITII_REGISTRY_STORAGE_KEY, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

export function findDuplicateAuditRecord(
  registry: AuditRegistryRecord[],
  lakk: string,
  dh: string,
  formKey: AuditFormKey,
  ignoreRecordId?: string | null
): number {
  const caseNo = normalizeCaseIdentity(lakk);
  const division = normalizeCaseIdentity(dh);
  return registry.findIndex((record) => {
    if (ignoreRecordId && record.id === ignoreRecordId) return false;
    if ((record.formKey || record.form) !== formKey) return false;
    const oldNo = normalizeCaseIdentity(record.lakk || '');
    const oldDivision = normalizeCaseIdentity(record.dh || '');
    return Boolean(caseNo) && oldNo === caseNo && (!oldDivision || oldDivision === division);
  });
}

export function exportRegistryCsvString(registry: AuditRegistryRecord[]): string {
  const quoteCell = (v: unknown) =>
    `"${String(v ?? '')
      .replace(/^[=+@-]/, (c) => `'${c}`)
      .replace(/"/g, '""')}"`;

  const rows = [
    [
      '#',
      'Lakkoofsa_Galmee',
      'Dhaddacha',
      'Guyyaa_Odiitii',
      'Gosa_Galmee',
      'Sadarkaa',
      'Unkaa',
      'Qabxii',
      'Ol_Aanaa',
      'Dhibbeentaa',
      'Sadarkaa_Qulqullinaa',
      'Ciminaalee',
      'Hanqinaalee',
      'Yaada_Sirreeffamaa',
    ],
    ...registry.map((r, i) => [
      i + 1,
      quoteCell(r.lakk || ''),
      quoteCell(r.dh || ''),
      quoteCell(r.auditDate || (r.savedAt ? r.savedAt.slice(0, 10) : '')),
      quoteCell(CASE_CATEGORY_LABELS[r.caseCategory] || r.gosa || ''),
      quoteCell(COURT_LEVEL_LABELS[r.courtLevel || inferCourtLevelForForm(r.formKey || r.form)] || ''),
      quoteCell(r.formKey || r.form || ''),
      Number(r.sum) || 0,
      Number(r.max) || 0,
      r.scores?.some((s) => s === 0) ? 'Hin xumuramne' : `${(Number(r.pct) || 0).toFixed(1)}%`,
      quoteCell(
        r.scores?.some((s) => s === 0)
          ? 'Hin xumuramne'
          : Number(r.max) > 0
            ? getAuditQualityLevel(Number(r.pct) || 0).label
            : 'N/A'
      ),
      quoteCell((r.cim || '').replace(/\r?\n/g, ' ')),
      quoteCell((r.hanq || '').replace(/\r?\n/g, ' ')),
      quoteCell((r.recs || '').replace(/\r?\n/g, ' ')),
    ]),
  ];

  return `\ufeff${rows.map((r) => r.join(',')).join('\r\n')}`;
}
