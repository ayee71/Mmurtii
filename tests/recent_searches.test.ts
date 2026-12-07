import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Mock browser globals before importing storage service
const store = new Map<string, string>();
const sessionMap = new Map<string, string>();
const dispatchedEvents: string[] = [];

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
  dispatchEvent: (ev: { type?: string }) => {
    if (ev?.type) dispatchedEvents.push(ev.type);
    return true;
  },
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
  const storage = await import('../src/services/storage');

  await runTest('1. Saves and retrieves legal inquiries and documents in localStorage', () => {
    store.clear();
    dispatchedEvents.length = 0;
    store.set('seera_current_user_id', 'test_user_1');

    storage.saveRecentSearch('Labor Proclamation 1156/2019', 'legislation', {
      resultCount: 4,
      itemType: 'inquiry',
      tab: 'legislation',
    });

    storage.saveRecentSearch('248/2015', 'documents', {
      itemType: 'document',
      documentId: 'oromia_proc_248_2015',
      title: 'Oromia Rural Land Proclamation 248/2015',
      sourceType: 'proclamation',
      jurisdiction: 'oromia',
      tab: 'legislation',
    });

    const all = storage.getRecentSearches();
    assert.equal(all.length, 2);
    assert.equal(all[0].itemType, 'document');
    assert.equal(all[0].documentId, 'oromia_proc_248_2015');
    assert.equal(all[0].title, 'Oromia Rural Land Proclamation 248/2015');
    assert.equal(all[1].itemType, 'inquiry');
    assert.equal(all[1].query, 'Labor Proclamation 1156/2019');
    assert.equal(all[1].resultCount, 4);
    assert.ok(
      dispatchedEvents.includes(storage.RECENT_SEARCHES_UPDATED_EVENT),
      'Expected RECENT_SEARCHES_UPDATED_EVENT to be dispatched'
    );
  });

  await runTest('2. Deduplicates repeated inquiries and documents and promotes latest to top', () => {
    store.clear();
    store.set('seera_current_user_id', 'test_user_2');

    storage.saveRecentSearch('Contract termination', 'explain_law');
    storage.saveRecentSearch('Land expropriation', 'legislation');
    storage.saveRecentSearch('contract termination', 'explain_law');

    const explainList = storage.getRecentSearches('explain_law');
    assert.equal(explainList.length, 1);
    assert.equal(explainList[0].query, 'contract termination');

    storage.saveRecentSearch('248/2015', 'documents', {
      itemType: 'document',
      documentId: 'doc_123',
      title: 'Doc 123',
    });
    storage.saveRecentSearch('Other query', 'documents', { itemType: 'inquiry' });
    storage.saveRecentSearch('248/2015', 'documents', {
      itemType: 'document',
      documentId: 'doc_123',
      title: 'Doc 123 Updated',
    });

    const docEntries = storage.getRecentSearches('documents');
    assert.equal(docEntries.length, 2);
    assert.equal(docEntries[0].documentId, 'doc_123');
    assert.equal(docEntries[0].title, 'Doc 123 Updated');
  });

  await runTest('3. Supports single-category, multi-category filtering, delete, and selective clear', () => {
    store.clear();
    store.set('seera_current_user_id', 'test_user_3');

    storage.saveRecentSearch('Cassation 198742', 'cassation');
    storage.saveRecentSearch('Civil Code 1731', 'legislation');
    storage.saveRecentSearch('Habeas Corpus', 'glossary');
    storage.saveRecentSearch('My Memo', 'documents', {
      itemType: 'document',
      documentId: 'memo_1',
      title: 'My Memo',
    });

    const combined = storage.getRecentSearches(['legislation', 'documents']);
    assert.equal(combined.length, 2);

    const glossaryOnly = storage.getRecentSearches('glossary');
    assert.equal(glossaryOnly.length, 1);

    storage.deleteRecentSearch(glossaryOnly[0].id);
    assert.equal(storage.getRecentSearches('glossary').length, 0);

    storage.clearRecentSearches(['legislation', 'documents']);
    const remaining = storage.getRecentSearches();
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].category, 'cassation');

    storage.clearRecentSearches();
    assert.equal(storage.getRecentSearches().length, 0);
  });

  await runTest('4. Caps stored history at 30 items and isolates storage per user', () => {
    store.clear();
    store.set('seera_current_user_id', 'user_a');
    for (let i = 1; i <= 35; i++) {
      storage.saveRecentSearch(`Query number ${i}`, 'general');
    }
    assert.equal(storage.getRecentSearches().length, 30);

    store.set('seera_current_user_id', 'user_b');
    assert.equal(storage.getRecentSearches().length, 0);
    storage.saveRecentSearch('User B inquiry', 'explain_law');
    assert.equal(storage.getRecentSearches().length, 1);

    store.set('seera_current_user_id', 'user_a');
    assert.equal(storage.getRecentSearches().length, 30);
  });

  await runTest('5. Search panels integrate RecentSearches and remove hardcoded placeholder text', () => {
    const advSearch = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/AdvancedLegalSearch.tsx'),
      'utf8'
    );
    assert.ok(
      !advSearch.includes('Recent: Constitutional Law, Land Rights...'),
      'Hardcoded fake recent placeholder must be removed from AdvancedLegalSearch'
    );
    assert.ok(advSearch.includes('<RecentSearches'), 'AdvancedLegalSearch must render RecentSearches');
    assert.ok(advSearch.includes('saveRecentSearch('), 'AdvancedLegalSearch must persist searches to localStorage');

    const recentComp = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/RecentSearches.tsx'),
      'utf8'
    );
    assert.ok(!recentComp.includes('window.confirm'), 'RecentSearches must not rely on window.confirm');
    assert.ok(
      recentComp.includes('RECENT_SEARCHES_UPDATED_EVENT'),
      'RecentSearches must subscribe to live recent search updates'
    );

    const panels = [
      'src/views/LegislationRepositoryView.tsx',
      'src/views/LibraryView.tsx',
      'src/views/HomeView.tsx',
      'src/views/MyContentView.tsx',
      'src/views/PermanentDocumentManagementView.tsx',
      'src/components/TelegramArchiveSearch.tsx',
      'src/components/VectorSearchUI.tsx',
      'src/components/LegalCitationFinder.tsx',
    ];
    for (const relPath of panels) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      assert.ok(content.includes('<RecentSearches'), `${relPath} must render RecentSearches`);
      assert.ok(content.includes('saveRecentSearch('), `${relPath} must save recent searches/documents`);
    }

    const palette = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/GlobalCommandPalette.tsx'),
      'utf8'
    );
    assert.ok(palette.includes('getRecentSearches'), 'GlobalCommandPalette must load recent searches');
  });

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
