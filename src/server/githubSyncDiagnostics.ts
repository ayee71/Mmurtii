import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const OWNER_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPO_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const BRANCH_REGEX = /^[A-Za-z0-9._/-]{1,100}$/;

export type GitHubSyncHealthStatus =
  | 'unchecked'
  | 'synced'
  | 'changes_pending'
  | 'access_denied'
  | 'payload_risk'
  | 'error';

export type PermissionDiagnosticCode =
  | 'ok'
  | 'repo_not_found_or_private'
  | 'token_missing_for_write'
  | 'token_forbidden_or_scope'
  | 'rate_limited'
  | 'network_error'
  | 'payload_limit_risk';

export interface GitHubPendingFileItem {
  path: string;
  sizeBytes: number;
  modifiedAt: string;
  changeType: 'modified' | 'untracked' | 'added' | 'deleted' | 'workspace_file';
  gitCode?: string;
}

export interface GitHubWorkspaceScan {
  hasLocalGit: boolean;
  hasGitBinary: boolean;
  gitRemoteOrigin: string | null;
  gitDirtyCount: number | null;
  pendingFilesSource: 'git_status' | 'workspace_snapshot_no_git';
  pendingFiles: GitHubPendingFileItem[];
  pendingFilesTotalCount: number;
  pendingFilesTruncated: boolean;
  totalFiles: number;
  totalBytes: number;
  totalSizeMb: number;
  aistudioAssetsCount: number;
  aistudioAssetsBytes: number;
  aistudioAssetsSizeMb: number;
  payloadRisk: boolean;
  scannedAt: string;
}

export interface GitHubWorkflowRunSummary {
  id: number;
  name: string;
  status: string | null;
  conclusion: string | null;
  htmlUrl: string;
  createdAt: string;
  headBranch: string | null;
}

export interface GitHubConnectivityProbe {
  ok: boolean;
  endpoint: string;
  roundtripMs: number;
  message: string;
}

export interface GitHubSyncStatusPayload {
  ok: boolean;
  owner: string;
  repo: string;
  branch: string;
  repoFullName: string;
  status: GitHubSyncHealthStatus;
  permissionCode: PermissionDiagnosticCode;
  summary: string;
  lastCheckedAt: string;
  lastSuccessfulSyncAt: string | null;
  roundtripMs: number;
  connectivity: GitHubConnectivityProbe;
  tokenConfiguredOnServer: boolean;
  httpStatus: number | null;
  rateLimitRemaining: number | null;
  repoMetadata: {
    exists: boolean;
    private: boolean | null;
    defaultBranch: string | null;
    pushedAt: string | null;
    htmlUrl: string;
    permissions: {
      admin: boolean;
      push: boolean;
      pull: boolean;
    } | null;
  };
  branchExists: boolean | null;
  pagesStatus: {
    enabled: boolean;
    htmlUrl: string | null;
    buildType: string | null;
  } | null;
  latestWorkflowRun: GitHubWorkflowRunSummary | null;
  workspace: GitHubWorkspaceScan;
  remediationSteps: string[];
  error: string | null;
  retried503Count?: number;
}

export interface ManualSyncResult {
  ok: boolean;
  executed: boolean;
  blocked: boolean;
  mode: 'push_changes' | 'workflow_dispatch' | 'verify_and_guide';
  owner: string;
  repo: string;
  branch: string;
  httpStatus: number | null;
  message: string;
  remediationSteps: string[];
  recommendedCommand: string;
  actionsUrl: string;
  triggeredAt: string;
  lastSuccessfulSyncAt?: string | null;
  latestStatus?: GitHubSyncStatusPayload;
}

export type AuthTokenHealthStatus =
  | 'healthy'
  | 'insufficient_scope'
  | 'invalid_or_expired'
  | 'not_configured'
  | 'network_error';

export interface GitHubNetworkDiagnosticResult {
  ok: boolean;
  checkedAt: string;
  owner: string;
  repo: string;
  branch: string;
  repoFullName: string;
  connection: {
    connected: boolean;
    endpoint: string;
    apiReachable: boolean;
    repoAccessible: boolean;
    httpStatus: number | null;
    rateLimitHttpStatus: number | null;
    roundtripMs: number;
    retried503Count: number;
    message: string;
  };
  rateLimits: {
    limit: number | null;
    remaining: number | null;
    used: number | null;
    resetAt: string | null;
    searchRemaining: number | null;
    graphqlRemaining: number | null;
  };
  tokenHealth: {
    configuredOnServer: boolean;
    status: AuthTokenHealthStatus;
    tokenKind: 'fine_grained_pat' | 'classic_pat' | 'oauth_or_app' | 'none';
    scopes: string[];
    repoPermissions: {
      admin: boolean;
      push: boolean;
      pull: boolean;
    } | null;
    summary: string;
    remediationSteps: string[];
  };
  syncStatus: GitHubSyncStatusPayload;
}

export type GitHubPingClassification =
  | 'ok'
  | 'timeout'
  | 'transient_503'
  | 'persistent_503'
  | 'rate_limited'
  | 'auth_error'
  | 'http_error'
  | 'network_error';

export interface GitHubPingProbeDetail {
  endpoint: string;
  httpStatus: number | null;
  latencyMs: number;
  timedOut: boolean;
  is503: boolean;
  githubRequestId: string | null;
  error: string | null;
}

export interface GitHubPingResult {
  ok: boolean;
  checkedAt: string;
  owner: string;
  repo: string;
  branch: string;
  repoFullName: string;
  endpoint: string;
  classification: GitHubPingClassification;
  latencyMs: number;
  timeoutMs: number;
  timedOut: boolean;
  is503: boolean;
  isTransient503: boolean;
  httpStatus: number | null;
  rateLimitRemaining: number | null;
  rateLimitLimit: number | null;
  githubRequestId: string | null;
  probe1: GitHubPingProbeDetail;
  probe2: GitHubPingProbeDetail | null;
  message: string;
  error: string | null;
}

export interface GitHubSyncLogEntry {
  id: string;
  timestamp: string;
  action: 'connectivity_check' | 'network_diagnostic' | 'ping' | 'push_changes' | 'workflow_dispatch' | 'sync_status';
  owner: string;
  repo: string;
  branch: string;
  repoFullName: string;
  outcome: 'success' | 'failed' | 'blocked';
  httpStatus: number | null;
  roundtripMs: number | null;
  fileDiffCount: number;
  diffBreakdown: {
    modified: number;
    untracked: number;
    added: number;
    deleted: number;
    workspaceFiles: number;
  };
  retried503Count: number;
  errorMessage: string | null;
  summary: string;
  actorEmail?: string | null;
}

export function validateGitHubOwnerRepo(
  ownerRaw: unknown,
  repoRaw: unknown,
  branchRaw?: unknown
): { valid: boolean; owner: string; repo: string; branch: string; reason?: string } {
  const owner = typeof ownerRaw === 'string' ? ownerRaw.trim() : '';
  const repo = typeof repoRaw === 'string' ? repoRaw.trim() : '';
  const branch = typeof branchRaw === 'string' && branchRaw.trim() ? branchRaw.trim() : 'main';

  if (!owner || !OWNER_REGEX.test(owner) || owner.includes('..')) {
    return {
      valid: false,
      owner,
      repo,
      branch,
      reason: 'Invalid GitHub owner/username format.',
    };
  }
  if (!repo || !REPO_REGEX.test(repo) || repo.includes('..')) {
    return {
      valid: false,
      owner,
      repo,
      branch,
      reason: 'Invalid GitHub repository name format.',
    };
  }
  if (
    !BRANCH_REGEX.test(branch) ||
    branch.includes('..') ||
    branch.startsWith('/') ||
    branch.endsWith('/') ||
    branch.includes('//')
  ) {
    return {
      valid: false,
      owner,
      repo,
      branch,
      reason: 'Invalid Git branch name format.',
    };
  }

  return { valid: true, owner, repo, branch };
}

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.next',
  '.cache',
]);

function shouldSkipFile(name: string): boolean {
  if (name === '.DS_Store') return true;
  if (name.endsWith('.log')) return true;
  if (name.startsWith('.env') && name !== '.env.example') return true;
  return false;
}

function mapGitPorcelainCode(code: string): GitHubPendingFileItem['changeType'] {
  if (code === '??') return 'untracked';
  if (code.includes('D')) return 'deleted';
  if (code.includes('A')) return 'added';
  return 'modified';
}

