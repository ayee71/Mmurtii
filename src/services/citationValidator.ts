import { CASSATION_PRECEDENTS_DATA, CassationPrecedent } from '../data/cassationPrecedents';
import { CASSATION_VOL_1_TO_25_DATA } from '../data/cassationVol1To25Data';
import { CASSATION_VOL_26_DATA } from '../data/cassationVol26Data';
import { BINDING_STATUTORY_INTERPRETATIONS_DB } from '../data/statutoryInterpretationsData';
import { OROMIA_CASSATION_VOL_7_TO_11 } from '../data/oromiaCassationVol7To11Index';
import { findSDFHHArticle } from '../data/sdfhhCodeDatabase';
import {
  FEDERAL_REFERENCE_INSTRUMENTS,
  findFederalInstrumentByNumber,
  findVerifiedArticleAcrossRegistry,
} from '../shared/federalReferenceDatabase';
import { Language } from '../i18n/translations';

export type CitationValidationStatus =
  | 'valid_active'
  | 'repealed_superseded'
  | 'active_precedent'
  | 'unverified_article'
  | 'unverified_statute';

export interface ValidatedCitation {
  id: string;
  rawCitation: string;
  status: CitationValidationStatus;
  statusLabel: { om: string; am: string; en: string };
  badgeEmoji: string;
  citationTitle: { om: string; am: string; en: string };
  procNumber?: string;
  articleOrSection?: string;
  explanation: { om: string; am: string; en: string };
  preamble?: { om: string; am: string; en: string };
  relevantSection?: { om: string; am: string; en: string };
  dateOfEnactment?: { ethiopian: string; gregorian: string };
  enactingAuthority?: { om: string; am: string; en: string };
  replacementRecommendation?: { om: string; am: string; en: string };
  fullTextQuery: string;
  matchedPrecedents: CassationPrecedent[];
}

export interface ProclamationDatabaseRecord {
  procNum: string;
  status: 'active' | 'repealed';
  title: { om: string; am: string; en: string };
  activeReplacement?: string;
  explanation: { om: string; am: string; en: string };
  preamble?: { om: string; am: string; en: string };
  relevantSection?: { om: string; am: string; en: string };
  dateOfEnactment?: { ethiopian: string; gregorian: string };
  enactingAuthority?: { om: string; am: string; en: string };
  keywords: string[];
}

