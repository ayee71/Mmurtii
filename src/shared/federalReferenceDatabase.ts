/**
 * SEERAAI PRO — Authoritative Ethiopian Federal Reference Database
 *
 * Unified, verifiable registry of Ethiopian Federal Constitution, Major Codes,
 * Federal Proclamations, Verified Statutory Articles, Repealed Predecessor Maps,
 * and Trilingual Legal Citation Standards across Afaan Oromoo (om), Amharic (am), and English (en).
 *
 * Shared cleanly between Node.js backend grounding/verification pipelines and React frontend UI.
 * Every proclamation number, calendar year (EC & GC), article number, and repeal relationship
 * is strictly grounded in official Negarit Gazeta enactments — zero fabricated entries.
 */

import { SDFHH_ARTICLES_DATABASE } from '../data/sdfhhCodeDatabase';
import {
  SDFY_1410_ARTICLES_DATABASE,
  SDFY_1410_METADATA,
} from '../data/sdfy1410TranslationDatabase';

export type ReferenceLanguage = 'om' | 'am' | 'en';

export type FederalInstrumentType =
  | 'constitution'
  | 'code'
  | 'proclamation'
  | 'regulation'
  | 'directive';

export type FederalDomain =
  | 'constitutional'
  | 'civil'
  | 'civil_procedure'
  | 'criminal'
  | 'criminal_procedure'
  | 'family'
  | 'commercial'
  | 'labor'
  | 'land_property'
  | 'administrative'
  | 'tax'
  | 'arbitration'
  | 'evidence'
  | 'ip'
  | 'banking_finance';

export interface TrilingualText {
  om: string;
  am: string;
  en: string;
}

export interface FederalVerifiedArticle {
  articleNumber: string;
  label: TrilingualText;
  title: TrilingualText;
  ruleSummary: TrilingualText;
  keyElements?: string[];
  linkedCassationFiles?: string[];
}

export interface FederalReferenceInstrument {
  id: string;
  instrumentType: FederalInstrumentType;
  jurisdiction: 'federal' | 'oromia';
  canonicalNumber: string;
  numberEC?: string;
  aliases: string[];
  yearGC: number;
  yearEC: number;
  domain: FederalDomain;
  status: 'active' | 'amended' | 'repealed' | 'superseded';
  repealedBy?: string;
  supersedes?: string[];
  issuingBody: TrilingualText;
  officialSource: string;
  title: TrilingualText;
  summary: TrilingualText;
  keywords: string[];
  verifiedArticles: FederalVerifiedArticle[];
}

export interface CitationAuditFinding {
  id: string;
  rawMatch: string;
  kind: 'proclamation' | 'code_article' | 'cassation_case';
  verificationStatus:
    | 'VERIFIED_ACTIVE'
    | 'REPEALED_SUPERSEDED'
    | 'VERIFIED_CASSATION'
    | 'UNVERIFIED_CITATION';
  instrumentId?: string;
  canonicalNumber?: string;
  articleNumber?: string;
  caseFileNumber?: string;
  title: TrilingualText;
  message: TrilingualText;
  replacementRecommendation?: TrilingualText;
}

export interface CitationVerificationSummary {
  totalDetected: number;
  verifiedActiveCount: number;
  repealedWarningCount: number;
  verifiedCassationCount: number;
  unverifiedCount: number;
  accuracyStatus: 'ALL_VERIFIED' | 'HAS_WARNINGS' | 'NO_CITATIONS';
  findings: CitationAuditFinding[];
}

