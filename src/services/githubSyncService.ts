import { collection, doc, getDoc, getDocs, limit, query, setDoc, where } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const OWNER_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPO_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const BRANCH_REGEX = /^[A-Za-z0-9._/-]{1,100}$/;

export const GITHUB_SYNC_CONFIG_DOC_PATH = 'system_config/github_sync';
export const GITHUB_SYNC_LOGS_COLLECTION = 'admin_logs';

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
  error?: string;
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

export interface GitHubRepoPreset {
  label: string;
  owner: string;
  repo: string;
  branch: string;
}

export const GITHUB_REPO_PRESETS: GitHubRepoPreset[] = [
  { label: 'ayee71/Mmurtii (Primary)', owner: 'ayee71', repo: 'Mmurtii', branch: 'main' },
  { label: 'ayee71/SEERAAI- (Pages)', owner: 'ayee71', repo: 'SEERAAI-', branch: 'main' },
];

export function validateGitHubRepoInputs(
  ownerRaw: string,
  repoRaw: string,
  branchRaw: string
): { valid: boolean; owner: string; repo: string; branch: string; reason?: string } {
  const owner = ownerRaw.trim();
  const repo = repoRaw.trim();
  const branch = branchRaw.trim() || 'main';

  if (!owner || !OWNER_REGEX.test(owner) || owner.includes('..')) {
    return { valid: false, owner, repo, branch, reason: 'Invalid GitHub owner/username format.' };
  }
  if (!repo || !REPO_REGEX.test(repo) || repo.includes('..')) {
    return { valid: false, owner, repo, branch, reason: 'Invalid repository name format.' };
  }
  if (
    !BRANCH_REGEX.test(branch) ||
    branch.includes('..') ||
    branch.startsWith('/') ||
    branch.endsWith('/') ||
    branch.includes('//')
  ) {
    return { valid: false, owner, repo, branch, reason: 'Invalid branch name format.' };
  }
  return { valid: true, owner, repo, branch };
}

export interface Retry503Info {
  attempt: number;
  maxRetries: number;
  delayMs: number;
  status: number;
  url: string;
}

export interface ExponentialBackoffRetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  backoffFactor?: number;
  jitterRatio?: number;
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
  onRetry?: (info: Retry503Info) => void;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function compute503BackoffDelayMs(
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
  const baseDelayMs = Math.max(10, options.baseDelayMs ?? 500);
  const maxDelayMs = Math.max(baseDelayMs, options.maxDelayMs ?? 8000);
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

export async function fetchWith503ExponentialBackoff(
  input: string,
  init: RequestInit,
  options: ExponentialBackoffRetryOptions = {}
): Promise<{
  response: Response;
  attempts: number;
  retried503Count: number;
  delaysMs: number[];
}> {
  const fetcher = options.fetchImpl ?? fetch;
  const sleeper = options.sleepImpl ?? defaultSleep;
  const maxRetries = Math.max(0, Math.min(6, options.maxRetries ?? 3));
  const delaysMs: number[] = [];

  for (let attempt = 0; ; attempt++) {
    const response = await fetcher(input, init);
    if (response.status !== 503 || attempt >= maxRetries) {
      return {
        response,
        attempts: attempt + 1,
        retried503Count: delaysMs.length,
        delaysMs,
      };
    }

    const retryAfterHeader = response.headers.get('retry-after');
    try {
      await response.body?.cancel();
    } catch {
      // Ignore stream cancel errors
    }

    const delayMs = compute503BackoffDelayMs(attempt, {
      baseDelayMs: options.baseDelayMs,
      maxDelayMs: options.maxDelayMs,
      backoffFactor: options.backoffFactor,
      jitterRatio: options.jitterRatio,
      retryAfterHeader,
    });
    delaysMs.push(delayMs);

    options.onRetry?.({
      attempt: attempt + 1,
      maxRetries,
      delayMs,
      status: 503,
      url: input,
    });

    await sleeper(delayMs);
  }
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    const token = await currentUser.getIdToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  return headers;
}

export async function loadSavedGitHubSyncConfig(): Promise<{
  owner?: string;
  repo?: string;
  branch?: string;
  status?: GitHubSyncHealthStatus;
  permissionCode?: PermissionDiagnosticCode;
  summary?: string;
  lastCheckedAt?: string;
  lastSuccessfulSyncAt?: string | null;
  httpStatus?: number | null;
} | null> {
  try {
    const snap = await getDoc(doc(db, 'system_config', 'github_sync'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      owner: typeof data.owner === 'string' ? data.owner : undefined,
      repo: typeof data.repo === 'string' ? data.repo : undefined,
      branch: typeof data.branch === 'string' ? data.branch : undefined,
      status: typeof data.status === 'string' ? (data.status as GitHubSyncHealthStatus) : undefined,
      permissionCode:
        typeof data.permissionCode === 'string'
          ? (data.permissionCode as PermissionDiagnosticCode)
          : undefined,
      summary: typeof data.summary === 'string' ? data.summary : undefined,
      lastCheckedAt: typeof data.lastCheckedAt === 'string' ? data.lastCheckedAt : undefined,
      lastSuccessfulSyncAt: typeof data.lastSuccessfulSyncAt === 'string' ? data.lastSuccessfulSyncAt : null,
      httpStatus: typeof data.httpStatus === 'number' ? data.httpStatus : null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, GITHUB_SYNC_CONFIG_DOC_PATH);
    return null;
  }
}

export async function saveGitHubSyncConfig(payload: GitHubSyncStatusPayload): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await setDoc(
      doc(db, 'system_config', 'github_sync'),
      {
        owner: payload.owner,
        repo: payload.repo,
        branch: payload.branch,
        repoFullName: payload.repoFullName,
        status: payload.status,
        permissionCode: payload.permissionCode,
        summary: payload.summary,
        lastCheckedAt: payload.lastCheckedAt,
        lastSuccessfulSyncAt: payload.lastSuccessfulSyncAt || null,
        httpStatus: payload.httpStatus,
        roundtripMs: payload.roundtripMs,
        workspaceFileCount: payload.workspace.totalFiles,
        workspaceSizeMb: payload.workspace.totalSizeMb,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('seera_github_sync_status_updated', { detail: payload }));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, GITHUB_SYNC_CONFIG_DOC_PATH);
  }
}

