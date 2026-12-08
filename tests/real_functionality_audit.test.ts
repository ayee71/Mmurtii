import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Mock browser globals before importing client services
const store = new Map<string, string>();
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

const sessionStore = new Map<string, string>();
(globalThis as any).sessionStorage = {
  getItem: (key: string) => sessionStore.get(key) ?? null,
  setItem: (key: string, val: string) => {
    sessionStore.set(key, String(val));
  },
  removeItem: (key: string) => {
    sessionStore.delete(key);
  },
  clear: () => {
    sessionStore.clear();
  },
};

(globalThis as any).window = {
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
};

(globalThis as any).CustomEvent = class CustomEvent {
  type: string;
  detail: unknown;
  constructor(type: string, init?: { detail?: unknown }) {
    this.type = type;
    this.detail = init?.detail;
  }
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
  const { checkCitationAmendmentStatus, lookupOfficialLegalSource } = await import(
    '../src/services/legalCitationTooltipScanner'
  );
  const { getAllUserLegalInquiries, getInquiryKpiSummary } = await import(
    '../src/services/userInquiryAnalyticsService'
  );
  const { getWitnessSlotsFromCache } = await import('../src/services/witnessSchedulingService');
  const { generateSHA256 } = await import('../src/utils/crypto');

  await runTest('1. Unrecognized citation/proclamation returns unverified instead of fake Verified Up-to-date', async () => {
    const result = await checkCitationAmendmentStatus('Labsii Lakk. 9999/2099', '9999/2099');
    assert.equal(result.status, 'unverified');

    const source = lookupOfficialLegalSource('Proc. No. 9999/2099');
    assert.equal(source.isVerifiedSource, false);
  });

  await runTest('2. Known verified and repealed proclamations resolve accurately', async () => {
    const laborCurrent = await checkCitationAmendmentStatus('Labsii 1156/2019', '1156/2019');
    assert.equal(laborCurrent.status, 'up_to_date');

    const laborRepealed = await checkCitationAmendmentStatus('Labsii 377/2003', '377/2003');
    assert.equal(laborRepealed.status, 'outdated');

    const laborSource = lookupOfficialLegalSource('1156/2019');
    assert.equal(laborSource.isVerifiedSource, true);
  });

  await runTest('3. User inquiry analytics returns empty array on empty storage and strips legacy seed_inquiry_* items', async () => {
    const { getUserScopedKey } = await import('../src/services/storage');
    store.clear();
    sessionStore.clear();
    assert.deepEqual(getAllUserLegalInquiries(), []);

    const scopedKey = getUserScopedKey('seera_user_legal_inquiries_journal_v2');
    store.set(
      scopedKey,
      JSON.stringify([
        { id: 'seed_inquiry_1', query: 'Fake seed', category: 'labor', timestamp: Date.now() },
        {
          id: 'inq_real_1',
          query: 'Real user query',
          category: 'labor',
          categoryLabel: { om: 'Hojjetaa', am: 'ሰራተኛ', en: 'Labor' },
          timestamp: Date.now(),
          dateString: '2026-12-08',
          hourOfDay: 10,
          jurisdiction: 'federal',
          groundedSourcesCount: 2,
          status: 'grounded',
        },
      ])
    );

    const items = getAllUserLegalInquiries();
    assert.equal(items.length, 1);
    assert.equal(items[0].id, 'inq_real_1');

    const emptyKpi = getInquiryKpiSummary([]);
    assert.equal(emptyKpi.totalInquiries, 0);
    assert.equal(emptyKpi.groundedRate, 0);
  });

  await runTest('4. Witness scheduling cache returns empty array and strips legacy mock wit-101..103 items', () => {
    store.clear();
    assert.deepEqual(getWitnessSlotsFromCache(), []);

    store.set(
      'seera_witness_schedules_cache',
      JSON.stringify([
        { id: 'wit-101', witnessName: 'Mock Witness' },
        { id: 'wit-custom-1', witnessName: 'Real Witness' },
      ])
    );
    const slots = getWitnessSlotsFromCache();
    assert.equal(slots.length, 1);
    assert.equal(slots[0].id, 'wit-custom-1');
  });

  await runTest('5. generateSHA256 produces deterministic 64-character hex digest', async () => {
    const h1 = await generateSHA256('SEERAAI-PRO-TRANSFER-CHECK');
    const h2 = await generateSHA256('SEERAAI-PRO-TRANSFER-CHECK');
    const h3 = await generateSHA256('SEERAAI-PRO-TRANSFER-CHECK-2');
    assert.equal(h1.length, 64);
    assert.match(h1, /^[0-9a-f]{64}$/);
    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
  });

  await runTest('6. Static code audit confirms fake stubs and placeholders remain removed', () => {
    const root = process.cwd();
    assert.equal(
      fs.existsSync(path.join(root, 'src/services/legalRepositoryService.ts')),
      false,
      'Unused mock legalRepositoryService.ts must remain deleted'
    );

    const paymentView = fs.readFileSync(path.join(root, 'src/views/PaymentView.tsx'), 'utf8');
    assert.ok(!paymentView.includes('setTimeout'), 'PaymentView must not use fake setTimeout payment confirmation');
    assert.ok(
      paymentView.includes('verifyTransactionReferenceWithBackend'),
      'PaymentView must call verifyTransactionReferenceWithBackend'
    );

    const simulatorView = fs.readFileSync(path.join(root, 'src/views/PrecedentSimulatorView.tsx'), 'utf8');
    assert.ok(!simulatorView.includes('probabilityScore'), 'PrecedentSimulatorView must not fabricate probabilityScore');
    assert.ok(!simulatorView.includes('Ayele Be Dha'), 'PrecedentSimulatorView must not include static signature placeholder');
    assert.ok(
      !simulatorView.includes('CASSATION_PRECEDENTS_DATA[0]'),
      'PrecedentSimulatorView must not silently fall back to CASSATION_PRECEDENTS_DATA[0]'
    );

    const witnessModule = fs.readFileSync(path.join(root, 'src/components/WitnessSchedulingModule.tsx'), 'utf8');
    assert.ok(!/\bconfirm\s*\(/.test(witnessModule), 'WitnessSchedulingModule must not call native confirm()');

    const evidenceModal = fs.readFileSync(path.join(root, 'src/components/EvidenceCaptureModal.tsx'), 'utf8');
    assert.ok(evidenceModal.includes('QRCodeSVG'), 'EvidenceCaptureModal must render real QRCodeSVG');

    const gurbicha = fs.readFileSync(path.join(root, 'src/views/GurbichaCourtPractice.tsx'), 'utf8');
    assert.ok(!gurbicha.includes('SAMPLE_DIGITAL_EVIDENCE'), 'GurbichaCourtPractice must not inject SAMPLE_DIGITAL_EVIDENCE');
  });

  await runTest('7. SavedCitationsModal and CassationBibliographyExport do not fabricate volume or years (2017/2024)', async () => {
    const root = process.cwd();
    const modalCode = fs.readFileSync(path.join(root, 'src/components/SavedCitationsModal.tsx'), 'utf8');
    assert.ok(!modalCode.includes('mockPrecedents'), 'SavedCitationsModal must not use mockPrecedents');
    assert.ok(!modalCode.includes('yearEC: 2017'), 'SavedCitationsModal must not hardcode yearEC: 2017');
    assert.ok(!modalCode.includes('yearGC: 2024'), 'SavedCitationsModal must not hardcode yearGC: 2024');
    assert.ok(modalCode.includes('yearEC: 0') && modalCode.includes('yearGC: 0'));

    const bibCode = fs.readFileSync(
      path.join(root, 'src/services/cassationBibliographyExport.ts'),
      'utf8'
    );
    assert.ok(bibCode.includes('item.yearEC && item.yearEC > 0'));
    assert.ok(bibCode.includes('Hin ibsamne'));
    assert.ok(bibCode.includes('p.yearEC && p.yearEC > 0'));
    assert.ok(bibCode.includes('p.volume && p.volume > 0 ? p.volume : \'N/A\''));
  });

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();

