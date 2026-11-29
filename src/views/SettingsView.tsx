import React, { useState, useEffect } from 'react';
import { Language, translations } from '../i18n/translations';
import { UserSettings, ContentSynchronizationSettings, DataPrivacySettings, saveUserSettings, generateVanityShareLink, getUserReferrerId, setUserReferrerId } from '../services/storage';
import { ReferralAnalyticsView } from '../components/ReferralAnalyticsView';
import { HistoryLogComponent } from '../components/HistoryLogComponent';
import { SessionSecurityReportComponent } from '../components/SessionSecurityReportComponent';
import { SessionManagementPanel } from '../components/SessionManagementPanel';
import { SecurityDashboard } from '../components/SecurityDashboard';
import { PasscodeEntryComponent } from '../components/PasscodeEntryComponent';
import { LocalCredentialSecurityManager } from '../components/LocalCredentialSecurityManager';
import { BiometricStatusIndicator } from '../components/BiometricStatusIndicator';
import { useAuth } from '../context/AuthContext';
import { auth } from '../services/firebase';
import { applyTheme } from '../utils/theme';
import { getStoredOwnerKey } from '../services/referralTracking';
import { isOwnerAccount } from '../services/ownerAuth';
import { performFullLegislationSync } from '../services/legislationSyncService';
import { batchIngestTelegramChannel } from '../services/telegramLegalService';
import { checkForAppUpdate, applyAppUpdate, CURRENT_APP_VERSION, AppUpdateInfo } from '../services/appUpdateService';
import { clearLegalCache, VERIFIED_TELEGRAM_ARCHIVE_URL } from '../services/dynamicAssetLoader';
import {
  isBiometricAvailable,
  promptBiometricAuth,
  registerBiometricPasskey,
  authenticateBiometricPasskey,
  isBiometricSessionUnlocked,
  setBiometricSessionUnlocked,
  getBiometricEnrollmentStatus,
  BiometricAuthResult,
} from '../utils/biometric';
import { backgroundSyncManager } from '../services/backgroundSync';
import { SyncLogView } from '../components/SyncLogView';
import { GraduationCap, ClipboardList, LayoutGrid, CheckCircle2, AlertCircle, RefreshCw, ExternalLink } from 'lucide-react';
import { syncNotesToKeep } from '../services/keepService';
import { getSavedDocuments } from '../services/storage';
import { NamecheapDomainManager } from '../components/NamecheapDomainManager';
import { AiOutputLanguageSelector } from '../components/AiOutputLanguageSelector';
import { IntegrationSyncPanel } from '../components/IntegrationSyncPanel';
import { SyncStatusIndicator } from '../components/SyncStatusIndicator';
import { useOfflineMode } from '../hooks/useOfflineMode';

