import React from 'react';
import { Language, translations } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import { CourtWorkView } from './CourtWorkView';
import { CourtAIDashboardView } from './CourtAIDashboardView';
import { JudicialExpertToolsView } from './JudicialExpertToolsView';
import { CourtScheduleView } from './CourtScheduleView';
import { safeLazy } from '../utils/lazy';
const CassationLibraryView = safeLazy(() => import('./CassationLibraryView'), 'CassationLibraryView');
const UunkaaMurtiiView = safeLazy(() => import('./UunkaaMurtiiView'), 'UunkaaMurtiiView');
import { RestrictedAccessView } from '../components/RestrictedAccessView';
import { CourtTranscriptD3Chart } from '../components/CourtTranscriptD3Chart';
import { LitigationLifecycleWorkflowManager } from '../components/LitigationLifecycleWorkflowManager';
import { getActiveCourtSession, getLocalInstitutions, isCourtAccessAuthorized, loginAsCourtAdmin, loginAsCourtUser } from '../services/courtInstitutionService';
import { isOwnerAccount } from '../services/ownerAuth';
import { getStoredOwnerKey } from '../services/referralTracking';
import { Landmark, Lock, ShieldCheck, UserCheck, Key, Mail, User, ShieldAlert, ArrowRight, Gavel, Calendar, FileText, Scale, Building2, Search, Workflow } from 'lucide-react';

import { DynamicCourtHeader } from '../components/DynamicCourtHeader';
import { CourtTenantBrandingModal } from '../components/CourtTenantBrandingModal';
import { CourtDomainLauncherBar } from '../components/CourtDomainLauncherBar';
import { CourtFolderGateway } from '../components/CourtFolderGateway';
import { CourtFolderExplorer } from '../components/CourtFolderExplorer';
import { CourtFolderUserGuide } from '../components/CourtFolderUserGuide';
import { CourtModulesView } from './CourtModulesView';

interface CourtPersonnelFolderViewProps {
  currentLang: Language;
  initialLevel?: 'first' | 'high' | 'cassation';
}

type CourtFolderTab = 'court_ai_dashboard' | 'court_modules' | 'overview' | 'folders_explorer' | 'uunkaa_murtii' | 'folder_user_guide' | 'litigation_workflow' | 'judge_work' | 'first_instance' | 'high_court' | 'cassation' | 'calendar' | 'research';