export const PROCLAMATION_DATABASE: ProclamationDatabaseRecord[] = [
  // Active Labor Law
  {
    procNum: '1156/2019',
    status: 'active',
    title: {
      om: 'Labsii Hojjetaa fi Hojjechiisaa Lakk. 1156/2019',
      am: 'የአሰሪና ሰራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011',
      en: 'Labor Proclamation No. 1156/2019',
    },
    preamble: {
      om: 'Yada Seensa (Preamble): Mirgaa fi dirqama hojjetaa fi hojjachiisaa madaalawaa ta\'e uumuun omishtummaa guddisuu, walitti bu\'iinsa hojiirraa ummamu nagayaan furuun misooma dinagdee fi hawaasummaa Itoophiyaa ariifachiisuun barbaachisaa waan ta\'eef bahe.',
      am: 'መግቢያ፦ የአሠሪና ሠራተኛን መብትና ግዴታ በፍትሃዊነት በመወሰን፣ የሥራ ድርድርና የኢንዱስትሪ ሰላምን በማረጋገጥ የአገሪቱን ኢኮኖሚያዊ እድገት ለማፋጠን የወጣ አዋጅ።',
      en: 'Preamble: Enacted to ensure equitable rights and duties between workers and employers, foster industrial peace, encourage productivity, and accelerate economic growth in Ethiopia.',
    },
    relevantSection: {
      om: 'Keeyyattoota Murteessoo: Keeyyata 27 (Akeekkachiisa Malee Ari\'uu / Summary Dismissal), Keeyyata 39 (Kaffaltii Severance), Keeyyata 138 (Marii Waloo & Industrial Dispute).',
      am: 'ዋና ዋና ድንጋጌዎች፦ አንቀጽ 27 (ያለማስጠንቀቂያ ስራ ማቋረጥ)፣ አንቀጽ 39 (የካሳ ክፍያ)፣ አንቀጽ 138 (የህብረት ድርድር)።',
      en: 'Key Provisions: Section 27 (Summary Termination Grounds), Section 39 (Severance Entitlements), Section 138 (Collective Dispute Resolution).',
    },
    dateOfEnactment: {
      ethiopian: 'Bara 2011 B.A.',
      gregorian: 'September 2019 G.C.',
    },
    enactingAuthority: {
      om: 'Mana Marii Bakka Bu\'oota Uummata FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    explanation: {
      om: 'Labsii Hojjetaa fi Hojjechiisaa kan yeroo ammaa hojiirra jiruudha. Labsii 377/2003 bakka bu’ee jira.',
      am: 'በስራ ላይ ያለ አሁናዊ የአሰሪና ሰራተኛ ሕግ ነው። አዋጅ 377/1996ን ተክቷል።',
      en: 'Current active labor legislation governing employment, probation, and severance. Replaced Proclamation 377/2003.',
    },
    keywords: ['1156', '1156/2019', '1156/2011'],
  },
  // Repealed Labor Laws
  {
    procNum: '377/2003',
    status: 'repealed',
    title: {
      om: 'Labsii Hojjetaa fi Hojjechiisaa Moofaa Lakk. 377/2003 (HAQAMEERA)',
      am: 'የቀድሞው የአሰሪና ሰራተኛ አዋጅ ቁጥር 377/1996 (ተሽሯል)',
      en: 'Old Labor Proclamation No. 377/2003 (REPEALED)',
    },
    preamble: {
      om: 'Seensa (Preamble): Labsiin kun bara 1996 B.A. kan bahe yoo ta\'u, Labsii 1156/2011n guutummaatti haqameera.',
      am: 'መግቢያ፦ ይህ አዋጅ በ1996 ዓ.ም የወጣ ሲሆን በአዲሱ አዋጅ 1156/2011 ሙሉ በሙሉ ተሽሯል።',
      en: 'Preamble: Enacted in 2003; fully repealed and superseded by Labor Proclamation 1156/2019.',
    },
    relevantSection: {
      om: 'Keeyyattoota Moofaa: Keeyyata 27 (Haqameera - Labsii 1156 Keeyyata 27n bakka bu\'eera).',
      am: 'የቀድሞ ድንጋጌዎች፦ አንቀጽ 27 (ተሽሮ በአዲሱ አንቀጽ 27 ተክቷል)።',
      en: 'Repealed Provisions: Formerly Section 27 (Superseded by Proclamation 1156 Section 27).',
    },
    dateOfEnactment: {
      ethiopian: 'Bara 1996 B.A.',
      gregorian: 'February 2004 G.C.',
    },
    enactingAuthority: {
      om: 'Mana Marii Bakka Bu\'oota Uummata FDRE (Moofaa)',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት (የቀድሞ)',
      en: 'FDRE House of Peoples\' Representatives (Historical)',
    },
    activeReplacement: 'Labsii Lakk. 1156/2019',
    explanation: {
      om: '⚠️ LABSII HAQAMEERA! Labsiin kun Labsii Hojjetaa Lakk. 1156/2019n haqaamee bakka bu’ameera. Falmii seeraa keessatti Labsii 1156/2019 caqasuu qabdu.',
      am: '⚠️ የተሻረ አዋጅ! ይህ አዋጅ በአዋጅ ቁጥር 1156/2011 ተሽሮ ተክቷል። በክስ ማመልከቻ ላይ አዲሱን አዋጅ 1156/2011 ይጠቀሙ።',
      en: '⚠️ REPEALED LAW! Superseded by Labor Proclamation No. 1156/2019. Do not cite 377/2003 in court filings.',
    },
    keywords: ['377', '377/2003', '377/1996'],
  },
  {
    procNum: '42/1993',
    status: 'repealed',
    title: {
      om: 'Labsii Hojjetaa Lakk. 42/1993 (HAQAMEERA)',
      am: 'የቀድሞው የአሰሪና ሰራተኛ አዋጅ ቁጥር 42/1985 (ተሽሯል)',
      en: 'Labor Proclamation No. 42/1993 (REPEALED)',
    },
    preamble: {
      om: 'Seensa (Preamble): Labsiin hojjetaa moofaa bara 1985 B.A. bahe; guutummaatti haqameera.',
      am: 'መግቢያ፦ በ1985 ዓ.ም የወጣ የቀድሞ አዋጅ፤ ሙሉ በሙሉ የተሻረ።',
      en: 'Preamble: Historical 1993 labor proclamation; completely repealed.',
    },
    relevantSection: {
      om: 'Keeyyattoota Moofaa: Haqamaniiru.',
      am: 'የቀድሞ ድንጋጌዎች፦ የተሻሩ።',
      en: 'Repealed Provisions: Obsolete.',
    },
    dateOfEnactment: {
      ethiopian: 'Bara 1985 B.A.',
      gregorian: 'January 1993 G.C.',
    },
    enactingAuthority: {
      om: 'Mootummaa Ce\'umsaa Itoophiyaa',
      am: 'የኢትዮጵያ የሸግግር መንግስት',
      en: 'Transitional Government of Ethiopia',
    },
    activeReplacement: 'Labsii Lakk. 1156/2019',
    explanation: {
      om: '⚠️ LABSII HAQAMEERA! Labsii Lakk. 1156/2019n haqameera.',
      am: '⚠️ የተሻረ አዋጅ! በአዲሱ አዋጅ 1156/2011 ተሽሯል።',
      en: '⚠️ REPEALED LAW! Replaced by active Proclamation 1156/2019.',
    },
    keywords: ['42/1993', '42/1985'],
  },

  // Active Commercial Code
  {
    procNum: '1243/2021',
    status: 'active',
    title: {
      om: 'Koodii Daldalaa Haarawa Lakk. 1243/2021',
      am: 'አዲሱ የኢትዮጵያ የንግድ ሕግ አዋጅ ቁጥር 1243/2013',
      en: 'Commercial Code Proclamation No. 1243/2021',
    },
    preamble: {
      om: 'Yaada Seensa (Preamble): Koodii Daldalaa bara 1952 B.A. bahe haaromsuun, sirna daldalaa hammayyaa, waldaa aksiyoonaa, PLC, kosiina daldalaa, fi invesitimentii idil-addunyaa simachuuf bahe.',
      am: 'መግቢያ፦ የ1952 ዓ.ም የንግድ ሕግን በማሻሻል፣ ዘመናዊ የንግድ ስራዎችን፣ የሸር ኩባንያዎችንና የኢንቨስትመንት ማቀላጠፍን ለመደገፍ የወጣ አዋጅ።',
      en: 'Preamble: Modernizes the 1960 Commercial Code to facilitate corporate governance, financial technology, insolvency reorganization, and private sector growth.',
    },
    relevantSection: {
      om: 'Keeyyattoota Murteessoo: Keeyyata 210 (PLC Share Transfer), Keeyyata 520 (Corporate Governance), Keeyyata 980 (Reorganization & Insolvency).',
      am: 'ዋና ዋና ድንጋጌዎች፦ አንቀጽ 210 (የPLC ድርሻ ማስተላለፍ)፣ አንቀጽ 520 (የኩባንያዎች አስተዳደር)።',
      en: 'Key Provisions: Article 210 (PLC Share Transfers), Article 520 (Shareholder Rights), Article 980 (Bankruptcy & Financial Reorganization).',
    },
    dateOfEnactment: {
      ethiopian: 'Bara 2013 B.A.',
      gregorian: 'April 2021 G.C.',
    },
    enactingAuthority: {
      om: 'Mana Marii Bakka Bu\'oota Uummata FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    explanation: {
      om: 'Koodii Daldalaa yeroo ammaa hojiirra jiru. Koodii Daldalaa bara 1960 waldaalee daldalaa irratti haqee bakka bu’eera.',
      am: 'በስራ ላይ ያለ አዲሱ የንግድ ሕግ። የ1952 የንግድ ሕግን በማህበራት ክፍል ላይ ተክቷል።',
      en: 'Active Commercial Code governing share companies, PLCs, partnerships, and banking.',
    },
    keywords: ['1243', '1243/2021', '1243/2013'],
  },

  // Active Investment Proclamation
  {
    procNum: '1180/2020',
    status: 'active',
    title: {
      om: 'Labsii Inveestimentii Lakk. 1180/2020',
      am: 'የኢንቨስትመንት አዋጅ ቁጥር 1180/2012',
      en: 'Investment Proclamation No. 1180/2020',
    },
    explanation: {
      om: 'Labsii Inveestimentii yeroo ammaa hojiirra jiru. Labsii 769/2012 bakka bu’eera.',
      am: 'በስራ ላይ ያለ አሁናዊ የኢንቨስትመንት አዋጅ። አዋጅ 769/2004ን ተክቷል።',
      en: 'Current active investment law regulating foreign and domestic investor incentives and sectors.',
    },
    keywords: ['1180', '1180/2020', '1180/2012'],
  },
  {
    procNum: '769/2012',
    status: 'repealed',
    title: {
      om: 'Labsii Inveestimentii Moofaa Lakk. 769/2012 (HAQAMEERA)',
      am: 'የቀድሞው የኢንቨስትመንት አዋጅ ቁጥር 769/2004 (ተሽሯል)',
      en: 'Old Investment Proclamation No. 769/2012 (REPEALED)',
    },
    activeReplacement: 'Labsii Lakk. 1180/2020',
    explanation: {
      om: '⚠️ LABSII HAQAMEERA! Labsii Inveestimentii Lakk. 1180/2020n haqamee bakka bu’eera.',
      am: '⚠️ የተሻረ አዋጅ! በአዲሱ የኢንቨስትመንት አዋጅ 1180/2012 ተሽሯል።',
      en: '⚠️ REPEALED LAW! Superseded by active Investment Proclamation No. 1180/2020.',
    },
    keywords: ['769', '769/2012', '769/2004'],
  },

  // Expropriation Laws
  {
    procNum: '1161/2019',
    status: 'active',
    title: {
      om: 'Labsii Lafa Gad-Lakkisiisuu fi Beenyaa Lakk. 1161/2019',
      am: 'የመሬት ስሪት ለሕዝብ ጥቅም መለቀቅና የካሳ አዋጅ ቁጥር 1161/2011',
      en: 'Expropriation & Land Compensation Proclamation No. 1161/2019',
    },
    explanation: {
      om: 'Labsii lafa faayidaa ummataaf gad-lakkisiisuu fi beenyaa kaffaluu yeroo ammaa hojiirra jiru. Labsii 455/1997 bakka bu’eera.',
      am: 'በስራ ላይ ያለ የመሬት መለቀቅና የካሳ ክፍያ አዋጅ። አዋጅ 455/1997ን ተክቷል።',
      en: 'Active expropriation law governing land valuation, compensation, and resettlement. Replaced Proclamation 455/2005.',
    },
    keywords: ['1161', '1161/2019', '1161/2011'],
  },
  {
    procNum: '455/2005',
    status: 'repealed',
    title: {
      om: 'Labsii Lafa Gad-Lakkisiisuu Moofaa Lakk. 455/2005 (HAQAMEERA)',
      am: 'የቀድሞው የመሬት መለቀቅና ካሳ አዋጅ ቁጥር 455/1997 (ተሽሯል)',
      en: 'Old Expropriation Proclamation No. 455/2005 (REPEALED)',
    },
    activeReplacement: 'Labsii Lakk. 1161/2019',
    explanation: {
      om: '⚠️ LABSII HAQAMEERA! Labsii Lakk. 1161/2019n haqameera.',
      am: '⚠️ የተሻረ አዋጅ! በአዲሱ አዋጅ 1161/2011 ተሽሯል።',
      en: '⚠️ REPEALED LAW! Replaced by Expropriation Proclamation 1161/2019.',
    },
    keywords: ['455', '455/2005', '455/1997'],
  },

  // Active Tax Law
  {
    procNum: '979/2016',
    status: 'active',
    title: {
      om: 'Labsii Gibira Galii Lakk. 979/2016',
      am: 'የገቢ ግብር አዋጅ ቁጥር 979/2008',
      en: 'Income Tax Proclamation No. 979/2016',
    },
    explanation: {
      om: 'Labsii Gibira Galii yeroo ammaa hojiirra jiru. Labsii 286/1994 bakka bu’eera.',
      am: 'በስራ ላይ ያለ አሁናዊ የገቢ ግብር አዋጅ። አዋጅ 286/1994ን ተክቷል።',
      en: 'Current active Income Tax legislation for employment, business, and rental income.',
    },
    keywords: ['979', '979/2016', '979/2008'],
  },
  {
    procNum: '286/2002',
    status: 'repealed',
    title: {
      om: 'Labsii Gibira Galii Moofaa Lakk. 286/2002 (HAQAMEERA)',
      am: 'የቀድሞው የገቢ ግብር አዋጅ ቁጥር 286/1994 (ተሽሯል)',
      en: 'Old Income Tax Proclamation No. 286/2002 (REPEALED)',
    },
    activeReplacement: 'Labsii Lakk. 979/2016',
    explanation: {
      om: '⚠️ LABSII HAQAMEERA! Labsii Gibira Galii Lakk. 979/2016n haqameera.',
      am: '⚠️ የተሻረ አዋጅ! በአዲሱ የገቢ ግብር አዋጅ 979/2008 ተሽሯል።',
      en: '⚠️ REPEALED LAW! Replaced by active Income Tax Proclamation 979/2016.',
    },
    keywords: ['286', '286/2002', '286/1994'],
  },

  // Civil Code (Active Foundation)
  {
    procNum: '165/1960',
    status: 'active',
    title: {
      om: 'Koodii Siivilii Itoophiyaa Lakk. 165/1960',
      am: 'የኢትዮጵያ የፍትሐብሔር ሕግ (1952 ዓ.ም)',
      en: 'Civil Code of Ethiopia (Proclamation No. 165/1960)',
    },
    explanation: {
      om: 'Seera Siivilii bu’uuraa hojiirra jiru (Waliigaltee K.1675, Mirkaneessa Sanadaa K.1723, Kireeffannaa K.2896).',
      am: 'በስራ ላይ ያለ መሰረታዊ የፍትሐብሔር ሕግ (ጠቅላላ ውል፣ የጽሑፍ ውል ምዝገባ፣ የቤት ኪራይ)።',
      en: 'Active foundational private law governing contracts, immovable property formalities, torts, and obligations.',
    },
    keywords: ['165/1960', 'civil code', 'siivilii', 'ፍትሐብሔር'],
  },

  // Constitution
  {
    procNum: '1/1995',
    status: 'active',
    title: {
      om: 'Heera Mootummaa FDRE Lakk. 1/1995',
      am: 'የኢ.ፌ.ዲ.ሪ ሕገ-መንግሥት (አዋጅ ቁጥር 1/1987)',
      en: 'FDRE Constitution Proclamation No. 1/1995',
    },
    explanation: {
      om: 'Heera hundaa ol ta’ee fi mirgoota namummaa, abbaa qabeenyummaa (K.40) fi haqaa eegu.',
      am: 'የሀገሪቱ የበላይ ሕግ ሲሆን መሰረታዊ የሰብዓዊ፣ የንብረትና የዴሞክራሲ መብቶችን ያረጋግጣል።',
      en: 'Supreme law of the land guaranteeing constitutional rights, judicial independence, and property rights.',
    },
    keywords: ['1/1995', '1/1987', 'heera', 'constitution', 'ሕገ-መንግሥት'],
  },
];

