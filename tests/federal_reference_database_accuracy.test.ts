import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FEDERAL_REFERENCE_INSTRUMENTS,
  findFederalInstrumentByNumber,
  findVerifiedArticleAcrossRegistry,
  searchFederalReferenceInstruments,
  verifyLegalTextCitations,
} from '../src/shared/federalReferenceDatabase';
import {
  getKnownCassationFileNumbersSet,
  searchUnifiedCaseLaw,
} from '../src/shared/knownCassationFiles';
import { validateLegalCitationText } from '../src/services/citationValidator';
import { resolveLegalArticleCitation } from '../src/services/legalArticleResolver';
import { scanProclamationsInText } from '../src/services/proclamationScanner';
import { searchLegalSources } from '../src/server/legal/legalSearch';
import { synthesizeAuthoritativeLegalAnswer } from '../src/server/legal/authoritativeLegalEngine';

test('1. Dual Ethiopian & Gregorian Calendar resolution for Federal instruments', () => {
  const pairs: Array<[string, string, string]> = [
    ['1156/2019', '1156/2011', 'fed_proc_1156_2019'],
    ['1/1995', '1/1987', 'fed_const_1_1995'],
    ['414/2004', '414/1996', 'fed_code_criminal_414_2004'],
    ['213/2000', '213/1992', 'fed_code_family_213_2000'],
    ['1243/2021', '1243/2013', 'fed_code_commercial_1243_2021'],
    ['1234/2021', '1234/2013', 'fed_proc_1234_2021'],
  ];

  for (const [gcNum, ecNum, expectedId] of pairs) {
    const byGc = findFederalInstrumentByNumber(gcNum);
    const byEc = findFederalInstrumentByNumber(ecNum);
    assert.ok(byGc, `Should resolve G.C. ${gcNum}`);
    assert.ok(byEc, `Should resolve E.C. ${ecNum}`);
    assert.equal(byGc.id, expectedId);
    assert.equal(byEc.id, expectedId);
    assert.equal(byGc.canonicalNumber, gcNum);
  }
});

test('2. Repealed Federal predecessors map accurately to active replacements', () => {
  const repealedMappings: Array<[string, string]> = [
    ['377/2003', '1156/2019'],
    ['25/1996', '1234/2021'],
    ['455/2005', '1161/2019'],
    ['456/2005', '1324/2024'],
    ['166/1960', '1243/2021'],
  ];

  for (const [oldNo, activeNo] of repealedMappings) {
    const inst = findFederalInstrumentByNumber(oldNo);
    assert.ok(inst, `Should recognize repealed statute ${oldNo}`);
    assert.ok(
      inst.status === 'repealed' || inst.status === 'superseded',
      `${oldNo} must be flagged repealed/superseded`
    );
    assert.ok(
      inst.repealedBy?.includes(activeNo),
      `${oldNo} repealedBy should reference ${activeNo}`
    );

    const scanned = scanProclamationsInText(`Bu'uura Labsii ${oldNo} tiin.`);
    assert.ok(scanned.length >= 1);
    assert.ok(
      scanned[0].summaryData?.status === 'repealed' || scanned[0].summaryData?.status === 'superseded',
      `Scanned ${oldNo} must carry repealed/superseded status`
    );
    assert.ok(scanned[0].summaryData?.repealedBy?.includes(activeNo));
  }
});

