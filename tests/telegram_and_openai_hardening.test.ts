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

await runTest('8. Gemini daily Free Tier 429 vs transient 503 classification, formatting, and cooldown work accurately', async () => {
  const {
    extractGeminiErrorDetail,
    formatGeminiLocalizedError,
  } = await import('../src/server/legal/seeraAiWorkflowService');

  const freeTierDailyErr = new Error(
    JSON.stringify({
      error: {
        code: 429,
        message:
          'You exceeded your current quota, metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 20, model: gemini-4-hydrogen. Please retry in 15h35m2s. key=AIzaSyDummyLeakedSecretValue1234567890',
        status: 'RESOURCE_EXHAUSTED',
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
            violations: [
              {
                quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests',
                quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier',
                quotaDimensions: { model: 'gemini-4-hydrogen' },
              },
            ],
          },
          { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '56102s' },
        ],
      },
    })
  );

  const detail = extractGeminiErrorDetail(freeTierDailyErr);
  assert.equal(detail.isDailyFreeTierExhausted, true);
  assert.equal(detail.isQuotaOrRateLimit, true);
  assert.equal(detail.isOverloaded503, false);
  assert.equal(detail.model, 'gemini-4-hydrogen');
  assert.equal(detail.retryDelay, '56102s');
  assert.ok(!detail.message.includes('AIzaSyDummyLeakedSecretValue1234567890'));

  const omMsg = formatGeminiLocalizedError(freeTierDailyErr, 'om');
  const enMsg = formatGeminiLocalizedError(freeTierDailyErr, 'en');
  assert.ok(omMsg.includes('Free Tier: 20 requests/day') && omMsg.includes('Settings > Secrets'));
  assert.ok(enMsg.includes('Free Tier daily quota (20 requests/day)') && !enMsg.includes('{'));

  const overloaded503 = new Error('{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}');
  const d503 = extractGeminiErrorDetail(overloaded503);
  assert.equal(d503.isDailyFreeTierExhausted, false);
  assert.equal(d503.isQuotaOrRateLimit, false);
  assert.equal(d503.isOverloaded503, true);
});

await runTest('9. server-app.ts & ChatGPTLegalCollaboratorModal prevent noisy 429 console.error alerts and gate blocked OpenAI modes', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
  assert.ok(serverSrc.includes("reason = detail.isDailyFreeTierExhausted"), 'markModelCooldown must differentiate daily Free Tier 429 from short RPM');
  assert.ok(serverSrc.includes('function handleAiRouteError('), 'server-app.ts must centralize AI route error logging and localization');
  assert.ok(serverSrc.includes("return handleAiRouteError('Generate', error, res, reqLang);"), '/api/generate must use handleAiRouteError');
  assert.ok(serverSrc.includes("return handleAiRouteError('SEERAAI Workflow', err, res, reqLang"), '/api/seeraai/workflow must use handleAiRouteError');
  assert.ok(!serverSrc.includes("console.error('Generate error:'"), '/api/generate must not dump raw stack trace console.error for upstream 429/503');
  assert.ok(!serverSrc.includes("console.error('[SEERAAI Workflow] Execution error:'"), '/api/seeraai/workflow must not dump console.error for upstream 429/503');

  const modalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ChatGPTLegalCollaboratorModal.tsx'),
    'utf8',
  );
  assert.ok(modalSrc.includes("useState<'dual' | 'openai' | 'gemini'>('gemini')"), 'Modal must initialize safely on gemini until OpenAI live readiness is verified');
  assert.ok(modalSrc.includes('const disabled = opt.requiresOpenAi && !isOpenAiReady;'), 'Modal must disable Dual/ChatGPT buttons when OpenAI is unready/blocked');
  assert.ok(modalSrc.includes("const effectiveMode: 'dual' | 'openai' | 'gemini' = isOpenAiReady ? engineMode : 'gemini';"), 'Modal must enforce gemini mode if OpenAI is not ready');
  assert.ok(!modalSrc.includes("console.error('Dual AI Legal Collaboration error:'"), 'Modal must use console.warn instead of noisy console.error for expected upstream 429/503');
});