export async function fetchGitHubSyncStatus(params: {
  owner: string;
  repo: string;
  branch: string;
  retryOptions?: ExponentialBackoffRetryOptions;
}): Promise<GitHubSyncStatusPayload> {
  const valid = validateGitHubRepoInputs(params.owner, params.repo, params.branch);
  if (!valid.valid) {
    throw new Error(valid.reason || 'Invalid GitHub repository input');
  }

  const headers = await getAdminAuthHeaders();
  const qs = new URLSearchParams({
    owner: valid.owner,
    repo: valid.repo,
    branch: valid.branch,
  });

  const { response: res, retried503Count } = await fetchWith503ExponentialBackoff(
    `/api/github/sync-status?${qs.toString()}`,
    {
      method: 'GET',
      headers,
    },
    params.retryOptions
  );
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const suffix = retried503Count > 0 ? ` (after ${retried503Count} auto-retries)` : '';
    throw new Error((data?.error || `HTTP ${res.status} fetching GitHub sync status`) + suffix);
  }
  return data as GitHubSyncStatusPayload;
}

export async function checkGitHubSyncStatusNow(params: {
  owner: string;
  repo: string;
  branch: string;
  retryOptions?: ExponentialBackoffRetryOptions;
}): Promise<GitHubSyncStatusPayload> {
  const valid = validateGitHubRepoInputs(params.owner, params.repo, params.branch);
  if (!valid.valid) {
    throw new Error(valid.reason || 'Invalid GitHub repository input');
  }

  const headers = await getAdminAuthHeaders();
  const { response: res, retried503Count } = await fetchWith503ExponentialBackoff(
    '/api/github/check-status',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        owner: valid.owner,
        repo: valid.repo,
        branch: valid.branch,
      }),
    },
    params.retryOptions
  );
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (data && data.repoFullName) {
      await saveGitHubSyncConfig(data as GitHubSyncStatusPayload).catch(() => undefined);
      await recordGitHubSyncLogClient(
        createSyncLogFromStatus('connectivity_check', data as GitHubSyncStatusPayload, retried503Count)
      ).catch(() => undefined);
    }
    const suffix = retried503Count > 0 ? ` (after ${retried503Count} auto-retries)` : '';
    throw new Error((data?.summary || data?.error || `HTTP ${res.status} checking GitHub repository`) + suffix);
  }

  const payload = data as GitHubSyncStatusPayload;
  await saveGitHubSyncConfig(payload);
  await recordGitHubSyncLogClient(
    createSyncLogFromStatus('connectivity_check', payload, retried503Count)
  ).catch(() => undefined);
  return payload;
}

