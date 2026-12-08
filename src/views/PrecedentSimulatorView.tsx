import React, { useState } from 'react';
import { Language } from '../i18n/translations';
import { CASSATION_PRECEDENTS_DATA, CassationPrecedent } from '../data/cassationPrecedents';
import { analyticsService } from '../services/analytics';
import { generateLegalContent } from '../services/api';
import { PremiumGate } from '../components/PremiumGate';
import { AlertCircle, BookOpen, Scale } from 'lucide-react';

interface SimulationPreset {
  id: string;
  category: 'contract' | 'property' | 'labor' | 'family' | 'commercial';
  title: { om: string; am: string; en: string };
  scenario: { om: string; am: string; en: string };
  plaintiffStance: { om: string; am: string; en: string };
  defendantStance: { om: string; am: string; en: string };
}

interface SimulatorResult {
  analysisText: string;
  matchedPrecedents: CassationPrecedent[];
  applicableProvisions: string[];
  hasGroundedPrecedent: boolean;
}

function findGroundedPrecedents(
  category: string,
  fullText: string
): CassationPrecedent[] {
  const tokens = fullText
    .toLowerCase()
    .split(/[^a-z0-9\u1200-\u137f]+/)
    .filter((t) => t.length >= 3);

  if (tokens.length === 0) return [];

  const scored = CASSATION_PRECEDENTS_DATA.map((p) => {
    const haystack = [
      p.category,
      p.fileNumber,
      p.parties.om,
      p.parties.am,
      p.parties.en,
      p.legalIssue.om,
      p.legalIssue.am,
      p.legalIssue.en,
      p.bindingPrinciple.om,
      p.bindingPrinciple.am,
      p.bindingPrinciple.en,
      ...(p.statutoryProvisions || []),
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    if (p.category === category) {
      score += 2;
    }
    const seen = new Set<string>();
    for (const tok of tokens) {
      if (!seen.has(tok) && haystack.includes(tok)) {
        seen.add(tok);
        score += 1;
      }
    }
    return { precedent: p, score, tokenMatches: seen.size };
  })
    .filter((item) => item.tokenMatches >= 2 && item.score >= 3)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 2).map((s) => s.precedent);
}

