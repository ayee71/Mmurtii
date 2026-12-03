import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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

await runTest('1. Telegram Legal Q&A prevents 22000ms timeout lockup with perAttemptTimeoutMs and non-search RAG', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
  assert.ok(src.includes('perAttemptTimeoutMs?: number'), 'GenerateFallbackOptions must support perAttemptTimeoutMs');
  assert.ok(src.includes('enableGoogleSearch: false'), 'Telegram Legal Q&A must skip redundant Google Search grounding');
  assert.ok(src.includes('perAttemptTimeoutMs: 14000'), 'Telegram Legal Q&A must cap primary attempt so fast fallback runs');
  assert.ok(src.includes('AI_GENERATION_TIMEOUT_MS = 35000'), 'Telegram Q&A budget should allow primary + fast fallback');
});

await runTest('2. OpenAI/ChatGPT routes attach authoritative RAG grounding, timeouts, and dynamic OPENAI_MODEL', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
  assert.ok(serverSrc.includes('function getConfiguredOpenAiModel()'), 'Missing dynamic OPENAI_MODEL helper');
  assert.ok(serverSrc.includes('openAiRagGrounding = retrieveAuthoritativeLegalGrounding'), 'OpenAI analyze routes must retrieve legal grounding');
  assert.ok(serverSrc.includes('sanitizeOpenAiApiKey'), 'server-app.ts must use shared sanitizeOpenAiApiKey helper');
  assert.ok(serverSrc.includes('probeWorkflowEngineStatus'), 'server-app.ts must support live OpenAI workflow status probing');

  const wfSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/server/legal/seeraAiWorkflowService.ts'),
    'utf8',
  );
  assert.ok(wfSrc.includes("const configuredOpenAiModel = (process.env.OPENAI_MODEL || '').trim() || 'gpt-4o';"));
  assert.ok(wfSrc.includes("if (!text) {") && wfSrc.includes("throw new Error('OpenAI returned an empty response.');"));
  assert.ok(wfSrc.includes("oaRes.status === 'fulfilled' && gemRes.status === 'rejected'"));
  assert.ok(wfSrc.includes('CASSATION_VOL_1_TO_25_DATA'), 'Workflow service must search Vol 1-25 Cassation data');
  assert.ok(wfSrc.includes('NO_VERIFIED_SOURCES_RETRIEVED'), 'Workflow service must enforce missing-source anti-fabrication directive');
  assert.ok(serverSrc.includes('supportsOpenAiTemperature'), 'server-app.ts must check reasoning model temperature compatibility');
  assert.ok(serverSrc.includes('canTryOpenAi'), 'Legal stream must support gated OpenAI fallback when Gemini fails');
});

await runTest('3. OpenAI temperature compatibility & billing/quota error detection work accurately', async () => {
  const {
    supportsOpenAiTemperature,
    isOpenAiBillingOrQuotaError,
    formatOpenAiLocalizedError,
  } = await import('../src/server/legal/seeraAiWorkflowService');

  assert.equal(supportsOpenAiTemperature('gpt-4o'), true);
  assert.equal(supportsOpenAiTemperature('gpt-4.1'), true);
  assert.equal(supportsOpenAiTemperature('gpt-5'), false);
  assert.equal(supportsOpenAiTemperature('o3-mini'), false);
  assert.equal(supportsOpenAiTemperature('o4-mini'), false);

  const billingErr = new Error('429 You have no credits remaining. Add credits at billing');
  assert.equal(isOpenAiBillingOrQuotaError(billingErr), true);
  assert.equal(isOpenAiBillingOrQuotaError(new Error('network timeout')), false);

  assert.ok(formatOpenAiLocalizedError(billingErr, 'om').includes('OpenAI (ChatGPT)'));
  assert.ok(formatOpenAiLocalizedError(billingErr, 'am').includes('OpenAI'));
  assert.ok(formatOpenAiLocalizedError(billingErr, 'en').includes('429 Quota'));

  const leakedKeyErr = new Error('Auth failed with sk-abc1234567890xyz');
  const safeMsg = formatOpenAiLocalizedError(leakedKeyErr, 'en');
  assert.ok(!safeMsg.includes('sk-abc1234567890xyz'), 'API keys must never leak in formatted error messages');
  assert.ok(safeMsg.includes('[REDACTED_KEY]'));
});