await runTest('10. ChatGPT secret aliases resolve server-side and UI displays Secret/Billing status + Refresh instead of hiding ChatGPT', async () => {
  const {
    resolveServerOpenAiConfig,
    getWorkflowEngineStatus,
    clearOpenAiBillingNotice,
  } = await import('../src/server/legal/seeraAiWorkflowService');

  const prevOpenAi = process.env.OPENAI_API_KEY;
  const prevChatGpt = process.env.CHATGPT_API_KEY;
  try {
    delete process.env.OPENAI_API_KEY;
    process.env.CHATGPT_API_KEY = ' "sk-alias-chatgpt-123456" ';
    const resolved = resolveServerOpenAiConfig();
    assert.equal(resolved.apiKey, 'sk-alias-chatgpt-123456');
    assert.equal(resolved.envVarName, 'CHATGPT_API_KEY');
    const st = getWorkflowEngineStatus();
    assert.equal(st.openaiAvailable, true);
    assert.equal(st.openaiEnvVar, 'CHATGPT_API_KEY');
  } finally {
    if (prevOpenAi === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = prevOpenAi;
    if (prevChatGpt === undefined) delete process.env.CHATGPT_API_KEY;
    else process.env.CHATGPT_API_KEY = prevChatGpt;
    clearOpenAiBillingNotice();
  }

  const docSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/DocumentAnalysisView.tsx'), 'utf8');
  const expSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/ExplainLawView.tsx'), 'utf8');
  const xinSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/XiinxalaGalmeeView.tsx'), 'utf8');
  const modalSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ChatGPTLegalCollaboratorModal.tsx'), 'utf8');

  assert.ok(docSrc.includes('refreshOpenAiStatus(true)') && docSrc.includes('disabled={!isOpenAiReady}'), 'DocumentAnalysisView must show paused ChatGPT status with Refresh button');
  assert.ok(expSrc.includes('refreshOpenAiStatus(true)') && expSrc.includes('disabled={!isOpenAiReady || isSplitLoading || !inputQuery.trim()}'), 'ExplainLawView must show Split-Screen status and Refresh button');
  assert.ok(xinSrc.includes('refreshOpenAiStatus(true)') && xinSrc.includes('<option value="dual-ai" disabled={!isOpenAiReady}>'), 'XiinxalaGalmeeView must keep Dual AI option visible with disabled state & Refresh button');
  assert.ok(modalSrc.includes('refreshOpenAiStatus(true)') && modalSrc.includes('engineStatus.openaiEnvVar'), 'Modal must show detected Secret name and Refresh Live Status button');
});

await runTest('11. No-Billing local Ethiopian legal archive engine grounds verified citations, avoids fabrication, and is wired into /api/generate, /api/legal/stream, and workflow', async () => {
  const { synthesizeAuthoritativeLegalAnswer } = await import('../src/server/legal/authoritativeLegalEngine');

  const grounded = synthesizeAuthoritativeLegalAnswer({
    prompt: 'Labsii lafa baadiyyaa Oromiyaa fi aangoo mana murtii SDFHH Keeyyata 6',
    language: 'om',
    targets: ['om', 'am', 'en'],
    noBillingMode: true,
  });
  assert.equal(grounded.hasVerifiedEvidence, true);
  assert.ok(grounded.sourceCount > 0, 'Should retrieve matched verified Ethiopian legal sources');
  assert.ok(grounded.separatedVersions.om && grounded.separatedVersions.am && grounded.separatedVersions.en, 'Should output all 3 languages');
  assert.ok(grounded.separatedVersions.om.includes('Billing Malee'));
  assert.ok(grounded.separatedVersions.en.includes('No-Billing Mode'));

  const { getLocalizedInsufficientSourcesMessage } = await import('../src/shared/aiOutputLanguage');
  const unknown = synthesizeAuthoritativeLegalAnswer({
    prompt: 'zxqvbnm12345nonexistentlegalterm999',
    language: 'om',
    targets: ['om'],
    noBillingMode: true,
  });
  assert.equal(unknown.hasVerifiedEvidence, false);
  assert.equal(unknown.sourceCount, 0);
  assert.ok(unknown.text.includes(getLocalizedInsufficientSourcesMessage('om')), 'Must honestly disclose insufficient sources without fabricating citations');

  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
  const wfSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/server/legal/seeraAiWorkflowService.ts'), 'utf8');
  assert.ok(serverSrc.includes("modelUsed = 'SEERAAI Local Legal Archive (No-Billing)'"), '/api/generate must wire No-Billing local legal archive fallback');
  assert.ok(serverSrc.includes("usedModel = 'SEERAAI Local Legal Archive (No-Billing)'"), '/api/legal/stream must wire No-Billing local legal archive fallback');
  assert.ok(wfSrc.includes('synthesizeAuthoritativeLegalAnswer'), 'executeSeeraAIWorkflow must wire No-Billing local legal archive fallback');
});

await runTest('12. /api/legal/stream retries transient 503 once and logs parsed detail message instead of raw nested JSON', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');
  assert.ok(serverSrc.includes('[Legal Stream] Model ${model} transient 503; retrying once after 500ms backoff.'), '/api/legal/stream must retry transient 503 once');
  assert.ok(!serverSrc.includes('redactGeminiError(streamErr).slice(0, 180)'), '/api/legal/stream must log parsed detail.message instead of raw JSON blob');
  assert.ok(!serverSrc.includes('redactGeminiError(modelErr).slice(0, 250)'), '/api/grounded-legal-news must log parsed detail.message instead of raw JSON blob');
});

