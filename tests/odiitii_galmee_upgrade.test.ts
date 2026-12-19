import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AUDIT_FORMS_QAJEELFAMA_14,
  AuditFormKey,
  cleanAuditTextWhitespace,
  detectRelevantLaws,
  exportRegistryCsvString,
  exportSingleAuditTxtString,
  generateDeterministicSample,
  parseStructuredPagesFromText,
  runOfflineEvidenceScan,
  verifyAuditEvidenceAgainstSource,
} from '../src/data/odiitiiFormsQajeelfama14';
import { extractPdfTextWithPdfJs } from '../src/services/documentExtractionService';

test('1. All 12 Qajeelfama 14/2013 audit forms define 1:1 criteria and statutory laws', () => {
  const keys = Object.keys(AUDIT_FORMS_QAJEELFAMA_14) as AuditFormKey[];
  assert.equal(keys.length, 12);

  for (const key of keys) {
    const form = AUDIT_FORMS_QAJEELFAMA_14[key];
    assert.ok(form.criteria.length > 0, `${key} must have criteria`);
    assert.equal(
      form.laws.length,
      form.criteria.length,
      `${key} must align laws[] 1:1 with criteria[]`
    );
    form.laws.forEach((law, idx) => {
      assert.ok(law.trim().length > 3, `${key} criterion ${idx + 1} missing statutory reference`);
    });
  }
});

test('2. detectRelevantLaws cites Oromia Land Proc. 248/2023 (repealing 130/1999) and Federal Courts 1234/2021', () => {
  const landLaws = detectRelevantLaws(
    'HH-I',
    'Falmii lafa baadiyyaa bu’uura Labsii 130/1999 ykn 248/2015 tiin ilaalame.'
  );
  assert.ok(
    landLaws.some((l) => l.includes('248/2023') && l.includes('130/1999')),
    'Should flag Oromia Rural Land Proclamation 248/2023 superseding 130/1999'
  );
  assert.ok(
    landLaws.some((l) => l.includes('1324/2024')),
    'Should include Federal Rural Land Proclamation 1324/2024'
  );

  const cassationLaws = detectRelevantLaws('IJ-HH', 'Iyyannoo ijibbaataa dogoggora bu’uura seeraa.');
  assert.ok(cassationLaws.some((l) => l.includes('1234/2021') && l.includes('216/2011')));

  const familyLaws = detectRelevantLaws('M-I', 'Dhimma hiikkaa gaa’elaa fi qallaba ijoollee.');
  assert.ok(familyLaws.some((l) => l.includes('Seera Maatii MNO')));
});

test('3. Offline evidence scan extracts candidate verbatim quotes & pages without inventing 1-5 scores', () => {
  const sampleText = [
    '=== F.1 (Himannaa Galmee 04589/17) ===',
    'Waamichi himatamaaf nagahee poolisiitiin dhaqqabeera; mirgi abukaattoo dhaabbachuu mirkanaa’e.',
    '=== F.2 (Murtii) ===',
    'Manni murtii ragaa abbaa alangaa madaalee Qajeelfama Adabbii MMWF bu’uura godhachuun murtii kenne.',
  ].join('\n');

  const scan = runOfflineEvidenceScan('Y-I', sampleText);
  assert.equal(scan.totalCriteriaCount, AUDIT_FORMS_QAJEELFAMA_14['Y-I'].criteria.length);
  assert.ok(scan.matchedCriteriaCount >= 2, 'Should locate at least 2 matching criteria');

  for (let i = 0; i < scan.totalCriteriaCount; i++) {
    const entries = scan.evidences[i];
    assert.ok(entries && entries.length === 1);
    const ev = entries[0].eval;
    assert.equal(ev.score, null, 'Offline scan must NEVER auto-assign 1–5 scores');
    assert.ok(
      ev.status === 'offline_candidate' || ev.status === 'no_evidence',
      `Unexpected offline status ${ev.status}`
    );
    if (ev.status === 'offline_candidate') {
      assert.ok(ev.evidence.length > 0);
    }
  }

  // Verify offline_candidate passes through verifyAuditEvidenceAgainstSource with score=null preserved
  const firstCandidate = Object.values(scan.evidences)
    .flat()
    .find((e) => e.eval.status === 'offline_candidate');
  assert.ok(firstCandidate);
  const verified = verifyAuditEvidenceAgainstSource(firstCandidate.eval, sampleText, []);
  assert.equal(verified.status, 'offline_candidate');
  assert.equal(verified.score, null);
});

test('4. Deterministic reproducible 10% sampling produces identical sorted selection for identical seeds', () => {
  const labels = Array.from({ length: 45 }, (_, i) => `00${i + 1}/17 · Y-I`);
  const a = generateDeterministicSample({ totalCount: 45, seed: '2026-12-DOOBBAA', caseLabels: labels });
  const b = generateDeterministicSample({ totalCount: 45, seed: '2026-12-DOOBBAA', caseLabels: labels });
  const c = generateDeterministicSample({ totalCount: 45, seed: '2026-12-OTHER', caseLabels: labels });

  assert.equal(a.pickedCount, 5); // ceil(45 * 0.1)
  assert.deepEqual(a.pickedNumbers, b.pickedNumbers);
  assert.deepEqual(a.pickedLabels, b.pickedLabels);
  assert.notDeepEqual(a.pickedNumbers, c.pickedNumbers);

  for (let i = 1; i < a.pickedNumbers.length; i++) {
    assert.ok(a.pickedNumbers[i] > a.pickedNumbers[i - 1], 'Picked sample indices must be strictly ascending');
  }
});

