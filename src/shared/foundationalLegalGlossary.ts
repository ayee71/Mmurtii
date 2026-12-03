import type { GlossaryDomain, GlossaryEntryType, GlossaryLanguage, GlossarySourceReference } from './legalGlossarySchema';

export interface FoundationalTermLocale {
  term: string;
  synonyms: string[];
  discouragedSynonyms?: string[];
  definition: string;
  usage: string;
  translationNote?: string;
}

export interface FoundationalLegalTerm {
  id: string;
  legacyCategory: 'constitutional' | 'labor' | 'commercial' | 'civilCourt';
  domain: GlossaryDomain;
  entryType: GlossaryEntryType;
  jurisdiction: string[];
  isCorePinned?: boolean;
  om: FoundationalTermLocale;
  am: FoundationalTermLocale;
  en: FoundationalTermLocale;
  sourceReference: string;
  sourceDetails: GlossarySourceReference;
}

/**
 * Authoritative Foundational Trilingual Glossary for Ethiopian Federal & Oromia Legal Concepts.
 * Serves as the single source of truth for UI glossary baseline seeding and AI terminology enforcement.
 */
export const FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY: FoundationalLegalTerm[] = [
  {
    id: 'constitution',
    legacyCategory: 'constitutional',
    domain: 'constitutional',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Heera Mootummaa',
      synonyms: ['Heera', 'Seera Ol-aanaa'],
      definition: 'Seera hundaa ol ta\'ee fi sirna bulchiinsa biyyaa, mirgoota bu\'uuraa lammilee fi qaamolee mootummaa murteessu.',
      usage: 'Heerri Mootummaa FDRE keeyyanni 9 seeronni heera kana waliin wal-faallessan fudhatama akka hin qabne ibsa.',
    },
    am: {
      term: 'ሕገ-መንግሥት',
      synonyms: ['ሕገ መንግሥት'],
      definition: 'የሀገሪቱ የበላይ ሕግ ሲሆን የስርዓተ-መንግሥቱን መዋቅር፣ የዜጎችን መሰረታዊ መብቶች እና የመንግሥት ስልጣንን ይደነግጋል።',
      usage: 'በኢ.ፌ.ዲ.ሪ ሕገ-መንግሥት አንቀጽ 9 መሰረት ከሕገ-መንግሥቱ ጋር የሚቃረን ማንኛውም ሕግ ተፈጻሚነት የለውም።',
    },
    en: {
      term: 'Constitution',
      synonyms: ['Supreme Law of the Land'],
      definition: 'The supreme law of the land establishing the framework of government, powers of institutions, and fundamental human and democratic rights.',
      usage: 'Article 9 of the FDRE Constitution establishes the supremacy of the Constitution over any conflicting proclamation or customary practice.',
    },
    sourceReference: 'FDRE Constitution / Proclamation No. 1/1995, Art. 9',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'Constitution of the Federal Democratic Republic of Ethiopia',
      issuingBody: 'Constituent Assembly of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Article 9',
    },
  },
  {
    id: 'proclamation',
    legacyCategory: 'constitutional',
    domain: 'proclamations',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Labsii',
      synonyms: ['Seera Labsii'],
      definition: 'Seera Mana Maree Bakka Bu\'oota Ummataatiin (ykn Caffee Oromiyaatiin) baafamee Gaazeexaa Negaariitaatiin ykn Magalata Oromiyaatiin labsamu.',
      usage: 'Labsiin Hojjetaa fi Hojjechiisaa lakk. 1156/2019 mirga hojjettootaa fi hojjechiistotaa murteessa.',
    },
    am: {
      term: 'አዋጅ',
      synonyms: ['የፌዴራል አዋጅ', 'የክልል አዋጅ'],
      definition: 'በሕዝብ ተወካዮች ምክር ቤት (ወይም በክልል ምክር ቤት) ወጥቶ በነጋሪት ጋዜጣ ታትሞ የሚወጣ ቀዳሚ ሕግ።',
      usage: 'የአሰሪና ሰራተኛ አዋጅ ቁጥር 1156/2011 የአሰሪና ሰራተኛን ግንኙነት ይደነግጋል።',
    },
    en: {
      term: 'Proclamation',
      synonyms: ['Statute', 'Primary Legislation'],
      definition: 'Primary legislation enacted by the House of Peoples’ Representatives (or Regional State Councils) and published in the Federal Negarit Gazette or Megeleta Oromia.',
      usage: 'Labor Proclamation No. 1156/2019 governs private employment contracts and statutory obligations.',
    },
    sourceReference: 'FDRE Constitution Art. 55 & Federal Negarit Gazette Est. Proclamation No. 3/1995',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Federal Negarit Gazette Establishment Proclamation',
      issuingBody: 'House of Peoples’ Representatives',
      identifier: 'Proclamation No. 3/1995',
      articleOrSection: 'Articles 2-3',
    },
  },
  {
    id: 'article',
    legacyCategory: 'constitutional',
    domain: 'proclamations',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Keewwata',
      synonyms: ['Keeyyata', 'Kwt.'],
      definition: 'Kutaa bu\'uuraa barreeffama seeraa (Heera, Labsii, ykn Dambii) kan qabiyyee murtaa\'e tokkoon lakkaa\'amu.',
      usage: 'Bu\'uura Labsii Lakk. 1156/2019 Keewwata 27(1)tiin hojjechiisaan akeekkachiisa malee addaan kutuu danda\'a.',
      translationNote: 'Official Oromia Megeleta & Federal translations use "Keewwata" (commonly abbreviated "Kwt.") or "Keeyyata".',
    },
    am: {
      term: 'አንቀጽ',
      synonyms: ['አንቀፅ'],
      definition: 'በሕገ-መንግሥት፣ በአዋጅ፣ በደንብ ወይም በውል ውስጥ በቁጥር ተለይቶ የሚቀመጥ መሰረታዊ የሕግ ድንጋጌ ክፍል።',
      usage: 'በፍትሐብሔር ሕግ አንቀጽ 1675 መሰረት ሕጋዊ ውል በተዋዋዮች መካከል እንደ ሕግ ያገለግላል።',
    },
    en: {
      term: 'Article',
      synonyms: ['Art.', 'Statutory Provision'],
      definition: 'A numbered substantive division or clause within a constitution, proclamation, code, regulation, or formal legal contract.',
      usage: 'Article 1675 of the Ethiopian Civil Code defines the binding nature of a contract.',
    },
    sourceReference: 'FDRE Constitution Art. 106 & Ethiopian Codes Drafting Convention',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'FDRE Constitution & Statutory Drafting Style',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Standard Structural Division',
    },
  },
  {
    id: 'sub_article',
    legacyCategory: 'constitutional',
    domain: 'proclamations',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Keewwata Xiqqaa',
      synonyms: ['Keeyyata Xiqqaa', 'Kwt. Xiqqaa'],
      definition: 'Kutaa gadi-aanaa keewwata tokko jalatti lakkoofsaan ykn qubeen adda baafamee tumamu.',
      usage: 'Heera Mootummaa FDRE Keewwata 80, Keewwata Xiqqaa 3(a) aangoo dhaddacha ijibbaataa ibsa.',
    },
    am: {
      term: 'ንዑስ አንቀጽ',
      synonyms: ['ንዑስ-አንቀጽ', 'ን/አንቀጽ'],
      definition: 'በአንድ ዋና የሕግ አንቀጽ ስር በቁጥር ወይም በፊደል ተከፍሎ የሚቀመጥ ዝርዝር ድንጋጌ።',
      usage: 'በሕገ-መንግሥቱ አንቀጽ 80 ንዑስ አንቀጽ 3(ሀ) መሰረት የሰበር ችሎት ስልጣን ተደንግጓል።',
    },
    en: {
      term: 'Sub-Article',
      synonyms: ['Sub-Art.', 'Paragraph'],
      definition: 'A numbered or lettered subdivision nested beneath a primary statutory article specifying particular conditions or exceptions.',
      usage: 'FDRE Constitution Article 80, Sub-Article 3(a) vests cassation power in the Federal Supreme Court.',
    },
    sourceReference: 'FDRE Constitution Art. 80(3)',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'Constitution of the Federal Democratic Republic of Ethiopia',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Article 80(3)',
    },
  },
  {
    id: 'regulation',
    legacyCategory: 'constitutional',
    domain: 'proclamations',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Dambii',
      synonyms: ['Dambii Mana Maree Ministirootaa'],
      definition: 'Seera labsii hojiirra oolchuuf Mana Maree Ministirootaatiin (ykn Mana Maree Bulchiinsa Naannoo Oromiyaatiin) baafamu.',
      usage: 'Dambiin Kaffaltii Abbaa Seerummaa bu\'uura labsii hundeeffama manneen murtiitiin baha.',
    },
    am: {
      term: 'ደንብ',
      synonyms: ['የሚኒስትሮች ምክር ቤት ደንብ'],
      definition: 'አዋጅን ለማስፈጸም በሚኒስትሮች ምክር ቤት ወይም በክልል መስተዳድር ምክር ቤት የሚወጣ ዝርዝር ሕግ።',
      usage: 'የሚኒስትሮች ምክር ቤት በአዋጁ በተሰጠው ስልጣን መሰረት የማስፈጸሚያ ደንብ አውጥቷል።',
    },
    en: {
      term: 'Regulation',
      synonyms: ['Council of Ministers Regulation', 'Subordinate Legislation'],
      definition: 'Subsidiary legislation issued by the Council of Ministers (or Regional Administrative Council) pursuant to legislative delegation in a proclamation.',
      usage: 'The Council of Ministers issued a Regulation to implement detailed tax and customs schedules.',
    },
    sourceReference: 'FDRE Constitution Art. 77(13) & Federal Administrative Procedure Proclamation No. 1183/2020',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Federal Administrative Procedure Proclamation',
      issuingBody: 'House of Peoples’ Representatives',
      identifier: 'Proclamation No. 1183/2020',
      articleOrSection: 'Article 2(1)',
    },
  },
  {
    id: 'directive',
    legacyCategory: 'constitutional',
    domain: 'proclamations',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Qajeelfama',
      synonyms: ['Qajeelfama Bulchiinsaa'],
      definition: 'Seera bulchiinsaa ministeera ykn dhaabbata mootummaatiin dambii fi labsii hojiirra oolchuuf baafamu.',
      usage: 'Bu\'uura Labsii 1183/2020tiin qajeelfamni kamiyyuu Abbaa Alangaa Waliigalaatti galmaa\'uu fi maxxanfamuu qaba.',
    },
    am: {
      term: 'መመሪያ',
      synonyms: ['የአፈጻጸም መመሪያ'],
      definition: 'አዋጅን ወይም ደንብን በተግባር ለማስፈጸም በሚኒስቴር መስሪያ ቤት ወይም በአስተዳደር ተቋም የሚወጣ ሕጋዊ ሰነድ።',
      usage: 'በአዋጅ ቁጥር 1183/2012 መሰረት ማንኛውም መመሪያ ተመዝግቦ ለሕዝብ ይፋ መደረግ አለበት።',
    },
    en: {
      term: 'Directive',
      synonyms: ['Administrative Directive'],
      definition: 'A legislative rule issued by an administrative agency under delegated authority to specify operational procedures for implementing a proclamation or regulation.',
      usage: 'Under Administrative Procedure Proclamation No. 1183/2020, directives must be registered and published to have legal effect.',
    },
    sourceReference: 'Federal Administrative Procedure Proclamation No. 1183/2020 Art. 2(2)',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Federal Administrative Procedure Proclamation',
      issuingBody: 'House of Peoples’ Representatives',
      identifier: 'Proclamation No. 1183/2020',
      articleOrSection: 'Article 2(2)',
    },
  },
  {
    id: 'court',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'court_name',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Mana Murtii',
      synonyms: ['Manneen Murtii', 'Dhaddacha'],
      definition: 'Qaama mootummaa walabaa aangoo abbaa seerummaatiin falmii hariiroo hawaasaa, yakkaa fi bulchiinsaa dhagahee murtii kennu.',
      usage: 'Heerri Mootummaa FDRE Keewwata 78 bilisummaa Mana Murtii mirkaneessa.',
    },
    am: {
      term: 'ፍርድ ቤት',
      synonyms: ['ችሎት', 'የዳኝነት አካል'],
      definition: 'የፍትሐብሔር፣ የወንጀል እና የአስተዳደር ክርክሮችን በሕግ መሰረት አይቶ የዳኝነት ውሳኔ የሚሰጥ ነጻ የመንግሥት አካል።',
      usage: 'በኢ.ፌ.ዲ.ሪ ሕገ-መንግሥት አንቀጽ 78 መሰረት ነጻ የፍርድ ቤት ሥርዓት ተቋቁሟል።',
    },
    en: {
      term: 'Court',
      synonyms: ['Judicial Tribunal', 'Bench'],
      definition: 'An independent judicial organ established by constitution or statute to adjudicate civil, criminal, and justiciable disputes according to law.',
      usage: 'Article 78 of the FDRE Constitution guarantees an independent judiciary vested with judicial powers.',
    },
    sourceReference: 'FDRE Constitution Arts. 78-79 & Federal Courts Proclamation No. 1234/2021',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'FDRE Constitution',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Articles 78-79',
    },
  },
  {
    id: 'plaintiff',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Himataa',
      synonyms: ['Iyyataa', 'Abbaa Himannaa'],
      definition: 'Nama ykn qaama seeraa mirgi koo sarbameera jedhee mana murtiitti iyyannoo himannaa dhiyeessuun furmaata seeraa gaafatu.',
      usage: 'Bu\'uura SDFHH Keewwata 222tiin himataan iyyannoo isaa keessatti sababa himannaa fi gaaffii furmaataa ifatti ibsuu qaba.',
    },
    am: {
      term: 'ከሳሽ',
      synonyms: ['አመልካች', 'ባለጉዳይ'],
      definition: 'መብቴ ተጥሷል ወይም ተጎድቷል በማለት የፍትሐብሔር ወይም ሌላ የሕግ ክስ ለፍርድ ቤት በማቅረብ መፍትሔ የሚጠይቅ ወገን።',
      usage: 'በፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ 222 መሰረት ከሳሽ የክሱን ምክንያት እና የሚፈለገውን ዳኝነት በዝርዝር ማቅረብ አለበት።',
    },
    en: {
      term: 'Plaintiff',
      synonyms: ['Claimant', 'Petitioner'],
      definition: 'The party who initiates a civil lawsuit or petition before a court of law seeking a legal remedy or enforcement of a right.',
      usage: 'Under Civil Procedure Code Article 222, the plaintiff must state the material facts constituting the cause of action and specific relief claimed.',
    },
    sourceReference: 'Civil Procedure Code Decree No. 52/1965 (SDFHH) Arts. 33 & 222',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code of Ethiopia (SDFHH)',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Articles 33, 222',
    },
  },
  {
    id: 'defendant',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Himatamaa',
      synonyms: ['Deebii Kennituu', 'Shakkamaa'],
      definition: 'Nama ykn qaama seeraa himannaan irratti dhiyaatee mana murtiitti deebii kennu ykn ofirraa ittisu.',
      usage: 'Bu\'uura SDFHH Keewwata 234tiin himatamaan waamicha argatee guyyaa murtaa\'etti deebii barreeffamaa dhiyeessuu qaba.',
    },
    am: {
      term: 'ተከሳሽ',
      synonyms: ['መልስ ሰጪ'],
      definition: 'በፍትሐብሔር ወይም በወንጀል ክስ ቀርቦበት በፍርድ ቤት ፊት የመከላከያ መልስ የሚያቀርብ ሰው ወይም የሕግ ሰውነት ያለው አካል።',
      usage: 'በፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ 234 መሰረት ተከሳሽ ለቀረበበት ክስ የጽሑፍ መልስ የማቅረብ መብትና ግዴታ አለበት።',
    },
    en: {
      term: 'Defendant',
      synonyms: ['Respondent', 'Accused'],
      definition: 'The person or legal entity against whom a civil claim or criminal prosecution is brought and who is required to answer or defend before the court.',
      usage: 'Under Civil Procedure Code Article 234, the defendant files a written statement of defense responding to each allegation in the claim.',
    },
    sourceReference: 'Civil Procedure Code Decree No. 52/1965 (SDFHH) Arts. 234 & 235',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code of Ethiopia (SDFHH)',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Articles 234-235',
    },
  },
  {
    id: 'cassation_precedent',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Murtii Dhaddacha Dhimmoota Ijoo (Dhaddacha Ijibbaataa)',
      synonyms: ['Murtii Dhaddacha Ijoo', 'Dhaddacha Ijibbaataa'],
      definition: 'Murtii Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataatti abbootii seeraa shaniin kennamee manneen murtii hundarratti dirqisiisaa ta\'e.',
      usage: 'Labsii Lakk. 1234/2021 Keewwata 10(2)tiin hiikni seeraa Dhaddacha Ijibbaataa Federaalaa dirqisiisaa dha.',
    },
    am: {
      term: 'የሰበር ውሳኔ (ሰበር ሰሚ ችሎት)',
      synonyms: ['የሰበር ችሎት አስገዳጅ የሕግ ትርጉም'],
      definition: 'በፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት ቢያንስ በአምስት ዳኞች የሚሰጥ እና በሁሉም ፍርድ ቤቶች ላይ አስገዳጅነት ያለው የሕግ ትርጉም ውሳኔ።',
      usage: 'በአዋጅ ቁጥር 1234/2013 አንቀጽ 10(2) መሰረት የሰበር ችሎት የሕግ ትርጉም ውሳኔዎች በፌዴራልና በክልል ፍርድ ቤቶች አስገዳጅ ናቸው።',
    },
    en: {
      term: 'Cassation Precedent (Cassation Division Binding Decision)',
      synonyms: ['Cassation Decision', 'Binding Legal Interpretation'],
      definition: 'A binding legal interpretation rendered by the Federal Supreme Court Cassation Division (presided over by not less than five judges), binding on federal and regional courts.',
      usage: 'Under Federal Courts Proclamation No. 1234/2021 Article 10(2), interpretations of law by the Cassation Division bind all lower courts.',
    },
    sourceReference: 'Federal Courts Proclamation No. 1234/2021 Art. 10',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Federal Courts Proclamation',
      issuingBody: 'House of Peoples’ Representatives',
      identifier: 'Proclamation No. 1234/2021',
      articleOrSection: 'Article 10',
    },
  },
  {
    id: 'federal_supreme_court_cassation',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'court_name',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa',
      synonyms: ['MMWF Dhaddacha Ijibbaataa'],
      definition: 'Dhaddacha ol-aanaa murtii dhumaa dogoggora bu\'uura seeraa qabu qajeelchuuf aangoo heeraa qabu.',
      usage: 'Iyyannoon ijibbaataa guyyoota 90 keessatti Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataatti dhiyaata.',
    },
    am: {
      term: 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት',
      synonyms: ['የፌ/ጠ/ፍ/ቤት ሰበር'],
      definition: 'መሰረታዊ የሕግ ስህተት ያለባቸውን የመጨረሻ ውሳኔዎች የማረም ስልጣን ያለው ከፍተኛ ችሎት።',
      usage: 'የሰበር አቤቱታ የመጨረሻ ውሳኔ ከተሰጠበት ቀን ጀምሮ በ90 ቀናት ውስጥ ይቀርባል።',
    },
    en: {
      term: 'Federal Supreme Court Cassation Division',
      synonyms: ['FSCCD', 'Federal Cassation Bench'],
      definition: 'Apex division of the Federal Supreme Court vested with constitutional authority to review final judgments containing fundamental errors of law.',
      usage: 'An application for cassation review must be filed before the Federal Supreme Court Cassation Division within 90 days.',
    },
    sourceReference: 'FDRE Constitution Art. 80(3)(a) & Proclamation No. 1234/2021 Art. 10',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Federal Courts Proclamation',
      issuingBody: 'House of Peoples’ Representatives',
      identifier: 'Proclamation No. 1234/2021',
      articleOrSection: 'Article 10',
    },
  },
  {
    id: 'oromia_supreme_court',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'court_name',
    jurisdiction: ['Oromia'],
    om: {
      term: 'Mana Murtii Waliigalaa Oromiyaa',
      synonyms: ['MMWO'],
      definition: 'Mana murtii ol-aanaa Naannoo Oromiyaa aangoo abbaa seerummaa naannichaa ol-aanaa qabu.',
      usage: 'Dhaddachi Ijibbaataa Mana Murtii Waliigalaa Oromiyaa murtiiwwan dhumaa dogoggora bu\'uura seera naannoo qaban ni sakatta\'a.',
    },
    am: {
      term: 'የኦሮሚያ ጠቅላይ ፍርድ ቤት',
      synonyms: ['የኦሮሚያ ክልል ጠቅላይ ፍርድ ቤት'],
      definition: 'በኦሮሚያ ብሔራዊ ክልላዊ መንግሥት ውስጥ ከፍተኛ የዳኝነት ስልጣን ያለው የክልል ጠቅላይ ፍርድ ቤት።',
      usage: 'የኦሮሚያ ጠቅላይ ፍርድ ቤት ሰበር ችሎት የክልሉን ሕጎች መሰረታዊ ስህተት ያርማል።',
    },
    en: {
      term: 'Oromia Supreme Court',
      synonyms: ['Supreme Court of Oromia National Regional State'],
      definition: 'The highest judicial authority of the Oromia National Regional State exercising appellate and regional cassation jurisdiction.',
      usage: 'The Oromia Supreme Court exercises final regional judicial authority over matters arising under Oromia state laws.',
    },
    sourceReference: 'Revised Constitution of Oromia Art. 62 & Oromia Courts Establishment Proclamation No. 216/2018',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Oromia Regional Courts Establishment Proclamation',
      issuingBody: 'Caffee Oromiyaa',
      identifier: 'Proclamation No. 216/2018',
      articleOrSection: 'Articles 6-8',
    },
  },
  {
    id: 'judge',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Abbaa Seeraa',
      synonyms: ['Abbootii Seeraa', 'Daanyaa'],
      definition: 'Qondaala mana murtii walabaa seeraa fi ragaa irratti hundaa\'uun dhaddacharraa murtii seeraa kennu.',
      usage: 'Heerri Mootummaa FDRE Keewwata 79(3) Abbootiin Seeraa hojii isaanii keessatti seera qofaaf akka bitaman tuma.',
    },
    am: {
      term: 'ዳኛ',
      synonyms: ['ዳኞች'],
      definition: 'በፍርድ ቤት ችሎት ላይ ተሰይሞ ሕግንና ማስረጃን ብቻ መሰረት በማድረግ በነጻነት ፍርድ የሚሰጥ የዳኝነት ባለስልጣን።',
      usage: 'በሕገ-መንግሥቱ አንቀጽ 79(3) መሰረት ዳኞች በዳኝነት ተግባራቸው ከማንኛውም ተጽዕኖ ነጻ ሆነው በሕግ ብቻ ይመራሉ።',
    },
    en: {
      term: 'Judge',
      synonyms: ['Magistrate', 'Justice'],
      definition: 'An independent judicial officer appointed to preside over court proceedings, evaluate evidence, interpret statutes, and render binding judgments.',
      usage: 'Article 79(3) of the FDRE Constitution states that judges shall exercise their functions in full independence directed solely by the law.',
    },
    sourceReference: 'FDRE Constitution Art. 79(3)',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'FDRE Constitution',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Article 79(3)',
    },
  },
  {
    id: 'public_prosecutor',
    legacyCategory: 'civilCourt',
    domain: 'criminal_procedure',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Abbaa Alangaa',
      synonyms: ['Abbaa Alangaa Mootummaa'],
      definition: 'Qondaala seeraa bakka mootummaa fi faayidaa ummataa bu\'ee himannaa yakkaa hundeessuu fi falmu.',
      usage: 'Abbaan Alangaa galmee qorannoo poolisii erga fudhatee booda himannaa yakkaa mana murtiitti dhiyeessa.',
    },
    am: {
      term: 'ዐቃቤ ሕግ',
      synonyms: ['የመንግሥት ዐቃቤ ሕግ'],
      definition: 'የመንግሥትንና የሕዝብን ጥቅም በመወከል የወንጀል ክስ የሚመሰርትና በፍርድ ቤት የሚከራከር የሕግ ባለስልጣን።',
      usage: 'ዐቃቤ ሕግ የፖሊስ ምርመራ መዝገብ ከደረሰው በኋላ በቂ ማስረጃ ካገኘ ክስ ይመሰርታል።',
    },
    en: {
      term: 'Public Prosecutor',
      synonyms: ['State Counsel', 'Prosecutor'],
      definition: 'A state legal officer authorized to institute, conduct, and prosecute criminal charges on behalf of the government and public interest.',
      usage: 'Under the Criminal Procedure Code, the Public Prosecutor frames charges after reviewing police investigation files.',
    },
    sourceReference: 'Criminal Procedure Code of 1961 Arts. 38-42 & Proclamation No. 943/2016',
    sourceDetails: {
      sourceType: 'code',
      title: 'Criminal Procedure Code of Ethiopia',
      issuingBody: 'Ethiopia',
      identifier: 'Proclamation No. 185/1961',
      articleOrSection: 'Articles 38-42',
    },
  },
  {
    id: 'advocate_attorney',
    legacyCategory: 'civilCourt',
    domain: 'civil_procedure',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Abukaatoo',
      synonyms: ['Gorsaa Seeraa', 'Abukaatoo Seeraa'],
      definition: 'Ogeessa seeraa hayyama abukaatummaa qabuun bakka maamila isaa bu\'ee mana murtiitti falmu fi gorsa seeraa kennu.',
      usage: 'Labsii Hayyama Abukaatummaa Lakk. 1249/2021 bu\'uura godhachuun abukaatoon dirqama ogummaa kabajuu qaba.',
    },
    am: {
      term: 'ጠበቃ',
      synonyms: ['የሕግ አማካሪ', 'ጥብቅና'],
      definition: 'ሕጋዊ የጥብቅና ፈቃድ ይዞ ደንበኛውን በመወከል በፍርድ ቤት የሚከራከርና የሕግ ምክር የሚሰጥ ባለሙያ።',
      usage: 'በፌዴራል ጥብቅና አገልግሎት ፈቃድ አዋጅ ቁጥር 1249/2013 መሰረት ጠበቆች የሙያ ሥነ-ምግባርን የማክበር ግዴታ አለባቸው።',
    },
    en: {
      term: 'Advocate / Attorney',
      synonyms: ['Legal Counsel', 'Lawyer'],
      definition: 'A licensed legal practitioner authorized to represent clients before courts, draft legal instruments, and provide formal legal counsel.',
      usage: 'Federal Advocacy Service Licensing and Administration Proclamation No. 1249/2021 regulates attorney licensing and professional ethics.',
    },
    sourceReference: 'Federal Advocacy Service Proclamation No. 1249/2021',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Federal Advocacy Service Licensing and Administration Proclamation',
      issuingBody: 'House of Peoples’ Representatives',
      identifier: 'Proclamation No. 1249/2021',
      articleOrSection: 'Articles 2-5',
    },
  },
  {
    id: 'statement_of_claim',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Iyyannoo Himannaa',
      synonyms: ['Himannaa', 'Iyyata Himannaa'],
      definition: 'Sanada barreeffamaa jalqabaa himataan dhugaa dhimmaa, bu\'uura seeraa fi furmaata gaafatu ibsuun mana murtiitti galchu.',
      usage: 'Iyyannoon himannaa SDFHH Keewwata 222 fi 223 guutuu qaba.',
    },
    am: {
      term: 'የክስ አቤቱታ',
      synonyms: ['የክስ ማመልከቻ', 'ክስ'],
      definition: 'ከሳሽ የክሱን ፍሬ ነገር፣ የሕግ መሰረት እና የሚፈልገውን ዳኝነት በዝርዝር ገልጾ ለፍርድ ቤት የሚያቀርበው የመጀመሪያ የጽሑፍ ሰነድ።',
      usage: 'የክስ አቤቱታ በፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ 222 እና 223 የተዘረዘሩትን መስፈርቶች ማሟላት አለበት።',
    },
    en: {
      term: 'Statement of Claim',
      synonyms: ['Pleading', 'Complaint', 'Plaint'],
      definition: 'The formal initiating pleading filed by a plaintiff setting forth the parties, jurisdiction, material facts, legal basis, and relief sought.',
      usage: 'Civil Procedure Code Articles 222-223 prescribe the mandatory contents and verification of a statement of claim.',
    },
    sourceReference: 'Civil Procedure Code (SDFHH) Arts. 222-223',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code of Ethiopia (SDFHH)',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Articles 222-223',
    },
  },
  {
    id: 'statement_of_defense',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Deebii Himannaa',
      synonyms: ['Deebii Barreeffamaa'],
      definition: 'Sanada barreeffamaa himatamaan himannaa dhiyaateef mormii sadarkaa jalqabaa fi deebii ijoo ittiin dhiyeessu.',
      usage: 'Himatamaan mormii sadarkaa jalqabaa (Preliminary Objection) deebii himannaa isaa waliin dhiyeessuu qaba.',
    },
    am: {
      term: 'የመከላከያ መልስ',
      synonyms: ['የጽሑፍ መልስ'],
      definition: 'ተከሳሽ በቀረበበት ክስ ላይ ያለውን የመጀመሪያ ደረጃ መቃወሚያ እና የፍሬ ነገር መከላከያ አካቶ ለፍርድ ቤት የሚያቀርበው የጽሑፍ መልስ።',
      usage: 'በፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ 234 እና 244 መሰረት የመጀመሪያ ደረጃ መቃወሚያ ከመከላከያ መልስ ጋር መቅረብ አለበት።',
    },
    en: {
      term: 'Statement of Defense',
      synonyms: ['Written Defense', 'Answer'],
      definition: 'The defendant’s formal responsive pleading raising preliminary objections, admitting or denying factual allegations, and pleading affirmative defenses.',
      usage: 'Articles 234 and 244 of the Civil Procedure Code govern statements of defense and preliminary objections.',
    },
    sourceReference: 'Civil Procedure Code (SDFHH) Arts. 234, 244',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code of Ethiopia (SDFHH)',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Articles 234, 244',
    },
  },
  {
    id: 'court_summons',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Waamicha Mana Murtii',
      synonyms: ['Waraqaa Waamichaa'],
      definition: 'Ajaja mana murtii himatamaan ykn ragaan guyyaa beellamaa murtaa\'etti dhaddachatti akka dhiyaatu gaafatu.',
      usage: 'Bu\'uura SDFHH Keewwata 94-105tiin waamichi karaa seera qabeessaan himatamaa qaqqabuu qaba.',
    },
    am: {
      term: 'የፍርድ ቤት መጥሪያ',
      synonyms: ['መጥሪያ'],
      definition: 'ተከሳሽ ወይም ምስክር በተወሰነ ቀጠሮ ቀን በፍርድ ቤት ፊት እንዲቀርብ ከፍርድ ቤት የሚላክ ኦፊሴላዊ ትዕዛዝ።',
      usage: 'በፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ 94-105 መሰረት መጥሪያ በአግባቡ ለተከሳሽ መድረሱ መረጋገጥ አለበት።',
    },
    en: {
      term: 'Court Summons',
      synonyms: ['Judicial Summons', 'Notice of Appearance'],
      definition: 'An official judicial writ served upon a defendant or witness requiring appearance before the court on a designated hearing date.',
      usage: 'Civil Procedure Code Articles 94-105 establish mandatory methods of serving a court summons.',
    },
    sourceReference: 'Civil Procedure Code (SDFHH) Arts. 94-105',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code of Ethiopia (SDFHH)',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Articles 94-105',
    },
  },
  {
    id: 'evidence',
    legacyCategory: 'civilCourt',
    domain: 'evidence',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Ragaa',
      synonyms: ['Ragaalee', 'Ragaa Barreeffamaa'],
      definition: 'Wanta dhugaa falmii tokkoo mana murtiitti mirkaneessuuf dhiyaatu (ragaa namaa, ragaa barreeffamaa fi ragaa ogeessaa).',
      usage: 'Bu\'uura SDFHH Keewwata 137 fi 259tiin himataan tarree ragaalee himannaa isaa waliin dhiyeessuu qaba.',
    },
    am: {
      term: 'ማስረጃ',
      synonyms: ['የሰነድ ማስረጃ', 'የማስረዳት ሸክም'],
      definition: 'በፍርድ ቤት ክርክር ውስጥ አንድን ፍሬ ነገር እውነተኛነት ለማረጋገጥ የሚቀርብ የሰነድ፣ የሰው ምስክርነት ወይም የባለሙያ ግኝት።',
      usage: 'በፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ 137 እና 259 መሰረት ማስረጃ ከክስ ወይም ከመልስ ጋር ተያይዞ መቅረብ አለበት።',
    },
    en: {
      term: 'Evidence',
      synonyms: ['Proof', 'Documentary Evidence'],
      definition: 'Testimony, documents, physical exhibits, or expert findings presented in judicial proceedings to prove or disprove alleged material facts.',
      usage: 'Civil Procedure Code Articles 137 and 259 require parties to annex documentary evidence and witness lists with pleadings.',
    },
    sourceReference: 'Civil Procedure Code (SDFHH) Arts. 137, 259 & Civil Code Art. 2001',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code & Civil Code Evidence Provisions',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Arts. 137, 259',
    },
  },
  {
    id: 'witness',
    legacyCategory: 'civilCourt',
    domain: 'evidence',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Ragaa Namaa',
      synonyms: ['Raga-ba\'aa'],
      definition: 'Nama waan ijaan arge ykn gurraan dhagahe kakuudhaan dhaddacha duratti ragaa bahu.',
      usage: 'Heerri Mootummaa FDRE Keewwata 20(4) namni himatame ragaan isa mormu akka dhihaatu fi ragaa ittisaa dhiyeeffachuu mirkaneessa.',
    },
    am: {
      term: 'ምስክር',
      synonyms: ['የሰው ምስክር'],
      definition: 'ያየውን ወይም የሰማውን ፍሬ ነገር በፍርድ ቤት ፊት በመሃላ ቃል የሚሰጥ ሰው።',
      usage: 'በሕገ-መንግሥቱ አንቀጽ 20(4) መሰረት የተከሰሰ ሰው በእሱ ላይ የቀረቡ ምስክሮችን የመመርመርና የራሱን ምስክር የማቅረብ መብት አለው።',
    },
    en: {
      term: 'Witness',
      synonyms: ['Deponent', 'Testifying Witness'],
      definition: 'An individual who testifies under oath or affirmation in court regarding facts personally perceived relevant to the dispute.',
      usage: 'FDRE Constitution Article 20(4) guarantees the right to examine prosecution witnesses and call defense witnesses.',
    },
    sourceReference: 'FDRE Constitution Art. 20(4) & Civil Procedure Code Art. 261',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'FDRE Constitution',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Article 20(4)',
    },
  },
  {
    id: 'jurisdiction',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Aangoo Mana Murtii',
      synonyms: ['Aangoo Abbaa Seerummaa', 'Aangoo Maallaqaa'],
      definition: 'Aangoo seeraan mana murtii tokkoof dhimmoota murtaa\'an (akka akaakuu dhimmaa, hanga maallaqaa fi naannoo) ilaalee murtii kennuuf kenname.',
      usage: 'Aangoon Mana Murtii aangoo dhimmaa (material), aangoo naannoo (local) fi aangoo maallaqaa (pecuniary) of keessaa qaba.',
    },
    am: {
      term: 'የፍርድ ቤት ሥልጣን',
      synonyms: ['የዳኝነት ሥልጣን', 'የገንዘብ ሥልጣን'],
      definition: 'አንድ ፍርድ ቤት በጉዳዩ ዓይነት፣ በገንዘብ መጠን እና በቦታ ክልል መሰረት ክርክሮችን አይቶ የመወሰን ሕጋዊ ስልጣን።',
      usage: 'ፍርድ ቤቱ ጉዳዩን የማየት የሥረ-ነገር፣ የገንዘብ እና የግዛት ሥልጣን እንዳለው በቅድሚያ መረጋገጥ አለበት።',
    },
    en: {
      term: 'Jurisdiction',
      synonyms: ['Judicial Competence', 'Subject-Matter & Pecuniary Jurisdiction'],
      definition: 'The statutory and constitutional legal authority of a court to hear and adjudicate disputes based on subject matter, pecuniary value, and territory.',
      usage: 'Civil Procedure Code Articles 13-31 delineate material, pecuniary, and local jurisdiction of courts.',
    },
    sourceReference: 'Civil Procedure Code (SDFHH) Arts. 13-31 & Proclamation No. 1234/2021',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code of Ethiopia (SDFHH)',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Articles 13-31',
    },
  },
  {
    id: 'appeal',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Ol\'iyyannoo',
      synonyms: ['Oliyyannoo', 'Iyyannoo Ol\'iyyannoo'],
      definition: 'Adeemsa seeraa qaamni murtii mana murtii gadi-aanaatti hin quufne mana murtii ol-aanaatti komii isaa dhiyeessuun murtichi akka fooyya\'u ykn diigamu gaafatu.',
      usage: 'Bu\'uura SDFHH Keewwata 323tiin ol\'iyyannoon murtii dhumaarraa guyyoota 60 keessatti dhiyaachuu qaba.',
    },
    am: {
      term: 'ይግባኝ',
      synonyms: ['የይግባኝ አቤቱታ'],
      definition: 'በዝቅተኛ ፍርድ ቤት በተሰጠ ውሳኔ ቅር የተሰኘ ወገን ውሳኔው እንዲሻሻል ወይም እንዲሻር ለበላይ ፍርድ ቤት የሚያቀርበው ሕጋዊ አቤቱታ።',
      usage: 'በፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ 323 መሰረት የፍትሐብሔር ይግባኝ ውሳኔ በተሰጠ በ60 ቀናት ውስጥ መቅረብ አለበት።',
    },
    en: {
      term: 'Appeal',
      synonyms: ['Appellate Review', 'Memorandum of Appeal'],
      definition: 'A statutory legal proceeding asking a higher court to review, reverse, or modify a final decree or appealable order of a lower court.',
      usage: 'Under Civil Procedure Code Article 323, a civil memorandum of appeal must be filed within 60 days from delivery of judgment.',
    },
    sourceReference: 'Civil Procedure Code (SDFHH) Arts. 320-349',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code of Ethiopia (SDFHH)',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Articles 320-349',
    },
  },
  {
    id: 'judgment_decision',
    legacyCategory: 'civilCourt',
    domain: 'court_procedures',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Murtii',
      synonyms: ['Murtee', 'Murtii Mana Murtii'],
      definition: 'Xumura seeraa fi sababa isaa kan manni murtii ragaa fi seera madaalee falmii dhiyaate irratti kennu.',
      usage: 'Bu\'uura SDFHH Keewwata 182tiin murtiin dhugaa mirkanaa\'e, qabxii falmii fi sababa seeraa ibsuu qaba.',
    },
    am: {
      term: 'ውሳኔ / ፍርድ',
      synonyms: ['ፍርድ', 'ውሳኔ'],
      definition: 'ፍርድ ቤት የቀረቡለትን ክርክሮች፣ ማስረጃዎችና ሕጎች መርምሮ በክሱ ላይ የሚሰጠው የመጨረሻ ወይም ጊዜያዊ የዳኝነት ውሳኔ።',
      usage: 'በፍትሐብሔር ሥነ-ሥርዓት ሕግ አንቀጽ 182 መሰረት ፍርድ የጉዳዩን ጭብጥ፣ የተገኘውን ማስረጃና የሕግ ምክንያቱን ማካተት አለበት።',
    },
    en: {
      term: 'Judgment / Decision',
      synonyms: ['Ruling', 'Decree', 'Verdict'],
      definition: 'The formal judicial determination rendered by a court resolving the contested legal and factual issues between the parties, supported by legal reasoning.',
      usage: 'Civil Procedure Code Article 182 requires every judgment to state the framed issues, findings thereon, and legal reasons.',
    },
    sourceReference: 'Civil Procedure Code (SDFHH) Arts. 180-185',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Procedure Code of Ethiopia (SDFHH)',
      issuingBody: 'Ethiopia',
      identifier: 'Decree No. 52/1965',
      articleOrSection: 'Articles 180-185',
    },
  },
  {
    id: 'statute_of_limitations',
    legacyCategory: 'civilCourt',
    domain: 'civil',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Daangaa Yeroo (Yirgaa)',
      synonyms: ['Yirgaa', 'Darbii Yeroo'],
      definition: 'Daangaa yeroo seeraan taa\'ee, yoo yeroo sana keessatti himannaan hin dhiyaatin mirgi himachuu itti dhorkamu.',
      usage: 'Bu\'uura Koodii Siiviilii Keewwata 1845tiin himannaan waliigaltee irratti hundaa\'e waggaa kudhan (10) booda yirgaan ni dhorkama.',
    },
    am: {
      term: 'የይርጋ ገደብ',
      synonyms: ['ይርጋ', 'የጊዜ ገደብ'],
      definition: 'አንድ መብት ወይም ክስ በሕግ በተወሰነ ጊዜ ውስጥ ካልቀረበ የመከሰስ መብቱ ቀሪ የሚሆንበት ሕጋዊ የጊዜ ገደብ።',
      usage: 'በፍትሐብሔር ሕግ አንቀጽ 1845 መሰረት ከውል የሚመነጭ ክስ በ10 ዓመት ካልቀረበ በይርጋ ይታገዳል።',
    },
    en: {
      term: 'Statute of Limitations (Period of Limitation)',
      synonyms: ['Limitation Period', 'Prescription'],
      definition: 'A statutory time bar after which a claimant may no longer enforce a right or bring a legal action in court.',
      usage: 'Under Civil Code Article 1845, contractual actions are barred after ten years unless another period is specified by law.',
    },
    sourceReference: 'Ethiopian Civil Code of 1960 Art. 1845 & Labor Proclamation Art. 163',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Code of Ethiopia',
      issuingBody: 'Ethiopia',
      identifier: 'Proclamation No. 165/1960',
      articleOrSection: 'Article 1845',
    },
  },
  {
    id: 'compensation_damages',
    legacyCategory: 'commercial',
    domain: 'civil',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Beenyaa',
      synonyms: ['Kaffaltii Beenyaa', 'Beenyaa Miidhaa'],
      definition: 'Kaffaltii maallaqaa miidhaa waliigaltee cabsuun ykn badii al-waliigalteetiin qaqqabe bakka buusuuf kaffalamu.',
      usage: 'Koodiin Siiviilii Keewwata 2090-2091 namni miidhaa geessise beenyaa madaalawaa kaffaluu akka qabu tuma.',
    },
    am: {
      term: 'ካሳ',
      synonyms: ['የጉዳት ካሳ', 'የክፍያ ካሳ'],
      definition: 'በውል መጣስ ወይም ከውል ውጭ በሚደርስ ጉዳት ምክንያት የደረሰውን ኪሳራ ለማካካስ በሕግ ወይም በፍርድ የሚወሰን የገንዘብ ክፍያ።',
      usage: 'በፍትሐብሔር ሕግ አንቀጽ 2090-2091 መሰረት ጉዳት ያደረሰ ሰው በጉዳቱ ልክ ተመጣጣኝ ካሳ የመክፈል ግዴታ አለበት።',
    },
    en: {
      term: 'Compensation / Damages',
      synonyms: ['Indemnity', 'Reparation', 'Civil Damages'],
      definition: 'Monetary reparation awarded by law or judicial decree to restore an injured party for loss caused by breach of contract, unlawful dismissal, or extra-contractual liability.',
      usage: 'Civil Code Articles 2090-2091 require damages to equal the actual damage caused to the victim.',
    },
    sourceReference: 'Civil Code Arts. 1790, 2090-2091 & Labor Proclamation No. 1156/2019 Art. 43',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Code of Ethiopia',
      issuingBody: 'Ethiopia',
      identifier: 'Proclamation No. 165/1960',
      articleOrSection: 'Articles 2090-2091',
    },
  },
  {
    id: 'contract',
    legacyCategory: 'commercial',
    domain: 'civil',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Waliigaltee',
      synonyms: ['Waliigaltee Seeraa'],
      definition: 'Walii galuu namoota lamaa ykn isaa olii mirgoota fi dirqama seera qabeessa ta\'an uumuuf, geeddaruuf ykn dhabamsiisuuf taasifamu.',
      usage: 'Koodii Siiviilii keeyyata 1675 bu\'uura godhachuun waliigalteen seera qabeessi qaamolee gidduutti akka seeraatti hojjeta.',
    },
    am: {
      term: 'ውል (ስምምነት)',
      synonyms: ['ውል', 'ስምምነት'],
      definition: 'በሁለት ወይም ከሁለት በላይ በሆኑ ሰዎች መካከል የሕግ ግዴታዎችን ለመፍጠር፣ ለመለወጥ ወይም ለማቋረጥ የሚደረግ ሕጋዊ ስምምነት።',
      usage: 'በፍትሐብሔር ሕግ ቁጥር 1675 መሰረት ሕጋዊ ውል በተዋዋዮች መካከል እንደ ሕግ ጸንቶ ይቆጠራል።',
    },
    en: {
      term: 'Contract (Agreement)',
      synonyms: ['Contract', 'Binding Agreement'],
      definition: 'An agreement whereby two or more persons promise to create, vary, or extinguish obligations of a proprietary or legal nature.',
      usage: 'Pursuant to Article 1675 of the Ethiopian Civil Code, a contract lawfully formed has the force of law between the contracting parties.',
    },
    sourceReference: 'Civil Code of 1960 Art. 1675',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Code of Ethiopia',
      issuingBody: 'Ethiopia',
      identifier: 'Proclamation No. 165/1960',
      articleOrSection: 'Article 1675',
    },
  },
  {
    id: 'employment_termination',
    legacyCategory: 'labor',
    domain: 'labour',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Waliigaltee Hojii Addaan Kutuu',
      synonyms: ['Hojiirraa Ari\'uu', 'Addaan Kutiinsa Hojii'],
      definition: 'Sababa seera qabeessaan ykn akeekkachiisaan waliigaltee hojjetaa fi hojjechiisaa gidduu jiru xumuruu.',
      usage: 'Labsii 1156/2019 Keeyyata 27 jalatti sababoonni akeekkachiisa malee hojii irraa ari\'uu dandeessisan tarreeffamaniiru.',
    },
    am: {
      term: 'የስራ ውል ማቋረጥ',
      synonyms: ['ከስራ ማሰናበት'],
      definition: 'በሕጋዊ ምክንያት ወይም በማስጠንቀቂያ የአሰሪና ሰራተኛን የስራ ውል ሕጋዊ ግንኙነት ማብቃት።',
      usage: 'በአዋጅ ቁጥር 1156/2011 አንቀጽ 27 ስር ያለማስጠንቀቂያ የስራ ውልን ለማቋረጥ የሚያበቁ ጥፋቶች በዝርዝር ተቀምጠዋል።',
    },
    en: {
      term: 'Termination of Employment Contract',
      synonyms: ['Dismissal', 'Summary Termination'],
      definition: 'The legal cessation of the employment relationship either with advance notice or summarily for lawful statutory causes.',
      usage: 'Article 27 of Labor Proclamation 1156/2019 lists exhaustive statutory grounds for summary dismissal without prior notice.',
    },
    sourceReference: 'Labor Proclamation No. 1156/2019 Arts. 24-30',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Labor Proclamation',
      issuingBody: 'House of Peoples’ Representatives',
      identifier: 'Proclamation No. 1156/2019',
      articleOrSection: 'Articles 24-30',
    },
  },
  {
    id: 'power_of_attorney',
    legacyCategory: 'civilCourt',
    domain: 'civil',
    entryType: 'document_type',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Bakka-Bu\'ummaa (Waraqaa Bakka-Bu\'ummaa)',
      synonyms: ['Bakka Bu\'ummaa', 'Waraqaa Bakka Bu\'iinsaa'],
      definition: 'Aangoo bakka-bu\'aa tokkoof kennamee bakka nama biraa bu\'ee dhimmoota seeraa fi qabeenyaa akka raawwatuuf heeyyamu.',
      usage: 'Bakka-bu\'ummaan waliigalaa fi addaa Waajjira Mirkaneessa Sanadootaatti galmaa\'uu qaba.',
    },
    am: {
      term: 'የውክልና ስልጣን (ውክልና)',
      synonyms: ['ውክልና', 'የውክልና ሰነድ'],
      definition: 'አንድ ሰው በሌላ ሰው ስም ሆኖ ሕጋዊ ተግባራትንና የንብረት አያያዝን እንዲፈጽም የሚያስችል የውክልና ሰነድ።',
      usage: 'የውክልና ስልጣን በሰነዶች ማረጋገጫና ምዝገባ ኤጀንሲ ጸድቆ መመዝገብ ይኖርበታል።',
    },
    en: {
      term: 'Power of Attorney (Agency)',
      synonyms: ['Mandate', 'Authority of Representation'],
      definition: 'A formal legal instrument authorizing an agent to act on behalf of the principal in legal transactions, litigation, or property administration.',
      usage: 'Special and general powers of attorney must be authenticated and registered before the Document Authentication and Registration Agency (DARA).',
    },
    sourceReference: 'Civil Code Arts. 2199-2252',
    sourceDetails: {
      sourceType: 'code',
      title: 'Civil Code of Ethiopia (Agency)',
      issuingBody: 'Ethiopia',
      identifier: 'Proclamation No. 165/1960',
      articleOrSection: 'Articles 2199-2252',
    },
  },
  {
    id: 'bail_guarantee',
    legacyCategory: 'civilCourt',
    domain: 'criminal_procedure',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Wabiilee / Wabii',
      synonyms: ['Wabii', 'Mirga Wabiidhaan Gadhiifamuu'],
      definition: 'Nama himatame ykn qabame tokko hanga murtii dhumaatti qorannoo ykn dhaddacharratti akka dhiyaatu mirkaneessuuf kaffaltii ykn wabii kennamu.',
      usage: 'Heerri Mootummaa FDRE keeyyanni 19(6) himatamaan mirga wabiidhaan gadhiifamuu akka qabu mirkaneessa.',
    },
    am: {
      term: 'ዋስትና',
      synonyms: ['የዋስትና መብት'],
      definition: 'የተጠረጠረ ወይም የተከሰሰ ሰው የፍርድ ሂደቱ እስኪጠናቀቅ ድረስ በነጻ እንዲቆይና በሚጠራበት ጊዜ እንዲቀርብ የሚሰጥ የገንዘብ ወይም የሰው ዋስትና።',
      usage: 'በሕገ-መንግሥቱ አንቀጽ 19(6) መሰረት ተጠርጣሪዎች በዋስትና የመፈታት ሕገ-መንግሥታዊ መብት አላቸው።',
    },
    en: {
      term: 'Bail / Guarantee',
      synonyms: ['Bail Bond', 'Surety Release'],
      definition: 'The temporary release of an accused person awaiting trial, sometimes upon the deposit of a monetary pledge or surety guaranteeing appearance in court.',
      usage: 'Under Article 19(6) of the FDRE Constitution, arrested persons have the fundamental constitutional right to be released on bail except in non-bailable exceptions.',
    },
    sourceReference: 'FDRE Constitution Art. 19(6) & Criminal Procedure Code Art. 63',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'FDRE Constitution',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Article 19(6)',
    },
  },
  {
    id: 'commercial_share_company',
    legacyCategory: 'commercial',
    domain: 'commercial',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia'],
    om: {
      term: 'Aksiyoona / Waldaa Aksiyoonaa',
      synonyms: ['Waldaa Aksiyoonaa'],
      definition: 'Waldaa daldalaa kaappitaalli isaa aksiyoona qoodamee fi itti-gaafatamummaan miseensotaa hamma aksiyoona bitataniin daangeffame.',
      usage: 'Koodii Daldalaa haarawa lakk. 1243/2021 keeyyanni 245 waldaa aksiyoonaa hundeessuuf miseensota yoo xiqqaate shan barbaada.',
    },
    am: {
      term: 'አክሲዮን ማህበር',
      synonyms: ['የአክሲዮን ማኅበር'],
      definition: 'ካፒታሉ በአክሲዮኖች የተከፋፈለና የባለአክሲዮኖቹ ኃላፊነት ባዋጡት አክሲዮን ልክ ብቻ የተወሰነ የንግድ ማህበር።',
      usage: 'በአዲሱ የንግድ ሕግ አዋጅ ቁጥር 1243/2013 አንቀጽ 245 መሰረት አክሲዮን ማህበርን ለማቋቋም ቢያንስ 5 መስራቾች ያስፈልጋሉ።',
    },
    en: {
      term: 'Share Company (Joint Stock Corporation)',
      synonyms: ['Share Company', 'S.C.'],
      definition: 'A commercial business organization whose capital is divided into shares and whose shareholders are liable only to the extent of their share contributions.',
      usage: 'Commercial Code Proclamation No. 1243/2021 Art. 245 requires at least five founding members to incorporate a share company.',
    },
    sourceReference: 'Commercial Code Proclamation No. 1243/2021 Art. 245',
    sourceDetails: {
      sourceType: 'proclamation',
      title: 'Commercial Code of Ethiopia',
      issuingBody: 'House of Peoples’ Representatives',
      identifier: 'Proclamation No. 1243/2021',
      articleOrSection: 'Article 245',
    },
  },
  {
    id: 'caffee_oromiyaa',
    legacyCategory: 'constitutional',
    domain: 'constitutional',
    entryType: 'legal_term',
    jurisdiction: ['Oromia'],
    om: {
      term: 'Caffee Oromiyaa',
      synonyms: ['Caffee', 'Mana Maree Naannoo Oromiyaa'],
      definition: 'Qaama ol-aanaa aangoo seera baasummaa Mootummaa Naannoo Oromiyaa qabu.',
      usage: 'Caffeen Oromiyaa bu\'uura Heera Naannoo Oromiyaa Keewwata 46tiin labsiiwwan naannichaa ni baasa.',
    },
    am: {
      term: 'ጨፌ ኦሮሚያ',
      synonyms: ['የኦሮሚያ ክልል ምክር ቤት'],
      definition: 'የኦሮሚያ ብሔራዊ ክልላዊ መንግሥት ከፍተኛ የሕግ አውጪ አካል (የክልል ምክር ቤት)።',
      usage: 'ጨፌ ኦሮሚያ በክልሉ ሕገ-መንግሥት አንቀጽ 46 መሰረት የክልሉን አዋጆች ያወጣል።',
    },
    en: {
      term: 'Caffee Oromiyaa (Oromia State Council)',
      synonyms: ['Caffee', 'Oromia Regional Council'],
      definition: 'The supreme regional legislative organ of the Oromia National Regional State empowered to enact regional proclamations.',
      usage: 'Under Article 46 of the Revised Constitution of Oromia, Caffee Oromiyaa holds highest legislative authority in the region.',
    },
    sourceReference: 'Revised Constitution of Oromia Proclamation No. 46/2001 Arts. 46-49',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'Revised Constitution of Oromia National Regional State',
      issuingBody: 'Caffee Oromiyaa',
      identifier: 'Proclamation No. 46/2001',
      articleOrSection: 'Articles 46-49',
    },
  },
  {
    id: 'human_rights',
    legacyCategory: 'constitutional',
    domain: 'rights',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Mirgoota Namoommaa',
      synonyms: ['Mirga Namoommaa', 'Mirgoota Bu\'uuraa'],
      definition: 'Mirgoota uumamaa fi kabajamoo namni hundi namummaa isaa qofaan Heera Mootummaa Boqonnaa 3 jalatti qabu kan hin mulqamnee fi hin dabarfamne.',
      usage: 'Heerri Mootummaa FDRE Keewwata 10(1) mirgoonni namoommaa uumama irraa kan maddanii fi kan hin sarbamne ta\'uu ibsa.',
    },
    am: {
      term: 'ሰብአዊ መብቶች',
      synonyms: ['መሠረታዊ ሰብአዊ መብቶች'],
      definition: 'ከሰው ልጅ ተፈጥሮ የሚመነጩ የማይጣሱና የማይገፈፉ፣ በኢ.ፌ.ዲ.ሪ ሕገ-መንግሥት ምዕራፍ 3 እውቅና የተሰጣቸው መብቶች።',
      usage: 'በኢ.ፌ.ዲ.ሪ ሕገ-መንግሥት አንቀጽ 10(1) መሰረት ሰብአዊ መብቶችና ነጻነቶች ከሰው ልጅ ተፈጥሮ የሚመነጩ የማይጣሱና የማይገፈፉ ናቸው።',
    },
    en: {
      term: 'Human Rights',
      synonyms: ['Fundamental Rights', 'Inalienable Rights'],
      definition: 'Inviolable and inalienable rights emanating from human nature, constitutionally guaranteed under Chapter Three of the FDRE Constitution.',
      usage: 'FDRE Constitution Article 10(1) establishes that human rights and freedoms are inviolable and inalienable.',
    },
    sourceReference: 'FDRE Constitution Arts. 10 & 13-28',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'Constitution of the Federal Democratic Republic of Ethiopia',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Articles 10, 13-28',
    },
  },
  {
    id: 'right_to_fair_trial',
    legacyCategory: 'constitutional',
    domain: 'rights',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Mirga Dhaddacha Haqa Qabeessaa',
      synonyms: ['Mirga Dhagahamuu', 'Mirga Murtii Haqaa'],
      definition: 'Mirga namni himatame mana murtii walabaa fi hin loogne duratti yeroo gabaabaa keessatti ifatti dhagahamee ofirraa ittisuu.',
      usage: 'Heerri Mootummaa FDRE Keewwata 20(1) himatamtoonni mana murtii walabaatti dhimmisaanii ifatti akka ilaalamu mirga qabu jedha.',
    },
    am: {
      term: 'የፍትሐዊ ፍርድ ሂደት መብት',
      synonyms: ['በግልጽ ችሎት የመዳኘት መብት'],
      definition: 'የተከሰሰ ሰው በነጻና ገለልተኛ ፍርድ ቤት በተመጣጣኝ ጊዜ ውስጥ በግልጽ ችሎት የመሰማት እና ራሱን የመከላከል ሕገ-መንግሥታዊ መብት።',
      usage: 'በሕገ-መንግሥቱ አንቀጽ 20(1) መሰረት የተከሰሱ ሰዎች ክሳቸው በነጻና ገለልተኛ ፍርድ ቤት በግልጽ እንዲታይላቸው መብት አላቸው።',
    },
    en: {
      term: 'Right to a Fair Trial',
      synonyms: ['Fair Hearing', 'Due Process Rights'],
      definition: 'The constitutional entitlement of an accused or litigant to a public hearing within a reasonable time before an independent and impartial court.',
      usage: 'FDRE Constitution Article 20(1) guarantees accused persons a fair and public trial before an ordinary court of law.',
    },
    sourceReference: 'FDRE Constitution Art. 20(1) & Art. 37',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'Constitution of the Federal Democratic Republic of Ethiopia',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Articles 20(1), 37',
    },
  },
  {
    id: 'right_to_legal_counsel',
    legacyCategory: 'constitutional',
    domain: 'rights',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Mirga Abukaatoo Qabachuu (Mirga Bakka Bu\'insa Seeraa)',
      synonyms: ['Mirga Gorsa Seeraa Argachuu'],
      definition: 'Mirga namni himatame abukaatoo filateen bakka bu\'amuu ykn yoo humnasaa ol ta\'e baasii mootummaatiin abukaatoo ittisaa argachuu.',
      usage: 'Heerri Mootummaa FDRE Keewwata 20(5) himatamaan yoo humnasaa ol ta\'ee haqni kan miidhamu yoo ta\'e abukaatoo mootummaarraa akka argatu tuma.',
    },
    am: {
      term: 'የሕግ ጠበቃ የማግኘት መብት',
      synonyms: ['በጠበቃ የመወከል መብት'],
      definition: 'የተከሰሰ ሰው በመረጠው ጠበቃ የመወከል ወይም አቅም ከሌለውና ፍትሕ የሚጓደል ከሆነ በመንግሥት ወጪ ጠበቃ የማግኘት መብት።',
      usage: 'በሕገ-መንግሥቱ አንቀጽ 20(5) መሰረት የተከሰሱ ሰዎች በመረጡት ጠበቃ የመወከል ወይም በመንግሥት ወጪ ጠበቃ የማግኘት መብት አላቸው።',
    },
    en: {
      term: 'Right to Legal Counsel',
      synonyms: ['Right to Representation', 'Appointed Defense Counsel'],
      definition: 'The constitutional right of accused persons to be represented by legal counsel of their choice or, where indigent and justice requires, at state expense.',
      usage: 'FDRE Constitution Article 20(5) obligates the state to provide defense counsel when an accused cannot afford one and miscarriage of justice would result.',
    },
    sourceReference: 'FDRE Constitution Art. 20(5)',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'Constitution of the Federal Democratic Republic of Ethiopia',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Article 20(5)',
    },
  },
  {
    id: 'presumption_of_innocence',
    legacyCategory: 'constitutional',
    domain: 'rights',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    isCorePinned: true,
    om: {
      term: 'Hanga Balleessaan Mirkanaa\'utti Qulqulluu Ta\'uu (Tilmaama Qulqullummaa)',
      synonyms: ['Mirga Qulqulluu Ta\'ee Lakkaa\'amuu'],
      definition: 'Mirga namni yakkaan himatame kamiyyuu hanga manni murtii ragaan balleessummaa isaa mirkaneessutti akka yakka hin raawwanneetti fudhatamuu.',
      usage: 'Heerri Mootummaa FDRE Keewwata 20(3) namni himatame kamiyyuu hanga murtii balleessummaatti qulqulluu ta\'ee akka ilaalamu tuma.',
    },
    am: {
      term: 'ጥፋተኝነት እስኪረጋገጥ በንጹህነት የመገመት መብት',
      synonyms: ['ንጹህ ሆኖ የመቆጠር መብት'],
      definition: 'ማንኛውም በወንጀል የተከሰሰ ሰው በፍርድ ቤት በማስረጃ ጥፋተኛ መሆኑ እስካልተረጋገጠ ድረስ እንደ ንጹህ የመቆጠር ሕገ-መንግሥታዊ መብት።',
      usage: 'በሕገ-መንግሥቱ አንቀጽ 20(3) መሰረት የተከሰሱ ሰዎች በፍርድ ሂደት ጊዜ ጥፋተኝነታቸው እስኪረጋገጥ ድረስ እንደ ንጹህ የመቆጠር መብት አላቸው።',
    },
    en: {
      term: 'Presumption of Innocence',
      synonyms: ['Innocent Until Proven Guilty'],
      definition: 'The constitutional principle that every accused person has the right to be presumed innocent until proved guilty according to law by sufficient prosecution evidence.',
      usage: 'FDRE Constitution Article 20(3) places the burden of proving guilt beyond legal doubt on the prosecution.',
    },
    sourceReference: 'FDRE Constitution Art. 20(3)',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'Constitution of the Federal Democratic Republic of Ethiopia',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Article 20(3)',
    },
  },
  {
    id: 'property_rights',
    legacyCategory: 'constitutional',
    domain: 'rights',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Mirga Qabeenya Dhuunfaa',
      synonyms: ['Mirga Qabeenya Horachuu'],
      definition: 'Mirga lammiin Itoophiyaa kamiyyuu qabeenya dhuunfaa horachuu, itti fayyadamuu fi dabarsuu akkasumas faayidaa ummataatiif yoo fudhatame beenyaa madaalawaa duraan argachuu.',
      usage: 'Heerri Mootummaa FDRE Keewwata 40(1) fi (8) mirga qabeenya dhuunfaa fi beenyaa madaalawaa mirkaneessa.',
    },
    am: {
      term: 'የግል ንብረት መብት',
      synonyms: ['የንብረት ባለቤትነት መብት'],
      definition: 'ማንኛውም የኢትዮጵያ ዜጋ የግል ንብረት የማፍራት፣ የመጠቀምና የማስተላለፍ፣ እንዲሁም ለሕዝብ ጥቅም ሲወሰድ ተመጣጣኝ ካሳ አስቀድሞ የማግኘት መብት።',
      usage: 'በሕገ-መንግሥቱ አንቀጽ 40(1) እና (8) መሰረት መንግሥት የግል ንብረትን ለሕዝብ ጥቅም ሲወስድ ተመጣጣኝ ካሳ አስቀድሞ መክፈል አለበት።',
    },
    en: {
      term: 'Right to Property',
      synonyms: ['Private Property Rights', 'Ownership Entitlement'],
      definition: 'The constitutional right of citizens to acquire, possess, use, and dispose of private property, and to receive commensurate advance compensation upon lawful expropriation.',
      usage: 'FDRE Constitution Article 40(8) requires payment of commensurate compensation in advance when private property is expropriated for public purposes.',
    },
    sourceReference: 'FDRE Constitution Art. 40 & Expropriation Proclamation No. 1161/2019',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'Constitution of the Federal Democratic Republic of Ethiopia',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995',
      articleOrSection: 'Article 40',
    },
  },
  {
    id: 'workers_rights',
    legacyCategory: 'labor',
    domain: 'rights',
    entryType: 'legal_term',
    jurisdiction: ['Federal Ethiopia', 'Oromia'],
    om: {
      term: 'Mirgoota Hojjettootaa',
      synonyms: ['Mirga Hojjetaa'],
      definition: 'Mirgoota heeraa fi labsiidhaan hojjettootaaf kennaman kanneen akka mindaa walqixaa, yeroo boqonnaa, waldaa hojjettootaa hundeessuu fi nageenya bakka hojii.',
      usage: 'Heerri FDRE Keewwata 42 fi Labsiin 1156/2019 mirgoota bu\'uuraa hojjettootaa bal\'inaan tumu.',
    },
    am: {
      term: 'የሠራተኞች መብቶች',
      synonyms: ['የሠራተኛ መብት'],
      definition: 'በሕገ-መንግሥቱና በአሰሪና ሰራተኛ አዋጅ ለሰራተኞች የተሰጡ እንደ ተመጣጣኝ ክፍያ፣ እረፍት፣ ማህበር የማቋቋምና የስራ ቦታ ደህንነት ያሉ መብቶች።',
      usage: 'የኢ.ፌ.ዲ.ሪ ሕገ-መንግሥት አንቀጽ 42 እና አዋጅ ቁጥር 1156/2011 የሠራተኞችን መብቶች በዝርዝር ይደነግጋሉ።',
    },
    en: {
      term: 'Rights of Labor (Workers’ Rights)',
      synonyms: ['Employee Rights', 'Labor Entitlements'],
      definition: 'Constitutional and statutory entitlements of workers including fair remuneration, rest periods, safe working conditions, and freedom of association.',
      usage: 'FDRE Constitution Article 42 and Labor Proclamation No. 1156/2019 safeguard employees’ collective bargaining and wage rights.',
    },
    sourceReference: 'FDRE Constitution Art. 42 & Labor Proclamation No. 1156/2019',
    sourceDetails: {
      sourceType: 'constitution',
      title: 'FDRE Constitution & Labor Proclamation',
      issuingBody: 'Federal Democratic Republic of Ethiopia',
      identifier: 'Proclamation No. 1/1995 & 1156/2019',
      articleOrSection: 'Article 42',
    },
  },
];

