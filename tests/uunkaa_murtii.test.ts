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

  console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
}

main();
