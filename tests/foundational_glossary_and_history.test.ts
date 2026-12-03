import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import legalAnswerRoute from '../src/server/legal/legalAnswerRoute';
import {
  resetGlossaryInMemoryStoreForTests,
  searchGlossaryEntries,
} from '../src/server/legal/glossaryService';
import { GLOSSARY_DOMAINS } from '../src/shared/legalGlossarySchema';
import {
  buildFoundationalGlossaryPromptBlock,
  FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY,
} from '../src/shared/foundationalLegalGlossary';
import {
  extractTrilingualSeparatedVersions,
  hasMultipleLanguageVersions,
  normalizeSelectedOutputLanguages,
} from '../src/shared/trilingualParser';
import { getAiTerminologyConsistencyPrompt } from '../src/services/legalTerminologyService';
import { buildLegalPromptMessages } from '../src/server/legal/legalPrompt';
import {
  clearInteractionHistory,
  deleteInteractionHistoryEntry,
  getInteractionHistory,
  recordInteractionHistory,
} from '../src/services/interactionHistoryService';
import { acquireSignOutLock, releaseSignOutLock } from '../src/services/signOutSafetyService';

let passed = 0;
let failed = 0;

async function runCheck(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`FAIL: ${name}\n  -> ${err?.message || err}`);
    process.exitCode = 1;
  }
}

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    get length() {
      return store.size;
    },
  };
}

function setupMockEnvironment() {
  const storage = createMemoryStorage();
  storage.setItem('seera_current_user_id', 'user_glossary_history_test');
  storage.setItem('seera_current_user_email', 'advocate@example.org');
  (globalThis as any).localStorage = storage;
  (globalThis as any).sessionStorage = createMemoryStorage();
  (globalThis as any).CustomEvent = class MockCustomEvent {
    type: string;
    detail: unknown;
    constructor(type: string, init?: { detail?: unknown }) {
      this.type = type;
      this.detail = init?.detail;
    }
  };
  const dispatched: string[] = [];
  (globalThis as any).window = {
    dispatchEvent(evt: any) {
      dispatched.push(evt.type);
      return true;
    },
    addEventListener() {},
    removeEventListener() {},
  };
  return { storage, dispatched };
}

