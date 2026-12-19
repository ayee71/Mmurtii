import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  SDFY_1410_METADATA,
  SDFY_1410_BOOKS,
  SDFY_1410_DISCREPANCIES,
  SDFY_1410_ARTICLES_DATABASE,
  SDFY_1410_AMHARIC_METADATA,
  SDFY_1410_INTRO_PROVISIONS,
  SDFY_1410_AMHARIC_BOOKS,
  SDFY_1410_CROSS_VERSION_RECONCILIATION,
  SDFY_1410_SCHEDULE_SUMMARY,
  CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009,
  getSdfy1410Article,
  searchSdfy1410Articles,
  reconcileSdfy1410Article,
} from '../src/data/sdfy1410TranslationDatabase';
import { FEDERAL_REFERENCE_INSTRUMENTS } from '../src/shared/federalReferenceDatabase';
import { OROMIA_AND_FEDERAL_LEGISLATION_DB } from '../src/data/legislationDatabase';

test('SDFY 1410/2018 metadata and 9-book structure preserve unofficial translation provenance', () => {
  assert.equal(SDFY_1410_METADATA.id, 'sdfy_1410_2018_om_translation');
  assert.equal(SDFY_1410_METADATA.proclamationNumberEC, '1410/2018');
  assert.equal(SDFY_1410_METADATA.verificationStatus, 'unofficial_translation');
  assert.equal(SDFY_1410_METADATA.pdfPageCount, 177);
  assert.equal(SDFY_1410_METADATA.printedPageRange, '3-178');
  assert.equal(SDFY_1410_METADATA.articleRange, '1-434');
  assert.equal(SDFY_1410_METADATA.bookCount, 9);
  assert.equal(SDFY_1410_BOOKS.length, 9);
  assert.equal(SDFY_1410_BOOKS[0].bookNumber, 1);
  assert.equal(SDFY_1410_BOOKS[8].bookNumber, 9);
});

test('JLSRI 2009 Criminal Procedure Teaching Material is labeled secondary academic commentary', () => {
  assert.equal(
    CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009.id,
    'jlsri_criminal_procedure_teaching_material_2009'
  );
  assert.equal(
    CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009.verificationStatus,
    'secondary_teaching_material'
  );
  assert.equal(CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009.publishedDate, 'March 2009');
  assert.equal(CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009.pdfPageCount, 306);
  assert.equal(CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009.chapters.length, 11);

  const fileNumbers = CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009.historicalCases.map(
    (c) => c.fileNumber
  );
  assert.ok(fileNumbers.includes('173/78'), 'Expected Abebe Esubalew case 173/78');
  assert.ok(fileNumbers.includes('426/81'), 'Expected Habtamu Berhanu case 426/81');

  const cautionText = JSON.stringify(
    CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009.supersededStatutesCautions
  );
  assert.ok(cautionText.includes('185/1961'));
  assert.ok(cautionText.includes('25/1996'));
  assert.ok(cautionText.includes('Draft'));

  const typosText = CRIMINAL_PROCEDURE_TEACHING_MATERIAL_2009.pdfTypos.join(' ');
  assert.ok(typosText.includes('961'));
  assert.ok(typosText.includes('384/20004'));
  assert.ok(typosText.includes('237-239'));
});

test('Verified SDFY 1410/2018 PDF discrepancies and Art. 433 blanks are preserved', () => {
  const byId = new Map(SDFY_1410_DISCREPANCIES.map((d) => [d.id, d]));

  assert.ok(byId.has('sdfy_disc_131_for_141'));
  assert.ok(byId.has('sdfy_disc_dup_354'));
  assert.ok(byId.has('sdfy_disc_433_blanks'));
  assert.ok(byId.has('sdfy_disc_415_xref_118'));

  const art433Disc = byId.get('sdfy_disc_433_blanks')!;
  for (const [refSub, obsSub] of [
    ['433(1)(c)', '1(c)'],
    ['433(2)(a)', '2(a)'],
    ['433(2)(e)', '2(e)'],
    ['433(2)(f)', '2(f)'],
  ]) {
    assert.ok(
      art433Disc.articleRef.includes(refSub) && art433Disc.observedText.includes(obsSub),
      `Expected Art. 433 blank ${obsSub} to be preserved`
    );
  }
});