// Enrich PROCLAMATION_DATABASE from authoritative FEDERAL_REFERENCE_INSTRUMENTS without duplicating existing records
for (const inst of FEDERAL_REFERENCE_INSTRUMENTS) {
  const alreadyPresent = PROCLAMATION_DATABASE.some(
    (p) => p.procNum === inst.canonicalNumber || (inst.numberEC && p.procNum === inst.numberEC)
  );
  if (alreadyPresent) continue;

  const isRepealed = inst.status === 'repealed' || inst.status === 'superseded';
  PROCLAMATION_DATABASE.push({
    procNum: inst.canonicalNumber,
    status: isRepealed ? 'repealed' : 'active',
    title: inst.title,
    activeReplacement: inst.repealedBy,
    explanation: inst.summary,
    dateOfEnactment: {
      ethiopian: `Bara ${inst.yearEC} B.A.`,
      gregorian: `${inst.yearGC} G.C.`,
    },
    enactingAuthority: inst.issuingBody,
    keywords: Array.from(
      new Set([
        inst.canonicalNumber,
        ...(inst.numberEC ? [inst.numberEC] : []),
        ...inst.aliases.filter((a) => a.includes('/')),
      ])
    ),
  });
}

function lookupAdditionalCassationRecord(fileNum: string): {
  title: { om: string; am: string; en: string };
  explanation: { om: string; am: string; en: string };
  volumeLabel: string;
} | null {
  const clean = fileNum.trim();

  const interp = BINDING_STATUTORY_INTERPRETATIONS_DB.find(
    (i) => String(i.fileNumber).replace(/^Galmee\s*Lakk\.?\s*/i, '').trim() === clean
  );
  if (interp) {
    return {
      title: {
        om: `Hiikkoo Seeraa Dirqisiisaa — Galmee Lakk. ${clean} (Jildii ${interp.volume})`,
        am: `አስገዳጅ የሕግ ትርጉም — መዝገብ ቁጥር ${clean} (ቅጽ ${interp.volume})`,
        en: `Binding Cassation Interpretation — File No. ${clean} (Vol. ${interp.volume})`,
      },
      explanation: interp.bindingInterpretationGiven,
      volumeLabel: `Jildii ${interp.volume}`,
    };
  }

  for (const cat of [...CASSATION_VOL_1_TO_25_DATA, ...CASSATION_VOL_26_DATA]) {
    const m = (cat.murtiilee || []).find((row) => String(row.lakk_galmee).trim() === clean);
    if (m) {
      const vol = m.fuula_jildii || m.guyyaa_murtii || 'Vol 1-26';
      return {
        title: {
          om: `Murtii Dhaddacha Ijibbaataa Federaalaa — Galmee Lakk. ${clean} (Jildii ${vol})`,
          am: `የፌዴራል ሰበር ውሳኔ — መዝገብ ቁጥር ${clean} (ቅጽ ${vol})`,
          en: `Federal Supreme Court Cassation File No. ${clean} (Vol. ${vol})`,
        },
        explanation: {
          om: m.qabxii_ijoo_om || m.qabxii_ijoo,
          am: m.qabxii_ijoo || m.qabxii_ijoo_om || '',
          en: m.qabxii_ijoo_om || m.qabxii_ijoo,
        },
        volumeLabel: String(vol),
      };
    }
  }

  const mmwo = OROMIA_CASSATION_VOL_7_TO_11.find((r) => String(r.fileNumber).trim() === clean);
  if (mmwo) {
    return {
      title: {
        om: `Murtii Dhaddacha Ijibbaataa Oromiyaa (MMWO) — Galmee Lakk. ${clean} (Jildii ${mmwo.volume})`,
        am: `የኦሮሚያ ጠቅላይ ፍርድ ቤት ሰበር — መዝገብ ቁጥር ${clean} (ቅጽ ${mmwo.volume})`,
        en: `Oromia Supreme Court Cassation File No. ${clean} (Vol. ${mmwo.volume})`,
      },
      explanation: {
        om: mmwo.holdingOrRule,
        am: mmwo.holdingOrRule,
        en: mmwo.holdingOrRule,
      },
      volumeLabel: `MMWO Jildii ${mmwo.volume}`,
    };
  }

  return null;
}

