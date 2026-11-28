import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FolderGit2,
  GitBranch,
  KeyRound,
  Lock,
  RefreshCw,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  UploadCloud,
  Wrench,
  X,
  Search,
  FileCode2,
} from 'lucide-react';
import { Language } from '../../i18n/translations';
import { useAuth } from '../../context/AuthContext';
import { isOwnerAccount, isOwnerEmail } from '../../services/ownerAuth';
import {
  checkGitHubSyncStatusNow,
  fetchGitHubSyncStatus,
  GITHUB_REPO_PRESETS,
  loadSavedGitHubSyncConfig,
  pushGitHubChangesRequest,
  triggerManualGitHubSyncRequest,
  validateGitHubRepoInputs,
  type GitHubPendingFileItem,
  type GitHubSyncHealthStatus,
  type GitHubSyncStatusPayload,
  type ManualSyncResult,
} from '../../services/githubSyncService';
import { logAdminAction } from '../../services/adminActivityLogService';

interface GitHubSyncPanelProps {
  currentLang: Language;
  embedded?: boolean;
  onClose?: () => void;
  onStatusChange?: (status: GitHubSyncStatusPayload) => void;
}

interface GitHubSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  onStatusChange?: (status: GitHubSyncStatusPayload) => void;
}

interface StatusPresentation {
  label: string;
  badgeClass: string;
  panelBorderClass: string;
  icon: React.ReactNode;
}