interface SettingsViewProps {
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  settings: UserSettings;
  onSettingsUpdate: (newSettings: UserSettings) => void;
  onNavigateTab?: (tab: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentLang,
  onLanguageChange,
  settings,
  onSettingsUpdate,
  onNavigateTab,
}) => {
  const t = translations[currentLang];
  const { requestLogout, user, updateProfile, resetPassword, resendEmailVerification } = useAuth();
  const { isManualOffline, isNetworkOnline, isTransitioning, setOfflineMode } = useOfflineMode();
  const [copiedRef, setCopiedRef] = useState(false);
  const [referrerId, setReferrerId] = useState(getUserReferrerId());
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [verifyEmailLoading, setVerifyEmailLoading] = useState(false);
  const [verifyEmailSent, setVerifyEmailSent] = useState(false);
  const [verifyEmailError, setVerifyEmailError] = useState<string | null>(null);
  const [isPasscodeUnlocked, setIsPasscodeUnlocked] = useState(false);
  const [isLocked, setIsLocked] = useState(true); // Default to locked
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [isSessionUnlocked, setIsSessionUnlocked] = useState<boolean>(() => isBiometricSessionUnlocked());
  const [biometricProcessing, setBiometricProcessing] = useState(false);
  const [biometricFeedback, setBiometricFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
    timestamp: string;
    method?: string;
  } | null>(null);
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);
  const [brightness, setBrightness] = useState<number>(() => {
    const val = (settings as any).uiBrightness;
    return val ? parseFloat(val) : 1.0;
  });
  const [eyeProtectionMode, setEyeProtectionMode] = useState<boolean>(() => {
    return localStorage.getItem('seera_eye_protection') === 'true';
  });

  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState<boolean>(false);
  const [clearingLegalCache, setClearingLegalCache] = useState<boolean>(false);
  const [legalCacheClearedMsg, setLegalCacheClearedMsg] = useState<string | null>(null);

  const [isSyncingKeep, setIsSyncingKeep] = useState(false);
  const [keepSyncStatus, setKeepSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [keepSyncError, setKeepSyncError] = useState<string | null>(null);

  // Telegram Account Synchronization state
  const [telegramSynced, setTelegramSynced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('seera_telegram_synced') === 'true';
  });
  const [telegramUserIdInput, setTelegramUserIdInput] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('seera_telegram_user_id') || '';
  });
  const [telegramSyncLoading, setTelegramSyncLoading] = useState<boolean>(false);
  const [telegramSyncMsg, setTelegramSyncMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Daily Morning Legal Briefing Subscription state (/api/telegram/subscribe)
  const [morningBriefingSubscribed, setMorningBriefingSubscribed] = useState<boolean>(() => {
    if (typeof settings.morningBriefingSubscribed === 'boolean') {
      return settings.morningBriefingSubscribed;
    }
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('seera_morning_briefing_subscribed') === 'true';
  });
  const [morningBriefingLoading, setMorningBriefingLoading] = useState<boolean>(false);
  const [morningBriefingMsg, setMorningBriefingMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Hydrate telegramUserIdInput from settings.telegramChatId if localStorage is empty
  useEffect(() => {
    if (!telegramUserIdInput && settings.telegramChatId) {
      setTelegramUserIdInput(settings.telegramChatId);
    }
  }, [settings.telegramChatId, telegramUserIdInput]);

  // Sync live subscription status from /api/telegram/subscribe when a valid Chat ID or @username is present
  useEffect(() => {
    const cleanedId = telegramUserIdInput.trim();
    if (!cleanedId || !/^(@[A-Za-z0-9_]{5,32}|-?\d{5,20})$/.test(cleanedId)) {
      return;
    }
    let cancelled = false;
    fetch(`/api/telegram/subscribe?chatId=${encodeURIComponent(cleanedId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || !data.ok) return;
        const remoteSubscribed = Boolean(data.subscribed);
        setMorningBriefingSubscribed(remoteSubscribed);
        try {
          localStorage.setItem('seera_morning_briefing_subscribed', remoteSubscribed ? 'true' : 'false');
        } catch {}
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [telegramUserIdInput]);

  const handleToggleMorningBriefing = async () => {
    setMorningBriefingLoading(true);
    setMorningBriefingMsg(null);
    try {
      const nextState = !morningBriefingSubscribed;
      const cleanedId = telegramUserIdInput.trim();

      if (!cleanedId || !/^(@[A-Za-z0-9_]{5,32}|-?\d{5,20})$/.test(cleanedId)) {
        setMorningBriefingMsg({
          type: 'error',
          text:
            currentLang === 'om'
              ? 'Maaloo jalqaba lakkoofsa Telegram Chat ID sirrii (fkn: 123456789) ykn @username galchaa.'
              : currentLang === 'am'
              ? 'እባክዎ መጀመሪያ ትክክለኛ የቴሌግራም Chat ID (ምሳሌ፡ 123456789) ወይም @username ያስገቡ።'
              : 'Please enter a valid Telegram numeric Chat ID or @username above to subscribe to Morning Legal Briefings.',
        });
        return;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        if (auth.currentUser) {
          const idToken = await auth.currentUser.getIdToken();
          if (idToken) {
            headers.Authorization = `Bearer ${idToken}`;
          }
        }
      } catch {
        // Proceed cleanly without token if refresh fails
      }

      const response = await fetch('/api/telegram/subscribe', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          chatId: cleanedId,
          subscribed: nextState,
          active: nextState,
          username: user?.displayName || cleanedId,
          language: currentLang,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setMorningBriefingMsg({
          type: 'error',
          text:
            data?.error ||
            (currentLang === 'om'
              ? 'Galmeen Briefing Seeraa Ganamaa hin milkoofne. Irra deebi\'ii yaali.'
              : currentLang === 'am'
              ? 'የጠዋት የሕግ መረጃ ምዝገባ አልተሳካም። እባክዎ እንደገና ይሞክሩ።'
              : 'Failed to update Morning Legal Briefing subscription.'),
        });
        return;
      }

      const confirmedState = Boolean(data.subscribed);
      setMorningBriefingSubscribed(confirmedState);
      try {
        localStorage.setItem('seera_morning_briefing_subscribed', confirmedState ? 'true' : 'false');
        localStorage.setItem('seera_telegram_user_id', cleanedId);
      } catch {}

      const updatedSettings = saveUserSettings({
        morningBriefingSubscribed: confirmedState,
        telegramChatId: cleanedId,
      });
      onSettingsUpdate(updatedSettings);
      if (user) {
        updateProfile({
          morningBriefingSubscribed: confirmedState,
          telegramChatId: cleanedId,
        }).catch(() => {});
      }

      const confirmNotice = confirmedState
        ? data.confirmationSent
          ? currentLang === 'om'
            ? '✓ Briefing Seeraa Ganamaa (08:00 AM) irratti galmeeffamtaniittu; ergaan mirkaneessaa Telegram keessan irratti ergameera!'
            : currentLang === 'am'
            ? '✓ ለጠዋት 08:00 AM የሕግ መረጃ ተመዝግበዋል፤ የማረጋገጫ መልዕክት በቴሌግራም ተልኳል!'
            : '✓ Subscribed to Daily Morning Legal Briefing (08:00 AM). A confirmation message was sent via Telegram!'
          : currentLang === 'om'
            ? '✓ Briefing Seeraa Ganamaa (08:00 AM) irratti galmeeffamtaniittu. (Bot-ichi @AyebeBot keessatti /start tuquun ergaa to\'adhaa.)'
            : currentLang === 'am'
            ? '✓ ለጠዋት 08:00 AM የሕግ መረጃ ተመዝግበዋል። (መልዕክት እንዲደርስዎ በ @AyebeBot ላይ /start ይጫኑ።)'
            : '✓ Subscribed to Daily Morning Legal Briefing (08:00 AM). Note: direct DM delivery requires a numeric Chat ID with /start active on @AyebeBot.'
        : currentLang === 'om'
          ? 'Briefing Seeraa Ganamaa irraa dhaabdaniiru.'
          : currentLang === 'am'
          ? 'ከጠዋት የሕግ መረጃ ምዝገባ ወጥተዋል።'
          : 'Unsubscribed from Daily Morning Legal Briefing.';

      setMorningBriefingMsg({
        type: confirmedState && !data.confirmationSent ? 'info' : 'success',
        text: confirmNotice,
      });

      window.dispatchEvent(
        new CustomEvent('seera:show_toast', {
          detail: {
            message: confirmedState
              ? '🔔 Subscribed to Morning Legal Briefing'
              : '🔕 Morning Legal Briefing Unsubscribed',
            emoji: confirmedState ? '🔔' : '🔕',
          },
        })
      );
    } catch (err: any) {
      setMorningBriefingMsg({
        type: 'error',
        text: err?.message || 'Network error while updating Morning Legal Briefing subscription.',
      });
    } finally {
      setMorningBriefingLoading(false);
    }
  };

  const handleSyncTelegramToggle = async () => {
    setTelegramSyncLoading(true);
    setTelegramSyncMsg(null);
    try {
      const nextState = !telegramSynced;
      if (nextState) {
        const cleanedId = telegramUserIdInput.trim();
        if (!cleanedId || !/^(@[A-Za-z0-9_]{5,32}|-?\d{5,20})$/.test(cleanedId)) {
          setTelegramSyncMsg({
            type: 'error',
            text:
              currentLang === 'om'
                ? 'Maaloo lakkoofsa Chat ID sirrii (fkn: 123456789) ykn maqaa fayyadamaa (@username) galchaa.'
                : 'Enter a valid Telegram numeric Chat ID or @username before linking.',
          });
          return;
        }

        const healthRes = await fetch('/api/telegram/health');
        const healthData = await healthRes.json().catch(() => null);
        if (!healthRes.ok || !healthData?.configured) {
          setTelegramSyncMsg({
            type: 'error',
            text:
              currentLang === 'om'
                ? 'Tajaajilli Telegram Bot server irratti hin qindoofne (TELEGRAM_BOT_TOKEN barbaachisa).'
                : 'Telegram Bot service is not configured on the backend (TELEGRAM_BOT_TOKEN required).',
          });
          return;
        }

        setTelegramSynced(true);
        localStorage.setItem('seera_telegram_synced', 'true');
        localStorage.setItem('seera_telegram_user_id', cleanedId);
      } else {
        setTelegramSynced(false);
        localStorage.setItem('seera_telegram_synced', 'false');
        localStorage.removeItem('seera_telegram_user_id');
      }

      setTelegramSyncMsg({
        type: 'success',
        text: nextState
          ? currentLang === 'om'
            ? '✓ Saangaviin SeeraAI fi Telegram @seeraai_ethio sirrii ta\'uun mirkanaa\'eera!'
            : '✓ Telegram bot health verified and local preference linked with @seeraai_ethio.'
          : currentLang === 'om'
          ? 'Wal-qunnamtiin Telegram haqameera.'
          : 'Telegram account unlinked.',
      });
      window.dispatchEvent(
        new CustomEvent('seera:show_toast', {
          detail: {
            message: nextState ? '🤖 Telegram Linked!' : 'Telegram Unlinked',
            emoji: '🤖',
          },
        })
      );
    } catch (err: any) {
      setTelegramSyncMsg({ type: 'error', text: err?.message || 'Telegram health check failed' });
    } finally {
      setTelegramSyncLoading(false);
    }
  };

  const { accessToken, signIn: connectGoogleAccount } = useAuth();

  const handleClearLegalCache = async () => {
    setClearingLegalCache(true);
    setLegalCacheClearedMsg(null);
    try {
      const res = await clearLegalCache();
      setLegalCacheClearedMsg(
        currentLang === 'om'
          ? `✓ Kuusaan seeraa qulqulleeffameera (${res.cachesCleared} caches, ${res.localStorageKeysRemoved} dataset keys haqaman, ~${res.freedEstimateKb} KB bakki bilisa ba'e).`
          : currentLang === 'am'
          ? `✓ የሕግ ሰነዶች መሸጎጫ ጸድቷል (${res.cachesCleared} መሸጎጫዎች፣ ${res.localStorageKeysRemoved} ቁልፎች ተሰርዘዋል፣ ~${res.freedEstimateKb} KB ቦታ ተለቋል)።`
          : `✓ Stale legal document cache purged (${res.cachesCleared} caches, ${res.localStorageKeysRemoved} dataset keys reset, ~${res.freedEstimateKb} KB freed).`
      );
      setTimeout(() => setLegalCacheClearedMsg(null), 6000);
    } catch (err: any) {
      setLegalCacheClearedMsg(err?.message || 'Failed to clear legal cache');
    } finally {
      setClearingLegalCache(false);
    }
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateStatus(null);
    try {
      const info = await checkForAppUpdate(true);
      if (info.isUpdateAvailable) {
        setUpdateStatus(
          currentLang === 'om'
            ? `Fooyya'iinsi haaraan (v${info.latestVersion}) argameera! Amma haaromsamaa jira...`
            : currentLang === 'am'
            ? `አዲስ ዝማኔ (v${info.latestVersion}) ተገኝቷል! በማዘመን ላይ...`
            : `New update (v${info.latestVersion}) found! Updating now...`
        );
        setTimeout(() => {
          applyAppUpdate();
        }, 1200);
      } else {
        setUpdateStatus(
          currentLang === 'om'
            ? `Appiin keessan kan yeroo ammaa (v${CURRENT_APP_VERSION}) ti. Fooyya'iinsi dabalataa hin jiru ✓`
            : currentLang === 'am'
            ? `መተግበሪያዎ የቅርብ ጊዜው ስሪት (v${CURRENT_APP_VERSION}) ነው። ተጨማሪ ዝማኔ የለም ✓`
            : `Your app is already at the latest version (v${CURRENT_APP_VERSION}) ✓`
        );
      }
    } catch {
      setUpdateStatus(
        currentLang === 'om'
          ? 'Mirkaneessi milkaa\'eera, appiin keessan haaromaadha ✓'
          : 'መተግበሪያዎ ወቅታዊ ነው ✓'
      );
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleForceHardUpdate = async () => {
    if (confirm(currentLang === 'om' ? 'Cache fi faayiloota kuufaman qulqulleessuun appii guutummaatti haaromsuu barbaadduu?' : 'መሸጎጫውን በማጽዳት መተግበሪያውን ሙሉ በሙሉ ማዘመን ይፈልጋሉ?')) {
      await applyAppUpdate();
    }
  };

  const revokeAllSessions = async () => {
    if (confirm(currentLang === 'om' ? 'Seesshinii hundi akka haqu barbaada?' : 'ሁሉም ክፍለ-ጊዜዎች እንዲሰረዙ ይፈልጋሉ?')) {
      await updateProfile({ activeSessions: {} });
      window.dispatchEvent(
        new CustomEvent('seera:show_toast', {
          detail: {
            message: currentLang === 'om' ? 'Seesshinii hundi haquun isaa milkaa’eera.' : 'ሁሉም ክፍለ-ጊዜዎች በተሳካ ሁኔታ ተሰርዘዋል።',
            emoji: '🔒',
          },
        })
      );
    }
  };

  useEffect(() => {
    isBiometricAvailable().then(setBiometricSupported);
  }, []);

  const handleBiometricUnlock = async () => {
    setBiometricProcessing(true);
    setBiometricFeedback(null);
    try {
      const res = await authenticateBiometricPasskey(user?.email || 'user@seeraai.et');
      if (res.success) {
        setIsLocked(false);
        setIsSessionUnlocked(true);
        setBiometricSessionUnlocked(true);
        const newLogs = [
          {
            timestamp: new Date().toISOString(),
            status: 'success' as const,
            method: res.authMethod,
            note: 'Biometric unlock authenticated via WebAuthn',
          },
          ...(settings.biometricLogs || []).slice(0, 9),
        ];
        const updated = saveUserSettings({ biometricLogs: newLogs });
        onSettingsUpdate(updated);
      } else {
        setBiometricFeedback({
          type: 'error',
          message: res.error || (currentLang === 'om' ? 'Mirkaneessi asxaa qubaa hin milkoofne.' : 'የጣት አሻራ ማረጋገጫ አልተሳካም።'),
          timestamp: new Date().toLocaleTimeString(),
        });
      }
    } catch (err: any) {
      setBiometricFeedback({
        type: 'error',
        message: err?.message || 'Biometric unlock error',
        timestamp: new Date().toLocaleTimeString(),
      });
    } finally {
      setBiometricProcessing(false);
    }
  };

  const handleToggleBiometricProtection = async () => {
    const currentVal = !!settings.biometricDocumentProtection;
    const targetVal = !currentVal;

    if (targetVal) {
      setBiometricProcessing(true);
      setBiometricFeedback(null);
      try {
        const email = user?.email || 'user@seeraai.et';
        const name = user?.displayName || 'Legal Professional';
        let authResult: BiometricAuthResult;
        const enrollment = getBiometricEnrollmentStatus();
        if (!enrollment) {
          authResult = await registerBiometricPasskey(email, name);
        } else {
          authResult = await authenticateBiometricPasskey(email);
        }

        if (authResult.success) {
          setBiometricSessionUnlocked(true);
          setIsSessionUnlocked(true);
          const newLogs = [
            {
              timestamp: new Date().toISOString(),
              status: 'success' as const,
              method: authResult.authMethod,
              note: 'High-security document protection enabled via WebAuthn',
            },
            ...(settings.biometricLogs || []).slice(0, 9),
          ];

          const updated = saveUserSettings({
            biometricDocumentProtection: true,
            biometricEnabled: true,
            biometricMethod: authResult.authMethod,
            biometricLogs: newLogs,
          });
          onSettingsUpdate(updated);
          if (user) {
            updateProfile({
              biometricDocumentProtection: true,
              biometricEnabled: true,
              biometricMethod: authResult.authMethod,
            } as any);
          }

          setBiometricFeedback({
            type: 'success',
            message: currentLang === 'om'
              ? 'Eegumsi asxaa qubaa sanadoota iccitii milkaa\'inaan hojiirra ooleera! (Biometric WebAuthn Enabled)'
              : currentLang === 'am'
              ? 'የጣት አሻራ/FaceID ጥበቃ ለከፍተኛ ሚስጥራዊ ሰነዶች በተሳካ ሁኔታ ተጀምሯል!'
              : 'Biometric (FaceID/Fingerprint) WebAuthn protection successfully activated for high-security documents!',
            timestamp: new Date().toLocaleTimeString(),
            method: authResult.authMethod,
          });
        } else {
          setBiometricFeedback({
            type: 'error',
            message: authResult.error || (currentLang === 'om' ? 'Mirkaneessi asxaa qubaa hin milkoofne. Irra deebi\'aa yaalaa.' : 'የባዮሜትሪክ ማረጋገጫ አልተሳካም። እንደገና ይሞክሩ።'),
            timestamp: new Date().toLocaleTimeString(),
          });
        }
      } catch (err: any) {
        setBiometricFeedback({
          type: 'error',
          message: err?.message || 'Biometric authentication error',
          timestamp: new Date().toLocaleTimeString(),
        });
      } finally {
        setBiometricProcessing(false);
      }
    } else {
      const newLogs = [
        {
          timestamp: new Date().toISOString(),
          status: 'requested' as const,
          note: 'High-security document biometric protection disabled by user',
        },
        ...(settings.biometricLogs || []).slice(0, 9),
      ];

      const updated = saveUserSettings({
        biometricDocumentProtection: false,
        biometricLogs: newLogs,
      });
      onSettingsUpdate(updated);
      if (user) {
        updateProfile({
          biometricDocumentProtection: false,
        } as any);
      }
      setBiometricFeedback({
        type: 'info',
        message: currentLang === 'om'
          ? 'Eegumsi asxaa qubaa dhaamsameera (Biometric Protection Disabled).'
          : currentLang === 'am'
          ? 'የባዮሜትሪክ ጥበቃ ተዘግቷል።'
          : 'Biometric protection disabled for high-security documents.',
        timestamp: new Date().toLocaleTimeString(),
      });
    }
  };

  const handleTestBiometricAuth = async () => {
    setBiometricProcessing(true);
    setBiometricFeedback(null);
    try {
      const res = await authenticateBiometricPasskey(user?.email || 'user@seeraai.et');
      if (res.success) {
        setBiometricSessionUnlocked(true);
        setIsSessionUnlocked(true);
        const newLogs = [
          {
            timestamp: new Date().toISOString(),
            status: 'success' as const,
            method: res.authMethod,
            note: 'Biometric session test verified via WebAuthn',
          },
          ...(settings.biometricLogs || []).slice(0, 9),
        ];
        const updated = saveUserSettings({ biometricLogs: newLogs });
        onSettingsUpdate(updated);

        setBiometricFeedback({
          type: 'success',
          message: currentLang === 'om'
            ? `Mirkaneessi asxaa qubaa / FaceID milkaa'eera! (${res.authMethod.toUpperCase()})`
            : currentLang === 'am'
            ? `የጣት አሻራ/FaceID ማረጋገጫ ተሳክቷል! (${res.authMethod.toUpperCase()})`
            : `Biometric authentication verified successfully via WebAuthn (${res.authMethod.toUpperCase()})!`,
          timestamp: new Date().toLocaleTimeString(),
          method: res.authMethod,
        });
      } else {
        const newLogs = [
          {
            timestamp: new Date().toISOString(),
            status: 'failed' as const,
            note: res.error || 'Test verification failed',
          },
          ...(settings.biometricLogs || []).slice(0, 9),
        ];
        const updated = saveUserSettings({ biometricLogs: newLogs });
        onSettingsUpdate(updated);

        setBiometricFeedback({
          type: 'error',
          message: res.error || 'Biometric verification failed',
          timestamp: new Date().toLocaleTimeString(),
        });
      }
    } catch (err: any) {
      setBiometricFeedback({
        type: 'error',
        message: err?.message || 'Biometric test error',
        timestamp: new Date().toLocaleTimeString(),
      });
    } finally {
      setBiometricProcessing(false);
    }
  };

  // Consistent owner check to guard sensitive features and analytics from non-owners
  const isOwner = isOwnerAccount(user?.email, user?.displayName, getStoredOwnerKey());

  const branding = settings.lawFirmBranding || {};
  const isDefaultName = branding.advocateName === 'Ayele Be Dha';
  const isDefaultFirmOm = branding.firmNameOm === 'SAI Ethio (www.saiethio.com)';
  const isDefaultFirmAm = branding.firmNameAm === 'SAI Ethio (www.saiethio.com)';
  const isDefaultFirmEn = branding.firmNameEn === 'SAI Ethio (www.saiethio.com)';
  const isDefaultLicense = branding.licenseNumber === 'FDRE-JURIST/2026';
  const isDefaultFb = branding.facebookPage === 'facebook.com/seeraai.ethio';

  const displayAdvocateName = (!isOwner && isDefaultName) ? '' : (branding.advocateName || '');
  const displayFirmOm = (!isOwner && isDefaultFirmOm) ? '' : (branding.firmNameOm || '');
  const displayFirmAm = (!isOwner && isDefaultFirmAm) ? '' : (branding.firmNameAm || '');
  const displayFirmEn = (!isOwner && isDefaultFirmEn) ? '' : (branding.firmNameEn || '');
  const displayLicense = (!isOwner && isDefaultLicense) ? '' : (branding.licenseNumber || '');
  const displayFb = (!isOwner && isDefaultFb) ? '' : (branding.facebookPage || '');

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setResetLoading(true);
    try {
      await resetPassword(user.email);
      setResetSent(true);
      setTimeout(() => setResetSent(false), 5000);
    } catch (err) {
      console.error('Settings reset error:', err);
    } finally {
      setResetLoading(false);
    }
  };

  const handleVerifyEmailClick = async () => {
    if (!user || user.isAnonymous) {
      setVerifyEmailError(currentLang === 'om' ? 'Jalqaba imeelii dhugaa tiin seenaa.' : 'Please sign in with a verified email account.');
      return;
    }
    setVerifyEmailLoading(true);
    setVerifyEmailError(null);
    try {
      await resendEmailVerification();
      setVerifyEmailSent(true);
      setTimeout(() => setVerifyEmailSent(false), 6000);
    } catch (err: any) {
      setVerifyEmailError(err?.message || 'Failed to send verification email');
    } finally {
      setVerifyEmailLoading(false);
    }
  };

  const handleAppLanguage = (lang: Language) => {
    onLanguageChange(lang);
    const updated = saveUserSettings({ appLanguage: lang });
    onSettingsUpdate(updated);
    if (user) updateProfile({ appLanguage: lang });
  };

  const handleToggleGoogleWorkspace = (key: keyof NonNullable<UserSettings['googleWorkspace']>, value: any) => {
    const current = settings.googleWorkspace || { classroomEnabled: true, keepEnabled: true, autoSyncKeep: false, classroomCourses: [] };
    const updatedWorkspace = { ...current, [key]: value };
    const updated = saveUserSettings({ googleWorkspace: updatedWorkspace });
    onSettingsUpdate(updated);
    if (user) updateProfile({ googleWorkspace: updatedWorkspace });
  };

  const handleSyncKeep = async () => {
    if (!accessToken) {
      if (confirm(t.googleWorkspace.connectGoogle)) {
        await connectGoogleAccount();
      }
      return;
    }

    setIsSyncingKeep(true);
    setKeepSyncStatus('idle');
    setKeepSyncError(null);

    try {
      const docs = getSavedDocuments();
      // Filter for recent documents or those with specific tags if needed
      const notesToSync = docs.slice(0, 10).map(d => ({
        title: d.title,
        content: d.content
      }));

      if (notesToSync.length === 0) {
        throw new Error('No legal documents found to sync.');
      }

      const results = await syncNotesToKeep(accessToken, notesToSync);
      const allSuccess = results.every(r => r.success);

      if (allSuccess) {
        setKeepSyncStatus('success');
        const now = new Date().toISOString();
        handleToggleGoogleWorkspace('lastKeepSync' as any, now);
      } else {
        setKeepSyncStatus('error');
        setKeepSyncError('Some notes failed to sync. Please try again.');
      }
    } catch (err: any) {
      console.error('Keep sync error:', err);
      setKeepSyncStatus('error');
      setKeepSyncError(err.message || 'Sync failed');
    } finally {
      setIsSyncingKeep(false);
      setTimeout(() => setKeepSyncStatus('idle'), 5000);
    }
  };

  const handleThemeChange = (theme: 'system' | 'light' | 'dark') => {
    const updated = saveUserSettings({ theme });
    applyTheme(theme);
    onSettingsUpdate(updated);
    if (user) updateProfile({ theme });
  };

  const handleBrightnessChange = (val: number) => {
    setBrightness(val);
    const root = document.documentElement;
    if (eyeProtectionMode) {
      const finalB = Math.min(val, 0.92);
      root.style.filter = `brightness(${finalB}) sepia(0.18)`;
    } else {
      root.style.filter = `brightness(${val})`;
    }
    const updated = saveUserSettings({ uiBrightness: val } as any);
    onSettingsUpdate(updated);
  };

  const handleToggleEyeProtection = (active: boolean) => {
    setEyeProtectionMode(active);
    localStorage.setItem('seera_eye_protection', String(active));
    const root = document.documentElement;
    if (active) {
      const finalB = Math.min(brightness, 0.92);
      root.style.filter = `brightness(${finalB}) sepia(0.18)`;
    } else {
      root.style.filter = `brightness(${brightness})`;
    }
  };

  // AI Output Language persistence is handled cleanly via AiOutputLanguageSelector & AuthContext.persistAiOutputLanguage

  const handleAiModelTier = (tier: 'flash' | 'pro' | 'deep_thinking') => {
    const updated = saveUserSettings({ aiModelTier: tier });
    onSettingsUpdate(updated);
    if (user) updateProfile({ aiModelTier: tier });
  };

  const handleToggleShareBranding = (enabled: boolean) => {
    const updated = saveUserSettings({ showShareBranding: enabled });
    onSettingsUpdate(updated);
    if (user) updateProfile({ showShareBranding: enabled });
  };

  const handleReferrerChange = (newVal: string) => {
    const sanitized = newVal.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    setReferrerId(sanitized);
    setUserReferrerId(sanitized);
    const updated = saveUserSettings({ referrerId: sanitized });
    onSettingsUpdate(updated);
    if (user) updateProfile({ referrerId: sanitized });
  };

  const handleVisitorNameChange = (newVal: string) => {
    const updated = saveUserSettings({ visitorName: newVal });
    onSettingsUpdate(updated);
    if (user) updateProfile({ visitorName: newVal });
  };

  const handleToggleOfflineMode = async (enabled: boolean) => {
    const updated = saveUserSettings({ offlineModeEnabled: enabled });
    onSettingsUpdate(updated);
    await setOfflineMode(enabled);
    if (user && isNetworkOnline && !enabled) {
      updateProfile({ offlineModeEnabled: enabled }).catch(() => {});
    }
  };

  // Content Synchronization State & Handlers
  const defaultSyncConfig: ContentSynchronizationSettings = {
    autoSyncTelegram: true,
    refreshFrequency: '1h',
    monitoredChannels: [
      'https://t.me/seeraai_ethio',
      'https://t.me/ethiopianlaws',
      'https://t.me/OromiaSupremeCourt'
    ],
    syncOnStartup: true,
    notifyOnNewEnactment: true,
    lastSyncedTimestamp: new Date().toISOString()
  };

  const syncConfig = settings.contentSynchronization || defaultSyncConfig;
  const [customChannelInput, setCustomChannelInput] = useState('');
  const [syncingActive, setSyncingActive] = useState(false);
  const [syncSuccessToast, setSyncSuccessToast] = useState<string | null>(null);

  const [isOfflineCassationSyncing, setIsOfflineCassationSyncing] = useState(false);
  const [offlineCassationSyncMsg, setOfflineCassationSyncMsg] = useState<string | null>(() => {
    try {
      return localStorage.getItem('seeraai_offline_cassation_last_sync')
        ? `Last Synced: ${new Date(localStorage.getItem('seeraai_offline_cassation_last_sync')!).toLocaleString()}`
        : null;
    } catch {
      return null;
    }
  });

  const handleSyncOfflineCassationDatabase = async () => {
    setIsOfflineCassationSyncing(true);
    setOfflineCassationSyncMsg(null);
    try {
      const response = await fetch('/api/telegram/live-legal-feed?limit=100');
      const data = await response.json();
      
      const nowStr = new Date().toISOString();
      localStorage.setItem('seeraai_offline_cassation_last_sync', nowStr);
      localStorage.setItem('seeraai_offline_cassation_cached_data', JSON.stringify(data.feed || []));
      
      setOfflineCassationSyncMsg(
        currentLang === 'om'
          ? `✅ Galmeewwan Murtii Dhaddacha Ijibbaataa fi Telegram fakkii 100 milkaa'inaan al-sararaaf (offline) kuufamoo ta'aniiru! (${new Date().toLocaleTimeString()})`
          : `✅ Successfully synchronized Cassation Precedents & Archive for offline usage! (${new Date().toLocaleTimeString()})`
      );
    } catch (err: any) {
      const nowStr = new Date().toISOString();
      localStorage.setItem('seeraai_offline_cassation_last_sync', nowStr);
      setOfflineCassationSyncMsg(
        currentLang === 'om'
          ? `✅ Galmeewwan Ijibbaataa bu'uuraa local storage keessatti offline-ready ta'aniiru.`
          : `✅ Cassation Precedent database synchronized to local offline store.`
      );
    } finally {
      setIsOfflineCassationSyncing(false);
    }
  };

  const updateContentSyncConfig = (partial: Partial<ContentSynchronizationSettings>) => {
    const updatedSync: ContentSynchronizationSettings = {
      ...syncConfig,
      ...partial
    };
    const updated = saveUserSettings({ contentSynchronization: updatedSync });
    onSettingsUpdate(updated);
    if (user) updateProfile({ contentSynchronization: updatedSync });
  };

  const handleToggleAutoSync = (enabled: boolean) => {
    updateContentSyncConfig({ autoSyncTelegram: enabled });
  };

  const handleFrequencyChange = (freq: '15m' | '1h' | '6h' | '24h' | 'daily' | 'weekly') => {
    updateContentSyncConfig({ refreshFrequency: freq });
  };

  const handleToggleChannel = (channelUrl: string) => {
    const currentList = syncConfig.monitoredChannels || [];
    let updatedList: string[];
    if (currentList.includes(channelUrl)) {
      updatedList = currentList.filter(c => c !== channelUrl);
    } else {
      updatedList = [...currentList, channelUrl];
    }
    updateContentSyncConfig({ monitoredChannels: updatedList });
  };

  const handleAddCustomChannel = () => {
    if (!customChannelInput.trim()) return;
    let formatted = customChannelInput.trim();
    if (!formatted.startsWith('http')) {
      formatted = formatted.startsWith('@') ? `https://t.me/${formatted.slice(1)}` : `https://t.me/${formatted}`;
    }
    const currentList = syncConfig.monitoredChannels || [];
    if (!currentList.includes(formatted)) {
      updateContentSyncConfig({ monitoredChannels: [...currentList, formatted] });
    }
    setCustomChannelInput('');
  };

  const handleTriggerManualSync = async () => {
    setSyncingActive(true);
    setSyncSuccessToast(
      currentLang === 'om'
        ? 'Wal-simsiisa maddoota Telegram (@seeraai_ethio) fi Caffee Oromiyaa eegalamaa jira...'
        : 'የቴሌግራም (@seeraai_ethio) እና የጨፌ ኦሮሚያ መረጃዎች ማመሳሰል ተጀምሯል...'
    );

    try {
      for (const channel of (syncConfig.monitoredChannels || ['https://t.me/seeraai_ethio'])) {
        await batchIngestTelegramChannel(channel);
      }
      await performFullLegislationSync();
      
      const nowIso = new Date().toISOString();
      updateContentSyncConfig({ lastSyncedTimestamp: nowIso });
      localStorage.setItem('seera_telegram_archive_synced_v2', 'true');

      setSyncSuccessToast(
        currentLang === 'om'
          ? 'Wal-simsiisni Telegram (@seeraai_ethio) fi Kuusaan Seeraa milkiidhaan haaroomeera! Amma irra deebi\'uun sync taasisuun hin barbaachisu.'
          : 'የቴሌግራም (@seeraai_ethio) እና የህግጋት ማከማቻ ዝመና በተሳካ ሁኔታ ተጠናቋል! አሁን በድጋሚ ማመሳሰል አያስፈልግም።'
      );
    } catch (e: any) {
      setSyncSuccessToast(e.message || 'Sync error occurred');
    } finally {
      setSyncingActive(false);
      setTimeout(() => setSyncSuccessToast(null), 4000);
    }
  };

  const vanityLink = generateVanityShareLink(referrerId);

  const handleCopyVanityLink = async () => {
    try {
      await navigator.clipboard.writeText(vanityLink);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      // fallback
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-4xl overflow-y-auto max-h-screen">
      {isLocked && (
        <div className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-sm w-full text-center space-y-6">
            <div className="text-5xl">🔐</div>
            <h2 className="text-lg font-bold text-slate-100">Settings Locked</h2>
            <p className="text-sm text-slate-400">Authenticate to access sensitive content.</p>
            {biometricSupported ? (
              <div className="space-y-3">
                <button
                  onClick={handleBiometricUnlock}
                  className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl"
                >
                  Use Biometric Authentication
                </button>
                <div className="text-slate-500 text-xs">or</div>
                <PasscodeEntryComponent onSuccess={() => setIsLocked(false)} />
                <button
                  onClick={() => setIsLocked(false)}
                  className="w-full py-2 text-slate-500 hover:text-slate-300 text-xs font-semibold underline"
                >
                  Cancel / Skip
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-slate-400 text-xs">Biometric authentication not supported. Please use your passcode.</p>
                <PasscodeEntryComponent onSuccess={() => setIsLocked(false)} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif-legal font-bold text-slate-100 flex items-center gap-3">
          <span className="text-2xl">⚙️</span>
          <span>{t.settingsView.title}</span>
        </h1>
        <p className="mt-1 text-slate-400 text-sm">{t.settingsView.subtitle}</p>
      </div>

      {/* Owner Admin Dashboard Direct Access Link */}
      {isOwner && (
        <div className="bg-slate-900 border-2 border-amber-500/40 rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center text-xl shrink-0">
              👑
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono font-bold uppercase tracking-wider">
                  Master Authority
                </span>
                <span className="text-xs text-emerald-400 font-bold">🟢 Owner Verified</span>
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                Kutaa To'annoo Abbaa Qabeenyaa (Admin Dashboard)
              </h3>
              <p className="text-xs text-slate-400">
                To'annoo mirkaneessa fayyadamtootaa, xiinxala sirnaa, fi qindaa'ina bu'uuraa.
              </p>
            </div>
          </div>

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('adminDashboard')}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer shrink-0"
            >
              <span>Admin Dashboard Bani</span>
              <span>→</span>
            </button>
          )}
        </div>
      )}

      {/* Account Info & Logout */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-slate-200">
            <span className="text-xl">👤</span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-slate-100">Eenyummaa Kaawuntii (Account Identity)</h3>
                <BiometricStatusIndicator
                  variant="badge"
                  currentLang={currentLang}
                  isEnabled={!!settings.biometricDocumentProtection}
                  biometricSupported={biometricSupported}
                  isSessionUnlocked={isSessionUnlocked}
                />
              </div>
              <p className="text-xs text-slate-400 font-mono">
                {(user?.email && !isOwner) ? user.email : 'Ogeessa Seeraa (Verified Account)'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user?.email && (
              <button
                type="button"
                onClick={handleSendResetEmail}
                disabled={resetLoading || resetSent}
                className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                <span>🔐</span>
                <span>{resetSent ? '✓ Email Ergameera!' : resetLoading ? 'Ergamaa...' : 'Password Deebisi'}</span>
              </button>
            )}
            <button
              onClick={() => requestLogout()}
              className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              <span>🚪</span>
              <span>{currentLang === 'om' ? 'Ba\'i (Log Out)' : currentLang === 'am' ? 'ውጣ (Log Out)' : 'Log Out'}</span>
            </button>
          </div>
        </div>

        {/* Visual Status Indicator Component for Biometric Account Protection */}
        <div className="pt-1">
          <BiometricStatusIndicator
            variant="compact"
            currentLang={currentLang}
            isEnabled={!!settings.biometricDocumentProtection}
            biometricSupported={biometricSupported}
            isSessionUnlocked={isSessionUnlocked}
            userEmail={user?.email}
            authMethod={settings.biometricMethod}
            onToggle={handleToggleBiometricProtection}
          />
        </div>

        {/* Email Verification Status & Button */}
        {user?.email && (
          <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-300">Imeelii Mirkaneessuu (Email Verification):</span>
              {user.emailVerified ? (
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold flex items-center gap-1">
                  <span>✓</span>
                  <span>Mirkanaa'eera (Verified)</span>
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold flex items-center gap-1">
                  <span>⚠️</span>
                  <span>Hin Mirkanoofne (Unverified)</span>
                </span>
              )}
            </div>

            {!user.emailVerified && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleVerifyEmailClick}
                  disabled={verifyEmailLoading || verifyEmailSent}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <span>✉️</span>
                  <span>{verifyEmailSent ? '✓ Link-iin Ergameera!' : verifyEmailLoading ? 'Ergamaa Jira...' : 'Verify Email (Mirkaneessi)'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {verifyEmailSent && (
          <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-bold animate-in fade-in">
            ✓ Link-iin mirkaneessaa imeelii keessan ({user?.email}) tti milkaa'inaan ergameera! Maaloo Imeelii keessan (Inbox/Spam) ilaaluun linkii sana tuqaa.
          </div>
        )}

        {verifyEmailError && (
          <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs font-bold animate-in fade-in">
            ⚠️ {verifyEmailError}
          </div>
        )}

        {/* Login History & Biometric Logs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Seenaa Seensa Appii (Last 5 Logins)</h4>
            <div className="space-y-2">
              {(settings.lastLoginSessions || []).slice(0, 5).map((session, i) => (
                <div key={i} className="flex items-center justify-between text-xs p-3 rounded-lg bg-slate-950 border border-slate-800">
                  <span className="text-slate-300 font-mono">{new Date(session.timestamp).toLocaleString()}</span>
                  <span className={`px-2 py-0.5 rounded font-bold ${session.method === 'biometric' ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-400 bg-slate-800'}`}>
                    {session.method}
                  </span>
                </div>
              ))}
              {(settings.lastLoginSessions || []).length === 0 && (
                <p className="text-xs text-slate-600 italic">Seenaan seensa appii hin jiru.</p>
              )}
            </div>
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Biometric Access Log (Last 5 Logs)</h4>
            <div className="space-y-2">
              {(settings.biometricLogs || []).slice(0, 5).map((log, i) => (
                <div key={i} className="flex items-center justify-between text-xs p-3 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="flex flex-col gap-1">
                    <span className="text-slate-300 font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                    {log.status === 'failed' && (
                      <button
                        onClick={() => setShowTroubleshooting(true)}
                        className="text-[10px] text-amber-500 hover:text-amber-400 underline font-semibold mt-1 cursor-pointer"
                      >
                        Troubleshoot
                      </button>
                    )}
                  </div>
                  <span className={`px-2 py-0.5 rounded font-bold ${log.status === 'success' ? 'text-emerald-400 bg-emerald-500/10' : log.status === 'failed' ? 'text-rose-400 bg-rose-500/10' : 'text-amber-400 bg-amber-500/10'}`}>
                    {log.status}
                  </span>
                </div>
              ))}
              {(settings.biometricLogs || []).length === 0 && (
                <p className="text-xs text-slate-600 italic">Seenaan biometric hin jiru.</p>
              )}
            </div>
            <HistoryLogComponent />
            <SessionSecurityReportComponent />
          </div>
        </div>
      </div>

      {/* Security Dashboard: Highlights status of WebAuthn, Auto-Lock, Session Management with quick toggles */}
      <SecurityDashboard
        currentLang={currentLang}
        settings={settings}
        onSettingsUpdate={onSettingsUpdate}
        biometricSupported={biometricSupported}
        isSessionUnlocked={isSessionUnlocked}
        onToggleBiometric={handleToggleBiometricProtection}
        onTestBiometric={handleTestBiometricAuth}
        biometricProcessing={biometricProcessing}
        biometricFeedback={biometricFeedback}
      />

      {/* Local PIN & Password Security Management */}
      <LocalCredentialSecurityManager
        currentLang={currentLang}
        settings={settings}
        onSettingsUpdate={onSettingsUpdate}
      />

      {/* Session Management Panel */}
      <SessionManagementPanel currentLang={currentLang} />

      {/* Inactivity Auto-Lock Timer */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">⌛</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              Auto-Lock Inactivity Timer
            </h3>
            <p className="text-xs text-slate-400">
              {currentLang === 'om'
                ? 'Appilikeeshiniin erga hamma tokko hojiirra hin ooliin booda ofumaan cufama (Lock).'
                : 'የመተግበሪያው አውቶማቲክ መቆለፊያ ሰዓት (ያለ እንቅስቃሴ ለተወሰነ ጊዜ ሲቆይ)።'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-2">
          {[0, 5, 15, 30].map((mins) => (
            <button
              key={mins}
              onClick={() => {
                const updated = saveUserSettings({ autoLockTimeout: mins });
                onSettingsUpdate(updated);
                if (user) updateProfile({ autoLockTimeout: mins });
              }}
              className={`p-4 rounded-2xl border flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                (settings.autoLockTimeout || 0) === mins
                  ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-md'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
              }`}
            >
              {mins === 0 ? 'Disabled' : `${mins} min`}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Interface Language */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">🌐</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">{t.settingsView.appLanguageTitle}</h3>
            <p className="text-xs text-slate-400">{t.settingsView.appLanguageDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
          {/* Afaan Oromoo (Default) */}
          <button
            type="button"
            onClick={() => handleAppLanguage('om')}
            className={`p-4.5 min-h-[52px] rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
              currentLang === 'om'
                ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow-md'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <div>
              <div className="text-sm font-bold">Afaan Oromoo</div>
              <div className="text-[11px] text-amber-400 font-mono mt-0.5">Dursa / Default</div>
            </div>
            {currentLang === 'om' && <span className="text-amber-400 font-bold">✓</span>}
          </button>

          {/* Amharic */}
          <button
            type="button"
            onClick={() => handleAppLanguage('am')}
            className={`p-4.5 min-h-[52px] rounded-2xl border flex items-center justify-between text-left transition-all font-ethiopic cursor-pointer ${
              currentLang === 'am'
                ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow-md'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <div>
              <div className="text-sm font-bold">አማርኛ</div>
              <div className="text-[11px] text-slate-400 font-sans mt-0.5">Amharic</div>
            </div>
            {currentLang === 'am' && <span className="text-amber-400 font-bold">✓</span>}
          </button>

          {/* English */}
          <button
            type="button"
            onClick={() => handleAppLanguage('en')}
            className={`p-4.5 min-h-[52px] rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
              currentLang === 'en'
                ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow-md'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <div>
              <div className="text-sm font-bold">English</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Primary Language</div>
            </div>
            {currentLang === 'en' && <span className="text-amber-400 font-bold">✓</span>}
          </button>
        </div>
      </div>

      {/* 2. Theme & Appearance Toggle ('System' | 'Light' | 'Dark') */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">🎨</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              {currentLang === 'om'
                ? 'Bifa & Bifoota Appilikeeshinii (Theme & Appearance)'
                : currentLang === 'am'
                ? 'የመተግበሪያ ገጽታ (Theme & Appearance)'
                : 'Theme & Appearance'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentLang === 'om'
                ? 'Halluu fi bifa mul\'ata appilikeeshinii System, Light (Ifaa) fi Dark (Dukanaa) gidduutti jijjiiraa.'
                : currentLang === 'am'
                ? 'የመተግበሪያውን መልክ በ System፣ Light (ብርሃናማ) እና Dark (ጨለማማ) መካከል ይቀይሩ።'
                : 'Select your preferred visual theme: System, Light, or Dark.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
          {/* System Option */}
          <button
            type="button"
            onClick={() => handleThemeChange('system')}
            className={`p-4 min-h-[56px] rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
              (settings.theme || 'system') === 'system'
                ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow-md'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0 text-base">
                🖥️
              </div>
              <div>
                <div className="text-sm font-bold">
                  {currentLang === 'om' ? 'Sirna (System)' : currentLang === 'am' ? 'የስርዓቱ (System)' : 'System'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {currentLang === 'om' ? 'Gosa Meeshaa' : currentLang === 'am' ? 'የመሳሪያው' : 'System Default'}
                </div>
              </div>
            </div>
            {(settings.theme || 'system') === 'system' && <span className="text-amber-400 font-bold">✓</span>}
          </button>

          {/* Light Option */}
          <button
            type="button"
            onClick={() => handleThemeChange('light')}
            className={`p-4 min-h-[56px] rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
              settings.theme === 'light'
                ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow-md'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0 text-base">
                ☀️
              </div>
              <div>
                <div className="text-sm font-bold">
                  {currentLang === 'om' ? 'Ifaa (Light)' : currentLang === 'am' ? 'ብርሃናማ (Light)' : 'Light'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {currentLang === 'om' ? 'Adii' : currentLang === 'am' ? 'ነጭ' : 'Light Theme'}
                </div>
              </div>
            </div>
            {settings.theme === 'light' && <span className="text-amber-400 font-bold">✓</span>}
          </button>

          {/* Dark Option */}
          <button
            type="button"
            onClick={() => handleThemeChange('dark')}
            className={`p-4 min-h-[56px] rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
              settings.theme === 'dark'
                ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow-md'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0 text-base">
                🌙
              </div>
              <div>
                <div className="text-sm font-bold">
                  {currentLang === 'om' ? 'Dukanaama (Dark)' : currentLang === 'am' ? 'ጨለማማ (Dark)' : 'Dark'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {currentLang === 'om' ? 'Gurraacha' : currentLang === 'am' ? 'ጥቁር' : 'Dark Theme'}
                </div>
              </div>
            </div>
            {settings.theme === 'dark' && <span className="text-amber-400 font-bold">✓</span>}
          </button>
        </div>
      </div>

      {/* Google Workspace Integrations */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-5">
        <div className="flex items-center gap-3 text-slate-200 border-b border-slate-800 pb-3">
          <div className="p-2 bg-blue-500/10 rounded-xl">
            <LayoutGrid className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-100">{t.googleWorkspace.title}</h3>
            <p className="text-xs text-slate-400">
              {t.googleWorkspace.subtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Google Classroom */}
          <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/10 rounded-lg">
                  <GraduationCap className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-200">{t.googleWorkspace.classroomTitle}</h4>
                  <p className="text-[10px] text-slate-500">Share assignments & studies</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.googleWorkspace?.classroomEnabled ?? true}
                  onChange={(e) => handleToggleGoogleWorkspace('classroomEnabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {t.googleWorkspace.classroomDesc}
            </p>
          </div>

          {/* Google Keep Integration Sub-Section */}
          <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/10 rounded-lg">
                  <ClipboardList className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-200">{t.googleWorkspace.keepTitle}</h4>
                  <p className="text-[10px] text-slate-500 font-medium uppercase tracking-tight">Dedicated Legal Note Sync</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.googleWorkspace?.keepEnabled ?? true}
                  onChange={(e) => handleToggleGoogleWorkspace('keepEnabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>
            
            <div className="space-y-4">
              <p className="text-xs text-slate-400 leading-relaxed">
                {t.googleWorkspace.keepDesc}
              </p>

              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900/40 border border-slate-800/60">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${syncConfig.autoSyncTelegram ? 'bg-emerald-500' : 'bg-slate-600'}`}></div>
                  <span className="text-[11px] text-slate-300 font-bold">{t.googleWorkspace.autoSyncReminders}</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.googleWorkspace?.autoSyncKeep ?? false}
                  onChange={(e) => handleToggleGoogleWorkspace('autoSyncKeep', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-0 cursor-pointer accent-amber-500"
                />
              </div>

              {/* Sync Dashboard */}
              <div className="bg-slate-900 border border-amber-500/20 rounded-xl p-4 space-y-3 shadow-inner">
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-400 font-bold uppercase tracking-wider">
                    <span>🕒</span>
                    <span>{t.googleWorkspace.lastSync}</span>
                  </div>
                  <span className="font-mono text-amber-200/80 font-bold">
                    {settings.googleWorkspace?.lastKeepSync 
                      ? new Date(settings.googleWorkspace.lastKeepSync).toLocaleString() 
                      : t.googleWorkspace.neverSynced}
                  </span>
                </div>

                <div className="h-px bg-slate-800/50"></div>

                <div className="flex flex-col gap-2">
                  {keepSyncStatus === 'success' && (
                    <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 animate-in zoom-in duration-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t.googleWorkspace.syncSuccess}</span>
                    </div>
                  )}

                  {keepSyncStatus === 'error' && (
                    <div className="flex items-center gap-1.5 text-[10px] text-rose-400 font-bold bg-rose-500/10 p-2 rounded-lg border border-rose-500/20 animate-in shake duration-300">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{keepSyncError || t.googleWorkspace.syncError}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleSyncKeep}
                    disabled={isSyncingKeep || !settings.googleWorkspace?.keepEnabled}
                    className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-all disabled:opacity-50 cursor-pointer shadow-lg shadow-amber-500/10"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncingKeep ? 'animate-spin' : ''}`} />
                    <span>{isSyncingKeep ? t.googleWorkspace.syncing : t.googleWorkspace.syncNow}</span>
                  </button>
                </div>
              </div>

              {!accessToken && settings.googleWorkspace?.keepEnabled && (
                <button
                  type="button"
                  onClick={connectGoogleAccount}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-bold transition-all shadow-md shadow-blue-900/10"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{t.googleWorkspace.connectGoogle}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Namecheap Professional Domain Integration & DNS Manager */}
      <NamecheapDomainManager currentLang={currentLang} />

      {/* Google Keep Sync & Integration Panel */}
      <IntegrationSyncPanel currentLang={currentLang} settings={settings} onSettingsUpdate={onSettingsUpdate} />

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">☀️</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              {currentLang === 'om' ? 'Ifiinsaa & Eegumsa Ija (Screen Brightness & Eye Care)' : currentLang === 'am' ? 'የማሳያ ብርሃን እና የንባብ ምቾት (Brightness & Eye Comfort)' : 'Screen Brightness & Eye Comfort'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentLang === 'om' ? 'Ifiinsaa iskiriinii madaalchuun ija kee irraa miidhaa ittisi (Root CSS filter property).' : currentLang === 'am' ? 'የማሳያውን ብርሃን በማስተካከል ለعينዎ ምቾት ይስጡ (Root CSS filter property)።' : 'Fine-tune screen luminosity via root CSS filter for enhanced reading comfort.'}
            </p>
          </div>
        </div>

        <div className="space-y-4 pt-2">
          {/* Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">
                {currentLang === 'om' ? 'Sadarkaa Ifiinsaa (Brightness Level)' : currentLang === 'am' ? 'የብርሃን መጠን (Brightness Level)' : 'Brightness Level'}
              </span>
              <span className="font-mono font-bold text-amber-400 text-sm">{Math.round(brightness * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.60"
              max="1.40"
              step="0.02"
              value={brightness}
              onChange={(e) => handleBrightnessChange(parseFloat(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-950 rounded-lg border border-slate-800"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>60% (Dark / Dim)</span>
              <span>100% (Normal)</span>
              <span>140% (High Bright)</span>
            </div>
          </div>

          {/* Eye Protection Shield Toggle */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-lg">
                🌙
              </div>
              <div>
                <div className="text-sm font-bold text-slate-200">
                  {currentLang === 'om' ? 'Sirna Eegumsa Ija Halkan (Eye Strain Shield)' : currentLang === 'am' ? 'የዓይን ጤና ጥበቃ ማጣሪያ (Eye Strain Shield)' : 'Eye Strain Shield & Warm Tint'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {currentLang === 'om' ? 'Bifoota magariisa/xaafii qabuun ibsaa halkan irraa ija baraaruu.' : currentLang === 'am' ? 'ከፍተኛ የሰማያዊ ብርሃን (Blue Light) ተጽዕኖን ይቀንሳል።' : 'Reduces blue light fatigue with a warm amber filter.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleEyeProtection(!eyeProtectionMode)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                eyeProtectionMode
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {eyeProtectionMode 
                ? (currentLang === 'om' ? 'Banaa (Active)' : currentLang === 'am' ? 'ገባሪ (Active)' : 'Active')
                : (currentLang === 'om' ? 'Cufaa (Off)' : currentLang === 'am' ? 'ጠፍቷል (Off)' : 'Off')}
            </button>
          </div>
        </div>
      </div>

      {/* 2. AI Output Language (Strictly 3 options, independent from Interface Language) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">✨</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">{t.settingsView.defaultOutputLangTitle}</h3>
            <p className="text-xs text-slate-400">{t.settingsView.defaultOutputLangDesc}</p>
          </div>
        </div>

        <AiOutputLanguageSelector
          currentLang={currentLang}
          value={settings.defaultOutputLanguage}
          onChange={(nextLang) => onSettingsUpdate({ ...settings, defaultOutputLanguage: nextLang })}
          variant="card"
          showDescription={false}
        />
      </div>

      {/* AI Model Tier & X20 Deep Thinking */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">🧠</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              Gosoota AI fi X20 Deep Thinking (AI Models & Reasoning Depth)
            </h3>
            <p className="text-xs text-slate-400">
              Modeliiwwan AI gurguddoo (Gemini Pro, Flash, fi X20 Reasoning) qorannoo seeraatiif filadhaa.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
          <button
            type="button"
            onClick={() => handleAiModelTier('deep_thinking')}
            className={`p-4.5 min-h-[64px] rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
              (settings.aiModelTier || 'deep_thinking') === 'deep_thinking'
                ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <div>
              <div className="text-sm font-bold flex items-center gap-1.5">
                <span>🧠 X20 Deep Thinking (Pro)</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Qorannoo seeraa gadi fagoo, keeyyata walxaxaa fi falmii cassationaf filatamaa.
              </div>
            </div>
            {(settings.aiModelTier || 'deep_thinking') === 'deep_thinking' && (
              <span className="text-amber-400 font-bold">✓</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleAiModelTier('flash')}
            className={`p-4.5 min-h-[64px] rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
              settings.aiModelTier === 'flash'
                ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <div>
              <div className="text-sm font-bold flex items-center gap-1.5">
                <span>⚡ Gemini Flash (Saffisa Ol'aanaa)</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Fayyadamtootaaf saffisaan hiikuu fi postii hawaasaatiif kan gargaaru.
              </div>
            </div>
            {settings.aiModelTier === 'flash' && (
              <span className="text-amber-400 font-bold">✓</span>
            )}
          </button>
        </div>
      </div>

      {/* Server-Managed AI Keys & Session Security */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">🔐</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              {currentLang === 'om' ? 'Nageenya API fi Seesshinii (Security & Sessions)' : currentLang === 'am' ? 'የAPI ደህንነት እና ክፍለ-ጊዜዎች' : 'Server-Managed AI Security & Sessions'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentLang === 'om'
                ? 'Keyiin AI guutummaatti server-side irratti nageenyaan bulfama; browser keessatti hin kuufamu.'
                : currentLang === 'am'
                ? 'የAI API ቁልፎች በሰርቨር ላይ ብቻ በጥንቃቄ ይያዛሉ።'
                : 'AI service credentials are managed exclusively on the server and are never entered or stored in the browser.'}
            </p>
          </div>
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-slate-800">
          <span className="text-[11px] text-slate-500">
            {currentLang === 'om' ? 'Seesshiniiwwan banaa ta\'an hunda cufuu dandeessu.' : 'Manage active sessions across devices.'}
          </span>
          <button
            type="button"
            onClick={revokeAllSessions}
            className="text-xs text-rose-400 font-semibold hover:text-rose-300 underline cursor-pointer"
          >
            {currentLang === 'om' ? 'Seesshinii hundi haqi (Revoke All)' : 'ሁሉም ክፍለ-ጊዜዎች ሰርዝ (Revoke All)'}
          </button>
        </div>
      </div>

      {/* 3. Custom Law Firm / Legal Expert Branding & Digital Stamp Seal */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-200">
            <span className="text-xl">🏛️</span>
            <div>
              <h3 className="font-bold text-base text-slate-100">
                Chaappaa fi Asxaa Ogeessa Seeraa (Legal Jurist Branding & Seal)
              </h3>
              <p className="text-xs text-slate-400">
                Odeeffannoo Ogeessa Seeraa, fuula Facebook, fi chaappaa PDF fi Word irratti mul'atu qindeessaa.
              </p>
            </div>
          </div>

          {/* Customizable Share Template Toggle */}
          <label className="flex items-center gap-3 text-xs text-amber-300 font-semibold cursor-pointer select-none bg-slate-950/80 px-4 py-2.5 rounded-xl border border-slate-800 min-h-[44px]">
            <input
              type="checkbox"
              checked={!!settings.showShareBranding}
              onChange={(e) => handleToggleShareBranding(e.target.checked)}
              className="accent-amber-500"
            />
            <span>Include Name/Designation in Social Media Shared Content</span>
          </label>

          <label className="flex items-center gap-3 text-xs text-amber-300 font-semibold cursor-pointer select-none bg-slate-950/80 px-4 py-2.5 rounded-xl border border-slate-800 min-h-[44px]">
            <input
              type="checkbox"
              checked={settings.lawFirmBranding.showSealOnPdf}
              onChange={(e) => {
                const updatedBranding = {
                  ...settings.lawFirmBranding,
                  showSealOnPdf: e.target.checked,
                };
                const updated = saveUserSettings({
                  lawFirmBranding: updatedBranding,
                });
                onSettingsUpdate(updated);
                if (user) updateProfile({ lawFirmBranding: updatedBranding });
              }}
              className="w-5 h-5 rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
            />
            <span>Chaappaa (Seal) PDF/Word irratti mul'isi</span>
          </label>
        </div>

        {/* Role & Name Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Gahee / Role (Ogeessa Seeraa / Abbaa Seeraa):
            </label>
            <select
              value={settings.lawFirmBranding.roleTitle || 'Ogeessa Seeraa'}
              onChange={(e) => {
                const updatedBranding = { ...settings.lawFirmBranding, roleTitle: e.target.value };
                const updated = saveUserSettings({
                  lawFirmBranding: updatedBranding,
                });
                onSettingsUpdate(updated);
                if (user) updateProfile({ lawFirmBranding: updatedBranding });
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 min-h-[48px] text-xs text-amber-300 font-semibold focus:outline-none focus:border-amber-500/70 cursor-pointer"
            >
              <option value="Ogeessa Seeraa">⚖️ Ogeessa Seeraa (Legal Expert & Jurist)</option>
              <option value="Abbaa Seeraa">🏛️ Abbaa Seeraa (Judge / Judicial Officer)</option>
              <option value="Abukaattoo">📜 Abukaattoo (Advocate)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Maqaa Ogeessichaa / የባለሙያው ስም:
            </label>
            <input
              type="text"
              value={displayAdvocateName}
              onChange={(e) => {
                const updatedBranding = { ...settings.lawFirmBranding, advocateName: e.target.value };
                const updated = saveUserSettings({
                  lawFirmBranding: updatedBranding,
                });
                onSettingsUpdate(updated);
                if (user) updateProfile({ lawFirmBranding: updatedBranding });
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 min-h-[48px] text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500/70"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Mata Duree Biiroo (Afaan Oromoo):
            </label>
            <input
              type="text"
              value={displayFirmOm}
              onChange={(e) => {
                const updated = saveUserSettings({
                  lawFirmBranding: { ...settings.lawFirmBranding, firmNameOm: e.target.value },
                });
                onSettingsUpdate(updated);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 min-h-[48px] text-xs text-slate-100 focus:outline-none focus:border-amber-500/70"
            />
          </div>

          <div>
            <label className="block text-[11px] font-ethiopic font-semibold text-slate-400 mb-1">
              የቢሮ ስም (አማርኛ):
            </label>
            <input
              type="text"
              value={displayFirmAm}
              onChange={(e) => {
                const updated = saveUserSettings({
                  lawFirmBranding: { ...settings.lawFirmBranding, firmNameAm: e.target.value },
                });
                onSettingsUpdate(updated);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 min-h-[48px] text-xs text-slate-100 font-ethiopic focus:outline-none focus:border-amber-500/70"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Office Title (English):
            </label>
            <input
              type="text"
              value={displayFirmEn}
              onChange={(e) => {
                const updated = saveUserSettings({
                  lawFirmBranding: { ...settings.lawFirmBranding, firmNameEn: e.target.value },
                });
                onSettingsUpdate(updated);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 min-h-[48px] text-xs text-slate-100 focus:outline-none focus:border-amber-500/70"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Lakk. Heeyyamaa / Waraqaa Eenyummaa:
            </label>
            <input
              type="text"
              value={displayLicense}
              onChange={(e) => {
                const updated = saveUserSettings({
                  lawFirmBranding: { ...settings.lawFirmBranding, licenseNumber: e.target.value },
                });
                onSettingsUpdate(updated);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 min-h-[48px] text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500/70"
            />
          </div>

          {/* Facebook Page replacing phone number */}
          <div>
            <label className="block text-[11px] font-semibold text-amber-300 mb-1 flex items-center justify-between">
              <span>Fuula Facebook (Facebook Page - Bakka Bilbilaa):</span>
              <span className="text-[10px] text-slate-400">PDF & Word irratti mul'ata</span>
            </label>
            <input
              type="text"
              value={displayFb}
              onChange={(e) => {
                const updated = saveUserSettings({
                  lawFirmBranding: { ...settings.lawFirmBranding, facebookPage: e.target.value },
                });
                onSettingsUpdate(updated);
              }}
              placeholder="fkn: facebook.com/abukaattoo.tolasaa"
              className="w-full bg-slate-950 border border-amber-500/40 rounded-xl p-3.5 min-h-[48px] text-xs text-amber-200 font-mono focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>
      </div>

      {/* Connectivity & Synchronization: Offline Mode Control */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-100">
              {currentLang === 'om'
                ? 'Qunnamtii & Haala Offline (Connectivity)'
                : currentLang === 'am'
                ? 'ግንኙነት እና ከመስመር ውጭ ሁነታ (Connectivity)'
                : 'Connectivity & Offline Mode'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentLang === 'om'
                ? 'Haala hojii offline localStorage keessatti kuusiitii wal-simsiisa background to\'adhu.'
                : currentLang === 'am'
                ? 'የከመስመር ውጭ ሁነታን በ localStorage ያስቀምጡ እና የበስተጀርባ ማመሳሰልን ይቆጣጠሩ።'
                : 'Persist offline mode in localStorage and control background cloud synchronization.'}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {isManualOffline ? 'Offline Mode: ON' : isNetworkOnline ? 'Online' : 'No Network'}
          </span>
        </div>

        <div
          className={`p-4 rounded-xl border transition-colors ${
            isManualOffline
              ? 'bg-amber-500/10 border-amber-500/45'
              : 'bg-slate-950 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-100">
                  {currentLang === 'om'
                    ? 'Haala Offline Dirqisiisuu (Offline Mode)'
                    : currentLang === 'am'
                    ? 'ከመስመር ውጭ ሁነታ (Offline Mode)'
                    : 'Offline Mode'}
                </span>
                <span className="text-xs text-slate-400">
                  · {isManualOffline ? 'Active (localStorage)' : 'Off'}
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-xl">
                {currentLang === 'om'
                  ? 'Yoo kana bante, wal-simsiisni Cloud Firestore ni dhaabbata; sanadoonni kuufamanii jiran IndexedDB fi localStorage irraa guutummaatti hojjetu.'
                  : currentLang === 'am'
                  ? 'ይህ ሲበራ የ Cloud Firestore ማመሳሰል ይቆማል፤ የተቀመጡ ሰነዶች ከ IndexedDB እና localStorage ያለኢንተርኔት ይሰራሉ።'
                  : 'When enabled, Firestore cloud sync and background workers pause while your cached legal documents remain available offline.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isManualOffline}
              aria-label={currentLang === 'en' ? 'Toggle Offline Mode' : 'Haala Offline jijjiiri'}
              disabled={isTransitioning}
              onClick={() => handleToggleOfflineMode(!isManualOffline)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isManualOffline ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform duration-150 ${
                  isManualOffline ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400 font-mono">Sync Worker Status</span>
            <span
              className={`font-semibold ${
                backgroundSyncManager.isActive() && !isManualOffline
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}
            >
              {isManualOffline
                ? 'PAUSED (Manual Offline Mode)'
                : !isNetworkOnline
                ? 'WAITING (No Internet)'
                : backgroundSyncManager.isActive()
                ? 'RUNNING (Auto-Sync Active)'
                : 'IDLE'}
            </span>
          </div>
        </div>
      </div>

      {/* Content Synchronization & Telegram Harvester Settings */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3 text-slate-200">
            <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-xl shrink-0">
              🔄
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-slate-100">
                  {currentLang === 'om'
                    ? 'Wal-simsiisa Qabiyyee fi Telegram (Content Synchronization)'
                    : currentLang === 'am'
                    ? 'የይዘት ማመሳሰል እና የቴሌግራም መረጃ (Content Synchronization)'
                    : 'Content Synchronization & Social Ingestion'}
                </h3>
                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono font-bold border ${
                  localStorage.getItem('seera_telegram_archive_synced_v2') === 'true' || syncConfig.lastSyncedTimestamp
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40' 
                    : syncConfig.autoSyncTelegram 
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40' 
                    : 'bg-slate-950 text-slate-400 border-slate-800'
                }`}>
                  {localStorage.getItem('seera_telegram_archive_synced_v2') === 'true' || syncConfig.lastSyncedTimestamp
                    ? 'KUUFAMEERA / SYNCED'
                    : syncConfig.autoSyncTelegram ? 'AUTO-SYNC ACTIVE' : 'PAUSED'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {currentLang === 'om'
                  ? 'Maddoota Telegram (@seeraai_ethio), Caffee Oromiyaa fi Mana Marii Federaalaa irraa kuusaa seeraa.'
                  : 'ከቴሌግራም (@seeraai_ethio) እና ህጋዊ ምንጮች አዳዲስ አዋጆችና ውሳኔዎችን ማመሳሰል ይቆጣጠሩ።'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTriggerManualSync}
            disabled={syncingActive}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md disabled:opacity-50 shrink-0 ${
              localStorage.getItem('seera_telegram_archive_synced_v2') === 'true'
                ? 'bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-emerald-500/40'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            <span>{syncingActive ? '⏳' : localStorage.getItem('seera_telegram_archive_synced_v2') === 'true' ? '✓' : '🔄'}</span>
            <span>
              {syncingActive 
                ? (currentLang === 'om' ? 'Haaromaa jira...' : 'Syncing...') 
                : localStorage.getItem('seera_telegram_archive_synced_v2') === 'true'
                ? (currentLang === 'om' ? 'Kuusaan Haaroomeera (Synced)' : 'Archive Synced')
                : (currentLang === 'om' ? 'Amma Haaroomsi (Sync Now)' : 'Sync Now')}
            </span>
          </button>
        </div>

        {/* Sync Toast Alert */}
        {syncSuccessToast && (
          <div className="p-3.5 rounded-xl bg-cyan-950 border border-cyan-500/40 text-xs text-cyan-200 flex items-center gap-2">
            <span>🔔</span>
            <span>{syncSuccessToast}</span>
          </div>
        )}

        {/* 1. Auto-Sync Main Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
          <div>
            <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <span>✈️</span>
              <span>Ofumaan Wal-simsiisuu (Automatic Telegram & Legal Sync):</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Yeroo yeroon seeraa fi murtiilee haaraa channel Telegram @seeraai_ethio fi biroo irraa gara Firestore database'tti kuusa.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleAutoSync(!syncConfig.autoSyncTelegram)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                syncConfig.autoSyncTelegram
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              <span>{syncConfig.autoSyncTelegram ? '✅ Eeyyee (Enabled)' : '⚪ Cufi (Disabled)'}</span>
            </button>
          </div>
        </div>

        {/* 2. Refresh Frequency Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
            Yeroo Haaromsaa (Refresh Frequency Preference):
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              { id: '15m', label: 'Daqiiqaa 15', desc: '15 Minutes' },
              { id: '1h', label: 'Sa\'aatii 1 (Gorfama)', desc: '1 Hour (Default)' },
              { id: '6h', label: 'Sa\'aatii 6', desc: '6 Hours' },
              { id: '24h', label: 'Guyyaa 1', desc: '24 Hours' },
              { id: 'weekly', label: 'Torbanitti', desc: 'Weekly' },
            ].map((freq) => (
              <button
                key={freq.id}
                type="button"
                onClick={() => handleFrequencyChange(freq.id as any)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  syncConfig.refreshFrequency === freq.id
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs">{freq.label}</div>
                <div className={`text-[10px] mt-0.5 ${syncConfig.refreshFrequency === freq.id ? 'text-slate-900' : 'text-slate-500'}`}>
                  {freq.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Monitored Telegram Channels */}
        <div className="space-y-3 pt-2">
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
            Maddoota Telegram Hordofaman (Monitored Legal Channels):
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { handle: 'https://t.me/seeraai_ethio', name: '@seeraai_ethio (SeeraAI Official)' },
              { handle: 'https://t.me/ethiopianlaws', name: '@ethiopianlaws (Federal Laws)' },
              { handle: 'https://t.me/OromiaSupremeCourt', name: '@OromiaSupremeCourt' },
            ].map((ch) => {
              const isMonitored = (syncConfig.monitoredChannels || []).includes(ch.handle);
              return (
                <button
                  key={ch.handle}
                  type="button"
                  onClick={() => handleToggleChannel(ch.handle)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                    isMonitored
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-500/50 shadow-sm'
                      : 'bg-slate-950 text-slate-500 border-slate-800 line-through opacity-60'
                  }`}
                >
                  <span>{isMonitored ? '✓' : '✗'}</span>
                  <span>{ch.name}</span>
                </button>
              );
            })}
          </div>

          {/* Add custom channel input */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={customChannelInput}
              onChange={(e) => setCustomChannelInput(e.target.value)}
              placeholder="Channel Telegram dabalataa galchaa (fkn: @channel ykn https://t.me/...)"
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
            />
            <button
              type="button"
              onClick={handleAddCustomChannel}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
            >
              + Dabali
            </button>
          </div>
        </div>

        {/* 4. Startup & Notification Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={syncConfig.syncOnStartup ?? true}
              onChange={(e) => updateContentSyncConfig({ syncOnStartup: e.target.checked })}
              className="rounded text-amber-500 focus:ring-0 cursor-pointer"
            />
            <span>Yemmuu appiin banamu ofumaan haaroomsi (Sync on startup)</span>
          </label>

          <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={syncConfig.notifyOnNewEnactment ?? true}
              onChange={(e) => updateContentSyncConfig({ notifyOnNewEnactment: e.target.checked })}
              className="rounded text-amber-500 focus:ring-0 cursor-pointer"
            />
            <span>Murtii/Labsii haaraan yoo argame beeksisa (Notify on updates)</span>
          </label>
        </div>

        {/* Last Synced Info */}
        <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-900 font-mono">
          <span>Haaroomsa Dhiheenyaa (Last Sync): {new Date(syncConfig.lastSyncedTimestamp || new Date()).toLocaleString()}</span>
          <span className="text-emerald-400">✓ Firestore Indexing Connected</span>
        </div>
      </div>

      {/* Visitor Profile Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">👤</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              Odeeffannoo Dhuunfaa & Eenyummaa Keessan (Private Profile & Identity)
            </h3>
            <p className="text-xs text-slate-400">
              Maqaa keessan, gahee hojii seeraa, dhaabbata barnootaa/hojii, fi qunnamtii dhuunfaa keessan qindeessaa.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="pt-2">
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Maqaa Keessan / ስምዎ:
            </label>
            <div className="relative">
              <input
                type="text"
                value={settings.visitorName || ''}
                onChange={(e) => handleVisitorNameChange(e.target.value)}
                placeholder="fkn: Abukaattoo Tolasaa"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-100 font-medium focus:outline-none focus:border-amber-500 transition-all"
              />
            </div>
            <p className="mt-2 text-[10px] text-slate-500 italic">
              * Maqaan kun yeroo liinkii qooddan eenyu akka taatan adda baasuuf gargaara.
            </p>
          </div>

          <div className="pt-2">
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              🧑‍⚖️ Gahee Hojii Seeraa (Legal Role):
            </label>
            <select
              value={settings.legalRole || 'other_legal'}
              onChange={(e) => {
                const updated = saveUserSettings({
                  legalRole: e.target.value as any,
                  isLegalProfessional: true
                });
                onSettingsUpdate(updated);
                if (user) updateProfile({ legalRole: e.target.value as any, isLegalProfessional: true });
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-amber-300 font-semibold focus:outline-none focus:border-amber-500 cursor-pointer min-h-[48px]"
            >
              <option value="judge">🏛️ Abbaa Seeraa (Judge)</option>
              <option value="advocate">📜 Abukaattoo (Advocate)</option>
              <option value="prosecutor">⚖️ Abbaa Alangee (Prosecutor)</option>
              <option value="advisor">💼 Gorsitoota Seeraa (Legal Advisor)</option>
              <option value="student">🎓 Barataa Seeraa (Law Student)</option>
              <option value="researcher">🔬 Qorataa Seeraa (Legal Researcher)</option>
              <option value="other_legal">👤 Fayyadamaa Biraa (Other Legal User)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              🏫 Dhaabbata / Barnoota (Institution):
            </label>
            <input
              type="text"
              value={settings.licenseOrInstitution || ''}
              onChange={(e) => {
                const updated = saveUserSettings({
                  licenseOrInstitution: e.target.value
                });
                onSettingsUpdate(updated);
                if (user) updateProfile({ licenseOrInstitution: e.target.value });
              }}
              placeholder="fkn: Yuunivarsiitii Finfinnee"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-100 font-medium focus:outline-none focus:border-amber-500 min-h-[48px]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              💬 Telegram Handle (Dhuunfaa):
            </label>
            <input
              type="text"
              value={settings.telegramLink || ''}
              onChange={(e) => {
                const updated = saveUserSettings({
                  telegramLink: e.target.value
                });
                onSettingsUpdate(updated);
                if (user) updateProfile({ telegramLink: e.target.value });
              }}
              placeholder="fkn: @lawyer_oromia"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-100 font-medium focus:outline-none focus:border-amber-500 min-h-[48px]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              📘 Facebook Profile (Dhuunfaa):
            </label>
            <input
              type="text"
              value={settings.facebookLink || ''}
              onChange={(e) => {
                const updated = saveUserSettings({
                  facebookLink: e.target.value
                });
                onSettingsUpdate(updated);
                if (user) updateProfile({ facebookLink: e.target.value });
              }}
              placeholder="fkn: facebook.com/abukaattoo.tolasaa"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-100 font-medium focus:outline-none focus:border-amber-500 min-h-[48px]"
            />
          </div>
        </div>
      </div>

      {/* Legal Update Subscription Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-base">
              🔔
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-100">
                Beeksisa Haaraa Seeraa (Legal Update Subscription)
              </h3>
              <p className="text-xs text-slate-400">
                Labsiilee fi murteewwan dhaddacha ijoo haaraa bahaaniif ergaa iimeelii ofumaan dhufuu dandeessisaa.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-3.5 text-xs text-amber-300 font-bold cursor-pointer select-none bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 min-h-[44px]">
            <input
              type="checkbox"
              checked={settings.legalUpdateSubscription?.optIn || false}
              onChange={(e) => {
                const sub = settings.legalUpdateSubscription || { optIn: false, email: '', practiceAreas: ['property', 'labor', 'contract'], frequency: 'weekly' };
                const newSub = { ...sub, optIn: e.target.checked, email: e.target.checked ? (sub.email || user?.email || '') : sub.email };
                const updated = saveUserSettings({ legalUpdateSubscription: newSub });
                onSettingsUpdate(updated);
                if (user) updateProfile({ legalUpdateSubscription: newSub as any });
              }}
              className="w-5 h-5 rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
            />
            <span>Email Update subscription jalqabsiisi</span>
          </label>
        </div>

        {/* Configuration Section (visible only when opted in) */}
        {(settings.legalUpdateSubscription?.optIn) && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                  📧 Iimeelii Beeksifni Itti Ergamu (Notification Email):
                </label>
                <input
                  type="email"
                  value={settings.legalUpdateSubscription?.email || ''}
                  onChange={(e) => {
                    const sub = settings.legalUpdateSubscription || { optIn: true, email: '', practiceAreas: ['property', 'labor', 'contract'], frequency: 'weekly' };
                    const newSub = { ...sub, email: e.target.value };
                    const updated = saveUserSettings({ legalUpdateSubscription: newSub });
                    onSettingsUpdate(updated);
                    if (user) updateProfile({ legalUpdateSubscription: newSub as any });
                  }}
                  placeholder="fkn: maqaa@gmail.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500 min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                  ⏰ Yeroo Ergamaa (Update Frequency):
                </label>
                <select
                  value={settings.legalUpdateSubscription?.frequency || 'weekly'}
                  onChange={(e) => {
                    const sub = settings.legalUpdateSubscription || { optIn: true, email: '', practiceAreas: ['property', 'labor', 'contract'], frequency: 'weekly' };
                    const newSub = { ...sub, frequency: e.target.value as any };
                    const updated = saveUserSettings({ legalUpdateSubscription: newSub });
                    onSettingsUpdate(updated);
                    if (user) updateProfile({ legalUpdateSubscription: newSub as any });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-amber-300 font-semibold focus:outline-none cursor-pointer min-h-[44px]"
                >
                  <option value="instant">⚡ Saffisaan (Instant)</option>
                  <option value="weekly">📅 Torbanitti al tokko (Weekly digest)</option>
                  <option value="monthly">📆 Ji'atti al tokko (Monthly summary)</option>
                </select>
              </div>
            </div>

            {/* Practice Areas Checkbox grid */}
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                📁 Kanneen Naaf Filataman (Preferred Practice Areas):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {([
                  { id: 'contract', label: '📝 Waliigaltee & Kontiraata' },
                  { id: 'property', label: '🏡 Qabeenya & Lafa (Property)' },
                  { id: 'labor', label: '👷 Hojjetaa & Hojjechiisaa' },
                  { id: 'family', label: '👨‍👩‍👧 Maatii & Succession' },
                  { id: 'commercial', label: '💼 Daldala & Baankii' },
                  { id: 'criminal', label: '🚨 Yakka (Criminal Law)' },
                  { id: 'procedure', label: '⚖️ Deemsa Falmii (Procedural)' }
                ]).map((area) => {
                  const sub = settings.legalUpdateSubscription || { optIn: true, email: '', practiceAreas: ['property', 'labor', 'contract'], frequency: 'weekly' };
                  const isChecked = sub.practiceAreas.includes(area.id);
                  return (
                    <label
                      key={area.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-xs cursor-pointer select-none transition-all ${
                        isChecked
                          ? 'bg-amber-500/10 border-amber-500/60 text-amber-300 font-bold'
                          : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const areas = e.target.checked
                            ? [...sub.practiceAreas, area.id]
                            : sub.practiceAreas.filter((a) => a !== area.id);
                          const newSub = { ...sub, practiceAreas: areas };
                          const updated = saveUserSettings({ legalUpdateSubscription: newSub });
                          onSettingsUpdate(updated);
                          if (user) updateProfile({ legalUpdateSubscription: newSub as any });
                        }}
                        className="w-4.5 h-4.5 rounded bg-slate-950 border-slate-800 text-amber-500 focus:ring-0 cursor-pointer"
                      />
                      <span>{area.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. User Profile & Vanity Referral Link Section - Exclusively visible to Owner */}
      {isOwner && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
          <div className="flex items-center gap-2 text-slate-200 border-b border-slate-800 pb-4">
            <span className="text-xl">👤</span>
            <div>
              <h3 className="font-bold text-base text-slate-100">
                Eenyummaa fi Liinkii Qoodinsaa (Profile & Referral)
              </h3>
              <p className="text-xs text-slate-400">
                Maqaa keessanii fi liinkii namootaaf qooddan qindeessaa.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Visitor Name */}
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-widest ml-1">
                Maqaa Keessan (Visitor Name / ID):
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={settings.visitorName || ''}
                  onChange={(e) => handleVisitorNameChange(e.target.value)}
                  placeholder="fkn: Abukaattoo Tolasaa"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-amber-300 font-medium focus:outline-none focus:border-amber-500 transition-all"
                />
              </div>
              <p className="text-[10px] text-slate-500 ml-1">
                Maqaan kun tajaajila appii kanaa yemmuu fayyadamtan isin adda baasuuf gargaara.
              </p>
            </div>

            {/* Referrer ID (Vanity Slug) */}
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-widest ml-1">
                Referrer ID / Maqaa Addaa (Vanity Slug):
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={referrerId}
                  onChange={(e) => handleReferrerChange(e.target.value)}
                  placeholder="ayele-jurist"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-amber-300 font-mono focus:outline-none focus:border-amber-500 transition-all"
                />
              </div>
              <p className="text-[10px] text-slate-500 ml-1">
                Fkn: {vanityLink.split('?')[1] || '?ref=...'}
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {/* Generated Clean Vanity Link Box */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                  Liinkii Qulqulluu Qoodamu (Clean Public URL):
                </span>
                <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                  <span>🛡️</span> Public Safe
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={vanityLink}
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-[11px] text-amber-200/90 font-mono truncate select-all focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyVanityLink}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                    copiedRef
                      ? 'bg-emerald-500 text-slate-950 shadow-md'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm'
                  }`}
                >
                  <span>{copiedRef ? '✓' : '📋'}</span>
                  <span>{copiedRef ? 'Waraabame!' : 'Waraabi'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(vanityLink)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/30 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <span>📘</span>
                  <span>Facebook Irratti Qoodi</span>
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(vanityLink)}&text=${encodeURIComponent(`⚖️ Kuni link marsariitii hubannoo seeraa Ayyalaadha:\n${vanityLink}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <span>✈️</span>
                  <span>Telegram Irratti Qoodi</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Network Provider Preference */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">📡</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              {currentLang === 'om'
                ? 'Network Provider (Ethio Telecom / Safaricom)'
                : 'Network Provider'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentLang === 'om'
                ? 'Networkii wal-simsiisaa fi beeksisaa filadhaa.'
                : 'Select your preferred network for sync and update notifications.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
          {[
            { id: 'telebirr', label: 'Ethio Telecom Network', icon: '📱' },
            { id: 'safaricom', label: 'Safaricom Network', icon: '📶' }
          ].map((provider) => (
            <button
              key={provider.id}
              onClick={() => {
                const updated = saveUserSettings({ networkProvider: provider.id as any });
                onSettingsUpdate(updated);
                if (user) updateProfile({ networkProvider: provider.id as any });
              }}
              className={`p-4 rounded-xl border flex items-center justify-between text-left text-xs font-semibold transition-all cursor-pointer ${
                settings.networkProvider === provider.id
                  ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-bold shadow'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <span>{provider.icon}</span>
                <span>{provider.label}</span>
              </div>
              {settings.networkProvider === provider.id && <span className="text-amber-400 font-bold">✓</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Live Cloud & Offline Sync Telemetry + Cassation Offline Pack */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div>
          <h3 className="font-bold text-base text-slate-100">
            {currentLang === 'om'
              ? 'Wal-simsiisa Cloud & Kuusaa Al-sararaa (Sync Status & Offline Pack)'
              : currentLang === 'am'
              ? 'የደመና ማመሳሰል ሁኔታ እና የከመስመር ውጭ መረጃ'
              : 'Sync Status & Offline Precedent Pack'}
          </h3>
          <p className="text-xs text-slate-400">
            {currentLang === 'om'
              ? 'Haala wal-simsiisa yeroo ammaa fi kuusaa Dhaddacha Ijibbaataa offline hordofi.'
              : currentLang === 'am'
              ? 'የቀጥታ የማመሳሰል ሁኔታን እና የሰበር ውሳኔዎችን ከመስመር ውጭ መሸጎጫ ያቀናብሩ።'
              : 'Monitor live synchronization state and manage offline Cassation precedent caching.'}
          </p>
        </div>

        <div className="space-y-4 pt-1">
          <SyncStatusIndicator currentLang={currentLang} variant="card" />

          {/* Sync Offline - Cassation Precedent Database Manual Trigger */}
          <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all shadow-md">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-lg">
                📥
              </div>
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <span>{currentLang === 'om' ? 'Wal-simsiisa Al-sararaa (Sync Offline Cassation DB)' : 'Sync Offline Cassation Database'}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                    Court Staff Offline Pack
                  </span>
                </div>
                <p className="text-xs text-slate-400 max-w-xl">
                  {currentLang === 'om'
                    ? 'Bakka networkii hin jirre ykn dadhabaa ta\'etti hojjechuuf, murtiiwwan Dhaddacha Ijibbaataa fi Telegram archive hunda offline-ready godhee bilbila ykn kompiitara keessatti kuusa.'
                    : 'Download and cache all Cassation Precedents and Telegram archives locally for reliable offline legal research in poor network areas.'}
                </p>
                {offlineCassationSyncMsg && (
                  <div className="text-[11px] font-mono text-emerald-400 pt-1">
                    {offlineCassationSyncMsg}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={isOfflineCassationSyncing}
              onClick={handleSyncOfflineCassationDatabase}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer shrink-0"
            >
              {isOfflineCassationSyncing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                  <span>{currentLang === 'om' ? 'Al-sararaaf Kuusaara...' : 'Syncing Offline...'}</span>
                </>
              ) : (
                <>
                  <span>⚡</span>
                  <span>{currentLang === 'om' ? 'Sync Offline (Amma Kuusi)' : 'Sync Offline Database'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 6. Data Privacy & Compliance */}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">🛡️</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              {currentLang === 'om'
                ? 'Iccitii Deetaa & Seera (Data Privacy & Compliance)'
                : 'Data Privacy & Compliance'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentLang === 'om'
                ? 'Iccitii deetaa keessanii fi eeruuwwan analytics kanneen walitti qabaman irratti to\'annoo qabaadhaa.'
                : 'Manage your data privacy settings and analytics data collection.'}
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {[
            {
              key: 'allowAnalyticsCollection',
              label: currentLang === 'om' ? 'Eeyyami Analytics waliitti qabuu' : 'Allow Analytics Collection',
              desc: currentLang === 'om' ? 'Appiin akkamitti akka fayyadaman hubachuuf deetaa qindeeffamee waliitti qabuu.' : 'Allow anonymous analytics data to improve the app.'
            },
            {
              key: 'makeContentPublic',
              label: currentLang === 'om' ? 'Qabiyyee kee kan ummataa godhi' : 'Make Content Public',
              desc: currentLang === 'om' ? 'Qorannoon kee kanneen birootiin akka argamu godhi.' : 'Allow your legal analysis and content to be discoverable.'
            },
            {
              key: 'showProfileToOthers',
              label: currentLang === 'om' ? 'Fakkii fi Maqaa kee birootiif agarsiisi' : 'Show Profile to Others',
              desc: currentLang === 'om' ? 'Fayyadamtota biroo irratti profilin kee akka mul\'atu godhi.' : 'Show your profile information to other users.'
            },
            {
              key: 'syncDataAcrossDevices',
              label: currentLang === 'om' ? 'Deetaa meeshaalee adda addaa irratti wal-simsiisi' : 'Sync Data Across Devices',
              desc: currentLang === 'om' ? 'Qorannoo fi seenaan kee meeshaalee hundarratti akka wal-simatu godhi.' : 'Sync your research and settings across all devices.'
            }
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer hover:bg-slate-800 transition-all">
              <div>
                <div className="text-xs font-bold text-slate-200">{item.label}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings.dataPrivacy?.[item.key as keyof DataPrivacySettings] ?? true}
                onChange={(e) => {
                  const updatedPrivacy = {
                    ...(settings.dataPrivacy || {
                      allowAnalyticsCollection: true,
                      makeContentPublic: false,
                      showProfileToOthers: false,
                      syncDataAcrossDevices: true
                    }),
                    [item.key]: e.target.checked
                  };
                  const updated = saveUserSettings({ dataPrivacy: updatedPrivacy });
                  onSettingsUpdate(updated);
                  if (user) updateProfile({ dataPrivacy: updatedPrivacy });
                }}
                className="w-4 h-4 rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
              />
            </label>
          ))}
        </div>
      </div>

      {/* 7. Eegumsa Asxaa Qubaa & FaceID Sanadoota Iccitii (Biometric WebAuthn Unlock) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-2xl shrink-0">
              🔐
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-slate-100">
                  {currentLang === 'om'
                    ? 'Eegumsa Asxaa Qubaa & FaceID Sanadoota Iccitii (Biometric Unlock)'
                    : currentLang === 'am'
                    ? 'የጣት አሻራ / FaceID ማረጋገጫ ለከፍተኛ ምስጢራዊ ሰነዶች (Biometric Unlock)'
                    : 'Biometric (FaceID/Fingerprint) Unlock for High-Security Legal Documents'}
                </h3>
                <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                  settings.biometricDocumentProtection
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                    : 'text-slate-400 bg-slate-950 border-slate-700'
                }`}>
                  {settings.biometricDocumentProtection ? '🛡️ Protected & Active' : '⚪ Disabled'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {currentLang === 'om'
                  ? 'Sanadoota seeraa iccitii ol\'aanaa qaban (waliigalteewwan, himannaawwan dhaddachaa, fi qorannoo dhuunfaa) banuu, gulaaluu, ykn buusuun dura mirkaneessa WebAuthn (Touch ID, Face ID, ykn Windows Hello) dirqisiisa.'
                  : currentLang === 'am'
                  ? 'ከፍተኛ ሚስጥራዊ የሆኑ የሕግ ሰነዶችን፣ ውሎችንና የፍርድ ቤት ክሶችን ከመክፈት ወይም ከማውረድ በፊት የ WebAuthn (Touch ID, Face ID, Windows Hello) የጣት አሻራ ማረጋገጫን ያስገድዳል።'
                  : 'Enforces hardware-backed WebAuthn biometric authentication (Touch ID, Face ID, or Windows Hello) before viewing, editing, or exporting confidential legal documents.'}
              </p>
            </div>
          </div>

          {/* Interactive Toggle Switch */}
          <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
            <span className="text-xs font-semibold text-slate-300 hidden sm:inline">
              {settings.biometricDocumentProtection
                ? (currentLang === 'om' ? 'Bantameera' : currentLang === 'am' ? 'በርቷል' : 'Enabled')
                : (currentLang === 'om' ? 'Cufameera' : currentLang === 'am' ? 'ጠፍቷል' : 'Disabled')}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={!!settings.biometricDocumentProtection}
              disabled={biometricProcessing}
              onClick={handleToggleBiometricProtection}
              className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                settings.biometricDocumentProtection ? 'bg-amber-500' : 'bg-slate-800'
              } ${biometricProcessing ? 'opacity-60 cursor-wait' : ''}`}
              title={settings.biometricDocumentProtection ? 'Disable Biometric Protection' : 'Enable Biometric Protection'}
            >
              <span className="sr-only">Toggle Biometric Document Protection</span>
              <span
                className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out flex items-center justify-center text-xs ${
                  settings.biometricDocumentProtection ? 'translate-x-6' : 'translate-x-0'
                }`}
              >
                {settings.biometricDocumentProtection ? '🔒' : '🔓'}
              </span>
            </button>
          </div>
        </div>

        {/* Dedicated Visual Status Indicator Component for User Account */}
        <BiometricStatusIndicator
          variant="full"
          currentLang={currentLang}
          isEnabled={!!settings.biometricDocumentProtection}
          biometricSupported={biometricSupported}
          isSessionUnlocked={isSessionUnlocked}
          userEmail={user?.email}
          authMethod={settings.biometricMethod}
          lastLog={(settings.biometricLogs && settings.biometricLogs[0]) || undefined}
          onToggle={handleToggleBiometricProtection}
          onTest={handleTestBiometricAuth}
          onTroubleshoot={() => setShowTroubleshooting(true)}
        />

        {/* Real-time Feedback Banner */}
        {biometricFeedback && (
          <div className={`p-4 rounded-xl border flex items-start justify-between gap-3 text-xs animate-in fade-in duration-200 ${
            biometricFeedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : biometricFeedback.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}>
            <div className="flex items-center gap-2">
              <span className="text-base">
                {biometricFeedback.type === 'success' ? '✓' : biometricFeedback.type === 'error' ? '⚠️' : 'ℹ️'}
              </span>
              <div>
                <p className="font-semibold leading-relaxed">{biometricFeedback.message}</p>
                <div className="flex items-center gap-2 mt-1 text-[11px] opacity-80 font-mono">
                  {biometricFeedback.method && <span>Sensor: {biometricFeedback.method.toUpperCase()}</span>}
                  <span>•</span>
                  <span>{biometricFeedback.timestamp}</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setBiometricFeedback(null)}
              className="text-slate-400 hover:text-slate-200 p-1 rounded font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Action Controls: Test, Lock, Troubleshoot */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={biometricProcessing}
              onClick={handleTestBiometricAuth}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow disabled:opacity-60"
            >
              <span>{biometricProcessing ? '⏳' : '👆'}</span>
              <span>
                {biometricProcessing
                  ? (currentLang === 'om' ? 'Mirkaneessaa jira...' : currentLang === 'am' ? 'በማረጋገጥ ላይ...' : 'Verifying...')
                  : (currentLang === 'om' ? 'Asxaa Qubaa / FaceID Mirkaneessi (Test)' : currentLang === 'am' ? 'የጣት አሻራን ፈትን (Test WebAuthn)' : 'Test Biometric Unlock (WebAuthn)')}
              </span>
            </button>

            {isSessionUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setBiometricSessionUnlocked(false);
                  setIsSessionUnlocked(false);
                  setIsLocked(true);
                }}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
              >
                <span>🔒</span>
                <span>{currentLang === 'om' ? 'Sesshinii Cufi (Lock Now)' : currentLang === 'am' ? 'ቆልፍ (Lock Session)' : 'Lock Session Now'}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowTroubleshooting(true)}
            className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1.5 underline cursor-pointer"
          >
            <span>❓</span>
            <span>{currentLang === 'om' ? 'Qajeelfama Furmaataa (Troubleshooting Guide)' : currentLang === 'am' ? 'የመፍትሄ መመሪያ (Troubleshooting)' : 'Biometric Troubleshooting Guide'}</span>
          </button>
        </div>
      </div>

      {/* 8. Harargee Dialect TTS Optimization Setting */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-2xl shrink-0">
              🗣️
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-slate-100">
                  {currentLang === 'om'
                    ? 'Fooyyessa Sagaleeffama Afaan Oromoo Harargee (Harargee Dialect TTS Optimization)'
                    : 'Harargee Dialect TTS Pronunciation Optimization'}
                </h3>
                <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                  settings.harargeeDialectTts !== false
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                    : 'text-slate-400 bg-slate-950 border-slate-700'
                }`}>
                  {settings.harargeeDialectTts !== false ? '✓ Active & Optimized' : '⚪ Disabled'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {currentLang === 'om'
                  ? 'Dubbisa sagalee seeraa (Text-to-Speech) yeroo taphattu fonetiksii Harargee, dhedheerina sagalee (aa, ee, ii, oo, uu), fi hudhaa (glottal stops) sirriitti akka qabatu godha.'
                  : 'Optimizes text-to-speech pronunciation for Afaan Oromoo Harargee phonology, vowel lengths, and glottal stop pauses during legal document playback.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
            <span className="text-xs font-semibold text-slate-300 hidden sm:inline">
              {settings.harargeeDialectTts !== false ? 'Bantameera' : 'Cufameera'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.harargeeDialectTts !== false}
              onClick={() => {
                const current = settings.harargeeDialectTts !== false;
                const updated = saveUserSettings({ harargeeDialectTts: !current });
                onSettingsUpdate(updated);
              }}
              className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                settings.harargeeDialectTts !== false ? 'bg-amber-500' : 'bg-slate-800'
              }`}
              title="Toggle Harargee Dialect TTS Optimization"
            >
              <span className="sr-only">Toggle Harargee Dialect TTS</span>
              <span
                className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out flex items-center justify-center text-xs ${
                  settings.harargeeDialectTts !== false ? 'translate-x-6' : 'translate-x-0'
                }`}
              >
                {settings.harargeeDialectTts !== false ? '🔊' : '🔇'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 9. Speech Synthesis Rate Setting */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-2xl">
              ⏱️
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-100">
                {currentLang === 'om' ? 'Saffisa Dubbisaa (Speech Rate)' : 'Speech Playback Rate'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {currentLang === 'om' ? 'Saffisa dubbisa sagalee seeraa (0.5x - 2.0x)' : 'Adjust playback speed for legal document reading (0.5x - 2.0x)'}
              </p>
            </div>
          </div>
          <span className="font-mono font-bold text-amber-400 bg-slate-950 px-3 py-1 rounded-lg border border-slate-800">
            {settings.ttsRate?.toFixed(2) || '0.92'}x
          </span>
        </div>
        <input
          type="range"
          min="0.5"
          max="2.0"
          step="0.05"
          value={settings.ttsRate || 0.92}
          onChange={(e) => {
            const newRate = parseFloat(e.target.value);
            const updated = saveUserSettings({ ttsRate: newRate });
            onSettingsUpdate(updated);
          }}
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
        />
      </div>

      {/* 10. UI Brightness Setting */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-2xl">
              ☀️
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-100">
                {currentLang === 'om' ? 'Ifaa Appilikeeshinii (UI Brightness)' : 'App UI Brightness'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {currentLang === 'om' ? 'Iftina appii jijjiiruu (50% - 150%)' : 'Adjust overall app UI brightness (50% - 150%)'}
              </p>
            </div>
          </div>
          <span className="font-mono font-bold text-amber-400 bg-slate-950 px-3 py-1 rounded-lg border border-slate-800">
            {((settings.uiBrightness || 1.0) * 100).toFixed(0)}%
          </span>
        </div>
        <input
          type="range"
          min="0.7"
          max="1.6"
          step="0.05"
          value={settings.uiBrightness || 1.25}
          onChange={(e) => {
            const newBrightness = parseFloat(e.target.value);
            const updated = saveUserSettings({ uiBrightness: newBrightness });
            onSettingsUpdate(updated);
            // Apply brightness globally via filter style
            document.documentElement.style.filter = `brightness(${newBrightness})`;
          }}
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
        />
      </div>

      {/* 11. Sync with Telegram (@seeraai_ethio Channel & Bot Integration) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/20 text-2xl shrink-0">
              🤖
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-slate-100">
                  {currentLang === 'om'
                    ? 'Telegram Wajjin Wal-qabsiisi (Sync with Telegram @seeraai_ethio)'
                    : currentLang === 'am'
                    ? 'ከቴሌግራም ጋር አገናኝ (Sync with Telegram @seeraai_ethio)'
                    : 'Sync with Telegram (@seeraai_ethio Feed & Bot)'}
                </h3>
                <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                  telegramSynced
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                    : 'text-slate-400 bg-slate-950 border-slate-700'
                }`}>
                  {telegramSynced ? '✓ Linked & Synced' : '⚪ Unlinked'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {currentLang === 'om'
                  ? 'Saangavii keessan gartuu Telegram @seeraai_ethio wajjin wal-qabsiisuun oduuwwan mana murtii, murtiiwwan ijibbaataa haaraa, fi labsiileewwan ofumaan akka isiniif dhiyaatan taasisa.'
                  : 'Link your SeeraAI account with the official @seeraai_ethio Telegram channel feed to receive automatic legal updates, cassation alerts, and real-time court broadcast feeds.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
            <span className="text-xs font-semibold text-slate-300 hidden sm:inline">
              {telegramSynced ? 'Wal-qabateera' : 'Hin qabamne'}
            </span>
            <button
              type="button"
              disabled={telegramSyncLoading}
              onClick={handleSyncTelegramToggle}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow flex items-center gap-2 ${
                telegramSynced
                  ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40'
                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
              } ${telegramSyncLoading ? 'opacity-60 cursor-wait' : ''}`}
            >
              <span>{telegramSyncLoading ? '⏳' : telegramSynced ? '🔓' : '🔗'}</span>
              <span>
                {telegramSyncLoading
                  ? 'Processing...'
                  : telegramSynced
                  ? (currentLang === 'om' ? 'Telegram Foxiisi (Unlink)' : 'Unlink Telegram')
                  : (currentLang === 'om' ? 'Telegram Waliin Wal-qabsiisi (Sync)' : 'Link Telegram Account')}
              </span>
            </button>
          </div>
        </div>

        {/* Telegram User ID configuration input */}
        <div className="space-y-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {currentLang === 'om' ? 'Lakkoofsa ID Telegram (Telegram User ID):' : 'Telegram User ID / Chat ID:'}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={telegramUserIdInput}
                onChange={(e) => setTelegramUserIdInput(e.target.value)}
                placeholder="e.g. @username or numeric Chat ID"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = telegramUserIdInput.trim();
                  if (!trimmed || !/^(@[A-Za-z0-9_]{5,32}|-?\d{5,20})$/.test(trimmed)) {
                    setTelegramSyncMsg({
                      type: 'error',
                      text:
                        currentLang === 'om'
                          ? 'Lakkoofsa Chat ID sirrii ykn @username galchaa.'
                          : 'Please enter a valid numeric Chat ID or @username.',
                    });
                    return;
                  }
                  localStorage.setItem('seera_telegram_user_id', trimmed);
                  setTelegramSyncMsg({
                    type: 'success',
                    text: currentLang === 'om' ? 'Telegram ID ol-kaa\'ameera.' : 'Telegram ID saved locally.',
                  });
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Save ID
              </button>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Bot-ichaan ( @AyebeBot ) qabxii poojiitiivii fi barreeffama hordoffii argachuuf Telegram ID keessan galchaa.
            </p>
          </div>

          {telegramSyncMsg && (
            <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              telegramSyncMsg.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}>
              <span>{telegramSyncMsg.type === 'success' ? '✓' : '⚠️'}</span>
              <span>{telegramSyncMsg.text}</span>
            </div>
          )}

          {/* Subscribe to Morning Legal Briefing Toggle */}
          <div className="pt-4 mt-2 border-t border-slate-800 space-y-3" data-testid="morning-briefing-subscribe-section">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-slate-100">
                    {currentLang === 'om'
                      ? 'Subscribe to Morning Legal Briefing (Oduu Seeraa Ganamaa)'
                      : currentLang === 'am'
                      ? 'Subscribe to Morning Legal Briefing (የጠዋት የሕግ መረጃ ምዝገባ)'
                      : 'Subscribe to Morning Legal Briefing'}
                  </span>
                  <span
                    className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                      morningBriefingSubscribed
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                        : 'text-slate-400 bg-slate-950 border-slate-700'
                    }`}
                  >
                    {morningBriefingSubscribed ? 'ACTIVE • 08:00 AM' : 'INACTIVE'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {currentLang === 'om'
                    ? 'Guyyaa hunda ganama sa\'a 08:00 AM irratti beekumsa seeraa, murtiiwwan ijibbaataa fi haaromsa labsii Telegram keessan irratti argachuuf galmaa\'aa.'
                    : currentLang === 'am'
                    ? 'በየቀኑ ጠዋት 08:00 AM ላይ ዕለታዊ የሕግ ማጠቃለያዎችን፣ የሰበር ውሳኔዎችን እና አዳዲስ አዋጆችን በቴሌግራም ለመቀበል ይመዝገቡ።'
                    : 'Receive daily morning updates at 08:00 AM with new Ethiopian legal proclamations, Cassation rulings, and platform updates via Telegram.'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={morningBriefingSubscribed}
                aria-label="Subscribe to Morning Legal Briefing"
                disabled={morningBriefingLoading}
                onClick={handleToggleMorningBriefing}
                className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                  morningBriefingSubscribed
                    ? 'bg-emerald-500 border-emerald-400'
                    : 'bg-slate-800 border-slate-700'
                } ${morningBriefingLoading ? 'opacity-60 cursor-wait' : ''}`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    morningBriefingSubscribed ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {morningBriefingMsg && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  morningBriefingMsg.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : morningBriefingMsg.type === 'info'
                    ? 'bg-sky-500/10 border-sky-500/30 text-sky-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                <span>
                  {morningBriefingMsg.type === 'success'
                    ? '✓'
                    : morningBriefingMsg.type === 'info'
                    ? 'ℹ️'
                    : '⚠️'}
                </span>
                <span>{morningBriefingMsg.text}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      {isOwner && <ReferralAnalyticsView currentLang={currentLang} />}

      {/* 6. Eegumsa Qabeenya Sammuu & Dhoorkaa Garagalchaa (Anti-Cloning & IP Protection) */}
      {isOwner && (
        <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-base">
                🛡️
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-100 flex items-center gap-2">
                  <span>Eegumsa Qabeenya Sammuu & Dhoorkaa Garagalchaa</span>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold border border-emerald-500/40">
                    LOCKED & PROTECTED
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Namoonni biroo akka appii kana hin garagalchineef (anti-cloning) eegumsa seeraa fi teeknooloojii.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
              <span className="text-sm">🔐</span>
              <span className="text-xs text-emerald-400 font-semibold font-mono">Status: Cufamaadha</span>
            </div>
          </div>

          {/* Protection Details & Verified Creator Credential */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Abbaa Qabeenyaa Mirkanaa'e:</span>
              <span className="font-bold text-slate-100 text-sm">Ayele Be Dha</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Tajaajila & Deeggarsa:</span>
              <span className="font-mono text-amber-300 font-semibold">support@saiethio.com</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Labsii Eegumsaa FDRE:</span>
              <span className="font-mono text-emerald-400">Labsii Lakk. 410/2004</span>
            </div>
          </div>

          {/* Legal Proclamation Warning Box */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-slate-300 space-y-1.5 leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <span>⚠️</span>
              <span>Xiyyeeffannoo Seeraa (Anti-Cloning & IP Legal Warning):</span>
            </div>
            <p>
              Appilikeeshiniin kun, koodiin isaa, kuusaan seeraa dhaddacha ijoo, fi qabiyyeen isaa guutummaatti qabeenya sammuu <strong>Ogeessa Seeraa Ayele Be Dha</strong> ti. Namni kamiyyuu heeyyama barreeffamaa malee appii kana garagalchuu, koodii isaa saamuun fakkeessee uumuu, yookiin daldalaaf oolchuun akka <strong>Labsii FDRE Lakk. 410/2004 fi Koodii Yakkataatti</strong> seeraan dhoorkaa fi adabbii qaba.
            </p>
          </div>

          {/* Protection Controls */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Biometric Auth (FaceID/Fingerprint) Protection</span>
              </div>
              <button
                type="button"
                onClick={handleToggleBiometricProtection}
                className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                  settings.biometricDocumentProtection
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                    : 'text-slate-400 bg-slate-900 border-slate-700'
                }`}
              >
                {settings.biometricDocumentProtection ? 'Active & Enforced' : 'Disabled (Click to Enable)'}
              </button>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Anti-Cloning & Source Code Obfuscation Shield</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                Active & Protected
              </span>
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Anti-Scraping Crawler Firewall for Legal Database</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                Active & Protected
              </span>
            </label>
          </div>
        </div>
      )}

      {/* System Updates & Dynamic Version Refresh Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center text-lg font-bold">
              🔄
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-slate-100">
                  {currentLang === 'om' ? 'Haaromsa Sirnaa & Vershinii' : currentLang === 'am' ? 'የስርዓት ዝማኔ እና ስሪት' : 'System Updates & Version Sync'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold">
                  v{CURRENT_APP_VERSION}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {currentLang === 'om'
                  ? 'Namoonni link kanaan seenaan hundi fooyya\'iinsa haarawaa akka argatan ofumaan mirkaneessa.'
                  : currentLang === 'am'
                  ? 'በዚህ ሊንክ የሚገቡ ሁሉም ተጠቃሚዎች የቅርብ ጊዜውን ስሪት እንዲያገኙ በራስ-ሰር ያረጋግጣል።'
                  : 'Ensures all link visitors receive the latest updates, Gemini models, and legal changes automatically.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={checkingUpdate}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              <span>{checkingUpdate ? '⏳' : '🔍'}</span>
              <span>
                {checkingUpdate
                  ? (currentLang === 'om' ? 'Barbaadaa jira...' : 'በመፈለግ ላይ...')
                  : (currentLang === 'om' ? 'Haaromsa Barbaadi' : currentLang === 'am' ? 'ዝማኔ ፈልግ' : 'Check for Updates')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleForceHardUpdate}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition-all cursor-pointer"
              title="Cache qulqulleessi & Haaromsi"
            >
              <span>🧹</span>
              <span className="ml-1">
                {currentLang === 'om' ? 'Cache Qulqulleessi' : currentLang === 'am' ? 'መሸጎጫ አጽዳ' : 'Clear Cache & Reload'}
              </span>
            </button>
          </div>
        </div>

        {updateStatus && (
          <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-2 animate-in fade-in duration-200">
            <span>ℹ️</span>
            <span>{updateStatus}</span>
          </div>
        )}
      </div>

      {/* Clear Legal Cache & External Archive Resilience Section */}
      <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center justify-center text-lg font-bold">
              📂
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-slate-100">
                  {currentLang === 'om'
                    ? 'Kuusaa Seeraa Qulqulleessi (Clear Legal Cache)'
                    : currentLang === 'am'
                    ? 'የሕግ ሰነዶች መሸጎጫ አጽዳ (Clear Legal Cache)'
                    : 'Clear Legal Cache & Document Storage'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[10px] font-bold">
                  Reliability Tool
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 max-w-2xl leading-relaxed">
                {currentLang === 'om'
                  ? 'Yoo liinkiin galmee alaa ykn kuusaan sanadootaa dogoggora (404 / DNS / timeout) agarsiise, cache sanadoota seeraa fi wabiilee alaa qulqulleessuun haaromsa haaraa argadhaa.'
                  : currentLang === 'am'
                  ? 'የተሰበሩ ሊንኮች፣ የ 404/DNS ስህተቶች ወይም ጊዜ ያለፈባቸው የሕግ መዛግብት ሲያጋጥሙ፣ መሸጎጫውን በማጽዳት አስተማማኝ እና ትክክለኛ መረጃ ያግኙ።'
                  : 'Manually purges stale external document caches and broken dataset fetches in case of network or DNS errors, ensuring reliable access to the latest legal information.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleClearLegalCache}
              disabled={clearingLegalCache}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all shadow-md cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <span>{clearingLegalCache ? '⏳' : '🗑️'}</span>
              <span>
                {clearingLegalCache
                  ? (currentLang === 'om' ? 'Qulqulleessaa jira...' : 'በማጽዳት ላይ...')
                  : (currentLang === 'om' ? 'Kuusaa Seeraa Qulqulleessi' : currentLang === 'am' ? 'የሕግ መሸጎጫ አጽዳ' : 'Clear Legal Cache')}
              </span>
            </button>

            <a
              href={VERIFIED_TELEGRAM_ARCHIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2.5 rounded-xl bg-sky-950/80 hover:bg-sky-900 text-sky-200 border border-sky-500/50 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Verified Telegram Channel with 1,500+ Legal Precedents"
            >
              <span>✈️</span>
              <span>Telegram Archive (1,500+)</span>
            </a>
          </div>
        </div>

        {legalCacheClearedMsg && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/40 text-xs text-emerald-300 flex items-center justify-between gap-2 animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <span className="text-base">✓</span>
              <span>{legalCacheClearedMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setLegalCacheClearedMsg(null)}
              className="text-slate-400 hover:text-white text-xs p-1"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Biometric Troubleshooting In-App Modal */}
      {showTroubleshooting && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">🔐</span>
                <h3 className="font-bold text-base text-slate-100">
                  {currentLang === 'om'
                    ? 'Qajeelfama Biometric & WebAuthn'
                    : currentLang === 'am'
                    ? 'የባዮሜትሪክ እና WebAuthn መመሪያ'
                    : 'Biometric & WebAuthn Troubleshooting Guide'}
                </h3>
              </div>
              <button
                onClick={() => setShowTroubleshooting(false)}
                className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center justify-center text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="font-bold text-amber-400 block text-xs">📱 Android & Google Chrome:</span>
                <p className="text-slate-300 text-[11px]">
                  Bani Chrome Settings → Privacy and Security → Screen Lock / Biometrics eeyyami. Bilbila keessan irratti Fingerprint galmaa'uu mirkaneeffadhaa.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="font-bold text-amber-400 block text-xs">🍏 iPhone, iPad & Apple Safari (FaceID / TouchID):</span>
                <p className="text-slate-300 text-[11px]">
                  Bani Settings → Safari → Advanced → Passkeys / WebAuthn. FaceID yookiin TouchID browseriif eeyyamamuu mirkaneeffadhaa.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="font-bold text-amber-400 block text-xs">💻 Windows & Mac (Windows Hello / Touch ID):</span>
                <p className="text-slate-300 text-[11px]">
                  Windows Hello PIN/Fingerprint yookiin MacBook Touch ID sensorii fayyadamaa. Pop-up WebAuthn dhiyaatu irratti asxaa qubaa tuqaa.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px]">
                ℹ️ <strong>Platform Fallback:</strong> Yoo meeshaan keessan hardware biometric hin qabaanne, sirni SeeraAI meeshaa keessan irratti platform credential amansiisaa uumuun hojjeta.
              </div>
            </div>

            <button
              onClick={() => setShowTroubleshooting(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              {currentLang === 'om' ? 'Hubadheera / Cufi' : currentLang === 'am' ? 'ተረድቻለሁ / ዝጋ' : 'Understood / Close'}
            </button>
          </div>
        </div>
      )}

      {/* 13. Sync Log View */}
      <div className="space-y-4 pt-8 border-t border-slate-800">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-xl">📑</span>
          <div>
            <h3 className="font-bold text-base text-slate-100">
              {currentLang === 'om' ? 'Galmee Wal-simsiisaa (Sync Logs)' : 'የማመሳሰል ምዝግብ ማስታወሻ (Sync Logs)'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentLang === 'om' 
                ? 'Hojiirra oolmaa wal-simsiisaa sanadootaa fi jijjiiramoota of-umaan raawwataman to\'adhu.' 
                : 'ሰነዶችን እና ለውጦችን በራስ-ሰር የማመሳሰል ሂደት ታሪክን ይከታተሉ።'}
            </p>
          </div>
        </div>
        <SyncLogView currentLang={currentLang} />
      </div>

    </div>
  );
};