test('3. Verified articles resolve across Federal Codes and unknown/fabricated citations are rejected', () => {
  const knownFiles = getKnownCassationFileNumbersSet();
  assert.ok(knownFiles.has('205626'), 'Vol 26 Cassation File 205626 must be indexed');

  const art1723 = findVerifiedArticleAcrossRegistry('1723', 'Civil Code Contract Immovable');
  assert.ok(art1723);
  assert.equal(art1723.instrument.canonicalNumber, '165/1960');

  const art539 = findVerifiedArticleAcrossRegistry('539', 'Criminal Code 414/2004 homicide');
  assert.ok(art539);
  assert.equal(art539.instrument.canonicalNumber, '414/2004');

  // Strict validator checks (validateLegalCitationText returns ValidatedCitation[])
  const validProc = validateLegalCitationText('Labor Proclamation No. 1156/2019');
  assert.ok(validProc.some((c) => c.status === 'valid_active' && c.procNumber === '1156/2019'));

  const repealedProc = validateLegalCitationText('Labsii 377/2003');
  assert.ok(repealedProc.some((c) => c.status === 'repealed_superseded' && c.procNumber === '377/2003'));

  const fabricatedProc = validateLegalCitationText('Proclamation No. 9999/2099');
  assert.ok(fabricatedProc.some((c) => c.status === 'unverified_statute' && c.procNumber === '9999/2099'));

  const fabricatedArt = validateLegalCitationText('Civil Code Article 99999');
  assert.ok(fabricatedArt.some((c) => c.status === 'unverified_article' && c.articleOrSection === '99999'));

  const fabricatedCase = validateLegalCitationText('Galmee Lakk. 999999');
  assert.ok(fabricatedCase.some((c) => c.status === 'unverified_article' && c.articleOrSection === '999999'));

  // Article resolver check
  const resolvedCriminal = resolveLegalArticleCitation('Criminal Code Art. 539');
  assert.ok(resolvedCriminal);
  assert.ok(
    resolvedCriminal.lawSource.en.includes('414/2004') || resolvedCriminal.lawSource.en.includes('Criminal')
  );

  // Full text audit check
  const audit = verifyLegalTextCitations(
    'Under Proclamation No. 1156/2019 Article 27, repealed Proclamation No. 377/2003, fake Proclamation No. 9999/2099 Article 99999, Cassation File No. 205626, and fake File No. 999999.',
    { knownCassationFiles: knownFiles }
  );
  assert.equal(audit.accuracyStatus, 'HAS_WARNINGS');
  assert.ok(audit.verifiedActiveCount >= 2);
  assert.equal(audit.repealedWarningCount, 1);
  assert.equal(audit.verifiedCassationCount, 1);
  assert.ok(audit.unverifiedCount >= 3);
});

test('4. Unified Search across Federal Reference DB, Case Law, and Legal Search Engine', async () => {
  assert.ok(FEDERAL_REFERENCE_INSTRUMENTS.length >= 25);

  const fedHits = searchFederalReferenceInstruments({
    query: '414/2004',
    status: 'all',
  });
  assert.ok(fedHits.length >= 1);
  assert.equal(fedHits[0].instrument.id, 'fed_code_criminal_414_2004');

  const caseHits = searchUnifiedCaseLaw({ query: '205626', limit: 5 });
  assert.ok(caseHits.length >= 1);
  assert.equal(caseHits[0].fileNumber, '205626');
  assert.equal(caseHits[0].authorityTier, 'binding_cassation_federal');

  const searchRes = await searchLegalSources(null, {
    query: 'Federal Courts Proclamation 1234/2021 cassation jurisdiction',
    jurisdiction: 'federal',
    mode: 'deep',
    maxResults: 6,
  });
  assert.ok(searchRes.ok);
  assert.ok(searchRes.results.length >= 1);
  assert.ok(
    searchRes.results.some((r) => (r.proclamationNumber || '').includes('1234/2021')),
    'searchLegalSources must retrieve Federal Courts Proclamation 1234/2021'
  );

  const offlineRes = synthesizeAuthoritativeLegalAnswer({
    prompt: 'FDRE Constitution Proclamation 1/1995 Article 40 property expropriation',
    language: 'en',
    noBillingMode: true,
  });
  assert.ok(offlineRes.hasVerifiedEvidence);
  assert.ok(offlineRes.text.includes('1/1995') || offlineRes.text.includes('40'));
});
