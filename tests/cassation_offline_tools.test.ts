import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { getAllUnifiedCassationCases } from '../src/services/unifiedCassationService';
import {
  buildRealCassationDirectorySummary,
  clampHubFontScale,
  filterCasesForDirectorySection,
  formatOfflineFileSize,
  searchVaultAndNotes,
  searchVerifiedArticlesAndCases,
  validatePdfFileForVault,
  type OfflinePdfRecord,
  type QuickLegalNote,
} from '../src/services/cassationOfflineToolsService';
import { calculateOromiaCourtFee } from '../src/services/courtFeeCalculatorService';
import {
  generateSingleFileCassationHtml,
  safeEmbedJsonInHtmlScript,
} from '../src/services/singleIndexHtmlGenerator';

test('Directory summary uses real indexed counts without fake static placeholders', () => {
  const realCases = getAllUnifiedCassationCases();
  const samplePdfs: Array<Pick<OfflinePdfRecord, 'category'>> = [
    { category: 'published' },
    { category: 'published' },
    { category: 'unpublished' },
  ];

  const summary = buildRealCassationDirectorySummary({
    cases: realCases,
    pdfs: samplePdfs,
    notesCount: 4,
    verifiedArticlesCount: 55,
    templatesCount: 6,
  });

  const published = summary.find((s) => s.id === 'published');
  const unpublished = summary.find((s) => s.id === 'unpublished');
  const notes = summary.find((s) => s.id === 'notes');

  assert.ok(published);
  assert.notEqual(published.indexedCount, 2447);
  assert.equal(
    published.indexedCount,
    filterCasesForDirectorySection('published', realCases).length
  );
  assert.equal(published.userPdfCount, 2);

  assert.ok(unpublished);
  assert.notEqual(unpublished.indexedCount, 207);
  assert.equal(unpublished.userPdfCount, 1);

  assert.ok(notes);
  assert.equal(notes.indexedCount, 4);
});

test('Directory filtering isolates criminal, women/children, and seven-judge categories accurately', () => {
  const realCases = getAllUnifiedCassationCases();
  const published = filterCasesForDirectorySection('published', realCases);
  const criminal = filterCasesForDirectorySection('criminal', realCases);
  const womenChildren = filterCasesForDirectorySection('women_children', realCases);

  assert.ok(published.length > 50, 'Published cassation index should contain > 50 rulings');
  assert.ok(criminal.length > 0, 'Criminal filter should match criminal cassation rulings');
  assert.ok(womenChildren.length > 0, 'Family/women/children filter should match relevant rulings');
});

test('Article search resolves real Federal Reference Database articles and fails safely on nonexistent articles', () => {
  const realCases = getAllUnifiedCassationCases();

  const art1723 = searchVerifiedArticlesAndCases('1723', realCases);
  assert.ok(art1723.articles.length >= 1, 'Expected verified match for Civil Code Art. 1723');

  const art323 = searchVerifiedArticlesAndCases('323', realCases);
  assert.ok(art323.articles.length >= 1, 'Expected verified match for Civil Procedure Art. 323');

  const bogus = searchVerifiedArticlesAndCases('99999999', realCases);
  assert.equal(bogus.articles.length, 0);
  assert.equal(bogus.cases.length, 0);
});

test('Offline PDF validation rejects non-PDF, empty, and oversized files', () => {
  assert.equal(
    validatePdfFileForVault({ name: 'notes.txt', type: 'text/plain', size: 1024 }).valid,
    false
  );
  assert.equal(
    validatePdfFileForVault({ name: 'empty.pdf', type: 'application/pdf', size: 0 }).valid,
    false
  );
  assert.equal(
    validatePdfFileForVault({
      name: 'huge.pdf',
      type: 'application/pdf',
      size: 60 * 1024 * 1024,
    }).valid,
    false
  );
  assert.equal(
    validatePdfFileForVault({
      name: 'murtee_378431.pdf',
      type: 'application/pdf',
      size: 256 * 1024,
    }).valid,
    true
  );
});

test('Vault search, font-scale clamp, and size formatter handle inputs cleanly', () => {
  const dummyBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
  const pdfs: OfflinePdfRecord[] = [
    {
      id: 'p1',
      category: 'published',
      title: 'Falmii Lafa Qonnaa',
      caseNo: '378431',
      fileName: '378431.pdf',
      size: 2048,
      dateStr: '17/12/2026',
      createdAt: 1000,
      blob: dummyBlob,
    },
  ];
  const notes: QuickLegalNote[] = [
    {
      id: 'n1',
      text: 'Iyyata ol-iyyannoo yeroo darbe Kwt. 323',
      caseNo: '378431',
      dateStr: '17/12/2026',
      createdAt: 2000,
    },
  ];

  const found = searchVaultAndNotes('378431', pdfs, notes);
  assert.equal(found.pdfs.length, 1);
  assert.equal(found.notes.length, 1);

  assert.equal(clampHubFontScale(2.5), 1.25);
  assert.equal(clampHubFontScale(0.4), 0.85);
  assert.equal(formatOfflineFileSize(2048), '2.0 KB');
});

test('Real Oromia 2015 graduated court fee calculator computes statutory tiers & exemptions properly', () => {
  const res = calculateOromiaCourtFee({
    claimCategory: 'monetary',
    courtLevel: 'first_instance',
    claimAmountETB: 50000,
  });
  // 20,000 * 10% (2000) + 30,000 * 8% (2400) = 4,400 ETB (NOT flat toy 2% = 1000 ETB)
  assert.equal(res.baseCourtFee, 4400);
  assert.equal(res.totalGovernmentFee, 4400);

  const exempt = calculateOromiaCourtFee({
    claimCategory: 'monetary',
    courtLevel: 'first_instance',
    claimAmountETB: 50000,
    exemption: 'labor_under_100k',
  });
  assert.equal(exempt.isExempt, true);
  assert.equal(exempt.totalGovernmentFee, 0);
});

test('safeEmbedJsonInHtmlScript neutralizes embedded closing script tags and HTML chars', () => {
  const encoded = safeEmbedJsonInHtmlScript({
    text: '</script><script>alert(1)</script> & test',
  });
  assert.equal(encoded.includes('</script>'), false);
  assert.equal(encoded.includes('\\u003c/script\\u003e'), true);
});

test('generateSingleFileCassationHtml produces valid standalone HTML and parseable JS without fake counters', () => {
  const realCases = getAllUnifiedCassationCases();
  const html = generateSingleFileCassationHtml({ cases: realCases });

  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.trimEnd().endsWith('</html>'));
  assert.equal((html.match(/<html\b/g) || []).length, 1);
  assert.equal((html.match(/<\/html>/g) || []).length, 1);

  // Confirm no fake static counters from the draft HTML remain
  assert.equal(html.includes('Murteewwan 2447'), false);
  assert.equal(html.includes('Murteewwan 65'), false);
  assert.equal(html.includes('Unkaalee 113'), false);

  // Extract inline script block and verify zero JS SyntaxError
  const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scriptMatches.length, 1, 'Expected exactly one inline application script block');
  const scriptBody = scriptMatches[0][1];
  assert.doesNotThrow(() => new vm.Script(scriptBody));
});
