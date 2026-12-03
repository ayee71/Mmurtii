import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAX_WISDOM_HISTORY,
  appendWisdomToHistory,
  buildLegalWisdomDeepLink,
  buildLegalWisdomTelegramShareUrl,
  decodeLegalWisdomFromUrl,
  formatLegalWisdomForClipboard,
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
  assert.ok(cardSrc.includes('wisdom-prev-btn'), 'Card must expose Previous chevron testid');
  assert.ok(cardSrc.includes('wisdom-next-btn'), 'Card must expose Next chevron testid');
  assert.ok(cardSrc.includes('ChevronLeft') && cardSrc.includes('ChevronRight'), 'Card must use ChevronLeft and ChevronRight icons');
  assert.ok(cardSrc.includes('refresh-wisdom-btn'), 'Card must expose refresh button');
  assert.ok(cardSrc.includes('wisdom-refresh-icon-btn'), 'Card must expose small refresh icon button');
  assert.ok(cardSrc.includes('aria-label="Refresh legal proverb"'), 'Refresh icon button must have accessible label');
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
  assert.ok(homeSrc.includes('decodeLegalWisdomFromUrl'));
});

runTest('5. Share button opens a Telegram deep link for the current legal proverb and round-trips trilingual text', () => {
  const sample: LegalWisdom = {
    topicOm: 'Ol\'aantummaa Seeraa',
    topicAm: 'የሕግ የበላይነት',
    topicEn: 'Rule of Law',
    proverbOm: 'Seerri nama hundaaf walqixa.',
    proverbAm: 'ሕግ በሁሉም ሰው ላይ እኩል ነው።',
    proverbEn: 'The law stands equally for every citizen.',
    explanationOm: 'Keewwata 25 Heera Mootummaa RFDI jalatti qixxummaan mirkanaa\'eera.',
    explanationAm: 'በኢፌዴሪ ሕገ መንግሥት አንቀጽ 25 መሠረት ሁሉም ሰው በሕግ ፊት እኩል ነው።',
    explanationEn: 'Article 25 of the FDRE Constitution guarantees equality before the law.',
    sourceCitation: 'FDRE Constitution Art. 25',
    category: 'Constitutional Law',
  };

  const deepLink = buildLegalWisdomDeepLink(sample, 'om');
  const parsedDeepLink = new URL(deepLink);
  assert.equal(parsedDeepLink.searchParams.get('tab'), 'home');
  assert.equal(parsedDeepLink.searchParams.get('lang'), 'om');
  assert.ok(parsedDeepLink.searchParams.get('wisdom'));

  const decoded = decodeLegalWisdomFromUrl(parsedDeepLink.search);
  assert.ok(decoded, 'Encoded wisdom deep link should decode cleanly');
  assert.equal(decoded!.proverbOm, sample.proverbOm);
  assert.equal(decoded!.proverbAm, sample.proverbAm);
  assert.equal(decoded!.proverbEn, sample.proverbEn);
  assert.equal(decoded!.sourceCitation, sample.sourceCitation);

  const telegramUrl = buildLegalWisdomTelegramShareUrl(sample, 'am');
  const parsedTg = new URL(telegramUrl);
  assert.equal(parsedTg.origin + parsedTg.pathname, 'https://t.me/share/url');
  assert.ok(parsedTg.searchParams.get('url')?.includes('wisdom='));
  assert.ok(parsedTg.searchParams.get('text')?.includes(sample.proverbAm));
  assert.ok(parsedTg.searchParams.get('text')?.includes(sample.sourceCitation));

  const cardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/DailyLegalWisdomCard.tsx'),
    'utf8',
  );
  const shareUrlSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/shareUrl.ts'),
    'utf8',
  );
  assert.ok(cardSrc.includes('wisdom-telegram-share-btn'));
  assert.ok(cardSrc.includes('buildLegalWisdomTelegramShareUrl'));
  assert.ok(cardSrc.includes('data-wisdom-deep-link'));
  assert.ok(cardSrc.includes('wisdom-share-toast'));
  assert.ok(cardSrc.includes('Telegram Deep Link generated'));
  assert.ok(cardSrc.includes('Share2'));
  assert.ok(shareUrlSrc.includes("currentSearch.get('wisdom')"));
});

runTest('6. Copy Proverb formats Proverb + Explanation + Source in trilingual and single modes', () => {
  const sample = makeSampleWisdom(4);
  const trilingualText = formatLegalWisdomForClipboard(sample, 'om', 'trilingual');
  assert.ok(trilingualText.includes(sample.proverbOm));
  assert.ok(trilingualText.includes(sample.explanationOm));
  assert.ok(trilingualText.includes(sample.proverbAm));
  assert.ok(trilingualText.includes(sample.explanationAm));
  assert.ok(trilingualText.includes(sample.proverbEn));
  assert.ok(trilingualText.includes(sample.explanationEn));
  assert.ok(trilingualText.includes(sample.sourceCitation));

  const singleEn = formatLegalWisdomForClipboard(sample, 'en', 'current');
  assert.ok(singleEn.includes(sample.proverbEn));
  assert.ok(singleEn.includes(sample.explanationEn));
  assert.ok(singleEn.includes(sample.sourceCitation));

  const cardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/DailyLegalWisdomCard.tsx'),
    'utf8',
  );
  assert.ok(cardSrc.includes('copy-proverb-btn'));
  assert.ok(cardSrc.includes('Copy Proverb'));
  assert.ok(cardSrc.includes('formatLegalWisdomForClipboard'));
});

runTest('7. Live Grounding toggle wires Google Search Grounding to .legal-wisdom-card and /api/legal-wisdom', () => {
  const cardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/DailyLegalWisdomCard.tsx'),
    'utf8',
  );
  const homeSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/HomeView.tsx'),
    'utf8',
  );
  const serverSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server-app.ts'),
    'utf8',
  );

  assert.ok(cardSrc.includes('wisdom-live-grounding-toggle'));
  assert.ok(cardSrc.includes('Live Grounding'));
  assert.ok(cardSrc.includes('role="switch"'));
  assert.ok(homeSrc.includes("params.set('liveGrounding', 'true')"));
  assert.ok(homeSrc.includes("params.set('focusProverb'"));
  assert.ok(serverSrc.includes('tools: [{ googleSearch: {} }]'));
  assert.ok(serverSrc.includes('liveGroundingSources'));

  // Grounded update of an existing proverb should update in-place inside 5-item history
  const base = makeSampleWisdom(1);
  const grounded: LegalWisdom = {
    ...base,
    explanationEn: 'Updated with 2026 Federal Supreme Court / ENA official context.',
    liveGroundingUsed: true,
    liveGroundingSources: [{ title: 'ENA Official News', url: 'https://www.ena.et' }],
  };
  const step1 = appendWisdomToHistory([], base);
  const step2 = appendWisdomToHistory(step1.nextHistory, grounded);
  assert.equal(step2.nextHistory.length, 1);
  assert.equal(step2.nextIndex, 0);
  assert.equal(step2.nextHistory[0].liveGroundingUsed, true);
  assert.equal(step2.nextHistory[0].liveGroundingSources?.[0]?.url, 'https://www.ena.et');
});

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
