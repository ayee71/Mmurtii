import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Clock, RefreshCw, ShieldAlert } from 'lucide-react';
import { Language } from '../../i18n/translations';
import { useAuth } from '../../context/AuthContext';
import { isOwnerAccount, isOwnerEmail } from '../../services/ownerAuth';
import {
  checkGitHubSyncStatusNow,
  fetchGitHubSyncStatus,
  loadSavedGitHubSyncConfig,
  runGitHubPingRequest,
  type GitHubPingResult,
  type GitHubSyncHealthStatus,
  type GitHubSyncStatusPayload,
} from '../../services/githubSyncService';

const DEFAULT_TARGET = {
  owner: 'ayee71',
  repo: 'Mmurtii',
  branch: 'main',
};

export const GITHUB_PING_POLL_INTERVAL_MS = 45_000;
export const GITHUB_PING_SLOW_LATENCY_MS = 1200;

interface GitHubSyncHealthIndicatorProps {
  currentLang?: Language;
  onOpenModal: () => void;
  className?: string;
  pollIntervalMs?: number;
  slowLatencyThresholdMs?: number;
  forceVisible?: boolean;
}

export type SyncHealthVisualTier = 'healthy' | 'degraded' | 'error' | 'checking';

export interface HealthVisual {
  tier: SyncHealthVisualTier;
  statusLabel: string;
  latencyLabel: string | null;
  buttonClass: string;
  dotClass: string;
  icon: React.ReactNode;
}