await runTest('4. DocumentAnalysisView, ExplainLawView, and XiinxalaGalmeeView gate OpenAI controls behind live readiness', () => {
  const docSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/DocumentAnalysisView.tsx'),
    'utf8',
  );
  assert.ok(docSrc.includes('isOpenAiReady'), 'DocumentAnalysisView must gate ChatGPT toggle & modal behind isOpenAiReady');
  assert.ok(docSrc.includes("modelProvider: aiModelProvider === 'openai' ? 'openai' : 'gemini'"), 'DocumentAnalysisView must pass modelProvider to API');
  assert.ok(docSrc.includes('getSeeraAIWorkflowStatus({ live: true'), 'DocumentAnalysisView must check live OpenAI readiness on mount');

  const expSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/ExplainLawView.tsx'),
    'utf8',
  );
  assert.ok(expSrc.includes('isOpenAiReady'), 'ExplainLawView must gate Split-Screen button behind isOpenAiReady');
  assert.ok(expSrc.includes("outputSelectionMode === 'all_3'"), 'ExplainLawView split-screen must pass all_3 mode');
  assert.ok(expSrc.includes('isWorkflowNotice(splitResults.openai)'), 'ExplainLawView must detect and warn on [OpenAI Notice]');

  const apiSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/api.ts'),
    'utf8',
  );
  assert.ok(apiSrc.includes('data?.error ||'), 'safeParseResponse must preserve detailed server 429 error messages');
});

await runTest('5. sanitizeOpenAiApiKey strips surrounding quotes/whitespace and recordOpenAiBillingFailure syncs status', async () => {
  const {
    sanitizeOpenAiApiKey,
    recordOpenAiBillingFailure,
    clearOpenAiBillingNotice,
    getWorkflowEngineStatus,
  } = await import('../src/server/legal/seeraAiWorkflowService');

  assert.equal(sanitizeOpenAiApiKey(' "sk-proj-test12345" \n'), 'sk-proj-test12345');
  assert.equal(sanitizeOpenAiApiKey("Bearer 'sk-test999' "), 'sk-test999');
  assert.equal(sanitizeOpenAiApiKey('not-a-valid-key'), '');

  const prevKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = ' "sk-test-sync-987654" ';
  try {
    clearOpenAiBillingNotice();
    assert.equal(getWorkflowEngineStatus().openaiAvailable, true);
    assert.equal(getWorkflowEngineStatus().openaiBillingBlocked, false);

    recordOpenAiBillingFailure(new Error('429 You have no credits remaining (insufficient_quota)'), 'om');
    const st = getWorkflowEngineStatus();
    assert.equal(st.openaiBillingBlocked, true);
    assert.ok(st.openaiStatusNote?.includes('OpenAI (ChatGPT)'));

    clearOpenAiBillingNotice();
    assert.equal(getWorkflowEngineStatus().openaiBillingBlocked, false);
  } finally {
    if (prevKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = prevKey;
    clearOpenAiBillingNotice();
  }
});

await runTest('6. OpenAI error detail extraction redacts secrets & separates rate_limit_exceeded from insufficient_quota', async () => {
  const {
    extractOpenAiErrorDetail,
    isOpenAiBillingOrQuotaError,
    recordOpenAiBillingFailure,
    clearOpenAiBillingNotice,
    getWorkflowEngineStatus,
  } = await import('../src/server/legal/seeraAiWorkflowService');

  const rateLimitErr: any = new Error('Rate limit reached for requests with Bearer sk-secret999999999');
  rateLimitErr.status = 429;
  rateLimitErr.code = 'rate_limit_exceeded';
  assert.equal(isOpenAiBillingOrQuotaError(rateLimitErr), false);

  const detail = extractOpenAiErrorDetail(rateLimitErr);
  assert.equal(detail.httpStatus, 429);
  assert.equal(detail.code, 'rate_limit_exceeded');
  assert.ok(!detail.message.includes('sk-secret999999999'));
  assert.ok(detail.message.includes('[REDACTED'));

  const quotaErr: any = new Error('You have no credits remaining');
  quotaErr.status = 429;
  quotaErr.code = 'credit_balance_exhausted';
  quotaErr.type = 'insufficient_quota';
  assert.equal(isOpenAiBillingOrQuotaError(quotaErr), true);

  const prevKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'sk-test-detail-54321';
  try {
    recordOpenAiBillingFailure(quotaErr, 'om');
    const status = getWorkflowEngineStatus();
    assert.equal(status.openaiBillingBlocked, true);
    assert.equal(status.openaiErrorDetail?.httpStatus, 429);
    assert.equal(status.openaiErrorDetail?.code, 'credit_balance_exhausted');
  } finally {
    if (prevKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = prevKey;
    clearOpenAiBillingNotice();
  }
});

await runTest('7. Telegram bot engine uses non-blocking Firestore race, safe telemetry, and verified archive fallback', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
  assert.ok(src.includes('function telegramFirestoreRace'), 'Telegram Firestore reads/writes must be timeout-bounded');
  assert.ok(src.includes('isOpenAiBillingCooldownActive()'), 'Telegram OpenAI fallback must track key-suffix cooldown');
  assert.ok(src.includes('updatesReceived: telegramUpdatesReceived'), '/api/telegram/health must expose non-PII update telemetry');
  assert.ok(src.includes('void writeTelegramAuditLog('), 'Telegram reply must execute before non-blocking audit log write');
  assert.ok(src.includes('const archiveSnippets = archiveGrounding || fastGrounding;'), 'Telegram must surface verified archive records when AI synthesis hits quota/demand limits');
});

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