export async function inspectWorkspaceForGitHubSync(
  rootDir: string = process.cwd()
): Promise<GitHubWorkspaceScan> {
  const scannedAt = new Date().toISOString();
  const hasLocalGit = fs.existsSync(path.join(rootDir, '.git'));

  let hasGitBinary = false;
  let gitRemoteOrigin: string | null = null;
  let gitDirtyCount: number | null = null;
  const gitPendingFiles: GitHubPendingFileItem[] = [];

  try {
    await execFileAsync('git', ['--version'], { cwd: rootDir, timeout: 2500 });
    hasGitBinary = true;
    if (hasLocalGit) {
      try {
        const remoteRes = await execFileAsync('git', ['remote', 'get-url', 'origin'], {
          cwd: rootDir,
          timeout: 2500,
        });
        const rawRemote = remoteRes.stdout.trim();
        // Redact any embedded userinfo credentials if present
        gitRemoteOrigin = rawRemote.replace(/https?:\/\/[^/@]+@/i, 'https://');
      } catch {
        gitRemoteOrigin = null;
      }

      try {
        const statusRes = await execFileAsync('git', ['status', '--porcelain', '-uall'], {
          cwd: rootDir,
          timeout: 4000,
        });
        const lines = statusRes.stdout
          .split('\n')
          .map((l) => l.trimEnd())
          .filter(Boolean);
        gitDirtyCount = lines.length;
        for (const line of lines) {
          const code = line.slice(0, 2);
          let relPath = line.slice(3).trim();
          if (relPath.includes(' -> ')) {
            relPath = relPath.split(' -> ').pop()!.trim();
          }
          if (relPath.startsWith('"') && relPath.endsWith('"')) {
            relPath = relPath.slice(1, -1);
          }
          const fullPath = path.resolve(rootDir, relPath);
          let sizeBytes = 0;
          let modifiedAt = scannedAt;
          try {
            const stat = fs.statSync(fullPath);
            sizeBytes = stat.size;
            modifiedAt = stat.mtime.toISOString();
          } catch {
            // Deleted or moved file
          }
          gitPendingFiles.push({
            path: relPath.replace(/\\/g, '/'),
            sizeBytes,
            modifiedAt,
            changeType: mapGitPorcelainCode(code),
            gitCode: code,
          });
        }
      } catch {
        gitDirtyCount = null;
      }
    }
  } catch {
    hasGitBinary = false;
  }

  let totalFiles = 0;
  let totalBytes = 0;
  let aistudioAssetsCount = 0;
  let aistudioAssetsBytes = 0;
  const workspaceFiles: GitHubPendingFileItem[] = [];

  const stack: string[] = [rootDir];
  const aistudioAssetsPrefix = path.join(rootDir, 'public', 'assets', 'aistudio');

  while (stack.length > 0) {
    const currentDir = stack.pop()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) {
          stack.push(path.join(currentDir, entry.name));
        }
        continue;
      }
      if (!entry.isFile() || shouldSkipFile(entry.name)) {
        continue;
      }
      const fullPath = path.join(currentDir, entry.name);
      try {
        const stat = fs.statSync(fullPath);
        totalFiles += 1;
        totalBytes += stat.size;
        if (fullPath.startsWith(aistudioAssetsPrefix)) {
          aistudioAssetsCount += 1;
          aistudioAssetsBytes += stat.size;
        }
        const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
        workspaceFiles.push({
          path: relPath,
          sizeBytes: stat.size,
          modifiedAt: stat.mtime.toISOString(),
          changeType: 'workspace_file',
        });
      } catch {
        // Ignore unreadable transient files
      }
    }
  }

  const MAX_RETURNED_PENDING_FILES = 200;
  const pendingFilesSource: GitHubWorkspaceScan['pendingFilesSource'] = hasLocalGit
    ? 'git_status'
    : 'workspace_snapshot_no_git';

  const rawPendingList = hasLocalGit ? gitPendingFiles : workspaceFiles;
  rawPendingList.sort((a, b) => {
    const tDiff = Date.parse(b.modifiedAt) - Date.parse(a.modifiedAt);
    if (!Number.isNaN(tDiff) && tDiff !== 0) return tDiff;
    return a.path.localeCompare(b.path);
  });

  const pendingFilesTotalCount = rawPendingList.length;
  const pendingFilesTruncated = pendingFilesTotalCount > MAX_RETURNED_PENDING_FILES;
  const pendingFiles = rawPendingList.slice(0, MAX_RETURNED_PENDING_FILES);

  const totalSizeMb = Number((totalBytes / (1024 * 1024)).toFixed(2));
  const aistudioAssetsSizeMb = Number((aistudioAssetsBytes / (1024 * 1024)).toFixed(2));
  // AI Studio GitHub sync has been observed throwing 503 when syncing ~700+ files / ~30MB+
  const payloadRisk = totalFiles >= 400 || totalSizeMb >= 25;

  return {
    hasLocalGit,
    hasGitBinary,
    gitRemoteOrigin,
    gitDirtyCount,
    pendingFilesSource,
    pendingFiles,
    pendingFilesTotalCount,
    pendingFilesTruncated,
    totalFiles,
    totalBytes,
    totalSizeMb,
    aistudioAssetsCount,
    aistudioAssetsBytes,
    aistudioAssetsSizeMb,
    payloadRisk,
    scannedAt,
  };
}

export interface ServerRetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  backoffFactor?: number;
  jitterRatio?: number;
  sleepImpl?: (ms: number) => Promise<void>;
}

function defaultServerSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function computeServer503BackoffDelayMs(
  attemptIndex: number,
  options: {
    baseDelayMs?: number;
    maxDelayMs?: number;
    backoffFactor?: number;
    jitterRatio?: number;
    retryAfterHeader?: string | null;
    randomFn?: () => number;
  } = {}
): number {
  const baseDelayMs = Math.max(10, options.baseDelayMs ?? 400);
  const maxDelayMs = Math.max(baseDelayMs, options.maxDelayMs ?? 6400);
  const backoffFactor = Math.max(1.1, options.backoffFactor ?? 2);
  const jitterRatio = Math.min(0.5, Math.max(0, options.jitterRatio ?? 0.15));

  if (options.retryAfterHeader) {
    const retrySeconds = Number(options.retryAfterHeader.trim());
    if (Number.isFinite(retrySeconds) && retrySeconds > 0) {
      return Math.min(Math.max(maxDelayMs, 15000), Math.round(retrySeconds * 1000));
    }
  }

  const exponentialDelay = Math.min(maxDelayMs, Math.round(baseDelayMs * Math.pow(backoffFactor, attemptIndex)));
  if (jitterRatio === 0) {
    return exponentialDelay;
  }
  const rand = (options.randomFn ?? Math.random)();
  const jitter = Math.round(exponentialDelay * jitterRatio * rand);
  return Math.min(maxDelayMs, exponentialDelay + jitter);
}