async function requestJson(
  server: http.Server,
  urlPath: string
): Promise<{ status: number; json: any }> {
  const addr = server.address() as { port: number };
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: urlPath,
        method: 'GET',
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode || 0, json: data ? JSON.parse(data) : null });
          } catch {
            resolve({ status: res.statusCode || 0, json: data });
          }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function main() {
  console.log('--- FOUNDATIONAL GLOSSARY & LANGUAGE-AWARE HISTORY VERIFICATION SUITE ---\n');
  setupMockEnvironment();
  resetGlossaryInMemoryStoreForTests();

  await runCheck('1. Foundational glossary has exact official trilingual mappings for key concepts', () => {
    const expected = [
      { id: 'proclamation', en: 'Proclamation', om: 'Labsii', am: 'አዋጅ' },
      { id: 'article', en: 'Article', om: 'Keewwata', am: 'አንቀጽ' },
      { id: 'court', en: 'Court', om: 'Mana Murtii', am: 'ፍርድ ቤት' },
      { id: 'defendant', en: 'Defendant', om: 'Himatamaa', am: 'ተከሳሽ' },
      { id: 'plaintiff', en: 'Plaintiff', om: 'Himataa', am: 'ከሳሽ' },
    ];

    for (const exp of expected) {
      const found = FOUNDATIONAL_ETHIOPIAN_LEGAL_GLOSSARY.find((item) => item.id === exp.id);
      assert.ok(found, `Missing foundational entry: ${exp.id}`);
      assert.equal(found!.en.term, exp.en);
      assert.equal(found!.om.term, exp.om);
      assert.equal(found!.am.term, exp.am);
      assert.ok(found!.sourceReference.length > 0);
    }
  });

  await runCheck('2. Proclamations, Court Procedures, and Rights categories exist and filter accurately', async () => {
    const domainIds = GLOSSARY_DOMAINS.map((d) => d.id);
    assert.ok(domainIds.includes('proclamations'));
    assert.ok(domainIds.includes('court_procedures'));
    assert.ok(domainIds.includes('rights'));
    assert.ok(domainIds.includes('civil_procedure'), 'Existing civil_procedure domain must remain intact');

    const procRes = await searchGlossaryEntries(null, { domain: 'proclamations', pageSize: 50 });
    assert.ok(procRes.items.some((r) => r.entry.termId === 'term_proclamation'));
    assert.ok(procRes.items.some((r) => r.entry.termId === 'term_article'));

    const courtProcRes = await searchGlossaryEntries(null, { domain: 'court_procedures', pageSize: 50 });
    assert.ok(courtProcRes.items.some((r) => r.entry.termId === 'term_court'));
    assert.ok(courtProcRes.items.some((r) => r.entry.termId === 'term_defendant'));
    assert.ok(courtProcRes.items.some((r) => r.entry.termId === 'term_plaintiff'));

    const rightsRes = await searchGlossaryEntries(null, { domain: 'rights', pageSize: 50 });
    assert.ok(rightsRes.items.length >= 5, 'Should include foundational Rights entries');
    assert.ok(rightsRes.items.some((r) => r.entry.termId === 'term_human_rights'));
    assert.ok(rightsRes.items.some((r) => r.entry.termId === 'term_right_to_fair_trial'));
  });

  await runCheck('3. Live HTTP /api/legal/glossary search works across OM/AM/EN and Proclamations/Court Procedures/Rights', async () => {
    const app = express();
    app.use('/api/legal', legalAnswerRoute);
    const server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    try {
      const defSearch = await requestJson(server, '/api/legal/glossary?q=Himatamaa');
      assert.equal(defSearch.status, 200);
      assert.equal(defSearch.json?.items?.[0]?.entry?.terms?.en?.preferred, 'Defendant');
      assert.equal(defSearch.json?.items?.[0]?.entry?.terms?.am?.preferred, 'ተከሳሽ');

      const rightsFilter = await requestJson(server, '/api/legal/glossary?domain=rights');
      assert.equal(rightsFilter.status, 200);
      assert.ok((rightsFilter.json?.items || []).length >= 5);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  await runCheck('4. Foundational glossary reference block is embedded into AI prompt builders and server routes', () => {
    const block = buildFoundationalGlossaryPromptBlock({ queryText: 'Defendant appeals a Proclamation Article' });
    assert.ok(block.includes('[Proclamations]'));
    assert.ok(block.includes('[Court Procedures]'));
    assert.ok(block.includes('[Rights]'));
    assert.ok(block.includes('Labsii'));
    assert.ok(block.includes('Keewwata'));
    assert.ok(block.includes('Himatamaa'));

    const termPrompt = getAiTerminologyConsistencyPrompt('om');
    assert.ok(termPrompt.includes('OFFICIAL ETHIOPIAN TRILINGUAL LEGAL TERMINOLOGY REFERENCE BASE'));

    const { systemPrompt } = buildLegalPromptMessages({
      language: 'om',
      jurisdiction: 'both',
      facts: 'Himatamaan Keewwata 234 jalatti deebii kenne.',
      sources: [],
    });
    assert.ok(systemPrompt.includes('OFFICIAL ETHIOPIAN TRILINGUAL LEGAL TERMINOLOGY REFERENCE BASE'));

    const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
    assert.ok(serverSrc.includes('buildFoundationalGlossaryPromptBlock'));
    assert.ok(serverSrc.includes('extractTrilingualSeparatedVersions'));
  });

  await runCheck('5. Trilingual parser extracts OM, AM, and EN from both divider and social formats', () => {
    const standardCombined = [
      '━━━━━━━━━━ AFAN OROMOO ━━━━━━━━━━',
      'Labsiin 1156/2019 Keewwata 27 mirga hojjetaa ibsa.',
      '━━━━━━━━━━ አማርኛ ━━━━━━━━━━',
      'አዋጅ ቁጥር 1156/2011 አንቀጽ 27 የሠራተኛ መብትን ይገልጻል።',
      '━━━━━━━━━━ ENGLISH ━━━━━━━━━━',
      'Proclamation No. 1156/2019 Article 27 governs summary dismissal.',
    ].join('\n');

    const split1 = extractTrilingualSeparatedVersions(standardCombined);
    assert.ok(split1.om?.includes('Labsiin 1156/2019'));
    assert.ok(split1.am?.includes('አዋጅ ቁጥር 1156/2011'));
    assert.ok(split1.en?.includes('Proclamation No. 1156/2019'));
    assert.equal(hasMultipleLanguageVersions(split1, ['om', 'am', 'en']), true);

    const fbCombined = [
      '⚖️ MATA-DUREE: Mirga Himatamaa',
      'Ibsa seeraa Afaan Oromootiin.',
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      '⚖️ ርዕስ: የተከሳሽ መብት',
      'በአማርኛ የቀረበ ማብራሪያ።',
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      '⚖️ TITLE: Rights of the Defendant',
      'Detailed legal explanation in English.',
    ].join('\n');

    const split2 = extractTrilingualSeparatedVersions(fbCombined);
    assert.ok(split2.om?.includes('MATA-DUREE'));
    assert.ok(split2.am?.includes('ርዕስ'));
    assert.ok(split2.en?.includes('TITLE: Rights of the Defendant'));

    assert.deepEqual(normalizeSelectedOutputLanguages('all'), {
      languages: ['om', 'am', 'en'],
      mode: 'all_3',
    });
  });

  await runCheck('6. Interaction history saves inputLanguage, selectedOutputLanguages, All-3 separated versions, and obeys sign-out lock', () => {
    releaseSignOutLock();
    clearInteractionHistory();

    const allThreeEntry = recordInteractionHistory({
      module: 'explain_law',
      title: 'Defendant Right to Fair Trial',
      prompt: 'What rights does a defendant have under Article 20 of the FDRE Constitution?',
      inputLanguage: 'en',
      selectedOutputLanguages: 'all',
      outputSelectionMode: 'all_3',
      content: [
        '━━━━━━━━━━ AFAN OROMOO ━━━━━━━━━━',
        'Himatamaan mirga dhaddacha haqa qabeessaa qaba.',
        '━━━━━━━━━━ አማርኛ ━━━━━━━━━━',
        'ተከሳሽ ፍትሐዊ የፍርድ ሂደት የማግኘት መብት አለው።',
        '━━━━━━━━━━ ENGLISH ━━━━━━━━━━',
        'The defendant has the constitutional right to a fair and public trial.',
      ].join('\n'),
    });

    assert.ok(allThreeEntry);
    assert.equal(allThreeEntry!.inputLanguage, 'en');
    assert.deepEqual(allThreeEntry!.selectedOutputLanguages, ['om', 'am', 'en']);
    assert.equal(allThreeEntry!.outputSelectionMode, 'all_3');
    assert.ok(allThreeEntry!.separatedVersions?.om?.includes('Himatamaan'));
    assert.ok(allThreeEntry!.separatedVersions?.am?.includes('ተከሳሽ'));
    assert.ok(allThreeEntry!.separatedVersions?.en?.includes('defendant'));

    const singleEntry = recordInteractionHistory({
      module: 'translate',
      title: 'OM → AM Translation',
      prompt: 'Labsiin kun mirga hojjettootaa eega.',
      inputLanguage: 'om',
      selectedOutputLanguages: ['am'],
      content: 'ይህ አዋጅ የሠራተኞችን መብት ይጠብቃል።',
    });
    assert.ok(singleEntry);
    assert.equal(singleEntry!.inputLanguage, 'om');
    assert.deepEqual(singleEntry!.selectedOutputLanguages, ['am']);
    assert.equal(singleEntry!.outputSelectionMode, 'single');

    const stored = getInteractionHistory();
    assert.equal(stored.length, 2);

    // Delete works
    deleteInteractionHistoryEntry(singleEntry!.id);
    assert.equal(getInteractionHistory().length, 1);

    // Sign-out write lock prevents mutations
    acquireSignOutLock('user_glossary_history_test', 'test_corr_1');
    const blocked = recordInteractionHistory({
      module: 'create',
      title: 'Blocked',
      prompt: 'Should be blocked during sign-out',
      selectedOutputLanguages: ['om'],
      content: 'Blocked content',
    });
    assert.equal(blocked, null);
    releaseSignOutLock('test_corr_1');
    clearInteractionHistory();
  });

  await runCheck('7. UI & API wiring invariants hold (Glossary pills, All 3 selector, SettingsView strictness, MyContentView tabbed/collapsible view)', () => {
    const glossaryView = fs.readFileSync(path.resolve(process.cwd(), 'src/views/GlossaryView.tsx'), 'utf8');
    const selector = fs.readFileSync(path.resolve(process.cwd(), 'src/components/AiOutputLanguageSelector.tsx'), 'utf8');
    const settingsView = fs.readFileSync(path.resolve(process.cwd(), 'src/views/SettingsView.tsx'), 'utf8');
    const apiSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/services/api.ts'), 'utf8');
    const streamSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/services/legalStreamClient.ts'), 'utf8');
    const trilingualView = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TrilingualLanguageContentView.tsx'), 'utf8');
    const myContentView = fs.readFileSync(path.resolve(process.cwd(), 'src/views/MyContentView.tsx'), 'utf8');
    const signOutSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/services/signOutSafetyService.ts'), 'utf8');

    assert.ok(glossaryView.includes('glossary-category-pills'));
    assert.ok(glossaryView.includes("['proclamations', 'court_procedures', 'rights'"));
    assert.ok(selector.includes('ai-output-lang-option-all3'));
    assert.equal(settingsView.includes('allowAllThree'), false, 'SettingsView must remain strictly 3 single-language options');
    assert.ok(apiSrc.includes('delete payload.outputLanguage'));
    assert.ok(streamSrc.includes('delete requestBody.outputLanguage'));
    assert.ok(trilingualView.includes('trilingual-mode-tabs'));
    assert.ok(trilingualView.includes('trilingual-mode-collapsible'));
    assert.ok(myContentView.includes('my-content-subtab-history'));
    assert.ok(myContentView.includes('TrilingualLanguageContentView'));
    assert.ok(signOutSrc.includes('seera_ai_interaction_history'));
  });

  console.log(`\nFoundational Glossary & History Verification: ${passed}/${passed + failed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal test failure:', err);
  process.exit(1);
});