export function getGitHubSyncHealthVisual(params: {
  status: GitHubSyncHealthStatus;
  pingResult: GitHubPingResult | null;
  lang: Language;
  checking: boolean;
  retryAttempt: number | null;
  slowLatencyThresholdMs?: number;
}): HealthVisual {
  const {
    status,
    pingResult,
    lang,
    checking,
    retryAttempt,
    slowLatencyThresholdMs = GITHUB_PING_SLOW_LATENCY_MS,
  } = params;

  if (retryAttempt !== null) {
    return {
      tier: 'degraded',
      statusLabel: `Retrying 503 (${retryAttempt})`,
      latencyLabel: pingResult ? `${pingResult.latencyMs}ms` : null,
      buttonClass: 'bg-amber-950/60 hover:bg-amber-900/60 text-amber-200 border-amber-500/50',
      dotClass: 'bg-amber-400',
      icon: <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />,
    };
  }

  if (checking && !pingResult && status === 'unchecked') {
    return {
      tier: 'checking',
      statusLabel: lang === 'om' ? 'Qorachaa...' : lang === 'am' ? 'በመፈተሽ...' : 'Checking...',
      latencyLabel: null,
      buttonClass: 'bg-amber-950/50 hover:bg-amber-900/60 text-amber-200 border-amber-500/45',
      dotClass: 'bg-amber-400 animate-pulse',
      icon: <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />,
    };
  }

  // Live /api/github/ping result drives connectivity & latency visual state
  if (pingResult) {
    const latencyLabel = `${pingResult.latencyMs}ms`;

    if (!pingResult.ok) {
      let failureText = lang === 'om' ? 'Dogoggora' : lang === 'am' ? 'ስህተት' : 'Error';
      if (pingResult.classification === 'timeout') {
        failureText = lang === 'om' ? 'Yeroon Darbe' : lang === 'am' ? 'ጊዜው አልፏል' : 'Timeout';
      } else if (pingResult.classification === 'persistent_503') {
        failureText = '503 Down';
      } else if (pingResult.classification === 'auth_error') {
        failureText = 'Auth Error';
      } else if (pingResult.classification === 'rate_limited') {
        failureText = 'Rate Limit';
      }

      return {
        tier: 'error',
        statusLabel: failureText,
        latencyLabel,
        buttonClass: 'bg-rose-950/60 hover:bg-rose-900/65 text-rose-200 border-rose-500/50',
        dotClass: 'bg-rose-400',
        icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
      };
    }

    if (status === 'access_denied' || status === 'error') {
      return {
        tier: 'error',
        statusLabel: lang === 'om' ? 'Dogoggora' : lang === 'am' ? 'ስህተት' : 'Error',
        latencyLabel,
        buttonClass: 'bg-rose-950/55 hover:bg-rose-900/60 text-rose-200 border-rose-500/45',
        dotClass: 'bg-rose-400',
        icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
      };
    }

    if (pingResult.classification === 'transient_503') {
      return {
        tier: 'degraded',
        statusLabel: '503 Recovered',
        latencyLabel,
        buttonClass: 'bg-amber-950/55 hover:bg-amber-900/60 text-amber-200 border-amber-500/50',
        dotClass: 'bg-amber-400',
        icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
      };
    }

    if (pingResult.latencyMs >= slowLatencyThresholdMs) {
      return {
        tier: 'degraded',
        statusLabel: lang === 'om' ? 'Suuta' : lang === 'am' ? 'ቀርፋፋ' : 'High Latency',
        latencyLabel,
        buttonClass: 'bg-amber-950/55 hover:bg-amber-900/60 text-amber-200 border-amber-500/50',
        dotClass: 'bg-amber-400',
        icon: <Activity className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
      };
    }

    return {
      tier: 'healthy',
      statusLabel: lang === 'om' ? 'Qophaa\'aa' : lang === 'am' ? 'ጤናማ' : 'Healthy',
      latencyLabel,
      buttonClass: 'bg-emerald-950/55 hover:bg-emerald-900/65 text-emerald-200 border-emerald-500/50',
      dotClass: 'bg-emerald-400',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
    };
  }

  // Fallback before first ping arrives (or if status check ran first)
  if (status === 'synced') {
    return {
      tier: 'healthy',
      statusLabel: lang === 'om' ? 'Synced' : lang === 'am' ? 'ተመሳስሏል' : 'Synced',
      latencyLabel: null,
      buttonClass: 'bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-200 border-emerald-500/45',
      dotClass: 'bg-emerald-400',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
    };
  }
  if (status === 'error' || status === 'access_denied') {
    return {
      tier: 'error',
      statusLabel: lang === 'om' ? 'Dogoggora' : lang === 'am' ? 'ስህተት' : 'Error',
      latencyLabel: null,
      buttonClass: 'bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 border-rose-500/45',
      dotClass: 'bg-rose-400',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
    };
  }
  if (status === 'payload_risk') {
    return {
      tier: 'degraded',
      statusLabel: '503 Risk',
      latencyLabel: null,
      buttonClass: 'bg-amber-950/50 hover:bg-amber-900/60 text-amber-200 border-amber-500/45',
      dotClass: 'bg-amber-400',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
    };
  }
  return {
    tier: 'degraded',
    statusLabel:
      status === 'changes_pending'
        ? lang === 'om'
          ? 'Eegaa Jira'
          : lang === 'am'
          ? 'በመጠባበቅ ላይ'
          : 'Pending'
        : lang === 'om'
        ? 'Qoradhu'
        : lang === 'am'
        ? 'በመጠባበቅ ላይ'
        : 'Pending',
    latencyLabel: null,
    buttonClass: 'bg-amber-950/50 hover:bg-amber-900/60 text-amber-200 border-amber-500/45',
    dotClass: 'bg-amber-400',
    icon: <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
  };
}