async function fetchGitHubJson(
  url: string,
  token: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
    retryOptions?: ServerRetryOptions;
  } = {}
): Promise<{
  httpStatus: number | null;
  data: any;
  rateLimitLimit: number | null;
  rateLimitRemaining: number | null;
  rateLimitUsed: number | null;
  rateLimitResetAt: string | null;
  oauthScopes: string[];
  githubRequestId: string | null;
  timedOut: boolean;
  error: string | null;
  retried503Count: number;
  retryDelaysMs: number[];
}> {
  const fetcher = options.fetchImpl || fetch;
  const sleeper = options.retryOptions?.sleepImpl || defaultServerSleep;
  const maxRetries = Math.max(0, Math.min(5, options.retryOptions?.maxRetries ?? 3));
  const timeoutMs = Math.max(200, Math.min(30000, options.timeoutMs ?? 8000));
  const retryDelaysMs: number[] = [];

  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'SeeraAI-Pro-GitHub-Sync-Monitor/1.0',
        'X-GitHub-Api-Version': '2022-11-28',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }

      const res = await fetcher(url, {
        method: options.method || 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      const parseNumHeader = (name: string): number | null => {
        const raw = res.headers.get(name);
        return raw !== null && raw.trim() !== '' && !Number.isNaN(Number(raw)) ? Number(raw) : null;
      };
      const rateLimitLimit = parseNumHeader('x-ratelimit-limit');
      const rateLimitRemaining = parseNumHeader('x-ratelimit-remaining');
      const rateLimitUsed = parseNumHeader('x-ratelimit-used');
      const rlResetSec = parseNumHeader('x-ratelimit-reset');
      const rateLimitResetAt =
        rlResetSec !== null && rlResetSec > 0 ? new Date(rlResetSec * 1000).toISOString() : null;
      const rawScopes = res.headers.get('x-oauth-scopes') || '';
      const oauthScopes = rawScopes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const githubRequestId = res.headers.get('x-github-request-id') || null;
      const retryAfterHeader = res.headers.get('retry-after');

      let data: any = null;
      const text = await res.text();
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text.slice(0, 300) };
        }
      }

      if (res.status === 503 && attempt < maxRetries) {
        const delayMs = computeServer503BackoffDelayMs(attempt, {
          baseDelayMs: options.retryOptions?.baseDelayMs,
          maxDelayMs: options.retryOptions?.maxDelayMs,
          backoffFactor: options.retryOptions?.backoffFactor,
          jitterRatio: options.retryOptions?.jitterRatio,
          retryAfterHeader,
        });
        retryDelaysMs.push(delayMs);
        clearTimeout(timeout);
        await sleeper(delayMs);
        continue;
      }

      return {
        httpStatus: res.status,
        data,
        rateLimitLimit,
        rateLimitRemaining,
        rateLimitUsed,
        rateLimitResetAt,
        oauthScopes,
        githubRequestId,
        timedOut: false,
        error: res.ok ? null : data?.message || `GitHub API returned HTTP ${res.status}`,
        retried503Count: retryDelaysMs.length,
        retryDelaysMs,
      };
    } catch (err: any) {
      const timedOut =
        err?.name === 'AbortError' ||
        String(err?.message || '').toLowerCase().includes('aborted') ||
        String(err?.message || '').toLowerCase().includes('timeout');
      return {
        httpStatus: null,
        data: null,
        rateLimitLimit: null,
        rateLimitRemaining: null,
        rateLimitUsed: null,
        rateLimitResetAt: null,
        oauthScopes: [],
        githubRequestId: null,
        timedOut,
        error: timedOut
          ? `GitHub API request timed out (${timeoutMs}ms).`
          : err?.message || 'Network request failed.',
        retried503Count: retryDelaysMs.length,
        retryDelaysMs,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

export async function checkGitHubRepositorySyncStatus(params: {
  owner: string;
  repo: string;
  branch?: string;
  token?: string;
  rootDir?: string;
  fetchImpl?: typeof fetch;
  persistedLastSuccessfulSyncAt?: string | null;
  retryOptions?: ServerRetryOptions;
}): Promise<GitHubSyncStatusPayload> {
  const startedMs = Date.now();
  const validation = validateGitHubOwnerRepo(params.owner, params.repo, params.branch);
  const now = new Date().toISOString();
  const workspace = await inspectWorkspaceForGitHubSync(params.rootDir || process.cwd());

  if (!validation.valid) {
    const roundtripMs = Date.now() - startedMs;
    return {
      ok: false,
      owner: validation.owner,
      repo: validation.repo,
      branch: validation.branch,
      repoFullName: `${validation.owner}/${validation.repo}`,
      status: 'error',
      permissionCode: 'network_error',
      summary: validation.reason || 'Invalid repository specification.',
      lastCheckedAt: now,
      lastSuccessfulSyncAt: params.persistedLastSuccessfulSyncAt || null,
      roundtripMs,
      connectivity: {
        ok: false,
        endpoint: 'https://api.github.com',
        roundtripMs,
        message: validation.reason || 'Invalid repository specification.',
      },
      tokenConfiguredOnServer: Boolean(params.token?.trim()),
      httpStatus: null,
      rateLimitRemaining: null,
      repoMetadata: {
        exists: false,
        private: null,
        defaultBranch: null,
        pushedAt: null,
        htmlUrl: `https://github.com/${encodeURIComponent(validation.owner)}/${encodeURIComponent(validation.repo)}`,
        permissions: null,
      },
      branchExists: null,
      pagesStatus: null,
      latestWorkflowRun: null,
      workspace,
      remediationSteps: ['Enter a valid GitHub username/organization and repository name (letters, numbers, ".", "_", "-").'],
      error: validation.reason || 'Invalid repository specification.',
    };
  }

  const { owner, repo, branch } = validation;
  const repoFullName = `${owner}/${repo}`;
  const token = (params.token ?? process.env.GITHUB_TOKEN ?? '').trim();
  const tokenConfiguredOnServer = token.length > 0;
  const repoHtmlUrl = `https://github.com/${owner}/${repo}`;
  const fetchImpl = params.fetchImpl;
  const retryOptions = params.retryOptions;
  const repoEndpoint = `https://api.github.com/repos/${owner}/${repo}`;

  const apiStartMs = Date.now();
  const repoRes = await fetchGitHubJson(repoEndpoint, token, { fetchImpl, retryOptions });
  const roundtripMs = Math.max(1, Date.now() - apiStartMs);

  if (repoRes.httpStatus === null) {
    return {
      ok: false,
      owner,
      repo,
      branch,
      repoFullName,
      status: 'error',
      permissionCode: 'network_error',
      summary: repoRes.error || 'Could not reach api.github.com.',
      lastCheckedAt: now,
      lastSuccessfulSyncAt: params.persistedLastSuccessfulSyncAt || null,
      roundtripMs,
      connectivity: {
        ok: false,
        endpoint: repoEndpoint,
        roundtripMs,
        message: repoRes.error || 'Network connection to api.github.com failed.',
      },
      tokenConfiguredOnServer,
      httpStatus: null,
      rateLimitRemaining: repoRes.rateLimitRemaining,
      repoMetadata: {
        exists: false,
        private: null,
        defaultBranch: null,
        pushedAt: null,
        htmlUrl: repoHtmlUrl,
        permissions: null,
      },
      branchExists: null,
      pagesStatus: null,
      latestWorkflowRun: null,
      workspace,
      remediationSteps: [
        'Check server outbound internet access to https://api.github.com.',
        'Click "Retry Sync" after network connectivity is restored.',
      ],
      error: repoRes.error,
    };
  }

  if (repoRes.httpStatus === 404) {
    return {
      ok: true,
      owner,
      repo,
      branch,
      repoFullName,
      status: 'access_denied',
      permissionCode: 'repo_not_found_or_private',
      summary: tokenConfiguredOnServer
        ? `GitHub returned HTTP 404 for ${repoFullName}: repository does not exist or the server token lacks access.`
        : `GitHub returned HTTP 404 for ${repoFullName}: repository either does not exist yet or is Private (no server GITHUB_TOKEN configured).`,
      lastCheckedAt: now,
      lastSuccessfulSyncAt: params.persistedLastSuccessfulSyncAt || null,
      roundtripMs,
      connectivity: {
        ok: false,
        endpoint: repoEndpoint,
        roundtripMs,
        message: `GitHub API reachable (${roundtripMs}ms), but ${repoFullName} returned HTTP 404 (not found or private access denied).`,
      },
      tokenConfiguredOnServer,
      httpStatus: 404,
      rateLimitRemaining: repoRes.rateLimitRemaining,
      repoMetadata: {
        exists: false,
        private: null,
        defaultBranch: null,
        pushedAt: null,
        htmlUrl: repoHtmlUrl,
        permissions: null,
      },
      branchExists: false,
      pagesStatus: null,
      latestWorkflowRun: null,
      workspace,
      remediationSteps: [
        `Confirm https://github.com/${repoFullName} exists (or create it at https://github.com/new).`,
        'Open GitHub Settings -> Applications -> Installed GitHub Apps (AI Studio) and grant Repository access to this repository.',
        'If the repository is Private, add a server-side GITHUB_TOKEN with repo + workflow scope in AI Studio Settings -> Secrets.',
      ],
      error: repoRes.error || 'Repository not found or access denied',
    };
  }

  if (repoRes.httpStatus === 401 || repoRes.httpStatus === 403) {
    const isRateLimited = repoRes.rateLimitRemaining === 0 || String(repoRes.error || '').toLowerCase().includes('rate limit');
    return {
      ok: true,
      owner,
      repo,
      branch,
      repoFullName,
      status: 'access_denied',
      permissionCode: isRateLimited ? 'rate_limited' : 'token_forbidden_or_scope',
      summary: isRateLimited
        ? 'GitHub API rate limit reached for unauthenticated requests. Add a server-side GITHUB_TOKEN to raise the limit.'
        : `GitHub returned HTTP ${repoRes.httpStatus}: token lacks permission or access was rejected.`,
      lastCheckedAt: now,
      lastSuccessfulSyncAt: params.persistedLastSuccessfulSyncAt || null,
      roundtripMs,
      connectivity: {
        ok: false,
        endpoint: repoEndpoint,
        roundtripMs,
        message: isRateLimited
          ? `GitHub API rate limit exhausted (HTTP ${repoRes.httpStatus}, ${roundtripMs}ms).`
          : `GitHub API rejected credentials/permissions (HTTP ${repoRes.httpStatus}, ${roundtripMs}ms).`,
      },
      tokenConfiguredOnServer,
      httpStatus: repoRes.httpStatus,
      rateLimitRemaining: repoRes.rateLimitRemaining,
      repoMetadata: {
        exists: false,
        private: null,
        defaultBranch: null,
        pushedAt: null,
        htmlUrl: repoHtmlUrl,
        permissions: null,
      },
      branchExists: null,
      pagesStatus: null,
      latestWorkflowRun: null,
      workspace,
      remediationSteps: isRateLimited
        ? ['Wait for rate limit reset or add GITHUB_TOKEN in AI Studio Settings -> Secrets.']
        : [
            'Verify GITHUB_TOKEN has repo and workflow permissions and is not expired.',
            `Check Repository Settings -> Actions -> General on ${repoFullName} and select Read and write permissions.`,
          ],
      error: repoRes.error,
    };
  }

  if (repoRes.httpStatus >= 400 || !repoRes.data) {
    const is503 = repoRes.httpStatus === 503;
    return {
      ok: false,
      owner,
      repo,
      branch,
      repoFullName,
      status: 'error',
      permissionCode: 'network_error',
      summary: is503
        ? `GitHub returned HTTP 503 Service Unavailable for ${repoFullName} even after ${repoRes.retried503Count} exponential-backoff retries.`
        : `GitHub returned HTTP ${repoRes.httpStatus} while inspecting ${repoFullName}.`,
      lastCheckedAt: now,
      lastSuccessfulSyncAt: params.persistedLastSuccessfulSyncAt || null,
      roundtripMs,
      connectivity: {
        ok: false,
        endpoint: repoEndpoint,
        roundtripMs,
        message: is503
          ? `GitHub returned HTTP 503 Service Unavailable after ${repoRes.retried503Count} exponential-backoff retries (${roundtripMs}ms).`
          : `GitHub returned unexpected HTTP ${repoRes.httpStatus} (${roundtripMs}ms).`,
      },
      tokenConfiguredOnServer,
      httpStatus: repoRes.httpStatus,
      rateLimitRemaining: repoRes.rateLimitRemaining,
      repoMetadata: {
        exists: false,
        private: null,
        defaultBranch: null,
        pushedAt: null,
        htmlUrl: repoHtmlUrl,
        permissions: null,
      },
      branchExists: null,
      pagesStatus: null,
      latestWorkflowRun: null,
      workspace,
      remediationSteps: is503
        ? [
            'GitHub returned 503 Service Unavailable; wait briefly and click "Retry Sync", or push via batched CLI helper:',
            `MMURTII_REPO_URL=https://github.com/${repoFullName}.git MMURTII_BRANCH=${branch} bash scripts/push-mmurtii.sh`,
          ]
        : ['Inspect the HTTP status returned by GitHub and retry.'],
      error: repoRes.error,
      retried503Count: repoRes.retried503Count,
    };
  }

  // Repo is accessible (HTTP 200) -> inspect branch, latest workflow run, and Pages status
  const [branchRes, runsRes, pagesRes] = await Promise.all([
    fetchGitHubJson(`https://api.github.com/repos/${owner}/${repo}/branches/${encodeURIComponent(branch)}`, token, { fetchImpl, retryOptions }),
    fetchGitHubJson(`https://api.github.com/repos/${owner}/${repo}/actions/runs?per_page=1`, token, { fetchImpl, retryOptions }),
    tokenConfiguredOnServer
      ? fetchGitHubJson(`https://api.github.com/repos/${owner}/${repo}/pages`, token, { fetchImpl, retryOptions })
      : Promise.resolve({ httpStatus: null, data: null, rateLimitRemaining: null, error: null, retried503Count: 0, retryDelaysMs: [] }),
  ]);

  const branchExists = branchRes.httpStatus === 200;
  const rawRun = Array.isArray(runsRes.data?.workflow_runs) ? runsRes.data.workflow_runs[0] : null;
  const latestWorkflowRun: GitHubWorkflowRunSummary | null = rawRun
    ? {
        id: Number(rawRun.id),
        name: String(rawRun.name || 'Workflow Run'),
        status: rawRun.status || null,
        conclusion: rawRun.conclusion || null,
        htmlUrl: String(rawRun.html_url || `${repoHtmlUrl}/actions`),
        createdAt: String(rawRun.created_at || ''),
        headBranch: rawRun.head_branch || null,
      }
    : null;

  const pagesStatus =
    pagesRes.httpStatus === 200 && pagesRes.data
      ? {
          enabled: true,
          htmlUrl: pagesRes.data.html_url || null,
          buildType: pagesRes.data.build_type || null,
        }
      : pagesRes.httpStatus === 404
        ? { enabled: false, htmlUrl: null, buildType: null }
        : null;

  const permissions = repoRes.data.permissions
    ? {
        admin: Boolean(repoRes.data.permissions.admin),
        push: Boolean(repoRes.data.permissions.push),
        pull: Boolean(repoRes.data.permissions.pull),
      }
    : null;

  const pushedAt: string | null = repoRes.data.pushed_at ? String(repoRes.data.pushed_at) : null;
  const persistedTs = params.persistedLastSuccessfulSyncAt || null;
  let lastSuccessfulSyncAt: string | null = pushedAt;
  if (persistedTs && (!lastSuccessfulSyncAt || Date.parse(persistedTs) > Date.parse(lastSuccessfulSyncAt))) {
    lastSuccessfulSyncAt = persistedTs;
  }

  const remediationSteps: string[] = [];
  let status: GitHubSyncHealthStatus = 'synced';
  let permissionCode: PermissionDiagnosticCode = 'ok';
  let summary = `Repository ${repoFullName} is accessible (HTTP 200).`;

  if (workspace.payloadRisk) {
    status = 'payload_risk';
    permissionCode = 'payload_limit_risk';
    summary = `Repository ${repoFullName} is accessible, but workspace has ${workspace.totalFiles} files (${workspace.totalSizeMb} MB), which risks AI Studio Sync 503 timeouts. Use batched sync (scripts/push-mmurtii.sh).`;
    remediationSteps.push(
      `Workspace contains ${workspace.totalFiles} syncable files (${workspace.totalSizeMb} MB), including ${workspace.aistudioAssetsCount} files (${workspace.aistudioAssetsSizeMb} MB) in public/assets/aistudio/.`,
      'Run bash scripts/push-mmurtii.sh from a terminal with Git access to push in safe 80-file batches without hitting 503.'
    );
  } else if (!tokenConfiguredOnServer) {
    status = 'changes_pending';
    permissionCode = 'token_missing_for_write';
    summary = `Repository ${repoFullName} is publicly readable (HTTP 200), but server-side GITHUB_TOKEN is not set so automated server push/dispatch cannot authenticate writes.`;
    remediationSteps.push(
      'Add a fine-grained or classic GITHUB_TOKEN (repo + workflow permissions) in AI Studio Settings -> Secrets to enable server-triggered push & workflow dispatch.',
      'Or run bash scripts/push-mmurtii.sh locally to push directly to GitHub.'
    );
  } else if (permissions && !permissions.push) {
    status = 'access_denied';
    permissionCode = 'token_forbidden_or_scope';
    summary = `Server GITHUB_TOKEN can read ${repoFullName}, but lacks write/push permissions.`;
    remediationSteps.push(
      'Regenerate GITHUB_TOKEN with Contents: Read and write & Actions/Workflows: Read and write permissions.'
    );
  } else if (!workspace.hasLocalGit || (workspace.gitDirtyCount !== null && workspace.gitDirtyCount > 0)) {
    status = 'changes_pending';
    permissionCode = 'ok';
    summary = !workspace.hasLocalGit
      ? `Repository ${repoFullName} is accessible with write token. Local container workspace is not a .git clone; use AI Studio Sync or scripts/push-mmurtii.sh to push ${workspace.pendingFilesTotalCount} workspace files.`
      : `Repository ${repoFullName} is accessible. ${workspace.gitDirtyCount} local git file change(s) pending push.`;
  } else if (!branchExists) {
    status = 'changes_pending';
    summary = `Repository ${repoFullName} is accessible, but branch "${branch}" does not exist yet on remote.`;
    remediationSteps.push(`Push initial commit to branch "${branch}" (for example via bash scripts/push-mmurtii.sh).`);
  }

  if (latestWorkflowRun && (latestWorkflowRun.conclusion === 'failure' || latestWorkflowRun.conclusion === 'action_required')) {
    remediationSteps.push(
      `Latest GitHub Actions run "${latestWorkflowRun.name}" ended with "${latestWorkflowRun.conclusion}". If it failed with "Branch ${branch} is not allowed to deploy to github-pages due to environment protection rules", open https://github.com/${repoFullName}/settings/environments -> github-pages -> Deployment branches and tags and allow "${branch}" and "gh-pages" (or push updated .github/workflows/deploy-pages.yml and set Pages source to gh-pages branch).`
    );
  }

  return {
    ok: true,
    owner,
    repo,
    branch,
    repoFullName,
    status,
    permissionCode,
    summary,
    lastCheckedAt: now,
    lastSuccessfulSyncAt,
    roundtripMs,
    connectivity: {
      ok: true,
      endpoint: repoEndpoint,
      roundtripMs,
      message: `Connected to ${repoFullName} via GitHub API (HTTP ${repoRes.httpStatus} · ${roundtripMs}ms).`,
    },
    tokenConfiguredOnServer,
    httpStatus: repoRes.httpStatus,
    rateLimitRemaining: repoRes.rateLimitRemaining,
    repoMetadata: {
      exists: true,
      private: Boolean(repoRes.data.private),
      defaultBranch: repoRes.data.default_branch || null,
      pushedAt,
      htmlUrl: String(repoRes.data.html_url || repoHtmlUrl),
      permissions,
    },
    branchExists,
    pagesStatus,
    latestWorkflowRun,
    workspace,
    remediationSteps,
    error: null,
    retried503Count: repoRes.retried503Count + branchRes.retried503Count + runsRes.retried503Count + pagesRes.retried503Count,
  };
}

export async function pushWorkspaceViaTempGitRepo(params: {
  rootDir: string;
  remoteUrl: string;
  branch: string;
  token: string;
  retryOptions?: ServerRetryOptions;
}): Promise<{ pushedFilesCount: number; batchesCount: number; retried503Count: number }> {
  const { rootDir, remoteUrl, branch, token, retryOptions } = params;
  const basicCreds = token ? Buffer.from(`x-access-token:${token}`).toString('base64') : '';
  const authGitArgs = basicCreds ? ['-c', `http.extraheader=AUTHORIZATION: basic ${basicCreds}`] : [];
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seeraai-manual-push-'));
  const gitEnv = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  const pushSleeper = retryOptions?.sleepImpl || defaultServerSleep;
  const pushMaxRetries = Math.max(0, Math.min(5, retryOptions?.maxRetries ?? 3));

  let retried503Count = 0;

  try {
    let remoteBranchExists = false;
    try {
      await execFileAsync('git', [...authGitArgs, 'ls-remote', '--exit-code', '--heads', remoteUrl, branch], {
        timeout: 15000,
        env: gitEnv,
      });
      remoteBranchExists = true;
    } catch {
      remoteBranchExists = false;
    }

    if (remoteBranchExists) {
      await execFileAsync(
        'git',
        [...authGitArgs, 'clone', '--depth', '1', '--branch', branch, remoteUrl, tempDir],
        { timeout: 60000, env: gitEnv }
      );
    } else {
      await execFileAsync('git', ['init', '-b', branch], { cwd: tempDir, timeout: 10000, env: gitEnv });
      await execFileAsync('git', ['remote', 'add', 'origin', remoteUrl], { cwd: tempDir, timeout: 5000, env: gitEnv });
    }

    await execFileAsync('git', ['config', 'user.name', 'SeeraAI Sync'], { cwd: tempDir, timeout: 5000 });
    await execFileAsync('git', ['config', 'user.email', 'sync@seeraai.local'], { cwd: tempDir, timeout: 5000 });
    await execFileAsync('git', ['config', 'http.postBuffer', '524288000'], { cwd: tempDir, timeout: 5000 });

    // Collect workspace relative paths (honoring IGNORED_DIRS and shouldSkipFile)
    const workspaceRelPaths = new Set<string>();
    const stack: string[] = [rootDir];
    while (stack.length > 0) {
      const current = stack.pop()!;
      const entries = fs.readdirSync(current, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (!IGNORED_DIRS.has(entry.name)) {
            stack.push(path.join(current, entry.name));
          }
          continue;
        }
        if (!entry.isFile() || shouldSkipFile(entry.name)) continue;
        const srcPath = path.join(current, entry.name);
        const relPath = path.relative(rootDir, srcPath).replace(/\\/g, '/');
        workspaceRelPaths.add(relPath);
        const destPath = path.join(tempDir, relPath);
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.copyFileSync(srcPath, destPath);
      }
    }

    // Remove tracked/existing files in tempDir that were removed from workspace
    const tempStack: string[] = [tempDir];
    while (tempStack.length > 0) {
      const current = tempStack.pop()!;
      const entries = fs.readdirSync(current, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name === '.git') continue;
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          tempStack.push(full);
          continue;
        }
        if (entry.isFile()) {
          const rel = path.relative(tempDir, full).replace(/\\/g, '/');
          if (!workspaceRelPaths.has(rel)) {
            fs.rmSync(full, { force: true });
          }
        }
      }
    }

    const lsRes = await execFileAsync(
      'git',
      ['ls-files', '--modified', '--deleted', '--others', '--exclude-standard'],
      { cwd: tempDir, timeout: 15000, maxBuffer: 10 * 1024 * 1024 }
    );
    const changedFiles = lsRes.stdout
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (changedFiles.length === 0) {
      return { pushedFilesCount: 0, batchesCount: 0, retried503Count: 0 };
    }

    const BATCH_SIZE = 80;
    let batchesCount = 0;
    for (let i = 0; i < changedFiles.length; i += BATCH_SIZE) {
      const batch = changedFiles.slice(i, i + BATCH_SIZE);
      await execFileAsync('git', ['add', '-A', '--', ...batch], { cwd: tempDir, timeout: 15000 });
      try {
        await execFileAsync('git', ['diff', '--cached', '--quiet'], { cwd: tempDir, timeout: 10000 });
        continue; // Nothing staged in this batch
      } catch {
        // Diff exists -> commit & push batch
      }

      const endIdx = Math.min(changedFiles.length, i + batch.length);
      batchesCount += 1;
      await execFileAsync(
        'git',
        ['commit', '-m', `chore(sync): batch ${batchesCount} (${i + 1}-${endIdx} of ${changedFiles.length} files)`],
        { cwd: tempDir, timeout: 15000 }
      );

      let pushAttempt = 0;
      while (true) {
        try {
          await execFileAsync(
            'git',
            [...authGitArgs, 'push', '-u', 'origin', `HEAD:refs/heads/${branch}`],
            { cwd: tempDir, timeout: 60000, env: gitEnv }
          );
          break;
        } catch (pushErr: any) {
          const stderrLower = String(pushErr?.stderr || pushErr?.message || '').toLowerCase();
          const is503Push = stderrLower.includes('503') || stderrLower.includes('service unavailable');
          if (is503Push && pushAttempt < pushMaxRetries) {
            const delayMs = computeServer503BackoffDelayMs(pushAttempt, {
              baseDelayMs: retryOptions?.baseDelayMs ?? 1000,
              maxDelayMs: retryOptions?.maxDelayMs ?? 8000,
              backoffFactor: retryOptions?.backoffFactor,
              jitterRatio: retryOptions?.jitterRatio,
            });
            pushAttempt += 1;
            retried503Count += 1;
            await pushSleeper(delayMs);
            continue;
          }
          throw pushErr;
        }
      }
    }

    return {
      pushedFilesCount: changedFiles.length,
      batchesCount,
      retried503Count,
    };
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

export async function triggerManualGitHubSync(params: {
  owner: string;
  repo: string;
  branch?: string;
  mode?: 'push_changes' | 'workflow_dispatch' | 'verify_and_guide';
  workflowFile?: string;
  token?: string;
  rootDir?: string;
  fetchImpl?: typeof fetch;
  persistedLastSuccessfulSyncAt?: string | null;
  retryOptions?: ServerRetryOptions;
  remoteUrlOverride?: string;
}): Promise<ManualSyncResult> {
  const triggeredAt = new Date().toISOString();
  const requestedMode = params.mode || 'push_changes';
  const validation = validateGitHubOwnerRepo(params.owner, params.repo, params.branch);
  if (!validation.valid) {
    return {
      ok: false,
      executed: false,
      blocked: true,
      mode: requestedMode,
      owner: validation.owner,
      repo: validation.repo,
      branch: validation.branch,
      httpStatus: 400,
      message: validation.reason || 'Invalid repository coordinates.',
      remediationSteps: ['Provide valid GitHub owner, repository name, and branch.'],
      recommendedCommand: 'bash scripts/push-mmurtii.sh',
      actionsUrl: 'https://github.com',
      triggeredAt,
      lastSuccessfulSyncAt: params.persistedLastSuccessfulSyncAt || null,
    };
  }

  const { owner, repo, branch } = validation;
  const rootDir = params.rootDir || process.cwd();
  const token = (params.token ?? process.env.GITHUB_TOKEN ?? '').trim();
  const workflowFile = (params.workflowFile || 'deploy-pages.yml').replace(/[^A-Za-z0-9._-]/g, '') || 'deploy-pages.yml';
  const actionsUrl = `https://github.com/${owner}/${repo}/actions`;
  const recommendedCommand = `MMURTII_REPO_URL=https://github.com/${owner}/${repo}.git MMURTII_BRANCH=${branch} bash scripts/push-mmurtii.sh`;

  const latestStatus = await checkGitHubRepositorySyncStatus({
    owner,
    repo,
    branch,
    token,
    rootDir,
    fetchImpl: params.fetchImpl,
    persistedLastSuccessfulSyncAt: params.persistedLastSuccessfulSyncAt,
    retryOptions: params.retryOptions,
  });

  if (!latestStatus.ok && latestStatus.httpStatus === 503) {
    return {
      ok: false,
      executed: false,
      blocked: true,
      mode: requestedMode,
      owner,
      repo,
      branch,
      httpStatus: 503,
      message: latestStatus.summary,
      remediationSteps: latestStatus.remediationSteps,
      recommendedCommand,
      actionsUrl,
      triggeredAt,
      lastSuccessfulSyncAt: latestStatus.lastSuccessfulSyncAt,
      latestStatus,
    };
  }

  if (latestStatus.status === 'access_denied') {
    return {
      ok: false,
      executed: false,
      blocked: true,
      mode: requestedMode,
      owner,
      repo,
      branch,
      httpStatus: latestStatus.httpStatus,
      message: latestStatus.summary,
      remediationSteps: latestStatus.remediationSteps,
      recommendedCommand,
      actionsUrl,
      triggeredAt,
      lastSuccessfulSyncAt: latestStatus.lastSuccessfulSyncAt,
      latestStatus,
    };
  }

  if (!token) {
    return {
      ok: false,
      executed: false,
      blocked: true,
      mode: 'verify_and_guide',
      owner,
      repo,
      branch,
      httpStatus: 424,
      message:
        'Manual server-side push/sync is blocked because GITHUB_TOKEN is not configured in backend secrets. Local changes and repository checks ran live; add GITHUB_TOKEN in Server Secrets or run the batched CLI push script below.',
      remediationSteps: [
        '1. To push changes or dispatch workflows from the backend, add GITHUB_TOKEN (with repo + workflow scopes) in AI Studio Settings -> Secrets and restart the server.',
        '2. To push all pending local files safely without hitting AI Studio 503 payload limits, run:',
        `   ${recommendedCommand}`,
      ],
      recommendedCommand,
      actionsUrl,
      triggeredAt,
      lastSuccessfulSyncAt: latestStatus.lastSuccessfulSyncAt,
      latestStatus,
    };
  }

  if (requestedMode === 'push_changes') {
    if (!latestStatus.workspace.hasGitBinary) {
      return {
        ok: false,
        executed: false,
        blocked: true,
        mode: 'push_changes',
        owner,
        repo,
        branch,
        httpStatus: 424,
        message: 'Git binary is unavailable in this server container; cannot execute git push from backend.',
        remediationSteps: [
          `Detected ${latestStatus.workspace.pendingFilesTotalCount} local workspace files (${latestStatus.workspace.totalSizeMb} MB).`,
          `Run in terminal: ${recommendedCommand}`,
        ],
        recommendedCommand,
        actionsUrl,
        triggeredAt,
        lastSuccessfulSyncAt: latestStatus.lastSuccessfulSyncAt,
        latestStatus,
      };
    }

    const remoteHttpsUrl = params.remoteUrlOverride || `https://github.com/${owner}/${repo}.git`;
    const basicCreds = token ? Buffer.from(`x-access-token:${token}`).toString('base64') : '';

    // If workspace container has no .git directory, stage & push safely in 80-file batches via ephemeral /tmp clone
    if (!latestStatus.workspace.hasLocalGit) {
      try {
        const tempPushRes = await pushWorkspaceViaTempGitRepo({
          rootDir,
          remoteUrl: remoteHttpsUrl,
          branch,
          token,
          retryOptions: params.retryOptions,
        });
        const syncCompletedAt = new Date().toISOString();
        const refreshedStatus = await checkGitHubRepositorySyncStatus({
          owner,
          repo,
          branch,
          token,
          rootDir,
          fetchImpl: params.fetchImpl,
          persistedLastSuccessfulSyncAt: syncCompletedAt,
          retryOptions: params.retryOptions,
        });

        return {
          ok: true,
          executed: true,
          blocked: false,
          mode: 'push_changes',
          owner,
          repo,
          branch,
          httpStatus: 200,
          message:
            tempPushRes.pushedFilesCount === 0
              ? `Remote ${owner}/${repo} (${branch}) is already up to date with all workspace files.`
              : `Pushed ${tempPushRes.pushedFilesCount} workspace file(s) to ${owner}/${repo} (${branch}) across ${tempPushRes.batchesCount} batch(es).`,
          remediationSteps: [],
          recommendedCommand,
          actionsUrl,
          triggeredAt,
          lastSuccessfulSyncAt: refreshedStatus.lastSuccessfulSyncAt || syncCompletedAt,
          latestStatus: refreshedStatus,
        };
      } catch (tempPushErr: any) {
        const rawErr = String(tempPushErr?.stderr || tempPushErr?.message || 'batched git push failed')
          .replaceAll(token, '[REDACTED]')
          .replaceAll(basicCreds, '[REDACTED]');
        const lowerErr = rawErr.toLowerCase();
        const is503Err = lowerErr.includes('503') || lowerErr.includes('service unavailable');
        const isAuthErr =
          lowerErr.includes('401') ||
          lowerErr.includes('403') ||
          lowerErr.includes('authentication failed') ||
          lowerErr.includes('permission to');
        return {
          ok: false,
          executed: false,
          blocked: true,
          mode: 'push_changes',
          owner,
          repo,
          branch,
          httpStatus: is503Err ? 503 : isAuthErr ? 403 : 500,
          message: `Server batched push failed: ${rawErr.slice(0, 350)}`,
          remediationSteps: [
            'Verify server GITHUB_TOKEN has Contents: Read and write (and Workflows: Read and write if updating .github/workflows/).',
            `Or run locally: ${recommendedCommand}`,
          ],
          recommendedCommand,
          actionsUrl,
          triggeredAt,
          lastSuccessfulSyncAt: latestStatus.lastSuccessfulSyncAt,
          latestStatus,
        };
      }
    }

    // Genuine git commit + push over HTTPS using ephemeral Authorization header (never logged or stored in remote config)
    try {
      const pendingCount = latestStatus.workspace.gitDirtyCount ?? 0;
      if (pendingCount > 0) {
        await execFileAsync('git', ['add', '-A'], { cwd: rootDir, timeout: 15000 });
        try {
          await execFileAsync(
            'git',
            [
              '-c',
              'user.name=SeeraAI Sync',
              '-c',
              'user.email=sync@seeraai.local',
              'commit',
              '-m',
              `chore(sync): manual admin push (${pendingCount} file(s))`,
            ],
            { cwd: rootDir, timeout: 15000 }
          );
        } catch (commitErr: any) {
          const stderr = String(commitErr?.stderr || commitErr?.message || '');
          if (!stderr.toLowerCase().includes('nothing to commit')) {
            throw commitErr;
          }
        }
      }

      const pushSleeper = params.retryOptions?.sleepImpl || defaultServerSleep;
      const pushMaxRetries = Math.max(0, Math.min(5, params.retryOptions?.maxRetries ?? 3));
      let pushAttempt = 0;
      while (true) {
        try {
          await execFileAsync(
            'git',
            [
              '-c',
              `http.extraheader=AUTHORIZATION: basic ${basicCreds}`,
              'push',
              remoteHttpsUrl,
              `HEAD:refs/heads/${branch}`,
            ],
            {
              cwd: rootDir,
              timeout: 30000,
              env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
            }
          );
          break;
        } catch (gitPushErr: any) {
          const stderrLower = String(gitPushErr?.stderr || gitPushErr?.message || '').toLowerCase();
          const is503PushError = stderrLower.includes('503') || stderrLower.includes('service unavailable');
          if (is503PushError && pushAttempt < pushMaxRetries) {
            const delayMs = computeServer503BackoffDelayMs(pushAttempt, {
              baseDelayMs: params.retryOptions?.baseDelayMs ?? 1000,
              maxDelayMs: params.retryOptions?.maxDelayMs ?? 8000,
              backoffFactor: params.retryOptions?.backoffFactor,
              jitterRatio: params.retryOptions?.jitterRatio,
            });
            pushAttempt += 1;
            await pushSleeper(delayMs);
            continue;
          }
          throw gitPushErr;
        }
      }

      const syncCompletedAt = new Date().toISOString();
      const refreshedStatus = await checkGitHubRepositorySyncStatus({
        owner,
        repo,
        branch,
        token,
        rootDir,
        fetchImpl: params.fetchImpl,
        persistedLastSuccessfulSyncAt: syncCompletedAt,
        retryOptions: params.retryOptions,
      });

      return {
        ok: true,
        executed: true,
        blocked: false,
        mode: 'push_changes',
        owner,
        repo,
        branch,
        httpStatus: 200,
        message: `Local changes (${pendingCount} file(s)) were pushed to ${owner}/${repo} (branch: ${branch}).`,
        remediationSteps: [],
        recommendedCommand,
        actionsUrl,
        triggeredAt,
        lastSuccessfulSyncAt: refreshedStatus.lastSuccessfulSyncAt || syncCompletedAt,
        latestStatus: refreshedStatus,
      };
    } catch (pushErr: any) {
      const rawErr = String(pushErr?.stderr || pushErr?.message || 'git push failed')
        .replaceAll(token, '[REDACTED]')
        .replaceAll(basicCreds, '[REDACTED]');
      const is503Err = rawErr.toLowerCase().includes('503') || rawErr.toLowerCase().includes('service unavailable');
      return {
        ok: false,
        executed: false,
        blocked: true,
        mode: 'push_changes',
        owner,
        repo,
        branch,
        httpStatus: is503Err ? 503 : 500,
        message: `Server git push failed: ${rawErr.slice(0, 350)}`,
        remediationSteps: [
          'Verify GITHUB_TOKEN has Contents: Read and write permission on the target repository.',
          `Or push manually in batches: ${recommendedCommand}`,
        ],
        recommendedCommand,
        actionsUrl,
        triggeredAt,
        lastSuccessfulSyncAt: latestStatus.lastSuccessfulSyncAt,
        latestStatus,
      };
    }
  }

  if (!latestStatus.branchExists) {
    return {
      ok: false,
      executed: false,
      blocked: true,
      mode: 'workflow_dispatch',
      owner,
      repo,
      branch,
      httpStatus: 422,
      message: `Cannot trigger workflow_dispatch on ${owner}/${repo} because branch "${branch}" does not exist on GitHub yet. Push initial files first.`,
      remediationSteps: [
        `Push files to ${owner}/${repo} (${branch}) first using AI Studio Sync or:`,
        recommendedCommand,
      ],
      recommendedCommand,
      actionsUrl,
      triggeredAt,
      lastSuccessfulSyncAt: latestStatus.lastSuccessfulSyncAt,
      latestStatus,
    };
  }

  const dispatchRes = await fetchGitHubJson(
    `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflowFile)}/dispatches`,
    token,
    {
      method: 'POST',
      body: { ref: branch },
      fetchImpl: params.fetchImpl,
      retryOptions: params.retryOptions,
    }
  );

  if (dispatchRes.httpStatus === 204 || dispatchRes.httpStatus === 200) {
    const syncCompletedAt = new Date().toISOString();
    const updatedStatus: GitHubSyncStatusPayload = {
      ...latestStatus,
      lastSuccessfulSyncAt: syncCompletedAt,
    };
    return {
      ok: true,
      executed: true,
      blocked: false,
      mode: 'workflow_dispatch',
      owner,
      repo,
      branch,
      httpStatus: dispatchRes.httpStatus,
      message: `GitHub Actions workflow "${workflowFile}" was genuinely dispatched on ${owner}/${repo} (branch: ${branch}). Note: workflow dispatch builds & publishes code already pushed to GitHub.`,
      remediationSteps: [],
      recommendedCommand,
      actionsUrl,
      triggeredAt,
      lastSuccessfulSyncAt: syncCompletedAt,
      latestStatus: updatedStatus,
    };
  }

  return {
    ok: false,
    executed: false,
    blocked: true,
    mode: 'workflow_dispatch',
    owner,
    repo,
    branch,
    httpStatus: dispatchRes.httpStatus,
    message:
      dispatchRes.error ||
      `GitHub rejected workflow dispatch with HTTP ${dispatchRes.httpStatus ?? 'network error'}.`,
    remediationSteps: [
      `Verify .github/workflows/${workflowFile} exists on branch "${branch}" of ${owner}/${repo}.`,
      `Open https://github.com/${owner}/${repo}/settings/actions and enable "Read and write permissions".`,
      'Confirm GITHUB_TOKEN includes both repo and workflow scopes.',
    ],
    recommendedCommand,
    actionsUrl,
    triggeredAt,
    lastSuccessfulSyncAt: latestStatus.lastSuccessfulSyncAt,
    latestStatus,
  };
}

function classifyServerTokenKind(token: string): 'fine_grained_pat' | 'classic_pat' | 'oauth_or_app' | 'none' {
  if (!token) return 'none';
  if (token.startsWith('github_pat_')) return 'fine_grained_pat';
  if (token.startsWith('ghp_') || token.startsWith('gho_') || token.startsWith('ghu_') || token.startsWith('ghs_')) {
    return token.startsWith('ghp_') ? 'classic_pat' : 'oauth_or_app';
  }
  return 'oauth_or_app';
}

export async function runGitHubNetworkDiagnostic(params: {
  owner: string;
  repo: string;
  branch?: string;
  token?: string;
  rootDir?: string;
  fetchImpl?: typeof fetch;
  persistedLastSuccessfulSyncAt?: string | null;
  retryOptions?: ServerRetryOptions;
}): Promise<GitHubNetworkDiagnosticResult> {
  const checkedAt = new Date().toISOString();
  const validation = validateGitHubOwnerRepo(params.owner, params.repo, params.branch);
  const owner = validation.owner || 'ayee71';
  const repo = validation.repo || 'Mmurtii';
  const branch = validation.branch || 'main';
  const repoFullName = `${owner}/${repo}`;
  const token = (params.token ?? process.env.GITHUB_TOKEN ?? '').trim();
  const configuredOnServer = token.length > 0;
  const tokenKind = classifyServerTokenKind(token);

  const startedMs = Date.now();
  const [rateRes, syncStatus] = await Promise.all([
    fetchGitHubJson('https://api.github.com/rate_limit', token, {
      fetchImpl: params.fetchImpl,
      retryOptions: params.retryOptions,
    }),
    checkGitHubRepositorySyncStatus({
      owner,
      repo,
      branch,
      token,
      rootDir: params.rootDir,
      fetchImpl: params.fetchImpl,
      persistedLastSuccessfulSyncAt: params.persistedLastSuccessfulSyncAt,
      retryOptions: params.retryOptions,
    }),
  ]);
  const totalRoundtripMs = Math.max(syncStatus.roundtripMs || 0, Date.now() - startedMs);

  const core = rateRes.data?.resources?.core;
  const search = rateRes.data?.resources?.search;
  const graphql = rateRes.data?.resources?.graphql;

  const limit =
    typeof core?.limit === 'number'
      ? core.limit
      : rateRes.rateLimitLimit;
  const remaining =
    typeof core?.remaining === 'number'
      ? core.remaining
      : syncStatus.rateLimitRemaining ?? rateRes.rateLimitRemaining;
  const used =
    typeof core?.used === 'number'
      ? core.used
      : rateRes.rateLimitUsed ?? (limit !== null && remaining !== null ? Math.max(0, limit - remaining) : null);
  const resetAt =
    typeof core?.reset === 'number' && core.reset > 0
      ? new Date(core.reset * 1000).toISOString()
      : rateRes.rateLimitResetAt;

  const apiReachable = rateRes.httpStatus !== null || syncStatus.httpStatus !== null;
  const repoAccessible = Boolean(syncStatus.connectivity.ok && syncStatus.repoMetadata.exists);
  const connected = apiReachable && repoAccessible;

  let tokenStatus: AuthTokenHealthStatus = 'healthy';
  let tokenSummary = '';
  const tokenRemediation: string[] = [];

  if (!apiReachable) {
    tokenStatus = 'network_error';
    tokenSummary = 'Cannot verify authentication token because https://api.github.com is unreachable.';
    tokenRemediation.push('Verify outbound HTTPS connectivity to api.github.com and retry.');
  } else if (!configuredOnServer) {
    tokenStatus = 'not_configured';
    tokenSummary = `No server GITHUB_TOKEN is configured. GitHub API is operating in unauthenticated public mode (${limit ?? 60} req/hr).`;
    tokenRemediation.push(
      'Add GITHUB_TOKEN (with repo + workflow scopes or Contents/Actions write permissions) in AI Studio Settings -> Secrets.'
    );
  } else if (rateRes.httpStatus === 401 || syncStatus.httpStatus === 401) {
    tokenStatus = 'invalid_or_expired';
    tokenSummary = 'Server GITHUB_TOKEN was rejected with HTTP 401 Unauthorized (token is invalid, revoked, or expired).';
    tokenRemediation.push('Generate a new GitHub Personal Access Token and update GITHUB_TOKEN in Server Secrets.');
  } else if (
    syncStatus.httpStatus === 403 ||
    syncStatus.httpStatus === 404 ||
    (syncStatus.repoMetadata.permissions && !syncStatus.repoMetadata.permissions.push)
  ) {
    tokenStatus = 'insufficient_scope';
    tokenSummary =
      syncStatus.httpStatus === 404
        ? `Server GITHUB_TOKEN authenticated against GitHub API, but ${repoFullName} returned 404 (token lacks repository access or repository does not exist).`
        : `Server GITHUB_TOKEN authenticated (${limit ?? 5000}/hr), but lacks write/push scope on ${repoFullName}.`;
    tokenRemediation.push(
      `Grant repository access & Contents/Workflows read+write permissions to GITHUB_TOKEN for ${repoFullName}.`
    );
  } else {
    tokenStatus = 'healthy';
    const scopeStr = rateRes.oauthScopes.length > 0 ? ` Scopes: ${rateRes.oauthScopes.join(', ')}.` : '';
    tokenSummary = `Server GITHUB_TOKEN is healthy and authenticated (${remaining ?? '—'}/${limit ?? 5000} remaining) with repository access to ${repoFullName}.${scopeStr}`;
  }

  return {
    ok: connected,
    checkedAt,
    owner,
    repo,
    branch,
    repoFullName,
    connection: {
      connected,
      endpoint: `https://api.github.com/repos/${repoFullName}`,
      apiReachable,
      repoAccessible,
      httpStatus: syncStatus.httpStatus,
      rateLimitHttpStatus: rateRes.httpStatus,
      roundtripMs: totalRoundtripMs,
      retried503Count: rateRes.retried503Count + (syncStatus.retried503Count || 0),
      message: connected
        ? `Live network check succeeded for ${repoFullName} (HTTP ${syncStatus.httpStatus} · ${totalRoundtripMs}ms).`
        : syncStatus.connectivity.message,
    },
    rateLimits: {
      limit,
      remaining,
      used,
      resetAt,
      searchRemaining: typeof search?.remaining === 'number' ? search.remaining : null,
      graphqlRemaining: typeof graphql?.remaining === 'number' ? graphql.remaining : null,
    },
    tokenHealth: {
      configuredOnServer,
      status: tokenStatus,
      tokenKind,
      scopes: rateRes.oauthScopes,
      repoPermissions: syncStatus.repoMetadata.permissions,
      summary: tokenSummary,
      remediationSteps: tokenRemediation,
    },
    syncStatus,
  };
}

export async function pingGitHubApi(params: {
  owner?: string;
  repo?: string;
  branch?: string;
  token?: string;
  timeoutMs?: number;
  verify503DelayMs?: number;
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
} = {}): Promise<GitHubPingResult> {
  const checkedAt = new Date().toISOString();
  const validation = validateGitHubOwnerRepo(
    params.owner || 'ayee71',
    params.repo || 'Mmurtii',
    params.branch || 'main'
  );
  const owner = validation.owner || 'ayee71';
  const repo = validation.repo || 'Mmurtii';
  const branch = validation.branch || 'main';
  const repoFullName = `${owner}/${repo}`;
  const token = (params.token ?? process.env.GITHUB_TOKEN ?? '').trim();
  const timeoutMs = Math.max(250, Math.min(15000, params.timeoutMs ?? 6000));
  const endpoint = `https://api.github.com/repos/${repoFullName}`;
  const sleeper = params.sleepImpl || defaultServerSleep;

  const probeOnce = async (): Promise<{
    detail: GitHubPingProbeDetail;
    rateLimitRemaining: number | null;
    rateLimitLimit: number | null;
  }> => {
    const t0 = Date.now();
    // Run single-shot probe (maxRetries: 0) so timeouts & raw 503 errors are never masked
    const res = await fetchGitHubJson(endpoint, token, {
      timeoutMs,
      fetchImpl: params.fetchImpl,
      retryOptions: { maxRetries: 0 },
    });
    const latencyMs = Math.max(1, Date.now() - t0);
    return {
      detail: {
        endpoint,
        httpStatus: res.httpStatus,
        latencyMs,
        timedOut: res.timedOut,
        is503: res.httpStatus === 503,
        githubRequestId: res.githubRequestId,
        error: res.error,
      },
      rateLimitRemaining: res.rateLimitRemaining,
      rateLimitLimit: res.rateLimitLimit,
    };
  };

  const first = await probeOnce();
  let second: {
    detail: GitHubPingProbeDetail;
    rateLimitRemaining: number | null;
    rateLimitLimit: number | null;
  } | null = null;

  // If Probe 1 returned 503 Service Unavailable, perform a single verification probe to
  // confirm whether the 503 is transient (recovers immediately) or persistent.
  if (first.detail.is503) {
    await sleeper(Math.max(10, Math.min(2000, params.verify503DelayMs ?? 450)));
    second = await probeOnce();
  }

  const finalProbe = second ? second.detail : first.detail;
  const rateLimitRemaining = second?.rateLimitRemaining ?? first.rateLimitRemaining;
  const rateLimitLimit = second?.rateLimitLimit ?? first.rateLimitLimit;

  let classification: GitHubPingClassification = 'ok';
  let ok = false;
  let message = '';
  let error: string | null = null;

  if (first.detail.timedOut) {
    classification = 'timeout';
    error = first.detail.error || `GitHub API request timed out after ${timeoutMs}ms.`;
    message = `Ping TIMEOUT (${first.detail.latencyMs}ms): GitHub API did not respond within ${timeoutMs}ms (not an HTTP 503 response).`;
  } else if (first.detail.is503) {
    if (second && second.detail.httpStatus !== null && second.detail.httpStatus < 400) {
      classification = 'transient_503';
      ok = true;
      error = null;
      message = `Ping detected TRANSIENT 503 on probe 1 (${first.detail.latencyMs}ms), then recovered to HTTP ${second.detail.httpStatus} on probe 2 (${second.detail.latencyMs}ms).`;
    } else if (second?.detail.timedOut) {
      classification = 'timeout';
      error = second.detail.error || `Verification probe timed out after 503 (${timeoutMs}ms).`;
      message = `Ping hit HTTP 503 on probe 1 (${first.detail.latencyMs}ms) and TIMED OUT on verification probe (${second.detail.latencyMs}ms).`;
    } else {
      classification = 'persistent_503';
      error = second?.detail.error || first.detail.error || 'GitHub API returned HTTP 503 Service Unavailable on both probes.';
      message = `Ping confirmed PERSISTENT 503 Service Unavailable across 2 probes (probe 1: ${first.detail.latencyMs}ms, probe 2: ${second?.detail.latencyMs ?? first.detail.latencyMs}ms).`;
    }
  } else if (first.detail.httpStatus === null) {
    classification = 'network_error';
    error = first.detail.error || 'Network connection to api.github.com failed.';
    message = `Ping NETWORK ERROR (${first.detail.latencyMs}ms): ${error}`;
  } else if (
    (first.detail.httpStatus === 403 || first.detail.httpStatus === 429) &&
    rateLimitRemaining === 0
  ) {
    classification = 'rate_limited';
    error = first.detail.error || `GitHub API rate limit exhausted (HTTP ${first.detail.httpStatus}).`;
    message = `Ping reached GitHub API (${first.detail.latencyMs}ms), but rate limit is exhausted (HTTP ${first.detail.httpStatus}).`;
  } else if (first.detail.httpStatus === 401 || first.detail.httpStatus === 403) {
    classification = 'auth_error';
    error = first.detail.error || `GitHub API returned HTTP ${first.detail.httpStatus}.`;
    message = `Ping reached GitHub API (${first.detail.latencyMs}ms), HTTP ${first.detail.httpStatus}: ${error}`;
  } else if (first.detail.httpStatus >= 400) {
    classification = 'http_error';
    error = first.detail.error || `GitHub API returned HTTP ${first.detail.httpStatus}.`;
    message = `Ping reached GitHub API (${first.detail.latencyMs}ms), returned HTTP ${first.detail.httpStatus}: ${error}`;
  } else {
    classification = 'ok';
    ok = true;
    error = null;
    message = `Ping OK: GitHub API responded HTTP ${first.detail.httpStatus} in ${first.detail.latencyMs}ms (no timeout, no 503).`;
  }

  return {
    ok,
    checkedAt,
    owner,
    repo,
    branch,
    repoFullName,
    endpoint,
    classification,
    latencyMs: first.detail.latencyMs,
    timeoutMs,
    timedOut: first.detail.timedOut || Boolean(second?.detail.timedOut),
    is503: first.detail.is503,
    isTransient503: classification === 'transient_503',
    httpStatus: finalProbe.httpStatus,
    rateLimitRemaining,
    rateLimitLimit,
    githubRequestId: finalProbe.githubRequestId || first.detail.githubRequestId,
    probe1: first.detail,
    probe2: second ? second.detail : null,
    message,
    error,
  };
}

export function buildGitHubSyncLogEntry(params: {
  action: GitHubSyncLogEntry['action'];
  syncStatus?: GitHubSyncStatusPayload | null;
  manualResult?: ManualSyncResult | null;
  diagnostic?: GitHubNetworkDiagnosticResult | null;
  pingResult?: GitHubPingResult | null;
  actorEmail?: string | null;
}): GitHubSyncLogEntry {
  const statusPayload = params.diagnostic?.syncStatus || params.manualResult?.latestStatus || params.syncStatus || null;
  const timestamp =
    params.pingResult?.checkedAt ||
    params.diagnostic?.checkedAt ||
    params.manualResult?.triggeredAt ||
    statusPayload?.lastCheckedAt ||
    new Date().toISOString();

  const owner =
    params.pingResult?.owner || params.diagnostic?.owner || params.manualResult?.owner || statusPayload?.owner || 'ayee71';
  const repo =
    params.pingResult?.repo || params.diagnostic?.repo || params.manualResult?.repo || statusPayload?.repo || 'Mmurtii';
  const branch =
    params.pingResult?.branch || params.diagnostic?.branch || params.manualResult?.branch || statusPayload?.branch || 'main';
  const repoFullName = `${owner}/${repo}`;

  const pendingFiles = statusPayload?.workspace?.pendingFiles || [];
  let modified = 0;
  let untracked = 0;
  let added = 0;
  let deleted = 0;
  let workspaceFiles = 0;
  for (const f of pendingFiles) {
    if (f.changeType === 'modified') modified += 1;
    else if (f.changeType === 'untracked') untracked += 1;
    else if (f.changeType === 'added') added += 1;
    else if (f.changeType === 'deleted') deleted += 1;
    else workspaceFiles += 1;
  }

  const fileDiffCount = statusPayload?.workspace?.pendingFilesTotalCount ?? pendingFiles.length;

  let outcome: GitHubSyncLogEntry['outcome'] = 'success';
  let errorMessage: string | null = null;
  let httpStatus: number | null = statusPayload?.httpStatus ?? null;
  let summary = statusPayload?.summary || 'GitHub sync check completed.';

  if (params.pingResult) {
    httpStatus = params.pingResult.httpStatus;
    summary = params.pingResult.message;
    if (params.pingResult.ok) {
      outcome = 'success';
      errorMessage =
        params.pingResult.classification === 'transient_503'
          ? `Transient 503 observed on probe 1 (${params.pingResult.probe1.latencyMs}ms) before recovering.`
          : null;
    } else {
      outcome = 'failed';
      errorMessage = params.pingResult.error || params.pingResult.message;
    }
  } else if (params.manualResult) {
    httpStatus = params.manualResult.httpStatus ?? httpStatus;
    summary = params.manualResult.message;
    if (params.manualResult.executed) {
      outcome = 'success';
    } else if (params.manualResult.blocked) {
      outcome = 'blocked';
      errorMessage = params.manualResult.message;
    } else {
      outcome = 'failed';
      errorMessage = params.manualResult.message;
    }
  } else if (params.diagnostic) {
    httpStatus = params.diagnostic.connection.httpStatus;
    summary = params.diagnostic.connection.message;
    if (!params.diagnostic.connection.connected) {
      outcome = 'failed';
      errorMessage = statusPayload?.error || params.diagnostic.connection.message;
    } else if (params.diagnostic.tokenHealth.status === 'invalid_or_expired' || params.diagnostic.tokenHealth.status === 'insufficient_scope') {
      outcome = 'failed';
      errorMessage = params.diagnostic.tokenHealth.summary;
    } else if (statusPayload?.latestWorkflowRun?.conclusion === 'failure') {
      outcome = 'failed';
      errorMessage = `Latest workflow "${statusPayload.latestWorkflowRun.name}" failed (${statusPayload.latestWorkflowRun.conclusion}).`;
    }
  } else if (statusPayload) {
    if (!statusPayload.ok || statusPayload.status === 'error' || statusPayload.status === 'access_denied') {
      outcome = 'failed';
      errorMessage = statusPayload.error || statusPayload.summary;
    } else if (statusPayload.latestWorkflowRun?.conclusion === 'failure') {
      outcome = 'failed';
      errorMessage = `Latest workflow "${statusPayload.latestWorkflowRun.name}" failed (${statusPayload.latestWorkflowRun.conclusion}).`;
    }
  }

  return {
    id: `ghsync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp,
    action: params.action,
    owner,
    repo,
    branch,
    repoFullName,
    outcome,
    httpStatus,
    roundtripMs:
      params.pingResult?.latencyMs ?? params.diagnostic?.connection.roundtripMs ?? statusPayload?.roundtripMs ?? null,
    fileDiffCount,
    diffBreakdown: {
      modified,
      untracked,
      added,
      deleted,
      workspaceFiles,
    },
    retried503Count: params.diagnostic?.connection.retried503Count ?? statusPayload?.retried503Count ?? 0,
    errorMessage,
    summary,
    actorEmail: params.actorEmail || null,
  };
}


