import assert from 'node:assert/strict';

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

async function main() {
  const { OROMIA_CASSATION_VOL_7_TO_11 } = await import('../src/data/oromiaCassationVol7To11Index');
  const {
    loadOromiaVol7To11FullTextMap,
    getOromiaVol7To11FullText,
    searchOromiaVol7To11Decisions,
  } = await import('../src/server/legal/oromiaVol7To11FullTextService');
  const { getAllUnifiedCassationCases, searchUnifiedCassationCases, formatCassationCitation } = await import(
    '../src/services/unifiedCassationService'
  );
  const { scanDocumentCitations } = await import('../src/services/citationFinder');
  const { findGlobalCitationReferences } = await import('../src/services/unifiedLegalDatabaseService');
  const { searchLegalSources } = await import('../src/server/legal/legalSearch');
  const { synthesizeAuthoritativeLegalAnswer } = await import('../src/server/legal/authoritativeLegalEngine');

  await runTest('1. Dataset preserves all 148 MMWO Vol 7-11 records with accurate volume counts and zero empty fields', async () => {
    assert.equal(OROMIA_CASSATION_VOL_7_TO_11.length, 148);
    const byVol: Record<number, number> = {};
    const seenIds = new Set<string>();
    const seenFiles = new Set<string>();

    for (const r of OROMIA_CASSATION_VOL_7_TO_11) {
      byVol[r.volume] = (byVol[r.volume] || 0) + 1;
      assert.ok(!seenIds.has(r.id), `Duplicate ID: ${r.id}`);
      assert.ok(!seenFiles.has(r.fileNumber), `Duplicate fileNumber: ${r.fileNumber}`);
      seenIds.add(r.id);
      seenFiles.add(r.fileNumber);
      assert.ok(r.partiesSummary.trim().length > 0, `Empty partiesSummary on ${r.fileNumber}`);
      assert.ok(r.legalIssueSummary.trim().length > 0, `Empty legalIssueSummary on ${r.fileNumber}`);
      assert.ok(r.holdingOrRule.trim().length > 0, `Empty holdingOrRule on ${r.fileNumber}`);
      if (r.volume === 10) {
        assert.equal(r.tocCategoryIsEstimated, true, `Vol 10 case ${r.fileNumber} must flag tocCategoryIsEstimated`);
      } else {
        assert.equal(r.tocCategoryIsEstimated, false);
      }
    }

    assert.deepEqual(byVol, { 7: 22, 8: 25, 9: 26, 10: 25, 11: 50 });
    const withOcr = OROMIA_CASSATION_VOL_7_TO_11.filter((r) => Boolean(r.kutaa3OcrPrinciple));
    assert.equal(withOcr.length, 50);
  });

  await runTest('2. Lazy full-text service parses all 148 verbatim KUTAA 2 rulings, Ajaja, and YAADA ADDAA', async () => {
    const map = loadOromiaVol7To11FullTextMap();
    for (const r of OROMIA_CASSATION_VOL_7_TO_11) {
      const sec = map.get(r.fileNumber);
      assert.ok(sec, `Missing full text sections for ${r.fileNumber}`);
      assert.ok(sec.murtiiText.length > 200, `Short murtiiText for ${r.fileNumber}`);
      assert.ok(sec.paragraphs.length >= 1, `Missing paragraphs for ${r.fileNumber}`);
      if (r.hasDissent) {
        assert.ok(sec.dissentText.length > 20, `Expected dissentText on ${r.fileNumber}`);
      }
    }

    const single = getOromiaVol7To11FullText('378431');
    assert.ok(single && single.sections);
    assert.equal(single.record.volume, 10);
    assert.ok(single.sections.murtiiText.includes('boqonnaa'));
  });

  await runTest('3. Unified Cassation Hub ingests all 148 MMWO decisions without fake Telegram URLs', async () => {
    const all = getAllUnifiedCassationCases();
    const mmwoUnified = all.filter((c) => c.id.startsWith('mmwo_'));
    assert.equal(mmwoUnified.length, 148);
    for (const item of mmwoUnified) {
      assert.equal(item.courtJurisdiction, 'oromia');
      assert.equal(item.telegramPostUrl, undefined, `MMWO item ${item.fileNumber} must not invent telegramPostUrl`);
      assert.equal(item.fullDecisionAvailable, true);
    }

    const hits = searchUnifiedCassationCases('377713', { court: 'oromia' });
    assert.equal(hits.length, 1);
    assert.equal(hits[0].fileNumber, '377713');
    const formatted = formatCassationCitation(hits[0], 'om');
    assert.ok(!formatted.includes('https://t.me/'), 'Citation formatter must not invent t.me link');
    assert.ok(formatted.includes('dogoggora xiqqoo qabaachuu danda'));
  });

  await runTest('4. Citation Finder & Global Citation Reference Lookup find MMWO Vol 7-11 rulings', async () => {
    const detected = scanDocumentCitations(
      'Akkaataa Murtii MMWO Galmee Lakk. 378431 fi Labsii 1156/2019 Keeyyata 27 tiin falmiin hojjetaa ilaalamuu qaba.'
    );
    assert.ok(detected.some((d) => d.category === 'cassation' && d.matchedPrecedents.some((p) => p.fileNumber === '378431')));

    const globalMatches = await findGlobalCitationReferences('377713');
    assert.ok(globalMatches.some((m) => m.metadata?.fileNumber === '377713' && m.metadata?.jurisdiction === 'oromia'));
  });

  await runTest('5. Relevance engine accurately retrieves grounded MMWO decisions for genuine legal questions', async () => {
    const forestHits = searchOromiaVol7To11Decisions(
      'Labsii bosonaa Mootummaa Naannoo Oromiyaa Lakk. 72/1995 fi Labsii 1065/2010',
      5
    );
    assert.ok(forestHits.some((h) => h.record.fileNumber === '303547'));

    const leaveHits = searchOromiaVol7To11Decisions(
      'Hojjetaan tajaajila waggaa tokkoo gadi qabu kanfaltii boqonnaa waggaa argachuu danda’aa Labsii 1156/2011 Kwt 77(5)?',
      5
    );
    assert.ok(leaveHits.some((h) => h.record.fileNumber === '378431'));

    const landHits = searchOromiaVol7To11Decisions(
      'Darbiinsi yeroo falmii qabiyyee lafa baadiyyaa Dambii Lakk. 151/2005 Kwt. 32',
      5
    );
    assert.ok(landHits.some((h) => h.record.fileNumber === '377713'));

    // Full hybrid backend search
    const searchResp = await searchLegalSources(null, {
      query: 'Darbiinsa yeroo qabiyyee lafa baadiyyaa Dambii 151/2005 Kwt 32',
      jurisdiction: 'oromia',
      maxResults: 8,
    });
    assert.ok(searchResp.results.some((r) => r.decisionNumber === '377713' && r.jurisdiction === 'oromia'));

    // Grounded local answer synthesis
    const synth = synthesizeAuthoritativeLegalAnswer({
      prompt: 'Hojjetaan tajaajila waggaa tokkoo gadii kanfaltii boqonnaa waggaa argataa? Labsii 1156/2011 Kwt 77(5)',
      targets: ['om'],
      noBillingMode: true,
    });
    assert.equal(synth.hasVerifiedEvidence, true);
    assert.ok(synth.text.includes('378431'), 'Synthesized answer must cite relevant MMWO Galmee 378431');
  });

  await runTest('6. Anti-noise & missing-source gating prevents false MMWO citations on unrelated or invalid queries', async () => {
    const junkHits = searchOromiaVol7To11Decisions('qwertyuiop zxcvbnm asdfghjkl', 5);
    assert.equal(junkHits.length, 0);

    const bogusLaw = searchOromiaVol7To11Decisions('Labsii Lakk. 99999/2099 murtii sobaa', 5);
    assert.equal(bogusLaw.length, 0);

    const synthEmpty = synthesizeAuthoritativeLegalAnswer({
      prompt: 'zxqvbnmlkjhgfdsa nonexistent statute 99999/2099',
      targets: ['om'],
      noBillingMode: true,
    });
    assert.equal(synthEmpty.hasVerifiedEvidence, false);
    assert.ok(synthEmpty.text.includes('MAADDI SEERAA GAHAA HIN JIRU'));
  });

  await runTest('7. Direct Baafata file-number & statutory-law lookup resolves full MMWO and indexed rulings cleanly', async () => {
    const {
      normalizeCassationFileNumber,
      resolveCassationCaseByFileNumber,
      resolveStatutoryProvisionDetails,
    } = await import('../src/services/cassationDirectLookup');

    assert.equal(normalizeCassationFileNumber('Galmee Lakk. 249062'), '249062');
    assert.equal(normalizeCassationFileNumber('Lakk. 378431'), '378431');

    // MMWO Vol 7-11 verbatim decision lookup
    const mmwoCase = resolveCassationCaseByFileNumber('Lakk. 378431');
    assert.ok(mmwoCase, 'Expected MMWO 378431 to resolve');
    assert.equal(mmwoCase.fileNumber, '378431');
    assert.equal(mmwoCase.fullDecisionAvailable, true);
    assert.equal(mmwoCase.courtJurisdiction, 'oromia');

    // Curated Statutory Interpretation file number lookup
    const fedInterpCase = resolveCassationCaseByFileNumber('Galmee Lakk. 249062');
    assert.ok(fedInterpCase, 'Expected Galmee 249062 to resolve');
    assert.equal(fedInterpCase.fileNumber, '249062');

    // Statutory law click resolution (Civil Procedure + Binding Interpretation + Related Rulings)
    const sdfhhDetails = resolveStatutoryProvisionDetails('SDDH K. 6, 41, 197, 358', undefined, '249062');
    assert.ok(sdfhhDetails.sdfhhArticles.some((a) => a.number === 6), 'Expected SDFHH Kwt. 6');
    assert.ok(sdfhhDetails.matchedInterpretations.some((it) => it.fileNumber.includes('249062')));
    assert.ok(sdfhhDetails.relatedCases.some((rc) => rc.fileNumber === '249062'));

    // MMWO statute click resolution (Forest Proclamation 72/1995 Kwt 15(1) -> Galmee 303547)
    const forestStatute = resolveStatutoryProvisionDetails('Labsii Lakk. 72/1995 Kwt. 15(1)');
    assert.ok(forestStatute.relatedCases.some((rc) => rc.fileNumber === '303547' && rc.fullDecisionAvailable));
  });

  console.log(`\nMMWO Vol 7-11 Integration Tests Summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main();