export const GitHubSyncHealthIndicator: React.FC<GitHubSyncHealthIndicatorProps> = ({
  currentLang = 'om',
  onOpenModal,
  className = '',
  pollIntervalMs = GITHUB_PING_POLL_INTERVAL_MS,
  slowLatencyThresholdMs = GITHUB_PING_SLOW_LATENCY_MS,
  forceVisible = false,
}) => {
  const { user, profile, authClaims } = useAuth();
  const isAdminUser =
    forceVisible ||
    Boolean(authClaims.isTrustedAdmin) ||
    (Boolean(user?.emailVerified) &&
      (isOwnerAccount(
        user?.email || (profile as any)?.email,
        profile?.visitorName || profile?.appUsername,
        typeof window !== 'undefined' ? localStorage.getItem('seera_owner_key') : null
      ) ||
        isOwnerEmail(typeof window !== 'undefined' ? localStorage.getItem('seera_owner_email') : null)));

  const [target, setTarget] = useState(DEFAULT_TARGET);
  const targetRef = useRef(DEFAULT_TARGET);
  const [healthStatus, setHealthStatus] = useState<GitHubSyncHealthStatus>('unchecked');
  const [pingResult, setPingResult] = useState<GitHubPingResult | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [retryAttempt, setRetryAttempt] = useState<number | null>(null);
  const pingInFlightRef = useRef(false);

  const pollPingNow = useCallback(async () => {
    if (!isAdminUser || !user || pingInFlightRef.current) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

    pingInFlightRef.current = true;
    try {
      const ping = await runGitHubPingRequest({
        ...targetRef.current,
        timeoutMs: 6000,
        silent: true,
      });
      setPingResult(ping);
      setLastCheckedAt(ping.checkedAt);
      setLastError(ping.error);
    } catch (err: any) {
      setPingResult((prev) => ({
        ok: false,
        checkedAt: new Date().toISOString(),
        owner: targetRef.current.owner,
        repo: targetRef.current.repo,
        branch: targetRef.current.branch,
        repoFullName: `${targetRef.current.owner}/${targetRef.current.repo}`,
        endpoint: `https://api.github.com/repos/${targetRef.current.owner}/${targetRef.current.repo}`,
        classification: 'network_error',
        latencyMs: prev?.latencyMs ?? 0,
        timeoutMs: 6000,
        timedOut: false,
        is503: false,
        isTransient503: false,
        httpStatus: null,
        rateLimitRemaining: prev?.rateLimitRemaining ?? null,
        rateLimitLimit: prev?.rateLimitLimit ?? null,
        githubRequestId: null,
        probe1: {
          endpoint: `https://api.github.com/repos/${targetRef.current.owner}/${targetRef.current.repo}`,
          httpStatus: null,
          latencyMs: 0,
          timedOut: false,
          is503: false,
          githubRequestId: null,
          error: err?.message || 'Ping request failed',
        },
        probe2: null,
        message: err?.message || 'Could not reach /api/github/ping',
        error: err?.message || 'Ping request failed',
      }));
      setLastError(err?.message || 'Ping request failed');
    } finally {
      pingInFlightRef.current = false;
    }
  }, [isAdminUser, user]);

  const refreshHealth = useCallback(async () => {
    if (!isAdminUser || !user) return;
    setIsChecking(true);
    setRetryAttempt(null);
    setLastError(null);

    try {
      let activeTarget = DEFAULT_TARGET;
      const saved = await loadSavedGitHubSyncConfig().catch(() => null);
      if (saved?.owner && saved?.repo) {
        activeTarget = {
          owner: saved.owner,
          repo: saved.repo,
          branch: saved.branch || 'main',
        };
        targetRef.current = activeTarget;
        setTarget(activeTarget);
        if (saved.status) setHealthStatus(saved.status);
        if (saved.lastCheckedAt) setLastCheckedAt(saved.lastCheckedAt);
      }

      const [cachedOrInitial] = await Promise.all([
        fetchGitHubSyncStatus({
          ...activeTarget,
          retryOptions: {
            maxRetries: 3,
            onRetry: (info) => setRetryAttempt(info.attempt),
          },
        }),
        pollPingNow(),
      ]);

      setHealthStatus(cachedOrInitial.status);
      if (cachedOrInitial.lastCheckedAt) {
        setLastCheckedAt((prev) => prev || cachedOrInitial.lastCheckedAt);
      }

      // If no live check has run yet in this session, probe repository metadata once
      if (cachedOrInitial.status === 'unchecked' || !cachedOrInitial.lastCheckedAt) {
        const live = await checkGitHubSyncStatusNow({
          ...activeTarget,
          retryOptions: {
            maxRetries: 3,
            onRetry: (info) => setRetryAttempt(info.attempt),
          },
        });
        setHealthStatus(live.status);
        setLastCheckedAt(live.lastCheckedAt);
        setLastError(live.error);
      }
    } catch (err: any) {
      setHealthStatus('error');
      setLastError(err?.message || 'Mmurtii connection check failed.');
    } finally {
      setRetryAttempt(null);
      setIsChecking(false);
    }
  }, [isAdminUser, user, pollPingNow]);

  useEffect(() => {
    if (!isAdminUser || !user) return;
    refreshHealth();
  }, [isAdminUser, user, refreshHealth]);

  // Continuous /api/github/ping polling while Admin header is mounted & tab is visible
  useEffect(() => {
    if (!isAdminUser || !user || pollIntervalMs <= 0) return;

    const intervalId = window.setInterval(() => {
      pollPingNow();
    }, pollIntervalMs);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        pollPingNow();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isAdminUser, user, pollIntervalMs, pollPingNow]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isAdminUser) return;

    const handleSyncUpdated = (event: Event) => {
      const custom = event as CustomEvent<GitHubSyncStatusPayload | undefined>;
      const detail = custom.detail;
      if (detail?.status) {
        targetRef.current = {
          owner: detail.owner || DEFAULT_TARGET.owner,
          repo: detail.repo || DEFAULT_TARGET.repo,
          branch: detail.branch || DEFAULT_TARGET.branch,
        };
        setTarget(targetRef.current);
        setHealthStatus(detail.status);
        setLastCheckedAt(detail.lastCheckedAt);
        setLastError(detail.error);
      }
    };

    const handlePingUpdated = (event: Event) => {
      const custom = event as CustomEvent<GitHubPingResult | undefined>;
      const detail = custom.detail;
      if (detail?.classification) {
        setPingResult(detail);
        setLastCheckedAt(detail.checkedAt);
        setLastError(detail.error);
      }
    };

    const handleOnline = () => {
      refreshHealth();
    };

    window.addEventListener('seera_github_sync_status_updated', handleSyncUpdated);
    window.addEventListener('seera_github_ping_updated', handlePingUpdated);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('seera_github_sync_status_updated', handleSyncUpdated);
      window.removeEventListener('seera_github_ping_updated', handlePingUpdated);
      window.removeEventListener('online', handleOnline);
    };
  }, [isAdminUser, refreshHealth]);

  if (!isAdminUser) {
    return null;
  }

  const repoLabel = `${target.owner}/${target.repo}`;
  const visual = getGitHubSyncHealthVisual({
    status: healthStatus,
    pingResult,
    lang: currentLang,
    checking: isChecking,
    retryAttempt,
    slowLatencyThresholdMs,
  });

  const rateLimitPart =
    pingResult?.rateLimitRemaining !== null && pingResult?.rateLimitRemaining !== undefined
      ? ` · Rate Limit: ${pingResult.rateLimitRemaining}`
      : '';
  const httpPart = pingResult?.httpStatus ? ` · HTTP ${pingResult.httpStatus}` : '';
  const checkedPart = lastCheckedAt ? ` · Checked ${new Date(lastCheckedAt).toLocaleTimeString()}` : '';
  const syncNotePart =
    healthStatus === 'payload_risk'
      ? ' · Workspace has 503 payload risk (use batched Push Changes)'
      : '';
  const titleText = `Sync Health (${repoLabel}): ${visual.statusLabel}${
    visual.latencyLabel ? ` (${visual.latencyLabel})` : ''
  }${httpPart}${rateLimitPart}${checkedPart}${syncNotePart}${
    lastError ? ` · ${lastError}` : ''
  } — Click to open GitHub Sync & Diagnostics`;

  return (
    <button
      type="button"
      onClick={onOpenModal}
      data-sync-health-tier={visual.tier}
      aria-live="polite"
      aria-label={`Sync Health (${repoLabel}): ${visual.statusLabel}${visual.latencyLabel ? `, ${visual.latencyLabel}` : ''}`}
      title={titleText}
      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${visual.buttonClass} ${className}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${visual.dotClass}`} aria-hidden="true" />
      {visual.icon}
      <span className="whitespace-nowrap shrink-0">Sync Health</span>
      <span className="hidden sm:inline font-mono text-[11px] opacity-90 whitespace-nowrap shrink-0 tabular-nums">
        · {visual.statusLabel}
        {visual.latencyLabel ? ` · ${visual.latencyLabel}` : ''}
      </span>
    </button>
  );
};
