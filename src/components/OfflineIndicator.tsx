import React from 'react';
import { WifiOff } from 'lucide-react';
import { Language } from '../i18n/translations';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  currentLang?: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ currentLang = 'om' }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  const message =
    currentLang === 'am'
      ? 'ከመስመር ውጭ — የተቀመጠ መረጃ እየተጠቀሙ ነው።'
      : currentLang === 'en'
      ? 'Offline Mode — Using cached data.'
      : 'Haala Offline — Kuusaa naannoo irraa hojjechaa jira.';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg border border-amber-300/60"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
};
