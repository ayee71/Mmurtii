import assert from 'node:assert/strict';
import { CASSATION_VOL_26_DATA } from '../src/data/cassationVol26Data';
import { CASSATION_MASTER_INDEX } from '../src/data/cassationMasterIndex';
import {
  getAllUnifiedCassationCases,
  searchUnifiedCassationCases,
} from '../src/services/unifiedCassationService';
import {
  resolveCassationCaseByFileNumber,
  resolveStatutoryProvisionDetails,
} from '../src/services/cassationDirectLookup';
import { findGlobalCitationReferences } from '../src/services/unifiedLegalDatabaseService';
import { searchLegalSources } from '../src/server/legal/legalSearch';
import { synthesizeAuthoritativeLegalAnswer } from '../src/server/legal/authoritativeLegalEngine';

async function runTests() {
  // 1. Exact Vol 26 Dataset Structure (13 categories, 80 cases, pages 2-462)
  assert.equal(CASSATION_VOL_26_DATA.length, 13, 'Expected 13 legal categories in Vol 26');
  const vol26Flat = CASSATION_VOL_26_DATA.flatMap((c) => c.murtiilee);
  assert.equal(vol26Flat.length, 80, 'Expected all 80 decisions in Vol 26');
  assert.equal(vol26Flat[0].fuula, 2, 'First case starts at page 2');
  assert.equal(vol26Flat[79].fuula, 462, 'Last case is at page 462');

  const distinctAmCount = vol26Flat.filter(
    (m) => Boolean(m.qabxii_ijoo && m.qabxii_ijoo_om && m.qabxii_ijoo !== m.qabxii_ijoo_om)
  ).length;
  assert.equal(distinctAmCount, 25, 'Expected 25 verified bilingual Amharic enrichments');

  // 2. Ensure ZERO synthetic placeholder cases leaked into CASSATION_MASTER_INDEX or Unified Service
  const syntheticIds = [
    '10203', '10500', '34120', '35112', '75421', '78910',
    '98452', '99120', '175001', '181204', '182110', '172314',
    '185621', '165412', '178923',
  ];
  const masterFileSet = new Set(
    CASSATION_MASTER_INDEX.flatMap((c) => c.murtiilee.map((m) => m.lakk_galmee))
  );
  for (const fakeId of syntheticIds) {
    assert.equal(masterFileSet.has(fakeId), false, `Synthetic entry ${fakeId} must NOT exist`);
  }

  // 3. Unified Cassation Service returns all 80 Vol 26 decisions cleanly
  const allUnified = getAllUnifiedCassationCases();
  const vol26Unified = searchUnifiedCassationCases('', { court: 'federal', volume: 26 });
  const vol26FileSet = new Set(vol26Flat.map((m) => m.lakk_galmee));
  const matchedVol26 = vol26Unified.filter((c) => vol26FileSet.has(c.fileNumber));
  const misclassifiedVol1To25 = vol26Unified.filter(
    (c) => c.id.startsWith('vol_') && !vol26FileSet.has(c.fileNumber)
  );
  assert.equal(matchedVol26.length, 80, 'Expected all 80 Federal Vol 26 decisions in unified hub');
  assert.equal(misclassifiedVol1To25.length, 0, 'Expected 0 Vol 1-25 entries misclassified as Vol 26');
  assert.ok(allUnified.length >= 980, `Expected 980+ unified cases, got ${allUnified.length}`);
  assert.ok(
    matchedVol26.every((c) => c.telegramPostUrl === undefined),
    'Vol 26 cases must not carry invented Telegram URLs'
  );
  assert.ok(
    matchedVol26.every((c) => c.category !== 'other'),
    'All 13 Vol 26 categories should normalize to specific legal domains'
  );

  // 4. Direct lookup handles single and joined Vol 26 file numbers
  const c205626 = resolveCassationCaseByFileNumber('205626');
  assert.ok(c205626 && c205626.volume === 26 && c205626.pageNumber === 2);

  const c208645 = resolveCassationCaseByFileNumber('208645');
  assert.ok(c208645 && c208645.fileNumber === '208644 fi 208645', 'Joined file number 208645 should resolve');

  const c233141 = resolveCassationCaseByFileNumber('233141');
  assert.ok(c233141 && c233141.fileNumber === '239711 fi 233141', 'Joined file number 233141 should resolve');

  const stat1183 = resolveStatutoryProvisionDetails('Labsii 1183/2012 Kwt 48(2)');
  assert.ok(
    stat1183.relatedCases.some((c) => c.fileNumber === '217557'),
    'Statutory lookup for 1183/2012 should surface Vol 26 File No. 217557'
  );

  // 5. Global citation lookup finds Vol 26 cases
  const global1183 = await findGlobalCitationReferences('1183/2012');
  assert.ok(
    global1183.some((m) => m.metadata?.fileNumber === '217557'),
    'Global citation lookup should include Vol 26 File 217557'
  );

  // 6. Server-side search & authoritative synthesis ground answers in Vol 26 rulings
  const searchRes = await searchLegalSources(null, {
    query: 'Galmee 217557 Labsii 1183/2012 judicial review',
    maxResults: 5,
  });
  assert.ok(
    searchRes.results.some((r) => r.decisionNumber === '217557'),
    'searchLegalSources must retrieve Vol 26 File 217557'
  );

  const synthRes = await synthesizeAuthoritativeLegalAnswer({
    prompt: 'Murtii Dhaddacha Ijibbaataa Galmee Lakk. 190307 fi SDFHH Kwt 358 maal jedha?',
    language: 'om',
  });
  assert.equal(synthRes.hasVerifiedEvidence, true, 'Authoritative engine should verify Vol 26 File 190307');
  assert.ok(
    synthRes.text.includes('190307'),
    'Synthesized legal response should cite Vol 26 File 190307'
  );

  console.log('ALL VOL 26 INTEGRATION TESTS PASSED ✅');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
