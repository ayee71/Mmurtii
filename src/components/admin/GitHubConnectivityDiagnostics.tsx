import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FolderGit2,
  Gauge,
  KeyRound,
  Lock,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Timer,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Language } from '../../i18n/translations';
import { useAuth } from '../../context/AuthContext';
import { isOwnerAccount, isOwnerEmail } from '../../services/ownerAuth';
import {
  GITHUB_REPO_PRESETS,
  loadSavedGitHubSyncConfig,
  runGitHubNetworkDiagnosticRequest,
  runGitHubPingRequest,
  type AuthTokenHealthStatus,
  type GitHubNetworkDiagnosticResult,
  type GitHubPingClassification,
  type GitHubPingResult,
  type GitHubSyncHealthStatus,
  type GitHubSyncStatusPayload,
} from '../../services/githubSyncService';

interface GitHubConnectivityDiagnosticsProps {
  currentLang: Language;
  owner?: string;
  repo?: string;
  branch?: string;
  onStatusChange?: (status: GitHubSyncStatusPayload) => void;
  onDiagnosticComplete?: (diagnostic: GitHubNetworkDiagnosticResult) => void;
  onPingComplete?: (ping: GitHubPingResult) => void;
  onOpenSyncModal?: () => void;
}

function formatTimestamp(iso: string | null | undefined, fallback: string): string {
  if (!iso) return fallback;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function statusMeta(status: GitHubSyncHealthStatus, lang: Language): {
  label: string;
  badgeClass: string;
  icon: React.ReactNode;
} {
  if (status === 'synced') {
    return {
      label: lang === 'om' ? 'Wal-qunnameera (Synced)' : lang === 'am' ? 'ተመሳስሏል (Synced)' : 'Connected & Synced',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
    };
  }
  if (status === 'changes_pending') {
    return {
      label: lang === 'om' ? 'Wal-simsiisa Eegaa Jira' : lang === 'am' ? 'ለውጦች በመጠባበቅ ላይ' : 'Connected · Pending Push',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      icon: <Activity className="w-4 h-4 text-amber-400 shrink-0" />,
    };
  }
  if (status === 'payload_risk') {
    return {
      label: lang === 'om' ? '503 Risk (Faayila Hedduu)' : lang === 'am' ? 'የፋይል ብዛት (503 ስጋት)' : 'Connected · 503 Payload Risk',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
    };
  }
  if (status === 'access_denied') {
    return {
      label: lang === 'om' ? 'Hayyama Dhabame (404/403)' : lang === 'am' ? 'መዳረሻ ተከልክሏል (404/403)' : 'Access Denied / Not Found',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
      icon: <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />,
    };
  }
  if (status === 'error') {
    return {
      label: lang === 'om' ? 'Wal-qunnamtii Kufeera' : lang === 'am' ? 'የግንኙነት ስህተት' : 'Connection Failed',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
      icon: <WifiOff className="w-4 h-4 text-rose-400 shrink-0" />,
    };
  }
  return {
    label: lang === 'om' ? 'Hin Qoramne' : lang === 'am' ? 'አልተፈተሸም' : 'Unchecked',
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    icon: <Wifi className="w-4 h-4 text-slate-400 shrink-0" />,
  };
}

function tokenHealthMeta(status: AuthTokenHealthStatus | undefined): {
  label: string;
  colorClass: string;
  icon: React.ReactNode;
} {
  switch (status) {
    case 'healthy':
      return {
        label: 'Healthy (Authenticated)',
        colorClass: 'text-emerald-300',
        icon: <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />,
      };
    case 'insufficient_scope':
      return {
        label: 'Insufficient Scope / Access',
        colorClass: 'text-amber-300',
        icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
      };
    case 'invalid_or_expired':
      return {
        label: 'Invalid or Expired (401)',
        colorClass: 'text-rose-300',
        icon: <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />,
      };
    case 'not_configured':
      return {
        label: 'Not Configured (Public Read-Only)',
        colorClass: 'text-amber-300',
        icon: <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />,
      };
    case 'network_error':
      return {
        label: 'Unverified (Network Error)',
        colorClass: 'text-rose-300',
        icon: <WifiOff className="w-4 h-4 text-rose-400 shrink-0" />,
      };
    default:
      return {
        label: 'Pending Probe',
        colorClass: 'text-slate-300',
        icon: <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />,
      };
  }
}

function pingClassificationMeta(classification: GitHubPingClassification): {
  label: string;
  badgeClass: string;
} {
  switch (classification) {
    case 'ok':
      return {
        label: 'Reachable · No Timeout / No 503',
        badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      };
    case 'transient_503':
      return {
        label: 'Transient 503 (Recovered on Probe 2)',
        badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      };
    case 'persistent_503':
      return {
        label: 'Persistent 503 Service Unavailable',
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
      };
    case 'timeout':
      return {
        label: 'API Timeout (Aborted)',
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
      };
    case 'rate_limited':
      return {
        label: 'Rate Limited (403/429)',
        badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      };
    case 'auth_error':
      return {
        label: 'Auth / Permission Error',
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
      };
    default:
      return {
        label: classification === 'network_error' ? 'Network Error' : 'HTTP Error',
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
      };
  }
}

export const GitHubConnectivityDiagnostics: React.FC<GitHubConnectivityDiagnosticsProps> = ({
  currentLang,
  owner,
  repo,
  branch,
  onStatusChange,
  onDiagnosticComplete,
  onPingComplete,
  onOpenSyncModal,
}) => {
  const { user, profile } = useAuth();
  const isAdminUser =
    Boolean(user?.emailVerified) &&
    (isOwnerAccount(
      user?.email || (profile as any)?.email,
      profile?.visitorName || profile?.appUsername,
      typeof window !== 'undefined' ? localStorage.getItem('seera_owner_key') : null
    ) ||
      isOwnerEmail(typeof window !== 'undefined' ? localStorage.getItem('seera_owner_email') : null));

  const [targetRepo, setTargetRepo] = useState<{ owner: string; repo: string; branch: string }>({
    owner: owner || 'ayee71',
    repo: repo || 'Mmurtii',
    branch: branch || 'main',
  });
  const [networkDiag, setNetworkDiag] = useState<GitHubNetworkDiagnosticResult | null>(null);
  const [runningCheck, setRunningCheck] = useState<boolean>(false);
  const [pinging, setPinging] = useState<boolean>(false);
  const [pingResult, setPingResult] = useState<GitHubPingResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryNotice, setRetryNotice] = useState<string | null>(null);

  const handlePingApi = useCallback(async () => {
    if (!isAdminUser || !user) return;
    setPinging(true);
    setErrorMsg(null);
    try {
      const result = await runGitHubPingRequest({
        owner: targetRepo.owner,
        repo: targetRepo.repo,
        branch: targetRepo.branch,
      });
      setPingResult(result);
      onPingComplete?.(result);
    } catch (err: any) {
      setErrorMsg(err?.message || 'GitHub API ping command failed.');
    } finally {
      setPinging(false);
    }
  }, [isAdminUser, user, targetRepo, onPingComplete]);

  const runLiveNetworkDiagnostic = useCallback(
    async (explicitTarget?: { owner: string; repo: string; branch: string }) => {
      if (!isAdminUser || !user) return;
      setRunningCheck(true);
      setErrorMsg(null);
      setRetryNotice(null);
      try {
        let nextTarget = explicitTarget;
        if (!nextTarget) {
          const saved = await loadSavedGitHubSyncConfig().catch(() => null);
          nextTarget = {
            owner: owner || saved?.owner || 'ayee71',
            repo: repo || saved?.repo || 'Mmurtii',
            branch: branch || saved?.branch || 'main',
          };
        }
        setTargetRepo(nextTarget);
        const result = await runGitHubNetworkDiagnosticRequest({
          ...nextTarget,
          retryOptions: {
            onRetry: (info) =>
              setRetryNotice(
                `503 Service Unavailable — auto-retrying (${info.attempt}/${info.maxRetries}) in ${info.delayMs}ms...`
              ),
          },
        });
        setNetworkDiag(result);
        onStatusChange?.(result.syncStatus);
        onDiagnosticComplete?.(result);
      } catch (err: any) {
        setErrorMsg(err?.message || 'GitHub API live network diagnostic failed.');
      } finally {
        setRetryNotice(null);
        setRunningCheck(false);
      }
    },
    [isAdminUser, user, owner, repo, branch, onStatusChange, onDiagnosticComplete]
  );

  useEffect(() => {
    if (!isAdminUser) return;
    runLiveNetworkDiagnostic(
      owner && repo ? { owner, repo, branch: branch || 'main' } : undefined
    );
  }, [isAdminUser, owner, repo, branch, runLiveNetworkDiagnostic]);

  if (!isAdminUser) {
    return (
      <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-5 flex items-start gap-3 text-xs text-rose-200">
        <Lock className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-white">Admin-Only Diagnostics Restricted</div>
          <p className="text-slate-300">
            GitHub API network diagnostics require a verified SuperAdmin / Owner account.
          </p>
        </div>
      </div>
    );
  }

  const syncStatus = networkDiag?.syncStatus || null;
  const uiStatus = statusMeta(syncStatus?.status || 'unchecked', currentLang);
  const isConnected = Boolean(networkDiag?.connection?.connected);
  const tokenUi = tokenHealthMeta(networkDiag?.tokenHealth?.status);

  return (
    <section
      aria-label="Admin GitHub API Live Network Diagnostics"
      className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-mono uppercase tracking-wider text-amber-400 font-semibold">
              Live GitHub API Network Diagnostic
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-200">
              {targetRepo.owner}/{targetRepo.repo} ({targetRepo.branch})
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-400">
              Checked: {formatTimestamp(networkDiag?.checkedAt, 'Not checked')}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            {isConnected ? (
              <Wifi className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <WifiOff className="w-5 h-5 text-amber-400 shrink-0" />
            )}
            <span>
              {currentLang === 'om'
                ? 'Qorannoo Networkii GitHub API, Rate Limit fi Token'
                : currentLang === 'am'
                ? 'የGitHub API ኔትወርክ፣ የሬት ገደብ እና የቶከን ጤና ምርመራ'
                : 'GitHub API Network, Rate Limit & Token Health Diagnostics'}
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            {networkDiag?.connection?.message ||
              (runningCheck
                ? 'Running live GitHub REST API diagnostic against /rate_limit and repository endpoints...'
                : 'Runs a live server-side check against GitHub REST API to verify connectivity, quota limits, and token permissions.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {GITHUB_REPO_PRESETS.map((preset) => {
            const active = targetRepo.owner === preset.owner && targetRepo.repo === preset.repo;
            return (
              <button
                key={`${preset.owner}/${preset.repo}`}
                type="button"
                disabled={runningCheck}
                onClick={() =>
                  runLiveNetworkDiagnostic({
                    owner: preset.owner,
                    repo: preset.repo,
                    branch: preset.branch,
                  })
                }
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-semibold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {preset.owner}/{preset.repo}
              </button>
            );
          })}

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${uiStatus.badgeClass}`}
          >
            {uiStatus.icon}
            <span>{uiStatus.label}</span>
          </span>

          <button
            type="button"
            onClick={() => runLiveNetworkDiagnostic(targetRepo)}
            disabled={runningCheck || pinging}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${runningCheck ? 'animate-spin' : ''}`} />
            <span>
              {runningCheck
                ? currentLang === 'om'
                  ? 'Qorachaa jira...'
                  : 'Running Diagnostic...'
                : currentLang === 'om'
                ? 'Irra Deebi\'ii Yaali (Retry Sync)'
                : currentLang === 'am'
                ? 'እንደገና ሞክር (Retry Sync)'
                : 'Retry Sync'}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePingApi}
            disabled={pinging || runningCheck}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-50 text-sky-200 border border-sky-500/40 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Radio className={`w-4 h-4 text-sky-400 ${pinging ? 'animate-spin' : ''}`} />
            <span>{pinging ? 'Pinging API...' : 'Ping GitHub API'}</span>
          </button>

          {onOpenSyncModal && (
            <button
              type="button"
              onClick={onOpenSyncModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderGit2 className="w-4 h-4 text-sky-400" />
              <span>GitHub Sync Modal</span>
            </button>
          )}
        </div>
      </div>

      {retryNotice && (
        <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2 font-mono tabular-nums">
          <RefreshCw className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
          <span>{retryNotice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-200 text-xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => runLiveNetworkDiagnostic(targetRepo)}
            disabled={runningCheck}
            className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-100 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* Flat 4-cell Network, Rate Limit, Token Health & Sync Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-800 rounded-xl bg-slate-950 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 overflow-hidden text-xs">
        <div className="p-4 space-y-1.5">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
            <Wifi className="w-3.5 h-3.5 text-slate-400" />
            <span>Connection Status</span>
          </div>
          <div
            className={`text-sm font-bold font-mono tabular-nums ${
              isConnected ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {runningCheck
              ? 'Probing API...'
              : networkDiag
              ? `${isConnected ? 'Connected' : 'Failed'} · HTTP ${networkDiag.connection.httpStatus ?? 'ERR'} · ${
                  networkDiag.connection.roundtripMs
                }ms`
              : 'Not Checked'}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {networkDiag?.connection?.endpoint || 'https://api.github.com'}
            {networkDiag && networkDiag.connection.retried503Count > 0
              ? ` · 503 retries: ${networkDiag.connection.retried503Count}`
              : ''}
          </div>
        </div>

        <div className="p-4 space-y-1.5">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-slate-400" />
            <span>API Rate Limits</span>
          </div>
          <div className="text-sm font-bold text-white font-mono tabular-nums">
            {networkDiag && networkDiag.rateLimits.remaining !== null && networkDiag.rateLimits.limit !== null
              ? `${networkDiag.rateLimits.remaining} / ${networkDiag.rateLimits.limit} remaining`
              : networkDiag && networkDiag.rateLimits.remaining !== null
              ? `${networkDiag.rateLimits.remaining} remaining`
              : '—'}
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Used: {networkDiag?.rateLimits?.used ?? '—'} · Resets:{' '}
            {formatTimestamp(networkDiag?.rateLimits?.resetAt, '—')}
          </div>
        </div>

        <div className="p-4 space-y-1.5">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-slate-400" />
            <span>Authentication Token Health</span>
          </div>
          <div className={`text-sm font-bold flex items-center gap-1.5 ${tokenUi.colorClass}`}>
            {tokenUi.icon}
            <span>{tokenUi.label}</span>
          </div>
          <div className="text-[11px] text-slate-400">
            {networkDiag?.tokenHealth?.configuredOnServer
              ? `Type: ${networkDiag.tokenHealth.tokenKind}${
                  networkDiag.tokenHealth.scopes.length > 0
                    ? ` · Scopes: ${networkDiag.tokenHealth.scopes.join(', ')}`
                    : ''
                }`
              : 'Server GITHUB_TOKEN unset (60 req/hr cap)'}
          </div>
        </div>

        <div className="p-4 space-y-1.5">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
            Repo Permissions & Diffs
          </div>
          <div className="text-sm font-bold text-white font-mono tabular-nums">
            {networkDiag?.tokenHealth?.repoPermissions
              ? `Pull:${networkDiag.tokenHealth.repoPermissions.pull ? 'Y' : 'N'} Push:${
                  networkDiag.tokenHealth.repoPermissions.push ? 'Y' : 'N'
                } Admin:${networkDiag.tokenHealth.repoPermissions.admin ? 'Y' : 'N'}`
              : syncStatus
              ? `${syncStatus.workspace.pendingFilesTotalCount} local file(s)`
              : '—'}
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Last Sync: {formatTimestamp(syncStatus?.lastSuccessfulSyncAt, 'Never synced')}
          </div>
        </div>
      </div>

      {/* Ping Diagnostic Result (Timeout vs. Transient/Persistent 503 + Latency) */}
      {(pingResult || pinging) && (
        <div className="p-4 rounded-xl bg-slate-950 border border-sky-500/35 text-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-white">
              <Timer className="w-4 h-4 text-sky-400 shrink-0" />
              <span>GitHub API Ping Result (Timeout vs. 503 &amp; Latency)</span>
            </div>
            {pingResult && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                  pingClassificationMeta(pingResult.classification).badgeClass
                }`}
              >
                <span>{pingClassificationMeta(pingResult.classification).label}</span>
              </span>
            )}
          </div>

          {pinging ? (
            <div className="text-slate-300 font-mono">
              Executing single-shot unmasked probe against https://api.github.com/repos/{targetRepo.owner}/
              {targetRepo.repo}...
            </div>
          ) : (
            pingResult && (
              <>
                <p className="text-slate-200 leading-relaxed">{pingResult.message}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-400 tabular-nums pt-1 border-t border-slate-800/80">
                  <span>
                    Latency: <strong className="text-white">{pingResult.latencyMs}ms</strong>
                  </span>
                  <span>
                    Timeout Limit: <strong className="text-slate-200">{pingResult.timeoutMs}ms</strong>
                  </span>
                  <span>
                    Timed Out: <strong className="text-slate-200">{pingResult.timedOut ? 'Yes' : 'No'}</strong>
                  </span>
                  <span>
                    503 Status:{' '}
                    <strong className="text-slate-200">
                      {pingResult.is503
                        ? pingResult.isTransient503
                          ? 'Yes (Transient)'
                          : 'Yes (Persistent)'
                        : 'No'}
                    </strong>
                  </span>
                  <span>
                    HTTP: <strong className="text-slate-200">{pingResult.httpStatus ?? 'ERR'}</strong>
                  </span>
                  {pingResult.githubRequestId && (
                    <span>
                      Request ID: <strong className="text-slate-300">{pingResult.githubRequestId}</strong>
                    </span>
                  )}
                </div>
                {pingResult.probe2 && (
                  <div className="text-[11px] font-mono text-amber-200/90 tabular-nums">
                    Probe 1: HTTP {pingResult.probe1.httpStatus ?? 'ERR'} ({pingResult.probe1.latencyMs}ms) → Probe 2: HTTP{' '}
                    {pingResult.probe2.httpStatus ?? 'ERR'} ({pingResult.probe2.latencyMs}ms)
                  </div>
                )}
              </>
            )
          )}
        </div>
      )}

      {/* Token Health Detail & Remediation Row */}
      {networkDiag && (
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-200">Token & Endpoint Assessment</span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              /rate_limit HTTP {networkDiag.connection.rateLimitHttpStatus ?? 'ERR'} · Core:{' '}
              {networkDiag.rateLimits.remaining ?? '—'} · Search:{' '}
              {networkDiag.rateLimits.searchRemaining ?? '—'} · GraphQL:{' '}
              {networkDiag.rateLimits.graphqlRemaining ?? '—'}
            </span>
          </div>
          <p className="text-slate-300 leading-relaxed">{networkDiag.tokenHealth.summary}</p>
          {networkDiag.tokenHealth.remediationSteps.length > 0 && (
            <ul className="pl-4 list-disc space-y-1 text-amber-200/90 text-[11px]">
              {networkDiag.tokenHealth.remediationSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
