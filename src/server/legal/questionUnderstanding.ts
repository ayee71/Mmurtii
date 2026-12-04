import type {
  LegalJurisdiction,
  LegalLanguage,
  LegalQuestionAnalysis,
  ResearchMode,
} from "./legalTypes";
import { findMatchingFoundationalTerms } from "../../shared/foundationalLegalGlossary";
import { getTokenStems, normalizeLegalText } from "../../shared/legalKeywordMatcher";

interface ConceptDefinition {
  concept: string;
  domain: string;
  om: string[];
  am: string[];
  en: string[];
  counterConcept?: string;
}

/**
 * Ethiopian Federal & Oromia Trilingual Legal Concept & Synonym Ontology (§5).
 * Ensures different formulations asking about the same legal issue retrieve the
 * governing statutes and Cassation precedents regardless of wording or language.
 */
const LEGAL_CONCEPT_GRAPH: ConceptDefinition[] = [
  {
    concept: "inheritance_succession",
    domain: "Family and Inheritance Law",
    om: [
      "dhaala", "dhaaltuu", "dhaaltummaa", "dhaamoo", "du'aa", "qabeenya dhaalaa",
      "mirga dhaalaa", "ilmaan dhaaltuu", "dhaala seeraan ala", "dhaaltota",
    ],
    am: [
      "ውርስ", "ወራሽ", "ወራሽነት", "ኑዛዜ", "የውርስ ንብረት", "ሟች", "የወራሽነት ማረጋገጫ", "ውርስ ክፍፍል",
    ],
    en: [
      "inheritance", "succession", "heir", "estate", "will", "testament",
      "intestate", "partition of estate", "legacy", "devolution",
    ],
  },
  {
    concept: "ownership_possession",
    domain: "Land and Property Law",
    om: [
      "abbummaa", "qabiyyee", "abbaa qabiyyee", "qabeenya", "wabii abbummaa",
      "kaartaa", "ragaa abbummaa", "fudhatama qabiyyee", "beenyaa", "qabeenya fudhatame",
    ],
    am: [
      "ባለቤትነት", "ይዞታ", "ባለይዞታ", "ንብረት", "ካርታ", "የባለቤትነት ማረጋገጫ", "ካሳ", "የንብረት መብት",
    ],
    en: [
      "ownership", "possession", "title", "title deed", "property right",
      "expropriation", "compensation", "eviction", "adverse possession", "holding right",
    ],
  },
  {
    concept: "limitation_periods",
    domain: "Civil Code and Civil Procedure Materials",
    om: [
      "darbiinsa yeroo", "yeroo daangaa", "yeroon darbuu", "daangaa yeroo",
      "himannaan yeroon darbuu", "yeroo falmii", "yeroo iyyannoo",
    ],
    am: [
      "ይርጋ", "የይርጋ ጊዜ", "የጊዜ ገደብ", "ጊዜ ያለፈበት", "የክስ ማቅረቢያ ጊዜ",
    ],
    en: [
      "limitation", "limitation period", "statute of limitations", "prescription",
      "time bar", "time limit", "laches", "expiry", "statutory deadline",
    ],
    counterConcept: "interruption_suspension_of_limitation",
  },
  {
    concept: "evidence_burden_of_proof",
    domain: "Evidence and Procedure",
    om: [
      "ragaa", "ba'aa ragaa", "mirkaneessuu", "ragaa barreeffamaa", "ragaa namaa",
      "dhugaa bahuu", "amanamummaa ragaa", "qorannoo ragaa", "fudhatama ragaa",
    ],
    am: [
      "ማስረጃ", "የማስረዳት ሸክም", "የሰነድ ማስረጃ", "የምስክር ቃል", "ማስረጃ ምዘና", "አስረጂነት",
    ],
    en: [
      "evidence", "burden of proof", "standard of proof", "witness",
      "documentary evidence", "admissibility", "corroboration", "presumption",
    ],
  },
  {
    concept: "contract_validity",
    domain: "Civil Code and Civil Procedure Materials",
    om: [
      "waliigaltee", "ragga'iinsa waliigaltee", "diigamuu waliigaltee", "cabinsa waliigaltee",
      "mallattoo", "hayyama", "dhorkaa", "waliigaltee bu'aa hin qabne", "waliigaltee barreeffamaa",
    ],
    am: [
      "ውል", "የውል ጸንቶ መቆየት", "ውል ማፍረስ", "የውል መሰረዝ", "ውል መፈጸም", "ህገወጥ ውል", "የጽሑፍ ውል",
    ],
    en: [
      "contract", "validity", "void", "voidable", "breach of contract",
      "rescission", "termination of contract", "specific performance", "consent", "registration",
    ],
  },
  {
    concept: "jurisdiction",
    domain: "Civil Code and Civil Procedure Materials",
    om: [
      "aangoo mana murtii", "aangoo dhimmaa", "aangoo naannoo", "aangoo hundee",
      "aangoo dhimmicha ilaaluu", "mana murtii aangoo qabu", "mormii sadarkaa jalqabaa",
    ],
    am: [
      "ሥልጣን", "የፍርድ ቤት ሥልጣን", "የነገረ ሥልጣን", "የአካባቢ ሥልጣን", "የመጀመሪያ መቃወሚያ",
    ],
    en: [
      "jurisdiction", "subject matter jurisdiction", "material jurisdiction", "local jurisdiction",
      "competence", "preliminary objection", "forum", "federal court", "regional court",
    ],
  },
  {
    concept: "appeal_cassation",
    domain: "Evidence and Procedure",
    om: [
      "oliyyannoo", "ijibbaata", "dhaddacha ijibbaataa", "ilaalcha deebii",
      "dogoggora seeraa bu'uuraa", "yeroo oliyyannoo", "galmee ijibbaataa", "murtii dhumaa",
    ],
    am: [
      "ይግባኝ", "ሰበር", "ሰበር ሰሚ ችሎት", "ዳግም ዳኝነት", "መሠረታዊ የሕግ ስህተት", "የይግባኝ ጊዜ",
    ],
    en: [
      "appeal", "cassation", "fundamental error of law", "review of judgment",
      "final judgment", "petition", "leave to appeal", "stay of execution",
    ],
  },
  {
    concept: "execution_of_judgments",
    domain: "Evidence and Procedure",
    om: [
      "raawwii murtii", "dhaddacha raawwii", "qabeenya qabuu", "caalbaasii",
      "ajaja raawwii", "murtii raawwachiisuu", "mormii gartuu sadaffaa",
    ],
    am: [
      "አፈጻጸም", "የፍርድ አፈጻጸም", "ንብረት ማገድ", "ጨረታ", "የሶስተኛ ወገን መቃወሚያ",
    ],
    en: [
      "execution", "enforcement of judgment", "attachment", "auction", "garnishment",
      "third party objection", "writ of execution", "decree execution",
    ],
  },
  {
    concept: "land_boundary_disputes",
    domain: "Land and Property Law",
    om: [
      "lafa", "lafa baadiyyaa", "lafa magaalaa", "daangaa", "sarara daangaa",
      "qabiyyee lafaa", "kiraa lafaa", "lafa fudhachuu", "242/2014", "455/2005", "1161/2019",
    ],
    am: [
      "መሬት", "የገጠር መሬት", "የከተማ ቦታ", "ድንበር", "የወሰን ክርክር", "ሊዝ", "የመሬት ይዞታ",
    ],
    en: [
      "land", "rural land", "urban land", "lease", "boundary", "boundary dispute",
      "encroachment", "landholding", "expropriation", "demarcation", "land certification",
    ],
  },
  {
    concept: "family_marital_property",
    domain: "Family and Inheritance Law",
    om: [
      "gaa'ila", "qabeenya waloo", "qabeenya dhuunfaa", "hiikaa", "gargar bahuu",
      "qunnamtii gaa'ilaan alaa", "qooddii qabeenyaa", "nyaata fi guddina daa'imaa", "guddisa",
    ],
    am: [
      "ጋብቻ", "የጋራ ንብረት", "የግል ንብረት", "ፍቺ", "ቀለብ", "የልጅ አስተዳደግ", "የባልና ሚስት ንብረት",
    ],
    en: [
      "family", "marriage", "marital property", "common property", "personal property",
      "divorce", "maintenance", "alimony", "child custody", "irregular union",
    ],
  },
  {
    concept: "labor_employment",
    domain: "Administrative and Constitutional Law",
    om: [
      "hojjetaa", "hojjechiisaa", "ari'uu", "hojiirraa gaggeessuu", "beenyaa hojjetaa",
      "kaffaltii tajaajilaa", "1156/2019", "1156/2011", "waldaa hojjettootaa", "akeekkachiisa",
    ],
    am: [
      "አሰሪና ሰራተኛ", "ሰራተኛ", "ስንብት", "ካሳ", "ያለማስጠንቀቂያ", "የአገልግሎት ክፍያ", "1156",
    ],
    en: [
      "labor", "employment", "dismissal", "termination", "summary dismissal",
      "severance pay", "notice period", "wrongful termination", "labor proclamation",
    ],
  },
  {
    concept: "criminal_procedure_bail",
    domain: "Criminal Code and Criminal Procedure Materials",
    om: [
      "yakka", "adabbii", "hidhaa", "wabiin bahuu", "mirga wabii", "wabii",
      "qorannoo poolisii", "himannaa yakkaa", "falmii yakkaa", "yakka cimaa",
      "shakkamaa", "himatamaa", "qabamuu",
    ],
    am: [
      "ወንጀል", "ቅጣት", "እስራት", "ዋስትና", "የዋስትና መብት", "ክስ", "የወንጀል ሥነ-ሥርዓት", "ተጠርጣሪ",
    ],
    en: [
      "criminal", "crime", "offense", "bail", "bond", "sentence", "prosecution",
      "arrest", "remand", "indictment", "mitigation", "accused", "suspect",
    ],
  },
  {
    concept: "constitutional_fundamental_rights",
    domain: "Administrative and Constitutional Law",
    om: [
      "heera", "heera mootummaa", "mirga namoommaa", "walqixxummaa", "ol-aantummaa heeraa",
      "mirga dubbachuu", "mirga dhagahamuu", "mirga dubartootaa", "35", "37", "19",
    ],
    am: [
      "ሕገ-መንግሥት", "መሰረታዊ መብቶች", "ሰብአዊ መብት", "እኩልነት", "የፍትህ ተደራሽነት",
    ],
    en: [
      "constitution", "constitutional right", "fundamental rights", "human rights",
      "equality", "fair trial", "due process", "access to justice", "freedom of expression",
    ],
  },
  {
    concept: "administrative_civil_service",
    domain: "Administrative and Constitutional Law",
    om: [
      "bulchiinsa", "murtii bulchiinsaa", "hojii mootummaa", "hojjetaa mootummaa",
      "aangoon ala", "iyyata bulchiinsaa", "komii bulchiinsaa",
    ],
    am: [
      "አስተዳደር", "የአስተዳደር ውሳኔ", "የመንግስት ሰራተኛ", "ስልጣን በላይ", "የአስተዳደር ስነ-ስርዓት",
    ],
    en: [
      "administrative", "administrative decision", "judicial review", "civil service",
      "public servant", "ultra vires", "agency decision", "exhaustion of remedies",
    ],
  },
  {
    concept: "commercial_companies_banking",
    domain: "Civil Code and Civil Procedure Materials",
    om: [
      "daldala", "koodii daldalaa", "waldaa aksiyoonaa", "aksiyoona", "waldaa itti gaafatamummaan daanga'e",
      "baankii", "qabsiisa", "qabsiisa qabeenyaa", "liqii", "kasaaraa", "1243/2021",
    ],
    am: [
      "ንግድ", "የንግድ ሕግ", "አክሲዮን", "አክሲዮን ማህበር", "ኃላፊነቱ የተወሰነ", "ባንክ", "መያዣ", "ብድር", "ኪሳራ",
    ],
    en: [
      "commercial", "commercial code", "share company", "plc", "shareholder", "bank",
      "mortgage", "pledge", "foreclosure", "loan", "bankruptcy", "insolvency",
    ],
  },
  {
    concept: "tax_customs_revenues",
    domain: "Administrative and Constitutional Law",
    om: [
      "gibira", "taaksii", "abbaa taayitaa galiiwwanii", "gumuruka", "kaffaltii gibiraa", "983/2016",
    ],
    am: [
      "ታክስ", "ግብር", "የገቢዎች ባለሥልጣን", "ጉምሩክ", "የታክስ ይግባኝ",
    ],
    en: [
      "tax", "taxation", "revenues", "customs", "assessment", "vat", "income tax", "tax appeal",
    ],
  },
  {
    concept: "tenancy_lease_housing",
    domain: "Land and Property Law",
    om: [
      "kiraa", "kiraa manaa", "kireeffataa", "kireessaa", "kireeffamaa", "2896",
      "mana kireeffame", "baasuu kireeffataa",
    ],
    am: [
      "ኪራይ", "የቤት ኪራይ", "ተከራይ", "አከራይ", "ውል ማቋረጥ",
    ],
    en: [
      "tenancy", "lease", "rent", "tenant", "landlord", "lessor", "lessee", "housing lease",
    ],
  },
  {
    concept: "tort_extra_contractual_liability",
    domain: "Civil Code and Civil Procedure Materials",
    om: [
      "miidhaa", "dirqama al-waliigaltee", "balleessaa", "beenyaa miidhaa", "beenyaa du'aa",
      "beenyaa qallaba", "qallaba daa'imaa", "beenyaa hamilee", "baasii awwaalchaa", "baasii yaalaa",
      "qalkaba", "qallaba", "galii du'aa", "bineensa", "kanniisa", "cinninsa", "du'a",
      "2027", "2035", "2071", "2090", "2091", "2092", "2095", "2102", "2146", "2147",
      "itti gaafatamummaa", "balaa", "799/2005",
    ],
    am: [
      "ከውል ውጭ ኃላፊነት", "ጉዳት", "ቸልተኝነት", "ጥፋት", "ካሳ", "የሞት ካሳ", "የቀብር ወጪ",
      "የሕክምና ወጪ", "የሞራል ካሳ", "ቀለብ", "የልጅ ቀለብ", "እንስሳ", "ንብ", "2071", "2091", "2092", "2095", "2146", "2147",
    ],
    en: [
      "tort", "extra-contractual", "negligence", "fault", "liability", "strict liability",
      "animal liability", "bee sting", "wrongful death", "death compensation", "fatal injury", "funeral expenses",
      "medical expenses", "moral damages", "dependents maintenance", "child maintenance", "compensation for injury",
    ],
  },
  {
    concept: "res_judicata_litigation_bars",
    domain: "Evidence and Procedure",
    om: [
      "dhimma murtii dhumaa argate", "murtii dhumaa", "dursitummaa", "sdfhh kwt 5", "kwt 5",
      "irra deebiin himachuu", "mormii duraa",
    ],
    am: [
      "ቀደም ሲል የተወሰነ", "የመጨረሻ ፍርድ", "የቅድሚያ ክስ", "res judicata",
    ],
    en: [
      "res judicata", "prior suit", "final decision", "estoppel", "claim preclusion",
      "duplicate suit", "bar of suit",
    ],
  },
  {
    concept: "adr_arbitration_gadaa_mediation",
    domain: "Evidence and Procedure",
    om: [
      "araara", "jaarsummaa", "shimagillee", "aadaa", "gadaa", "marii araaraa",
      "jaarsa biyyaa", "furmaata al-manaa murtii",
    ],
    am: [
      "እርቅ", "ሽምግልና", "ግልግል", "አማራጭ የሙግት መፍቻ",
    ],
    en: [
      "arbitration", "mediation", "conciliation", "settlement", "compromise",
      "alternative dispute resolution", "adr", "customary dispute resolution",
    ],
  },
  {
    concept: "criminal_offenses_theft_fraud",
    domain: "Criminal Code and Criminal Procedure Materials",
    om: [
      "hattoo", "hattoota", "saamicha", "gowwoomsaa", "malaammaltummaa", "414/2004", "665",
      "yakka qabeenyaa", "qabeenya fudhachuu",
    ],
    am: [
      "ስርቆት", "ዝርፊያ", "ማታለል", "ሙስና", "እምነት ማጉደል", "665",
    ],
    en: [
      "theft", "robbery", "fraud", "forgery", "embezzlement", "corruption", "breach of trust",
    ],
  },
  {
    concept: "court_management_judicial_ethics",
    domain: "Evidence and Procedure",
    om: [
      "maanuwaali", "hojjii mana murtii", "galmee gubbaa", "abbaa seerummaa",
      "216/2011", "213/2011", "1234/2013",
    ],
    am: [
      "የፍርድ ቤት አደረጃጀት", "ዳኝነት", "መዝገብ አያያዝ", "213/2011", "1234/2013",
    ],
    en: [
      "judicial administration", "court manual", "case registry", "court organization",
      "judicial independence", "ethics",
    ],
  },
];

