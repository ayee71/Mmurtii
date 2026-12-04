import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Sparkles,
  Copy,
  Check,
  Send,
  ShieldCheck,
  RefreshCw,
  X,
  Layers,
  Database,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import {
  runSeeraAIWorkflow,
  getSeeraAIWorkflowStatus,
  sendWorkflowSummaryToTelegram,
  SeeraAIWorkflowEngineStatus,
} from '../services/seeraAiWorkflowClient';
import { AiOutputLanguageSelector } from './AiOutputLanguageSelector';
import { AiOutputLanguage } from '../shared/aiOutputLanguage';
import { getStoredAiOutputLanguage } from '../services/storage';

interface ChatGPTLegalCollaboratorModalProps {
  currentLang: Language;
  documentTitle?: string;
  documentText?: string;
  onClose: () => void;
}

export const ChatGPTLegalCollaboratorModal: React.FC<ChatGPTLegalCollaboratorModalProps> = ({
  currentLang,
  documentTitle = 'Sanada Seeraa / Legal Document',
  documentText = '',
  onClose,
}) => {
  const isOm = currentLang === 'om';

  const [customPrompt, setCustomPrompt] = useState<string>(
    isOm
      ? `Akka ogeessa seeraa Itoophiyaa fi Oromiyaatti, sanada/galmee seeraa koo qorachuun keeyyattoota labsii, mirgoota qaamolee, fi hanqinaalee seeraa adda baasi.`
      : `As an expert in Ethiopian Federal and Oromia law, perform an exhaustive legal analysis of this court document.`
  );

  const [engineMode, setEngineMode] = useState<'dual' | 'openai' | 'gemini'>('gemini');
  const userPickedModeRef = useRef(false);
  const [chatGptResponse, setChatGptResponse] = useState<string>('');
  const [geminiResponse, setGeminiResponse] = useState<string>('');
  const [synthesisResponse, setSynthesisResponse] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'collaborate' | 'compare' | 'workflow'>('collaborate');
  const [loading, setLoading] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [saveToFirebase, setSaveToFirebase] = useState(true);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [telegramChatId, setTelegramChatId] = useState('');
  const [telegramNotice, setTelegramNotice] = useState<string | null>(null);
  const [sendingTelegram, setSendingTelegram] = useState(false);
  const [engineStatus, setEngineStatus] = useState<SeeraAIWorkflowEngineStatus | null>(null);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [outputLanguage, setOutputLanguage] = useState<AiOutputLanguage>(() => getStoredAiOutputLanguage());
  const [outputSelectionMode, setOutputSelectionMode] = useState<'single' | 'all_3'>(() => {
    try {
      return localStorage.getItem('seera_ai_output_selection_mode') === 'all_3' ? 'all_3' : 'single';
    } catch {
      return 'single';
    }
  });

  const isOpenAiReady = Boolean(
    engineStatus?.openaiAvailable &&
      engineStatus?.openaiLiveVerified &&
      !engineStatus?.openaiBillingBlocked
  );

  const refreshOpenAiStatus = async (forceRefresh = false) => {
    setRefreshingStatus(true);
    try {
      const s = await getSeeraAIWorkflowStatus({ live: true, refresh: forceRefresh, lang: currentLang });
      setEngineStatus(s);
      const ready = Boolean(s.openaiAvailable && s.openaiLiveVerified && !s.openaiBillingBlocked);
      if (!ready) {
        setEngineMode('gemini');
      } else if (!userPickedModeRef.current) {
        setEngineMode('dual');
      }
    } catch {
      setEngineMode('gemini');
    } finally {
      setRefreshingStatus(false);
    }
  };

  useEffect(() => {
    void refreshOpenAiStatus(false);
  }, [currentLang]);

  const isErrorNotice = (txt: string) =>
    txt.startsWith('[OpenAI Notice]:') || txt.startsWith('[Gemini Notice]:');

  const runDualAnalysis = async () => {
    setLoading(true);
    setSaveNotice(null);
    setTelegramNotice(null);
    const effectiveMode: 'dual' | 'openai' | 'gemini' = isOpenAiReady ? engineMode : 'gemini';
    if (!isOpenAiReady && engineMode !== 'gemini') {
      setEngineMode('gemini');
    }
    try {
      const wf = await runSeeraAIWorkflow({
        prompt: customPrompt,
        context: `DOCUMENT (${documentTitle}):\n${documentText.slice(0, 12000)}`,
        mode: effectiveMode,
        ...(outputSelectionMode === 'all_3'
          ? { outputLanguages: 'all' as const }
          : { outputLanguage, outputLanguages: [outputLanguage] }),
        saveToFirebase,
      });

      if (wf.providers) setEngineStatus(wf.providers);

      setChatGptResponse(
        wf.openaiResponse ||
          (effectiveMode === 'gemini'
            ? ''
            : isOm
              ? 'Deebiin OpenAI hin argamne.'
              : 'No OpenAI response returned.')
      );
      setGeminiResponse(wf.geminiResponse || '');
      setSynthesisResponse(wf.synthesis || '');

      if (wf.savedToFirebase && wf.analysisId) {
        setSaveNotice(
          isOm
            ? `Firebase (seeraai_analyses) irratti olkaa'ameera (#${wf.analysisId})`
            : `Saved to Firebase (#${wf.analysisId})`
        );
      } else if (wf.firebaseNotice) {
        setSaveNotice(wf.firebaseNotice);
      }
    } catch (e: any) {
      console.warn('SEERAAI Legal Collaboration notice:', e?.message || e);
      getSeeraAIWorkflowStatus({ live: false, lang: currentLang }).then(setEngineStatus).catch(() => {});
      const errMsg = e?.message || (isOm ? 'Tajaajilli AI yeroof hin argamu.' : 'Service unavailable');
      if (effectiveMode === 'gemini') {
        setChatGptResponse('');
        setGeminiResponse(`[Gemini Notice]: ${errMsg}`);
      } else {
        setChatGptResponse(`[OpenAI Notice]: ${errMsg}`);
        setGeminiResponse('');
      }
      setSynthesisResponse('');
    } finally {
      setLoading(false);
    }
  };

  const fullExportPrompt = `You are a Senior Legal Advocate & Ethiopian Statutory Expert. Analyze the following court case document and provide a structured legal opinion citing relevant Proclamations and Cassation Precedents:

DOCUMENT TITLE: ${documentTitle}
${documentText ? `DOCUMENT CONTENT:\n${documentText}` : ''}

USER SPECIFIC QUERY:
${customPrompt}`;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(fullExportPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const getBestDispatchableResult = () => {
    if (synthesisResponse && !isErrorNotice(synthesisResponse)) return synthesisResponse;
    if (geminiResponse && !isErrorNotice(geminiResponse)) return geminiResponse;
    if (chatGptResponse && !isErrorNotice(chatGptResponse)) return chatGptResponse;
    return '';
  };

  const handleCopyResponse = () => {
    const content = getBestDispatchableResult() || chatGptResponse || geminiResponse;
    navigator.clipboard.writeText(content);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleDispatchTelegram = async () => {
    if (!telegramChatId.trim()) return;
    const text = getBestDispatchableResult();
    if (!text) {
      setTelegramNotice(
        isOm
          ? 'Xiinxalli mirkanaa\'e ergamu hin jiru.'
          : 'No valid legal analysis is available to send.'
      );
      return;
    }
    setSendingTelegram(true);
    setTelegramNotice(null);
    try {
      await sendWorkflowSummaryToTelegram(telegramChatId.trim(), text);
      setTelegramNotice(isOm ? 'Telegram irratti milkaa\'inaan ergameera!' : 'Dispatched to Telegram!');
    } catch (err: any) {
      setTelegramNotice(err?.message || 'Telegram erguun hin milkoofne.');
    } finally {
      setSendingTelegram(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">

        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-xl shadow-inner">
              ⚖️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider font-mono">
                  ChatGPT + Gemini 4 Hydrogen
                </span>
                <span className="text-xs text-slate-400 font-mono">SEERAAI Dual Workflow</span>
              </div>
              <h3 className="text-lg font-bold text-white font-serif-legal">
                {isOm ? 'Qorannoo Seeraa Dual-AI (Gemini + ChatGPT)' : 'Dual-Model Legal Analysis & Collaboration'}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('collaborate')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'collaborate'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>{isOm ? 'Xiinxala Dual-AI' : 'Dual Analysis'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'compare'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{isOm ? 'Wal-Bira Qabuu (Gemini vs ChatGPT)' : 'Gemini vs ChatGPT Comparison'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('workflow')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'workflow'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>{isOm ? 'Firebase & Telegram' : 'Firebase & Telegram'}</span>
          </button>
        </div>

        {/* Tab 1: Dual Collaboration */}
        {activeTab === 'collaborate' && (
          <div className="space-y-4">
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>{isOm ? 'Gaaffii ykn Ibsa Qorannoo Seeraa Galchaa:' : 'Enter Specific Legal Query / Focus Area:'}</span>
              </label>

              <AiOutputLanguageSelector
                currentLang={currentLang}
                value={outputLanguage}
                onChange={setOutputLanguage}
                allowAllThree={true}
                outputSelectionMode={outputSelectionMode}
                onOutputSelectionChange={(sel) => {
                  setOutputLanguage(sel.primaryLang);
                  setOutputSelectionMode(sel.mode);
                  try {
                    localStorage.setItem('seera_ai_output_selection_mode', sel.mode);
                  } catch {}
                }}
                variant="compact"
              />

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'dual', label: isOm ? 'Dual AI (Gemini + ChatGPT)' : 'Dual AI (Gemini + ChatGPT)', requiresOpenAi: true },
                    { id: 'openai', label: 'ChatGPT Only (OpenAI)', requiresOpenAi: true },
                    { id: 'gemini', label: 'Gemini 4 Only', requiresOpenAi: false },
                  ] as const
                ).map((opt) => {
                  const disabled = opt.requiresOpenAi && !isOpenAiReady;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      title={
                        disabled
                          ? engineStatus?.openaiStatusNote ||
                            (isOm
                              ? 'OpenAI (ChatGPT) yeroof hin argamu; Gemini 4 fayyadamaa.'
                              : 'OpenAI is unavailable; using Gemini 4.')
                          : undefined
                      }
                      onClick={() => {
                        if (disabled) return;
                        userPickedModeRef.current = true;
                        setEngineMode(opt.id);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                        disabled
                          ? 'bg-slate-900/50 border-slate-800/60 text-slate-600 cursor-not-allowed opacity-60'
                          : engineMode === opt.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 cursor-pointer'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Enter query for Dual AI legal evaluation..."
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500 min-h-[70px]"
              />

              <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={runDualAnalysis}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    {loading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Bot className="w-4 h-4" />
                    )}
                    <span>
                      {loading
                        ? isOm ? 'Xiinxalaa Jira...' : 'Analyzing...'
                        : engineMode === 'openai' && isOpenAiReady
                          ? isOm ? 'ChatGPT Qofaan Qoradhu' : 'Run ChatGPT Only'
                          : engineMode === 'gemini' || !isOpenAiReady
                            ? isOm ? 'Gemini 4 Qofaan Qoradhu' : 'Run Gemini 4 Only'
                            : isOm ? 'Dual AI (Gemini + ChatGPT) n Qoradhu' : 'Run Dual AI Analysis'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                    <span>{copiedPrompt ? 'Copied Prompt!' : 'Copy Prompt'}</span>
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveToFirebase}
                    onChange={(e) => setSaveToFirebase(e.target.checked)}
                    className="accent-emerald-500 rounded"
                  />
                  <span>{isOm ? 'Firebase irratti olkaa\'i' : 'Save to Firebase'}</span>
                </label>
              </div>
            </div>

            {engineStatus && !isOpenAiReady && (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-3 flex-wrap">
                <div className="space-y-0.5 flex-1 min-w-[200px]">
                  <div className="font-semibold text-amber-300">
                    {engineStatus.openaiAvailable
                      ? isOm
                        ? `ChatGPT Secret (${engineStatus.openaiEnvVar || 'OPENAI_API_KEY'}) argameera — garuu hojiif qophii miti:`
                        : `ChatGPT Secret (${engineStatus.openaiEnvVar || 'OPENAI_API_KEY'}) detected — paused:`
                      : isOm
                        ? 'OPENAI_API_KEY ykn CHATGPT_API_KEY Settings > Secrets keessatti hin argamne.'
                        : 'OPENAI_API_KEY / CHATGPT_API_KEY is not detected on the server.'}
                  </div>
                  {engineStatus.openaiStatusNote && (
                    <div className="text-amber-100/90">{engineStatus.openaiStatusNote}</div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={refreshingStatus}
                  onClick={() => refreshOpenAiStatus(true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshingStatus ? 'animate-spin' : ''}`} />
                  <span>{isOm ? 'Irra Deebi\'i Mirkaneessi' : 'Refresh Status'}</span>
                </button>
              </div>
            )}

            {saveNotice && (
              <div className="text-xs px-4 py-2 rounded-xl bg-emerald-950/50 border border-emerald-700/40 text-emerald-300">
                ✓ {saveNotice}
              </div>
            )}

            {(synthesisResponse || chatGptResponse || geminiResponse) && (
              <div className="bg-slate-950 p-4 rounded-2xl border border-emerald-500/30 space-y-3 animate-in slide-in-from-bottom-2 duration-200">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 font-mono">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>
                      {synthesisResponse
                        ? 'SEERAAI Unified Synthesis'
                        : geminiResponse && !isErrorNotice(geminiResponse)
                          ? 'Google Gemini 4 Hydrogen Result:'
                          : `ChatGPT (OpenAI ${engineStatus?.openaiModel || 'gpt-4o'}) Result:`}
                    </span>
                  </span>

                  {(getBestDispatchableResult() || (!isErrorNotice(chatGptResponse) && chatGptResponse)) && (
                    <button
                      type="button"
                      onClick={handleCopyResponse}
                      className="text-xs text-slate-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedText ? 'Copied!' : 'Copy Analysis'}</span>
                    </button>
                  )}
                </div>

                {chatGptResponse && isErrorNotice(chatGptResponse) && (
                  <div className="px-3 py-2 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs">
                    {chatGptResponse}
                  </div>
                )}

                {geminiResponse && isErrorNotice(geminiResponse) && (
                  <div className="px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs">
                    {geminiResponse}
                  </div>
                )}

                {(getBestDispatchableResult() || (geminiResponse && !isErrorNotice(geminiResponse))) && (
                  <div className="text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-wrap max-h-[320px] overflow-y-auto pr-1">
                    {getBestDispatchableResult() || geminiResponse}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Gemini vs ChatGPT Dual-Model Side-by-Side Comparison */}
        {activeTab === 'compare' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-950 p-4 rounded-2xl border border-amber-500/30 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-amber-400 font-mono flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Google Gemini 4 Hydrogen</span>
                </span>
              </div>
              {geminiResponse && isErrorNotice(geminiResponse) ? (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs leading-relaxed">
                  {geminiResponse}
                </div>
              ) : (
                <div className="text-xs text-slate-300 whitespace-pre-wrap max-h-[320px] overflow-y-auto leading-relaxed">
                  {geminiResponse || (isOm ? 'Xiinxala Gemini agarsiisuuf "Dual AI n Qoradhu" tuqaa.' : 'Run analysis to display Gemini engine evaluation.')}
                </div>
              )}
            </div>

            <div className="bg-slate-950 p-4 rounded-2xl border border-emerald-500/30 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-emerald-400" />
                  <span>ChatGPT (OpenAI {engineStatus?.openaiModel || 'gpt-4o'}) Engine</span>
                </span>
              </div>
              {chatGptResponse && isErrorNotice(chatGptResponse) ? (
                <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs leading-relaxed">
                  {chatGptResponse}
                </div>
              ) : (
                <div className="text-xs text-slate-300 whitespace-pre-wrap max-h-[320px] overflow-y-auto leading-relaxed">
                  {chatGptResponse || (isOm ? 'Xiinxala ChatGPT agarsiisuuf "Dual AI n Qoradhu" tuqaa.' : 'Run analysis to display ChatGPT engine evaluation.')}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Server Engine Status & Telegram Dispatch */}
        {activeTab === 'workflow' && (
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-400" />
                  <span>Server Engine Status &amp; Telegram Dispatch</span>
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  {isOm
                    ? 'Haala tajaajila AI fi Telegram server irratti jiru.'
                    : 'Live server availability for AI and Telegram engines.'}
                </p>
              </div>
              <button
                type="button"
                disabled={refreshingStatus}
                onClick={() => refreshOpenAiStatus(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingStatus ? 'animate-spin' : ''}`} />
                <span>{isOm ? 'Haaromsi (Live Check)' : 'Refresh Live Status'}</span>
              </button>
            </div>

            {engineStatus && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-300">Gemini ({engineStatus.geminiModel})</span>
                    <span className={engineStatus.geminiAvailable ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                      {engineStatus.geminiAvailable ? 'Ready' : 'Not Set'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-slate-300 truncate">OpenAI ({engineStatus.openaiModel})</div>
                      {engineStatus.openaiAvailable && engineStatus.openaiEnvVar && (
                        <div className="text-[10px] font-mono text-slate-500 truncate">
                          Secret: {engineStatus.openaiEnvVar}
                        </div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 ${
                        !engineStatus.openaiAvailable
                          ? 'text-amber-400'
                          : engineStatus.openaiBillingBlocked
                            ? 'text-rose-400 font-bold'
                            : engineStatus.openaiLiveVerified
                              ? 'text-emerald-400 font-bold'
                              : 'text-amber-300 font-bold'
                      }`}
                    >
                      {!engineStatus.openaiAvailable
                        ? 'Not Set'
                        : engineStatus.openaiBillingBlocked
                          ? 'Key Saved • No Credits (429)'
                          : engineStatus.openaiLiveVerified
                            ? 'Live Ready'
                            : engineStatus.openaiStatusNote
                              ? 'Key Saved • Issue'
                              : 'Key Set'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-300">Telegram Bot</span>
                    <span className={engineStatus.telegramAvailable ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                      {engineStatus.telegramAvailable ? 'Ready' : 'Optional'}
                    </span>
                  </div>
                </div>
                {!isOpenAiReady && engineStatus.openaiStatusNote && (
                  <div className="px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs">
                    {engineStatus.openaiStatusNote}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="text-xs font-bold text-slate-300 block">
                {isOm ? 'Cuunfaa gara Telegram Chat ID Ergi:' : 'Send Analysis Summary to Telegram Chat ID:'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder="123456789 or @channel_handle"
                  className="flex-1 px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-sky-300 font-mono focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  disabled={sendingTelegram || !telegramChatId.trim() || !getBestDispatchableResult()}
                  onClick={handleDispatchTelegram}
                  className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingTelegram ? 'Sending...' : 'Send'}</span>
                </button>
              </div>
              {telegramNotice && (
                <p className="text-xs text-sky-300 pt-1">{telegramNotice}</p>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer transition-all"
          >
            {isOm ? 'Cufi' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
