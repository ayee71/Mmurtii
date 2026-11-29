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

runTest('1. CourtroomAssistantView provides 0.75x, 1x, 1.5x playback speed selector for transcribed hearing recordings', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/CourtroomAssistantView.tsx'),
    'utf8',
  );
  assert.ok(src.includes('data-testid="hearing-audio-player"'), 'Missing hearing audio player container');
  assert.ok(src.includes('[0.75, 1, 1.5]'), 'Missing [0.75, 1, 1.5] speed options');
  assert.ok(src.includes('hearingPlaybackSpeed'), 'Missing hearingPlaybackSpeed state');
  assert.ok(src.includes('hearingAudioRef.current.playbackRate ='), 'Missing playbackRate assignment on audio element');
  assert.ok(src.includes('URL.createObjectURL(file)'), 'Uploaded hearing audio file must create playback object URL');
});

runTest('2. CourtroomAudioRecorder & WitnessTestimonyModal enforce playbackRate syncing for speed controls', () => {
  const recorderSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CourtroomAudioRecorder.tsx'),
    'utf8',
  );
  assert.ok(recorderSrc.includes('audioPlayerRef.current.playbackRate = audioPlaybackSpeed'));
  assert.ok(recorderSrc.includes('[0.75, 1.0, 1.25, 1.5]'));

  const modalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/WitnessTestimonyModal.tsx'),
    'utf8',
  );
  assert.ok(modalSrc.includes('playbackSpeed'));
  assert.ok(modalSrc.includes('[0.75, 1, 1.5]'));
  assert.ok(modalSrc.includes('audioRef.current.playbackRate ='));
});

runTest('3. SettingsView implements Subscribe to Morning Legal Briefing toggle wired to /api/telegram/subscribe', () => {
  const settingsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/SettingsView.tsx'),
    'utf8',
  );
  assert.ok(settingsSrc.includes('Subscribe to Morning Legal Briefing'), 'Missing toggle title/label');
  assert.ok(settingsSrc.includes('role="switch"'), 'Missing accessible switch role');
  assert.ok(settingsSrc.includes('aria-checked={morningBriefingSubscribed}'), 'Missing aria-checked binding');
  assert.ok(settingsSrc.includes('/api/telegram/subscribe?chatId='), 'Missing GET status sync call');
  assert.ok(settingsSrc.includes("fetch('/api/telegram/subscribe'"), 'Missing POST subscribe call');
  assert.ok(settingsSrc.includes('morningBriefingSubscribed'), 'Missing morningBriefingSubscribed state persistence');
});

runTest('4. UserSettings interface includes morningBriefingSubscribed and telegramChatId fields', () => {
  const storageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/storage.ts'),
    'utf8',
  );
  assert.ok(storageSrc.includes('morningBriefingSubscribed?: boolean;'));
  assert.ok(storageSrc.includes('telegramChatId?: string;'));
});

runTest('5. server-app.ts exposes GET & POST /api/telegram/subscribe backed by shared subscriber store', () => {
  const serverSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server-app.ts'),
    'utf8',
  );
  assert.ok(serverSrc.includes("app.get('/api/telegram/subscribe'"), 'Missing GET /api/telegram/subscribe route');
  assert.ok(serverSrc.includes("app.post('/api/telegram/subscribe'"), 'Missing POST /api/telegram/subscribe route');
  assert.ok(serverSrc.includes('setTelegramBriefingSubscription'), 'Missing shared subscription helper');
  assert.ok(serverSrc.includes('getTelegramBriefingSubscription'), 'Missing shared subscription lookup');
  assert.ok(serverSrc.includes('telegramBriefingSubscribersMemory'), 'Missing in-memory fallback subscriber tracking for broadcast');
});

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