test('SDFY 1410/2018 lookup and search helpers work accurately without fabricating blanks', () => {
  const art433 = getSdfy1410Article(433);
  assert.ok(art433, 'Expected Article 433 to exist');
  assert.ok(art433.discrepancyNote && art433.discrepancyNote.includes('1(c)'));
  assert.ok(art433.discrepancyNote.includes('2(a)'));
  assert.ok(art433.discrepancyNote.includes('2(e)'));
  assert.ok(art433.discrepancyNote.includes('2(f)'));

  const art409 = getSdfy1410Article('Keewwata 409');
  assert.ok(art409, 'Expected Keewwata 409 lookup to strip prefix and match');
  assert.equal(art409.number, 409);

  const art141 = getSdfy1410Article(141);
  if (art141) {
    assert.ok(art141.printedArticleLabel, 'Expected Art. 141 to preserve printed label 131');
  }

  const art355 = getSdfy1410Article(355);
  if (art355) {
    assert.ok(art355.printedArticleLabel, 'Expected Art. 355 to preserve duplicate printed label 354');
  }

  const extraditionResults = searchSdfy1410Articles('extradition', { bookNumber: 8 });
  assert.ok(extraditionResults.length > 0, 'Expected extradition results in Book 8');
  assert.ok(extraditionResults.every((item) => item.bookNumber === 8));
});

test('federalReferenceDatabase keeps 1961 CPC and 1410/2018 E.C. strictly separate with provenance notices', () => {
  const cpc1961 = FEDERAL_REFERENCE_INSTRUMENTS.find((i) => i.id === 'fed_code_crimproc_185_1961');
  const sdfy1410 = FEDERAL_REFERENCE_INSTRUMENTS.find((i) => i.id === 'fed_proc_1410_2018');

  assert.ok(cpc1961, 'Expected fed_code_crimproc_185_1961');
  assert.ok(sdfy1410, 'Expected fed_proc_1410_2018');
  assert.equal(cpc1961.canonicalNumber, '185/1961');
  assert.equal(sdfy1410.numberEC, '1410/2018');

  assert.ok(cpc1961.summary.en.includes('1410/2018'));
  assert.ok(cpc1961.summary.en.includes('JLSRI'));
  assert.ok(/secondary/i.test(cpc1961.summary.en));

  assert.equal(sdfy1410.verifiedArticles.length, SDFY_1410_ARTICLES_DATABASE.length);
  for (const art of sdfy1410.verifiedArticles) {
    assert.ok(
      art.ruleSummary.om.includes('hin mirkanoofne'),
      `Expected Afaan Oromoo unofficial-translation notice on article ${art.articleNumber}`
    );
    assert.ok(
      art.ruleSummary.en.includes('Unofficial Afaan Oromoo translation'),
      `Expected English unofficial-translation notice on article ${art.articleNumber}`
    );
  }
});

test('legislationDatabase marks Labsii 1410/2018 as Unofficial Translation instead of Negarit Gazeta', () => {
  const entry = OROMIA_AND_FEDERAL_LEGISLATION_DB.find((i) => i.id === 'fed_proc_1410_2018');
  assert.ok(entry, 'Expected fed_proc_1410_2018 in OROMIA_AND_FEDERAL_LEGISLATION_DB');
  assert.ok(entry.tags.includes('Unofficial Translation'));
  assert.ok(!entry.tags.includes('Nagarit Gazeta'));
  assert.ok(entry.summary.en.toLowerCase().includes('unofficial afaan oromoo translation'));

  const art1 = entry.fullTextArticles.find((a) => a.articleNumber === 'Keewwata 1');
  assert.ok(art1, 'Expected Keewwata 1');
  assert.equal(art1.title, 'Daangaa hojii irra oolmaa');
});

test('Source files omit translator personal email and phone contact details', () => {
  const filesToCheck = [
    'src/data/sdfy1410TranslationDatabase.ts',
    'src/shared/federalReferenceDatabase.ts',
    'src/data/legislationDatabase.ts',
  ];
  const piiPattern = /[a-z0-9._%+-]+@gmail\.com|\+251\s*9\d{8}|9119\d{5}|9211\d{5}/i;

  for (const relPath of filesToCheck) {
    const absPath = path.resolve(relPath);
    const content = fs.readFileSync(absPath, 'utf8');
    const match = content.match(piiPattern);
    assert.equal(match, null, `Found unexpected personal contact data in ${relPath}`);
  }
});

test('Amharic Proc. No. 1410/2018 metadata preserves provenance and unverified Negarit Gazeta status', () => {
  assert.equal(SDFY_1410_AMHARIC_METADATA.id, 'sdfy_1410_2018_am_extracted_text');
  assert.equal(SDFY_1410_AMHARIC_METADATA.proclamationNumberEC, '1410/2018');
  assert.equal(SDFY_1410_AMHARIC_METADATA.signingDateGC, '2026-06-24');
  assert.equal(SDFY_1410_AMHARIC_METADATA.negaritGazetaVerified, false);
  assert.equal(SDFY_1410_AMHARIC_METADATA.sourceType, 'legacy_font_extracted_text');
  assert.equal(
    SDFY_1410_AMHARIC_METADATA.verificationStatus,
    'text_extracted_pending_official_gazette'
  );
  assert.equal(SDFY_1410_AMHARIC_METADATA.filePageCount, 452);
  assert.equal(SDFY_1410_AMHARIC_METADATA.tocPageRange, 'i-xxxi');
  assert.equal(SDFY_1410_AMHARIC_METADATA.printedPageRange, '1-421');
  assert.equal(SDFY_1410_AMHARIC_METADATA.bodyPrintedPageRange, '4-338');
  assert.equal(SDFY_1410_AMHARIC_METADATA.schedulePrintedPageRange, '339-421');
  assert.equal(SDFY_1410_AMHARIC_METADATA.introProvisionCount, 4);
  assert.equal(SDFY_1410_AMHARIC_METADATA.bookCount, 10);
  assert.equal(SDFY_1410_AMHARIC_METADATA.articleRange, '1-424');
});