test('5. Whitespace cleaner, TXT single report, and CSV export preserve evidence and incomplete scoring integrity', () => {
  const dirty = '  Hima   jalqabaa   \r\n\r\n\r\n   Hima   lammaffaa  ';
  assert.equal(cleanAuditTextWhitespace(dirty), 'Hima jalqabaa\n\nHima lammaffaa');

  const txt = exportSingleAuditTxtString({
    formKey: 'Y-I',
    dhaddacha: 'Dhaddacha 1ffaa',
    lakkGalmee: '04589/17',
    gosaDhimmaa: 'Hanna',
    koodiiGalmee: 'DB-01',
    auditDate: '2026-12-17',
    scores: [4, 0, -1],
    evidences: {},
    strengths: 'Cimina 1',
    weaknesses: 'Hanqina 1',
    recommendations: 'Tarkaanfii Sirreeffamaa 1',
    legalBases: 'Seera Yakkaa 414/2004',
    panelMembers: ['Judge A', 'Judge B', 'Judge C'],
    sum: 4,
    maxPossible: 10,
    pctStr: '—',
    level: 'Hin xumuramne (1 hafe)',
  });
  assert.ok(txt.includes('Guyyaa Odiitii: 2026-12-17'));
  assert.ok(txt.includes('Tarkaanfii Sirreeffamaa 1'));
  assert.ok(txt.includes('N/A (Hin ilaallatu)'));
  assert.ok(txt.includes('Hin madaalamne (0/5)'));

  const csv = exportRegistryCsvString([
    {
      id: 'test-1',
      caseKey: '04589/17|dhaddacha 1ffaa',
      lakk: '04589/17',
      dh: 'Dhaddacha 1ffaa',
      gosa: 'Yakkaa',
      caseCategory: 'criminal',
      courtLevel: 'district',
      koodii: 'DB-01',
      auditDate: '2026-12-17',
      form: 'Y-I',
      formKey: 'Y-I',
      title: 'Test',
      scores: [4, 0, -1],
      sum: 4,
      max: 10,
      pct: 0,
      level: 'Hin xumuramne (1 hafe)',
      cim: 'Cimina',
      hanq: 'Hanqina',
      recs: 'Yaada sirreeffamaa',
      legalBases: '',
      panels: ['A', 'B', 'C'],
      evidences: {},
      sourceFiles: [],
      savedAt: '2026-12-17T00:00:00.000Z',
    },
  ]);
  assert.ok(csv.startsWith('\ufeff'));
  assert.ok(csv.includes('Guyyaa_Odiitii'));
  assert.ok(csv.includes('Yaada_Sirreeffamaa'));
  assert.ok(csv.includes('Hin xumuramne'));
});

test('6. Local offline pdfjs-dist extractor preserves [Page N] markers and page evidence attribution works', async () => {
  const minimalTextPdf = Buffer.from(
    '%PDF-1.4\n' +
      '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
      '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
      '3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>endobj\n' +
      '4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n' +
      '5 0 obj<</Length 56>>stream\n' +
      'BT /F1 12 Tf 72 720 Td (Mana Murtii Aanaa Doobbaa 04589/17) Tj ET\n' +
      'endstream\nendobj\nxref\n0 6\n' +
      '0000000000 65535 f \n0000000009 00000 n \n0000000056 00000 n \n0000000111 00000 n \n0000000229 00000 n \n0000000297 00000 n \n' +
      'trailer<</Size 6/Root 1 0 R>>\nstartxref\n402\n%%EOF',
    'latin1'
  );

  const res = await extractPdfTextWithPdfJs(new Uint8Array(minimalTextPdf));
  assert.equal(res.numPages, 1);
  assert.equal(res.hasTextLayer, true);
  assert.ok(res.text.includes('[Page 1]'));
  assert.ok(res.text.includes('Mana Murtii Aanaa Doobbaa 04589/17'));

  const multiPageCombined = [
    res.text,
    '[Page 2]\nManni murtii ragaa madaalee Qajeelfama Adabbii MMWF bu’uura godhate.',
  ].join('\n\n');

  const parsedPages = parseStructuredPagesFromText(multiPageCombined);
  assert.equal(parsedPages.length, 2);
  assert.equal(parsedPages[0].pageNumber, 1);
  assert.equal(parsedPages[1].pageNumber, 2);

  const verified = verifyAuditEvidenceAgainstSource(
    {
      i: 0,
      status: 'scored',
      score: 4,
      reason: 'Ragaa madaalame',
      evidence: 'Qajeelfama Adabbii MMWF bu’uura godhate',
      pages: [2],
    },
    multiPageCombined,
    parsedPages
  );
  assert.equal(verified.evidenceVerified, true);
  assert.deepEqual(verified.pages, [2]);

  // Empty/scanned page PDF with no text operators must report hasTextLayer = false
  const emptyPdf = Buffer.from(
    '%PDF-1.4\n' +
      '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
      '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
      '3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Contents 4 0 R>>endobj\n' +
      '4 0 obj<</Length 0>>stream\n\nendstream\nendobj\nxref\n0 5\n' +
      '0000000000 65535 f \n0000000009 00000 n \n0000000056 00000 n \n0000000111 00000 n \n0000000190 00000 n \n' +
      'trailer<</Size 5/Root 1 0 R>>\nstartxref\n240\n%%EOF',
    'latin1'
  );
  const emptyRes = await extractPdfTextWithPdfJs(new Uint8Array(emptyPdf));
  assert.equal(emptyRes.numPages, 1);
  assert.equal(emptyRes.hasTextLayer, false);
});