await runTest('13. Nested multi-line Google GenAI SDK errors unwrap cleanly into single-line summaries without emitting raw "error": { lines', async () => {
  const { extractGeminiErrorDetail, flattenSingleLineErrorText } = await import('../src/server/legal/seeraAiWorkflowService');
  const nestedPayload = JSON.stringify({
    error: {
      code: 503,
      status: 'UNAVAILABLE',
      message: JSON.stringify(
        {
          error: {
            code: 503,
            message: 'This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.',
            status: 'UNAVAILABLE',
          },
        },
        null,
        2
      ),
    },
  }, null, 2);

  const detail = extractGeminiErrorDetail(new Error(nestedPayload));
  assert.equal(detail.isOverloaded503, true);
  assert.equal(detail.httpStatus, 503);
  assert.ok(!detail.message.includes('\n'), 'Extracted error message must not contain newlines');
  assert.ok(!detail.message.includes('"error": {'), 'Extracted error message must not emit raw multi-line "error": { JSON');
  assert.ok(detail.message.includes('This model is currently experiencing high demand'), 'Extracted message should preserve actual human-readable cause');

  const flat = flattenSingleLineErrorText('{\n  "error": {\n    "code": 503\n  }\n}');
  assert.ok(!flat.includes('\n'));
});

await runTest('14. Wrongful-death & child-maintenance land-income query avoids inheritance/expropriation hijack and ranks tort/maintenance authorities accurately', async () => {
  const { analyzeLegalQuestion } = await import('../src/server/legal/questionUnderstanding');
  const { searchLegalSources } = await import('../src/server/legal/legalSearch');

  const query =
    "Gaaffii seeraa du'aan yemmu lubbuun jiru qabiyyee Lafaa irraa galii argatu yoo tahe gaaffii beenyaa du'aa qallaba daa'imaa yemmu gaafatamu qabiyyeen lafaa San adda baate beekkamu hin qabu laata ballina fi daangaa lafa du'aan galii irraa argatu San";
  const analysis = analyzeLegalQuestion({ question: query, language: 'om', jurisdiction: 'both' });

  assert.ok(
    analysis.detectedConcepts.includes('tort_extra_contractual_liability'),
    'Must detect tort_extra_contractual_liability for beenyaa du\'aa & qallaba daa\'imaa'
  );
  assert.ok(
    !analysis.detectedConcepts.includes('inheritance_succession'),
    'Must NOT misclassify wrongful-death compensation as inheritance_succession solely on "du\'aa"'
  );

  const searchRes = await searchLegalSources(null, {
    query,
    jurisdiction: 'both',
    mode: 'deep',
    maxResults: 8,
  });
  assert.equal(searchRes.ok, true);
  const topIds = searchRes.results.map((r) => `${r.id} ${r.proclamationNumber || ''} ${r.decisionNumber || ''}`).join(' | ');
  assert.ok(!topIds.includes('1161/2011'), 'Must not surface public-purpose expropriation Proc. 1161/2011 for tort death compensation');
  assert.ok(!topIds.includes('16568'), 'Must not surface inheritance estate partition Galmee 16568 for tort death compensation');
});

await runTest('15. Telegram bot handles photo OCR, document extraction, and voice transcription directly without static Web-Dashboard refusal', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server-app.ts'), 'utf8');

  const photoIdx = serverSrc.indexOf("botInstance.on('photo'");
  const docIdx = serverSrc.indexOf("botInstance.on('document'");
  const voiceIdx = serverSrc.indexOf("botInstance.on(['voice', 'audio']");
  const msgFallbackIdx = serverSrc.indexOf("botInstance.on('message'");

  assert.ok(photoIdx > -1, 'Telegram photo handler must be registered');
  assert.ok(docIdx > -1, 'Telegram document handler must be registered');
  assert.ok(voiceIdx > -1, 'Telegram voice/audio handler must be registered');
  assert.ok(msgFallbackIdx > -1, 'Telegram fallback message handler must exist for unsupported formats');
  assert.ok(
    photoIdx < msgFallbackIdx && docIdx < msgFallbackIdx && voiceIdx < msgFallbackIdx,
    'Photo, document, and voice/audio handlers MUST be registered before the generic message catch-all'
  );
  assert.ok(serverSrc.includes('MAX_TELEGRAM_FILE_BYTES = 15 * 1024 * 1024'), 'Telegram download size cap must be enforced');
  assert.ok(serverSrc.includes('downloadTelegramFileBuffer'), 'Telegram download helper must exist');
  assert.ok(serverSrc.includes('extractTelegramVisualOrPdfText'), 'Telegram photo/PDF/DOCX extractor must exist');
  assert.ok(serverSrc.includes('transcribeTelegramAudioBuffer'), 'Telegram voice STT helper must exist');
  assert.ok(
    serverSrc.includes('redactTelegramSecrets(redactGeminiError(err))'),
    'Telegram media handler errors must redact tokens and multi-line SDK payloads'
  );
  assert.ok(
    !serverSrc.includes('Deeggarsi suuraa, dookumentii fi sagalee SeeraAI Web Dashboard irratti argama.'),
    'Old misleading refusal claiming photo/document/voice are unavailable on Telegram must be removed'
  );
});

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