export function validateLegalCitationText(text: string): ValidatedCitation[] {
  if (!text || typeof text !== 'string') return [];

  const results: ValidatedCitation[] = [];
  const addedIds = new Set<string>();

  // 1. Cross-reference explicit Proclamation / Code numbers first (supports E.C. & G.C. calendar equivalents)
  const explicitProcRegex =
    /(?:Proclamation\s+No\.?|Proc\.?\s*(?:No\.?)?|Decree\s+No\.?|Labsii\s+(?:Lakk\.?)?|Koodii\s+[A-Za-zÀ-ÿ]+\s*(?:Lakk\.?)?|አዋጅ\s*(?:ቁጥር)?|ድንጋጌ\s*(?:ቁጥር)?)\s*(\d{1,5}\/\d{4})/gi;
  let procExec: RegExpExecArray | null;
  while ((procExec = explicitProcRegex.exec(text)) !== null) {
    const rawNum = procExec[1];
    const fedInst = findFederalInstrumentByNumber(rawNum);
    const procRecord = PROCLAMATION_DATABASE.find(
      (p) =>
        p.procNum === rawNum ||
        (fedInst && (p.procNum === fedInst.canonicalNumber || p.procNum === fedInst.numberEC)) ||
        p.keywords.some((kw) => kw.toLowerCase() === rawNum.toLowerCase())
    );

    if (fedInst || procRecord) {
      const canonical = fedInst?.canonicalNumber || procRecord?.procNum || rawNum;
      const id = `val-proc-${canonical}`;
      if (!addedIds.has(id)) {
        addedIds.add(id);
        const isRepealed = fedInst
          ? fedInst.status === 'repealed' || fedInst.status === 'superseded'
          : procRecord?.status === 'repealed';
        const replacement = fedInst?.repealedBy || procRecord?.activeReplacement;

        results.push({
          id,
          rawCitation: procExec[0].trim(),
          status: isRepealed ? 'repealed_superseded' : 'valid_active',
          statusLabel: isRepealed
            ? { om: '⚠️ HAQAMEERA (REPEALED)', am: '⚠️ የተሻረ አዋጅ (REPEALED)', en: '⚠️ REPEALED LAW' }
            : { om: '✅ HOJIIRRA JIRA (ACTIVE)', am: '✅ በስራ ላይ ያለ (ACTIVE)', en: '✅ ACTIVE IN-FORCE' },
          badgeEmoji: isRepealed ? '⚠️' : '✅',
          citationTitle: fedInst?.title || procRecord!.title,
          procNumber: canonical,
          explanation: fedInst?.summary || procRecord!.explanation,
          preamble: procRecord?.preamble,
          relevantSection: procRecord?.relevantSection,
          dateOfEnactment: fedInst
            ? { ethiopian: `Bara ${fedInst.yearEC} B.A.`, gregorian: `${fedInst.yearGC} G.C.` }
            : procRecord?.dateOfEnactment,
          enactingAuthority: fedInst?.issuingBody || procRecord?.enactingAuthority,
          replacementRecommendation:
            isRepealed && replacement
              ? {
                  om: `Bakka bu’iinsa: Maaloo ${replacement} fayyadamaa.`,
                  am: `ምትክ ሕግ፦ እባክዎ ${replacement}ን ይጠቀሙ።`,
                  en: `Active replacement: Please cite ${replacement} instead.`,
                }
              : undefined,
          fullTextQuery: canonical,
          matchedPrecedents: [],
        });
      }
    } else {
      const id = `val-unverified-proc-${rawNum}`;
      if (!addedIds.has(id)) {
        addedIds.add(id);
        results.push({
          id,
          rawCitation: procExec[0].trim(),
          status: 'unverified_statute',
          statusLabel: {
            om: '⚠️ LABSII HIN MIRKANOOFNE',
            am: '⚠️ ያልተረጋገጠ አዋጅ',
            en: '⚠️ UNVERIFIED PROCLAMATION',
          },
          badgeEmoji: '⚠️',
          citationTitle: {
            om: `Labsii / Seera Lakk. ${rawNum} (Kuusaa keessatti hin mirkanoofne)`,
            am: `አዋጅ ቁጥር ${rawNum} (በማህደር አልተረጋገጠም)`,
            en: `Proclamation No. ${rawNum} (Not in Verified Reference DB)`,
          },
          procNumber: rawNum,
          explanation: {
            om: `⚠️ Labsiin Lakk. ${rawNum} kuusaa seeraa mirkanaa'e keessatti hin argamne. Lakkoofsa labsichaa Gaazeexaa Negaariitaa irraa mirkaneessaa.`,
            am: `⚠️ አዋጅ ቁጥር ${rawNum} በተረጋገጠው የፌዴራል ማህደር ውስጥ አልተገኘም። እባክዎ ከነጋሪት ጋዜጣ ያረጋግጡ።`,
            en: `⚠️ Proclamation No. ${rawNum} could not be verified in the Federal Reference Registry. Verify directly against the official Negarit Gazeta.`,
          },
          fullTextQuery: rawNum,
          matchedPrecedents: [],
        });
      }
    }
  }

  // 1b. Also check keyword-based Proclamation references (e.g. bare 1156/2019, "Civil Code", "Heera")
  for (const procRecord of PROCLAMATION_DATABASE) {
    const id = `val-proc-${procRecord.procNum}`;
    if (addedIds.has(id)) continue;

    const isMatched = procRecord.keywords.some((kw) => {
      if (/^\d{1,4}$/.test(kw)) return false; // avoid accidental matching on standalone 3-digit numbers
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[^\\p{L}\\p{N}_])${escaped}(?:$|[^\\p{L}\\p{N}_])`, 'iu');
      return regex.test(text);
    });

    if (isMatched) {
      addedIds.add(id);
      const isRepealed = procRecord.status === 'repealed';
      results.push({
        id,
        rawCitation: `Labsii Lakk. ${procRecord.procNum}`,
        status: isRepealed ? 'repealed_superseded' : 'valid_active',
        statusLabel: isRepealed
          ? { om: '⚠️ HAQAMEERA (REPEALED)', am: '⚠️ የተሻረ አዋጅ (REPEALED)', en: '⚠️ REPEALED LAW' }
          : { om: '✅ HOJIIRRA JIRA (ACTIVE)', am: '✅ በስራ ላይ ያለ (ACTIVE)', en: '✅ ACTIVE IN-FORCE' },
        badgeEmoji: isRepealed ? '⚠️' : '✅',
        citationTitle: procRecord.title,
        procNumber: procRecord.procNum,
        explanation: procRecord.explanation,
        preamble: procRecord.preamble,
        relevantSection: procRecord.relevantSection,
        dateOfEnactment: procRecord.dateOfEnactment,
        enactingAuthority: procRecord.enactingAuthority,
        replacementRecommendation:
          isRepealed && procRecord.activeReplacement
            ? {
                om: `Bakka bu’iinsa: Maaloo ${procRecord.activeReplacement} fayyadamaa.`,
                am: `ምትክ ሕግ፦ እባክዎ ${procRecord.activeReplacement}ን ይጠቀሙ።`,
                en: `Active replacement: Please cite ${procRecord.activeReplacement} instead.`,
              }
            : undefined,
        fullTextQuery: procRecord.procNum,
        matchedPrecedents: [],
      });
    }
  }

  // 2. Cross-reference Binding Supreme Court Cassation Precedents (Curated + Vol 1-26 + Oromia Vol 7-11)
  for (const precedent of CASSATION_PRECEDENTS_DATA) {
    const fileNum = precedent.fileNumber;
    const fileRegex = new RegExp(`\\b${fileNum}\\b`, 'g');
    if (fileRegex.test(text)) {
      const id = `val-cass-${fileNum}`;
      if (!addedIds.has(id)) {
        addedIds.add(id);
        results.push({
          id,
          rawCitation: `Murtii Dhaddacha Ijoo Lakk. Galmee ${fileNum}`,
          status: 'active_precedent',
          statusLabel: {
            om: '🏛️ QAJEELTOO DIRQISIISAA (PRECEDENT)',
            am: '🏛️ አስገዳጅ የሰበር ውሳኔ (PRECEDENT)',
            en: '🏛️ BINDING CASSATION PRECEDENT',
          },
          badgeEmoji: '🏛️',
          citationTitle: {
            om: `Murtii Dhaddacha Ijoo Lakk. Galmee ${fileNum} (Jildii ${precedent.volume || 1})`,
            am: `የሰበር መዝገብ ቁጥር ${fileNum} (ቅጽ ${precedent.volume || 1})`,
            en: `Federal Supreme Court Cassation File ${fileNum} (Vol. ${precedent.volume || 1})`,
          },
          articleOrSection: `Jildii ${precedent.volume || 1}`,
          explanation: {
            om: precedent.bindingPrinciple.om || precedent.legalIssue.om,
            am: precedent.bindingPrinciple.am || precedent.legalIssue.am,
            en: precedent.bindingPrinciple.en || precedent.legalIssue.en,
          },
          fullTextQuery: fileNum,
          matchedPrecedents: [precedent],
        });
      }
    }
  }

  const explicitCaseRegex =
    /(?:Galmee\s*(?:Lakk\.?)?|Lakk\.?\s*Galmee|File\s*(?:No\.?)?|Cassation\s*(?:File)?\s*(?:No\.?)?|መዝገብ\s*ቁጥር|መ\/ቁ)\s*[:#]?\s*(\d{4,6})\b/gi;
  let caseMatch: RegExpExecArray | null;
  while ((caseMatch = explicitCaseRegex.exec(text)) !== null) {
    const fn = caseMatch[1];
    const id = `val-cass-${fn}`;
    if (addedIds.has(id)) continue;

    const extra = lookupAdditionalCassationRecord(fn);
    if (extra) {
      addedIds.add(id);
      results.push({
        id,
        rawCitation: caseMatch[0].trim(),
        status: 'active_precedent',
        statusLabel: {
          om: '🏛️ QAJEELTOO DIRQISIISAA (PRECEDENT)',
          am: '🏛️ አስገዳጅ የሰበር ውሳኔ (PRECEDENT)',
          en: '🏛️ BINDING CASSATION PRECEDENT',
        },
        badgeEmoji: '🏛️',
        citationTitle: extra.title,
        articleOrSection: extra.volumeLabel,
        explanation: extra.explanation,
        fullTextQuery: fn,
        matchedPrecedents: [],
      });
    } else {
      addedIds.add(id);
      results.push({
        id,
        rawCitation: caseMatch[0].trim(),
        status: 'unverified_article',
        statusLabel: {
          om: '⚠️ GALMEE HIN MIRKANOOFNE',
          am: '⚠️ ያልተረጋገጠ መዝገብ',
          en: '⚠️ UNVERIFIED CASE FILE',
        },
        badgeEmoji: '⚠️',
        citationTitle: {
          om: `Galmee Lakk. ${fn} (Kuusaa Ijibbaataa keessatti hin argamne)`,
          am: `መዝገብ ቁጥር ${fn} (በሰበር ማህደር አልተገኘም)`,
          en: `Case File No. ${fn} (Not Verified in Indexed Cassation Volumes)`,
        },
        articleOrSection: fn,
        explanation: {
          om: `⚠️ Galmeen Lakk. ${fn} kuusaa murtiilee ijibbaataa mirkanaa'e keessatti hin argamne. Madda orijinaalaa waliin mirkaneessaa.`,
          am: `⚠️ መዝገብ ቁጥር ${fn} በተረጋገጠው የሰበር ውሳኔ ማህደር ውስጥ አልተገኘም። ከዋናው ቅጽ ጋር ያረጋግጡ።`,
          en: `⚠️ Case File No. ${fn} was not matched in the verified Federal/Oromia Cassation records. Verify directly against the printed volume.`,
        },
        fullTextQuery: fn,
        matchedPrecedents: [],
      });
    }
  }

  // 3. Strictly verify Code & Proclamation Articles against verified registry (NEVER auto-approve unverified numbers)
  const articleRegex = /(?:Keewwata|Keeyyata|Kwt\.?|አንቀጽ|አንቀፅ|Articles?|Arts?\.?)\s*(\d{1,6})\b/gi;
  let match: RegExpExecArray | null;
  while ((match = articleRegex.exec(text)) !== null) {
    const artNum = match[1];
    const startIdx = Math.max(0, match.index - 90);
    const surrounding = text.slice(startIdx, Math.min(text.length, match.index + match[0].length + 45));
    const resolved = findVerifiedArticleAcrossRegistry(artNum, surrounding);
    const sdfhhMatch = /(?:sdfhh|civil\s*proc|deemsa\s*falmii|hariiroo|52\/19|ፍ\/ሥ\/ሥ\/ሕግ|ሥነ-?ሥርዓት)/i.test(surrounding)
      ? findSDFHHArticle(parseInt(artNum, 10))
      : null;

    const id = resolved
      ? `val-art-${resolved.instrument.id}-${artNum}`
      : `val-art-${artNum}`;
    if (addedIds.has(id)) continue;
    addedIds.add(id);

    const matched = CASSATION_PRECEDENTS_DATA.filter((p) => {
      const fullTxt = `${p.bindingPrinciple.en} ${(p.statutoryProvisions || []).join(' ')}`;
      return new RegExp(`\\b${artNum}\\b`).test(fullTxt);
    });

    if (resolved) {
      results.push({
        id,
        rawCitation: match[0].trim(),
        status: 'valid_active',
        statusLabel: {
          om: '✅ KEEYYATA MIRKANAA’AA',
          am: '✅ የተረጋገጠ አንቀጽ',
          en: '✅ VERIFIED STATUTORY ARTICLE',
        },
        badgeEmoji: '📜',
        citationTitle: {
          om: `${resolved.instrument.title.om} — ${resolved.article.label.om} (${resolved.article.title.om})`,
          am: `${resolved.instrument.title.am} — ${resolved.article.label.am} (${resolved.article.title.am})`,
          en: `${resolved.instrument.title.en} — ${resolved.article.label.en} (${resolved.article.title.en})`,
        },
        procNumber: resolved.instrument.canonicalNumber,
        articleOrSection: artNum,
        explanation: resolved.article.ruleSummary,
        enactingAuthority: resolved.instrument.issuingBody,
        fullTextQuery: `${resolved.instrument.canonicalNumber} ${resolved.article.label.en}`,
        matchedPrecedents: matched,
      });
    } else if (sdfhhMatch) {
      results.push({
        id,
        rawCitation: match[0].trim(),
        status: 'valid_active',
        statusLabel: {
          om: '✅ KEEYYATA MIRKANAA’AA',
          am: '✅ የተረጋገጠ አንቀጽ',
          en: '✅ VERIFIED STATUTORY ARTICLE',
        },
        badgeEmoji: '📜',
        citationTitle: {
          om: `SDFHH ${sdfhhMatch.articleLabel}: ${sdfhhMatch.titleOm}`,
          am: `የፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ ${sdfhhMatch.number}፡ ${sdfhhMatch.titleAm}`,
          en: `Civil Procedure Code Art. ${sdfhhMatch.number}: ${sdfhhMatch.titleEn}`,
        },
        procNumber: '52/1965',
        articleOrSection: artNum,
        explanation: {
          om: sdfhhMatch.summaryOm,
          am: sdfhhMatch.summaryAm,
          en: sdfhhMatch.summaryEn,
        },
        fullTextQuery: `SDFHH ${sdfhhMatch.articleLabel}`,
        matchedPrecedents: matched,
      });
    } else {
      results.push({
        id,
        rawCitation: match[0].trim(),
        status: 'unverified_article',
        statusLabel: {
          om: '⚠️ KEEYYATA MIRKANEESSA BARBAADA',
          am: '⚠️ ማረጋገጫ የሚፈልግ አንቀጽ',
          en: '⚠️ UNVERIFIED ARTICLE',
        },
        badgeEmoji: '⚠️',
        citationTitle: {
          om: `Keewwata ${artNum} (Kuusaa keewwattoota mirkanaa'an keessatti hin argamne)`,
          am: `አንቀጽ ${artNum} (በተረጋገጡ አንቀጾች ማህደር ውስጥ አልተገኘም)`,
          en: `Article ${artNum} (Requires Statutory Verification)`,
        },
        articleOrSection: artNum,
        explanation: {
          om: `⚠️ Keewwanni ${artNum} kuusaa keewwattootaa mirkanaa'e keessatti kallattiin hin mirkanoofne; Gaazeexaa Negaariitaa ykn kitaaba seeraa orijinaalaa irraa mirkaneessaa.`,
          am: `⚠️ አንቀጽ ${artNum} በተረጋገጡ ድንጋጌዎች ማህደር ውስጥ በቀጥታ አልተረጋገጠም፤ ከዋናው ሕግ ጋር ያረጋግጡ።`,
          en: `⚠️ Article ${artNum} is not in the verified structured article catalog and must be checked directly against the official statutory text.`,
        },
        fullTextQuery: `Keeyyata ${artNum}`,
        matchedPrecedents: matched,
      });
    }
  }

  return results;
}