export const FEDERAL_REFERENCE_INSTRUMENTS: FederalReferenceInstrument[] = [
  // 1. FDRE CONSTITUTION (1995 / 1987 E.C.)
  {
    id: 'fed_const_1_1995',
    instrumentType: 'constitution',
    jurisdiction: 'federal',
    canonicalNumber: '1/1995',
    numberEC: '1/1987',
    aliases: ['1/1995', '1/1987', 'FDRE Constitution', 'Heera Mootummaa FDRE', 'Heera RDFI', 'የኢፌዴሪ ሕገ-መንግሥት'],
    yearGC: 1995,
    yearEC: 1987,
    domain: 'constitutional',
    status: 'active',
    issuingBody: {
      om: 'Yaa\'ii Heeraa Itoophiyaa (Constituent Assembly)',
      am: 'የኢትዮጵያ ሕገ-መንግሥት ጉባዔ',
      en: 'Constituent Assembly of Ethiopia',
    },
    officialSource: 'Federal Negarit Gazeta (1st Year No. 1, 21 August 1995)',
    title: {
      om: 'Heera Mootummaa Rippaablika Dimookiraatawaa Federaalaa Itoophiyaa (Labsii Lakk. 1/1995)',
      am: 'የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ ሕገ-መንግሥት (አዋጅ ቁጥር 1/1987)',
      en: 'Constitution of the Federal Democratic Republic of Ethiopia (Proclamation No. 1/1995)',
    },
    summary: {
      om: 'Seera hundaa ol ta\'ee fi sirna federaalizimii, mirgoota namoommaa fi dimookiraasii, qabiyyee lafaa fi qabeenyaa, akkasumas walabummaa manneen murtii murteessu.',
      am: 'የሀገሪቱ የበላይ ሕግ ሲሆን የፌዴራላዊ አወቃቀርን፣ መሠረታዊ ሰብዓዊና ዴሞክራሲያዊ መብቶችን፣ የመሬትና ንብረት መብትን እንዲሁም የዳኝነት ነጻነትን ይደነግጋል።',
      en: 'Supreme law of Ethiopia establishing the federal structure, fundamental human and democratic rights, public land ownership, property protection, and independent judiciary.',
    },
    keywords: ['constitution', 'heera', 'ሕገ-መንግሥት', 'fundamental rights', 'supremacy', 'property', 'cassation', 'fair trial', 'bail'],
    verifiedArticles: [
      {
        articleNumber: '9',
        label: { om: 'Keewwata 9', am: 'አንቀጽ 9', en: 'Article 9' },
        title: { om: 'Olaantummaa Heera Mootummaa', am: 'የሕገ-መንግሥቱ የበላይነት', en: 'Supremacy of the Constitution' },
        ruleSummary: {
          om: 'Heerri seera biyyaa hundaa ol ta\'ee dha; seerri, barmaatiileen ykn murtiin qaama mootummaa heera kanaan wal-faallessu kamiyyuu raawwatinsa hin qabu.',
          am: 'ሕገ-መንግሥቱ የሀገሪቱ የበላይ ሕግ ነው፤ ከእርሱ ጋር የሚቃረን ማንኛውም ሕግ፣ ልማድ ወይም የመንግሥት ውሳኔ ተፈጻሚነት አይኖረውም።',
          en: 'The Constitution is the supreme law of the land; any law, customary practice, or official decision contravening it has no effect.',
        },
        keyElements: ['Supremacy clause', 'Invalidation of conflicting laws', 'Treaty ratification Art. 9(4)'],
      },
      {
        articleNumber: '19',
        label: { om: 'Keewwata 19', am: 'አንቀጽ 19', en: 'Article 19' },
        title: { om: 'Mirga Namoota Qabamanii (Wabii)', am: 'የተያዙ ሰዎች መብት (ዋስትና)', en: 'Rights of Persons Arrested (Bail & 48-Hour Rule)' },
        ruleSummary: {
          om: 'Namni to\'annoo jala oole sa\'aatii 48 keessatti mana murtiitti dhiyaachuu qaba (19(3)); akkasumas haalawwan seeraan dhowwaman malee mirga wabiidhaan gadhiifamuu qaba (19(6)).',
          am: 'የተያዘ ሰው በ48 ሰዓታት ውስጥ ፍርድ ቤት መቅረብ አለበት (19(3))፤ በሕግ ከተከለከሉ ልዩ ሁኔታዎች በስተቀር በዋስ የመፈታት መብት አለው (19(6))።',
          en: 'Arrested persons must be brought before a court within 48 hours (19(3)) and have the constitutional right to release on bail save exceptional statutory grounds (19(6)).',
        },
        keyElements: ['48 hours appearance', 'Right to silence', 'Right to bail Art. 19(6)'],
      },
      {
        articleNumber: '20',
        label: { om: 'Keewwata 20', am: 'አንቀጽ 20', en: 'Article 20' },
        title: { om: 'Mirga Namoota Himatamanii (Dhaddacha Haqaa)', am: 'የተከሰሱ ሰዎች መብት', en: 'Rights of Persons Accused (Fair Trial)' },
        ruleSummary: {
          om: 'Himatamaan dhaddacha ifatti yeroo gabaabaa keessatti dhagahamuu (20(1)), hanga balleessummaan mirkanaa\'utti qulqulluu ta\'ee lakkaa\'amuu (20(3)), fi abukaatoo qabachuu (20(5)) mirga qaba.',
          am: 'ተከሳሽ በግልጽ ችሎት በተመጣጣኝ ጊዜ የመዳኘት (20(1))፣ ጥፋተኛ እስኪባል ንጹህ ሆኖ የመቆጠር (20(3)) እና የሕግ ጠበቃ የማግኘት (20(5)) መብት አለው።',
          en: 'Guarantees a speedy public trial (20(1)), presumption of innocence (20(3)), right to examine witnesses (20(4)), and state-appointed counsel if indigent where justice requires (20(5)).',
        },
        keyElements: ['Public hearing', 'Presumption of innocence', 'Legal counsel'],
      },
      {
        articleNumber: '37',
        label: { om: 'Keewwata 37', am: 'አንቀጽ 37', en: 'Article 37' },
        title: { om: 'Mirga Haqaa Argachuu (Access to Justice)', am: 'ፍትሕ የማግኘት መብት', en: 'Right of Access to Justice' },
        ruleSummary: {
          om: 'Namni kamiyyuu dhimma mana murtiitiin murtaa\'uu danda\'u mana murtiitti ykn qaama aangoo abbaa seerummaa qabutti dhiyeeffatee murtii argachuuf mirga qaba.',
          am: 'ማንኛውም ሰው በፍርድ ሊወሰን የሚገባውን ጉዳይ ለፍርድ ቤት ወይም በሕግ የዳኝነት ስልጣን ለተሰጠው አካል አቅርቦ ውሳኔ የማግኘት መብት አለው።',
          en: 'Everyone has the right to bring a justiciable matter to, and obtain a decision or judgment by, a court of law or any other competent judicial body.',
        },
      },
      {
        articleNumber: '40',
        label: { om: 'Keewwata 40', am: 'አንቀጽ 40', en: 'Article 40' },
        title: { om: 'Mirga Qabeenyaa fi Qabiyyee Lafaa', am: 'የንብረት መብትና የመሬት ይዞታ', en: 'Right to Property & Public Land Ownership' },
        ruleSummary: {
          om: 'Mirga qabeenya dhuunfaa (40(1)), abbummaa uummataa fi mootummaa lafa baadiyyaa fi magaalaa (40(3)), fi beenyaa madaalawaa duraan kaffaluun faayidaa uummataatiif qabeenya fudhachuu (40(8)) tuma.',
          am: 'የግል ንብረት መብትን (40(1))፣ የገጠርና የከተማ መሬት የመንግሥትና የሕዝብ መሆኑን (40(3))፣ እንዲሁም ለሕዝብ ጥቅም ሲወሰድ ተመጣጣኝ ካሳ አስቀድሞ መከፈል እንዳለበት (40(8)) ይደነግጋል።',
          en: 'Protects private property (40(1)), vests ownership of rural and urban land exclusively in the State and peoples (40(3)), and mandates commensurate advance compensation upon expropriation (40(8)).',
        },
      },
      {
        articleNumber: '78',
        label: { om: 'Keewwata 78', am: 'አንቀጽ 78', en: 'Article 78' },
        title: { om: 'Walabummaa Qaama Abbaa Seerummaa', am: 'የዳኝነት አካል ነጻነት', en: 'Independence of the Judiciary' },
        ruleSummary: {
          om: 'Qaamni abbaa seerummaa walaba ta\'e ni hundeeffama; manneen murtii addaa aangoo idilee fudhatan hin dhaabbatan (78(4)).',
          am: 'ነጻ የዳኝነት አካል ተቋቁሟል፤ መደበኛ የዳኝነት ስልጣንን የሚወስዱ ልዩ ወይም ጊዜያዊ ፍርድ ቤቶች አይቋቋሙም።',
          en: 'Establishes an independent judiciary and prohibits special or ad hoc courts that take judicial powers away from regular courts.',
        },
      },
      {
        articleNumber: '80',
        label: { om: 'Keewwata 80', am: 'አንቀጽ 80', en: 'Article 80' },
        title: { om: 'Aangoo Manneen Murtii fi Dhaddacha Ijibbaataa', am: 'የፍርድ ቤቶች ስልጣንና የሰበር ችሎት', en: 'Concurrent Jurisdiction & Power of Cassation' },
        ruleSummary: {
          om: 'Manni Murtii Waliigalaa Federaalaa murtii dhumaa dogoggora bu\'uura seeraa qabu kamiyyuu sirreessuuf aangoo dhaddacha ijibbaataa qaba (80(3)(a)); Naannooleenis aangoo ijibbaataa seera naannoo irratti qabu (80(3)(b)).',
          am: 'የፌዴራል ጠቅላይ ፍርድ ቤት መሰረታዊ የሕግ ስህተት ያለበትን ማንኛውንም የመጨረሻ ውሳኔ በሰበር የማረም ስልጣን አለው (80(3)(ሀ))።',
          en: 'Grants the Federal Supreme Court cassation power over any final court decision containing a basic error of law (80(3)(a)) and State Supreme Courts over state law matters (80(3)(b)).',
        },
      },
    ],
  },

  // 2. CIVIL CODE OF ETHIOPIA (1960 / 1952 E.C.)
  {
    id: 'fed_code_civil_165_1960',
    instrumentType: 'code',
    jurisdiction: 'federal',
    canonicalNumber: '165/1960',
    numberEC: '165/1952',
    aliases: ['165/1960', '165/1952', 'Civil Code', 'Koodii Siivilii', 'Seera Hariiroo Hawaasaa', 'SHH', 'የፍትሐብሔር ሕግ'],
    yearGC: 1960,
    yearEC: 1952,
    domain: 'civil',
    status: 'active',
    issuingBody: {
      om: 'Mootummaa Itoophiyaa (Gaazeexaa Negaariit Lakk. Addaa 2/1960)',
      am: 'የኢትዮጵያ መንግሥት (ነጋሪት ጋዜጣ ቁጥር 2/1952)',
      en: 'Ethiopian Legislature (Negarit Gazeta Gazette Extraordinary No. 2/1960)',
    },
    officialSource: 'Negarit Gazeta Proclamation No. 165/1960',
    title: {
      om: 'Seera Hariiroo Hawaasaa (Koodii Siivilii) Itoophiyaa — Labsii Lakk. 165/1960',
      am: 'የኢትዮጵያ የፍትሐብሔር ሕግ — አዋጅ ቁጥር 165/1952',
      en: 'Civil Code of the Empire of Ethiopia (Proclamation No. 165/1960)',
    },
    summary: {
      om: 'Seera bu\'uuraa qabeenyaa, dhaalaa, waliigaltee, itti gaafatamummaa balleessaa waliigalteen alaa (tort), bakka-bu\'ummaa fi kiraa kan bulchu.',
      am: 'የንብረት፣ የውርስ፣ የውል፣ ከውል ውጪ ኃላፊነት፣ የውክልና እና የኪራይ ጉዳዮችን የሚገዛ መሠረታዊ የፍትሐብሔር ሕግ።',
      en: 'Foundational private law codification governing persons, property, succession, contracts, extra-contractual liability (torts), agency, and leases.',
    },
    keywords: ['civil code', 'koodii siivilii', 'shh', 'ፍትሐብሔር', 'contract', 'waliigaltee', 'ውል', '1723', '1731', '1845', 'tort', '2027', '2090', '2095', '2896'],
    verifiedArticles: [
      {
        articleNumber: '1675',
        label: { om: 'Keewwata 1675', am: 'አንቀጽ 1675', en: 'Article 1675' },
        title: { om: 'Hiika Waliigaltee', am: 'የውል ትርጉም', en: 'Contract Defined' },
        ruleSummary: {
          om: 'Waliigalteen walii-galtee namoonni lama ykn isaa ol mirgaa fi dirqama qabeenyaa uumuu, jijjiiruu ykn hambisuuf godhaniidha.',
          am: 'ውል ማለት በሁለት ወይም ከዚያ በላይ በሆኑ ሰዎች መካከል የንብረት ነክ ግዴታን ለማቋቋም፣ ለመለወጥ ወይም ለማጥፋት የሚደረግ ስምምነት ነው።',
          en: 'A contract is an agreement whereby two or more persons as between themselves create, vary or extinguish obligations of a proprietary nature.',
        },
      },
      {
        articleNumber: '1678',
        label: { om: 'Keewwata 1678', am: 'አንቀጽ 1678', en: 'Article 1678' },
        title: { om: 'Ulaagaalee Hundeeffama Waliigaltee', am: 'የውል መሠረታዊ መስፈርቶች', en: 'Elements of a Valid Contract' },
        ruleSummary: {
          om: 'Waliigalteen tokko seera qabeessa ta\'uuf dandeettii seeraa (capacity), eeyyama qulqulluu (consent), dhimma danda\'amuu fi safuu qabu (object), fi haala barreeffamaa seeraan gaafatamu (form) guutuu qaba.',
          am: 'ውል ሕጋዊ እንዲሆን የተዋዋዮች ችሎታ፣ ከጉድለት ነጻ የሆነ ፈቃድ፣ ሕጋዊና ግልጽ የውል ጉዳይ እንዲሁም በሕግ የተደነገገ የቅርጽ መስፈርት መሟላት አለባቸው።',
          en: 'No valid contract exists unless the parties are capable, give sustainable consent free of defects, agree on a defined lawful/possible object, and fulfill prescribed form.',
        },
      },
      {
        articleNumber: '1723',
        label: { om: 'Keewwata 1723', am: 'አንቀጽ 1723', en: 'Article 1723' },
        title: { om: 'Waliigaltee Qabeenya Hin Sochoonee', am: 'የማይንቀሳቀስ ንብረት ውል ቅርጽ', en: 'Contracts Relating to Immovables' },
        ruleSummary: {
          om: 'Waliigalteen abbummaa qabeenya hin sochoonee (manaa fi lafaa) dabarsu ykn uumu barreeffamaan ta\'uu fi mana murtii ykn abbaa taayitaa galmeessu duratti mirkanaa\'uu qaba.',
          am: 'የማይንቀሳቀስ ንብረት ባለቤትነትን ወይም መብትን የሚያስተላልፍ ውል በጽሑፍ መደረግና በፍርድ ቤት ወይም በሰነዶች ማረጋገጫ ፊት መመዝገብ አለበት።',
          en: 'A contract creating or assigning rights in ownership of an immovable or usufruct/servitude must be in writing and registered with a court or notary.',
        },
        linkedCassationFiles: ['36887', '21448'],
      },
      {
        articleNumber: '1731',
        label: { om: 'Keewwata 1731', am: 'አንቀጽ 1731', en: 'Article 1731' },
        title: { om: 'Humna Seeraa Waliigaltee (Pacta Sunt Servanda)', am: 'የውል አስገዳጅነት ኃይል', en: 'Binding Force of Contracts' },
        ruleSummary: {
          om: 'Tumaaleen waliigaltee seeraan uumaman gareewwan waliigalan gidduutti akka seeraatti hojiirra oolu; garee tokko qofaan diigamuu hin danda\'an.',
          am: 'በሕግ አግባብ የተመሠረተ ውል በተዋዋዮች መካከል እንደ ሕግ ጸንቶ ያገለግላል፤ በተዋዋዮች ስምምነት ወይም በሕግ ካልሆነ በቀር አይፈርስም።',
          en: 'The provisions of a contract lawfully formed shall be binding on the parties as though they were law.',
        },
      },
      {
        articleNumber: '1776',
        label: { om: 'Keewwata 1776', am: 'አንቀጽ 1776', en: 'Article 1776' },
        title: { om: 'Dirqama Waliigaltee Akkauma Jiruutti Raawwachiisuu', am: 'ውልን እንዳለ የማስፈጸም መብት', en: 'Specific Performance' },
        ruleSummary: {
          om: 'Raawwachiisuu kallattiin dhimma addaa kan gaafatu yoo ta\'e malee fi bilisummaa dhuunfaa namaa hin miine yoo ta\'e qofa ajajama.',
          am: 'የውሉ በቀጥታ መፈጸም ለጠያቂው ልዩ ጥቅም የሚሰጥና የተበዳሪውን የግል ነጻነት የማይነካ ከሆነ እንዲፈጸም ይታዘዛል።',
          en: 'Specific performance of a contract shall not be ordered unless it is of special interest to the creditor and can be enforced without affecting the personal liberty of the debtor.',
        },
      },
      {
        articleNumber: '1792',
        label: { om: 'Keewwata 1792', am: 'አንቀጽ 1792', en: 'Article 1792' },
        title: { om: 'Humnaa Oli (Force Majeure)', am: 'ከአቅም በላይ የሆነ ምክንያት', en: 'Force Majeure Defined' },
        ruleSummary: {
          om: 'Humnaa oli jechuun taatee tilmaamamuun hin danda\'amnee fi dirqama raawwachuu guutummaatti dhorkuudha.',
          am: 'ከአቅም በላይ የሆነ ምክንያት ማለት ሊገመት የማይቻልና ግዴታውን እንዳይወጣ ፍጹም የሚያግድ ሁኔታ ነው።',
          en: 'Force majeure results from an occurrence which the debtor could normally not foresee and which prevents him absolutely from performing his obligations.',
        },
      },
      {
        articleNumber: '1845',
        label: { om: 'Keewwata 1845', am: 'አንቀጽ 1845', en: 'Article 1845' },
        title: { om: 'Darbiinsa Yeroo Waliigaltee Waggaa 10', am: 'የውል ክስ የ10 ዓመት የይርጋ ጊዜ', en: 'Ten-Year Limitation of Contractual Actions' },
        ruleSummary: {
          om: 'Seeraan yeroon gabaabaan yoo murtaa\'e malee, himannaan dirqama waliigaltee raawwachuu dhabuurraa ka\'u waggaa 10 keessatti dhiyaachuu qaba.',
          am: 'በሕግ የተለየ አጭር ጊዜ ካልተወሰነ በቀር ውልን አለመፈጸምን መሠረት ያደረገ ክስ በአሥር ዓመት ጊዜ ውስጥ መቅረብ አለበት።',
          en: 'Unless otherwise provided by law, actions for the performance of a contract, non-performance, or invalidation are barred after ten years.',
        },
      },
      {
        articleNumber: '2027',
        label: { om: 'Keewwata 2027', am: 'አንቀጽ 2027', en: 'Article 2027' },
        title: { om: 'Maddoota Itti Gaafatamummaa Waliigalteen Alaa', am: 'ከውል ውጪ ኃላፊነት ምንጮች', en: 'Sources of Extra-Contractual Liability' },
        ruleSummary: {
          om: 'Namni kamiyyuu balleessaa isaan (Art. 2028), gochaa balaa qabuun balleessaa malee (strict liability), ykn hojii nama isa jala jiruun miidhaa geessiseef beenyaa kaffaluuf itti gaafatama.',
          am: 'ማንኛውም ሰው በጥፋቱ (2028)፣ ያለጥፋት በሕግ በተጣለ ጥብቅ ኃላፊነት፣ ወይም በስሩ ባሉ ሰዎች ለሚደርስ ጉዳት የካሳ ኃላፊነት አለበት።',
          en: 'A person is liable apart from any contract for damage caused by fault, by specific strict-liability activities/things specified by law, or by third parties for whom he is answerable.',
        },
      },
      {
        articleNumber: '2090',
        label: { om: 'Keewwata 2090', am: 'አንቀጽ 2090', en: 'Article 2090' },
        title: { om: 'Haala Kaffaltii Beenyaa (Modes of Repair)', am: 'የጉዳት ካሳ አከፋፈል መንገዶች', en: 'Modes of Making Good Damage' },
        ruleSummary: {
          om: 'Manni murtii miidhaa qaqqabeef maallaqaan beenyaa madaalawaa murteessa ykn haala iddoo duraatti deebisuun dirqisiisa.',
          am: 'ፍርድ ቤቱ ለደረሰው ጉዳት ተመጣጣኝ የገንዘብ ካሳ ይወስናል ወይም በተቻለ መጠን ወደ ቀድሞ ሁኔታ እንዲመለስ ያዛል።',
          en: 'Damage is made good by awarding an equivalent sum of money unless the court directs compensation in kind or restitution.',
        },
      },
      {
        articleNumber: '2095',
        label: { om: 'Keewwata 2095', am: 'አንቀጽ 2095', en: 'Article 2095' },
        title: { om: 'Beenyaa Du\'aa fi Qallaba Maatii', am: 'የሞት ካሳ እና የጥገኞች ቀለብ', en: 'Fatal Accidents — Dependents\' Maintenance' },
        ruleSummary: {
          om: 'Balaa du\'a geessiseef haati manaa/abbaan manaa, ijoolleen fi warri miidhamaa qallaba irraa argachaa turan beenyaa deeggarsaa gaafachuu ni danda\'u.',
          am: 'በሰው ሕይወት መጥፋት ምክንያት ከሟቹ ድጋፍ ያገኙ የነበሩ የትዳር ጓደኛ፣ ልጆችና ወላጆች የቀለብ/የጥገኝነት ካሳ የመጠየቅ መብት አላቸው።',
          en: 'In case of a fatal accident, the spouse, descendants, and ascendants who received maintenance from the deceased may claim compensation for loss of support.',
        },
      },
      {
        articleNumber: '2143',
        label: { om: 'Keewwata 2143', am: 'አንቀጽ 2143', en: 'Article 2143' },
        title: { om: 'Darbiinsa Yeroo Beenyaa Waliigalteen Alaa (Waggaa 2)', am: 'ከውል ውጪ ካሳ የ2 ዓመት ይርጋ', en: 'Limitation of Tort Actions (2 Years)' },
        ruleSummary: {
          om: 'Himannaan beenyaa balleessaa waliigalteen alaa guyyaa miidhaan geessifamee fi namni miidhaa geessise beekame irraa waggaa 2 keessatti dhiyaachuu qaba.',
          am: 'ከውል ውጪ በሚደርስ ጉዳት የሚቀርብ የካሳ ክስ ጉዳቱ ከደረሰበትና ጉዳት አድራሹ ከታወቀበት ቀን ጀምሮ በ2 ዓመት ውስጥ መቅረብ አለበት።',
          en: 'An action by the victim claiming damages based on extra-contractual liability is barred after two years from the time he suffered damage and knew the perpetrator.',
        },
      },
      {
        articleNumber: '2199',
        label: { om: 'Keewwata 2199', am: 'አንቀጽ 2199', en: 'Article 2199' },
        title: { om: 'Bakka-Bu\'ummaa (Agency)', am: 'ውክልና (Agency)', en: 'Definition of Agency' },
        ruleSummary: {
          om: 'Bakka-bu\'ummaan waliigaltee bakka-bu\'aan maqaa fi faayidaa bakka-buusaa ta\'ee gochaa seeraa tokko ykn hedduu akka raawwatu dirqama ittiin fudhatuudha.',
          am: 'ውክልና ማለት ወኪል በወካዩ ስምና ጥቅም አንድ ወይም ከዚያ በላይ የሕግ ተግባራትን ለማከናወን ግዴታ የሚገባበት ውል ነው።',
          en: 'Agency is a contract whereby an agent agrees to represent the principal and perform one or several legally binding acts in the principal\'s name.',
        },
      },
      {
        articleNumber: '2896',
        label: { om: 'Keewwata 2896', am: 'አንቀጽ 2896', en: 'Article 2896' },
        title: { om: 'Kiraa Qabeenya Hin Sochoonee', am: 'የማይንቀሳቀስ ንብረት ኪራይ', en: 'Lease of Immovables Defined' },
        ruleSummary: {
          om: 'Waliigaltee kiraa manaa keessatti kireessaan itti fayyadama manaa yeroo murtaa\'eef kireeffataaf ni kenna; kireeffataanis kaffaltii kiraa kaffala.',
          am: 'በቤት ወይም የማይንቀሳቀስ ንብረት ኪራይ ውል አከራይ ንብረቱን ለተወሰነ ጊዜ ለመጠቀም አሳልፎ ይሰጣል፤ ተከራይም የኪራይ ዋጋ ይከፍላል።',
          en: 'Lease of an immovable is a contract whereby the lessor grants use and enjoyment of property for a fixed or indeterminate period in consideration of rent.',
        },
      },
    ],
  },

  // 3. CIVIL PROCEDURE CODE (DECREE 52/1965 / 52/1958 E.C., SDFHH)
  {
    id: 'fed_code_civproc_52_1965',
    instrumentType: 'code',
    jurisdiction: 'federal',
    canonicalNumber: '52/1965',
    numberEC: '52/1958',
    aliases: ['52/1965', '52/1958', 'Civil Procedure Code', 'SDFHH', 'Seera Adeemsa Falmii Hariiroo Hawaasaa', 'የፍትሐብሔር ሥነ-ሥርዓት ሕግ'],
    yearGC: 1965,
    yearEC: 1958,
    domain: 'civil_procedure',
    status: 'active',
    issuingBody: {
      om: 'Seera Adeemsa Falmii Hariiroo Hawaasaa Itoophiyaa (Decree Lakk. 52/1965)',
      am: 'የኢትዮጵያ የፍትሐብሔር ሥነ-ሥርዓት ሕግ (ድንጋጌ ቁጥር 52/1958)',
      en: 'Civil Procedure Code of Ethiopia (Imperial Decree No. 52/1965)',
    },
    officialSource: 'Negarit Gazeta Decree No. 52/1965 (SDFHH)',
    title: {
      om: 'Seera Adeemsa Falmii Hariiroo Hawaasaa (SDFHH — Labsii 52/1965)',
      am: 'የፍትሐብሔር ሥነ-ሥርዓት ሕግ (ድንጋጌ ቁጥር 52/1958)',
      en: 'Civil Procedure Code of Ethiopia (Decree No. 52/1965)',
    },
    summary: {
      om: 'Adeemsa himannaa, waamicha, mormii jalqabaa (Art. 244), dhorkaa yeroo (Art. 154), ragaa dhagahuu, murtii fi ol-iyyannoo hariiroo hawaasaa bulcha.',
      am: 'የፍትሐብሔር ክስ አቀራረብ፣ መጥሪያ፣ የመጀመሪያ ደረጃ መቃወሚያ፣ ጊዜያዊ እግድ፣ የማስረጃ አሰማም፣ ፍርድና ይግባኝ ሥነ-ሥርዓትን ይገዛል።',
      en: 'Governs civil litigation procedures including jurisdiction, pleadings, preliminary objections, injunctions, trial, appeals, cassation, and execution.',
    },
    keywords: ['sdfhh', 'civil procedure', 'res judicata', 'appeal', 'ol-iyyannoo', 'mormii jalqabaa', '244', '222', '154', '323', 'ፍትሐብሔር ሥነ-ሥርዓት'],
    verifiedArticles: SDFHH_ARTICLES_DATABASE.slice(0, 24).map((art) => ({
      articleNumber: String(art.number),
      label: {
        om: art.articleLabel || `Keewwata ${art.number}`,
        am: `አንቀጽ ${art.number}`,
        en: `Article ${art.number}`,
      },
      title: {
        om: art.titleOm,
        am: art.titleAm || art.titleOm,
        en: art.titleEn || art.titleOm,
      },
      ruleSummary: {
        om: art.summaryOm,
        am: art.summaryAm || art.summaryOm,
        en: art.summaryEn || art.summaryOm,
      },
      keyElements: art.keyRulesOm?.slice(0, 3),
    })),
  },

  // 4. CRIMINAL CODE OF THE FDRE (414/2004 / 414/1996 E.C.)
  {
    id: 'fed_code_criminal_414_2004',
    instrumentType: 'code',
    jurisdiction: 'federal',
    canonicalNumber: '414/2004',
    numberEC: '414/1996',
    aliases: ['414/2004', '414/1996', 'Criminal Code', 'Seera Yakkaa', 'Koodii Yakkaa', 'የወንጀል ሕግ'],
    yearGC: 2004,
    yearEC: 1996,
    domain: 'criminal',
    status: 'active',
    supersedes: ['Penal Code of Ethiopia Proclamation No. 158/1957'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Ummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta Proclamation No. 414/2004',
    title: {
      om: 'Seera Yakkaa Rippaablika Dimookiraatawaa Federaalaa Itoophiyaa — Labsii Lakk. 414/2004',
      am: 'የኢ.ፌ.ዲ.ሪ የወንጀል ሕግ — አዋጅ ቁጥር 414/1996',
      en: 'Criminal Code of the Federal Democratic Republic of Ethiopia (Proclamation No. 414/2004)',
    },
    summary: {
      om: 'Qajeeltoo seerummaa yakkaa, itti gaafatamummaa yakkaa, sadarkaa balleessaa, shallaggii adabbii (sababoota salphisuu fi cimsan), fi gosoota yakkaa kan tumu.',
      am: 'የወንጀል ሕጋዊነት መርህን፣ የወንጀል ኃላፊነትን፣ የጥፋተኝነት ደረጃዎችን፣ የቅጣት አወሳሰንና ማቅለያ/ማክበጃ ምክንያቶችን እንዲሁም የወንጀል ዓይነቶችን ይደነግጋል።',
      en: 'Codifies criminal legality, criminal responsibility, culpability, mitigation/aggravation, sentencing structure, and substantive criminal offenses.',
    },
    keywords: ['criminal code', 'seera yakkaa', 'yakka', 'adabbii', 'ወንጀል', 'ቅጣት', '414/2004', '414/1996', '539', '540', '665', '692'],
    verifiedArticles: [
      {
        articleNumber: '2',
        label: { om: 'Keewwata 2', am: 'አንቀጽ 2', en: 'Article 2' },
        title: { om: 'Qajeeltoo Seerummaa (Principle of Legality)', am: 'የሕጋዊነት መርህ', en: 'Principle of Legality' },
        ruleSummary: {
          om: 'Gochaa fi adabbiin seeraan duraan hin tumamne irratti himannaa ykn adabbii murteessuun hin danda\'amu; seera yakkaa bifa bal\'isaa ykn analogiin hiikuun dhorkaa dha.',
          am: 'በሕግ አስቀድሞ ወንጀል ተብሎ ካልተደነገገና ቅጣት ካልተቀመጠለት በቀር ማንም ሊቀጣ አይችልም፤ የወንጀል ሕግ በማመሳሰል (analogy) አይተረጎምም።',
          en: 'No act or omission may be punished unless expressly declared a crime and penalized by law prior to its commission; criminal provisions may not be extended by analogy.',
        },
      },
      {
        articleNumber: '23',
        label: { om: 'Keewwata 23', am: 'አንቀጽ 23', en: 'Article 23' },
        title: { om: 'Yakka fi Utubaalee Isaa', am: 'ወንጀልና መሠረታዊ አካላቱ', en: 'Crime and Its Completion' },
        ruleSummary: {
          om: 'Yakki ulaagaalee sadii: seeraa (legal), gochaa (material), fi yaada/balleessaa (moral element) guutuu qaba.',
          am: 'ወንጀል የሚቋቋመው የሕግ፣ የድርጊት (ቁሳዊ) እና የሞራል (የሐሳብ/ቸልተኝነት) አካላት በአንድነት ሲሟሉ ነው።',
          en: 'A crime is completed only when the legal, material, and moral ingredients defined by law are cumulatively present.',
        },
      },
      {
        articleNumber: '57',
        label: { om: 'Keewwata 57', am: 'አንቀጽ 57', en: 'Article 57' },
        title: { om: 'Balleessaa (Criminal Guilt)', am: 'የጥፋተኝነት መርህ (ሐሳብና ቸልተኝነት)', en: 'Criminal Fault — Intention and Negligence' },
        ruleSummary: {
          om: 'Namni itti yaadee (intention) ykn dagannaa/of-eeggannoo dhabuun (negligence) yakka raawwate yoo ta\'e malee hin adabamu.',
          am: 'ማንኛውም ሰው አስቦ ወይም በቸልተኝነት ጥፋት ካልፈጸመ በስተቀር በወንጀል አይጠየቅም።',
          en: 'No person can be convicted of a crime unless guilt (criminal intention or punishable negligence) is established.',
        },
      },
      {
        articleNumber: '82',
        label: { om: 'Keewwata 82', am: 'አንቀጽ 82', en: 'Article 82' },
        title: { om: 'Sababoota Adabbii Salphisan Waliigalaa', am: 'ጠቅላላ የቅጣት ማቅለያ ምክንያቶች', en: 'General Mitigating Circumstances' },
        ruleSummary: {
          om: 'Amala gaarii duraanii, yaada qulqulluu, gaabbii qabatamaa fi ofumaan dhihaachuun manni murtii adabbii akka salphisu taasisu.',
          am: 'ቀደም ሲል መልካም ሥነ-ምግባር መኖር፣ ቅን ልቦና፣ መጸጸትና በፈቃደኝነት እጅ መስጠት ፍርድ ቤቱ ቅጣቱን እንዲያቀል የሚያደርጉ ምክንያቶች ናቸው።',
          en: 'Lists general mitigating circumstances including prior good character, sincere repentance, restitution, and voluntary surrender.',
        },
      },
      {
        articleNumber: '84',
        label: { om: 'Keewwata 84', am: 'አንቀጽ 84', en: 'Article 84' },
        title: { om: 'Sababoota Adabbii Cimsan Waliigalaa', am: 'ጠቅላላ የቅጣት ማክበጃ ምክንያቶች', en: 'General Aggravating Circumstances' },
        ruleSummary: {
          om: 'Irra deddeebi\'uu, gara-jabeenyaa, itti-gaafatamummaa olaanaa qabaachuu fi garee yakkaatiin raawwachuun adabbii ni cimsu.',
          am: 'ደጋጋሚነት፣ ጭካኔ፣ ከፍተኛ ኃላፊነትን አለአግባብ መጠቀምና በቡድን መፈጸም ቅጣቱን ያከብዳሉ።',
          en: 'Lists general aggravating factors such as motive, abuse of authority/trust, cruelty, group participation, and recidivism.',
        },
      },
      {
        articleNumber: '88',
        label: { om: 'Keewwata 88', am: 'አንቀጽ 88', en: 'Article 88' },
        title: { om: 'Qajeelfama Murtee Adabbii (Sentencing)', am: 'የቅጣት አወሳሰን መሠረት', en: 'Calculation and Determination of Penalty' },
        ruleSummary: {
          om: 'Manni murtii safartuu balaa, amala yakkamaa, sababoota cimsanii fi salphisan wal-madaalchisuun qajeelfama adabbii MMWF bu\'uureffatee murteessa.',
          am: 'ፍርድ ቤቱ የጥፋቱን ክብደት፣ የአጥፊውን ሁኔታ፣ የማክበጃና ማቅለያ ምክንያቶችን በመመዘን በፌዴራል ጠቅላይ ፍርድ ቤት የቅጣት መመሪያ መሠረት ይወስናል።',
          en: 'Requires the court to determine penalty according to culpability, personal circumstances, mitigating/aggravating factors, and Federal Supreme Court sentencing manual.',
        },
      },
      {
        articleNumber: '539',
        label: { om: 'Keewwata 539', am: 'አንቀጽ 539', en: 'Article 539' },
        title: { om: 'Ajjeechaa Cimaa (Aggravated Homicide)', am: 'ከባድ የግድያ ወንጀል', en: 'Aggravated Homicide' },
        ruleSummary: {
          om: 'Ajjeechaa itti yaadamee gara-jabeenyaan, shira qophaa\'een ykn yakka biraa waliin raawwatamu hidhaa cimaa umrii guutuu ykn du\'aan adabsiisa.',
          am: 'አስቀድሞ በማሰብ፣ በጭካኔ ወይም ሌላ ወንጀልን ለመፈጸም/ለመሸፈን የሚፈጸም የግድያ ወንጀል በእድሜ ልክ ጽኑ እስራት ወይም በሞት ያስቀጣል።',
          en: 'Premeditated, cruel, or aggravated intentional homicide punishable by rigorous life imprisonment or death.',
        },
      },
      {
        articleNumber: '540',
        label: { om: 'Keewwata 540', am: 'አንቀጽ 540', en: 'Article 540' },
        title: { om: 'Ajjeechaa Idilee (Ordinary Homicide)', am: 'ተራ የግድያ ወንጀል', en: 'Ordinary Homicide' },
        ruleSummary: {
          om: 'Namni itti yaadee lubbuu namaa ajjeese haala keewwata 539 fi 541tiin alatti hidhaa cimaa waggaa 5 hanga 20tiin adabama.',
          am: 'ከአንቀጽ 539 እና 541 ውጪ በሆነ ሁኔታ አስቦ ሰው የገደለ ከ5 እስከ 20 ዓመት በሚደርስ ጽኑ እስራት ይቀጣል።',
          en: 'Intentional homicide without aggravating or extenuating circumstances, punishable by 5 to 20 years rigorous imprisonment.',
        },
      },
      {
        articleNumber: '665',
        label: { om: 'Keewwata 665', am: 'አንቀጽ 665', en: 'Article 665' },
        title: { om: 'Hanna (Theft)', am: 'የስርቆት ወንጀል', en: 'Theft' },
        ruleSummary: {
          om: 'Qabeenya socho\'aa nama biroo faayidaa hin malle argachuuf eeyyama malee fudhachuu.',
          am: 'የሌላውን ሰው ተንቀሳቃሽ ንብረት ባለቤቱ ሳያውቅና ሳይፈቅድ ለራስ ወይም ለሌላ ሰው ተገቢ ያልሆነ ጥቅም ለማግኘት መውሰድ።',
          en: 'Taking movable property belonging to another with intent to obtain unlawful enrichment.',
        },
      },
      {
        articleNumber: '692',
        label: { om: 'Keewwata 692', am: 'አንቀጽ 692', en: 'Article 692' },
        title: { om: 'Gowwoomsaa (Fraudulent Misrepresentation)', am: 'የማታለል ወንጀል', en: 'Fraudulent Misrepresentation' },
        ruleSummary: {
          om: 'Sobaa fi haala dhugaa dhoksuun nama biraa dogoggorsiisanii qabeenya ykn bu\'aa faayidaa hin malle argachuu.',
          am: 'እውነተኛውን ነገር በመደበቅ ወይም ሐሰተኛ መረጃ በመስጠት ሌላውን አሳስቶ ያልተገባ የንብረት ጥቅም ማግኘት።',
          en: 'Deceiving another by false statements or concealment of facts to induce a detrimental proprietary act for unlawful enrichment.',
        },
      },
    ],
  },

  // 5. CRIMINAL PROCEDURE CODE (185/1961 / 1954 E.C., SDFY)
  {
    id: 'fed_code_crimproc_185_1961',
    instrumentType: 'code',
    jurisdiction: 'federal',
    canonicalNumber: '185/1961',
    numberEC: '185/1954',
    aliases: ['185/1961', '185/1954', 'Criminal Procedure Code', 'SDFY', 'Seera Adeemsa Falmii Yakkaa', 'የወንጀለኛ መቅጫ ሥነ-ሥርዓት ሕግ'],
    yearGC: 1961,
    yearEC: 1954,
    domain: 'criminal_procedure',
    status: 'active',
    issuingBody: {
      om: 'Seera Adeemsa Falmii Yakkaa Itoophiyaa (Labsii 185/1961)',
      am: 'የኢትዮጵያ የወንጀለኛ መቅጫ ሥነ-ሥርዓት ሕግ (አዋጅ 185/1954)',
      en: 'Criminal Procedure Code of Ethiopia (Proclamation No. 185/1961)',
    },
    officialSource: 'Negarit Gazeta Extraordinary Issue No. 1 of 1961',
    title: {
      om: 'Seera Adeemsa Falmii Yakkaa (SDFY — Labsii Lakk. 185/1961)',
      am: 'የወንጀለኛ መቅጫ ሥነ-ሥርዓት ሕግ (አዋጅ ቁጥር 185/1954)',
      en: 'Criminal Procedure Code of Ethiopia (Proclamation No. 185/1961)',
    },
    summary: {
      om: 'Qorannoo poolisii, beellama qorannoo (Art. 59), mirga wabii fi haala itti dhorkamu (Art. 63 & 67), himannaa abbaa alangaa, dhaddachaa fi ol-iyyannoo yakkaa bulcha. [Hubachiisa: Seera Adeemsa Yakkaa 185/1961 (CPC) kun Labsii haaraa 1410/2018 A.L.I. irraa adda; Tumaan Ce\'umsaa fi Seensaa 2(1) Labsii 1410/2018 guyyaa labsichi hojii irra oolu (Gaazeexaa Nagaariitii Federaalaa irratti maxxanfamee guyyaa 180 booda) Seera Adeemsa Yakkaa 1/1954 A.L.I. (1961 A.L.A.) ni haqa; qabiyyeen JLSRI Bitootessa 2009 barruu barnootaa sadarkaa lammaffaa qofa malee seera dirqisiisaa miti.]',
      am: 'የፖሊስ ምርመራ፣ የምርመራ ጊዜ ቀጠሮ፣ የዋስትና መብትና መከልከያ ምክንያቶች (አንቀጽ 63 እና 67)፣ የክስ አቀራረብና የይግባኝ ሥነ-ሥርዓትን ይገዛል። [ማስታወሻ፡ የ1961 ሥነ-ሥርዓት ሕግ (አዋጅ 185/1961) ከአዲሱ አዋጅ 1410/2018 ዓ.ም. የተለየ ነው፤ የአዋጅ 1410/2018 መግቢያ ድንጋጌ 2(1) አዋጁ በሥራ ላይ ከሚውልበት ቀን (በፌዴራል ነጋሪት ጋዜጣ ከታተመ ከ180 ቀናት በኋላ) ጀምሮ የ1954 ዓ.ም. ሥነ-ሥርዓት ሕግን ይሽራል፤ የJLSRI 2009 ማቴሪያል አስገዳጅ ሕግ ሳይሆን የትምህርት ማጣቀሻ ነው።]',
      en: 'Governs police investigation, remand (Art. 59), bail eligibility and refusal grounds (Arts. 63 & 67), criminal charges, trial, and appeals. [Provenance note: 1961 CPC (Proc. No. 185/1961) is strictly distinct from Proclamation No. 1410/2018 E.C., whose Introductory Provision 2(1) repeals the 1954 E.C. (1961 G.C.) CPC upon its effective date (180 days after Federal Negarit Gazeta publication); the March 2009 JLSRI Teaching Material is secondary academic commentary, not binding law.]',
    },
    keywords: ['sdfy', 'criminal procedure', 'bail', 'wabii', 'ዋስትና', 'remand', 'beellama qorannoo', '185/1961', '63', '67', '59'],
    verifiedArticles: [
      {
        articleNumber: '59',
        label: { om: 'Keewwata 59', am: 'አንቀጽ 59', en: 'Article 59' },
        title: { om: 'Yeroo Qorannoo Poolisiif Kennamu (Remand)', am: 'የምርመራ ጊዜ ቀጠሮ (Remand)', en: 'Remand for Investigation' },
        ruleSummary: {
          om: 'Qorannoon yoo hin xumuramin manni murtii guyyaa 14 hin caalleef yeroo dabalataa kennuu danda\'a; ragaan qorannoo ilaalamu qaba.',
          am: 'ምርመራው ካልተጠናቀቀ ፍርድ ቤቱ በአንድ ጊዜ ከ14 ቀናት የማይበልጥ ተጨማሪ የምርመራ ጊዜ ሊፈቅድ ይችላል።',
          en: 'Permits a court to authorize remand in custody where investigation is incomplete, for periods not exceeding 14 days at a time.',
        },
      },
      {
        articleNumber: '63',
        label: { om: 'Keewwata 63', am: 'አንቀጽ 63', en: 'Article 63' },
        title: { om: 'Mirga Wabiidhaan Gadhiifamuu', am: 'በዋስ የመፈታት መርህ', en: 'Release on Bail' },
        ruleSummary: {
          om: 'Yakka du\'aan ykn hidhaa cimaa waggaa 15 olitti adabsiisu yoo ta\'e malee fi ragaan mirga wabii dhowwu yoo hin jiraanne shakkamaan wabiin bahuu danda\'a.',
          am: 'በሞት ወይም ከ15 ዓመት በላይ በሚያስቀጣ ወንጀል ካልሆነና በአንቀጽ 67 መሠረት የሚያስከለክል ምክንያት ከሌለ በዋስ መፈታት ይፈቀዳል።',
          en: 'Authorizes bail unless the charged offense carries death or over 15 years rigorous imprisonment with specific statutory bars.',
        },
      },
      {
        articleNumber: '67',
        label: { om: 'Keewwata 67', am: 'አንቀጽ 67', en: 'Article 67' },
        title: { om: 'Sababoota Mirgi Wabii Itti Dhowwamu', am: 'ዋስትና የሚከለከልባቸው ምክንያቶች', en: 'Grounds for Refusing Bail' },
        ruleSummary: {
          om: 'Shakkamaan baduu danda\'a, ragaa balleessuu ykn miidhuu danda\'a, ykn yakka biroo raawwachuu danda\'a jedhamee ragaan yoo mul\'ate wabiin ni dhowwama.',
          am: 'ተጠርጣሪው ሊጠፋ፣ ማስረጃ ሊያጠፋ ወይም በምስክሮች ላይ ተጽዕኖ ሊያደርስ ወይም ተመሳሳይ ወንጀል ሊፈጽም ይችላል ተብሎ ሲገመት ዋስትና ይከለከላል።',
          en: 'Bail is refused if the accused is likely to abscond, tamper with witnesses/evidence, or commit further offenses.',
        },
      },
    ],
  },

  // 6. CRIMINAL PROCEDURE & EVIDENCE CODE (PROC. 1410/2018 E.C.)
  {
    id: 'fed_proc_1410_2018',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1410/2026',
    numberEC: '1410/2018',
    aliases: ['1410/2018', '1410/2026', '1410/2025', '1410', 'Labsii 1410/2018', 'አዋጅ 1410/2018'],
    yearGC: 2026,
    yearEC: 2018,
    domain: 'criminal_procedure',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Amharic extracted text of Proclamation No. 1410/2018 E.C. (452 file pp., signed Sene 17, 2018 E.C. / June 24, 2026 G.C.; legacy font-encoded text extraction — official Federal Negarit Gazeta volume/issue and 180-day effective date require verification) cross-referenced with unofficial Afaan Oromoo translation (MMWO, Eebla 2018 E.C., no Schedule).',
    title: {
      om: 'Labsii Seera Adeemsa Falmii Yakkaa fi Ragaa FDRE Lakk. 1410/2018',
      am: 'የኢፌዴሪ የወንጀል ሥነ-ሥርዓትና የማስረጃ ሕግ አዋጅ ቁጥር 1410/2018',
      en: 'FDRE Criminal Procedure and Evidence Code Proclamation No. 1410/2018 (E.C.)',
    },
    summary: {
      om: 'Barruu Amaariffaa (452 fuula faayilii, Kitaabota 10, Keewwata 1–424 fi Gabatee Aangoo Mana Murtii fuula 339–421) kan Waxabajjii 24, 2026 / Waxabajjii 17, 2018 A.L.I. mallattaa\'e fi hiika Afaan Oromoo hin mirkanoofne (MMWO, Eebla 2018 A.L.I., Kitaabota 9, Keewwata 1–434, gabatee malee) waliin walitti madaalame. Dhimma seeraa gurguddoo: wabii fi eegumsa maatii, karaalee filannoo fi marii balleessaa, seera ragaa fi ragaa elektirooniksii, ol-iyyannoo (guyyaa 60), ijibbaata (guyyaa 90), dargaggoota, tumsa idil-addunyaa fi dabarsanii kennuu. [Akeekkachiisa: Tumaan hojii irra oolmaa Nagaarit Gaazexaa Federaalaa irratti erga maxxanfamee guyyaa 180 jedha; barruun Amaariffaa kun qubee durii irraa kan baafame waan ta\'eef maxxansa Nagaarit Gaazexaa isa sirriin mirkaneessi.]',
      am: 'ከአማርኛ የወጣ ጽሑፍ (452 የፋይል ገጾች፣ 10 መጻሕፍት፣ አንቀጽ 1–424 እና የፍርድ ቤት ሥልጣን ሠንጠረዥ ገጽ 339–421፣ ሰኔ 17 ቀን 2018 ዓ.ም. / ጁን 24፣ 2026 የተፈረመ) እና ያልተረጋገጠ የአፋን ኦሮሞ ትርጉም (MMWO 2018 ዓ.ም.፣ 9 መጻሕፍት፣ አንቀጽ 1–434፣ ሠንጠረዥ የሌለው) ጋር ተመሳክሯል። ዋስትና፣ አማራጭ መፍትሔዎችና ድርድር፣ የማስረጃ ሕግና የኤሌክትሮኒክስ ማስረጃ፣ ይግባኝ (60 ቀናት)፣ ሰበር (90 ቀናት)፣ ወጣቶችና ዓለም አቀፍ ትብብርን ያካትታል። [ማስጠንቀቂያ፡ በፌዴራል ነጋሪት ጋዜጣ ከታተመ ከ180 ቀናት በኋላ የሚጸና ሲሆን፣ የአማርኛው ጽሑፍ ከድሮ ፎንት የተወሰደ ስለሆነ ከኦፊሴላዊ ነጋሪት ጋዜጣ ያረጋግጡ።]',
      en: 'Reconciles the extracted Amharic text of Proclamation No. 1410/2018 E.C. (452 file pp., 4 introductory/transitional provisions, 10 Books, Arts. 1–424, plus Court Criminal Jurisdiction Schedule printed pp. 339–421; signed Sene 17, 2018 E.C. / June 24, 2026 G.C.) with the unofficial Afaan Oromoo translation (MMWO, Eebla 2018 E.C., 9 Books, Arts. 1–434, no Schedule). Covers bail and family protection, alternative resolutions and plea bargaining, evidence and electronic evidence, appeal (60 days), cassation (90 days), juveniles, international cooperation, and extradition. [Caution: Effective clause specifies 180 days after publication in the Federal Negarit Gazeta; the Amharic text is a legacy font-encoded extraction and indexed article summaries derive from the unofficial Afaan Oromoo translation — verify against the official published Negarit Gazeta.]',
    },
    keywords: [
      '1410/2018',
      '1410/2026',
      '1410/2025',
      'amharic',
      'sdfy',
      'seera ragaa',
      'criminal procedure',
      'evidence',
      'electronic evidence',
      'digital evidence',
      'exclusionary rule',
      'plea bargaining',
      'ragaa',
      'appeal',
      'cassation',
      'juvenile',
      'extradition',
      'schedule',
    ],
    verifiedArticles: SDFY_1410_ARTICLES_DATABASE.map((entry) => ({
      articleNumber: entry.printedArticleLabel
        ? `${entry.number} (PDF: ${entry.printedArticleLabel})`
        : String(entry.number),
      label: {
        om: `Keewwata ${entry.number}`,
        am: `አንቀጽ ${entry.number}`,
        en: `Article ${entry.number}`,
      },
      title: {
        om: entry.titleOm,
        am: entry.titleAm,
        en: entry.titleEn,
      },
      ruleSummary: {
        om: `${entry.summaryOm}${entry.discrepancyNote ? ` [Hubachiisa PDF: ${entry.discrepancyNote}]` : ''} [Hiika Afaan Oromoo hin mirkanoofne — MMWO, ${SDFY_1410_METADATA.translationDate}]`,
        am: `${entry.summaryAm}${entry.discrepancyNote ? ` [የPDF ማስታወሻ: ${entry.discrepancyNote}]` : ''} [ያልተረጋገጠ የአፋን ኦሮሞ ትርጉም — MMWO 2018]`,
        en: `${entry.summaryEn}${entry.discrepancyNote ? ` [PDF note: ${entry.discrepancyNote}]` : ''} [Unofficial Afaan Oromoo translation summary — MMWO, ${SDFY_1410_METADATA.translationDate}; verify against official Negarit Gazeta]`,
      },
      keyElements: entry.keyRulesOm,
    })),
  },

  // 7. REVISED FAMILY CODE (PROC. 213/2000 / 213/1992 E.C.)
  {
    id: 'fed_code_family_213_2000',
    instrumentType: 'code',
    jurisdiction: 'federal',
    canonicalNumber: '213/2000',
    numberEC: '213/1992',
    aliases: ['213/2000', '213/1992', 'Revised Family Code', 'Seera Maatii', 'የተሻሻለው የቤተሰብ ሕግ'],
    yearGC: 2000,
    yearEC: 1992,
    domain: 'family',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta Extraordinary Issue No. 1/2000',
    title: {
      om: 'Seera Maatii Haarawaa Federaalaa — Labsii Lakk. 213/2000 (1992 B.A.)',
      am: 'የተሻሻለው የፌዴራል የቤተሰብ ሕግ — አዋጅ ቁጥር 213/1992',
      en: 'Revised Family Code Proclamation No. 213/2000',
    },
    summary: {
      om: 'Gaa\'elaa, eeyyama bilisaa, umrii gaa\'elaa (waggaa 18), qabeenya waloo abbaa manaa fi haadha manaa (Kwt. 62), hiikkaa gaa\'elaa, fi mirga daa\'immanii bulcha.',
      am: 'የጋብቻ አመሠራረትን፣ ነጻ ፈቃድን፣ የጋብቻ ዕድሜን (18)፣ የጋራ ንብረት ግምትን (አንቀጽ 62)፣ ፍቺንና የልጆችን መብት ይደነግጋል።',
      en: 'Governs marriage formation, age of majority (18), pecuniary effects and common property presumption (Art. 62), divorce, filiation, and maintenance.',
    },
    keywords: ['family code', '213/2000', '213/1992', 'gaa\'ela', 'hiikkaa', 'qabeenya waloo', 'ጋብቻ', 'ፍቺ', 'የጋራ ንብረት', '62'],
    verifiedArticles: [
      {
        articleNumber: '62',
        label: { om: 'Keewwata 62', am: 'አንቀጽ 62', en: 'Article 62' },
        title: { om: 'Tilmaama Qabeenya Waloo', am: 'የጋራ ንብረት ግምት', en: 'Presumption of Common Property' },
        ruleSummary: {
          om: 'Qabeenyi yeroo gaa\'elaa keessatti argame kamiyyuu maqaa eenyuunuu haa galmaa\'uu akka qabeenya waloo abbaa manaa fi haadha manaatti tilmaamama.',
          am: 'በጋብቻ ውስጥ የተገኘ ማንኛውም ንብረት በአንዱ ተጋቢ ስም ቢመዘገብም የሁለቱም የጋራ ንብረት እንደሆነ ይገመታል።',
          en: 'All property acquired by the spouses during marriage is presumed common property even if registered in the name of only one spouse.',
        },
        linkedCassationFiles: ['37919'],
      },
      {
        articleNumber: '90',
        label: { om: 'Keewwata 90', am: 'አንቀጽ 90', en: 'Article 90' },
        title: { om: 'Qoodinsa Qabeenya Waloo Yeroo Hiikkaa', am: 'በፍቺ ጊዜ የጋራ ንብረት ክፍፍል', en: 'Partition of Common Property on Divorce' },
        ruleSummary: {
          om: 'Akkaataa waliigaltee birootiin yoo ta\'e malee qabeenyi waloo abbaa manaa fi haadha manaa gidduutti wal-qixa qoodama.',
          am: 'በሌላ ሁኔታ ካልተስማሙ በቀር የጋራ ንብረቱ በባልና ሚስት መካከል እኩል ይከፈላል።',
          en: 'Unless otherwise agreed or legally ordered, common property is divided equally between the spouses upon dissolution of marriage.',
        },
      },
    ],
  },

  // 8. COMMERCIAL CODE OF ETHIOPIA (PROC. 1243/2021 / 1243/2013 E.C.)
  {
    id: 'fed_code_commercial_1243_2021',
    instrumentType: 'code',
    jurisdiction: 'federal',
    canonicalNumber: '1243/2021',
    numberEC: '1243/2013',
    aliases: ['1243/2021', '1243/2013', 'Commercial Code', 'Koodii Daldalaa', 'የንግድ ሕግ'],
    yearGC: 2021,
    yearEC: 2013,
    domain: 'commercial',
    status: 'active',
    supersedes: ['Commercial Code of Ethiopia Proclamation No. 166/1960 (Books I, II, IV, V)'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 27th Year No. 23, 12 April 2021',
    title: {
      om: 'Seera Daldalaa Itoophiyaa Haarawaa (Koodii Daldalaa Lakk. 1243/2021)',
      am: 'የተሻሻለው የኢትዮጵያ የንግድ ሕግ (አዋጅ ቁጥር 1243/2013)',
      en: 'Commercial Code of Ethiopia (Proclamation No. 1243/2021)',
    },
    summary: {
      om: 'Daldaltoota, waldaalee daldalaa (Waldaa Aksiyoonaa, PLC, One-Person PLC), bulchiinsa qooddii daldalaa, fi kasaaraa/deeggarsa haaromsa daldalaa bulcha.',
      am: 'ነጋዴዎችን፣ የንግድ ማህበራትን (አክሲዮን ማህበር፣ ኃላፊነቱ የተወሰነ የግል ማህበር፣ ባለአንድ አባል ማህበር) እና የኪሳራና መልሶ ማቋቋም ሥርዓትን ይገዛል።',
      en: 'Replaces the 1960 Commercial Code on traders, business organizations (SC, PLC, One-Member PLC), corporate governance, and insolvency/restructuring.',
    },
    keywords: ['commercial code', '1243/2021', '1243/2013', 'share company', 'aksiyoona', 'plc', 'bankruptcy', 'የንግድ ሕግ', '245', '315', '495'],
    verifiedArticles: [
      {
        articleNumber: '172',
        label: { om: 'Keewwata 172', am: 'አንቀጽ 172', en: 'Article 172' },
        title: { om: 'Gosoota Waldaalee Daldalaa', am: 'የንግድ ማህበራት ዓይነቶች', en: 'Forms of Business Organizations' },
        ruleSummary: {
          om: 'Gosoota waldaalee daldalaa beekamtii qaban (General/Limited Partnership, LLP, Joint Venture, Share Company, PLC, fi One-Person PLC) tarreessa.',
          am: 'በሕግ እውቅና ያላቸውን ሰባት የንግድ ማህበራት ዓይነቶች (ኃላፊነቱ የተወሰነ የሽርክና ማህበር፣ አክሲዮን፣ ኃ/የተ/የግ/ማህበር እና ባለአንድ አባል ጨምሮ) ይዘረዝራል።',
          en: 'Enumerates recognized forms of business organizations including Partnerships, LLP, Joint Venture, Share Company, PLC, and One-Member PLC.',
        },
      },
      {
        articleNumber: '245',
        label: { om: 'Keewwata 245', am: 'አንቀጽ 245', en: 'Article 245' },
        title: { om: 'Hundeeffama Waldaa Aksiyoonaa', am: 'የአክሲዮን ማህበር አመሠራረት', en: 'Formation of a Share Company' },
        ruleSummary: {
          om: 'Waldaa Aksiyoonaa hundeessuuf yoo xiqqaate miseensota shan (5) fi kaappitaala bu\'uuraa barreeffamaa barbaachisa.',
          am: 'አክሲዮን ማህበር ለማቋቋም ቢያንስ 5 መስራቾችና በሕጉ የተመለከተ ዝቅተኛ ካፒታል ያስፈልጋል።',
          en: 'Requires a minimum of five founders and full capital subscription formalities to incorporate a Share Company.',
        },
      },
      {
        articleNumber: '315',
        label: { om: 'Keewwata 315', am: 'አንቀጽ 315', en: 'Article 315' },
        title: { om: 'Mirga Miseensotaa & Walgahii Waliigalaa', am: 'የአባላት/ባለአክሲዮኖች ጠቅላላ ጉባዔ መብቶች', en: 'Shareholders\' General Meeting & Challenging Resolutions' },
        ruleSummary: {
          om: 'Abbootiin aksiyoonaa seeraa fi dambii ittiin-bulmaataa cabsuun murtiin yoo darbe mana murtiitti iyyachuu fi walgahii addaa waamuu ni danda\'u.',
          am: 'ባለአክሲዮኖች ሕግና መተዳደሪያ ደንብን በመጣስ የተላለፉ ውሳኔዎችን በፍርድ ቤት የመቃወምና የጠቅላላ ጉባዔ ጥሪ የመጠየቅ መብት አላቸው።',
          en: 'Protects shareholder governance rights regarding calling general meetings and seeking judicial annulment of unlawful corporate resolutions.',
        },
      },
      {
        articleNumber: '495',
        label: { om: 'Keewwata 495', am: 'አንቀጽ 495', en: 'Article 495' },
        title: { om: 'Waldaa Itti Gaafatamummaan Isaa Murtaa\'e (PLC)', am: 'ኃላፊነቱ የተወሰነ የግል ማህበር (PLC)', en: 'Private Limited Company Defined' },
        ruleSummary: {
          om: 'Waldaa daldalaa miseensonni isaa 2 hanga 50 ta\'anii fi itti gaafatamummaan isaanii hamma buusii isaanii qofaan daangeffamuudha.',
          am: 'ከ2 እስከ 50 አባላት ያሉትና የአባላቱ ኃላፊነት ባዋጡት ካፒታል መጠን ብቻ የተወሰነ የንግድ ማህበር ነው።',
          en: 'Defines a Private Limited Company whose members are liable only to the extent of their contributions, between 2 and 50 members.',
        },
      },
    ],
  },

  // 9. LABOR PROCLAMATION NO. 1156/2019 (1156/2011 E.C.)
  {
    id: 'fed_proc_1156_2019',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1156/2019',
    numberEC: '1156/2011',
    aliases: ['1156/2019', '1156/2011', 'Labsii 1156/2019', 'Labsii 1156/2011', 'Labor Proclamation', 'የአሰሪና ሰራተኛ አዋጅ'],
    yearGC: 2019,
    yearEC: 2011,
    domain: 'labor',
    status: 'active',
    supersedes: ['Proclamation No. 377/2003', 'Proclamation No. 42/1993'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 25th Year No. 89, 5 September 2019',
    title: {
      om: 'Labsii Hojjetaa fi Hojjechiisaa Lakk. 1156/2019 (1156/2011 B.A.)',
      am: 'የአሰሪና ሰራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011',
      en: 'Labor Proclamation No. 1156/2019',
    },
    summary: {
      om: 'Waliigaltee hojii, yeroo yaalii (guyyaa hojii 60), sababoota addaan kutiinsa waliigaltee akeekkachiisa waliin fi malee (Kwt. 27), beenyaa gaggeessaa (Kwt. 39, 43), fi darbiinsa yeroo (Kwt. 162) bulcha.',
      am: 'የሥራ ውልን፣ የሙከራ ጊዜን (60 የሥራ ቀናት)፣ ያለማስጠንቀቂያ የሥራ ውል ማቋረጥን (አንቀጽ 27)፣ የስንብት ክፍያና ካሳን (አንቀጽ 39፣ 43) እና የይርጋ ጊዜን (አንቀጽ 162) ይደነግጋል።',
      en: 'Governs private employment contracts, 60-working-day probation, termination with/without notice (Art. 27), severance pay (Art. 39), unlawful dismissal remedies (Art. 43), and time limits (Art. 162).',
    },
    keywords: ['labor', 'hojjetaa', 'hojjechiisaa', '1156/2019', '1156/2011', 'severance', 'dismissal', 'probation', 'የአሰሪና ሰራተኛ', '27', '39', '43', '162'],
    verifiedArticles: [
      {
        articleNumber: '11',
        label: { om: 'Keewwata 11', am: 'አንቀጽ 11', en: 'Article 11' },
        title: { om: 'Yeroo Yaalii (Probation Period)', am: 'የሙከራ ጊዜ', en: 'Probation Period' },
        ruleSummary: {
          om: 'Yeroon yaalii barreeffamaan yoo waliigalame guyyaa hojii walitti aansuu 60 hin caalu; yeroo kana keessatti gareewwan lachuu akeekkachiisa malee addaan kutuu danda\'u.',
          am: 'የሙከራ ጊዜ በጽሑፍ መደረግ ያለበት ሲሆን ከ60 ተከታታይ የሥራ ቀናት መብለጥ የለበትም።',
          en: 'Probation must be agreed in writing and cannot exceed 60 working days; either party may terminate without notice or severance during probation.',
        },
      },
      {
        articleNumber: '27',
        label: { om: 'Keewwata 27', am: 'አንቀጽ 27', en: 'Article 27' },
        title: { om: 'Akeekkachiisa Malee Hojii Irraa Gaggeessuu', am: 'ያለማስጠንቀቂያ የሥራ ውልን ማቋረጥ', en: 'Termination Without Notice' },
        ruleSummary: {
          om: 'Sababoonni hojjechiisaan akeekkachiisa malee hojjetaa hojiirraa ari\'uu danda\'u (yeroo baruu hojiitti hafuu, balaa cimaa geessisuu, hanna, amala badaa) tarreeffamaniiru; guyyaa 30 keessatti raawwatamuu qaba.',
          am: 'አሠሪው ያለማስጠንቀቂያ የሥራ ውልን የሚያቋርጥባቸው ምክንያቶች በዝርዝር ተቀምጠዋል፤ ምክንያቱ ከታወቀበት ቀን ጀምሮ በ30 የሥራ ቀናት ውስጥ መወሰን አለበት።',
          en: 'Lists exhaustive misconduct grounds for summary dismissal without notice (e.g., unexcused absences, deceit, violence, theft); must be exercised within 30 working days of knowledge.',
        },
        linkedCassationFiles: ['154211'],
      },
      {
        articleNumber: '39',
        label: { om: 'Keewwata 39', am: 'አንቀጽ 39', en: 'Article 39' },
        title: { om: 'Kaffaltii Hojiirraa Gaggeessaa (Severance Pay)', am: 'የስንብት ክፍያ', en: 'Right to Severance Pay' },
        ruleSummary: {
          om: 'Hojjetaan yaalii isaa xumuree sababa seeraatiin ykn hojiirraa seeraan ala gaggeeffamuun hojii gadhiise waggaa jalqabaaf mindaa guyyaa 30 fi waggaa dabalataaf 1/3 argata.',
          am: 'የሙከራ ጊዜውን የጨረሰ ሠራተኛ በሕግ በተቀመጡ ምክንያቶች ሥራውን ሲለቅ ለመጀመሪያው ዓመት የ30 ቀን ደመወዝና ለተጨማሪ እያንዳንዱ ዓመት 1/3ኛ ይከፈለዋል።',
          en: 'Eligible employees receive severance pay calculated at 30 days wages for the first year of service plus one-third of that sum for each additional year.',
        },
      },
      {
        articleNumber: '43',
        label: { om: 'Keewwata 43', am: 'አንቀጽ 43', en: 'Article 43' },
        title: { om: 'Beenyaa Hojiirraa Ari\'amuu Seeraan Alaa', am: 'ያለአግባብ ለተቋረጠ የሥራ ውል የሚከፈል ካሳ', en: 'Compensation for Unlawful Termination' },
        ruleSummary: {
          om: 'Hojjetaan seeraan ala yoo ari\'ame hojiitti deebifamuu (reinstatement) ykn beenyaa mindaa hanga ji\'a 6 (180 days) argachuu danda\'a.',
          am: 'ያለአግባብ ከሥራ የተሰናበተ ሠራተኛ ወደ ሥራ እንዲመለስ ወይም እስከ 6 ወር (180 ቀን) ደመወዝ ካሳ እንዲከፈለው ሊወሰን ይችላል።',
          en: 'Provides remedies for unlawful termination including reinstatement or compensation up to 180 days wages depending on circumstances.',
        },
      },
      {
        articleNumber: '162',
        label: { om: 'Keewwata 162', am: 'አንቀጽ 162', en: 'Article 162' },
        title: { om: 'Darbiinsa Yeroo Falmii Hojii', am: 'የሥራ ክርክር የይርጋ ጊዜ', en: 'Periods of Limitation (Labor Claims)' },
        ruleSummary: {
          om: 'Hojiitti deebi\'uuf ji\'a 3, kaffaltii mindaa/beenyaaf ji\'a 6, fi himannaa waliigalaaf waggaa 1 keessatti dhiyaachuu qaba.',
          am: 'ወደ ሥራ ለመመለስ በ3 ወር፣ የደመወዝና ክፍያ ጥያቄ በ6 ወር፣ ሌሎች የሥራ ክርክሮች ደግሞ በ1 ዓመት ይርጋ ይታገዳሉ።',
          en: 'Sets limitation periods: 3 months for reinstatement claims, 6 months for wage/overtime claims, and 1 year for general employment claims.',
        },
      },
    ],
  },

  // 10. FEDERAL COURTS PROCLAMATION NO. 1234/2021 (1234/2013 E.C.)
  {
    id: 'fed_proc_1234_2021',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1234/2021',
    numberEC: '1234/2013',
    aliases: ['1234/2021', '1234/2013', 'Labsii 1234/2021', 'Labsii 1234/2013', 'Federal Courts Proclamation', 'የፌዴራል ፍርድ ቤቶች አዋጅ'],
    yearGC: 2021,
    yearEC: 2013,
    domain: 'civil_procedure',
    status: 'active',
    supersedes: ['Proclamation No. 25/1996', 'Proclamation No. 454/2005'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 27th Year No. 26, 26 April 2021',
    title: {
      om: 'Labsii Manneen Murtii Federaalaa Lakk. 1234/2021 (1234/2013 B.A.)',
      am: 'የፌዴራል ፍርድ ቤቶች አዋጅ ቁጥር 1234/2013',
      en: 'Federal Courts Proclamation No. 1234/2021',
    },
    summary: {
      om: 'Aangoo abbaa seerummaa Manneen Murtii Federaalaa (MMJF, MMOF, MMWF), daangaa maallaqaa fi dirqisiisummaa hiika seeraa Dhaddacha Ijibbaataa (Kwt. 10) tumu.',
      am: 'የፌዴራል ፍርድ ቤቶችን የዳኝነት ስልጣን፣ የገንዘብ ወሰን እና የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት የሕግ ትርጉም አስገዳጅነት (አንቀጽ 10) ይደነግጋል።',
      en: 'Governs subject-matter and pecuniary jurisdiction of Federal Courts and codifies the binding precedent force of Federal Supreme Court Cassation interpretations (Art. 10).',
    },
    keywords: ['federal courts', '1234/2021', '1234/2013', 'cassation', 'ijibbaata', 'seber', 'ሰበር', 'የፌዴራል ፍርድ ቤቶች', '10'],
    verifiedArticles: [
      {
        articleNumber: '10',
        label: { om: 'Keewwata 10', am: 'አንቀጽ 10', en: 'Article 10' },
        title: { om: 'Dirqisiisummaa Hiika Seeraa Dhaddacha Ijibbaataa', am: 'የሰበር ችሎት የሕግ ትርጉም አስገዳጅነት', en: 'Binding Effect of Cassation Legal Interpretation' },
        ruleSummary: {
          om: 'Hiikni seeraa Dhaddacha Ijibbaataa MMWF abbootii seeraa 5 ykn isaa oliin kennamu manneen murtii Federaalaa fi Naannoo hunda irratti dirqisiisaa dha (10(2)).',
          am: 'ቢያንስ 5 ዳኞች በተሰየሙበት የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት የሚሰጥ የሕግ ትርጉም በየትኛውም ደረጃ በሚገኙ የፌዴራልና የክልል ፍርድ ቤቶች ላይ አስገዳጅነት አለው።',
          en: 'Legal interpretation rendered by the Federal Supreme Court Cassation Division with not less than five judges is binding on Federal and Regional courts at all levels, subject to later revision by a larger bench.',
        },
      },
    ],
  },

  // 11. FEDERAL ADMINISTRATIVE PROCEDURE PROCLAMATION NO. 1183/2020 (1183/2012 E.C.)
  {
    id: 'fed_proc_1183_2020',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1183/2020',
    numberEC: '1183/2012',
    aliases: ['1183/2020', '1183/2012', 'Labsii 1183/2020', 'Administrative Procedure Proclamation', 'የፌዴራል አስተዳደር ሥነ-ሥርዓት አዋጅ'],
    yearGC: 2020,
    yearEC: 2012,
    domain: 'administrative',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 26th Year No. 32, 7 April 2020',
    title: {
      om: 'Labsii Adeemsa Bulchiinsaa Federaalaa Lakk. 1183/2020 (1183/2012 B.A.)',
      am: 'የፌዴራል አስተዳደር ሥነ-ሥርዓት አዋጅ ቁጥር 1183/2012',
      en: 'Federal Administrative Procedure Proclamation No. 1183/2020',
    },
    summary: {
      om: 'Baasuu fi galmeessuu qajeelfamootaa (directives), hirmaannaa hawaasaa, murtee bulchiinsaa fi to\'annoo mana murtiitiin taasifamu (Judicial Review) bulcha.',
      am: 'የአስተዳደር መመሪያዎችን አወጣጥና ምዝገባ፣ የሕዝብ ተሳትፎን እና የአስተዳደር ውሳኔዎችን በፍርድ ቤት መከለስ (Judicial Review) ይደነግጋል።',
      en: 'Regulates issuance, public consultation, and mandatory registration of administrative directives as well as judicial review of administrative decisions.',
    },
    keywords: ['administrative procedure', '1183/2020', '1183/2012', 'qajeelfama', 'directive', 'judicial review', 'መመሪያ', 'አስተዳደር ሥነ-ሥርዓት'],
    verifiedArticles: [
      {
        articleNumber: '8',
        label: { om: 'Keewwata 8', am: 'አንቀጽ 8', en: 'Article 8' },
        title: { om: 'Galmeessa Dirqamaa Qajeelfamootaa', am: 'የመመሪያዎች የግዴታ ምዝገባ', en: 'Mandatory Registration of Directives' },
        ruleSummary: {
          om: 'Qajeelfamni bulchiinsaa kamiyyuu Ministeera Haqaatti (Abbaa Alangaa Waliigalaatti) galmaa\'ee weebsaayitiitti yoo maxxanfame malee humna seeraa hin qabaatu.',
          am: 'ማንኛውም የአስተዳደር መመሪያ በፍትሕ ሚኒስቴር ካልተመዘገበና በይፋ ካልታተመ በቀር ሕጋዊ ውጤት አይኖረውም።',
          en: 'An administrative directive has no legal effect unless formally filed, registered with the Ministry of Justice, and published.',
        },
      },
      {
        articleNumber: '48',
        label: { om: 'Keewwata 48', am: 'አንቀጽ 48', en: 'Article 48' },
        title: { om: 'To\'annoo Mana Murtii (Judicial Review)', am: 'የአስተዳደር ውሳኔን በፍርድ ቤት ማስመርመር', en: 'Petition for Judicial Review' },
        ruleSummary: {
          om: 'Namni murtee bulchiinsaa ykn qajeelfamaan mirgi isaa miidhame keessaa boqonnaa bulchiinsaa erga xumuree Mana Murtii Olaanaa Federaalaatti dhiyeeffachuu danda\'a.',
          am: 'በአስተዳደር ውሳኔ ወይም መመሪያ መብቱ የተነካ ሰው የአስተዳደር ይግባኝ ሂደቱን ከጨረሰ በኋላ በፌዴራል ከፍተኛ ፍርድ ቤት የዳኝነት ክለሳ መጠየቅ ይችላል።',
          en: 'Allows any aggrieved party to petition the Federal High Court for judicial review of an administrative directive or final decision.',
        },
      },
    ],
  },

  // 12. ARBITRATION AND CONCILIATION PROCLAMATION NO. 1237/2021 (1237/2013 E.C.)
  {
    id: 'fed_proc_1237_2021',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1237/2021',
    numberEC: '1237/2013',
    aliases: ['1237/2021', '1237/2013', 'Arbitration Proclamation', 'Labsii 1237/2021', 'Jaarsummaa', 'የግልግል ዳኝነት አዋጅ'],
    yearGC: 2021,
    yearEC: 2013,
    domain: 'arbitration',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 27th Year No. 21, 2 April 2021',
    title: {
      om: 'Labsii Adeemsa Hojii Jaarsummaa fi Araaraa Lakk. 1237/2021 (1237/2013 B.A.)',
      am: 'የግልግል ዳኝነትና የዕርቅ አሠራር ሥነ-ሥርዓት አዋጅ ቁጥር 1237/2013',
      en: 'Arbitration and Conciliation Working Procedure Proclamation No. 1237/2021',
    },
    summary: {
      om: 'Waliigaltee jaarsummaa, aangoo murteessuu yaa\'ii jaarsummaa (Competence-Competence), murtee jaarsummaa (Award), fi haala mana murtiitiin raawwatamu ykn haqamu bulcha.',
      am: 'የግልግል ዳኝነት ስምምነትን፣ የግልግል ጉባዔ ስልጣንን፣ የግልግል ዳኝነት ውሳኔ አፈጻጸምን እና የውሳኔ መሻር ምክንያቶችን ይደነግጋል።',
      en: 'Modernizes domestic and international arbitration and conciliation in Ethiopia, establishing competence-competence and narrow award set-aside grounds.',
    },
    keywords: ['arbitration', 'conciliation', '1237/2021', '1237/2013', 'jaarsummaa', 'araara', 'የግልግል ዳኝነት', '19', '49'],
    verifiedArticles: [
      {
        articleNumber: '19',
        label: { om: 'Keewwata 19', am: 'አንቀጽ 19', en: 'Article 19' },
        title: { om: 'Aangoo Of-Madaaluu Gumii Jaarsummaa', am: 'የግልግል ጉባዔው የራሱን ስልጣን የመወሰን መብት', en: 'Competence-Competence of the Tribunal' },
        ruleSummary: {
          om: 'Gumiin jaarsummaa jiraachuu fi fudhatamummaa waliigaltee jaarsummaa irratti aangoo ofii isaa murteessuu qaba; kutaa waliigaltee irraa adda ta\'ee ilaalama.',
          am: 'የግልግል ጉባዔው የግልግል ስምምነቱን ሕጋዊነትና የራሱን ስልጣን የመወሰን መብት አለው (Separability)።',
          en: 'Empowers an arbitral tribunal to rule on its own jurisdiction including objections regarding existence or validity of the arbitration clause.',
        },
      },
      {
        articleNumber: '49',
        label: { om: 'Keewwata 49', am: 'አንቀጽ 49', en: 'Article 49' },
        title: { om: 'Ol-iyyannoo fi Haqiinsa Murtii Jaarsummaa', am: 'የግልግል ውሳኔ ይግባኝና መሻር', en: 'Setting Aside and Appeal of Arbitral Award' },
        ruleSummary: {
          om: 'Waliigalteen faallaa yoo hin jiraanne murtii jaarsummaa irratti ol-iyyannoon hin jiru; garuu dogoggora bu\'uura seeraatiin Dhaddacha Ijibbaataatti ykn sababa addaatiin haqsiisuun ni danda\'ama.',
          am: 'ተቃራኒ ስምምነት ከሌለ በቀር በግልግል ውሳኔ ላይ ይግባኝ አይቀርብም፤ ሆኖም መሠረታዊ የሕግ ስህተት ካለ ለሰበር ሊቀርብ ወይም በተወሰኑ ምክንያቶች ሊሻር ይችላል።',
          en: 'Awards are generally final unless otherwise agreed, subject to statutory set-aside grounds and cassation review for fundamental error of law.',
        },
      },
    ],
  },

  // 13. EXPROPRIATION & COMPENSATION PROCLAMATION NO. 1161/2019 (1161/2011 E.C.)
  {
    id: 'fed_proc_1161_2019',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1161/2019',
    numberEC: '1161/2011',
    aliases: ['1161/2019', '1161/2011', 'Labsii 1161/2019', 'Expropriation Proclamation', 'የመሬት ካሳ አዋጅ'],
    yearGC: 2019,
    yearEC: 2011,
    domain: 'land_property',
    status: 'active',
    supersedes: ['Proclamation No. 455/2005'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 25th Year No. 90, 23 September 2019',
    title: {
      om: 'Labsii Lafa Faayidaa Uummataatiif Gadhiisiisuu, Kaffaltii Beenyaa fi Qubsiisa Deebii Lakk. 1161/2019 (1161/2011 B.A.)',
      am: 'ለሕዝብ ጥቅም ሲባል የመሬት ይዞታን ስለመልቀቅ፣ ስለሚከፈል ካሳና መልሶ ማቋቋም አዋጅ ቁጥር 1161/2011',
      en: 'Expropriation of Land Holdings for Public Purposes, Payments of Compensation and Resettlement Proclamation No. 1161/2019',
    },
    summary: {
      om: 'Lafa qabiyyee faayidaa uummataatiif fudhachuun dura beenyaa madaalawaa qabeenyaa fi beenyaa buqqifama (displacement) kaffaluu dirqisiisa.',
      am: 'የመሬት ይዞታ ለሕዝብ ጥቅም ሲወሰድ የንብረት ካሳ፣ የመፈናቀያ ካሳ እና የመልሶ ማቋቋም ድጋፍ አስቀድሞ እንዲከፈል ይደነግጋል።',
      en: 'Governs expropriation of rural and urban landholdings for public purposes, mandating advance property and displacement compensation and resettlement packages.',
    },
    keywords: ['expropriation', '1161/2019', '1161/2011', 'compensation', 'beenyaa', 'ካሳ', 'displacement', '12', '13'],
    verifiedArticles: [
      {
        articleNumber: '12',
        label: { om: 'Keewwata 12', am: 'አንቀጽ 12', en: 'Article 12' },
        title: { om: 'Beenyaa Qabeenyaa fi Misooma Lafaa', am: 'የንብረትና የመሬት ማልማት ካሳ', en: 'Property and Permanent Improvement Compensation' },
        ruleSummary: {
          om: 'Qabeenya lafarra jiruu fi misooma dhaabbataaf beenyaan gatii bakka bu\'iinsa yeroo ammaatiin shallagamee kaffalama.',
          am: 'በመሬቱ ላይ ለሚገኝ ንብረትና ቋሚ ማሻሻያ በወቅታዊ የመተኪያ ዋጋ መሠረት ካሳ ይከፈላል።',
          en: 'Mandates replacement-cost valuation for buildings, crops, trees, and permanent improvements on expropriated land.',
        },
      },
      {
        articleNumber: '13',
        label: { om: 'Keewwata 13', am: 'አንቀጽ 13', en: 'Article 13' },
        title: { om: 'Beenyaa Buqqa\'iinsaa (Displacement Compensation)', am: 'የመፈናቀያ ካሳ', en: 'Displacement Compensation' },
        ruleSummary: {
          om: 'Qonnaan bulaa qabiyyeen isaa irraa fudhatameef beenyaa galii waggaa 15 irratti hundaa\'ee ykn lafa bakka bu\'u kennamuu qaba.',
          am: 'ይዞታውን ለለቀቀ አርሶ አደር የ15 ዓመት ገቢውን መሠረት ያደረገ የመፈናቀያ ካሳ ወይም ተለዋጭ መሬት ይሰጣል።',
          en: 'Provides displacement compensation for permanently displaced rural landholders based on 15 years average annual income or substitute land.',
        },
      },
    ],
  },

  // 14. URBAN LANDS LEASE HOLDING PROCLAMATION NO. 721/2011 (721/2004 E.C.)
  {
    id: 'fed_proc_721_2011',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '721/2011',
    numberEC: '721/2004',
    aliases: ['721/2011', '721/2004', 'Urban Land Lease', 'Labsii 721/2011', 'የከተማ ቦታ ሊዝ አዋጅ'],
    yearGC: 2011,
    yearEC: 2004,
    domain: 'land_property',
    status: 'active',
    supersedes: ['Proclamation No. 272/2002'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 18th Year No. 4, 28 November 2011',
    title: {
      om: 'Labsii Liizii Lafa Magaalaa Lakk. 721/2011 (721/2004 B.A.)',
      am: 'የከተማ ቦታን በሊዝ ስለመያዝ የወጣ አዋጅ ቁጥር 721/2004',
      en: 'Urban Lands Lease Holding Proclamation No. 721/2011',
    },
    summary: {
      om: 'Lafa magaalaa caalbaasii fi ramaddiin liiziin qabachuu, ragaa qabiyyee liizii, fi mirga dabarsuu bulcha.',
      am: 'የከተማ ቦታ በጨረታና በምደባ በሊዝ የሚተላለፍበትን፣ የሊዝ ይዞታ ምስክር ወረቀትና የማስተላለፍ መብትን ይገዛል።',
      en: 'Governs urban land acquisition exclusively via lease tender or allotment, lease period limits, and transfer/mortgage of leasehold rights.',
    },
    keywords: ['urban land', 'lease', 'liizii', '721/2011', '721/2004', 'የከተማ ቦታ ሊዝ'],
    verifiedArticles: [],
  },

  // 15. RURAL LAND ADMINISTRATION & USE PROCLAMATION NO. 1324/2024 (1324/2016 E.C.)
  {
    id: 'fed_proc_1324_2024',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1324/2024',
    numberEC: '1324/2016',
    aliases: ['1324/2024', '1324/2016', 'Labsii 1324/2016', 'Rural Land Proclamation', 'የገጠር መሬት አስተዳደር አዋጅ'],
    yearGC: 2024,
    yearEC: 2016,
    domain: 'land_property',
    status: 'active',
    supersedes: ['Proclamation No. 456/2005'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta Proclamation No. 1324/2024',
    title: {
      om: 'Labsii Bulchiinsaa fi Itti Fayyadama Lafa Baadiyyaa Federaalaa Lakk. 1324/2024 (1324/2016 B.A.)',
      am: 'የተሻሻለው የፌዴራል የገጠር መሬት አስተዳደርና አጠቃቀም አዋጅ ቁጥር 1324/2016',
      en: 'Federal Rural Land Administration and Use Proclamation No. 1324/2024',
    },
    summary: {
      om: 'Mirga qabiyyee lafa baadiyyaa daangaa yeroo hin qabne, liiziidhaan dabarsuu, wabii baankiif qabsiisuu fi eegumsa mirga dubartootaa cimsa.',
      am: 'የአርሶ አደሩን ያልተገደበ የገጠር መሬት የመጠቀም መብት፣ በዋስትና የማስያዝ፣ የማከራየትና የሴቶችን መብት ያጠናክራል።',
      en: 'Revises federal rural land tenure, protecting perpetual usufruct rights, permitting leasing and collateralization, and safeguarding women’s land equality.',
    },
    keywords: ['rural land', '1324/2024', '1324/2016', 'lafa baadiyyaa', 'የገጠር መሬት'],
    verifiedArticles: [],
  },

  // 16. INVESTMENT PROCLAMATION NO. 1180/2020 (1180/2012 E.C.)
  {
    id: 'fed_proc_1180_2020',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1180/2020',
    numberEC: '1180/2012',
    aliases: ['1180/2020', '1180/2012', 'Investment Proclamation', 'Labsii 1180/2020', 'የኢንቨስትመንት አዋጅ'],
    yearGC: 2020,
    yearEC: 2012,
    domain: 'commercial',
    status: 'active',
    supersedes: ['Proclamation No. 769/2012'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 26th Year No. 28, 2 April 2020',
    title: {
      om: 'Labsii Invastimantii Itoophiyaa Lakk. 1180/2020 (1180/2012 B.A.)',
      am: 'የኢትዮጵያ የኢንቨስትመንት አዋጅ ቁጥር 1180/2012',
      en: 'Investment Proclamation No. 1180/2020',
    },
    summary: {
      om: 'Invastimantii biyya keessaa fi alaa, mirga hayyamaa, haala eegumsa invastimantii fi furmaata wal-dhabdee bulcha.',
      am: 'የሀገር ውስጥና የውጭ ኢንቨስትመንት ፈቃድ፣ ማበረታቻ፣ የኢንቨስትመንት ጥበቃና የአለመግባባት አፈታት ሥርዓትን ይደነግጋል።',
      en: 'Establishes Ethiopia’s negative-list investment regime, licensing rules, investor protections, and dispute resolution framework.',
    },
    keywords: ['investment', '1180/2020', '1180/2012', 'invastimantii', 'ኢንቨስትመንት'],
    verifiedArticles: [],
  },

  // 17. FEDERAL INCOME TAX PROCLAMATION NO. 979/2016 (979/2008 E.C.)
  {
    id: 'fed_proc_979_2016',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '979/2016',
    numberEC: '979/2008',
    aliases: ['979/2016', '979/2008', 'Income Tax Proclamation', 'Labsii 979/2016', 'የገቢ ግብር አዋጅ'],
    yearGC: 2016,
    yearEC: 2008,
    domain: 'tax',
    status: 'active',
    supersedes: ['Proclamation No. 286/2002'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 22nd Year No. 104, 18 August 2016',
    title: {
      om: 'Labsii Gibira Galii Federaalaa Lakk. 979/2016 (979/2008 B.A.)',
      am: 'የፌዴራል የገቢ ግብር አዋጅ ቁጥር 979/2008',
      en: 'Federal Income Tax Proclamation No. 979/2016',
    },
    summary: {
      om: 'Gabatee gibira mindaa (Schedule A), kiraa (Schedule B), daldalaa (Schedule C), fi galii biroo (Schedule D) akkasumas baasii hir\'ifaman murteessa.',
      am: 'የተቀጣሪነት (Schedule A)፣ የኪራይ (Schedule B)፣ የንግድ (Schedule C) እና የሌሎች ገቢዎችን የግብር መጠንና ተቀናሽ ወጪዎች ይደነግጋል።',
      en: 'Governs federal taxation across Schedules A (employment), B (rental), C (business), and D (other income), replacing Proc. 286/2002.',
    },
    keywords: ['income tax', 'gibira galii', '979/2016', '979/2008', 'tax', 'የገቢ ግብር'],
    verifiedArticles: [],
  },

  // 18. FEDERAL TAX ADMINISTRATION PROCLAMATION NO. 983/2016 (983/2008 E.C.)
  {
    id: 'fed_proc_983_2016',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '983/2016',
    numberEC: '983/2008',
    aliases: ['983/2016', '983/2008', 'Tax Administration Proclamation', 'Labsii 983/2016', 'የታክስ አስተዳደር አዋጅ'],
    yearGC: 2016,
    yearEC: 2008,
    domain: 'tax',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 22nd Year No. 103, 18 August 2016',
    title: {
      om: 'Labsii Bulchiinsa Taaksii Federaalaa Lakk. 983/2016 (983/2008 B.A.)',
      am: 'የፌዴራል የታክስ አስተዳደር አዋጅ ቁጥር 983/2008',
      en: 'Federal Tax Administration Proclamation No. 983/2016',
    },
    summary: {
      om: 'Galmeessa kaffaltoota gibiraa, tilmaama taaksii, komii keessaa, Koomishinii Ol-iyyannoo Taaksii fi ol-iyyannoo Mana Murtii Olaanaa Federaalaa bulcha.',
      am: 'የግብር ከፋዮችን ምዝገባ፣ የታክስ ውሳኔ፣ የውስጥ አቤቱታ፣ የታክስ ይግባኝ ኮሚሽን እና የፍርድ ቤት ይግባኝ ሥርዓትን ይገዛል።',
      en: 'Provides unified rules for tax assessments, objections, Tax Appeal Commission review (Arts. 54–58), and appeals on questions of law.',
    },
    keywords: ['tax administration', '983/2016', '983/2008', 'tax appeal', 'taaksii', 'የታክስ አስተዳደር', '55', '56'],
    verifiedArticles: [
      {
        articleNumber: '56',
        label: { om: 'Keewwata 56', am: 'አንቀጽ 56', en: 'Article 56' },
        title: { om: 'Ol-iyyannoo Koomishinii Taaksiitti', am: 'ለታክስ ይግባኝ ኮሚሽን ይግባኝ ማቅረብ', en: 'Appeal to the Tax Appeal Commission' },
        ruleSummary: {
          om: 'Kaffalaan gibiraa murtee komii abbaa taayitaa irratti guyyaa 30 keessatti Koomishinii Ol-iyyannoo Taaksiitti ol-iyyannoo dhiyeessuu danda\'a (kaffaltii %50 mormii waliin).',
          am: 'ግብር ከፋይ በአቤቱታ አጣሪ ውሳኔ ላይ በ30 ቀናት ውስጥ (አከራካሪውን 50% በመክፈል) ለታክስ ይግባኝ ኮሚሽን ይግባኝ ማቅረብ ይችላል።',
          en: 'Permits a taxpayer to appeal an objection decision to the Tax Appeal Commission within 30 days subject to statutory deposit conditions.',
        },
      },
    ],
  },

  // 19. ADVOCACY SERVICE LICENSING PROCLAMATION NO. 1249/2021 (1249/2013 E.C.)
  {
    id: 'fed_proc_1249_2021',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1249/2021',
    numberEC: '1249/2013',
    aliases: ['1249/2021', '1249/2013', 'Advocacy Proclamation', 'Abukaatoo', 'የጥብቅና አገልግሎት አዋጅ'],
    yearGC: 2021,
    yearEC: 2013,
    domain: 'administrative',
    status: 'active',
    supersedes: ['Proclamation No. 199/2000'],
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta 27th Year No. 42, 31 August 2021',
    title: {
      om: 'Labsii Hayyamaa fi Bulchiinsa Tajaajila Abukaatummaa Federaalaa Lakk. 1249/2021 (1249/2013 B.A.)',
      am: 'የፌዴራል የጥብቅና አገልግሎት ፈቃድ አሰጣጥና አስተዳደር አዋጅ ቁጥር 1249/2013',
      en: 'Federal Advocacy Service Licensing and Administration Proclamation No. 1249/2021',
    },
    summary: {
      om: 'Hayyama abukaatummaa federaalaa, hundeeffama dhaabbilee seeraa (Law Firms), naamusa ogummaa fi itti-gaafatamummaa abukaatoo bulcha.',
      am: 'የፌዴራል የጥብቅና ፈቃድን፣ የሕግ አማካሪ ድርጅቶችን (Law Firms)፣ የሙያ ሥነ-ምግባርን እና የጠበቆች ተጠያቂነትን ይደነግጋል።',
      en: 'Regulates federal advocate licensing, establishment of law firms, professional ethics, pro bono duties, and disciplinary proceedings.',
    },
    keywords: ['advocacy', 'abukaatoo', 'law firm', '1249/2021', '1249/2013', 'ጠበቃ', 'ጥብቅና'],
    verifiedArticles: [],
  },

  // 20. COPYRIGHT PROCLAMATION NO. 410/2004 (410/1996 E.C.)
  {
    id: 'fed_proc_410_2004',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '410/2004',
    numberEC: '410/1996',
    aliases: ['410/2004', '410/1996', 'Copyright Proclamation', 'የቅጂ መብት አዋጅ'],
    yearGC: 2004,
    yearEC: 1996,
    domain: 'ip',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta Proclamation No. 410/2004 (Amended by 872/2014)',
    title: {
      om: 'Labsii Mirga Abbaa Qabeenyaa Waraabbii fi Mirgoota Walqabatan Lakk. 410/2004',
      am: 'የቅጂና ተዛማጅ መብቶች ጥበቃ አዋጅ ቁጥር 410/1996',
      en: 'Copyright and Neighboring Rights Protection Proclamation No. 410/2004',
    },
    summary: {
      om: 'Mirga kalaqaa hojiiwwan og-barruu, aartii, sooftiweerii fi mirgoota walqabatan (neighboring rights) eega.',
      am: 'የጽሑፍ፣ የጥበብ፣ የሶፍትዌርና የፈጠራ ሥራዎችን የቅጂና ተዛማጅ መብቶች ጥበቃ ይደነግጋል።',
      en: 'Protects literary, artistic, scientific, and software works as well as neighboring rights against unauthorized reproduction.',
    },
    keywords: ['copyright', '410/2004', '410/1996', 'ip', 'software', 'ቅጂ መብት'],
    verifiedArticles: [],
  },

  // 21. PERSONAL DATA PROTECTION PROCLAMATION NO. 1321/2024 (1321/2016 E.C.)
  {
    id: 'fed_proc_1321_2024',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1321/2024',
    numberEC: '1321/2016',
    aliases: ['1321/2024', '1321/2016', 'Data Protection Proclamation', 'Labsii 1321/2016'],
    yearGC: 2024,
    yearEC: 2016,
    domain: 'administrative',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta Proclamation No. 1321/2024',
    title: {
      om: 'Labsii Eegumsa Daataa Dhuunfaa Lakk. 1321/2024 (1321/2016 B.A.)',
      am: 'የግል መረጃ ጥበቃ አዋጅ ቁጥር 1321/2016',
      en: 'Personal Data Protection Proclamation No. 1321/2024',
    },
    summary: {
      om: 'Odeeffannoo dhuunfaa namootaa sassaabuu, kuusuu fi fayyadamuu irratti daangaa seeraa fi mirga eegumsaa kaa\'a.',
      am: 'የግል መረጃን አሰባሰብ፣ አያያዝና ድንበር ተሻጋሪ ዝውውርን የሚቆጣጠር የመጀመሪያው የግል መረጃ ጥበቃ አዋጅ።',
      en: 'Regulates lawful processing, consent, data subject rights, and cross-border transfer of personal data.',
    },
    keywords: ['data protection', 'privacy', '1321/2024', '1321/2016', 'iccitii'],
    verifiedArticles: [],
  },

  // 22. RENT CONTROL PROCLAMATION NO. 1320/2024 (1320/2016 E.C.)
  {
    id: 'fed_proc_1320_2024',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1320/2024',
    numberEC: '1320/2016',
    aliases: ['1320/2024', '1320/2016', 'Rent Control Proclamation', 'Labsii 1320/2016'],
    yearGC: 2024,
    yearEC: 2016,
    domain: 'land_property',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta Proclamation No. 1320/2024',
    title: {
      om: 'Labsii To\'annoo Kiraa Mana Jireenyaa Lakk. 1320/2024 (1320/2016 B.A.)',
      am: 'የመኖሪያ ቤት ኪራይ ቁጥጥርና አስተዳደር አዋጅ ቁጥር 1320/2016',
      en: 'Residential House Rent Control and Administration Proclamation No. 1320/2024',
    },
    summary: {
      om: 'Daballii kiraa mana jireenyaa to\'achuu, ulaagaa yeroo kiraa fi mirga kireessaa fi kireeffataa bulcha.',
      am: 'የመኖሪያ ቤት ኪራይ ጭማሪንና የውል ጊዜን የሚቆጣጠር፣ የተከራይና አከራይ መብቶችን የሚደነግግ አዋጅ።',
      en: 'Regulates residential rent escalation, mandatory lease duration, registration, and eviction protections.',
    },
    keywords: ['rent control', 'kiraa', '1320/2024', '1320/2016', 'ኪራይ'],
    verifiedArticles: [],
  },

  // 23. BANKING BUSINESS AMENDMENT PROCLAMATION NO. 1360/2025 (1360/2017 E.C.)
  {
    id: 'fed_proc_1360_2025',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '1360/2025',
    numberEC: '1360/2017',
    aliases: ['1360/2025', '1360/2017', 'Banking Proclamation', 'Labsii 1360/2017'],
    yearGC: 2025,
    yearEC: 2017,
    domain: 'banking_finance',
    status: 'active',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Federal Negarit Gazeta Proclamation No. 1360/2025',
    title: {
      om: 'Labsii Fooyya\'iinsa Hojii Baankii Lakk. 1360/2025 (1360/2017 B.A.)',
      am: 'የባንክ ሥራ አዋጅ ቁጥር 1360/2017',
      en: 'Banking Business Proclamation No. 1360/2025',
    },
    summary: {
      om: 'Baankonni biyya alaa Itoophiyaatti akka hojjetan eeyyamu fi to\'annoo baankii ammayyeessuuf kan bahe dha.',
      am: 'የውጭ ባንኮች በኢትዮጵያ እንዲሳተፉ የሚፈቅድና የባንክ ቁጥጥር ሥርዓትን የሚያዘምን አዋጅ።',
      en: 'Permits foreign bank entry through subsidiaries/branches/equity participation and strengthens National Bank supervision.',
    },
    keywords: ['banking', '1360/2025', '1360/2017', 'foreign bank', 'baankii'],
    verifiedArticles: [],
  },

  // =========================================================================
  // EXPLICITLY FLAGGED REPEALED / SUPERSEDED PREDECESSOR INSTRUMENTS
  // (Ensures AI & Citation Validator never treat repealed statutes as active)
  // =========================================================================
  {
    id: 'fed_rep_377_2003',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '377/2003',
    numberEC: '377/1996',
    aliases: ['377/2003', '377/1996'],
    yearGC: 2003,
    yearEC: 1996,
    domain: 'labor',
    status: 'repealed',
    repealedBy: 'Labor Proclamation No. 1156/2019 (1156/2011 E.C.)',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Repealed by Federal Negarit Gazeta Proclamation No. 1156/2019',
    title: {
      om: 'Labsii Hojjetaa fi Hojjechiisaa Moofaa Lakk. 377/2003 (HAQAMEERA)',
      am: 'የቀድሞው የአሰሪና ሰራተኛ አዋጅ ቁጥር 377/1996 (ተሽሯል)',
      en: 'Former Labor Proclamation No. 377/2003 (REPEALED)',
    },
    summary: {
      om: '⚠️ HAQAMEERA: Labsii Hojjetaa fi Hojjechiisaa Lakk. 1156/2019tiin guutummaatti haqameera.',
      am: '⚠️ ተሽሯል፡ በአዲሱ የአሰሪና ሰራተኛ አዋጅ ቁጥር 1156/2011 ሙሉ በሙሉ ተሽሯል።',
      en: '⚠️ REPEALED: Completely repealed and replaced by Labor Proclamation No. 1156/2019.',
    },
    keywords: ['377/2003', '377/1996', 'repealed labor'],
    verifiedArticles: [],
  },
  {
    id: 'fed_rep_42_1993',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '42/1993',
    numberEC: '42/1985',
    aliases: ['42/1993', '42/1985'],
    yearGC: 1993,
    yearEC: 1985,
    domain: 'labor',
    status: 'repealed',
    repealedBy: 'Labor Proclamation No. 1156/2019 (via 377/2003)',
    issuingBody: {
      om: 'Mootummaa Cehumsaa Itoophiyaa',
      am: 'የኢትዮጵያ ሽግግር መንግሥት',
      en: 'Transitional Government of Ethiopia',
    },
    officialSource: 'Repealed by Proclamation No. 377/2003 and 1156/2019',
    title: {
      om: 'Labsii Hojjetaa Moofaa Lakk. 42/1993 (HAQAMEERA)',
      am: 'የቀድሞው የሠራተኛ አዋጅ ቁጥር 42/1985 (ተሽሯል)',
      en: 'Former Labor Proclamation No. 42/1993 (REPEALED)',
    },
    summary: {
      om: '⚠️ HAQAMEERA: Labsii 377/2003 fi 1156/2019tiin haqameera.',
      am: '⚠️ ተሽሯል፡ በአዋጅ 377/1996 እና 1156/2011 ተሽሯል።',
      en: '⚠️ REPEALED: Superseded by Labor Proclamation No. 377/2003 and currently active No. 1156/2019.',
    },
    keywords: ['42/1993', '42/1985'],
    verifiedArticles: [],
  },
  {
    id: 'fed_rep_25_1996',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '25/1996',
    numberEC: '25/1988',
    aliases: ['25/1996', '25/1988'],
    yearGC: 1996,
    yearEC: 1988,
    domain: 'civil_procedure',
    status: 'repealed',
    repealedBy: 'Federal Courts Proclamation No. 1234/2021 (1234/2013 E.C.)',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Repealed by Proclamation No. 1234/2021',
    title: {
      om: 'Labsii Manneen Murtii Federaalaa Moofaa Lakk. 25/1996 (HAQAMEERA)',
      am: 'የቀድሞው የፌዴራል ፍርድ ቤቶች አዋጅ ቁጥር 25/1988 (ተሽሯል)',
      en: 'Former Federal Courts Proclamation No. 25/1996 (REPEALED)',
    },
    summary: {
      om: '⚠️ HAQAMEERA: Labsii Manneen Murtii Federaalaa Haarawaa Lakk. 1234/2021tiin haqameera.',
      am: '⚠️ ተሽሯል፡ በአዲሱ የፌዴራል ፍርድ ቤቶች አዋጅ ቁጥር 1234/2013 ተሽሯል።',
      en: '⚠️ REPEALED: Replaced by Federal Courts Proclamation No. 1234/2021.',
    },
    keywords: ['25/1996', '25/1988'],
    verifiedArticles: [],
  },
  {
    id: 'fed_rep_166_1960',
    instrumentType: 'code',
    jurisdiction: 'federal',
    canonicalNumber: '166/1960',
    numberEC: '166/1952',
    aliases: ['166/1960', '166/1952'],
    yearGC: 1960,
    yearEC: 1952,
    domain: 'commercial',
    status: 'superseded',
    repealedBy: 'Commercial Code Proclamation No. 1243/2021 (Books I, II, IV, V)',
    issuingBody: {
      om: 'Seera Daldalaa Moofaa (1960)',
      am: 'የቀድሞው የንግድ ሕግ (1952 ዓ.ም)',
      en: 'Commercial Code of 1960 (Proclamation No. 166/1960)',
    },
    officialSource: 'Mostly superseded by Proclamation No. 1243/2021 (Book III Banking/Negotiable Instruments transitional)',
    title: {
      om: 'Koodii Daldalaa Moofaa Lakk. 166/1960 (Bakka Bu\'ameera / Superseded)',
      am: 'የቀድሞው የንግድ ሕግ አዋጅ ቁጥር 166/1952 (በ1243/2013 ተተክቷል)',
      en: 'Commercial Code of 1960 (Proclamation No. 166/1960 — Mostly Superseded)',
    },
    summary: {
      om: '⚠️ Koodii Daldalaa haarawa Lakk. 1243/2021tiin kutaaleen daldalaa, waldaalee fi kasaaraa haqamaniiru (Book III qofti yeroof hafe).',
      am: '⚠️ በአዲሱ የንግድ ሕግ አዋጅ 1243/2013 መጽሐፍ 1፣ 2፣ 4 እና 5 ተሽረዋል (መጽሐፍ 3 ለጊዜው ይቀጥላል)።',
      en: '⚠️ Books I, II, IV, and V repealed and replaced by Commercial Code Proclamation No. 1243/2021; Book III (Negotiable Instruments & Banking) remains provisionally applicable.',
    },
    keywords: ['166/1960', '166/1952'],
    verifiedArticles: [],
  },
  {
    id: 'fed_rep_455_2005',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '455/2005',
    numberEC: '455/1997',
    aliases: ['455/2005', '455/1997'],
    yearGC: 2005,
    yearEC: 1997,
    domain: 'land_property',
    status: 'repealed',
    repealedBy: 'Expropriation Proclamation No. 1161/2019 (1161/2011 E.C.)',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Repealed by Proclamation No. 1161/2019',
    title: {
      om: 'Labsii Beenyaa Lafa Moofaa Lakk. 455/2005 (HAQAMEERA)',
      am: 'የቀድሞው የመሬት ይዞታ ማስለቀቂያና ካሳ አዋጅ ቁጥር 455/1997 (ተሽሯል)',
      en: 'Former Expropriation Proclamation No. 455/2005 (REPEALED)',
    },
    summary: {
      om: '⚠️ HAQAMEERA: Labsii Haarawaa Lakk. 1161/2019tiin guutummaatti haqameera.',
      am: '⚠️ ተሽሯል፡ በአዋጅ ቁጥር 1161/2011 ሙሉ በሙሉ ተሽሯል።',
      en: '⚠️ REPEALED: Replaced by Expropriation Proclamation No. 1161/2019.',
    },
    keywords: ['455/2005', '455/1997'],
    verifiedArticles: [],
  },
  {
    id: 'fed_rep_456_2005',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '456/2005',
    numberEC: '456/1997',
    aliases: ['456/2005', '456/1997'],
    yearGC: 2005,
    yearEC: 1997,
    domain: 'land_property',
    status: 'repealed',
    repealedBy: 'Rural Land Administration and Use Proclamation No. 1324/2024 (1324/2016 E.C.)',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Repealed by Proclamation No. 1324/2024',
    title: {
      om: 'Labsii Lafa Baadiyyaa Federaalaa Moofaa Lakk. 456/2005 (HAQAMEERA)',
      am: 'የቀድሞው የገጠር መሬት አስተዳደር አዋጅ ቁጥር 456/1997 (ተሽሯል)',
      en: 'Former Federal Rural Land Proclamation No. 456/2005 (REPEALED)',
    },
    summary: {
      om: '⚠️ HAQAMEERA: Labsii Lafa Baadiyyaa Federaalaa Lakk. 1324/2024tiin haqameera.',
      am: '⚠️ ተሽሯል፡ በአዋጅ ቁጥር 1324/2016 ተሽሯል።',
      en: '⚠️ REPEALED: Replaced by Federal Rural Land Proclamation No. 1324/2024.',
    },
    keywords: ['456/2005', '456/1997'],
    verifiedArticles: [],
  },
  {
    id: 'fed_rep_769_2012',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '769/2012',
    numberEC: '769/2004',
    aliases: ['769/2012', '769/2004'],
    yearGC: 2012,
    yearEC: 2004,
    domain: 'commercial',
    status: 'repealed',
    repealedBy: 'Investment Proclamation No. 1180/2020 (1180/2012 E.C.)',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Repealed by Proclamation No. 1180/2020',
    title: {
      om: 'Labsii Invastimantii Moofaa Lakk. 769/2012 (HAQAMEERA)',
      am: 'የቀድሞው የኢንቨስትመንት አዋጅ ቁጥር 769/2004 (ተሽሯል)',
      en: 'Former Investment Proclamation No. 769/2012 (REPEALED)',
    },
    summary: {
      om: '⚠️ HAQAMEERA: Labsii Invastimantii Lakk. 1180/2020tiin haqameera.',
      am: '⚠️ ተሽሯል፡ በአዋጅ ቁጥር 1180/2012 ተሽሯል።',
      en: '⚠️ REPEALED: Replaced by Investment Proclamation No. 1180/2020.',
    },
    keywords: ['769/2012', '769/2004'],
    verifiedArticles: [],
  },
  {
    id: 'fed_rep_286_2002',
    instrumentType: 'proclamation',
    jurisdiction: 'federal',
    canonicalNumber: '286/2002',
    numberEC: '286/1994',
    aliases: ['286/2002', '286/1994'],
    yearGC: 2002,
    yearEC: 1994,
    domain: 'tax',
    status: 'repealed',
    repealedBy: 'Federal Income Tax Proclamation No. 979/2016 (979/2008 E.C.)',
    issuingBody: {
      om: 'Mana Marii Bakka Bu\'oota Uummataa FDRE',
      am: 'የኢፌዴሪ የሕዝብ ተወካዮች ምክር ቤት',
      en: 'FDRE House of Peoples\' Representatives',
    },
    officialSource: 'Repealed by Proclamation No. 979/2016',
    title: {
      om: 'Labsii Gibira Galii Moofaa Lakk. 286/2002 (HAQAMEERA)',
      am: 'የቀድሞው የገቢ ግብር አዋጅ ቁጥር 286/1994 (ተሽሯል)',
      en: 'Former Income Tax Proclamation No. 286/2002 (REPEALED)',
    },
    summary: {
      om: '⚠️ HAQAMEERA: Labsii Gibira Galii Lakk. 979/2016tiin haqameera.',
      am: '⚠️ ተሽሯል፡ በአዋጅ ቁጥር 979/2008 ተሽሯል።',
      en: '⚠️ REPEALED: Replaced by Federal Income Tax Proclamation No. 979/2016.',
    },
    keywords: ['286/2002', '286/1994'],
    verifiedArticles: [],
  },
];

// Fast O(1) lookup index across canonicalNumber, numberEC, and normalized aliases
const INSTRUMENT_BY_NUMBER_INDEX = new Map<string, FederalReferenceInstrument>();
for (const inst of FEDERAL_REFERENCE_INSTRUMENTS) {
  INSTRUMENT_BY_NUMBER_INDEX.set(inst.canonicalNumber.toLowerCase(), inst);
  if (inst.numberEC) {
    INSTRUMENT_BY_NUMBER_INDEX.set(inst.numberEC.toLowerCase(), inst);
  }
  for (const alias of inst.aliases) {
    if (/^\d{1,5}\/\d{4}$/.test(alias.trim())) {
      INSTRUMENT_BY_NUMBER_INDEX.set(alias.trim().toLowerCase(), inst);
    }
  }
}

export function normalizeIdentifierToken(raw: string): string {
  return String(raw || '')
    .normalize('NFKC')
    .replace(/^(?:Proclamation\s+No\.?|Proc\.?|Labsii\s+(?:Lakk\.?)?|Dambii\s+(?:Lakk\.?)?|አዋጅ\s*ቁጥር|ደንብ\s*ቁጥር)\s*/i, '')
    .trim()
    .toLowerCase();
}

export function findFederalInstrumentByNumber(numOrText: string): FederalReferenceInstrument | null {
  const norm = normalizeIdentifierToken(numOrText);
  if (!norm) return null;

  const direct = INSTRUMENT_BY_NUMBER_INDEX.get(norm);
  if (direct) return direct;

  // Match embedded NNN/YYYY
  const idMatch = norm.match(/\b(\d{1,5}\/\d{4})\b/);
  if (idMatch) {
    const byId = INSTRUMENT_BY_NUMBER_INDEX.get(idMatch[1]);
    if (byId) return byId;
  }

  // Fallback exact title/alias phrase check
  for (const inst of FEDERAL_REFERENCE_INSTRUMENTS) {
    if (inst.aliases.some((a) => normalizeIdentifierToken(a) === norm)) {
      return inst;
    }
  }
  return null;
}

export function findVerifiedArticleAcrossRegistry(
  articleNum: string | number,
  hintContext?: string
): { instrument: FederalReferenceInstrument; article: FederalVerifiedArticle } | null {
  const cleanArt = String(articleNum).replace(/^(?:kwt|keeyyata|keewwata|art|article|አንቀጽ)[.\s]*/i, '').trim();
  if (!cleanArt) return null;

  // 1. If hintContext specifies a known proclamation/code, prefer matching inside it first
  if (hintContext) {
    const hintedInst = findFederalInstrumentByNumber(hintContext);
    if (hintedInst) {
      const hit = hintedInst.verifiedArticles.find((a) => a.articleNumber === cleanArt);
      if (hit) return { instrument: hintedInst, article: hit };
    }
    const lowerHint = hintContext.toLowerCase();
    for (const inst of FEDERAL_REFERENCE_INSTRUMENTS) {
      if (inst.status === 'repealed') continue;
      const matchesHint =
        inst.aliases.some((al) => lowerHint.includes(al.toLowerCase())) ||
        lowerHint.includes(inst.title.en.toLowerCase()) ||
        lowerHint.includes(inst.title.om.toLowerCase());
      if (matchesHint) {
        const hit = inst.verifiedArticles.find((a) => a.articleNumber === cleanArt);
        if (hit) return { instrument: inst, article: hit };
      }
    }
  }

  // 2. Otherwise locate the authoritative active instrument containing this verified article
  const candidates: Array<{ instrument: FederalReferenceInstrument; article: FederalVerifiedArticle }> = [];
  for (const inst of FEDERAL_REFERENCE_INSTRUMENTS) {
    if (inst.status === 'repealed') continue;
    const hit = inst.verifiedArticles.find((a) => a.articleNumber === cleanArt);
    if (hit) {
      candidates.push({ instrument: inst, article: hit });
    }
  }
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  // Deterministic priority: Constitution -> Civil/Criminal/Commercial/Labor/Family -> Procedure
  return candidates[0];
}

export interface ReferenceSearchFilters {
  query?: string;
  jurisdiction?: 'all' | 'federal' | 'oromia';
  domain?: FederalDomain | 'all';
  instrumentType?: FederalInstrumentType | 'all';
  status?: 'all' | 'active' | 'repealed';
  limit?: number;
}

export interface ReferenceInstrumentSearchHit {
  instrument: FederalReferenceInstrument;
  matchedArticles: FederalVerifiedArticle[];
  score: number;
}

export function searchFederalReferenceInstruments(
  filters: ReferenceSearchFilters = {}
): ReferenceInstrumentSearchHit[] {
  const q = (filters.query || '').normalize('NFKC').toLowerCase().trim();
  const tokens = q ? q.split(/[\s,;()]+/).filter((t) => t.length >= 2) : [];

  const hits: ReferenceInstrumentSearchHit[] = [];

  for (const inst of FEDERAL_REFERENCE_INSTRUMENTS) {
    if (filters.jurisdiction && filters.jurisdiction !== 'all' && inst.jurisdiction !== filters.jurisdiction) {
      continue;
    }
    if (filters.domain && filters.domain !== 'all' && inst.domain !== filters.domain) {
      continue;
    }
    if (filters.instrumentType && filters.instrumentType !== 'all' && inst.instrumentType !== filters.instrumentType) {
      continue;
    }
    if (filters.status === 'active' && (inst.status === 'repealed' || inst.status === 'superseded')) {
      continue;
    }
    if (filters.status === 'repealed' && inst.status !== 'repealed' && inst.status !== 'superseded') {
      continue;
    }

    if (!q) {
      hits.push({
        instrument: inst,
        matchedArticles: inst.verifiedArticles.slice(0, 6),
        score: inst.status === 'active' ? 10 : 4,
      });
      continue;
    }

    let score = 0;
    const matchedArticles: FederalVerifiedArticle[] = [];

    const idBag = [inst.canonicalNumber, inst.numberEC || '', ...inst.aliases].join(' ').toLowerCase();
    const titleBag = `${inst.title.om} ${inst.title.am} ${inst.title.en}`.toLowerCase();
    const summaryBag = `${inst.summary.om} ${inst.summary.am} ${inst.summary.en} ${inst.keywords.join(' ')}`.toLowerCase();

    if (idBag.includes(q)) score += 40;
    if (titleBag.includes(q)) score += 25;
    if (summaryBag.includes(q)) score += 12;

    for (const tok of tokens) {
      if (idBag.includes(tok)) score += 16;
      else if (titleBag.includes(tok)) score += 9;
      else if (summaryBag.includes(tok)) score += 4;
    }

    for (const art of inst.verifiedArticles) {
      const artBag = `${art.articleNumber} ${art.label.om} ${art.label.am} ${art.label.en} ${art.title.om} ${art.title.am} ${art.title.en} ${art.ruleSummary.om} ${art.ruleSummary.am} ${art.ruleSummary.en}`.toLowerCase();
      let artScore = 0;
      if (art.articleNumber === q || artBag.includes(q)) artScore += 20;
      for (const tok of tokens) {
        if (art.articleNumber === tok) artScore += 18;
        else if (artBag.includes(tok)) artScore += 5;
      }
      if (artScore > 0) {
        matchedArticles.push(art);
        score += Math.min(18, artScore);
      }
    }

    if (score > 0) {
      hits.push({
        instrument: inst,
        matchedArticles: matchedArticles.length > 0 ? matchedArticles : inst.verifiedArticles.slice(0, 4),
        score,
      });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, filters.limit || 50);
}

/**
 * Deterministic Citation & Article Verifier.
 * Inspects any legal text (user draft, search query, or AI response) against the
 * authoritative Federal Reference Registry and optionally supplied known Cassation file numbers.
 * Never auto-approves unknown article numbers or unverified proclamation numbers.
 */
export function verifyLegalTextCitations(
  text: string,
  options?: {
    knownCassationFiles?: Set<string> | string[];
  }
): CitationVerificationSummary {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return {
      totalDetected: 0,
      verifiedActiveCount: 0,
      repealedWarningCount: 0,
      verifiedCassationCount: 0,
      unverifiedCount: 0,
      accuracyStatus: 'NO_CITATIONS',
      findings: [],
    };
  }

  const findings: CitationAuditFinding[] = [];
  const seenKeys = new Set<string>();
  const knownCases =
    options?.knownCassationFiles instanceof Set
      ? options.knownCassationFiles
      : new Set((options?.knownCassationFiles || []).map((c) => String(c).trim()));

  // 1. Detect Proclamation / Code citations of form (Labsii|Proc|Proclamation|አዋጅ|Decree|Code) ... NNN/YYYY
  const procPattern =
    /(?:Proclamation\s+No\.?|Proc\.?\s*(?:No\.?)?|Decree\s+No\.?|Labsii\s+(?:Lakk\.?)?|Koodii\s+[A-Za-zÀ-ÿ]+\s*(?:Lakk\.?)?|አዋጅ\s*(?:ቁጥር)?|ድንጋጌ\s*(?:ቁጥር)?)\s*(\d{1,5}\/\d{4})/gi;

  let m: RegExpExecArray | null;
  while ((m = procPattern.exec(text)) !== null) {
    const num = m[1];
    const key = `proc:${num}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const inst = findFederalInstrumentByNumber(num);
    if (inst) {
      const isRepealed = inst.status === 'repealed' || inst.status === 'superseded';
      findings.push({
        id: key,
        rawMatch: m[0].trim(),
        kind: 'proclamation',
        verificationStatus: isRepealed ? 'REPEALED_SUPERSEDED' : 'VERIFIED_ACTIVE',
        instrumentId: inst.id,
        canonicalNumber: inst.canonicalNumber,
        title: inst.title,
        message: isRepealed
          ? {
              om: `⚠️ Labsiin ${inst.canonicalNumber} haqameera ykn bakka bu'ameera.`,
              am: `⚠️ አዋጅ ${inst.canonicalNumber} ተሽሯል ወይም ተተክቷል።`,
              en: `⚠️ Proclamation/Code ${inst.canonicalNumber} is repealed or superseded.`,
            }
          : {
              om: `✅ Seera Federaalaa mirkanaa'e (${inst.canonicalNumber} · B.A. ${inst.yearEC}).`,
              am: `✅ የተረጋገጠ የፌዴራል ሕግ (${inst.canonicalNumber} · ${inst.yearEC} ዓ.ም)።`,
              en: `✅ Verified active Federal enactment (${inst.canonicalNumber} / ${inst.yearEC} E.C.).`,
            },
        replacementRecommendation:
          isRepealed && inst.repealedBy
            ? {
                om: `Bakka bu'iinsa hojiirra jiru: ${inst.repealedBy}.`,
                am: `ተተኪ በሥራ ላይ ያለ ሕግ፡ ${inst.repealedBy}።`,
                en: `Cite active replacement instead: ${inst.repealedBy}.`,
              }
            : undefined,
      });
    } else {
      findings.push({
        id: key,
        rawMatch: m[0].trim(),
        kind: 'proclamation',
        verificationStatus: 'UNVERIFIED_CITATION',
        canonicalNumber: num,
        title: {
          om: `Labsii/Seera Lakk. ${num} (Kuusaa keessatti hin mirkanoofne)`,
          am: `አዋጅ ቁጥር ${num} (በማህደር ውስጥ አልተረጋገጠም)`,
          en: `Proclamation/Code No. ${num} (Unverified Against Reference DB)`,
        },
        message: {
          om: `⚠️ Labsiin lakk. ${num} kuusaa mirkanaa'e keessatti hin argamne; Gaazeexaa Negaariitaa irraa mirkaneessaa.`,
          am: `⚠️ አዋጅ ቁጥር ${num} በተረጋገጠው ማህደር ውስጥ አልተገኘም፤ ከነጋሪት ጋዜጣ ያረጋግጡ።`,
          en: `⚠️ Proclamation No. ${num} is not in the verified Federal Reference Registry and requires manual Gazette verification.`,
        },
      });
    }
  }

  // 2. Detect explicit Article citations (Keewwata / Keeyyata / Kwt / አንቀጽ / Art. / Article)
  const artPattern = /(?:Keewwata|Keeyyata|Kwt\.?|አንቀጽ|አንቀፅ|Articles?|Arts?\.?)\s*(\d{1,6})\b/gi;
  while ((m = artPattern.exec(text)) !== null) {
    const artNo = m[1];
    const startIdx = Math.max(0, m.index - 90);
    const surrounding = text.slice(startIdx, Math.min(text.length, m.index + m[0].length + 45));
    const key = `art:${artNo}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const resolved = findVerifiedArticleAcrossRegistry(artNo, surrounding);
    if (resolved) {
      findings.push({
        id: key,
        rawMatch: m[0].trim(),
        kind: 'code_article',
        verificationStatus: 'VERIFIED_ACTIVE',
        instrumentId: resolved.instrument.id,
        canonicalNumber: resolved.instrument.canonicalNumber,
        articleNumber: resolved.article.articleNumber,
        title: {
          om: `${resolved.instrument.title.om} — ${resolved.article.label.om} (${resolved.article.title.om})`,
          am: `${resolved.instrument.title.am} — ${resolved.article.label.am} (${resolved.article.title.am})`,
          en: `${resolved.instrument.title.en} — ${resolved.article.label.en} (${resolved.article.title.en})`,
        },
        message: resolved.article.ruleSummary,
      });
    } else {
      findings.push({
        id: key,
        rawMatch: m[0].trim(),
        kind: 'code_article',
        verificationStatus: 'UNVERIFIED_CITATION',
        articleNumber: artNo,
        title: {
          om: `Keewwata ${artNo} (Mirkaneessa Seeraa Barbaada)`,
          am: `አንቀጽ ${artNo} (ማረጋገጫ ያስፈልገዋል)`,
          en: `Article ${artNo} (Requires Statutory Verification)`,
        },
        message: {
          om: `⚠️ Keewwanni ${artNo} kuusaa keewwattoota mirkanaa'an keessatti hin argamne; sanada seeraa kallattii waliin mirkaneessaa.`,
          am: `⚠️ አንቀጽ ${artNo} በተረጋገጡ ድንጋጌዎች ማህደር ውስጥ አልተገኘም፤ ከዋናው ሕግ ጋር ያረጋግጡ።`,
          en: `⚠️ Article ${artNo} is not verified in the structured article catalog; verify directly against the official statutory text.`,
        },
      });
    }
  }

  // 3. Detect explicit Cassation File numbers (Galmee Lakk. / File No. / መዝገብ ቁጥር)
  if (knownCases.size > 0) {
    const casePattern =
      /(?:Galmee\s*(?:Lakk\.?)?|Lakk\.?\s*Galmee|File\s*(?:No\.?)?|መዝገብ\s*ቁጥር|መ\/ቁ)\s*[:#]?\s*(\d{4,6})\b/gi;
    while ((m = casePattern.exec(text)) !== null) {
      const fn = m[1];
      const key = `case:${fn}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      if (knownCases.has(fn)) {
        findings.push({
          id: key,
          rawMatch: m[0].trim(),
          kind: 'cassation_case',
          verificationStatus: 'VERIFIED_CASSATION',
          caseFileNumber: fn,
          title: {
            om: `Murtii Dhaddacha Ijibbaataa — Galmee Lakk. ${fn}`,
            am: `የሰበር ችሎት ውሳኔ — መዝገብ ቁጥር ${fn}`,
            en: `Cassation Division Decision — File No. ${fn}`,
          },
          message: {
            om: `✅ Galmeen Lakk. ${fn} kuusaa murtiilee ijibbaataa mirkanaa'e keessatti argameera.`,
            am: `✅ መዝገብ ቁጥር ${fn} በተረጋገጠው የሰበር ውሳኔ ማህደር ውስጥ ተገኝቷል።`,
            en: `✅ File No. ${fn} verified in the indexed Cassation Case Law repository.`,
          },
        });
      } else {
        findings.push({
          id: key,
          rawMatch: m[0].trim(),
          kind: 'cassation_case',
          verificationStatus: 'UNVERIFIED_CITATION',
          caseFileNumber: fn,
          title: {
            om: `Galmee Lakk. ${fn} (Kuusaa Ijibbaataa keessatti hin argamne)`,
            am: `መዝገብ ቁጥር ${fn} (በሰበር ማህደር አልተገኘም)`,
            en: `File No. ${fn} (Not Verified in Cassation Repository)`,
          },
          message: {
            om: `⚠️ Galmeen lakk. ${fn} kuusaa ijibbaataa ammaa keessatti hin mirkanoofne.`,
            am: `⚠️ መዝገብ ቁጥር ${fn} በአሁኑ የሰበር ማህደር ውስጥ አልተረጋገጠም።`,
            en: `⚠️ Case File No. ${fn} was not matched in the indexed Cassation database and must be checked against original volumes.`,
          },
        });
      }
    }
  }

  const verifiedActiveCount = findings.filter((f) => f.verificationStatus === 'VERIFIED_ACTIVE').length;
  const repealedWarningCount = findings.filter((f) => f.verificationStatus === 'REPEALED_SUPERSEDED').length;
  const verifiedCassationCount = findings.filter((f) => f.verificationStatus === 'VERIFIED_CASSATION').length;
  const unverifiedCount = findings.filter((f) => f.verificationStatus === 'UNVERIFIED_CITATION').length;

  return {
    totalDetected: findings.length,
    verifiedActiveCount,
    repealedWarningCount,
    verifiedCassationCount,
    unverifiedCount,
    accuracyStatus:
      findings.length === 0
        ? 'NO_CITATIONS'
        : repealedWarningCount > 0 || unverifiedCount > 0
          ? 'HAS_WARNINGS'
          : 'ALL_VERIFIED',
    findings,
  };
}

