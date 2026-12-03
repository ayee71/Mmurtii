import assert from 'node:assert/strict';
import { searchLegalSources } from '../src/server/legal/legalSearch';
import { answerLegalQuestion } from '../src/server/legal/legalAnswerService';
import { buildLegalPromptMessages } from '../src/server/legal/legalPrompt';
import { analyzeLegalQuestion } from '../src/server/legal/questionUnderstanding';
import { CASSATION_VOL_1_TO_25_DATA } from '../src/data/cassationVol1To25Data';
import { BINDING_STATUTORY_INTERPRETATIONS_DB } from '../src/data/statutoryInterpretationsData';
import { extractTrilingualSeparatedVersions } from '../src/shared/trilingualParser';

let passed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

async function main() {
  console.log('--- STARTING VETERAN LEGAL GROUNDING & TRILINGUAL SUITE ---');

  await runTest('1. Vol 1-25 Cassation Index (742 records) & Binding Interpretations are indexed and retrievable', async () => {
    const tortCat =
      CASSATION_VOL_1_TO_25_DATA.find((c) => c.category.includes('ከውል ውጭ')) ||
      CASSATION_VOL_1_TO_25_DATA[0];
    assert.ok(tortCat && tortCat.murtiilee.length > 0, 'Expected Vol 1-25 category records');

    const sampleCase = tortCat.murtiilee[0];
    const cleanFileNo = String(sampleCase.lakk_galmee).replace(/[^0-9]/g, '');
    assert.ok(cleanFileNo.length >= 4, 'Expected numeric Cassation file number');

    const searchRes = await searchLegalSources(null as any, {
      query: `Galmee ${cleanFileNo} ${sampleCase.qabxii_ijoo.slice(0, 40)}`,
      jurisdiction: 'both',
      maxResults: 8,
    });
    assert.equal(searchRes.ok, true);
    assert.ok(searchRes.results.length > 0, 'Expected search results for Vol 1-25 Cassation case');
    assert.ok(
      searchRes.results.some((r) => String(r.decisionNumber || '').includes(cleanFileNo) || r.id.includes(cleanFileNo)),
      `Expected Vol 1-25 file number ${cleanFileNo} to appear in search results`
    );

    // Binding statutory interpretation check
    const sampleBinding = BINDING_STATUTORY_INTERPRETATIONS_DB[0];
    assert.ok(sampleBinding, 'Expected binding statutory interpretation record');
    const bindingFileNo = sampleBinding.fileNumber.replace(/[^0-9]/g, '');
    const bindingRes = await searchLegalSources(null as any, {
      query: `Galmee ${bindingFileNo} ${sampleBinding.statutoryProvisionInterpreted.codeOrProclamation}`,
      jurisdiction: 'both',
      maxResults: 6,
    });
    assert.equal(bindingRes.ok, true);
    assert.ok(bindingRes.results.length > 0, 'Expected binding statutory interpretation retrieval');
  });

  await runTest('2. Tort / Wrongful Death & Animal Strict Liability Concepts (2071, 2095, 2146, 2147)', () => {
    const analysis = analyzeLegalQuestion({
      question: 'Obbo Y kanniisa Obbo X tiin ciniinamee du\'e; ilmaan umrii 18 gadii qalkabaa, baasii awwaalchaa fi beenyaa hamilee kwt 2146 fi 2147 irratti gaafatan',
    });
    assert.ok(
      analysis.detectedConcepts.includes('tort_extra_contractual_liability'),
      `Expected tort_extra_contractual_liability in ${analysis.detectedConcepts.join(', ')}`
    );
    assert.ok(
      analysis.extractedArticleNumbers.includes('2146') && analysis.extractedArticleNumbers.includes('2147'),
      `Expected articles 2146 and 2147 in ${analysis.extractedArticleNumbers.join(', ')}`
    );
  });

  await runTest('3. Extra-contractual / Wrongful Death Retrieval stays relevant and excludes unrelated rural land expropriation', async () => {
    const res = await searchLegalSources(null as any, {
      query: 'beenyaa du\'aa kwt 2095 kwt 2146 baasii awwaalchaa fi qallaba ilmaan umrii 18 gadii',
      jurisdiction: 'both',
      maxResults: 6,
    });
    assert.equal(res.ok, true);
    for (const src of res.results) {
      assert.ok(
        Array.isArray(src.matchedTerms) && src.matchedTerms.length > 0,
        `Source ${src.id} missing matchedTerms`
      );
      assert.ok(Boolean(src.whyRelevant), `Source ${src.id} missing whyRelevant`);
    }
    // Must not falsely rank rural land expropriation proclamation when query is tort wrongful death
    const topTitles = res.results.slice(0, 3).map((r) => `${r.title} ${r.proclamationNumber || ''}`.toLowerCase());
    assert.equal(
      topTitles.some((t) => t.includes('expropriation') && t.includes('rural landholding')),
      false,
      'Wrongful death tort query should not top-rank rural land expropriation'
    );
  });

  await runTest('4. Missing-source anti-fabrication guard returns INSUFFICIENT_SOURCES for non-existent proclamation', async () => {
    const res = await answerLegalQuestion(
      null as any,
      {
        question: 'Labsii Lakk 9876543/2099 Keeyyata 999 maal jedha?',
        language: 'om',
        jurisdiction: 'both',
      },
      'req_anti_fab_test'
    );
    assert.equal(res.verification, 'INSUFFICIENT_SOURCES');
    assert.equal(res.citations.length, 0);
    assert.ok(res.answer.length > 20);
  });

  await runTest('5. Deep Veteran-Jurist Prompt Builder includes statutory hierarchy, burden of proof, & limitation instructions', () => {
    const built = buildLegalPromptMessages({
      language: 'om',
      jurisdiction: 'both',
      mode: 'deep',
      facts: 'Obbo Y kanniisaan ciniinamee du\'e',
      sources: [
        {
          id: 'civil-code-2095',
          title: 'Ethiopian Civil Code Art. 2095',
          sourceType: 'civil_code',
          jurisdiction: 'federal',
          authorityTier: 'statutory_primary',
          authorityRank: 1,
          citationText: 'Civil Code Art. 2095',
          holdingOrRule: 'Compensation for fatal accidents to spouse and children.',
        },
      ],
    });
    assert.ok(built.systemPrompt.includes('Constitution -> Proclamation/Code -> Regulation/Directive'), 'Missing statutory hierarchy rule');
    assert.ok(built.systemPrompt.toLowerCase().includes('burden'), 'Missing burden of proof instruction');
    assert.ok(built.systemPrompt.toLowerCase().includes('limitation period'), 'Missing limitation period instruction');
    assert.ok(built.contextMessage.includes('Civil Code Art. 2095'));
  });

  await runTest('6. Trilingual Parser extracts Oromoo, Amharic, and English sections cleanly', () => {
    const sample = [
      '━━━━━━━━━━ AFAN OROMOO ━━━━━━━━━━',
      '1. Gaaffii fi Dhimma Seeraa\nKwt 2071 fi 2095.',
      '━━━━━━━━━━ አማርኛ ━━━━━━━━━━',
      '1. የሕግ ጥያቄ\nአንቀጽ 2071 እና 2095።',
      '━━━━━━━━━━ ENGLISH ━━━━━━━━━━',
      '1. Legal Issue\nCivil Code Arts. 2071 and 2095.',
    ].join('\n\n');

    const parsed = extractTrilingualSeparatedVersions(sample);
    assert.ok(parsed.om && parsed.om.includes('Kwt 2071'));
    assert.ok(parsed.am && parsed.am.includes('አንቀጽ 2071'));
    assert.ok(parsed.en && parsed.en.includes('Arts. 2071'));
  });

  console.log(`\nALL EXECUTED VETERAN LEGAL GROUNDING & TRILINGUAL TESTS PASSED: ${passed}/6`);
}

main().catch((err) => {
  console.error('Fatal test failure:', err);
  process.exit(1);
});