function normalizeForMatch(value: string): string {
  return (value || '').normalize('NFKC').toLowerCase().trim();
}

export function findMatchingFoundationalTerms(
  queryText: string,
  limit = 16
): FoundationalLegalTerm[] {
  const norm = normalizeForMatch(queryText);
  if (!norm) {
    return FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY.filter((t) => t.isCorePinned).slice(0, limit);
  }

  const scored: Array<{ item: FoundationalLegalTerm; score: number }> = [];
  for (const item of FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY) {
    let score = item.isCorePinned ? 1 : 0;
    const candidates = [
      item.id.replace(/_/g, ' '),
      item.domain.replace(/_/g, ' '),
      item.om.term,
      ...item.om.synonyms,
      item.am.term,
      ...item.am.synonyms,
      item.en.term,
      ...item.en.synonyms,
    ];
    for (const candidate of candidates) {
      const c = normalizeForMatch(candidate);
      if (c && norm.includes(c)) {
        score += 5;
      }
    }
    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((entry) => entry.item);
}

const DOMAIN_DISPLAY_LABELS: Record<string, string> = {
  proclamations: 'Proclamations',
  court_procedures: 'Court Procedures',
  rights: 'Rights',
  constitutional: 'Constitutional',
  civil: 'Civil Law',
  civil_procedure: 'Civil Procedure',
  criminal_procedure: 'Criminal Procedure',
  evidence: 'Evidence',
  labour: 'Labour Law',
  commercial: 'Commercial Law',
  administrative: 'Administrative Law',
};

/**
 * Generates an authoritative trilingual terminology reference block injected into AI prompts
 * so generated content consistently uses officially recognized Afaan Oromoo, Amharic, and English terms.
 */
export function buildFoundationalGlossaryPromptBlock(options?: {
  queryText?: string;
  targetLanguages?: GlossaryLanguage[];
  maxEntries?: number;
}): string {
  const maxEntries = options?.maxEntries ?? 20;
  const matched = findMatchingFoundationalTerms(options?.queryText || '', maxEntries);

  // Ensure pinned foundational concepts across Proclamations, Court Procedures, and Rights are represented
  const byId = new Map<string, FoundationalLegalTerm>();
  for (const pinned of FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY.filter((t) => t.isCorePinned)) {
    if (byId.size >= maxEntries) break;
    byId.set(pinned.id, pinned);
  }
  for (const item of matched) {
    if (byId.size >= maxEntries) break;
    byId.set(item.id, item);
  }

  const activeTargets =
    options?.targetLanguages && options.targetLanguages.length > 0
      ? options.targetLanguages
      : (['om', 'am', 'en'] as GlossaryLanguage[]);

  const lines = Array.from(byId.values()).map((entry) => {
    const categoryTag = DOMAIN_DISPLAY_LABELS[entry.domain] || entry.domain;
    const parts: string[] = [];
    if (activeTargets.includes('en') || activeTargets.length > 1) parts.push(`EN: ${entry.en.term}`);
    if (activeTargets.includes('om') || activeTargets.length > 1) parts.push(`OM: ${entry.om.term}`);
    if (activeTargets.includes('am') || activeTargets.length > 1) parts.push(`AM: ${entry.am.term}`);
    if (parts.length === 1) {
      return `• [${categoryTag}] ${entry.en.term} -> ${parts[0]}`;
    }
    return `• [${categoryTag}] ${parts.join(' | ')}`;
  });

  return [
    'OFFICIAL ETHIOPIAN TRILINGUAL LEGAL TERMINOLOGY REFERENCE BASE (MANDATORY CONSISTENCY):',
    'Always use these officially recognized Afaan Oromoo, Amharic (አማርኛ), and English equivalents instead of informal translations:',
    ...lines,
  ].join('\n');
}
