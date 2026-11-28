import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileDiff,
  History,
  Lock,
  RefreshCw,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { Language } from '../../i18n/translations';
import { useAuth } from '../../context/AuthContext';
import { isOwnerAccount, isOwnerEmail } from '../../services/ownerAuth';
import {
  fetchLast10GitHubSyncLogs,
  loadSavedGitHubSyncConfig,
  runGitHubNetworkDiagnosticRequest,
  type GitHubSyncLogEntry,
} from '../../services/githubSyncService';

interface GitHubSyncLogsPanelProps {
  currentLang: Language;
  refreshTrigger?: number;
  onSyncCompleted?: () => void;
}

function formatLogTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatActionLabel(action: GitHubSyncLogEntry['action']): string {
  switch (action) {
    case 'network_diagnostic':
      return 'Network Diagnostic';
    case 'ping':
      return 'API Ping Diagnostic';
    case 'connectivity_check':
      return 'Connectivity Check';
    case 'push_changes':
      return 'Push Changes';
    case 'workflow_dispatch':
      return 'Deploy Workflow Dispatch';
    default:
      return 'Sync Status';
  }
}

function outcomePresentation(outcome: GitHubSyncLogEntry['outcome']): {
  label: string;
  cls: string;
  icon: React.ReactNode;
} {
  if (outcome === 'success') {
    return {
      label: 'Success',
      cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
    };
  }
  if (outcome === 'blocked') {
    return {
      label: 'Blocked',
      cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
    };
  }
  return {
    label: 'Failed',
    cls: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
  };
}

export const GitHubSyncLogsPanel: React.FC<GitHubSyncLogsPanelProps> = ({
  currentLang,
  refreshTrigger = 0,
  onSyncCompleted,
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

  const [logs, setLogs] = useState<GitHubSyncLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState<boolean>(true);
  const [runningSyncCheck, setRunningSyncCheck] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    if (!isAdminUser || !user) return;
    setLoadingLogs(true);
    setErrorMsg(null);
    try {
      const items = await fetchLast10GitHubSyncLogs();
      setLogs(items.slice(0, 10));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load GitHub synchronization logs.');
    } finally {
      setLoadingLogs(false);
    }
  }, [isAdminUser, user]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs, refreshTrigger]);

  const handleRunLiveCheckAndLog = async () => {
    if (!isAdminUser || !user) return;
    setRunningSyncCheck(true);
    setErrorMsg(null);
    try {
      const saved = await loadSavedGitHubSyncConfig().catch(() => null);
      await runGitHubNetworkDiagnosticRequest({
        owner: saved?.owner || 'ayee71',
        repo: saved?.repo || 'Mmurtii',
        branch: saved?.branch || 'main',
      });
      await loadLogs();
      onSyncCompleted?.();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Live GitHub sync check failed.');
    } finally {
      setRunningSyncCheck(false);
    }
  };

  if (!isAdminUser) {
    return (
      <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-6 flex items-start gap-3 text-xs text-rose-200">
        <Lock className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-white">Admin Access Required</div>
          <p className="text-slate-300">
            GitHub synchronization logs and failure diagnostics are restricted to verified Admin accounts.
          </p>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Last 10 GitHub Synchronization Logs"
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="font-mono uppercase tracking-wider text-amber-400 font-semibold">
              GitHub Synchronization History
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-300">
              Showing {logs.length} of max 10 recent logs
            </span>
          </div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
            <History className="w-5 h-5 text-amber-400 shrink-0" />
            <span>
              {currentLang === 'om'
                ? 'Galmeewwan Wal-simsiisa GitHub 10n Dhumaa'
                : currentLang === 'am'
                ? 'የመጨረሻዎቹ 10 የGitHub ማመሳሰል ምዝግብ ማስታወሻዎች'
                : 'Last 10 GitHub Synchronization Logs'}
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            Real timestamps, file diff counts, HTTP statuses, and error details recorded from backend sync operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadLogs}
            disabled={loadingLogs || runningSyncCheck}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white border border-slate-700 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loadingLogs ? 'animate-spin' : ''}`} />
            <span>Refresh Logs</span>
          </button>

          <button
            type="button"
            onClick={handleRunLiveCheckAndLog}
            disabled={runningSyncCheck || loadingLogs}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Terminal className={`w-4 h-4 ${runningSyncCheck ? 'animate-spin' : ''}`} />
            <span>{runningSyncCheck ? 'Running Sync Check...' : 'Run Live Sync Check'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loadingLogs && logs.length === 0 ? (
        <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center gap-3 text-xs text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
          <span>Loading GitHub synchronization logs...</span>
        </div>
      ) : logs.length === 0 ? (
        <div className="p-10 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-3">
          <History className="w-8 h-8 text-slate-600 mx-auto" />
          <div className="text-sm font-semibold text-white">No GitHub Synchronization Logs Recorded Yet</div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Click &ldquo;Run Live Sync Check&rdquo; above or trigger a sync check/push from Tab 11 to record real synchronization timestamps, file diff counts, and diagnostic outcomes.
          </p>
          <button
            type="button"
            onClick={handleRunLiveCheckAndLog}
            disabled={runningSyncCheck}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningSyncCheck ? 'animate-spin' : ''}`} />
            <span>Run First Sync Check</span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-950 divide-y divide-slate-800 overflow-hidden">
          {logs.slice(0, 10).map((entry) => {
            const badge = outcomePresentation(entry.outcome);
            const hasDiffBreakdown =
              entry.diffBreakdown &&
              (entry.diffBreakdown.modified > 0 ||
                entry.diffBreakdown.untracked > 0 ||
                entry.diffBreakdown.added > 0 ||
                entry.diffBreakdown.deleted > 0);
            return (
              <div key={entry.id} className="p-4 sm:p-5 space-y-2.5 hover:bg-slate-900/40 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold ${badge.cls}`}
                    >
                      {badge.icon}
                      <span>{badge.label}</span>
                    </span>
                    <span className="font-bold text-white">{formatActionLabel(entry.action)}</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="font-mono text-slate-300">
                      {entry.repoFullName} ({entry.branch})
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      HTTP {entry.httpStatus ?? 'ERR'}
                      {entry.roundtripMs !== null ? ` · ${entry.roundtripMs}ms` : ''}
                      {entry.retried503Count > 0 ? ` · 503 retries: ${entry.retried503Count}` : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
                    <div className="inline-flex items-center gap-1.5 font-mono text-amber-300 tabular-nums">
                      <FileDiff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{entry.fileDiffCount} file diff(s)</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 font-mono text-slate-400 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{formatLogTimestamp(entry.timestamp)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <p className="leading-relaxed">{entry.summary}</p>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {hasDiffBreakdown
                      ? `Modified: ${entry.diffBreakdown.modified} · Untracked: ${entry.diffBreakdown.untracked} · Added: ${entry.diffBreakdown.added} · Deleted: ${entry.diffBreakdown.deleted}`
                      : `Workspace files scanned: ${entry.diffBreakdown?.workspaceFiles ?? entry.fileDiffCount}`}
                  </span>
                </div>

                {entry.errorMessage && (
                  <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-500/35 text-rose-200 text-xs flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-semibold text-rose-100">Failure / Block Error Details</div>
                      <p className="font-mono text-[11px] break-words text-rose-200/95">{entry.errorMessage}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
