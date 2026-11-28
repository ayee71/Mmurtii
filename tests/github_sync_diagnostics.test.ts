import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildGitHubSyncLogEntry,
  checkGitHubRepositorySyncStatus,
  computeServer503BackoffDelayMs,
  inspectWorkspaceForGitHubSync,
  pingGitHubApi,
  runGitHubNetworkDiagnostic,
  triggerManualGitHubSync,
  validateGitHubOwnerRepo,
} from '../src/server/githubSyncDiagnostics';
import {
  compute503BackoffDelayMs,
  fetchWith503ExponentialBackoff,
  validateGitHubRepoInputs,
} from '../src/services/githubSyncService';

async function run() {
  console.log('Running GitHub Sync Diagnostics & Permissions tests...');

  // 1. Input & SSRF validation (server + client)
  assert.equal(validateGitHubOwnerRepo('ayee71', 'Mmurtii', 'main').valid, true);
  assert.equal(validateGitHubOwnerRepo('ayee71', 'SEERAAI-', 'main').valid, true);
  assert.equal(validateGitHubOwnerRepo('../evil', 'Mmurtii', 'main').valid, false);
  assert.equal(validateGitHubOwnerRepo('ayee71', 'repo?token=1', 'main').valid, false);
  assert.equal(validateGitHubOwnerRepo('ayee71', 'Mmurtii', '../../etc/passwd').valid, false);
  assert.equal(validateGitHubRepoInputs('ayee71', 'Mmurtii', 'main').valid, true);
  assert.equal(validateGitHubRepoInputs('ayee71', 'bad/repo', 'main').valid, false);

  // 2. Real workspace scan on actual project root
  const liveScan = await inspectWorkspaceForGitHubSync(process.cwd());
  assert.ok(liveScan.totalFiles > 50, `Expected >50 syncable files, got ${liveScan.totalFiles}`);
  assert.ok(liveScan.totalSizeMb > 0, 'Expected positive workspace size');
  assert.ok(typeof liveScan.hasLocalGit === 'boolean');
  assert.ok(liveScan.scannedAt.length > 10);
  assert.ok(
    liveScan.pendingFilesSource === 'git_status' || liveScan.pendingFilesSource === 'workspace_snapshot_no_git',
    'Expected valid pendingFilesSource'
  );
  assert.ok(Array.isArray(liveScan.pendingFiles) && liveScan.pendingFiles.length > 0, 'Expected non-empty pendingFiles snapshot');
  assert.ok(
    liveScan.pendingFiles.every((f) => typeof f.path === 'string' && f.path.length > 0 && typeof f.sizeBytes === 'number' && f.sizeBytes >= 0),
    'Every pending file item must have valid path and sizeBytes'
  );

  // 3. Controlled small temp workspace for status classification verification
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seeraai-gh-test-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"name":"test"}');

    // Mock 404 Repository not found / access denied
    const notFoundMock: typeof fetch = async () =>
      new Response(JSON.stringify({ message: 'Not Found' }), {
        status: 404,
        headers: { 'x-ratelimit-remaining': '58' },
      });

    const res404 = await checkGitHubRepositorySyncStatus({
      owner: 'ayee71',
      repo: 'Mmurtii',
      branch: 'main',
      token: '',
      rootDir: tmpDir,
      fetchImpl: notFoundMock,
    });
    assert.equal(res404.status, 'access_denied');
    assert.equal(res404.permissionCode, 'repo_not_found_or_private');
    assert.equal(res404.httpStatus, 404);
    assert.equal(res404.connectivity.ok, false);
    assert.ok(res404.roundtripMs >= 0);
    assert.ok(res404.remediationSteps.length >= 2);
    assert.ok(res404.lastCheckedAt.length > 10);

    // Mock 403 Forbidden / Token scope
    const forbiddenMock: typeof fetch = async () =>
      new Response(JSON.stringify({ message: 'Resource not accessible by integration' }), {
        status: 403,
        headers: { 'x-ratelimit-remaining': '4900' },
      });

    const res403 = await checkGitHubRepositorySyncStatus({
      owner: 'ayee71',
      repo: 'SEERAAI-',
      branch: 'main',
      token: 'ghp_test_token',
      rootDir: tmpDir,
      fetchImpl: forbiddenMock,
    });
    assert.equal(res403.status, 'access_denied');
    assert.equal(res403.permissionCode, 'token_forbidden_or_scope');
    assert.equal(res403.httpStatus, 403);
    assert.equal(res403.connectivity.ok, false);

    // Manual sync & push blocked honestly when no GITHUB_TOKEN or no .git (HTTP 424)
    const okPublicRepoMock: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/repos/ayee71/SEERAAI-')) {
        return new Response(
          JSON.stringify({
            private: false,
            default_branch: 'main',
            pushed_at: '2026-11-28T00:00:00Z',
            html_url: 'https://github.com/ayee71/SEERAAI-',
          }),
          { status: 200, headers: { 'x-ratelimit-remaining': '50' } }
        );
      }
      if (url.includes('/branches/main')) {
        return new Response(JSON.stringify({ name: 'main' }), { status: 200 });
      }
      if (url.includes('/actions/runs')) {
        return new Response(JSON.stringify({ workflow_runs: [] }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    };

    const statusPublic = await checkGitHubRepositorySyncStatus({
      owner: 'ayee71',
      repo: 'SEERAAI-',
      branch: 'main',
      token: '',
      rootDir: tmpDir,
      fetchImpl: okPublicRepoMock,
    });
    assert.equal(statusPublic.connectivity.ok, true);
    assert.equal(statusPublic.lastSuccessfulSyncAt, '2026-11-28T00:00:00Z');
    assert.equal(statusPublic.workspace.pendingFilesSource, 'workspace_snapshot_no_git');
    assert.equal(statusPublic.workspace.pendingFilesTotalCount, 1);

    const blockedNoToken = await triggerManualGitHubSync({
      owner: 'ayee71',
      repo: 'SEERAAI-',
      branch: 'main',
      mode: 'push_changes',
      token: '',
      rootDir: tmpDir,
      fetchImpl: okPublicRepoMock,
    });
    assert.equal(blockedNoToken.executed, false);
    assert.equal(blockedNoToken.blocked, true);
    assert.equal(blockedNoToken.httpStatus, 424);
    assert.ok(blockedNoToken.recommendedCommand.includes('scripts/push-mmurtii.sh'));

    // Manual push_changes when !hasLocalGit stages & pushes in 80-file batches via temp clone without mutating tmpDir/.git
    const manualBareRemoteRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'seeraai-manual-push-remote-'));
    try {
      const manualBareRemote = path.join(manualBareRemoteRoot, 'remote.git');
      const manualSeed = path.join(manualBareRemoteRoot, 'seed');
      const manualWorkspace = path.join(manualBareRemoteRoot, 'workspace');

      execFileSync('git', ['init', '--bare', '-b', 'main', manualBareRemote], { stdio: 'pipe' });
      execFileSync('git', ['clone', manualBareRemote, manualSeed], { stdio: 'pipe' });
      fs.writeFileSync(path.join(manualSeed, 'EXISTING_REMOTE.txt'), 'preserve remote history\n');
      execFileSync('git', ['add', 'EXISTING_REMOTE.txt'], { cwd: manualSeed, stdio: 'pipe' });
      execFileSync(
        'git',
        ['-c', 'user.name=Seed', '-c', 'user.email=seed@test.local', 'commit', '-m', 'seed commit'],
        { cwd: manualSeed, stdio: 'pipe' }
      );
      execFileSync('git', ['push', '-u', 'origin', 'main'], { cwd: manualSeed, stdio: 'pipe' });

      fs.mkdirSync(manualWorkspace, { recursive: true });
      fs.writeFileSync(path.join(manualWorkspace, 'EXISTING_REMOTE.txt'), 'preserve remote history\n');
      for (let i = 1; i <= 85; i++) {
        fs.writeFileSync(path.join(manualWorkspace, `batch_file_${String(i).padStart(3, '0')}.txt`), `file ${i}\n`);
      }

      const tempPushResult = await triggerManualGitHubSync({
        owner: 'ayee71',
        repo: 'SEERAAI-',
        branch: 'main',
        mode: 'push_changes',
        token: 'ghp_test_token',
        rootDir: manualWorkspace,
        fetchImpl: okPublicRepoMock,
        remoteUrlOverride: manualBareRemote,
      });

      assert.equal(tempPushResult.ok, true);
      assert.equal(tempPushResult.executed, true);
      assert.equal(tempPushResult.blocked, false);
      assert.equal(tempPushResult.mode, 'push_changes');
      assert.equal(tempPushResult.httpStatus, 200);
      assert.ok(tempPushResult.message.includes('85 workspace file(s)') && tempPushResult.message.includes('2 batch(es)'));
      assert.equal(fs.existsSync(path.join(manualWorkspace, '.git')), false, 'Workspace must remain clean without .git');

      const pushedTree = execFileSync('git', ['ls-tree', '-r', '--name-only', 'main'], {
        cwd: manualBareRemote,
        encoding: 'utf8',
      })
        .trim()
        .split('\n')
        .filter(Boolean);
      assert.equal(pushedTree.length, 86);
      assert.ok(pushedTree.includes('EXISTING_REMOTE.txt'));
      assert.ok(pushedTree.includes('batch_file_085.txt'));

      // Verify push failure redacts tokens from error output
      const failedPushRedaction = await triggerManualGitHubSync({
        owner: 'ayee71',
        repo: 'SEERAAI-',
        branch: 'main',
        mode: 'push_changes',
        token: 'ghp_secret_leak_check_999',
        rootDir: tmpDir,
        fetchImpl: okPublicRepoMock,
        remoteUrlOverride: path.join(manualBareRemoteRoot, 'missing-remote.git'),
      });
      assert.equal(failedPushRedaction.executed, false);
      assert.equal(failedPushRedaction.blocked, true);
      assert.ok(!failedPushRedaction.message.includes('ghp_secret_leak_check_999'), 'Token must be redacted on error');
    } finally {
      fs.rmSync(manualBareRemoteRoot, { recursive: true, force: true });
    }

    // Manual workflow dispatch succeeds ONLY when GitHub API returns 204
    const okDispatchMock: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/dispatches') && init?.method === 'POST') {
        return new Response(null, { status: 204 });
      }
      if (url.endsWith('/repos/ayee71/SEERAAI-')) {
        return new Response(
          JSON.stringify({
            private: false,
            default_branch: 'main',
            pushed_at: '2026-11-28T00:00:00Z',
            html_url: 'https://github.com/ayee71/SEERAAI-',
            permissions: { admin: true, push: true, pull: true },
          }),
          { status: 200, headers: { 'x-ratelimit-remaining': '4990' } }
        );
      }
      if (url.includes('/branches/main')) {
        return new Response(JSON.stringify({ name: 'main' }), { status: 200 });
      }
      if (url.includes('/actions/runs')) {
        return new Response(JSON.stringify({ workflow_runs: [] }), { status: 200 });
      }
      if (url.endsWith('/pages')) {
        return new Response(
          JSON.stringify({ html_url: 'https://ayee71.github.io/SEERAAI-/', build_type: 'legacy' }),
          { status: 200 }
        );
      }
      return new Response('{}', { status: 404 });
    };

    const dispatchOk = await triggerManualGitHubSync({
      owner: 'ayee71',
      repo: 'SEERAAI-',
      branch: 'main',
      mode: 'workflow_dispatch',
      token: 'ghp_test_token',
      rootDir: tmpDir,
      fetchImpl: okDispatchMock,
    });
    assert.equal(dispatchOk.executed, true);
    assert.equal(dispatchOk.blocked, false);
    assert.equal(dispatchOk.httpStatus, 204);
    assert.ok(dispatchOk.lastSuccessfulSyncAt && dispatchOk.lastSuccessfulSyncAt >= dispatchOk.triggeredAt);
    assert.equal(dispatchOk.latestStatus?.pagesStatus?.enabled, true);

    // Failed GitHub Actions run (e.g. Mmurtii github-pages environment protection) surfaces remediation
    const failedPagesRunMock: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/repos/ayee71/Mmurtii')) {
        return new Response(
          JSON.stringify({
            private: false,
            default_branch: 'main',
            pushed_at: '2026-11-28T01:00:00Z',
            html_url: 'https://github.com/ayee71/Mmurtii',
          }),
          { status: 200, headers: { 'x-ratelimit-remaining': '49' } }
        );
      }
      if (url.includes('/branches/main')) {
        return new Response(JSON.stringify({ name: 'main' }), { status: 200 });
      }
      if (url.includes('/actions/runs')) {
        return new Response(
          JSON.stringify({
            workflow_runs: [
              {
                id: 5,
                name: 'Deploy to GitHub Pages',
                status: 'completed',
                conclusion: 'failure',
                html_url: 'https://github.com/ayee71/Mmurtii/actions/runs/5',
                created_at: '2026-11-28T02:00:00Z',
                head_branch: 'main',
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response('{}', { status: 404 });
    };

    const mmurtiiCheck = await checkGitHubRepositorySyncStatus({
      owner: 'ayee71',
      repo: 'Mmurtii',
      branch: 'main',
      token: '',
      rootDir: tmpDir,
      fetchImpl: failedPagesRunMock,
    });
    assert.equal(mmurtiiCheck.repoFullName, 'ayee71/Mmurtii');
    assert.equal(mmurtiiCheck.latestWorkflowRun?.conclusion, 'failure');
    assert.ok(
      mmurtiiCheck.remediationSteps.some((step) => step.includes('settings/environments')),
      'Failed workflow run must surface github-pages environment protection remediation'
    );

    // Server 503 exponential backoff: 503 -> 503 -> 200 recovers with exponentially increasing delays
    const serverSleepDelays: number[] = [];
    let repoAttempt = 0;
    const flaky503ThenOkMock: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/repos/ayee71/Mmurtii')) {
        repoAttempt += 1;
        if (repoAttempt <= 2) {
          return new Response(JSON.stringify({ message: 'Service Unavailable' }), { status: 503 });
        }
        return new Response(
          JSON.stringify({
            private: false,
            default_branch: 'main',
            pushed_at: '2026-11-28T02:30:00Z',
            html_url: 'https://github.com/ayee71/Mmurtii',
          }),
          { status: 200, headers: { 'x-ratelimit-remaining': '48' } }
        );
      }
      if (url.includes('/branches/main')) {
        return new Response(JSON.stringify({ name: 'main' }), { status: 200 });
      }
      if (url.includes('/actions/runs')) {
        return new Response(JSON.stringify({ workflow_runs: [] }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    };

    const recovered503 = await checkGitHubRepositorySyncStatus({
      owner: 'ayee71',
      repo: 'Mmurtii',
      branch: 'main',
      token: '',
      rootDir: tmpDir,
      fetchImpl: flaky503ThenOkMock,
      retryOptions: {
        maxRetries: 3,
        baseDelayMs: 200,
        maxDelayMs: 3200,
        jitterRatio: 0,
        sleepImpl: async (ms) => {
          serverSleepDelays.push(ms);
        },
      },
    });
    assert.equal(recovered503.connectivity.ok, true);
    assert.equal(recovered503.httpStatus, 200);
    assert.deepEqual(serverSleepDelays, [200, 400]);

    // Server 503 persisted after exhausting retries returns honest 503 error (no fake success)
    const persistent503Delays: number[] = [];
    const always503Mock: typeof fetch = async () =>
      new Response(JSON.stringify({ message: 'Service Unavailable' }), { status: 503 });

    const exhausted503 = await checkGitHubRepositorySyncStatus({
      owner: 'ayee71',
      repo: 'Mmurtii',
      branch: 'main',
      token: '',
      rootDir: tmpDir,
      fetchImpl: always503Mock,
      retryOptions: {
        maxRetries: 3,
        baseDelayMs: 100,
        maxDelayMs: 1000,
        jitterRatio: 0,
        sleepImpl: async (ms) => {
          persistent503Delays.push(ms);
        },
      },
    });
    assert.equal(exhausted503.ok, false);
    assert.equal(exhausted503.status, 'error');
    assert.equal(exhausted503.httpStatus, 503);
    assert.deepEqual(persistent503Delays, [100, 200, 400]);
    assert.ok(exhausted503.summary.includes('503') && exhausted503.summary.includes('3 exponential-backoff retries'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Client 503 exponential backoff schedule + fetchWith503ExponentialBackoff tests
  assert.equal(compute503BackoffDelayMs(0, { baseDelayMs: 500, maxDelayMs: 8000, jitterRatio: 0 }), 500);
  assert.equal(compute503BackoffDelayMs(1, { baseDelayMs: 500, maxDelayMs: 8000, jitterRatio: 0 }), 1000);
  assert.equal(compute503BackoffDelayMs(2, { baseDelayMs: 500, maxDelayMs: 8000, jitterRatio: 0 }), 2000);
  assert.equal(compute503BackoffDelayMs(5, { baseDelayMs: 500, maxDelayMs: 8000, jitterRatio: 0 }), 8000);
  assert.equal(computeServer503BackoffDelayMs(2, { baseDelayMs: 400, maxDelayMs: 6400, jitterRatio: 0 }), 1600);

  let clientAttempts = 0;
  const clientDelays: number[] = [];
  const clientOnRetryAttempts: number[] = [];
  const clientRes = await fetchWith503ExponentialBackoff(
    '/api/github/check-status',
    { method: 'POST' },
    {
      maxRetries: 3,
      baseDelayMs: 300,
      maxDelayMs: 5000,
      jitterRatio: 0,
      fetchImpl: async () => {
        clientAttempts += 1;
        if (clientAttempts <= 2) {
          return new Response(JSON.stringify({ error: 'Service Unavailable' }), { status: 503 });
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      },
      sleepImpl: async (ms) => {
        clientDelays.push(ms);
      },
      onRetry: (info) => {
        clientOnRetryAttempts.push(info.attempt);
      },
    }
  );
  assert.equal(clientRes.response.status, 200);
  assert.equal(clientRes.attempts, 3);
  assert.equal(clientRes.retried503Count, 2);
  assert.deepEqual(clientDelays, [300, 600]);
  assert.deepEqual(clientOnRetryAttempts, [1, 2]);

  // 4. Verify UI & Server wiring files contain expected components and auth guards
  const serverSrc = fs.readFileSync(path.join(process.cwd(), 'server-app.ts'), 'utf8');
  const adminSrc = fs.readFileSync(path.join(process.cwd(), 'src/views/AdminDashboardView.tsx'), 'utf8');
  const modalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/GitHubSyncModal.tsx'), 'utf8');
  const diagSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/admin/GitHubConnectivityDiagnostics.tsx'),
    'utf8'
  );

  assert.ok(
    serverSrc.includes("app.get('/api/github/sync-status', authenticateUser, authorizeAdmin"),
    'GET /api/github/sync-status must require Admin auth'
  );
  assert.ok(
    serverSrc.includes("app.post('/api/github/check-status', authenticateUser, authorizeAdmin"),
    'POST /api/github/check-status must require Admin auth'
  );
  assert.ok(
    serverSrc.includes("app.post('/api/github/manual-sync', authenticateUser, authorizeAdmin"),
    'POST /api/github/manual-sync must require Admin auth'
  );
  assert.ok(
    serverSrc.includes("app.post('/api/github/push-changes', authenticateUser, authorizeAdmin"),
    'POST /api/github/push-changes must require Admin auth'
  );
  assert.ok(
    serverSrc.includes("app.post('/api/github/network-diagnostic', authenticateUser, authorizeAdmin"),
    'POST /api/github/network-diagnostic must require Admin auth'
  );
  assert.ok(
    serverSrc.includes("app.get('/api/github/sync-logs', authenticateUser, authorizeAdmin"),
    'GET /api/github/sync-logs must require Admin auth'
  );
  assert.ok(adminSrc.includes('GitHubSyncModal'), 'AdminDashboardView must mount GitHubSyncModal');
  assert.ok(adminSrc.includes('GitHubSyncPanel'), 'AdminDashboardView must render GitHubSyncPanel');
  assert.ok(
    adminSrc.includes('GitHubConnectivityDiagnostics'),
    'AdminDashboardView must render GitHubConnectivityDiagnostics'
  );
  assert.ok(
    adminSrc.includes('GitHubSyncLogsPanel') && adminSrc.includes("'githubSyncLogs'"),
    'AdminDashboardView must wire dedicated GitHubSyncLogsPanel tab'
  );
  assert.ok(diagSrc.includes('Retry Sync'), 'GitHubConnectivityDiagnostics must expose Retry Sync button');
  assert.ok(
    diagSrc.includes('API Rate Limits') && diagSrc.includes('Authentication Token Health'),
    'GitHubConnectivityDiagnostics must render API Rate Limits and Authentication Token Health'
  );
  assert.ok(
    diagSrc.includes('isOwnerAccount') && diagSrc.includes('emailVerified'),
    'GitHubConnectivityDiagnostics must enforce admin-only guard'
  );
  const logsPanelSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/admin/GitHubSyncLogsPanel.tsx'),
    'utf8'
  );
  assert.ok(
    logsPanelSrc.includes('Last 10 GitHub Synchronization Logs') && logsPanelSrc.includes('file diff(s)'),
    'GitHubSyncLogsPanel must render last 10 synchronization logs and file diff counts'
  );
  assert.ok(modalSrc.includes('role="dialog"'), 'GitHubSyncModal must use accessible dialog semantics');
  assert.ok(modalSrc.includes('Last Checked Sync Status'), 'GitHubSyncModal must display Last Checked Sync Status');
  assert.ok(modalSrc.includes('Retry Sync'), 'GitHubSyncModal must expose Retry Sync button');
  assert.ok(modalSrc.includes('Push Changes'), 'GitHubSyncModal must expose manual Push Changes button');
  assert.ok(modalSrc.includes('Last Successful Sync'), 'GitHubSyncModal must show Last Successful Sync time');
  assert.ok(
    modalSrc.includes('settings/environments'),
    'GitHubSyncModal must link to repository environments protection settings'
  );
  assert.ok(
    modalSrc.includes('Local File Changes Waiting to Be Pushed'),
    'GitHubSyncModal must show local file changes waiting to be pushed'
  );
  assert.ok(
    modalSrc.includes('Copy Diagnostic Prompt') &&
      modalSrc.includes('buildRedactedDiagnosticPrompt') &&
      modalSrc.includes('Workspace Changes Pushed to GitHub'),
    'GitHubSyncModal must provide redacted diagnostic prompt copy & accurate push heading'
  );
  assert.ok(!modalSrc.includes('window.open(') && !modalSrc.includes('window.alert('), 'Modal must not use window.open or window.alert');

  // 5. Live Network Diagnostic (Connection + API Rate Limits + Token Health) & Sync Log Builder
  const diagTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seeraai-gh-diag-'));
  try {
    fs.writeFileSync(path.join(diagTmpDir, 'index.ts'), 'export const ok = true;\n');

    const healthyDiagnosticFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/rate_limit')) {
        return new Response(
          JSON.stringify({
            resources: {
              core: { limit: 5000, remaining: 4980, used: 20, reset: 1795852800 },
              search: { limit: 30, remaining: 29, used: 1, reset: 1795852800 },
              graphql: { limit: 5000, remaining: 5000, used: 0, reset: 1795852800 },
            },
          }),
          {
            status: 200,
            headers: {
              'x-ratelimit-limit': '5000',
              'x-ratelimit-remaining': '4980',
              'x-ratelimit-used': '20',
              'x-oauth-scopes': 'repo, workflow',
            },
          }
        );
      }
      if (url.endsWith('/repos/ayee71/Mmurtii')) {
        return new Response(
          JSON.stringify({
            private: false,
            default_branch: 'main',
            pushed_at: '2026-11-28T02:00:00Z',
            html_url: 'https://github.com/ayee71/Mmurtii',
            permissions: { admin: true, push: true, pull: true },
          }),
          {
            status: 200,
            headers: {
              'x-ratelimit-limit': '5000',
              'x-ratelimit-remaining': '4980',
              'x-oauth-scopes': 'repo, workflow',
            },
          }
        );
      }
      if (url.includes('/branches/main')) {
        return new Response(JSON.stringify({ name: 'main' }), { status: 200 });
      }
      if (url.includes('/actions/runs')) {
        return new Response(JSON.stringify({ workflow_runs: [] }), { status: 200 });
      }
      if (url.endsWith('/pages')) {
        return new Response(
          JSON.stringify({ html_url: 'https://ayee71.github.io/Mmurtii/', build_type: 'workflow' }),
          { status: 200 }
        );
      }
      return new Response('{}', { status: 404 });
    };

    const healthyDiag = await runGitHubNetworkDiagnostic({
      owner: 'ayee71',
      repo: 'Mmurtii',
      branch: 'main',
      token: 'ghp_valid_token_example',
      rootDir: diagTmpDir,
      fetchImpl: healthyDiagnosticFetch,
    });
    assert.equal(healthyDiag.connection.connected, true);
    assert.equal(healthyDiag.rateLimits.limit, 5000);
    assert.equal(healthyDiag.rateLimits.remaining, 4980);
    assert.equal(healthyDiag.rateLimits.used, 20);
    assert.ok(healthyDiag.rateLimits.resetAt && healthyDiag.rateLimits.resetAt.includes('T'));
    assert.equal(healthyDiag.tokenHealth.status, 'healthy');
    assert.deepEqual(healthyDiag.tokenHealth.scopes, ['repo', 'workflow']);
    assert.equal(healthyDiag.tokenHealth.repoPermissions?.push, true);

    const unauthorizedFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ message: 'Bad credentials' }), {
        status: 401,
        headers: { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '59' },
      });

    const invalidTokenDiag = await runGitHubNetworkDiagnostic({
      owner: 'ayee71',
      repo: 'Mmurtii',
      branch: 'main',
      token: 'ghp_expired_token',
      rootDir: diagTmpDir,
      fetchImpl: unauthorizedFetch,
    });
    assert.equal(invalidTokenDiag.connection.connected, false);
    assert.equal(invalidTokenDiag.tokenHealth.status, 'invalid_or_expired');

    const failedLog = buildGitHubSyncLogEntry({
      action: 'network_diagnostic',
      diagnostic: invalidTokenDiag,
      actorEmail: 'ayeledha@gmail.com',
    });
    assert.equal(failedLog.outcome, 'failed');
    assert.ok(failedLog.timestamp.length > 10);
    assert.equal(failedLog.fileDiffCount, 1);
    assert.equal(failedLog.diffBreakdown.workspaceFiles, 1);
    assert.ok(failedLog.errorMessage && failedLog.errorMessage.length > 0);

    const missingTokenDiag = await runGitHubNetworkDiagnostic({
      owner: 'ayee71',
      repo: 'Mmurtii',
      branch: 'main',
      token: '',
      rootDir: diagTmpDir,
      fetchImpl: healthyDiagnosticFetch,
    });
    assert.equal(missingTokenDiag.tokenHealth.status, 'not_configured');
  } finally {
    fs.rmSync(diagTmpDir, { recursive: true, force: true });
  }

  // 6. Ping GitHub API diagnostic (HTTP 200 vs timeout vs transient 503 vs persistent 503)
  const pingOk = await pingGitHubApi({
    owner: 'ayee71',
    repo: 'Mmurtii',
    branch: 'main',
    fetchImpl: async () =>
      new Response(JSON.stringify({ full_name: 'ayee71/Mmurtii' }), {
        status: 200,
        headers: {
          'x-ratelimit-limit': '5000',
          'x-ratelimit-remaining': '4995',
          'x-github-request-id': 'REQ-OK-200',
        },
      }),
  });
  assert.equal(pingOk.ok, true);
  assert.equal(pingOk.classification, 'ok');
  assert.equal(pingOk.timedOut, false);
  assert.equal(pingOk.is503, false);
  assert.equal(pingOk.httpStatus, 200);
  assert.equal(pingOk.githubRequestId, 'REQ-OK-200');
  assert.ok(pingOk.latencyMs >= 1);

  const pingTimeout = await pingGitHubApi({
    owner: 'ayee71',
    repo: 'Mmurtii',
    branch: 'main',
    timeoutMs: 250,
    fetchImpl: async (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        const sig = init?.signal as AbortSignal | undefined;
        if (sig) {
          sig.addEventListener('abort', () => {
            const err = new Error('The operation was aborted.');
            err.name = 'AbortError';
            reject(err);
          });
        }
      }),
  });
  assert.equal(pingTimeout.ok, false);
  assert.equal(pingTimeout.classification, 'timeout');
  assert.equal(pingTimeout.timedOut, true);
  assert.equal(pingTimeout.is503, false);
  assert.ok(pingTimeout.latencyMs >= 200);

  let ping503Attempt = 0;
  const pingTransient503 = await pingGitHubApi({
    owner: 'ayee71',
    repo: 'Mmurtii',
    branch: 'main',
    verify503DelayMs: 10,
    sleepImpl: async () => undefined,
    fetchImpl: async () => {
      ping503Attempt += 1;
      if (ping503Attempt === 1) {
        return new Response(JSON.stringify({ message: 'Service Unavailable' }), {
          status: 503,
          headers: { 'x-github-request-id': 'REQ-503-1' },
        });
      }
      return new Response(JSON.stringify({ full_name: 'ayee71/Mmurtii' }), {
        status: 200,
        headers: { 'x-github-request-id': 'REQ-200-2' },
      });
    },
  });
  assert.equal(pingTransient503.ok, true);
  assert.equal(pingTransient503.classification, 'transient_503');
  assert.equal(pingTransient503.is503, true);
  assert.equal(pingTransient503.isTransient503, true);
  assert.equal(pingTransient503.probe1.httpStatus, 503);
  assert.equal(pingTransient503.probe2?.httpStatus, 200);

  const pingPersistent503 = await pingGitHubApi({
    owner: 'ayee71',
    repo: 'Mmurtii',
    branch: 'main',
    verify503DelayMs: 10,
    sleepImpl: async () => undefined,
    fetchImpl: async () =>
      new Response(JSON.stringify({ message: 'Service Unavailable' }), {
        status: 503,
        headers: { 'x-github-request-id': 'REQ-503-PERSIST' },
      }),
  });
  assert.equal(pingPersistent503.ok, false);
  assert.equal(pingPersistent503.classification, 'persistent_503');
  assert.equal(pingPersistent503.is503, true);
  assert.equal(pingPersistent503.isTransient503, false);
  assert.equal(pingPersistent503.probe2?.httpStatus, 503);

  const pingLogTransient = buildGitHubSyncLogEntry({
    action: 'ping',
    pingResult: pingTransient503,
    actorEmail: 'ayeledha@gmail.com',
  });
  assert.equal(pingLogTransient.action, 'ping');
  assert.equal(pingLogTransient.outcome, 'success');
  assert.ok(pingLogTransient.errorMessage?.includes('Transient 503'));

  const pingLogTimeout = buildGitHubSyncLogEntry({
    action: 'ping',
    pingResult: pingTimeout,
    actorEmail: 'ayeledha@gmail.com',
  });
  assert.equal(pingLogTimeout.action, 'ping');
  assert.equal(pingLogTimeout.outcome, 'failed');
  assert.ok(pingLogTimeout.errorMessage?.toLowerCase().includes('timed out'));

  // 7. Verify Header Sync Health indicator, Navbar wiring, Ping endpoint guard, and push-mmurtii.sh
  assert.ok(
    serverSrc.includes("app.post('/api/github/ping', authenticateUser, authorizeAdmin"),
    'POST /api/github/ping must require Admin auth'
  );
  assert.ok(
    diagSrc.includes('Ping GitHub API') && diagSrc.includes('runGitHubPingRequest'),
    'GitHubConnectivityDiagnostics must expose Ping GitHub API command'
  );
  assert.ok(
    logsPanelSrc.includes("case 'ping':") && logsPanelSrc.includes('API Ping Diagnostic'),
    'GitHubSyncLogsPanel must format ping log entries cleanly'
  );

  const exhaustedManual503Delays: number[] = [];
  const exhaustedManual503 = await triggerManualGitHubSync({
    owner: 'ayee71',
    repo: 'Mmurtii',
    branch: 'main',
    mode: 'push_changes',
    token: 'ghp_test_token',
    rootDir: process.cwd(),
    fetchImpl: async () => new Response(JSON.stringify({ message: 'Service Unavailable' }), { status: 503 }),
    retryOptions: {
      maxRetries: 3,
      baseDelayMs: 50,
      maxDelayMs: 500,
      jitterRatio: 0,
      sleepImpl: async (ms) => {
        exhaustedManual503Delays.push(ms);
      },
    },
  });
  assert.equal(exhaustedManual503.executed, false);
  assert.equal(exhaustedManual503.httpStatus, 503);
  assert.deepEqual(exhaustedManual503Delays, [50, 100, 200]);

  const healthIndicatorSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/admin/GitHubSyncHealthIndicator.tsx'),
    'utf8'
  );
  const navbarSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/Navbar.tsx'), 'utf8');
  assert.ok(
    healthIndicatorSrc.includes('Sync Health') &&
      healthIndicatorSrc.includes('Mmurtii') &&
      healthIndicatorSrc.includes('checkGitHubSyncStatusNow') &&
      healthIndicatorSrc.includes('runGitHubPingRequest') &&
      healthIndicatorSrc.includes('pollIntervalMs') &&
      healthIndicatorSrc.includes('emerald') &&
      healthIndicatorSrc.includes('amber') &&
      healthIndicatorSrc.includes('rose'),
    'GitHubSyncHealthIndicator must poll /api/github/ping for Mmurtii and display emerald/amber/rose states'
  );
  assert.ok(
    navbarSrc.includes('GitHubSyncHealthIndicator') && navbarSrc.includes('GitHubSyncModal'),
    'Navbar must render GitHubSyncHealthIndicator and open GitHubSyncModal'
  );
  assert.ok(
    adminSrc.includes('GitHubSyncHealthIndicator') && adminSrc.includes('setIsGitHubSyncModalOpen(true)'),
    'AdminDashboardView header must render live polling GitHubSyncHealthIndicator'
  );

  // 8. End-to-end bare-remote test of scripts/push-mmurtii.sh (verifies git reset --mixed keeps existing remote files)
  const pushScriptPath = path.join(process.cwd(), 'scripts/push-mmurtii.sh');
  execFileSync('bash', ['-n', pushScriptPath], { stdio: 'pipe' });

  const pushTestRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'seeraai-push-test-'));
  try {
    const bareRemote = path.join(pushTestRoot, 'remote.git');
    const seedRepo = path.join(pushTestRoot, 'seed');
    const freshWorkspace = path.join(pushTestRoot, 'workspace');

    execFileSync('git', ['init', '--bare', '-b', 'main', bareRemote], { stdio: 'pipe' });
    execFileSync('git', ['clone', bareRemote, seedRepo], { stdio: 'pipe' });
    fs.writeFileSync(path.join(seedRepo, 'EXISTING_REMOTE.txt'), 'keep me\n');
    execFileSync('git', ['add', 'EXISTING_REMOTE.txt'], { cwd: seedRepo, stdio: 'pipe' });
    execFileSync(
      'git',
      ['-c', 'user.name=Seed', '-c', 'user.email=seed@test.local', 'commit', '-m', 'initial remote commit'],
      { cwd: seedRepo, stdio: 'pipe' }
    );
    execFileSync('git', ['push', '-u', 'origin', 'main'], { cwd: seedRepo, stdio: 'pipe' });

    fs.mkdirSync(freshWorkspace, { recursive: true });
    fs.writeFileSync(path.join(freshWorkspace, 'EXISTING_REMOTE.txt'), 'keep me\n');
    fs.writeFileSync(path.join(freshWorkspace, 'NEW_LOCAL_1.txt'), 'one\n');
    fs.writeFileSync(path.join(freshWorkspace, 'NEW_LOCAL_2.txt'), 'two\n');

    execFileSync('bash', [pushScriptPath], {
      cwd: freshWorkspace,
      env: {
        ...process.env,
        MMURTII_REPO_URL: bareRemote,
        MMURTII_BRANCH: 'main',
        BATCH_SIZE: '1',
      },
      stdio: 'pipe',
    });

    const remoteFiles = execFileSync('git', ['ls-tree', '-r', '--name-only', 'main'], {
      cwd: bareRemote,
      encoding: 'utf8',
    })
      .trim()
      .split('\n')
      .filter(Boolean)
      .sort();

    assert.deepEqual(remoteFiles, ['EXISTING_REMOTE.txt', 'NEW_LOCAL_1.txt', 'NEW_LOCAL_2.txt']);
  } finally {
    fs.rmSync(pushTestRoot, { recursive: true, force: true });
  }

  console.log('✓ All GitHub Sync Diagnostics, Ping, Health Indicator & Push Helper checks passed!');
}

run().catch((err) => {
  console.error('Test failure:', err);
  process.exit(1);
});
