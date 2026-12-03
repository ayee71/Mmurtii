import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fetchLiveAmendmentGrounding } from '../src/server/legal/liveAmendmentGrounding';
import { searchLegalSources } from '../src/server/legal/legalSearch';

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
  await runTest('1. AdvancedLegalSearch UI includes accessible Live Grounding toggle and amendment result panel', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/AdvancedLegalSearch.tsx'),
      'utf8'
    );
    assert.ok(src.includes('data-testid="live-grounding-toggle"'), 'Missing live grounding toggle test id');
    assert.ok(src.includes('role="switch"'), 'Missing switch role on Live Grounding toggle');
    assert.ok(src.includes('aria-checked={liveGrounding}'), 'Missing aria-checked binding');
    assert.ok(src.includes('aria-label="Live Grounding"'), 'Missing aria-label="Live Grounding"');
    assert.ok(src.includes('liveGrounding: forceLiveGrounding'), 'Missing liveGrounding payload field');
    assert.ok(src.includes('data-testid="live-grounding-panel"'), 'Missing live grounding summary/sources panel');
    assert.ok(src.includes('data-testid="live-grounding-error"'), 'Missing honest live grounding error banner');
  });

  await runTest('2. LegislationRepositoryView provides quick access to Live Grounding search', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/views/LegislationRepositoryView.tsx'),
      'utf8'
    );
    assert.ok(src.includes('initialLiveGrounding={liveGroundingDefault}'), 'Missing initialLiveGrounding prop bridge');
    assert.ok(src.includes('setLiveGroundingDefault(true)'), 'Missing Live Grounding quick button handler');
  });

  await runTest('3. Shared client & server types define Live Grounding request and response fields', () => {
    const clientTypes = fs.readFileSync(
      path.resolve(process.cwd(), 'src/types/legalAnswer.ts'),
      'utf8'
    );
    const serverTypes = fs.readFileSync(
      path.resolve(process.cwd(), 'src/server/legal/legalTypes.ts'),
      'utf8'
    );
    for (const content of [clientTypes, serverTypes]) {
      assert.ok(content.includes('liveGrounding?: boolean;'), 'Missing liveGrounding request field');
      assert.ok(content.includes('liveGroundingUsed?: boolean;'), 'Missing liveGroundingUsed response field');
      assert.ok(content.includes('liveGroundingSources?: LiveGroundingWebSource[];'), 'Missing liveGroundingSources field');
      assert.ok(content.includes('liveSearchQueries?: string[];'), 'Missing liveSearchQueries field');
      assert.ok(content.includes('isLiveGrounded?: boolean;'), 'Missing isLiveGrounded result field');
    }
  });

  await runTest('4. legalSearch bypasses stale cache when liveGrounding is true and route invokes Google Search Grounding', () => {
    const searchSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/server/legal/legalSearch.ts'),
      'utf8'
    );
    const routeSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/server/legal/legalAnswerRoute.ts'),
      'utf8'
    );
    const groundingSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/server/legal/liveAmendmentGrounding.ts'),
      'utf8'
    );

    assert.ok(searchSrc.includes('lg: Boolean(request.liveGrounding)'), 'Cache key must distinguish liveGrounding');
    assert.ok(searchSrc.includes('if (!request.liveGrounding)'), 'Must bypass queryCache when liveGrounding is true');
    assert.ok(routeSrc.includes('fetchLiveAmendmentGrounding'), 'Search route must invoke fetchLiveAmendmentGrounding');
    assert.ok(groundingSrc.includes('tools: [{ googleSearch: {} }]'), 'Grounding helper must enable googleSearch tool');
    assert.ok(groundingSrc.includes('"User-Agent": "aistudio-build"'), 'Grounding helper must include User-Agent header');
    assert.ok(!groundingSrc.includes('gemini-1.5') && !groundingSrc.includes('gemini-2.0'), 'Must not use deprecated models');
  });

  await runTest('5. fetchLiveAmendmentGrounding fails honestly without fabricating results if GEMINI_API_KEY is missing', async () => {
    const origGemini = process.env.GEMINI_API_KEY;
    const origApi = process.env.API_KEY;
    try {
      delete process.env.GEMINI_API_KEY;
      delete process.env.API_KEY;
      const result = await fetchLiveAmendmentGrounding({
        query: 'Labor Proclamation 1156/2019 amendment',
        liveGrounding: true,
      });
      assert.equal(result.used, false);
      assert.equal(result.results.length, 0);
      assert.ok(result.error && result.error.includes('GEMINI_API_KEY'), 'Expected honest missing key error');
    } finally {
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
      if (origApi !== undefined) process.env.API_KEY = origApi;
    }
  });

  await runTest('6. searchLegalSources with liveGrounding: true executes cleanly against local corpus', async () => {
    const res = await searchLegalSources(null, {
      query: '1156/2019',
      liveGrounding: true,
      maxResults: 5,
    });
    assert.equal(res.ok, true);
    assert.ok(Array.isArray(res.results));
  });

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