function createSyncLogFromStatus(
  action: GitHubSyncLogEntry['action'],
  payload: GitHubSyncStatusPayload,
  retried503Count = 0
): GitHubSyncLogEntry {
  const pending = payload.workspace?.pendingFiles || [];
  let modified = 0;
  let untracked = 0;
  let added = 0;
  let deleted = 0;
  let workspaceFiles = 0;
  for (const f of pending) {
    if (f.changeType === 'modified') modified += 1;
    else if (f.changeType === 'untracked') untracked += 1;
    else if (f.changeType === 'added') added += 1;
    else if (f.changeType === 'deleted') deleted += 1;
    else workspaceFiles += 1;
  }

  let outcome: GitHubSyncLogEntry['outcome'] = 'success';
  let errorMessage: string | null = null;
  if (!payload.ok || payload.status === 'error' || payload.status === 'access_denied') {
    outcome = 'failed';
    errorMessage = payload.error || payload.summary;
  } else if (payload.latestWorkflowRun?.conclusion === 'failure') {
    outcome = 'failed';
    errorMessage = `Latest workflow "${payload.latestWorkflowRun.name}" failed (${payload.latestWorkflowRun.conclusion}).`;
  }

  return {
    id: `ghsync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: payload.lastCheckedAt || new Date().toISOString(),
    action,
    owner: payload.owner,
    repo: payload.repo,
    branch: payload.branch,
    repoFullName: payload.repoFullName,
    outcome,
    httpStatus: payload.httpStatus,
    roundtripMs: payload.roundtripMs,
    fileDiffCount: payload.workspace?.pendingFilesTotalCount ?? pending.length,
    diffBreakdown: { modified, untracked, added, deleted, workspaceFiles },
    retried503Count,
    errorMessage,
    summary: payload.summary,
    actorEmail: auth.currentUser?.email || null,
  };
}

function createSyncLogFromManualResult(
  action: GitHubSyncLogEntry['action'],
  res: ManualSyncResult,
  retried503Count = 0
): GitHubSyncLogEntry {
  const pending = res.latestStatus?.workspace?.pendingFiles || [];
  let modified = 0;
  let untracked = 0;
  let added = 0;
  let deleted = 0;
  let workspaceFiles = 0;
  for (const f of pending) {
    if (f.changeType === 'modified') modified += 1;
    else if (f.changeType === 'untracked') untracked += 1;
    else if (f.changeType === 'added') added += 1;
    else if (f.changeType === 'deleted') deleted += 1;
    else workspaceFiles += 1;
  }
  const outcome: GitHubSyncLogEntry['outcome'] = res.executed
    ? 'success'
    : res.blocked
    ? 'blocked'
    : 'failed';
  return {
    id: `ghsync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: res.triggeredAt || new Date().toISOString(),
    action,
    owner: res.owner,
    repo: res.repo,
    branch: res.branch,
    repoFullName: `${res.owner}/${res.repo}`,
    outcome,
    httpStatus: res.httpStatus,
    roundtripMs: res.latestStatus?.roundtripMs ?? null,
    fileDiffCount: res.latestStatus?.workspace?.pendingFilesTotalCount ?? pending.length,
    diffBreakdown: { modified, untracked, added, deleted, workspaceFiles },
    retried503Count,
    errorMessage: res.executed ? null : res.error || res.message,
    summary: res.message,
    actorEmail: auth.currentUser?.email || null,
  };
}