function formatSyncTimestamp(iso: string | undefined | null, lang: Language): string {
  if (!iso) {
    if (lang === 'om') return 'Hanga ammaatti hin mirkanoofne (Never checked)';
    if (lang === 'am') return 'እስካሁን አልተረጋገጠም (Never checked)';
    return 'Never checked';
  }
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

function getStatusPresentation(status: GitHubSyncHealthStatus, lang: Language): StatusPresentation {
  switch (status) {
    case 'synced':
      return {
        label:
          lang === 'om'
            ? 'Wal-simsiifameera (Synced)'
            : lang === 'am'
            ? 'ተመሳስሏል (Synced)'
            : 'Synced & Accessible',
        badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
        panelBorderClass: 'border-emerald-500/35 bg-emerald-950/20',
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
      };
    case 'changes_pending':
      return {
        label:
          lang === 'om'
            ? 'Jijjiiramni Eegaa Jira (Pending Sync)'
            : lang === 'am'
            ? 'ለውጦች በመጠባበቅ ላይ (Pending)'
            : 'Ready / Pending Sync',
        badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
        panelBorderClass: 'border-amber-500/35 bg-amber-950/20',
        icon: <Clock className="w-4 h-4 text-amber-400 shrink-0" />,
      };
    case 'payload_risk':
      return {
        label:
          lang === 'om'
            ? 'Baay\'ina Faayilaa / 503 Risk'
            : lang === 'am'
            ? 'የፋይል ብዛት / 503 ስጋት'
            : 'Large Payload (503 Risk)',
        badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
        panelBorderClass: 'border-amber-500/35 bg-amber-950/20',
        icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
      };
    case 'access_denied':
      return {
        label:
          lang === 'om'
            ? 'Hayyamni Kuusaa Dhoorkameera (Access Denied / 404)'
            : lang === 'am'
            ? 'መዳረሻ ተከልክሏል ወይም አልተገኘም (404/403)'
            : 'Access Denied / Not Found',
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
        panelBorderClass: 'border-rose-500/35 bg-rose-950/20',
        icon: <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />,
      };
    case 'error':
      return {
        label:
          lang === 'om'
            ? 'Dogoggora Qorannoo (Check Error)'
            : lang === 'am'
            ? 'የፍተሻ ስህተት (Error)'
            : 'Check Error',
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
        panelBorderClass: 'border-rose-500/35 bg-rose-950/20',
        icon: <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />,
      };
    default:
      return {
        label:
          lang === 'om'
            ? 'Hin Mirkanoofne (Unchecked)'
            : lang === 'am'
            ? 'ገና አልተፈተሸም (Unchecked)'
            : 'Unchecked',
        badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
        panelBorderClass: 'border-slate-800 bg-slate-950/60',
        icon: <FolderGit2 className="w-4 h-4 text-slate-400 shrink-0" />,
      };
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatChangeTypeLabel(item: GitHubPendingFileItem): { label: string; cls: string } {
  switch (item.changeType) {
    case 'modified':
      return { label: 'Modified', cls: 'text-amber-300 bg-amber-500/10 border-amber-500/30' };
    case 'untracked':
      return { label: 'Untracked', cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' };
    case 'added':
      return { label: 'Added', cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' };
    case 'deleted':
      return { label: 'Deleted', cls: 'text-rose-300 bg-rose-500/10 border-rose-500/30' };
    default:
      return { label: 'Local File', cls: 'text-sky-300 bg-sky-500/10 border-sky-500/30' };
  }
}

export const GitHubSyncPanel: React.FC<GitHubSyncPanelProps> = ({
  currentLang,
  embedded = true,
  onClose,
  onStatusChange,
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

  const [owner, setOwner] = useState<string>('ayee71');
  const [repo, setRepo] = useState<string>('Mmurtii');
  const [branch, setBranch] = useState<string>('main');

  const [statusData, setStatusData] = useState<GitHubSyncStatusPayload | null>(null);
  const [loadingInitial, setLoadingInitial] = useState<boolean>(true);
  const [checkingLive, setCheckingLive] = useState<boolean>(false);
  const [pushingChanges, setPushingChanges] = useState<boolean>(false);
  const [triggeringSync, setTriggeringSync] = useState<boolean>(false);
  const [syncResult, setSyncResult] = useState<ManualSyncResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPermissionWizard, setShowPermissionWizard] = useState<boolean>(false);
  const [copiedCommand, setCopiedCommand] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [fileFilter, setFileFilter] = useState<string>('');
  const [retryNotice, setRetryNotice] = useState<string | null>(null);

  const labels = useMemo(() => {
    if (currentLang === 'om') {
      return {
        title: 'Wal-simsiisa GitHub & Faayiloota Eegaa Jiran',
        subtitle:
          'Yeroo wal-simsiisa milkaa\'aa dhumaatii, tarree faayiloota ergamuu eegaa jiranii fi hayyama kuusaa to\'adhaa.',
        repoSection: 'Kuusaa GitHub (Target Repository)',
        lastSuccess: 'Wal-simsiisa Milkaa\'aa Dhumaa',
        lastChecked: 'Yeroo Dhumaaf Mirkanaa\'e',
        retrySync: 'Irra Deebi\'ii Yaali (Retry Sync)',
        checking: 'Qorachaa jira...',
        pushChanges: 'Jijjiiramoota Ergi (Push Changes)',
        pushing: 'Ergaa jira...',
        triggerWorkflow: 'Actions Hojjechiisi',
        syncing: 'Ergaa jira...',
        fixPermissions: 'Hayyama Kuusaa Sirreessi',
        reverify: 'Hayyama Irra Deebi\'ii Mirkaneessi',
        copyCmd: 'Ajaja Waraabi',
        copied: 'Waraabameera',
      };
    }
    if (currentLang === 'am') {
      return {
        title: 'የGitHub ማመሳሰል እና በመጠባበቅ ላይ ያሉ ለውጦች',
        subtitle:
          'የመጨረሻውን የተሳካ ማመሳሰል ሰዓት፣ ለመግፋት የሚጠባበቁ የፋይል ለውጦችን እና የሪፖዚተሪ ፈቃዶችን ያቀናብሩ።',
        repoSection: 'ዒላማ GitHub ሪፖዚተሪ',
        lastSuccess: 'የመጨረሻው የተሳካ ማመሳሰል',
        lastChecked: 'ለመጨረሻ ጊዜ የተረጋገጠው',
        retrySync: 'እንደገና ሞክር (Retry Sync)',
        checking: 'በመፈተሽ ላይ...',
        pushChanges: 'ለውጦችን ግፋ (Push Changes)',
        pushing: 'በመግፋት ላይ...',
        triggerWorkflow: 'Actions አስጀምር',
        syncing: 'በማስጀመር ላይ...',
        fixPermissions: 'የሪፖዚተሪ ፈቃድ አስተካክል',
        reverify: 'ፈቃዶችን እንደገና አረጋግጥ',
        copyCmd: 'ትዕዛዙን ቅዳ',
        copied: 'ተቀድቷል',
      };
    }
    return {
      title: 'GitHub Sync & Local File Changes',
      subtitle:
        'View the last successful sync time, inspect local file changes waiting to be pushed, push changes manually, or fix repository access permissions.',
      repoSection: 'Target GitHub Repository',
      lastSuccess: 'Last Successful Sync',
      lastChecked: 'Last Checked',
      retrySync: 'Retry Sync',
      checking: 'Checking GitHub...',
      pushChanges: 'Push Changes',
      pushing: 'Pushing Changes...',
      triggerWorkflow: 'Run Deploy Workflow',
      syncing: 'Dispatching...',
      fixPermissions: 'Fix Repository Access Permissions',
      reverify: 'Re-verify Permissions',
      copyCmd: 'Copy Push Command',
      copied: 'Copied',
    };
  }, [currentLang]);

  const inputValidation = useMemo(
    () => validateGitHubRepoInputs(owner, repo, branch),
    [owner, repo, branch]
  );

  const loadInitialStatus = useCallback(async () => {
    setLoadingInitial(true);
    setErrorMsg(null);
    try {
      const saved = await loadSavedGitHubSyncConfig();
      const targetOwner = saved?.owner || 'ayee71';
      const targetRepo = saved?.repo || 'Mmurtii';
      const targetBranch = saved?.branch || 'main';
      setOwner(targetOwner);
      setRepo(targetRepo);
      setBranch(targetBranch);

      if (user) {
        const backendStatus = await fetchGitHubSyncStatus({
          owner: targetOwner,
          repo: targetRepo,
          branch: targetBranch,
          retryOptions: {
            onRetry: (info) =>
              setRetryNotice(
                `503 Service Unavailable — auto-retrying (${info.attempt}/${info.maxRetries}) in ${info.delayMs}ms...`
              ),
          },
        });
        setRetryNotice(null);
        setStatusData(backendStatus);
        onStatusChange?.(backendStatus);
        if (backendStatus.status === 'access_denied') {
          setShowPermissionWizard(true);
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not load GitHub sync diagnostics.');
    } finally {
      setRetryNotice(null);
      setLoadingInitial(false);
    }
  }, [user, onStatusChange]);

  useEffect(() => {
    loadInitialStatus();
  }, [loadInitialStatus]);

  const handleCheckNow = async (overrideTarget?: { owner: string; repo: string; branch: string }) => {
    const tOwner = overrideTarget?.owner ?? owner;
    const tRepo = overrideTarget?.repo ?? repo;
    const tBranch = overrideTarget?.branch ?? branch;

    const valid = validateGitHubRepoInputs(tOwner, tRepo, tBranch);
    if (!valid.valid) {
      setErrorMsg(valid.reason || 'Invalid repository input');
      return;
    }

    setCheckingLive(true);
    setErrorMsg(null);
    setRetryNotice(null);
    setSyncResult(null);
    try {
      const result = await checkGitHubSyncStatusNow({
        owner: valid.owner,
        repo: valid.repo,
        branch: valid.branch,
        retryOptions: {
          onRetry: (info) =>
            setRetryNotice(
              `503 Service Unavailable — auto-retrying (${info.attempt}/${info.maxRetries}) in ${info.delayMs}ms...`
            ),
        },
      });
      setStatusData(result);
      onStatusChange?.(result);
      if (result.status === 'access_denied' || result.status === 'payload_risk') {
        setShowPermissionWizard(true);
      }
      await logAdminAction({
        actionType: 'config_update',
        target: `${valid.owner}/${valid.repo}`,
        details: `Checked GitHub sync status (${result.status}, HTTP ${result.httpStatus ?? 'N/A'})`,
        metadata: {
          status: result.status,
          httpStatus: result.httpStatus,
          lastCheckedAt: result.lastCheckedAt,
        },
      }).catch(() => undefined);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Live GitHub status check failed.');
    } finally {
      setRetryNotice(null);
      setCheckingLive(false);
    }
  };

  const handlePushChanges = async () => {
    if (!inputValidation.valid) {
      setErrorMsg(inputValidation.reason || 'Invalid repository input');
      return;
    }
    setPushingChanges(true);
    setErrorMsg(null);
    setRetryNotice(null);
    setSyncResult(null);
    try {
      const result = await pushGitHubChangesRequest({
        owner: inputValidation.owner,
        repo: inputValidation.repo,
        branch: inputValidation.branch,
        retryOptions: {
          onRetry: (info) =>
            setRetryNotice(
              `503 Service Unavailable — auto-retrying push (${info.attempt}/${info.maxRetries}) in ${info.delayMs}ms...`
            ),
        },
      });
      setSyncResult(result);
      if (result.latestStatus) {
        setStatusData(result.latestStatus);
        onStatusChange?.(result.latestStatus);
      }
      if (result.blocked) {
        setShowPermissionWizard(true);
      }
      await logAdminAction({
        actionType: 'config_update',
        target: `${inputValidation.owner}/${inputValidation.repo}`,
        details: result.executed
          ? `Manual Push Changes succeeded on ${inputValidation.branch}`
          : `Push Changes blocked (${result.httpStatus ?? 'unconfigured'}): ${result.message}`,
      }).catch(() => undefined);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Push Changes request failed.');
    } finally {
      setRetryNotice(null);
      setPushingChanges(false);
    }
  };

  const handleManualSync = async () => {
    if (!inputValidation.valid) {
      setErrorMsg(inputValidation.reason || 'Invalid repository input');
      return;
    }
    setTriggeringSync(true);
    setErrorMsg(null);
    setRetryNotice(null);
    setSyncResult(null);
    try {
      const result = await triggerManualGitHubSyncRequest({
        owner: inputValidation.owner,
        repo: inputValidation.repo,
        branch: inputValidation.branch,
        mode: 'workflow_dispatch',
        retryOptions: {
          onRetry: (info) =>
            setRetryNotice(
              `503 Service Unavailable — auto-retrying dispatch (${info.attempt}/${info.maxRetries}) in ${info.delayMs}ms...`
            ),
        },
      });
      setSyncResult(result);
      if (result.latestStatus) {
        setStatusData(result.latestStatus);
        onStatusChange?.(result.latestStatus);
      }
      if (result.blocked) {
        setShowPermissionWizard(true);
      }
      await logAdminAction({
        actionType: 'config_update',
        target: `${inputValidation.owner}/${inputValidation.repo}`,
        details: result.executed
          ? `Triggered GitHub Actions workflow dispatch on ${inputValidation.branch}`
          : `Manual GitHub sync blocked (${result.httpStatus ?? 'unconfigured'}): ${result.message}`,
      }).catch(() => undefined);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Manual GitHub sync request failed.');
    } finally {
      setRetryNotice(null);
      setTriggeringSync(false);
    }
  };

  const recommendedPushCommand = `MMURTII_REPO_URL=https://github.com/${inputValidation.owner || 'ayee71'}/${inputValidation.repo || 'Mmurtii'}.git MMURTII_BRANCH=${inputValidation.branch || 'main'} bash scripts/push-mmurtii.sh`;

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(syncResult?.recommendedCommand || recommendedPushCommand);
      setCopiedCommand(true);
      setTimeout(() => setCopiedCommand(false), 2500);
    } catch {
      setErrorMsg('Clipboard copy blocked by browser; copy the command text manually.');
    }
  };

  const buildRedactedDiagnosticPrompt = (): string => {
    const safeRepoFull = `${inputValidation.owner || 'ayee71'}/${inputValidation.repo || 'Mmurtii'}`;
    const safeBranch = inputValidation.branch || 'main';
    const tokenState = statusData?.tokenConfiguredOnServer
      ? 'CONFIGURED on backend (exact value redacted; never exported)'
      : 'NOT CONFIGURED on backend (add GITHUB_TOKEN in AI Studio Settings -> Secrets)';
    const wsFiles = statusData?.workspace?.totalFiles ?? 'unknown';
    const wsSize = statusData?.workspace?.totalSizeMb ?? 'unknown';
    const aiAssets = statusData?.workspace?.aistudioAssetsCount ?? 'unknown';
    const aiAssetsMb = statusData?.workspace?.aistudioAssetsSizeMb ?? 'unknown';
    const runInfo = statusData?.latestWorkflowRun
      ? `${statusData.latestWorkflowRun.name} -> ${statusData.latestWorkflowRun.conclusion || statusData.latestWorkflowRun.status} (${statusData.latestWorkflowRun.htmlUrl})`
      : 'None reported';

    return [
      `SEERAAI PRO — GITHUB SYNC & DEPLOY DIAGNOSTIC REPORT`,
      `Target Repository: https://github.com/${safeRepoFull} (branch: ${safeBranch})`,
      `Sync Status: ${statusData?.status || 'unchecked'} | Permission Code: ${statusData?.permissionCode || 'unknown'}`,
      `API HTTP Status: ${statusData?.httpStatus ?? 'N/A'} | Latency: ${statusData?.roundtripMs ?? 'N/A'}ms | Rate Limit Remaining: ${statusData?.rateLimitRemaining ?? 'N/A'}`,
      `Last Checked: ${statusData?.lastCheckedAt || 'Never'} | Last Successful Sync: ${statusData?.lastSuccessfulSyncAt || 'Never'}`,
      `Backend Secret GITHUB_TOKEN: ${tokenState}`,
      `Workspace Payload: ${wsFiles} files (${wsSize} MB), including ${aiAssets} AI Studio asset files (${aiAssetsMb} MB) in public/assets/aistudio/`,
      `Latest GitHub Actions Run: ${runInfo}`,
      ``,
      `REQUIRED SECRETS & GITHUB SETTINGS CHECKLIST (values stay secret):`,
      `1. AI Studio -> Settings -> Secrets: GITHUB_TOKEN (Fine-grained or Classic PAT with Contents: Read & Write + Workflows: Read & Write)`,
      `2. GitHub Repo -> Settings -> Environments -> github-pages: allow branch "${safeBranch}" and "gh-pages" (fixes "Branch main is not allowed to deploy to github-pages")`,
      `3. GitHub Repo -> Settings -> Actions -> General: Workflow permissions = Read and write permissions`,
      `4. GitHub Repo -> Settings -> Pages: Build and deployment Source = Deploy from a branch -> gh-pages / (root)`,
      ``,
      `SAFE BATCHED PUSH COMMAND (avoids 503 timeouts):`,
      recommendedPushCommand,
    ].join('\n');
  };

  const handleCopyDiagnosticPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildRedactedDiagnosticPrompt());
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      setErrorMsg('Clipboard copy blocked by browser.');
    }
  };

  const effectiveStatus: GitHubSyncHealthStatus = statusData?.status || 'unchecked';
  const statusUi = getStatusPresentation(effectiveStatus, currentLang);
  const safeOwner = inputValidation.valid ? inputValidation.owner : 'ayee71';
  const safeRepo = inputValidation.valid ? inputValidation.repo : 'Mmurtii';

  const filteredPendingFiles = useMemo(() => {
    const list = statusData?.workspace?.pendingFiles || [];
    const q = fileFilter.trim().toLowerCase();
    if (!q) return list;
    return list.filter((f) => f.path.toLowerCase().includes(q));
  }, [statusData?.workspace?.pendingFiles, fileFilter]);

  if (!isAdminUser) {
    return (
      <div className="p-5 rounded-2xl bg-slate-900 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-3">
        <Lock className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-white">Admin Access Required</div>
          <p className="text-slate-300">
            GitHub Sync diagnostics and repository controls are restricted to verified Admin/Owner accounts.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? 'bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6' : 'space-y-6'}>
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-mono uppercase tracking-wider text-amber-400 font-semibold">
              GitHub Sync
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-200">
              {safeOwner}/{safeRepo} ({branch || 'main'})
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-300 tabular-nums">
              {labels.lastChecked}: {formatSyncTimestamp(statusData?.lastCheckedAt, currentLang)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-emerald-300 tabular-nums">
              {labels.lastSuccess}:{' '}
              {statusData?.lastSuccessfulSyncAt
                ? formatSyncTimestamp(statusData.lastSuccessfulSyncAt, currentLang)
                : currentLang === 'om'
                ? 'Hanga ammaatti hin ergamne'
                : 'Never synced'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2.5">
            <FolderGit2 className="w-5 h-5 text-amber-400 shrink-0" />
            <span>{labels.title}</span>
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">{labels.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${statusUi.badgeClass}`}
          >
            {statusUi.icon}
            <span>{statusUi.label}</span>
          </span>
          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Target Repository Controls */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            {labels.repoSection}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {GITHUB_REPO_PRESETS.map((preset) => {
              const active = owner === preset.owner && repo === preset.repo;
              return (
                <button
                  key={`${preset.owner}/${preset.repo}`}
                  type="button"
                  onClick={() => {
                    setOwner(preset.owner);
                    setRepo(preset.repo);
                    setBranch(preset.branch);
                    handleCheckNow({ owner: preset.owner, repo: preset.repo, branch: preset.branch });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="gh-owner-input" className="block text-[11px] font-medium text-slate-400 mb-1">
              GitHub Owner / Username
            </label>
            <input
              id="gh-owner-input"
              type="text"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="ayee71"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-amber-500/60 focus:outline-none text-sm font-mono text-white"
            />
          </div>
          <div>
            <label htmlFor="gh-repo-input" className="block text-[11px] font-medium text-slate-400 mb-1">
              Repository Name
            </label>
            <input
              id="gh-repo-input"
              type="text"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="Mmurtii"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-amber-500/60 focus:outline-none text-sm font-mono text-white"
            />
          </div>
          <div>
            <label htmlFor="gh-branch-input" className="block text-[11px] font-medium text-slate-400 mb-1">
              Branch
            </label>
            <input
              id="gh-branch-input"
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="main"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-amber-500/60 focus:outline-none text-sm font-mono text-white"
            />
          </div>
        </div>

        {!inputValidation.valid && (
          <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{inputValidation.reason}</span>
          </div>
        )}
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => handleCheckNow()}
          disabled={checkingLive || pushingChanges || triggeringSync || !inputValidation.valid}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${checkingLive ? 'animate-spin' : ''}`} />
          <span>{checkingLive ? labels.checking : labels.retrySync}</span>
        </button>

        <button
          type="button"
          onClick={handlePushChanges}
          disabled={pushingChanges || checkingLive || triggeringSync || !inputValidation.valid}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white border border-slate-700 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <UploadCloud className="w-4 h-4 text-amber-400" />
          <span>{pushingChanges ? labels.pushing : labels.pushChanges}</span>
        </button>

        <button
          type="button"
          onClick={handleManualSync}
          disabled={triggeringSync || pushingChanges || checkingLive || !inputValidation.valid}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white border border-slate-700 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Rocket className="w-4 h-4 text-sky-400" />
          <span>{triggeringSync ? labels.syncing : labels.triggerWorkflow}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowPermissionWizard((prev) => !prev)}
          className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            showPermissionWizard
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
              : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200'
          }`}
        >
          <Wrench className="w-4 h-4 text-amber-400" />
          <span>{labels.fixPermissions}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyDiagnosticPrompt}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-emerald-300 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copiedPrompt ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-emerald-400" />}
          <span>{copiedPrompt ? 'Diagnostic Report Copied' : 'Copy Diagnostic Prompt'}</span>
        </button>
      </div>

      {/* Live 503 Exponential Backoff Retry Notice */}
      {retryNotice && (
        <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2.5 font-mono tabular-nums">
          <RefreshCw className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
          <span>{retryNotice}</span>
        </div>
      )}

      {/* Error Banner */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Manual Sync Execution Result (Honest success or blocked) */}
      {syncResult && (
        <div
          className={`p-4 rounded-xl border text-xs space-y-2.5 ${
            syncResult.executed
              ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200'
              : 'bg-amber-950/25 border-amber-500/40 text-amber-100'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              {syncResult.executed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="font-bold">
                  {syncResult.executed
                    ? syncResult.mode === 'push_changes'
                      ? 'Workspace Changes Pushed to GitHub'
                      : 'Workflow Dispatch Executed on GitHub'
                    : 'Manual Server Sync Blocked (Action Required)'}
                </div>
                <p className="text-slate-200 leading-relaxed">{syncResult.message}</p>
              </div>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
              HTTP {syncResult.httpStatus ?? 'N/A'}
            </span>
          </div>

          {syncResult.remediationSteps.length > 0 && (
            <ul className="space-y-1 pl-6 list-disc text-slate-300">
              {syncResult.remediationSteps.map((step, i) => (
                <li key={i} className="font-mono text-[11px] break-all">
                  {step}
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={syncResult.actionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-semibold underline"
            >
              <span>Open GitHub Actions</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Live Diagnostics Summary & Metric Grid */}
      {loadingInitial && !statusData ? (
        <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3 text-xs text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
          <span>Loading live workspace & GitHub sync diagnostics...</span>
        </div>
      ) : (
        statusData && (
          <div className="space-y-4">
            <div className={`p-4 rounded-xl border text-xs space-y-2.5 ${statusUi.panelBorderClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-white">
                  {statusUi.icon}
                  <span>
                    Last Checked Sync Status ({statusData.repoFullName}): {statusUi.label}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                  HTTP {statusData.httpStatus ?? 'Unchecked'} · {statusData.roundtripMs}ms · Rate Limit:{' '}
                  {statusData.rateLimitRemaining ?? '—'}
                </span>
              </div>
              <p className="text-slate-200 leading-relaxed">{statusData.summary}</p>
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                <span className="font-mono tabular-nums">
                  Last Checked: {formatSyncTimestamp(statusData.lastCheckedAt, currentLang)}
                </span>
                {statusData.latestWorkflowRun ? (
                  <a
                    href={statusData.latestWorkflowRun.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 font-mono underline ${
                      statusData.latestWorkflowRun.conclusion === 'failure' ||
                      statusData.latestWorkflowRun.conclusion === 'action_required'
                        ? 'text-rose-300 hover:text-rose-200'
                        : 'text-sky-300 hover:text-sky-200'
                    }`}
                  >
                    <span>
                      Latest Actions Run ({statusData.latestWorkflowRun.name}):{' '}
                      {statusData.latestWorkflowRun.conclusion || statusData.latestWorkflowRun.status || 'unknown'}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-slate-400 font-mono">No recent workflow runs reported</span>
                )}
              </div>
              {statusData.remediationSteps.length > 0 && (
                <ul className="space-y-1 pl-4 list-disc text-amber-200/95 text-[11px] pt-1">
                  {statusData.remediationSteps.map((step, idx) => (
                    <li key={idx} className="leading-relaxed break-words">
                      {step}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Flat 4-cell metrics grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-800 rounded-xl bg-slate-950 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 overflow-hidden">
              <div className="p-4 space-y-1">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                  <span>Server GITHUB_TOKEN</span>
                </div>
                <div
                  className={`text-sm font-bold ${
                    statusData.tokenConfiguredOnServer ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {statusData.tokenConfiguredOnServer ? 'Configured (Backend)' : 'Not Configured'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {statusData.tokenConfiguredOnServer
                    ? 'Server can check private repos & dispatch workflows.'
                    : 'Public read-only; required for private access or dispatch.'}
                </div>
              </div>

              <div className="p-4 space-y-1">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 text-slate-400" />
                  <span>GitHub Repo & Branch</span>
                </div>
                <div className="text-sm font-bold text-white font-mono">
                  {statusData.repoMetadata.exists
                    ? `${statusData.repoMetadata.private ? 'Private' : 'Public'} · ${statusData.branch}`
                    : 'Not Accessible'}
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {statusData.repoMetadata.pushedAt
                    ? `Last push: ${formatSyncTimestamp(statusData.repoMetadata.pushedAt, currentLang)}`
                    : statusData.branchExists === false
                    ? `Branch "${statusData.branch}" not created yet`
                    : 'Click Check Status Now to verify live'}
                </div>
              </div>

              <div className="p-4 space-y-1">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-slate-400" />
                  <span>Workspace Payload</span>
                </div>
                <div
                  className={`text-sm font-bold font-mono tabular-nums ${
                    statusData.workspace.payloadRisk ? 'text-amber-300' : 'text-slate-100'
                  }`}
                >
                  {statusData.workspace.totalFiles} files · {statusData.workspace.totalSizeMb} MB
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  AI Studio assets: {statusData.workspace.aistudioAssetsCount} files (
                  {statusData.workspace.aistudioAssetsSizeMb} MB)
                  {statusData.workspace.hasLocalGit
                    ? ` · .git dirty: ${statusData.workspace.gitDirtyCount ?? 0}`
                    : ' · No local .git clone'}
                </div>
              </div>

              <div className="p-4 space-y-1">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Last Successful Sync</span>
                </div>
                <div className="text-sm font-bold text-white font-mono tabular-nums">
                  {statusData.lastSuccessfulSyncAt
                    ? formatSyncTimestamp(statusData.lastSuccessfulSyncAt, currentLang)
                    : 'Never synced'}
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  Checked: {formatSyncTimestamp(statusData.lastCheckedAt, currentLang)}
                </div>
              </div>
            </div>

            {/* Local File Changes Waiting to Be Pushed */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      {currentLang === 'om'
                        ? 'Tarree Jijjiiramoota Faayilaa Ergamuu Eegaa Jiranii'
                        : currentLang === 'am'
                        ? 'ለመግፋት የሚጠባበቁ የአካባቢ ፋይል ለውጦች'
                        : 'Local File Changes Waiting to Be Pushed'}
                    </span>
                    <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                      ({statusData.workspace.pendingFilesTotalCount})
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {statusData.workspace.pendingFilesSource === 'git_status'
                      ? 'Live git status (--porcelain) changes ready to stage and push.'
                      : 'No local .git index in this container — showing sorted workspace files awaiting sync.'}
                  </p>
                </div>

                <div className="relative sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={fileFilter}
                    onChange={(e) => setFileFilter(e.target.value)}
                    placeholder="Filter changed file paths..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-amber-500/50 focus:outline-none text-xs text-white placeholder-slate-500 font-mono"
                  />
                </div>
              </div>

              {filteredPendingFiles.length === 0 ? (
                <div className="p-5 text-xs text-slate-400 text-center">
                  {statusData.workspace.pendingFilesTotalCount === 0
                    ? 'Working tree is clean — no local file changes waiting to be pushed.'
                    : 'No pending files match your path filter.'}
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/80">
                  {filteredPendingFiles.map((file) => {
                    const tag = formatChangeTypeLabel(file);
                    return (
                      <div
                        key={file.path}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-slate-900/50"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold shrink-0 ${tag.cls}`}
                          >
                            {tag.label}
                          </span>
                          <span className="font-mono text-slate-200 truncate" title={file.path}>
                            {file.path}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                          <span>{formatFileSize(file.sizeBytes)}</span>
                        </div>
                      </div>
                    );
                  })}
                  {statusData.workspace.pendingFilesTruncated && (
                    <div className="px-4 py-2 text-[11px] text-slate-400 bg-slate-900/40 font-mono">
                      Showing latest {statusData.workspace.pendingFiles.length} of{' '}
                      {statusData.workspace.pendingFilesTotalCount} local files. Use{' '}
                      <code>bash scripts/push-mmurtii.sh</code> to push all files in 80-file batches.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* Repository Access Permissions & 503 Recovery Panel */}
      {showPermissionWizard && (
        <div className="rounded-xl border border-slate-700 bg-slate-950 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                <span>Repository Access & 503 Sync Remediation Guide ({safeOwner}/{safeRepo})</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Follow the matching fix below, then click "{labels.reverify}" to confirm live HTTP 200 access.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCheckNow()}
              disabled={checkingLive}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingLive ? 'animate-spin' : ''}`} />
              <span>{labels.reverify}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg border border-slate-800 bg-slate-900/60 space-y-2.5">
              <div className="font-bold text-rose-300">
                1. Fix Access (404/403) & "Branch main not allowed to deploy to github-pages"
              </div>
              <ol className="space-y-1.5 list-decimal pl-4 text-slate-300 leading-relaxed">
                <li>
                  Ensure <span className="font-mono text-white">{safeOwner}/{safeRepo}</span> exists on GitHub, and in <span className="font-semibold text-white">Settings → Applications → Installed GitHub Apps</span> grant AI Studio access to <span className="font-mono text-white">{safeRepo}</span>.
                </li>
                <li>
                  In repository <span className="font-semibold text-white">Settings → Actions → General</span>, enable <span className="font-semibold text-white">Read and write permissions</span>.
                </li>
                <li>
                  To fix <code className="text-amber-300">Branch "main" is not allowed to deploy to github-pages due to environment protection rules</code>: open <span className="font-semibold text-white">Settings → Environments → github-pages</span>, under <span className="font-semibold text-white">Deployment branches and tags</span> allow <code className="text-amber-300">main</code> & <code className="text-amber-300">gh-pages</code> (or select <span className="font-semibold text-white">All branches</span>), and set <span className="font-semibold text-white">Settings → Pages</span> source to <code className="text-amber-300">gh-pages</code>.
                </li>
              </ol>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={`https://github.com/${safeOwner}/${safeRepo}/settings/environments`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold underline"
                >
                  <span>Environments Protection</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://github.com/settings/installations"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-semibold underline"
                >
                  <span>GitHub App Permissions</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`https://github.com/${safeOwner}/${safeRepo}/settings/actions`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-semibold underline"
                >
                  <span>Actions Permissions</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`https://github.com/${safeOwner}/${safeRepo}/settings/pages`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-semibold underline"
                >
                  <span>Pages Settings</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://github.com/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white font-semibold underline"
                >
                  <span>Create New Repo</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-slate-800 bg-slate-900/60 space-y-2.5">
              <div className="font-bold text-amber-300">
                2. Fix "Service is unavailable" (503) & Server Dispatch Secret
              </div>
              <p className="text-slate-300 leading-relaxed">
                Syncing hundreds of files (~{statusData?.workspace.totalFiles ?? 700}+ files /{' '}
                {statusData?.workspace.totalSizeMb ?? 40} MB) in one batch can trigger HTTP 503 timeouts. Push safely in 80-file batches with retry backoff:
              </p>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-300 break-all">
                {recommendedPushCommand}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyCommand}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCommand ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedCommand ? labels.copied : labels.copyCmd}</span>
                </button>
                <span className="text-[11px] text-slate-400">
                  Server Secret: <code className="text-amber-300">GITHUB_TOKEN</code> (AI Studio Settings → Secrets)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const GitHubSyncModal: React.FC<GitHubSyncModalProps> = ({
  isOpen,
  onClose,
  currentLang,
  onStatusChange,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="GitHub Sync Status and Permissions"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <GitHubSyncPanel
          currentLang={currentLang}
          embedded={false}
          onClose={onClose}
          onStatusChange={onStatusChange}
        />
      </div>
    </div>
  );
};