export const CourtPersonnelFolderView: React.FC<CourtPersonnelFolderViewProps> = ({
  currentLang,
  initialLevel,
}) => {
  const t = translations[currentLang];
  const { user, profile } = useAuth();

  const activeSession = getActiveCourtSession();
  const allInstitutions = getLocalInstitutions();
  const currentInst = allInstitutions.find((i: any) => i.id === activeSession?.institutionId) || allInstitutions[0];

  const [showBrandingModal, setShowBrandingModal] = React.useState(false);

  const isOwner = isOwnerAccount(
    user?.email || (profile as any)?.email,
    profile?.visitorName || profile?.appUsername,
    getStoredOwnerKey()
  );

  const firestoreRole = profile?.role;
  const hasCourtPersonnelRole = 
    isOwner ||
    firestoreRole === 'court_personnel' ||
    firestoreRole === 'judge' ||
    firestoreRole === 'registrar' ||
    firestoreRole === 'prosecutor' ||
    firestoreRole === 'admin';

  const [isAuthorized, setIsAuthorized] = React.useState<boolean>(() => {
    return Boolean(hasCourtPersonnelRole || isCourtAccessAuthorized());
  });

  const [activeFolderTab, setActiveFolderTab] = React.useState<CourtFolderTab>(() => {
    if (initialLevel === 'first') return 'first_instance';
    if (initialLevel === 'high') return 'high_court';
    if (initialLevel === 'cassation') return 'cassation';
    return 'court_ai_dashboard';
  });

  const [usernameOrEmail, setUsernameOrEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [isVerifying, setIsVerifying] = React.useState(false);

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!usernameOrEmail.trim() || !password.trim()) {
      setAuthError(
        currentLang === 'om'
          ? 'Maaloo Username/Email fi Passcode guutaa.'
          : 'እባክዎ የተጠቃሚ ስም/ኢሜይል እና የይለፍ ቃል ያስገቡ።'
      );
      return;
    }

    setIsVerifying(true);
    try {
      // Practice / Official Court Email check (gurbicha.@court.oromia.et or similar)
      const isGurbichaEmail = usernameOrEmail.toLowerCase().includes('gurbicha.@court.oromia.et') || 
                             usernameOrEmail.toLowerCase() === 'gurbicha@court.oromia.et' ||
                             usernameOrEmail.toLowerCase() === 'gurbicha@gmail.com';
      
      if (isGurbichaEmail && (password === 'GURBICHA-2026' || password === '2026' || password === 'admin123')) {
        const { setActiveCourtSession } = await import('../services/courtInstitutionService');
        setActiveCourtSession({
          type: 'judge_or_staff',
          institutionId: 'inst_gurbicha_woreda_first',
          courtName: 'Mana Murtii Aanaa Gurbicha',
          courtLevel: 'first_instance',
          user: {
            id: 'gurbicha_officer_' + Date.now(),
            fullName: 'Ogeessa Mana Murtii Aanaa Gurbicha',
            emailOrUsername: usernameOrEmail,
            role: 'registrar',
            bench: 'Waajjira Galmee & Abbaa Seeraa',
          },
          sessionStartedAt: new Date().toISOString(),
        });
        localStorage.setItem('seera_court_access_authorized', 'true');
        setIsAuthorized(true);
        setIsVerifying(false);
        return;
      }

      // Try admin login first if email contains admin or password matches admin
      const adminRes = await loginAsCourtAdmin(usernameOrEmail, password);
      if (adminRes.success) {
        localStorage.setItem('seera_court_access_authorized', 'true');
        setIsAuthorized(true);
        setIsVerifying(false);
        return;
      }

      // Try institutional court user login
      const userRes = await loginAsCourtUser(usernameOrEmail, password);
      if (userRes.success) {
        localStorage.setItem('seera_court_access_authorized', 'true');
        setIsAuthorized(true);
        setIsVerifying(false);
        return;
      }

      setAuthError(userRes.message || (currentLang === 'om' ? 'Ragaan Hojjataa Mana Murtii galchitan sirrii miti. Hayyama ogeessa mana murtii (Registrar/Judge) dhiyeessaa.' : 'ያስገቡት የፍርድ ቤት ሰራተኛ መረጃ ትክክል አይደለም። የፍርድ ቤት አባል መሆንዎን ያረጋግጡ።'));
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication error');
    } finally {
      setIsVerifying(false);
    }
  };

  // If authorized, render the complete Court Personnel Folder containing all modules
  if (isAuthorized) {
    return (
      <div className="space-y-6 animate-folder-fade-in">
        {/* Court Folder Management Gateway (Integrated Branding & Navigation) */}
        <CourtFolderGateway 
          currentLang={currentLang}
          onNavigate={(tab) => {
            if (tab === 'branding_settings') setShowBrandingModal(true);
            else setActiveFolderTab(tab as any);
          }}
        />

        {/* Internal Navigation Tabs for all Court Personnel Sub-modules */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar bg-slate-900/90 border border-slate-800 p-2 rounded-2xl shadow-lg">
          {[
            { id: 'court_ai_dashboard' as CourtFolderTab, label: currentLang === 'om' ? '🏛️ Dashboordii Mana Murtii (Court-AI)' : currentLang === 'am' ? '🏛️ የፍርድ ቤት ዳሽቦርድ (Court-AI)' : '🏛️ Court AI Dashboard', emoji: '⚖️' },
            { id: 'overview' as CourtFolderTab, label: currentLang === 'om' ? '📊 Waliigala & Moduloota (6)' : currentLang === 'am' ? '📊 ማጠቃለያ & ሞጁሎች' : '📊 Overview & Modules (6)', emoji: '🏛️' },
            { id: 'litigation_workflow' as CourtFolderTab, label: currentLang === 'om' ? '⚖️ Galmee, Mormii & Waamicha' : 'የክስ አቀባበል እና መጥሪያ', emoji: '⚖️' },
            { id: 'folders_explorer' as CourtFolderTab, label: currentLang === 'om' ? '📂 Fooldara & Sanadoota' : 'ማህደሮች እና ሰነዶች', emoji: '📂' },
            { id: 'uunkaa_murtii' as CourtFolderTab, label: currentLang === 'om' ? '📁 Uunkaa Murtii' : '📁 Uunkaa Murtii', emoji: '⚖️' },
            { id: 'judge_work' as CourtFolderTab, label: currentLang === 'om' ? '⚖️ Hojii Abbaa Seeraa' : 'የዳኛ ሥራ', emoji: '⚖️' },
            { id: 'first_instance' as CourtFolderTab, label: currentLang === 'om' ? '🏛️ Sadarkaa Jalqabaa' : 'የመጀመሪያ ደረጃ', emoji: '🏛️' },
            { id: 'high_court' as CourtFolderTab, label: currentLang === 'om' ? '🏢 Mana Murtii Olaanaa' : 'ከፍተኛ ፍርድ ቤት', emoji: '🏢' },
            { id: 'cassation' as CourtFolderTab, label: currentLang === 'om' ? '⚖️ Dhaddacha Ijibbaataa' : 'የሰበር ችሎት', emoji: '⚖️' },
            { id: 'calendar' as CourtFolderTab, label: currentLang === 'om' ? '📅 Kalandara Beellamaa' : 'የቀጠሮ ካላንደር', emoji: '📅' },
            { id: 'research' as any, label: currentLang === 'om' ? '🔍 Qorannoo Seeraa' : 'የሕግ ምርምር', emoji: '🔍' },
            { id: 'folder_user_guide' as CourtFolderTab, label: currentLang === 'om' ? '📖 Qajeelfama Fooldaraa' : currentLang === 'am' ? '📖 የማህደር መመሪያ' : '📖 Folder Guide', emoji: '📖' },
            { id: 'court_modules' as CourtFolderTab, label: currentLang === 'om' ? '🏛️ Moduloota Mana Murtii' : currentLang === 'am' ? '🏛️ የፍርድ ቤት ሞጁሎች' : '🏛️ Court Modules', emoji: '🏛️' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveFolderTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 relative ${
                activeFolderTab === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow-md scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>{tab.emoji}</span>
              <span>{tab.label}</span>
              {tab.id === 'calendar' && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              )}
            </button>
          ))}
        </div>

        {/* Sub-module Content Rendering with Dynamic Fade-In Transition */}
        <div key={activeFolderTab} className="animate-folder-fade-in">
          {activeFolderTab === 'court_ai_dashboard' && (
            <div className="animate-in fade-in duration-200">
              <CourtAIDashboardView 
                currentLang={currentLang} 
                onSelectModule={(modKey) => {
                  if (modKey === 'control') setActiveFolderTab('overview');
                  else if (modKey === 'litigation_workflow') setActiveFolderTab('litigation_workflow');
                  else if (modKey === 'folders_explorer') setActiveFolderTab('folders_explorer');
                  else if (modKey === 'security_auth') setShowBrandingModal(true);
                  else if (modKey === 'cases_analysis') setActiveFolderTab('court_ai_dashboard');
                  else if (modKey === 'meeting') {
                    window.dispatchEvent(new CustomEvent('seera_navigate_tab', { detail: { tab: 'meeting' } }));
                  } else {
                    setActiveFolderTab(modKey as any);
                  }
                }}
              />
            </div>
          )}
          {activeFolderTab === 'court_modules' && (
            <div className="animate-in fade-in duration-200">
              <CourtModulesView 
                currentLang={currentLang} 
                onNavigate={(moduleTab) => {
                  if (moduleTab === 'control') setActiveFolderTab('overview');
                  else if (moduleTab === 'courtWork') setActiveFolderTab('litigation_workflow');
                  else if (moduleTab === 'library') setActiveFolderTab('folders_explorer');
                  else if (moduleTab === 'settings') setShowBrandingModal(true);
                  else if (moduleTab === 'analyticsFeedback') setActiveFolderTab('overview');
                  else if (moduleTab === 'meeting') {
                    window.dispatchEvent(new CustomEvent('seera_navigate_tab', { detail: { tab: 'meeting' } }));
                  } else {
                    window.dispatchEvent(new CustomEvent('seera_navigate_tab', { detail: { tab: moduleTab } }));
                  }
                }} 
              />
            </div>
          )}

          {activeFolderTab === 'overview' && (
            <div className="space-y-6">
              {/* 6 Modules Navigation Strip inside Court Overview */}
              <div className="bg-slate-900/90 border border-amber-500/30 rounded-3xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🏛️</span>
                    <div>
                      <h3 className="font-bold text-white text-sm sm:text-base font-serif-legal">
                        {currentLang === 'om' ? 'Moduloota Mana Murtii (6)' : currentLang === 'am' ? 'የፍርድ ቤት ሞጁሎች (6)' : 'Court Work Modules (6)'}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {currentLang === 'om' ? 'Bulchiinsa irraa hanga Walqunnamtiitti (Admin & Setting ➔ Communication)' : 'Administration & Setting ➔ Communication'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveFolderTab('court_modules')}
                    className="text-xs px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold border border-amber-500/30 cursor-pointer transition-all"
                  >
                    {currentLang === 'om' ? 'Moduloota Hunda Ilaali ➔' : 'View All 6 Modules ➔'}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {[
                    { id: 'control', label: '1. Admin & Setting', icon: '🏢', action: () => setActiveFolderTab('overview') },
                    { id: 'courtWork', label: '2. Case Mgmt (Core)', icon: '⚖️', action: () => setActiveFolderTab('litigation_workflow') },
                    { id: 'library', label: '3. DMS & Evidence', icon: '📂', action: () => setActiveFolderTab('folders_explorer') },
                    { id: 'settings', label: '4. Security & Auth', icon: '🛡️', action: () => setShowBrandingModal(true) },
                    { id: 'analyticsFeedback', label: '5. Analysis & Report', icon: '📊', action: () => setActiveFolderTab('overview') },
                    { id: 'meeting', label: '6. Communication', icon: '💬', action: () => window.dispatchEvent(new CustomEvent('seera_navigate_tab', { detail: { tab: 'meeting' } })) },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={item.action}
                      className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-400/50 hover:bg-slate-850 text-left transition-all cursor-pointer flex flex-col justify-between group"
                    >
                      <span className="text-xl mb-1.5 group-hover:scale-110 transition-transform">{item.icon}</span>
                      <span className="text-xs font-semibold text-slate-200 group-hover:text-amber-300 truncate">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <CourtTranscriptD3Chart currentLang={currentLang} />
              <CourtFolderExplorer 
                currentLang={currentLang}
                institutionName={currentInst?.customCourtName || currentInst?.name || activeSession?.courtName}
                institutionId={currentInst?.id || activeSession?.institutionId}
                currentUser={activeSession?.user ? { uid: activeSession.user.id, fullName: activeSession.user.fullName, role: activeSession.user.role } : undefined}
              />
              <CourtWorkView currentLang={currentLang} initialLevel={initialLevel} />
            </div>
          )}

          {activeFolderTab === 'folders_explorer' && (
            <div>
              <CourtFolderExplorer 
                currentLang={currentLang}
                institutionName={currentInst?.customCourtName || currentInst?.name || activeSession?.courtName}
                institutionId={currentInst?.id || activeSession?.institutionId}
                currentUser={activeSession?.user ? { uid: activeSession.user.id, fullName: activeSession.user.fullName, role: activeSession.user.role } : undefined}
              />
            </div>
          )}

        {activeFolderTab === 'uunkaa_murtii' && (
          <div className="animate-in fade-in duration-200">
            <React.Suspense fallback={<div className="p-8 text-center text-xs text-amber-300 font-mono animate-pulse">Loading Uunkaa Murtii...</div>}>
              <UunkaaMurtiiView currentLang={currentLang} />
            </React.Suspense>
          </div>
        )}

        {activeFolderTab === 'folder_user_guide' && (
          <div className="animate-in fade-in duration-200">
            <CourtFolderUserGuide currentLang={currentLang} />
          </div>
        )}

        {activeFolderTab === 'litigation_workflow' && (
          <div className="animate-in fade-in duration-200">
            <LitigationLifecycleWorkflowManager currentLang={currentLang} />
          </div>
        )}

        {activeFolderTab === 'judge_work' && (
          <div className="animate-in fade-in duration-200">
            <JudicialExpertToolsView currentLang={currentLang} />
          </div>
        )}

        {activeFolderTab === 'first_instance' && (
          <div className="animate-in fade-in duration-200">
            <CourtWorkView currentLang={currentLang} initialLevel="first" />
          </div>
        )}

        {activeFolderTab === 'high_court' && (
          <div className="animate-in fade-in duration-200">
            <CourtWorkView currentLang={currentLang} initialLevel="high" />
          </div>
        )}

        {activeFolderTab === 'cassation' && (
          <div className="animate-in fade-in duration-200">
            <React.Suspense fallback={<div className="p-8 text-center text-xs text-amber-300 font-mono animate-pulse">Loading Cassation Library...</div>}>
              <CassationLibraryView currentLang={currentLang} />
            </React.Suspense>
          </div>
        )}

        {activeFolderTab === 'calendar' && (
          <div className="animate-in fade-in duration-200">
            <CourtScheduleView currentLang={currentLang} />
          </div>
        )}

          {(activeFolderTab as any) === 'research' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-xl">
                <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                  <Search className="w-5 h-5 text-amber-500" />
                  Staff Research Assistant
                </h3>
                <React.Suspense fallback={<div className="p-8 text-center text-xs text-amber-300 font-mono animate-pulse">Loading Staff Research Assistant...</div>}>
                  <CassationLibraryView currentLang={currentLang} />
                </React.Suspense>
              </div>
            </div>
          )}
        </div>

        {/* Branding & Logo Customization Modal for Super-Admin / Court Authority */}
        {showBrandingModal && currentInst && (
          <CourtTenantBrandingModal
            currentLang={currentLang}
            institution={currentInst}
            onClose={() => setShowBrandingModal(false)}
            onUpdated={() => {
              window.dispatchEvent(new CustomEvent('seera_court_session_changed', { detail: getActiveCourtSession() }));
            }}
          />
        )}
      </div>
    );
  }

  // Non-authorized: Render Restricted Access view & Staff Login prompt
  return (
    <div className="space-y-6">
      <RestrictedAccessView
        currentLang={currentLang}
        onNavigateHome={() => window.location.assign('/?tab=home')}
      />

      <div className="max-w-xl mx-auto p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
        <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-2">
          <Key className="w-4 h-4" />
          <span>Mirkaneessa Hojjataa Mana Murtii (Court Personnel Authentication)</span>
        </h3>

        <form onSubmit={handleStaffLogin} className="space-y-4">
          {authError && (
            <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-400 font-medium">Username ykn Email Hojjataa:</label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                value={usernameOrEmail}
                onChange={e => setUsernameOrEmail(e.target.value)}
                placeholder="e.g. court.personnel@seeraai.et"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-400 font-medium">Passcode / Jecha Iccitii:</label>
            <div className="relative">
              <Key className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all disabled:opacity-50"
          >
            {isVerifying ? (
              <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <UserCheck className="w-4 h-4" />
                <span>Mana Murtii Seeni (Authorize Access)</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Login for Mana Murtii Aanaa Gurbicha Personnel */}
        <div className="pt-4 border-t border-slate-800 space-y-2">
          <div className="text-[11px] font-bold text-amber-300 font-mono flex items-center gap-1.5">
            <span>🏛️</span>
            <span>Fakkeenya Mana Murtii Aanaa Gurbicha (1-Click Quick Login):</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { name: 'Super Admin: Gurbicha D.', email: 'gurbicha.d@court.oromia.et', role: 'Admin' },
              { name: 'Abbaa Seeraa: Gurbicha Ab.', email: 'gurbicha.ab@court.oromia.et', role: 'Judge' },
              { name: 'Qindeessaa KTAS: Gurbicha K.', email: 'gurbicha.ktas@court.oromia.et', role: 'KTAS' },
              { name: 'Ofiisara Seeraa: Gurbicha Ofi.', email: 'gurbicha.ofi@court.oromia.et', role: 'Registrar' }
            ].map(staff => (
              <button
                key={staff.email}
                type="button"
                onClick={async () => {
                  setUsernameOrEmail(staff.email);
                  setPassword('GURBICHA-2026');
                  import('../services/courtInstitutionService').then(({ setActiveCourtSession }) => {
                    setActiveCourtSession({
                      type: 'judge_or_staff',
                      institutionId: 'inst_gurbicha_woreda_first',
                      courtName: 'Mana Murtii Aanaa Gurbicha',
                      courtLevel: 'first_instance',
                      user: {
                        id: 'gurbicha_' + staff.role.toLowerCase(),
                        fullName: staff.name,
                        emailOrUsername: staff.email,
                        role: staff.role === 'Judge' ? 'judge' : 'registrar',
                        bench: staff.role === 'KTAS' ? 'Qindeessaa KTAS' : 'Dhaddacha Waliigalaa',
                      },
                      sessionStartedAt: new Date().toISOString(),
                    });
                    setIsAuthorized(true);
                  });
                }}
                className="p-2.5 rounded-xl bg-slate-950 hover:bg-amber-500/15 border border-slate-800 hover:border-amber-500/40 text-left transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-white group-hover:text-amber-300 truncate">
                  {staff.name}
                </div>
                <div className="text-[10px] text-slate-400 font-mono truncate">
                  {staff.email} • <span className="text-amber-400">{staff.role}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default CourtPersonnelFolderView;