test('Amharic Proc. No. 1410/2018 introductory provisions and 10-book range are complete and contiguous', () => {
  assert.equal(SDFY_1410_INTRO_PROVISIONS.length, 4);
  assert.match(SDFY_1410_INTRO_PROVISIONS[1].summaryEn, /1954 E\.C\./);
  assert.match(SDFY_1410_INTRO_PROVISIONS[1].summaryEn, /1961 G\.C\./);
  assert.match(SDFY_1410_INTRO_PROVISIONS[3].summaryEn, /180 days/);

  assert.equal(SDFY_1410_AMHARIC_BOOKS.length, 10);
  assert.equal(SDFY_1410_AMHARIC_BOOKS[0].amharicStartArticle, 1);
  assert.equal(
    SDFY_1410_AMHARIC_BOOKS[SDFY_1410_AMHARIC_BOOKS.length - 1].amharicEndArticle,
    424
  );
  for (let i = 1; i < SDFY_1410_AMHARIC_BOOKS.length; i++) {
    assert.equal(
      SDFY_1410_AMHARIC_BOOKS[i].amharicStartArticle,
      SDFY_1410_AMHARIC_BOOKS[i - 1].amharicEndArticle + 1
    );
  }
});

test('cross-version reconciliation and reconcileSdfy1410Article map shifted/typo articles accurately', () => {
  assert.equal(SDFY_1410_CROSS_VERSION_RECONCILIATION.length, 9);

  assert.ok(reconcileSdfy1410Article(423).some((r) => r.id === 'sdfy_recon_art423_oromo_433'));
  assert.ok(reconcileSdfy1410Article(433).some((r) => r.id === 'sdfy_recon_art423_oromo_433'));
  assert.ok(reconcileSdfy1410Article(131).some((r) => r.id === 'sdfy_recon_art141_typo_131'));
  assert.ok(reconcileSdfy1410Article(141).some((r) => r.id === 'sdfy_recon_art141_typo_131'));
  assert.ok(reconcileSdfy1410Article('Art. 415').some((r) => r.id === 'sdfy_recon_art405_xref_118'));
  assert.deepEqual(reconcileSdfy1410Article('invalid'), []);
  assert.deepEqual(reconcileSdfy1410Article(0), []);
});

test('schedule summary records pages, coverage, and absence from unofficial Oromo PDF', () => {
  assert.equal(SDFY_1410_SCHEDULE_SUMMARY.printedPageRange, '339-421');
  assert.equal(SDFY_1410_SCHEDULE_SUMMARY.filePageRange, '370-452');
  assert.equal(SDFY_1410_SCHEDULE_SUMMARY.criminalCodeArticleCoverage, '238-733');
  assert.equal(SDFY_1410_SCHEDULE_SUMMARY.presentInOromoTranslation, false);
  assert.equal(SDFY_1410_SCHEDULE_SUMMARY.highlights[0].criminalCodeRange, '284-317');
  assert.equal(SDFY_1410_SCHEDULE_SUMMARY.highlights[0].assignedCourtEn, 'Primary Military Court');
});

test('cross-database consistency for Proc. No. 1410/2018 yearGC and provenance tags', () => {
  const fedRef = FEDERAL_REFERENCE_INSTRUMENTS.find((i) => i.id === 'fed_proc_1410_2018');
  assert.ok(fedRef, 'Expected fed_proc_1410_2018 in FEDERAL_REFERENCE_INSTRUMENTS');
  assert.equal(fedRef.canonicalNumber, '1410/2026');
  assert.equal(fedRef.yearGC, 2026);

  const legRef = OROMIA_AND_FEDERAL_LEGISLATION_DB.find((i) => i.id === 'fed_proc_1410_2018');
  assert.ok(legRef, 'Expected fed_proc_1410_2018 in OROMIA_AND_FEDERAL_LEGISLATION_DB');
  assert.equal(legRef.yearGC, 2026);
  assert.ok(legRef.tags.includes('Amharic Text Extracted'));
  assert.ok(legRef.tags.includes('Unofficial Translation'));
});
