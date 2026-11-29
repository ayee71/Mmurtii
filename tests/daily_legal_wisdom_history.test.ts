import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAX_WISDOM_HISTORY,
  appendWisdomToHistory,
  getWisdomKey,
  type LegalWisdom,
} from '../src/components/DailyLegalWisdomCard';

function makeSampleWisdom(idx: number): LegalWisdom {
  return {
    topicOm: `Mata Duree ${idx}`,
    topicAm: `ርዕስ ${idx}`,
    topicEn: `Topic ${idx}`,
    proverbOm: `Mamassa seeraa lakk ${idx}`,
    proverbAm: `የሕግ ምሳሌ ቁጥር ${idx}`,
    proverbEn: `Legal proverb number ${idx}`,
    explanationOm: `Ibsa ${idx}`,
    explanationAm: `ማብራሪያ ${idx}`,
    explanationEn: `Explanation ${idx}`,
    sourceCitation: `FDRE Constitution Art. ${idx}`,
    category: 'Rule of Law',
  };
}

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

runTest('1. MAX_WISDOM_HISTORY is 5 and appendWisdomToHistory caps history at 5 items', () => {
  assert.equal(MAX_WISDOM_HISTORY, 5);
  let history: LegalWisdom[] = [];
  let index = 0;

  for (let i = 1; i <= 7; i++) {
    const res = appendWisdomToHistory(history, makeSampleWisdom(i));
    history = res.nextHistory;
    index = res.nextIndex;
  }

  assert.equal(history.length, 5);
  assert.equal(index, 4);
  assert.equal(history[0].topicEn, 'Topic 3');
  assert.equal(history[4].topicEn, 'Topic 7');
});

runTest('2. appendWisdomToHistory deduplicates identical proverbs and selects existing index', () => {
  const item1 = makeSampleWisdom(1);
  const item2 = makeSampleWisdom(2);
  const item3 = makeSampleWisdom(3);

  let state = appendWisdomToHistory([], item1);
  state = appendWisdomToHistory(state.nextHistory, item2);
  state = appendWisdomToHistory(state.nextHistory, item3);
  assert.equal(state.nextHistory.length, 3);
  assert.equal(state.nextIndex, 2);

  // Re-adding item2 should jump index back to 1 without duplicating
  const duplicateRes = appendWisdomToHistory(state.nextHistory, item2);
  assert.equal(duplicateRes.nextHistory.length, 3);
  assert.equal(duplicateRes.nextIndex, 1);
  assert.equal(getWisdomKey(duplicateRes.nextHistory[duplicateRes.nextIndex]), getWisdomKey(item2));
});

runTest('3. .legal-wisdom-card includes Loading..., fade-in, refresh, and back/forward history controls', () => {
  const cardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/DailyLegalWisdomCard.tsx'),
    'utf8',
  );
  assert.ok(cardSrc.includes('legal-wisdom-card'), 'Card must expose .legal-wisdom-card class');
  assert.ok(cardSrc.includes('fade-in'), 'Card must include fade-in animation');
  assert.ok(cardSrc.includes('Loading...'), 'Card must render explicit Loading... state');
  assert.ok(cardSrc.includes('Previous proverb'), 'Card must include back navigation control');
  assert.ok(cardSrc.includes('Next proverb'), 'Card must include forward navigation control');
  assert.ok(cardSrc.includes('refresh-wisdom-btn'), 'Card must expose refresh button');
});

runTest('4. HomeView uses valid telegramArchive route and passes exclude proverbs + onAskAi', () => {
  const homeSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/HomeView.tsx'),
    'utf8',
  );
  assert.equal(
    homeSrc.includes("onNavigate('social')"),
    false,
    'Broken social tab navigation must not remain in HomeView',
  );
  assert.ok(homeSrc.includes("onNavigate('telegramArchive')"));
  assert.ok(homeSrc.includes("params.set('exclude'"));
  assert.ok(homeSrc.includes('onAskAi='));
  assert.ok(homeSrc.includes('handleSubmitQuickLegalQuery'));
});

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