export async function recordGitHubSyncLogClient(entry: GitHubSyncLogEntry): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await setDoc(doc(db, GITHUB_SYNC_LOGS_COLLECTION, entry.id), {
      ...entry,
      category: 'github_sync',
      createdAt: entry.timestamp,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${GITHUB_SYNC_LOGS_COLLECTION}/${entry.id}`);
  }
}

export async function fetchLast10GitHubSyncLogs(
  retryOptions?: ExponentialBackoffRetryOptions
): Promise<GitHubSyncLogEntry[]> {
  const byId = new Map<string, GitHubSyncLogEntry>();

  if (auth.currentUser) {
    try {
      const headers = await getAdminAuthHeaders();
      const { response: res } = await fetchWith503ExponentialBackoff(
        '/api/github/sync-logs?limit=10',
        { method: 'GET', headers },
        retryOptions
      );
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (Array.isArray(json?.logs)) {
          for (const item of json.logs as GitHubSyncLogEntry[]) {
            if (item?.id && item?.timestamp) {
              byId.set(item.id, item);
            }
          }
        }
      }
    } catch {
      // Fallback to Firestore admin_logs read if server endpoint is temporarily unreachable
    }

    try {
      const q = query(
        collection(db, GITHUB_SYNC_LOGS_COLLECTION),
        where('category', '==', 'github_sync'),
        limit(30)
      );
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, any>;
        if (typeof d.timestamp === 'string' && typeof d.repoFullName === 'string') {
          byId.set(docSnap.id, {
            id: docSnap.id,
            timestamp: d.timestamp,
            action: d.action || 'connectivity_check',
            owner: d.owner || 'ayee71',
            repo: d.repo || 'Mmurtii',
            branch: d.branch || 'main',
            repoFullName: d.repoFullName,
            outcome: d.outcome || 'failed',
            httpStatus: typeof d.httpStatus === 'number' ? d.httpStatus : null,
            roundtripMs: typeof d.roundtripMs === 'number' ? d.roundtripMs : null,
            fileDiffCount: typeof d.fileDiffCount === 'number' ? d.fileDiffCount : 0,
            diffBreakdown: d.diffBreakdown || {
              modified: 0,
              untracked: 0,
              added: 0,
              deleted: 0,
              workspaceFiles: 0,
            },
            retried503Count: typeof d.retried503Count === 'number' ? d.retried503Count : 0,
            errorMessage: typeof d.errorMessage === 'string' ? d.errorMessage : null,
            summary: typeof d.summary === 'string' ? d.summary : '',
            actorEmail: typeof d.actorEmail === 'string' ? d.actorEmail : null,
          });
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, GITHUB_SYNC_LOGS_COLLECTION);
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, 10);
}

export async function runGitHubNetworkDiagnosticRequest(params: {
  owner: string;
  repo: string;
  branch: string;
  retryOptions?: ExponentialBackoffRetryOptions;
}): Promise<GitHubNetworkDiagnosticResult> {
  const valid = validateGitHubRepoInputs(params.owner, params.repo, params.branch);
  if (!valid.valid) {
    throw new Error(valid.reason || 'Invalid GitHub repository input');
  }

  const headers = await getAdminAuthHeaders();
  const { response: res, retried503Count } = await fetchWith503ExponentialBackoff(
    '/api/github/network-diagnostic',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        owner: valid.owner,
        repo: valid.repo,
        branch: valid.branch,
      }),
    },
    params.retryOptions
  );
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.syncStatus) {
    if (data?.syncStatus) {
      const failedDiag = data as GitHubNetworkDiagnosticResult;
      await saveGitHubSyncConfig(failedDiag.syncStatus).catch(() => undefined);
      const failedLog = createSyncLogFromStatus(
        'network_diagnostic',
        failedDiag.syncStatus,
        Math.max(retried503Count, failedDiag.connection?.retried503Count || 0)
      );
      failedLog.outcome = 'failed';
      failedLog.errorMessage = failedDiag.syncStatus.error || failedDiag.connection?.message || null;
      await recordGitHubSyncLogClient(failedLog).catch(() => undefined);
    }
    const suffix = retried503Count > 0 ? ` (after ${retried503Count} auto-retries)` : '';
    throw new Error(
      (data?.connection?.message || data?.syncStatus?.summary || data?.error || `HTTP ${res.status} running GitHub network diagnostic`) +
        suffix
    );
  }

  const diag = data as GitHubNetworkDiagnosticResult;
  await saveGitHubSyncConfig(diag.syncStatus);
  const logEntry = createSyncLogFromStatus('network_diagnostic', diag.syncStatus, diag.connection.retried503Count);
  logEntry.timestamp = diag.checkedAt;
  if (!diag.connection.connected) {
    logEntry.outcome = 'failed';
    logEntry.errorMessage = diag.syncStatus.error || diag.connection.message;
  } else if (
    diag.tokenHealth.status === 'invalid_or_expired' ||
    diag.tokenHealth.status === 'insufficient_scope'
  ) {
    logEntry.outcome = 'failed';
    logEntry.errorMessage = diag.tokenHealth.summary;
  }
  await recordGitHubSyncLogClient(logEntry).catch(() => undefined);
  return diag;
}

export async function runGitHubPingRequest(params: {
  owner: string;
  repo: string;
  branch: string;
  timeoutMs?: number;
  silent?: boolean;
}): Promise<GitHubPingResult> {
  const valid = validateGitHubRepoInputs(params.owner, params.repo, params.branch);
  if (!valid.valid) {
    throw new Error(valid.reason || 'Invalid GitHub repository input');
  }

  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/github/ping', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      owner: valid.owner,
      repo: valid.repo,
      branch: valid.branch,
      timeoutMs: params.timeoutMs,
      silent: params.silent === true,
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.classification) {
    throw new Error(data?.error || `HTTP ${res.status} executing GitHub API Ping`);
  }

  const ping = data as GitHubPingResult;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('seera_github_ping_updated', { detail: ping }));
  }

  const shouldRecordLog = !params.silent || !ping.ok || ping.classification !== 'ok';
  if (shouldRecordLog) {
    const logEntry: GitHubSyncLogEntry = {
      id: `ghsync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      timestamp: ping.checkedAt || new Date().toISOString(),
      action: 'ping',
      owner: ping.owner,
      repo: ping.repo,
      branch: ping.branch,
      repoFullName: ping.repoFullName,
      outcome: ping.ok ? 'success' : 'failed',
      httpStatus: ping.httpStatus,
      roundtripMs: ping.latencyMs,
      fileDiffCount: 0,
      diffBreakdown: { modified: 0, untracked: 0, added: 0, deleted: 0, workspaceFiles: 0 },
      retried503Count: 0,
      errorMessage: ping.ok
        ? ping.classification === 'transient_503'
          ? `Transient 503 observed on probe 1 (${ping.probe1.latencyMs}ms) before recovering.`
          : null
        : ping.error || ping.message,
      summary: ping.message,
      actorEmail: auth.currentUser?.email || null,
    };
    await recordGitHubSyncLogClient(logEntry).catch(() => undefined);
  }
  return ping;
}

