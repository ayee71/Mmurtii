import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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

runTest('1. Telegram Legal Q&A prevents 22000ms timeout lockup with perAttemptTimeoutMs and non-search RAG', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
  assert.ok(src.includes('perAttemptTimeoutMs?: number'), 'GenerateFallbackOptions must support perAttemptTimeoutMs');
  assert.ok(src.includes('enableGoogleSearch: false'), 'Telegram Legal Q&A must skip redundant Google Search grounding');
  assert.ok(src.includes('perAttemptTimeoutMs: 14000'), 'Telegram Legal Q&A must cap primary attempt so fast fallback runs');
  assert.ok(src.includes('AI_GENERATION_TIMEOUT_MS = 35000'), 'Telegram Q&A budget should allow primary + fast fallback');
});

runTest('2. OpenAI/ChatGPT routes attach authoritative RAG grounding, timeouts, and dynamic OPENAI_MODEL', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
  assert.ok(serverSrc.includes('function getConfiguredOpenAiModel()'), 'Missing dynamic OPENAI_MODEL helper');
  assert.ok(serverSrc.includes('openAiRagGrounding = retrieveAuthoritativeLegalGrounding'), 'OpenAI analyze routes must retrieve legal grounding');

  const wfSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/server/legal/seeraAiWorkflowService.ts'),
    'utf8',
  );
  assert.ok(wfSrc.includes("const openaiModel = (process.env.OPENAI_MODEL || '').trim() || 'gpt-4o';"));
  assert.ok(wfSrc.includes("if (!text) {\n      throw new Error('OpenAI returned an empty response.');"));
  assert.ok(wfSrc.includes("oaRes.status === 'fulfilled' && gemRes.status === 'rejected'"));
});

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
