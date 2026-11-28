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
  X,
} from 'lucide-react';
import { Language } from '../../i18n/translations';
import { useAuth } from '../../context/AuthContext';
import { isOwnerAccount, isOwnerEmail } from '../../services/ownerAuth';
import {
  fetchLast10GitHubSyncLogs,
  type GitHubSyncLogEntry,
} from '../../services/githubSyncService';

interface SyncActivityLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  refreshTrigger?: number;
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

export const SyncActivityLogModal: React.FC<SyncActivityLogModalProps> = ({
  isOpen,
  onClose,
  currentLang,
  refreshTrigger = 0,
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    if (!isAdminUser || !user || !isOpen) return;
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
  }, [isAdminUser, user, isOpen]);

  useEffect(() => {
    if (isOpen) {
      loadLogs();
    }
  }, [isOpen, loadLogs, refreshTrigger]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="GitHub Synchronization Activity Log Modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/60">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-mono uppercase tracking-wider text-amber-400 font-semibold">
                GitHub Sync Activity Logs
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-300">
                Showing {logs.length} of max 10 recent attempts
              </span>
            </div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2.5">
              <History className="w-5 h-5 text-amber-400 shrink-0" />
              <span>
                {currentLang === 'om'
                  ? 'Galmeewwan Wal-simsiisa GitHub 10n Dhumaa'
                  : currentLang === 'am'
                  ? 'የመጨረሻዎቹ 10 የGitHub ማመሳሰል ምዝግብ ማስታወሻዎች'
                  : 'Last 10 GitHub Synchronization Activity Logs'}
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadLogs}
              disabled={loadingLogs}
              aria-label="Refresh sync activity logs"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingLogs ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body (Scrollable List) */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {!isAdminUser ? (
            <div className="p-5 rounded-xl bg-slate-950 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-3">
              <Lock className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-white">Admin Access Required</div>
                <p className="text-slate-300">
                  GitHub synchronization activity logs are restricted to verified Admin accounts.
                </p>
              </div>
            </div>
          ) : errorMsg ? (
            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          ) : loadingLogs && logs.length === 0 ? (
            <div className="py-12 flex items-center justify-center gap-3 text-xs text-slate-400">
              <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
              <span>Fetching last 10 synchronization attempts from /api/github/sync-logs...</span>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <History className="w-10 h-10 text-slate-600 mx-auto" />
              <div className="text-sm font-semibold text-white">No Synchronization Activity Logs Found</div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Trigger a sync check, network diagnostic, or push request to record synchronization activity.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-950 divide-y divide-slate-800 overflow-hidden">
              {logs.map((entry) => {
                const badge = outcomePresentation(entry.outcome);
                const hasDiffBreakdown =
                  entry.diffBreakdown &&
                  (entry.diffBreakdown.modified > 0 ||
                    entry.diffBreakdown.untracked > 0 ||
                    entry.diffBreakdown.added > 0 ||
                    entry.diffBreakdown.deleted > 0);
                return (
                  <div key={entry.id} className="p-4 sm:p-5 space-y-2.5 hover:bg-slate-900/40 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between shrink-0 text-xs text-slate-400">
          <span className="font-mono">Endpoint: GET /api/github/sync-logs?limit=10</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