export async function triggerManualGitHubSyncRequest(params: {
  owner: string;
  repo: string;
  branch: string;
  mode?: 'push_changes' | 'workflow_dispatch' | 'verify_and_guide';
  retryOptions?: ExponentialBackoffRetryOptions;
}): Promise<ManualSyncResult> {
  const valid = validateGitHubRepoInputs(params.owner, params.repo, params.branch);
  if (!valid.valid) {
    throw new Error(valid.reason || 'Invalid GitHub repository input');
  }

  const headers = await getAdminAuthHeaders();
  const { response: res, retried503Count } = await fetchWith503ExponentialBackoff(
    '/api/github/manual-sync',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        owner: valid.owner,
        repo: valid.repo,
        branch: valid.branch,
        mode: params.mode || 'workflow_dispatch',
      }),
    },
    params.retryOptions
  );
  const data = ((await res.json().catch(() => null)) || {}) as ManualSyncResult;
  if (data.latestStatus) {
    await saveGitHubSyncConfig(data.latestStatus);
  }
  await recordGitHubSyncLogClient(
    createSyncLogFromManualResult('workflow_dispatch', data, retried503Count)
  ).catch(() => undefined);
  if (!res.ok && !data.blocked) {
    const suffix = retried503Count > 0 ? ` (after ${retried503Count} auto-retries)` : '';
    throw new Error((data?.error || data?.message || `HTTP ${res.status} during manual sync`) + suffix);
  }
  return data;
}

export async function pushGitHubChangesRequest(params: {
  owner: string;
  repo: string;
  branch: string;
  retryOptions?: ExponentialBackoffRetryOptions;
}): Promise<ManualSyncResult> {
  const valid = validateGitHubRepoInputs(params.owner, params.repo, params.branch);
  if (!valid.valid) {
    throw new Error(valid.reason || 'Invalid GitHub repository input');
  }

  const headers = await getAdminAuthHeaders();
  const { response: res, retried503Count } = await fetchWith503ExponentialBackoff(
    '/api/github/push-changes',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        owner: valid.owner,
        repo: valid.repo,
        branch: valid.branch,
        mode: 'push_changes',
      }),
    },
    params.retryOptions
  );
  const data = ((await res.json().catch(() => null)) || {}) as ManualSyncResult;
  if (data.latestStatus) {
    await saveGitHubSyncConfig(data.latestStatus);
  }
  await recordGitHubSyncLogClient(
    createSyncLogFromManualResult('push_changes', data, retried503Count)
  ).catch(() => undefined);
  if (!res.ok && !data.blocked) {
    const suffix = retried503Count > 0 ? ` (after ${retried503Count} auto-retries)` : '';
    throw new Error((data?.error || data?.message || `HTTP ${res.status} while pushing changes`) + suffix);
  }
  return data;
}