export const PrecedentSimulatorView: React.FC<{ currentLang: Language }> = ({ currentLang }) => {
  const [category, setCategory] = useState<'contract' | 'property' | 'labor' | 'family' | 'commercial'>('contract');
  const [disputeDescription, setDisputeDescription] = useState('');
  const [plaintiffArguments, setPlaintiffArguments] = useState('');
  const [defendantArguments, setDefendantArguments] = useState('');
  const [judicialRole, setJudicialRole] = useState<'advocate' | 'judge' | 'citizen'>('advocate');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [simResult, setSimResult] = useState<SimulatorResult | null>(null);

  const presets: SimulationPreset[] = [
    {
      id: 'unregistered_sale',
      category: 'property',
      title: {
        om: 'Gurgurtaa Manaa Hin Galmoofne (Unregistered House Sale)',
        am: 'ያልተመዘገበ የቤት ሽያጭ ክርክር',
        en: 'Unregistered Immovable Property Sale',
      },
      scenario: {
        om: 'Waliigaltee gurgurtaa manaa ragaalee sadii duratti mallatteeffame garuu waajjira mirkaneessa sanadootaatti (DARA) hin galmoofne irratti abbaan qabeenyaa dhimma kiyya mana murtii geesse.',
        am: 'የቤት ሽያጭ ውል በሶስት ምስክሮች ፊት ተፈርሞ ነገር ግን በሰነዶች ማረጋገጫና ምዝገባ ኤጀንሲ (DARA) ሳይመዘገብ በመቅረቱ፣ ሻጭ ውሉ ፈራሽ እንዲሆንለት ክስ አቅርቧል።',
        en: 'A contract of sale of a residential house signed before three witnesses but not registered at the Documents Registration and Authentication Agency (DARA).',
      },
      plaintiffStance: {
        om: 'Waliigalteen qabeenya hin sochoonee kamiyyuu bu\'uura Koodii Siiviilii Keeyyata 1723 tiin yoo galmaa\'uu baate gatii hin qabu (null & void). Manni kiyya naaf deebi\'uu qaba.',
        am: 'በፍትሐብሔር ሕግ ቁጥር 1723 መሰረት የማይነቃነቅ ንብረት ውል ካልተመዘገበ በስተቀር ህጋዊ ውጤት የለውም። ስለዚህ ውሉ ፈራሽ ሆኖ ቤቱ ሊመለስልኝ ይገባል።',
        en: 'Under Civil Code Article 1723, any contract affecting immovable property is null and void unless registered. The property must be returned.',
      },
      defendantStance: {
        om: 'Gatiin manaa guutummaatti kaffalameera, harka qalleessaan mana keessa jiraadha, dorgommiin dhowwuun seera qabeessa miti, kaffaltiin beenyaa raawwatamuu qaba.',
        am: 'ሙሉ የሽያጭ ዋጋ ተከፍሏል፣ ይዞታው ተላልፏል፣ ለዓመታት ኖሬበታለሁ፤ ውሉ ፈራሽ ቢሆን እንኳ ከፍተኛ የካሳ ክፍያ ሊፈጸምልኝ ይገባል።',
        en: 'Full purchase price was paid, possession transferred, and I have lived in it for years. If voided, high compensatory restitution must be paid.',
      },
    },
    {
      id: 'oral_loan_dispute',
      category: 'contract',
      title: {
        om: 'Liqii Maallaqaa Afaanii (Oral Loan Dispute - Birrii >500)',
        am: 'በቃል የተደረገ የገንዘብ ብድር ክርክር',
        en: 'Oral Contract of Loan above 500 Birr',
      },
      scenario: {
        om: 'Waliigaltee liqii maallaqaa birrii 150,000 afaaniin ta\'ee fi namoonni ragaa sadii duratti raawwatame irratti liqii fudhataan maallaqa deebisuu dide.',
        am: 'የብር 150,000 የገንዘብ ብድር ውል በቃል ተደርጎ በምስክሮች ፊት የተፈጸመ ሲሆን፣ ተበዳሪው ገንዘቡን አልወሰድኩም በማለት ለመመለስ ፈቃደኛ አልሆነም።',
        en: 'An oral loan contract of 150,000 Birr witnessed by three people where the debtor refuses to repay, denying the existence of the loan.',
      },
      plaintiffStance: {
        om: 'Ragaalee namaa sadii qaba, isaanis maallaqni kaffalamuu isaa ni mirkaneessu, liqiin sun deebi\'uu qaba.',
        am: 'ሶስት ምስክሮች አሉኝ፣ እነሱም ብድሩ መፈጸሙን ያረጋግጣሉ። ስለዚህ ተበዳሪው ገንዘቤን ሊመልስ ይገባል።',
        en: 'I have three eyewitnesses who verified the physical hand-over of the money. The loan must be repaid based on moral obligation.',
      },
      defendantStance: {
        om: 'Bu\'uura Keeyyata 2472 tiin waliigaltee liqii birrii 500 ol ta\'e ragaa namaan mirkaneessuun dhoorkadha. Ragaan namaa dhiyaachuu hin qabu.',
        am: 'በፍትሐብሔር ሕግ ቁጥር 2472 መሰረት ከብር 500 በላይ ብድር በምስክር አይረጋገጥም። ስለዚህ ምስክር ሊሰማ አይገባም፣ ክሱ ውድቅ ይደረግ።',
        en: 'Under Civil Code Article 2472, loans exceeding 500 Birr cannot be proved by oral testimony. Eyewitnesses are legally inadmissible.',
      },
    },
    {
      id: 'unlawful_labor_termination',
      category: 'labor',
      title: {
        om: 'Hojii Addaan Kutuu Seeraan Alaa (Unlawful Employment Termination)',
        am: 'ያለአግባብ የስራ ውል ማቋረጥ ክርክር',
        en: 'Unlawful Labor Contract Termination',
      },
      scenario: {
        om: 'Hojjetaan mindaa ji\'aa qabu tokko akeekkachiisa malee guyyaa tokkotti hojiirraa gaggeeffame. Hojjechiisaan hojjetaan sun sababa hanqina dandeettiitiin gaggeeffame jedha.',
        am: 'አንድ የድርጅት ሰራተኛ ያለ ምንም ማስጠንቀቂያ በአንድ ቀን ውስጥ ከስራ ተሰናብቷል። ቀጣሪው ግን ሰራተኛው የተሰናበተው በክህሎት ማነስ ምክንያት ነው ይላል።',
        en: 'An employee was terminated instantly without notice. The employer argues termination was due to performance incapacity, while the employee claims illegal dismissal.',
      },
      plaintiffStance: {
        om: 'Labsii Lakk. 1156/2019 tiin dursa adeemsi seeraa (qorannoon dandeettii fi dursa akeekkachiisni) guutamuu qaba ture. Mindaan kiyya fi beenyaan naaf kaffalamuu qaba, gara hojiitti dabalata.',
        am: 'በአዋጅ 1156/2011 መሰረት ከስንብት በፊት የክህሎት ግምገማና ማስጠንቀቂያ መሰጠት ነበረበት። ስለዚህ ወደ ስራዬ ልመለስና የካሳ ክፍያ ሊፈጸምልኝ ይገባል።',
        en: 'Labor Proclamation 1156/2019 requires prior formal warnings and performance reviews. Instant termination is unlawful; I demand reinstatement and severance pay.',
      },
      defendantStance: {
        om: 'Hojjetaan kun dandeettii hojii gadi aanaa qaba ture, dhoorkaan daldala dorgomuu irrattis dirqama qaba.',
        am: 'ሰራተኛው በተደጋጋሚ የስራ ግድፈት ፈጽሟል፣ ድርጅቱም በህጉ መሰረት የማሰናበት መብት አለው።',
        en: 'The employee demonstrated repeated incapacity and negligence. The business has the ultimate operational right to dismiss unproductive staff.',
      },
    },
  ];

  const handleApplyPreset = (preset: SimulationPreset) => {
    setCategory(preset.category);
    setDisputeDescription(preset.scenario[currentLang] || preset.scenario.om);
    setPlaintiffArguments(preset.plaintiffStance[currentLang] || preset.plaintiffStance.om);
    setDefendantArguments(preset.defendantStance[currentLang] || preset.defendantStance.om);
    setSimResult(null);
    setErrorMsg(null);
  };

  const handleAnalyze = async () => {
    if (!disputeDescription.trim()) return;

    setIsAnalyzing(true);
    setErrorMsg(null);
    setSimResult(null);

    try {
      const combinedText = `${disputeDescription} ${plaintiffArguments} ${defendantArguments}`;
      const matchedPrecedents = findGroundedPrecedents(category, combinedText);
      const applicableProvisions = Array.from(
        new Set(matchedPrecedents.flatMap((p) => p.statutoryProvisions || []))
      );

      const precedentsContext =
        matchedPrecedents.length > 0
          ? matchedPrecedents
              .map(
                (p) =>
                  `- Cassation File No. ${p.fileNumber} (Vol. ${p.volume}): ${p.parties[currentLang] || p.parties.om}. Legal Issue: ${p.legalIssue[currentLang] || p.legalIssue.om}. Binding Principle: ${p.bindingPrinciple[currentLang] || p.bindingPrinciple.om}. Statutes: ${(p.statutoryProvisions || []).join(', ')}`
              )
              .join('\n')
          : 'No matching cassation precedent was found in the local verified catalog for these specific keywords.';

      const prompt = [
        `Perform a grounded Ethiopian/Oromia legal dispute assessment from the perspective of a ${judicialRole}.`,
        `Legal Category: ${category}`,
        `Dispute Scenario: ${disputeDescription.trim()}`,
        plaintiffArguments.trim() ? `Plaintiff/Claimant Arguments: ${plaintiffArguments.trim()}` : '',
        defendantArguments.trim() ? `Defendant/Respondent Arguments: ${defendantArguments.trim()}` : '',
        `Matched Verified Cassation Precedents in Local Catalog:\n${precedentsContext}`,
        `STRICT INSTRUCTIONS:`,
        `1. Analyze the strengths, weaknesses, procedural risks, and strategic considerations of both parties strictly from the facts given and Ethiopian/Oromia law.`,
        `2. DO NOT invent or fabricate percentage win probabilities, nonexistent case file numbers, or unverified proclamation numbers.`,
        `3. Only cite the matched Cassation precedent(s) above if directly applicable, or explicitly note where additional primary statutory/gazette verification is required.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const aiRes = await generateLegalContent({
        prompt,
        taskType: 'explain_law',
        outputLanguage: currentLang,
      });

      const analysisText =
        aiRes.separatedVersions?.[currentLang] || aiRes.content || '';

      if (!analysisText.trim()) {
        throw new Error('Empty response returned from legal analysis service.');
      }

      setSimResult({
        analysisText,
        matchedPrecedents,
        applicableProvisions,
        hasGroundedPrecedent: matchedPrecedents.length > 0,
      });

      analyticsService.trackDocumentCreation('precedent_simulation', category);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          (currentLang === 'om'
            ? 'Xiinxala seeraa server irraa fiduun hin danda\'amne. Maaloo interneetii fi tajaajila AI mirkaneessaa irra deebi\'aa yaalaa.'
            : 'Unable to complete legal analysis from the server. Please verify connectivity and try again.')
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif-legal font-bold text-slate-100 flex items-center gap-3">
          <span className="text-2xl">🏛️</span>
          <span>Xiinxala Dhaddacha Ijibbaataa (Cassation Precedent Analyzer)</span>
        </h1>
        <p className="mt-1 text-slate-400 text-sm">
          Dhimma falmii keessanii galchuun murtiiwwan dhaddacha ijibbaataa kuusaa keessa jiran waliin wal-bira qabuun xiinxala seeraa argadhaa.
        </p>
      </div>

      <PremiumGate
        currentLang={currentLang}
        featureTitle={
          currentLang === 'om'
            ? 'Xiinxala Dhaddacha Ijibbaataa (Cassation Precedent Analyzer)'
            : 'የሰበር ውሳኔዎች ትንተና'
        }
        featureDescription={
          currentLang === 'om'
            ? 'Murteewwan dhaddacha ijibbaataa madaaluun xiinxala falmii qopheessuun kaffaltoota Premium qofaaf banaadha.'
            : 'የሰበር ውሳኔዎችን መገምገም እና የክርክር ትንተና ለፕሪሚየም ተመዝጋቢዎች ብቻ የቀረበ ነው።'
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Input panel */}
          <div className="lg:col-span-6 space-y-6">
            {/* Preset Cases Selector */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <span>📘</span>
                  <span>Haalota Fakkeenyaa (Sample Scenarios):</span>
                </span>
                <span className="text-[10px] text-slate-500">Filachuun yaalaa</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-amber-500/50 text-left transition-colors cursor-pointer group"
                  >
                    <span className="text-[11px] font-bold text-slate-200 group-hover:text-amber-300 block line-clamp-1">
                      {p.title[currentLang] || p.title.om}
                    </span>
                    <span className="text-[9px] text-amber-400/90 font-mono mt-0.5 block uppercase">
                      {p.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Form */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
              {/* Category selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Gosa Seeraa (Legal Category):
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(
                    [
                      { id: 'contract', label: 'Waliigaltee', emoji: '📝' },
                      { id: 'property', label: 'Qabeenya', emoji: '🏡' },
                      { id: 'labor', label: 'Hojjetaa', emoji: '👷' },
                      { id: 'family', label: 'Maatii', emoji: '👨‍👩‍👧' },
                      { id: 'commercial', label: 'Daldala', emoji: '💼' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                        category === cat.id
                          ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold ring-1 ring-amber-500/30'
                          : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-sm mb-1">{cat.emoji}</span>
                      <span className="text-[10px] whitespace-nowrap">{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Scenario */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Ibsa Gabaabaa Falmii / Iyyannoo (Dispute Scenario):
                </label>
                <textarea
                  value={disputeDescription}
                  onChange={(e) => setDisputeDescription(e.target.value)}
                  placeholder="Haala falmichi dhalate, eenyu akka isin miidhe ykn waliigalteen maaliif akka dhoorkame gabaabinaan asitti ibsaa..."
                  rows={4}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500/70"
                />
              </div>

              {/* Role selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Gahee Keessan Falmii Irratti:
                  </label>
                  <select
                    value={judicialRole}
                    onChange={(e) => setJudicialRole(e.target.value as 'advocate' | 'judge' | 'citizen')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-amber-300 font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="advocate">📜 Abukaattoo (Advocate Perspective)</option>
                    <option value="judge">🏛️ Abbaa Seeraa (Judge Perspective)</option>
                    <option value="citizen">👤 Fayyadamaa Dhuunfaa (Citizen Perspective)</option>
                  </select>
                </div>
                <div className="flex flex-col justify-end">
                  <span className="text-[10px] text-slate-500 font-mono italic leading-tight">
                    * Xiinxalli kun murtiiwwan dhaddacha ijibbaataa fi seera Itoophiyaa irratti hundaa&apos;a.
                  </span>
                </div>
              </div>

              {/* Arguments */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Qabxii Ciminaa (Plaintiff / Claimant Arguments):
                  </label>
                  <textarea
                    value={plaintiffArguments}
                    onChange={(e) => setPlaintiffArguments(e.target.value)}
                    placeholder="Abbaan dhimmaa maaliif akka injifatu jedhee dhiyeessu..."
                    rows={3}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-700 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Qabxii Mormii (Defendant / Respondent Arguments):
                  </label>
                  <textarea
                    value={defendantArguments}
                    onChange={(e) => setDefendantArguments(e.target.value)}
                    placeholder="Inni mormitootaa maaliif akka ittifatu jedhee falmu..."
                    rows={3}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-700 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              {/* Run Button */}
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing || !disputeDescription.trim()}
                className="w-full py-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold text-xs tracking-wider uppercase cursor-pointer flex items-center justify-center gap-2 shadow-lg"
              >
                <span>{isAnalyzing ? '⚙️' : '🧠'}</span>
                <span>{isAnalyzing ? 'ANALYZING LEGAL PRECEDENTS...' : 'RUN GROUNDED LEGAL ANALYSIS'}</span>
              </button>
            </div>
          </div>

          {/* Right Output panel */}
          <div className="lg:col-span-6">
            {errorMsg ? (
              <div className="bg-rose-950/30 border border-rose-500/40 rounded-3xl p-6 text-rose-200 space-y-2 shadow-xl">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <AlertCircle className="w-5 h-5 text-rose-400" />
                  <span>Xiinxala Qopheessuun Hin Danda&apos;amne (Analysis Error)</span>
                </div>
                <p className="text-xs leading-relaxed">{errorMsg}</p>
              </div>
            ) : isAnalyzing ? (
              <div className="bg-slate-900 border border-amber-500/40 rounded-3xl p-8 text-center space-y-4 shadow-xl min-h-[300px] flex flex-col items-center justify-center">
                <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-mono text-amber-300">
                  Querying legal AI backend and matching {CASSATION_PRECEDENTS_DATA.length} cassation records...
                </p>
              </div>
            ) : simResult ? (
              <div className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
                {/* AI Grounded Analysis Card */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                      <Scale className="w-4 h-4 text-amber-400" />
                      <span>Xiinxala Seeraa Qabatamaa (AI Legal Assessment)</span>
                    </span>
                    <span className="text-[10px] px-2.5 py-1 rounded bg-slate-950 text-amber-300 font-mono border border-slate-800">
                      AI Draft — Verify Primary Law
                    </span>
                  </div>

                  <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
                    {simResult.analysisText}
                  </div>
                </div>

                {/* Matched Precedents Card */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4 text-left">
                  <div className="flex items-center gap-2 text-slate-200">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      Wabiilee Murtii Dhaddacha Ijibbaataa (Matched Catalog Precedents):
                    </h4>
                  </div>

                  {simResult.matchedPrecedents.length > 0 ? (
                    <div className="space-y-3">
                      {simResult.matchedPrecedents.map((prec) => (
                        <div
                          key={prec.id}
                          className="p-4 bg-slate-950 rounded-xl border border-slate-800/80 space-y-2"
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono font-bold text-amber-300">
                            <span>Case No. {prec.fileNumber}</span>
                            <span>Volume: {prec.volume}</span>
                          </div>
                          <h5 className="text-[11px] font-bold text-slate-200 leading-tight">
                            {prec.parties[currentLang] || prec.parties.om}
                          </h5>
                          <p className="text-[11px] text-slate-400 italic">
                            <strong>Binding Principle:</strong> &quot;
                            {prec.bindingPrinciple[currentLang] || prec.bindingPrinciple.om}&quot;
                          </p>
                        </div>
                      ))}

                      {simResult.applicableProvisions.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-500 uppercase font-bold">
                            Keeyyattoota Seeraa Murtii Keessatti Tuqaman:
                          </span>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {simResult.applicableProvisions.map((prov, idx) => (
                              <span
                                key={idx}
                                className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300"
                              >
                                {prov}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 bg-slate-950 rounded-xl border border-amber-500/30 text-xs text-amber-200">
                      Galmeen murtii dhaddacha ijibbaataa kuusaa keessaa jechoota dhimma kanaa waliin kallattiin wal-simu hin argamne. Maaloo wabiilee Negarit Gazeta / kuusaa guutuu keessaa mirkaneessaa.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center text-slate-500 space-y-4 shadow-xl min-h-[300px] flex flex-col items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-3xl">
                  ⚖️
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wide">
                    Waiting for Case Inputs
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Enter your scenario details on the left, or select a sample scenario, and run grounded legal analysis.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </PremiumGate>
    </div>
  );
};