export function detectLegalLanguage(text: string): LegalLanguage {
  if (/[\u1200-\u137F]/.test(text)) {
    return "am";
  }
  const omMarkers = [
    "akka", "maal", "maaliif", "keeyyata", "keewwata", "labsii", "seera", "mana murtii",
    "dhaddacha", "ijibbaataa", "qabiyyee", "galmee", "beenyaa", "hojjetaa", "hojjataa",
    "gaa'ila", "dhaala", "darbiinsa", "oli", "qaba", "ta'e", "irratti", "waliin",
  ];
  const lower = text.toLowerCase();
  const omHits = omMarkers.filter((m) => lower.includes(m)).length;
  if (omHits >= 1) return "om";
  // Double vowels typical of Afaan Oromoo orthography
  if (/(aa|ee|ii|oo|uu)/i.test(text) && !/\b(the|and|what|under|proclamation|court|file)\b/i.test(lower)) {
    return "om";
  }
  return "en";
}

export function expandLegalSynonymsAndConcepts(queryText: string): {
  detectedConcepts: string[];
  subjectDomain: string;
  expandedSynonyms: string[];
  terminology: string[];
} {
  const normalized = normalizeLegalText(queryText);
  if (!normalized) {
    return {
      detectedConcepts: [],
      subjectDomain: "General Ethiopian & Oromia Law",
      expandedSynonyms: [],
      terminology: [],
    };
  }

  const queryWordSet = new Set(normalized.split(" ").filter(Boolean));
  const queryStemSet = new Set<string>();
  for (const w of queryWordSet) {
    for (const s of getTokenStems(w)) {
      if (s.length >= 3) queryStemSet.add(s);
    }
  }

  const detectedConcepts: string[] = [];
  const domains: string[] = [];
  const synSet = new Set<string>();
  const termSet = new Set<string>();

  const hasExplicitInheritanceTerms =
    /\b(dhaala|dhaaltuu|dhaaltota|dhaaltummaa|dhaamoo|qabeenya dhaalaa|mirga dhaalaa|inherit|inheritance|succession|heir|estate|testament|will)\b/i.test(normalized) ||
    /(ውርስ|ወራሽ|ኑዛዜ)/.test(queryText);
  const hasWrongfulDeathOrMaintenanceTortTerms =
    /(beenyaa\s+du\s*a|beenyaa\s+du'aa|qallaba\s+daa|wrongful\s+death|death\s+compensation|dependents\s+maintenance|የሞት\s*ካሳ|በልጅ\s*ቀለብ)/i.test(queryText) ||
    /(beenyaa\s+du\s*aa|qallaba)/.test(normalized);

  for (const node of LEGAL_CONCEPT_GRAPH) {
    if (
      node.concept === "inheritance_succession" &&
      hasWrongfulDeathOrMaintenanceTortTerms &&
      !hasExplicitInheritanceTerms
    ) {
      // Do not classify a wrongful-death / child-maintenance tort claim as succession just because it refers to the deceased ("du'aa").
      continue;
    }
    const allTerms = [...node.om, ...node.am, ...node.en];
    const matchedTerms = allTerms.filter((t) => {
      const tNorm = normalizeLegalText(t);
      if (!tNorm) return false;
      if (tNorm.includes(" ")) {
        return normalized.includes(tNorm);
      }
      if (/^\d+(?:\/\d+)?$/.test(tNorm)) {
        return queryWordSet.has(tNorm);
      }
      if (queryWordSet.has(tNorm) || (tNorm.length >= 4 && normalized.includes(tNorm))) {
        return true;
      }
      return getTokenStems(tNorm).some((st) => st.length >= 3 && queryStemSet.has(st));
    });

    if (matchedTerms.length > 0) {
      detectedConcepts.push(node.concept);
      domains.push(node.domain);
      for (const m of matchedTerms) termSet.add(m);
      // Cross-pollinate trilingual synonyms across all 3 languages
      for (const s of [...node.om.slice(0, 7), ...node.am.slice(0, 6), ...node.en.slice(0, 7)]) {
        synSet.add(s);
      }
    }
  }

  // Enrich synonyms from Foundational Ethiopian Legal Glossary when terms directly match the query
  const glossaryHits = findMatchingFoundationalTerms(queryText, 8);
  for (const entry of glossaryHits) {
    const candidates = [
      entry.om.term, ...entry.om.synonyms,
      entry.am.term, ...entry.am.synonyms,
      entry.en.term, ...entry.en.synonyms,
    ];
    const matchedGlossaryCandidate = candidates.find((c) => {
      const cNorm = normalizeLegalText(c);
      return cNorm.length >= 3 && (normalized.includes(cNorm) || getTokenStems(cNorm).some((s) => s.length >= 3 && queryStemSet.has(s)));
    });
    if (matchedGlossaryCandidate) {
      termSet.add(matchedGlossaryCandidate);
      synSet.add(entry.om.term);
      synSet.add(entry.am.term);
      synSet.add(entry.en.term);
      for (const s of [...entry.om.synonyms.slice(0, 2), ...entry.am.synonyms.slice(0, 2), ...entry.en.synonyms.slice(0, 2)]) {
        synSet.add(s);
      }
    }
  }

  return {
    detectedConcepts,
    subjectDomain: domains[0] || "General Ethiopian & Oromia Law",
    expandedSynonyms: [...synSet],
    terminology: [...termSet],
  };
}

export function analyzeLegalQuestion(args: {
  question: string;
  language?: LegalLanguage;
  jurisdiction?: LegalJurisdiction;
  relevantDate?: string;
  facts?: string;
}): LegalQuestionAnalysis {
  const q = (args.question || "").trim();
  const combined = `${q}\n${args.facts || ""}`.trim();
  const lower = combined.toLowerCase();
  const language: LegalLanguage = args.language || detectLegalLanguage(q);

  // Extract case numbers (Cassation File Nos / Galmee Lakk. / መዝገብ ቁጥር)
  const caseNumbers = new Set<string>();
  const casePatterns = [
    /(?:galmee(?:\s*lakk\.?)?|lakk\.?\s*galmee|file\s*(?:no\.?|number)|case\s*(?:no\.?|number)|መዝገብ\s*ቁጥር)\s*[:#-]?\s*(\d{4,8})/gi,
    /\b(\d{5,7})\b/g,
  ];
  for (const pat of casePatterns) {
    let m: RegExpExecArray | null;
    while ((m = pat.exec(combined)) !== null) {
      if (m[1]) caseNumbers.add(m[1]);
    }
  }

  // Extract proclamation / regulation numbers (e.g., 1156/2019, 242/2014, or "labsii 1156")
  const procNumbers = new Set<string>();
  const procSlashPat = /\b(\d{2,8}\/\d{4})\b/g;
  let pm: RegExpExecArray | null;
  while ((pm = procSlashPat.exec(combined)) !== null) {
    if (pm[1]) procNumbers.add(pm[1]);
  }
  const procKeywordPat = /(?:labsii|proclamation|proc\.?|dambii|qajeelfama|regulation|directive|አዋጅ|ደንብ|መመሪያ)(?:\s*(?:lakk\.?|lakkoofsa|no\.?|number|ቁጥር))?\s*[:#-]?\s*(\d{2,8}(?:\/\d{4})?)\b/gi;
  let pkm: RegExpExecArray | null;
  while ((pkm = procKeywordPat.exec(combined)) !== null) {
    if (pkm[1]) procNumbers.add(pkm[1]);
  }

  // Extract article numbers (supports single and chained lists like "kwt 2146 fi 2147", "Arts. 2071, 2095 and 2146")
  const articleNumbers = new Set<string>();
  const artClausePat = /(?:kwt\.?|keeyyata|keewwata|keyyata|art\.?|articles?|አንቀጽ|አንቀፅ|አንቀጾች)\s*[:#-]?\s*(\d{1,4}(?:\(\d+\))?(?:\s*(?:,|;|fi|ykn|and|or|እና|ወይም)\s*\d{1,4}(?:\(\d+\))?)*)/gi;
  let am: RegExpExecArray | null;
  while ((am = artClausePat.exec(combined)) !== null) {
    if (!am[1]) continue;
    const parts = am[1].match(/\d{1,4}(?:\(\d+\))?/g);
    if (parts) {
      for (const part of parts) articleNumbers.add(part);
    }
  }

  // Jurisdiction inference
  let inferredJurisdiction: LegalJurisdiction = args.jurisdiction || "unknown";
  const mentionsOromia = /(oromia|oromiyaa|caffee|ኦሮሚያ|ጨፌ|bulchiinsa naannoo oromiyaa)/i.test(combined);
  const mentionsFederal = /(federal|federaala|fdre|cassation|ijibbaata|ሰበር|ፌዴራል|1156|1243)/i.test(combined);
  if (!args.jurisdiction || args.jurisdiction === "unknown") {
    if (mentionsOromia && mentionsFederal) inferredJurisdiction = "both";
    else if (mentionsOromia) inferredJurisdiction = "oromia";
    else if (mentionsFederal) inferredJurisdiction = "federal";
    else inferredJurisdiction = "both";
  }

  // Procedural stage detection
  let proceduralStage = "Substantive Legal Inquiry / Pre-litigation";
  if (/(ijibbaata|cassation|ሰበር)/i.test(lower)) {
    proceduralStage = "Cassation Review (Mana Murtii Waliigalaa Dhaddacha Ijibbaataa)";
  } else if (/(oliyyannoo|appeal|ይግባኝ)/i.test(lower)) {
    proceduralStage = "Appellate Stage (Sadarkaa Oliyyannoo)";
  } else if (/(raawwii|execution|አፈጻጸም)/i.test(lower)) {
    proceduralStage = "Judgment Execution (Raawwii Murtii)";
  } else if (/(mormii sadarkaa jalqabaa|preliminary objection|መጀመሪያ መቃወሚያ)/i.test(lower)) {
    proceduralStage = "Preliminary Objection Stage";
  } else if (/(qorannoo|arrest|bail|wabii|ዋስትና)/i.test(lower)) {
    proceduralStage = "Criminal Investigation / Bail Hearing";
  }

  // Requested remedy extraction
  let requestedRemedy = "Clarification of applicable Ethiopian/Oromia law and precedents";
  if (/(beenyaa|compensation|damages|ካሳ)/i.test(lower)) {
    requestedRemedy = "Compensation / Damages / Statutory Severance";
  } else if (/(diigamuu|annul|void|cancel|ማፍረስ|መሰረዝ)/i.test(lower)) {
    requestedRemedy = "Invalidation / Rescission / Annulment of act or contract";
  } else if (/(wabii|bail|ዋስትና)/i.test(lower)) {
    requestedRemedy = "Release on Bail / Constitutional Liberty Protection";
  } else if (/(qooddii|partition|share|ክፍፍል)/i.test(lower)) {
    requestedRemedy = "Division / Partition of Estate or Marital Property";
  } else if (/(darbiinsa yeroo|limitation|ይርጋ)/i.test(lower)) {
    requestedRemedy = "Limitation Bar / Procedural Dismissal Evaluation";
  } else if (/(raawwii|execution|enforce|አፈጻጸም)/i.test(lower)) {
    requestedRemedy = "Enforcement / Stay of Execution of Judgment";
  }

  // Separate user-supplied facts from missing facts
  const suppliedFacts: string[] = [];
  if (args.facts && args.facts.trim().length > 0) {
    suppliedFacts.push(
      ...args.facts
        .split(/[.\n;]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 8)
        .slice(0, 8)
    );
  }
  const missingFacts: string[] = [];
  if (!args.relevantDate && !/\b(19\d{2}|20[0-3]\d)\b/.test(combined)) {
    missingFacts.push(
      language === "am"
        ? "ጉዳዩ የተፈጸመበት ቀን/ዓ.ም (የሚፈጸመውን የሕግ እትም ለመለየት)"
        : language === "en"
          ? "Exact date of event or contract (needed to determine governing law version and limitation periods)"
          : "Guyyaa dhimmi kun itti raawwatame (seera yeroo sana hojiirra ture fi darbiinsa yeroo mirkaneessuuf)"
    );
  }
  if (!mentionsOromia && !mentionsFederal) {
    missingFacts.push(
      language === "am"
        ? "የሥልጣን ክልል (ፌዴራል ወይም ኦሮሚያ)"
        : language === "en"
          ? "Specific jurisdiction (Federal vs. Oromia Regional State)"
          : "Aangoo naannoo ykn Federaalaa (Mana Murtii Oromiyaa moo Federaalaa?)"
    );
  }
  if (!args.facts?.trim() && q.length < 100) {
    missingFacts.push(
      language === "am"
        ? "ዝርዝር የጉዳዩ ፍሬ ነገር እና የቀረቡ ማስረጃዎች"
        : language === "en"
          ? "Detailed material facts, party relationships, and documentary evidence"
          : "Dhugaawwan dhimmaa bal'aa fi ragaalee harka jiran"
    );
  }

  const { detectedConcepts, subjectDomain, expandedSynonyms, terminology } =
    expandLegalSynonymsAndConcepts(combined);

  // Complexity classification & Fast/Deep recommendation (§12)
  const isMultiIssue = detectedConcepts.length >= 2 || caseNumbers.size > 0 || combined.length > 260;
  const mentionsConflictOrException =
    /(conflict|exception|contrary|faallaa|addaddummaa|ልዩ ሁኔታ|ተቃራኒ|ijibbaata|cassation|ሰበር)/i.test(lower);

  let complexity: "simple" | "moderate" | "complex" = "simple";
  let recommendedMode: ResearchMode = "fast";
  let complexityReason = "Direct single-provision inquiry suitable for Fast Mode.";

  if (isMultiIssue || mentionsConflictOrException || missingFacts.length >= 2) {
    complexity = "complex";
    recommendedMode = "deep";
    complexityReason =
      "Multi-concept, precedent comparison, or potential conflicting-authority inquiry; Deep Research Mode recommended.";
  } else if (detectedConcepts.length === 1 || procNumbers.size > 0 || articleNumbers.size > 0) {
    complexity = "moderate";
    recommendedMode = "fast";
    complexityReason = "Focused statutory/article inquiry; Fast Mode works or Deep Research Mode for full cassation comparison.";
  }

  // Extract concise core legal question
  const actualLegalQuestion = q.length > 220 ? `${q.slice(0, 220).trim()}...` : q;

  return {
    originalQuestion: q,
    language,
    actualLegalQuestion,
    requestedRemedy,
    suppliedFacts,
    missingFacts,
    subjectDomain,
    detectedConcepts,
    jurisdiction: inferredJurisdiction,
    applicablePeriodOrLawVersion: args.relevantDate || (procNumbers.size > 0 ? [...procNumbers].join(", ") : undefined),
    proceduralStage,
    partiesAndRelationships: /(hojjetaa|employee|ሰራተኛ)/i.test(lower)
      ? "Employer – Employee"
      : /(baal|wife|husband|gaa'ila|ጋብቻ|spouse)/i.test(lower)
        ? "Spouses / Family Members"
        : /(dhaalt|heir|ወራሽ)/i.test(lower)
          ? "Heirs / Estate"
          : /(kireeffat|tenant|landlord|kiraa|ተከራይ)/i.test(lower)
            ? "Lessor – Lessee"
            : undefined,
    terminology,
    expandedSynonyms,
    extractedCaseNumbers: [...caseNumbers],
    extractedProclamationNumbers: [...procNumbers],
    extractedArticleNumbers: [...articleNumbers],
    complexity,
    recommendedMode,
    complexityReason,
  };
}
