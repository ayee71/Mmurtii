import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const store = new Map<string, string>();
const sessionMap = new Map<string, string>();

(globalThis as any).localStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, val: string) => {
    store.set(key, String(val));
  },
  removeItem: (key: string) => {
    store.delete(key);
  },
  clear: () => {
    store.clear();
  },
};

(globalThis as any).sessionStorage = {
  getItem: (key: string) => sessionMap.get(key) ?? null,
  setItem: (key: string, val: string) => {
    sessionMap.set(key, String(val));
  },
  removeItem: (key: string) => {
    sessionMap.delete(key);
  },
  clear: () => {
    sessionMap.clear();
  },
};

(globalThis as any).window = {
  localStorage: (globalThis as any).localStorage,
  sessionStorage: (globalThis as any).sessionStorage,
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
};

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
  const svc = await import('../src/services/uunkaaMurtiiService');

  await runTest('1. calculateFineTotals matches Doobbaa formula and clamps negative values to zero', () => {
    const res1 = svc.calculateFineTotals('1500', '500.5', '250');
    assert.equal(res1.base, 1500);
    assert.equal(res1.extra, 500.5);
    assert.equal(res1.deduction, 250);
    assert.equal(res1.total, 1750.5);
    assert.equal(res1.formattedTotal, '1,750.50');

    const resNegative = svc.calculateFineTotals('300', '0', '900');
    assert.equal(resNegative.total, 0);
    assert.equal(resNegative.formattedTotal, '0.00');

    const resInvalid = svc.calculateFineTotals('-100', 'abc', '');
    assert.equal(resInvalid.base, 0);
    assert.equal(resInvalid.extra, 0);
    assert.equal(resInvalid.deduction, 0);
    assert.equal(resInvalid.total, 0);
    assert.equal(resInvalid.formattedTotal, '0.00');
  });

  await runTest('2. saveJudgmentFormLocal and loadJudgmentFormLocal persist form data per user', () => {
    store.clear();
    store.set('seera_current_user_id', 'judge_doobbaa_1');

    const form = {
      ...svc.createEmptyJudgmentForm(),
      caseNo: '00412/2017',
      defendant: 'Tolasaa Baqqalaa',
      prosecutor: 'Abbaa Alangaa Aanaa Doobbaa',
      judge: 'Obbo Caalaa',
      caseType: 'Yakka' as const,
      baseFine: '2000',
      extraFine: '500',
      deduction: '300',
    };

    const ok = svc.saveJudgmentFormLocal(form);
    assert.equal(ok, true);

    const loaded = svc.loadJudgmentFormLocal();
    assert.ok(loaded);
    assert.equal(loaded.courtName, 'Mana Murtii Aanaa Doobbaa');
    assert.equal(loaded.caseNo, '00412/2017');
    assert.equal(loaded.defendant, 'Tolasaa Baqqalaa');
    assert.equal(loaded.baseFine, '2000');
  });

  await runTest('3. Custom sample judgment formats can be added, listed, validated, and deleted', () => {
    store.clear();
    store.set('seera_current_user_id', 'judge_doobbaa_2');

    const initial = svc.getAllSampleJudgments();
    assert.equal(initial.length, svc.BUILT_IN_SAMPLE_FORMATS.length);
    assert.ok(initial.every((s) => s.isBuiltIn));

    assert.throws(() => {
      svc.saveCustomSampleJudgment({
        title: '   ',
        caseType: 'Yakka',
        sampleJudgmentText: 'Sample text',
      });
    });

    const created = svc.saveCustomSampleJudgment({
      title: 'Bifa Murtii Yakkaa Doobbaa Haaraa',
      caseType: 'Yakka',
      description: 'Fakkeenya murtii dhaddacha yakkaa',
      sampleJudgmentText: 'MANA MURTII AANAA DOOBBAA\n1. Cuunfaa Himannaa\n2. Murtii',
    });

    assert.equal(created.isBuiltIn, false);
    const afterAdd = svc.getAllSampleJudgments();
    assert.equal(afterAdd.length, svc.BUILT_IN_SAMPLE_FORMATS.length + 1);
    assert.equal(afterAdd[0].id, created.id);

    const deleted = svc.deleteCustomSampleJudgment(created.id);
    assert.equal(deleted, true);
    assert.equal(svc.getAllSampleJudgments().length, svc.BUILT_IN_SAMPLE_FORMATS.length);
  });

  await runTest('4. compileStructuredJudgmentText and buildJudgmentDraftPrompt include court details and sample guidance', () => {
    const form = {
      ...svc.createEmptyJudgmentForm(),
      caseNo: '01234/2017',
      prosecutor: 'Abbaa Alangaa',
      defendant: 'Himatamaa A',
      judge: 'Abbaa Seeraa B',
      legalBasis: 'Seera Yakkaa Kwt. 556',
      claim: 'Himannaa jeequmsaa',
      decision: 'Adabbii Birrii 1,000.00',
      baseFine: '1200',
      extraFine: '0',
      deduction: '200',
    };

    const compiled = svc.compileStructuredJudgmentText(form);
    assert.ok(compiled.includes('MANA MURTII AANAA DOOBBAA'));
    assert.ok(compiled.includes('01234/2017'));
    assert.ok(compiled.includes('1,000.00 Birrii'));
    assert.ok(compiled.includes('Hubachiisa seeraa:'));

    const sample = svc.BUILT_IN_SAMPLE_FORMATS[0];
    const prompt = svc.buildJudgmentDraftPrompt(form, sample, 'om');
    assert.ok(prompt.includes('STRUCTURAL STYLE REFERENCE ONLY'));
    assert.ok(prompt.includes('NEVER invent proclamation numbers'));
    assert.ok(prompt.includes('01234/2017'));
    assert.ok(prompt.includes('1,000.00 Birrii'));
  });

  await runTest('5. UunkaaMurtiiView is integrated into app navigation without window.alert or window.confirm', () => {
    const root = process.cwd();
    const viewCode = fs.readFileSync(path.join(root, 'src/views/UunkaaMurtiiView.tsx'), 'utf8');
    assert.ok(!viewCode.includes('window.alert('), 'UunkaaMurtiiView must not call window.alert');
    assert.ok(!viewCode.includes('window.confirm('), 'UunkaaMurtiiView must not call window.confirm');
    assert.equal(svc.DOOBBAA_DEFAULT_COURT_NAME, 'Mana Murtii Aanaa Doobbaa');
    assert.ok(viewCode.includes('DOOBBAA_DEFAULT_COURT_NAME'));
    assert.ok(viewCode.includes('Fakkeenya Haaraa Dabali'));
    assert.ok(viewCode.includes('legal-print-container'));

    const appCode = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
    assert.ok(appCode.includes("activeTab === 'uunkaaMurtii'"));
    assert.ok(appCode.includes('UunkaaMurtiiView'));

    const navbarCode = fs.readFileSync(path.join(root, 'src/components/Navbar.tsx'), 'utf8');
    assert.ok(navbarCode.includes("id: 'uunkaaMurtii'"));

    const bottomNavCode = fs.readFileSync(path.join(root, 'src/components/BottomNavbar.tsx'), 'utf8');
    assert.ok(bottomNavCode.includes("id: 'uunkaaMurtii'"));

    const homeCode = fs.readFileSync(path.join(root, 'src/views/HomeView.tsx'), 'utf8');
    assert.ok(homeCode.includes("id: 'uunkaaMurtii'"));

    const cmdCode = fs.readFileSync(path.join(root, 'src/components/GlobalCommandPalette.tsx'), 'utf8');
    assert.ok(cmdCode.includes("onNavigateTab('uunkaaMurtii')"));

    const courtFolderCode = fs.readFileSync(path.join(root, 'src/views/CourtPersonnelFolderView.tsx'), 'utf8');
    assert.ok(courtFolderCode.includes("'uunkaa_murtii'"));
    assert.ok(courtFolderCode.includes('UunkaaMurtiiView'));

    const shareUrlCode = fs.readFileSync(path.join(root, 'src/services/shareUrl.ts'), 'utf8');
    assert.ok(shareUrlCode.includes("tabParam = 'uunkaaMurtii'"));
  });

  await runTest('6. validateSampleJudgmentFile and inferJudgmentSampleMetadata support Word (.docx/.doc) and PDF files', () => {
    const docxCheck = svc.validateSampleJudgmentFile({
      name: 'Murtii_Yakkaa_Doobbaa.docx',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 42000,
    });
    assert.equal(docxCheck.valid, true);
    assert.equal(docxCheck.fileType, 'docx');

    const docCheck = svc.validateSampleJudgmentFile({
      name: 'Murtii_Hariiroo.doc',
      type: 'application/msword',
      size: 25000,
    });
    assert.equal(docCheck.valid, true);
    assert.equal(docCheck.fileType, 'doc');

    const pdfCheck = svc.validateSampleJudgmentFile({
      name: 'Bifa_Murtii_Hariiroo_Hawaasaa.pdf',
      type: 'application/pdf',
      size: 125000,
    });
    assert.equal(pdfCheck.valid, true);
    assert.equal(pdfCheck.fileType, 'pdf');

    const emptyCheck = svc.validateSampleJudgmentFile({
      name: 'empty.pdf',
      type: 'application/pdf',
      size: 0,
    });
    assert.equal(emptyCheck.valid, false);

    const badExt = svc.validateSampleJudgmentFile({
      name: 'malware.exe',
      type: 'application/octet-stream',
      size: 1024,
    });
    assert.equal(badExt.valid, false);

    const criminalMeta = svc.inferJudgmentSampleMetadata(
      'Murtii_Yakkaa_01.docx',
      'Abbaan Alangaa himatamaa irratti adabbii hidhaa gaafate'
    );
    assert.equal(criminalMeta.suggestedTitle, 'Murtii Yakkaa 01');
    assert.equal(criminalMeta.suggestedCaseType, 'Yakka');

    const civilMeta = svc.inferJudgmentSampleMetadata(
      'Waliigaltee_02.pdf',
      'Dhimma Hariiroo Hawaasaa fi beenyaa buuura SDFHH fi Koodii Siivilii'
    );
    assert.equal(civilMeta.suggestedCaseType, 'Hariiroo Hawaasaa');
  });

  await runTest('7. Custom samples persist Word/PDF source metadata and UunkaaMurtiiView exposes Word/PDF upload controls', () => {
    store.clear();
    store.set('seera_current_user_id', 'judge_doobbaa_word_pdf');

    const saved = svc.saveCustomSampleJudgment({
      title: 'Bifa Murtii Hariiroo Hawaasaa (PDF)',
      caseType: 'Hariiroo Hawaasaa',
      sampleJudgmentText: 'MANA MURTII AANAA DOOBBAA\n1. Cuunfaa Himannaa\n2. Murtii',
      sourceFileName: 'hariiroo_sample.pdf',
      sourceFileType: 'pdf',
      sourceFileSizeBytes: 84200,
      extractionMethod: 'server-ocr',
    });

    assert.equal(saved.sourceFileName, 'hariiroo_sample.pdf');
    assert.equal(saved.sourceFileType, 'pdf');
    assert.equal(saved.sourceFileSizeBytes, 84200);
    assert.equal(saved.extractionMethod, 'server-ocr');

    const reloaded = svc.getAllSampleJudgments().find((s) => s.id === saved.id);
    assert.ok(reloaded);
    assert.equal(reloaded.sourceFileName, 'hariiroo_sample.pdf');
    assert.equal(reloaded.sourceFileType, 'pdf');

    const root = process.cwd();
    const viewCode = fs.readFileSync(path.join(root, 'src/views/UunkaaMurtiiView.tsx'), 'utf8');
    assert.ok(viewCode.includes('.docx,.doc,.pdf'), 'Sample uploader must accept Word and PDF files');
    assert.ok(viewCode.includes('handleUploadSampleFile'), 'View must implement handleUploadSampleFile');
    assert.ok(viewCode.includes('Word / PDF Filadhu'), 'View must render Word / PDF file picker button');
  });

  await runTest('8. validatePleadingInputFile accepts Word, Text, PDF, and Image files and rejects invalid or empty files', () => {
    const docxRes = svc.validatePleadingInputFile({
      name: 'himannaa.docx',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 18000,
    });
    assert.equal(docxRes.valid, true);
    assert.equal(docxRes.fileType, 'docx');

    const docRes = svc.validatePleadingInputFile({
      name: 'deebii.doc',
      type: 'application/msword',
      size: 12000,
    });
    assert.equal(docRes.valid, true);
    assert.equal(docRes.fileType, 'doc');

    const pdfRes = svc.validatePleadingInputFile({
      name: 'galmee_himannaa.pdf',
      type: 'application/pdf',
      size: 95000,
    });
    assert.equal(pdfRes.valid, true);
    assert.equal(pdfRes.fileType, 'pdf');

    const txtRes = svc.validatePleadingInputFile({
      name: 'himannaa.txt',
      type: 'text/plain',
      size: 2048,
    });
    assert.equal(txtRes.valid, true);
    assert.equal(txtRes.fileType, 'txt');

    const imgJpgRes = svc.validatePleadingInputFile({
      name: 'deebii_page_1.jpg',
      type: 'image/jpeg',
      size: 420000,
    });
    assert.equal(imgJpgRes.valid, true);
    assert.equal(imgJpgRes.fileType, 'image');

    const imgPngRes = svc.validatePleadingInputFile({
      name: 'scan.PNG',
      type: '',
      size: 150000,
    });
    assert.equal(imgPngRes.valid, true);
    assert.equal(imgPngRes.fileType, 'image');

    const emptyRes = svc.validatePleadingInputFile({
      name: 'empty.jpg',
      type: 'image/jpeg',
      size: 0,
    });
    assert.equal(emptyRes.valid, false);

    const tooLargeRes = svc.validatePleadingInputFile({
      name: 'huge.pdf',
      type: 'application/pdf',
      size: 30 * 1024 * 1024,
    });
    assert.equal(tooLargeRes.valid, false);

    const unsupportedRes = svc.validatePleadingInputFile({
      name: 'archive.zip',
      type: 'application/zip',
      size: 5000,
    });
    assert.equal(unsupportedRes.valid, false);
    assert.equal(unsupportedRes.fileType, 'other');
  });

  await runTest('9. normalizeExtractedUunkaaFields safely normalizes valid fields and filters invalid values', () => {
    const normalized = svc.normalizeExtractedUunkaaFields({
      caseNo: '  00891/2018  ',
      decisionDate: '2026-03-14',
      signDate: '14/03/2026', // invalid non-ISO date must be dropped
      defendant: '  Gammachuu Tolasaa ',
      prosecutor: 'Abbaa Alangaa Aanaa Doobbaa',
      judge: '',
      caseType: 'Hariiroo Hawaasaa',
      legalBasis: 'SDFHH Kwt. 213',
      claim: 'Himannaa kaffaltii liqii',
      defence: 'Deebii kaffaleera jedhu',
      baseFine: '2,500',
      extraFine: -50, // negative fine must be ignored
      deduction: '0', // zero fine should not overwrite default
      deductionReason: 'Kaffaltii duraa',
    });

    assert.equal(normalized.caseNo, '00891/2018');
    assert.equal(normalized.decisionDate, '2026-03-14');
    assert.equal(normalized.signDate, undefined);
    assert.equal(normalized.defendant, 'Gammachuu Tolasaa');
    assert.equal(normalized.judge, undefined);
    assert.equal(normalized.caseType, 'Hariiroo Hawaasaa');
    assert.equal(normalized.baseFine, '2500');
    assert.equal(normalized.extraFine, undefined);
    assert.equal(normalized.deduction, undefined);
    assert.equal(normalized.deductionReason, 'Kaffaltii duraa');

    const invalidType = svc.normalizeExtractedUunkaaFields({
      caseType: 'UnknownType',
      baseFine: 'not-a-number',
    });
    assert.equal(invalidType.caseType, undefined);
    assert.equal(invalidType.baseFine, undefined);
  });

  await runTest('10. mergeExtractedFieldsIntoForm handles fillEmptyOnly vs overwrite and zero fine values', () => {
    const current = {
      ...svc.createEmptyJudgmentForm(),
      caseNo: 'EXISTING-001',
      prosecutor: 'Abbaa Alangaa Duraa',
      baseFine: '0',
      extraFine: '0.00',
    };

    const extracted = {
      caseNo: 'NEW-002',
      defendant: 'Himatamaa Haaraa',
      claim: 'Cuunfaa himannaa haarawaa',
      defence: 'Deebii himatamaa haarawaa',
      caseType: 'Lafa' as const,
      baseFine: '1500',
      extraFine: '250',
    };

    const emptyOnlyResult = svc.mergeExtractedFieldsIntoForm(current, extracted, true);
    assert.equal(emptyOnlyResult.nextForm.caseNo, 'EXISTING-001'); // preserved
    assert.equal(emptyOnlyResult.nextForm.prosecutor, 'Abbaa Alangaa Duraa'); // preserved
    assert.equal(emptyOnlyResult.nextForm.defendant, 'Himatamaa Haaraa'); // filled
    assert.equal(emptyOnlyResult.nextForm.claim, 'Cuunfaa himannaa haarawaa'); // filled
    assert.equal(emptyOnlyResult.nextForm.caseType, 'Lafa'); // default Yakka replaced in emptyOnly mode
    assert.equal(emptyOnlyResult.nextForm.baseFine, '1500'); // '0' treated as empty
    assert.equal(emptyOnlyResult.nextForm.extraFine, '250'); // '0.00' treated as empty
    assert.ok(!emptyOnlyResult.populatedKeys.includes('caseNo'));
    assert.ok(emptyOnlyResult.populatedKeys.includes('defendant'));

    const overwriteResult = svc.mergeExtractedFieldsIntoForm(current, extracted, false);
    assert.equal(overwriteResult.nextForm.caseNo, 'NEW-002');
    assert.ok(overwriteResult.populatedKeys.includes('caseNo'));
  });

  await runTest('11. Claim and Defence auto-fill UI, API client, and backend route are wired properly', () => {
    const root = process.cwd();
    const viewCode = fs.readFileSync(path.join(root, 'src/views/UunkaaMurtiiView.tsx'), 'utf8');
    assert.ok(viewCode.includes('Himannaa & Deebii Irraa Uunkaa Ofumaan Guuti'));
    assert.ok(viewCode.includes('.docx,.doc,.pdf,.txt,.md,image/*'));
    assert.ok(viewCode.includes('handleUploadPleadingFiles'));
    assert.ok(viewCode.includes('handleAutoFillFromPleadings'));
    assert.ok(viewCode.includes('extractUunkaaCaseFromPleadings'));

    const apiCode = fs.readFileSync(path.join(root, 'src/services/api.ts'), 'utf8');
    assert.ok(apiCode.includes('extractUunkaaCaseFromPleadings'));
    assert.ok(apiCode.includes('/api/uunkaa-murtii/extract-case'));
    assert.ok(apiCode.includes('Retrying convertMediaFileToText'));
    assert.ok(apiCode.includes('AbortController'));

    const extractionCode = fs.readFileSync(
      path.join(root, 'src/services/documentExtractionService.ts'),
      'utf8'
    );
    assert.ok(extractionCode.includes('MAX_OCR_JSON_BASE64_CHARS'));
    assert.ok(extractionCode.includes('extractionError'));

    const serverCode = fs.readFileSync(path.join(root, 'server-app.ts'), 'utf8');
    assert.ok(serverCode.includes("app.post('/api/uunkaa-murtii/extract-case'"));
    assert.ok(serverCode.includes('responseSchema'));
    assert.ok(serverCode.includes('gemini-4-hydrogen'));
    assert.ok(serverCode.includes('parser.getText()'));
  });

  await runTest('12. calculateCivilMonetaryTotals accurately calculates interest, costs, and grand total', () => {
    const civ = svc.calculateCivilMonetaryTotals({
      principal: '120000',
      interestRate: '9',
      interestMonths: '12',
      damages: '10000',
      courtFee: '3200',
      legalCosts: '4000',
    });
    assert.equal(civ.principal, 120000);
    assert.equal(civ.interest, 10800);
    assert.equal(civ.damages, 10000);
    assert.equal(civ.costsTotal, 7200);
    assert.equal(civ.grandTotal, 148000);
    assert.equal(civ.formattedGrandTotal, '148,000.00');

    const invalid = svc.calculateCivilMonetaryTotals({
      principal: '-500',
      interestRate: 'abc',
      interestMonths: '6',
      damages: '',
      courtFee: '-10',
      legalCosts: '100',
    });
    assert.equal(invalid.principal, 0);
    assert.equal(invalid.interest, 0);
    assert.equal(invalid.courtFee, 0);
    assert.equal(invalid.costsTotal, 100);
    assert.equal(invalid.grandTotal, 100);
  });

  await runTest('13. Civil mode, Bitaa/Mirgaa issueItems, and attachedImages persist and compile cleanly', () => {
    store.clear();
    store.set('seera_current_user_id', 'judge_doobbaa_civil_1');

    const form = {
      ...svc.createEmptyJudgmentForm(),
      domainMode: 'civil' as const,
      caseType: 'Hariiroo Hawaasaa' as const,
      caseNo: 'MMAD-HH/0208/2017',
      prosecutor: 'Obbo Magarsaa Waaqoo',
      defendant: 'Aadde Boontuu Ibraahim',
      civPrincipal: '120000',
      civInterestRate: '9',
      civInterestMonths: '12',
      civDamages: '10000',
      civCourtFee: '3200',
      civLegalCosts: '4000',
      issueItems: [
        {
          id: 'iss_test_1',
          question: 'Waliigaltichi seera qabeessaa?',
          leftWitness: 'Ragaa himataa 1ffaan mallattaa\'uu ibse.',
          rightWitness: 'Ragaa himatamaa kaffaltii hin mirkaneessine.',
          analysis: 'Ragaan himataa wal-simataa argameera.',
        },
      ],
      attachedImages: [
        {
          id: 'img_test_1',
          name: 'waliigaltee.jpg',
          caption: 'Waliigaltee Fuula 1',
          dataUrl: 'data:image/jpeg;base64,/9j/4AAQ',
        },
      ],
    };

    assert.equal(svc.saveJudgmentFormLocal(form), true);
    const loaded = svc.loadJudgmentFormLocal();
    assert.ok(loaded);
    assert.equal(loaded.domainMode, 'civil');
    assert.equal(loaded.issueItems.length, 1);
    assert.equal(loaded.issueItems[0].leftWitness, 'Ragaa himataa 1ffaan mallattaa\'uu ibse.');
    assert.equal(loaded.attachedImages.length, 1);

    const compiled = svc.compileStructuredJudgmentText(loaded);
    assert.ok(compiled.includes('GABATEE SHALLAGGII MAALLAQAA FI BAASII'));
    assert.ok(compiled.includes('148,000.00 Birrii'));
    assert.ok(compiled.includes('Jecha Ragootaa Himataa (Bitaa)'));
    assert.ok(compiled.includes('Jecha Ragootaa Himatamaa (Mirgaa)'));
    assert.ok(compiled.includes('MIILTOO SUURAALEE RAGAA (1)'));

    const issuePrompt = svc.buildIssueAnalysisPrompt(loaded.issueItems[0], loaded, 'om');
    assert.ok(issuePrompt.includes('NEVER invent statute articles'));
    assert.ok(issuePrompt.includes('Waliigaltichi seera qabeessaa?'));
  });

  await runTest('14. UunkaaMurtiiView exposes domain switcher, Bitaa/Mirgaa issue cards, white-bg image compressor, and A4 sheet', () => {
    const root = process.cwd();
    const viewCode = fs.readFileSync(path.join(root, 'src/views/UunkaaMurtiiView.tsx'), 'utf8');
    assert.ok(viewCode.includes('Dhimma Yakkaa'));
    assert.ok(viewCode.includes('Dhimma Hariiroo Hawaasaa'));
    assert.ok(viewCode.includes('+ Ijoo Dubbii Dabali'));
    assert.ok(viewCode.includes('Jecha Ragootaa Himataa (Bitaa):'));
    assert.ok(viewCode.includes('Jecha Ragootaa Himatamaa (Mirgaa):'));
    assert.ok(viewCode.includes('compressEvidenceImageToWhiteJpeg'));
    assert.ok(viewCode.includes("ctx.fillStyle = '#ffffff'"));
    assert.ok(viewCode.includes('Suuraalee Dabali (+2 ykn ol)'));
    assert.ok(viewCode.includes('Uunkaa Murtii A4 (Bifa Mana Murtii)'));
    assert.ok(viewCode.includes('Gabatee Shallaggii Maallaqaa fi Baasii'));
    assert.ok(viewCode.includes('Miiltoo Suuraalee Ragaa'));
  });

  await runTest('15. Doobbaa guilty-plea criminal judgment template is preserved verbatim and wired for direct use', () => {
    const sample = svc.BUILT_IN_SAMPLE_FORMATS.find(
      (s) => s.id === svc.DOOBBAA_GUILTY_PLEA_SAMPLE_ID
    );
    assert.ok(sample, 'Built-in Doobbaa guilty-plea sample must exist');
    assert.equal(sample.caseType, 'Yakka');
    assert.equal(sample.sampleJudgmentText, svc.DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT);

    const text = svc.DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT;
    assert.ok(text.startsWith('A/Murtii Ayyalaa Balaayinah\nHimataan Mana Hojii Abbaa Alangaa Aanaa Doobbaa Aa dhihaate'));
    assert.ok(text.includes('GAA AD/83/2018'));
    assert.ok(text.includes('Galmee keessa qorachuuf beellamni gaafa guyyaa arraa daqiiqaa 30 boodatti qabameera.'));
    assert.ok(text.includes('Aa Abdunaasir Ahmad dhihaate\nHimatamaan Yaassiin Saanii dhihaatee'));
    assert.ok(text.includes('Labsii lakk 799/2005 kwt 13(2) fi 30'));
    assert.ok(text.includes('SDFY kwt 134(1)'));
    assert.ok(text.includes('\tAdabbii Ka’umsaa'));
    assert.ok(text.includes('qarshii 4000 qabanneera.'));
    assert.ok(text.includes('\tYaada adabbii'));
    assert.ok(text.includes('SY kwt 82(1A) fi 82(1e)'));
    assert.ok(text.includes('SY kwt 90'));
    assert.ok(text.includes('adabbii maallaqaa qarshii 1000 adabameera'));
    assert.ok(text.includes('Waajjirri Galii aanaa Doobbaa'));
    assert.ok(
      text.endsWith(
        'Galmeen murtiidhaan xumura argateera cufamee mana galmeetti haa deebi’u janneera.'
      )
    );

    const prompt = svc.buildJudgmentDraftPrompt(
      { ...svc.createEmptyJudgmentForm(), ...sample.fields },
      sample,
      'om'
    );
    assert.ok(prompt.includes('STRUCTURAL STYLE REFERENCE ONLY'));
    assert.ok(prompt.includes('NEVER invent proclamation numbers'));

    const workflowTxt = svc.buildAppJudgmentWorkflowSampleTxt();
    assert.ok(workflowTxt.includes('KUTAA 1: ADEEMSA HOJII APPICHAA (WORKFLOW)'));
    assert.ok(workflowTxt.includes('KUTAA 2: BU’AA APPIIN QINDEESSE (APP STRUCTURED FORMAT — GAA AD/83/2018)'));
    assert.ok(workflowTxt.includes('MANA MURTII AANAA DOOBBAA'));
    assert.ok(workflowTxt.includes('1,000.00 Birrii'));
    assert.ok(workflowTxt.includes(svc.DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT));

    const root = process.cwd();
    const viewCode = fs.readFileSync(path.join(root, 'src/views/UunkaaMurtiiView.tsx'), 'utf8');
    assert.ok(viewCode.includes('DOOBBAA_GUILTY_PLEA_SAMPLE_ID'));
    assert.ok(viewCode.includes('DOOBBAA_GUILTY_PLEA_SAMPLE_TEXT'));
    assert.ok(viewCode.includes('handleUseSampleVerbatim'));
    assert.ok(viewCode.includes('Akka Jiruutti Fayyadami'));
    assert.ok(viewCode.includes('Murtii Yakkaa Himannaa Amaname (Akka Jiruutti)'));
    assert.ok(viewCode.includes('Bifa Appii Buusi (.txt)'));
  });

  await runTest('16. Multi-charge criminal judgment service enforces strict plea checks, fine math, validation, draft & JSON roundtrip', async () => {
    const crim = await import('../src/services/criminalJudgmentFormService');
    const st = crim.createEmptyCriminalJudgmentState();
    st.case.caseNo = 'GAA AD/83/2018';
    st.case.accused = 'Yaassiin Saanii';
    st.case.judge = 'Ayyalaa Balaayinah';
    st.case.procedureLaw = crim.PROCEDURE_LAW_OPTIONS[0].value;

    const c = st.charges[0];
    c.offenceName = 'Inshuraansii qaama sadaffaa malee konkolaachisuu';
    c.lawName = 'Labsii lakk. 799/2005';
    c.article = '13(2) fi 30';
    c.allegedFacts = 'Mootara Boxer uwwisa inshuraansii malee konkolaachisuu';
    c.elements = 'Mootara konkolaachisuu\nUwwisa inshuraansii qaama sadaffaa dhabuu';
    c.plea = 'admitted';
    c.chargeExplained = 'yes';
    c.languageUnderstood = 'yes';
    c.voluntary = 'yes';
    c.noReservation = 'yes';
    c.pleaWords = 'Balleessaa kiyya raawwadheera';
    c.elementAdmissions = { 0: 'yes', 1: 'unknown' };

    // Incomplete element admission -> not valid admission & triggers contested evidence mode
    assert.equal(crim.isChargeAdmissionValid(c), false);
    assert.equal(crim.isChargeContested(c), true);

    c.elementAdmissions = { 0: 'yes', 1: 'yes' };
    assert.equal(crim.isChargeAdmissionValid(c), true);
    assert.equal(crim.isChargeContested(c), false);

    c.verdict = 'guilty';
    c.verdictReason = 'Himatamaan qaama yakkaa hunda haal-duree malee amaneera.';
    c.penaltyType = 'fine';
    c.penaltyLaw = 'Qajeelfama Adabbii Lakk. 03/2017 kwt. 112';
    c.fineBase = '4000';
    c.fineReduction = '3000';
    c.fineIncrease = '0';
    c.fineMin = '1500';
    c.fineMax = '5000';
    c.fineFinal = '1000';
    c.sentencingReason = 'Galii fi amala gaarii duraanii ilaalameera.';

    assert.equal(crim.calculateChargeFineAmount(c), 1000);

    st.reviewed = true;
    st.reviewerName = 'Ayyalaa Balaayinah';

    const val = crim.validateCriminalJudgment(st);
    assert.equal(val.errors.length, 0);
    // 1000 < fineMin(1500) -> produces range warning
    assert.equal(val.warnings.length, 1);
    assert.ok(val.warnings[0].includes('daangaa seeraan galchite gadi dha'));

    // Mismatched fineFinal triggers error
    c.fineFinal = '1200';
    const mismatchVal = crim.validateCriminalJudgment(st);
    assert.ok(mismatchVal.errors.some((e) => e.includes('wal hin siman')));
    c.fineFinal = '1000';

    const draft = crim.buildCriminalJudgmentDraft(st);
    assert.ok(draft.includes('I. ODEEFFANNOO DHIMMAA'));
    assert.ok(draft.includes('GAA AD/83/2018'));
    assert.ok(draft.includes('MIRKANEESSA AMANTAA:'));
    assert.ok(draft.includes('VIII. MIRKANEEFFANNAA FI MALLATTOO'));

    const payload = crim.buildCriminalJudgmentJsonPayload(st);
    assert.equal(payload.schema, crim.CRIMINAL_JUDGMENT_SCHEMA);
    const parsed = crim.parseImportedCriminalJudgmentJson(JSON.stringify(payload));
    assert.equal(parsed.case.caseNo, 'GAA AD/83/2018');
    assert.equal(parsed.charges.length, 1);
    assert.equal(parsed.reviewed, true);

    assert.throws(() => crim.parseImportedCriminalJudgmentJson('{"schema":"other"}'));
  });

  await runTest('17. CriminalJudgmentFormModule is safely ported without alert/confirm/innerHTML and wired into UunkaaMurtiiView', () => {
    const root = process.cwd();
    const compCode = fs.readFileSync(
      path.join(root, 'src/components/CriminalJudgmentFormModule.tsx'),
      'utf8'
    );
    assert.ok(!compCode.includes('window.alert('), 'Must not call window.alert');
    assert.ok(!/\balert\(/.test(compCode), 'Must not call alert()');
    assert.ok(!compCode.includes('window.confirm('), 'Must not call window.confirm');
    assert.ok(!compCode.includes('innerHTML'), 'Must not use innerHTML');
    assert.ok(!compCode.includes('dangerouslySetInnerHTML'), 'Must not use dangerouslySetInnerHTML');
    assert.ok(compCode.includes('SEERAAI_PRO_CRIMINAL_JUDGMENT'));
    assert.ok(compCode.includes('saveDocument('));
    assert.ok(compCode.includes('legal-print-container'));
    assert.ok(compCode.includes('1410/2018 E.C.'));
    assert.ok(compCode.replace(/\s+/g, ' ').includes('SY kwt.82(1)(a)'));

    const viewCode = fs.readFileSync(path.join(root, 'src/views/UunkaaMurtiiView.tsx'), 'utf8');
    assert.ok(viewCode.includes('CriminalJudgmentFormModule'));
    assert.ok(viewCode.includes("'criminal_form'"));
    assert.ok(viewCode.includes('6. Uunkaa Yakkaa Guutuu (Multi-Charge)'));
  });

  await runTest('18. Criminal intake merger enforces strict judicial safeguards and Doobbaa reference loader works safely', async () => {
    const crim = await import('../src/services/criminalJudgmentFormService');
    const blank = crim.createEmptyCriminalJudgmentState();

    // Even if hostile/malformed extracted payload tries to inject procedureLaw, verdict, or reviewed, merger MUST block it
    const { nextState, populatedCount } = crim.mergeExtractedCriminalJudgment(
      blank,
      {
        case: {
          caseNo: 'CR-2026-101',
          accused: 'Abebe Bekele',
          judge: 'Judge Tola',
          procedureLaw: 'Seera SDFY 1961 (yeroo seerri kun hojiirra turetti) — Labsii 185/1961',
        },
        charges: [
          {
            count: '1',
            offenceName: 'Theft',
            lawName: 'Criminal Code 2004',
            article: '665',
            allegedFacts: 'Alleged taking of property without consent.',
            elements: 'Taking property\nIntent to appropriate',
            plea: 'admitted',
            pleaWords: 'Yes I took it',
            verdict: 'guilty',
            fineMin: '500',
            fineMax: '2000',
          },
          {
            count: '2',
            offenceName: 'Trespass',
            lawName: 'Criminal Code 2004',
            article: '604',
            allegedFacts: 'Alleged unlawful entry.',
            elements: 'Unlawful entry',
            plea: 'denied',
          },
        ],
      },
      false
    );

    assert.ok(populatedCount >= 5);
    assert.equal(nextState.case.caseNo, 'CR-2026-101');
    assert.equal(nextState.case.procedureLaw, '', 'procedureLaw must NEVER be auto-populated');
    assert.equal(nextState.reviewed, false, 'reviewed must NEVER be auto-checked');
    assert.equal(nextState.charges.length, 2);
    assert.equal(nextState.charges[0].verdict, 'pending', 'verdict must ALWAYS remain pending');
    assert.deepEqual(nextState.charges[0].elementAdmissions, {});
    assert.deepEqual(nextState.charges[0].findings, {});
    assert.equal(nextState.charges[0].fineMin, '500');
    assert.equal(nextState.charges[0].fineMax, '2000');

    // Sync from Tab 1 basic form
    const synced = crim.syncFromBasicJudgmentForm(crim.createEmptyCriminalJudgmentState(), {
      caseNo: 'TAB1-009',
      prosecutor: 'AA Doobbaa',
      defendant: 'Himatamaa X',
      judge: 'A/Murtii Y',
    });
    assert.ok(synced.copiedFields >= 4);
    assert.equal(synced.nextState.case.caseNo, 'TAB1-009');
    assert.equal(synced.nextState.case.accused, 'Himatamaa X');

    // Reference state keeps procedureLaw empty & verdict pending & reviewed false
    const refState = crim.createDoobbaaGuiltyPleaReferenceState();
    assert.equal(refState.case.caseNo, 'GAA AD/83/2018');
    assert.equal(refState.case.accused, 'Yaassiin Saanii');
    assert.equal(refState.case.procedureLaw, '');
    assert.equal(refState.charges[0].verdict, 'pending');
    assert.equal(refState.reviewed, false);

    // Backend & API client & component wiring check
    const root = process.cwd();
    const serverCode = fs.readFileSync(path.join(root, 'server-app.ts'), 'utf8');
    assert.ok(serverCode.includes("app.post('/api/uunkaa-murtii/extract-criminal-case'"));

    const apiCode = fs.readFileSync(path.join(root, 'src/services/api.ts'), 'utf8');
    assert.ok(apiCode.includes('extractCriminalJudgmentFromPleadings'));

    const compCode = fs.readFileSync(
      path.join(root, 'src/components/CriminalJudgmentFormModule.tsx'),
      'utf8'
    );
    assert.ok(compCode.includes('Word / PDF / Suuraa Irraa Guuti'));
    assert.ok(compCode.includes('Fakkeenya GAA AD/83/2018 (Reference)'));
  });

  console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
}

main();


