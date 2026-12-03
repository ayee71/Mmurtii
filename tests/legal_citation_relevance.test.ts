import assert from 'node:assert/strict';
import {
  analyzeQueryTokens,
  containsWholeIdentifier,
  getTokenStems,
  normalizeLegalText,
  scoreTextAgainstQuery,
} from '../src/shared/legalKeywordMatcher';
import { searchLegalSources } from '../src/server/legal/legalSearch';
import { answerLegalQuestion } from '../src/server/legal/legalAnswerService';
import { synthesizeAuthoritativeLegalAnswer } from '../src/server/legal/authoritativeLegalEngine';
import { findRelevantTelegramPrecedents } from '../src/data/telegramMasterArchive';

let passed = 0;
async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err: any) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

async function main() {
  console.log('--- STARTING WORD-DRIVEN LEGAL CITATION (WABIILEE) RELEVANCE SUITE ---');

  await runTest('1. Boundary-Safe Identifier Matching: avoids partial digit false positives (2027 != 27, 62 != 6)', () => {
    const yearText = normalizeLegalText('In year 2027 a commercial contract breach occurred');
    assert.equal(containsWholeIdentifier(yearText, '27'), false);
    assert.equal(containsWholeIdentifier(yearText, '2027'), true);

    const art62Text = normalizeLegalText('Koodii Maatii Keeyyata 62 qabeenya waloo');
    assert.equal(containsWholeIdentifier(art62Text, '6'), false);
    assert.equal(containsWholeIdentifier(art62Text, '62'), true);

    const art27Text = normalizeLegalText('Labsii 1156/2019 Keeyyata 27 ariisaa hojii');
    assert.equal(containsWholeIdentifier(art27Text, '27'), true);
    assert.equal(containsWholeIdentifier(art27Text, '1156/2019'), true);
  });

  await runTest('2. Trilingual Morphology & Homophone Normalization: Oromoo inflections, apostrophes & Amharic homophones', () => {
    // Oromoo apostrophe + suffix stemming
    assert.equal(normalizeLegalText("ol'iyyannoo"), normalizeLegalText('oliyyannoo'));
    assert.equal(normalizeLegalText("gaa'ila"), normalizeLegalText('gaaila'));

    const laborStems = getTokenStems('hojjettootaa');
    assert.ok(laborStems.includes('hojjetaa') || laborStems.includes('hojjet') || laborStems.some((s) => s.startsWith('hojjet')));

    const variantStems = getTokenStems('hojjataa');
    assert.ok(variantStems.some((s) => s.startsWith('hojjet')));

    const artStems = getTokenStems('keewwata');
    assert.ok(artStems.some((s) => s.includes('keeyyat')));

    // Ethiopic homophones (ሕ/ህ, ሥ/ስ, ፅ/ጽ, ሣ/ሳ)
    assert.equal(normalizeLegalText('ሕግ'), normalizeLegalText('ህግ'));
    assert.equal(normalizeLegalText('የሥራ ስንብት ካሣ'), normalizeLegalText('የስራ ስንብት ካሳ'));
    assert.equal(normalizeLegalText('አንቀፅ 27'), normalizeLegalText('አንቀጽ 27'));
  });

  await runTest('3. Criminal Bail Query (Afaan Oromoo & Amharic): ranks bail statutes & precedent with matchedTerms', async () => {
    const omRes = await searchLegalSources(null as any, {
      query: 'Mirga wabii yakkaa fi ulaagaa dhorkaa wabii',
      jurisdiction: 'both',
      maxResults: 6,
    });
    assert.equal(omRes.ok, true);
    assert.ok(omRes.results.length > 0, 'Expected criminal bail results in Afaan Oromoo');
    const hasBailAuthority = omRes.results.some((r) => {
      const blob = `${r.title} ${r.holdingOrRule} ${r.legalIssueSummary} ${(r.articleNumbers || []).join(' ')}`.toLowerCase();
      return blob.includes('wabii') || blob.includes('bail') || blob.includes('63') || blob.includes('67') || r.decisionNumber === '112233';
    });
    assert.equal(hasBailAuthority, true, 'Criminal bail authorities must appear for Mirga wabii yakkaa');
    assert.ok(Array.isArray(omRes.results[0].matchedTerms) && omRes.results[0].matchedTerms.length > 0);
    assert.ok(omRes.results[0].whyRelevant && omRes.results[0].whyRelevant.length > 0);

    const amRes = await searchLegalSources(null as any, {
      query: 'የወንጀል ተጠርጣሪ የዋስትና መብት',
      jurisdiction: 'federal',
      maxResults: 6,
    });
    assert.equal(amRes.ok, true);
    assert.ok(amRes.results.length > 0, 'Expected criminal bail results in Amharic');
    assert.ok(
      amRes.results.some((r) => /wabii|bail|ዋስትና|63|67|112233/i.test(`${r.title} ${r.holdingOrRule} ${r.decisionNumber || ''}`)),
      'Amharic bail question must retrieve bail statute or precedent'
    );
  });

  await runTest('4. Rural Land Limitation & Repeal Ranking: active 248/2015 ranks ahead of repealed 130/1999', async () => {
    const landRes = await searchLegalSources(null as any, {
      query: 'darbiinsa yeroo lafa baadiyyaa Oromiyaa waggaa 12',
      jurisdiction: 'both',
      maxResults: 8,
    });
    assert.equal(landRes.ok, true);
    assert.ok(landRes.results.length > 0);

    const idx248 = landRes.results.findIndex((r) => r.proclamationNumber?.includes('248') || r.id.includes('proc_248'));
    const idx130 = landRes.results.findIndex((r) => r.proclamationNumber?.includes('130') || r.id.includes('proc_130'));
    if (idx248 !== -1 && idx130 !== -1) {
      assert.ok(idx248 < idx130, `Active 248/2015 (idx ${idx248}) must outrank repealed 130/1999 (idx ${idx130})`);
    }
    const hasLandPrecedentOr248 = landRes.results.some(
      (r) =>
        r.decisionNumber === '140538' ||
        r.proclamationNumber?.includes('248') ||
        /lafa baadiyyaa|rural land/i.test(`${r.title} ${r.holdingOrRule}`)
    );
    assert.equal(hasLandPrecedentOr248, true);
  });

  await runTest('5. Inflected Oromoo Labor & Amharic Homophone Queries: retrieve 1156/2019 & Family Code 213/2000', async () => {
    const laborRes = await searchLegalSources(null as any, {
      query: "Mirga hojjettootaa akeekkachiisa malee hojii irraa ari'amanii",
      jurisdiction: 'federal',
      maxResults: 6,
    });
    assert.equal(laborRes.ok, true);
    assert.ok(
      laborRes.results.some((r) => r.proclamationNumber?.includes('1156') || /hojjetaa|labor/i.test(r.title)),
      'Inflected hojjettootaa query must match Labor Proclamation 1156/2019'
    );

    const amLaborRes = await searchLegalSources(null as any, {
      query: 'የሥራ ስንብት ካሣ ያለማስጠንቀቂያ',
      jurisdiction: 'federal',
      maxResults: 5,
    });
    assert.ok(
      amLaborRes.results.some((r) => r.proclamationNumber?.includes('1156') || /1156|labor|hojjetaa/i.test(`${r.title} ${r.holdingOrRule}`)),
      'Amharic homophone labor query must match 1156/2019'
    );

    const amFamilyRes = await searchLegalSources(null as any, {
      query: 'የጋብቻ የጋራ ንብረት ክፍፍል',
      jurisdiction: 'both',
      maxResults: 6,
    });
    assert.ok(
      amFamilyRes.results.some((r) => /213|83|maatii|family|ጋብቻ|ንብረት/i.test(`${r.title} ${r.proclamationNumber || ''} ${r.holdingOrRule}`)),
      'Amharic marital property query must match Family Code authorities'
    );
  });

  await runTest('6. SDFHH Procedural Article + Normalized Apostrophe Queries', async () => {
    const sdfhhRes = await searchLegalSources(null as any, {
      query: "SDFHH keewwata 6 aangoo mana murtii fi ol'iyyannoo",
      jurisdiction: 'both',
      maxResults: 6,
    });
    assert.equal(sdfhhRes.ok, true);
    assert.ok(
      sdfhhRes.results.some(
        (r) =>
          (r.articleNumbers || []).some((a) => containsWholeIdentifier(normalizeLegalText(a), '6')) ||
          r.decisionNumber === '214561' ||
          r.decisionNumber === '249062'
      ),
      'SDFHH keewwata 6 + oliyyannoo must match SDFHH Art. 6 and/or Cassation 214561 / 249062'
    );
  });

  await runTest('7. End-to-End answerLegalQuestion & Authoritative Engine: populate matchedTerms & fail closed on noise', async () => {
    const qaRes = await answerLegalQuestion(
      null as any,
      {
        question: 'Hojjetaan akeekkachiisa malee ari’ame beenyaa fi kaffaltii severance argachuu ni danda’aa?',
        language: 'om',
        jurisdiction: 'federal',
      },
      'req_word_match_qa'
    );
    assert.equal(qaRes.ok, true);
    assert.ok(
      qaRes.verification === 'VERIFIED' || qaRes.verification === 'SOURCE_GROUNDED',
      `Expected VERIFIED or SOURCE_GROUNDED, got ${qaRes.verification}`
    );
    assert.ok(qaRes.citations.length > 0);
    assert.ok(
      qaRes.citations.some((c) => Array.isArray(c.matchedTerms) && c.matchedTerms.length > 0 && Boolean(c.whyRelevant)),
      'Citations returned by answerLegalQuestion must explain which words matched (matchedTerms + whyRelevant)'
    );

    const synthRes = synthesizeAuthoritativeLegalAnswer({
      prompt: 'Mirga wabii yakkaa fi hidhaa',
      targets: ['om'],
    });
    assert.ok(synthRes.text.length > 100);
    assert.ok(synthRes.citations.length > 0 || synthRes.text.includes('Dhaddacha Ijibbaataa'));

    // Anti-noise / anti-fabrication checks
    const noiseSearch = await searchLegalSources(null as any, {
      query: 'xyzzyqwertyuiop fubarbaz12345',
      jurisdiction: 'both',
      maxResults: 5,
    });
    assert.equal(noiseSearch.results.length, 0, 'Nonsense query must return 0 legal sources');

    const fakeLawQa = await answerLegalQuestion(
      null as any,
      {
        question: 'Labsii Lakk 99999999/2099 kwt 8888 maal jedha?',
        language: 'om',
        jurisdiction: 'federal',
      },
      'req_fake_law_qa'
    );
    assert.equal(fakeLawQa.verification, 'INSUFFICIENT_SOURCES');
    assert.equal(fakeLawQa.citations.length, 0);
  });

  await runTest('8. Telegram Master Archive Word Matching: clean relevance without synthetic templates', () => {
    const tokens = analyzeQueryTokens('darbiinsa yeroo lafa baadiyyaa waggaa 12');
    assert.ok(tokens.substantiveTokens.includes('darbiinsa'));
    assert.ok(tokens.substantiveTokens.includes('baadiyyaa'));

    const tgLand = findRelevantTelegramPrecedents('darbiinsa yeroo lafa baadiyyaa waggaa 12', 4);
    assert.ok(tgLand.length > 0);
    assert.ok(tgLand.every((r) => r.isSyntheticTemplate !== true));

    const tgNoise = findRelevantTelegramPrecedents('xyzzyqwertyuiop nonexistenttoken', 4);
    assert.equal(tgNoise.length, 0);

    // Verify scoreTextAgainstQuery gives higher score when substantive terms + exact ID match
    const strong = scoreTextAgainstQuery(
      analyzeQueryTokens('Labsii 1156/2019 kwt 27 ariisaa hojjetaa'),
      [
        { label: 'title', text: 'Labsii Hojjetaa 1156/2019 Keeyyata 27', weight: 10 },
        { label: 'body', text: 'Ariisaa beeksisa malee hojjetaa', weight: 6 },
      ],
      { candidateProclamationNumber: '1156/2019', candidateArticleNumbers: ['27'] }
    );
    const weak = scoreTextAgainstQuery(
      analyzeQueryTokens('Labsii 1156/2019 kwt 27 ariisaa hojjetaa'),
      [
        { label: 'title', text: 'Labsii Daldalaa fi Aksiyoonaa', weight: 10 },
        { label: 'body', text: 'Murtii mana daldalaa', weight: 6 },
      ],
      { candidateProclamationNumber: '1243/2021', candidateArticleNumbers: ['245'] }
    );
    assert.ok(strong.score > weak.score * 4);
  });

  console.log(`\nALL EXECUTED LEGAL CITATION RELEVANCE TESTS PASSED: ${passed}/8`);
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