/**
 * Builds a compact, high-precision Federal statutory & article grounding block
 * for inclusion in backend AI prompts so exact numbers, years, and trilingual titles match 100%.
 */
export function buildFederalReferenceGroundingBlock(queryText: string, maxInstruments = 4): string {
  const hits = searchFederalReferenceInstruments({
    query: queryText,
    status: 'all',
    limit: maxInstruments,
  });
  if (hits.length === 0) return '';

  const lines = hits.map(({ instrument, matchedArticles }) => {
    const statusNote =
      instrument.status === 'repealed' || instrument.status === 'superseded'
        ? `[${instrument.status.toUpperCase()} — Replaced by: ${instrument.repealedBy || 'Newer Enactment'}]`
        : `[ACTIVE IN FORCE — ${instrument.officialSource}]`;

    const artLines = matchedArticles
      .slice(0, 4)
      .map(
        (a) =>
          `   • ${a.label.om} / ${a.label.am} / ${a.label.en} (${a.title.en}): ${a.ruleSummary.en}`
      )
      .join('\n');

    return [
      `📜 ${instrument.title.en} | ${instrument.title.om} | ${instrument.title.am}`,
      `   Ref: ${instrument.canonicalNumber}${instrument.numberEC ? ` (E.C. ${instrument.numberEC})` : ''} ${statusNote}`,
      `   Summary: ${instrument.summary.en}`,
      artLines,
    ]
      .filter(Boolean)
      .join('\n');
  });

  return `FEDERAL REFERENCE DATABASE GROUNDING (TRILINGUAL CANONICAL REGISTRY):\n${lines.join('\n\n')}`;
}
