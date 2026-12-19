import React, { useState, useMemo } from 'react';
import { Language } from '../i18n/translations';
import { getAllUnifiedCassationCases, UnifiedCassationCase, formatCassationCitation } from '../services/unifiedCassationService';
import { ALL_CASSATION_VOLUMES } from '../data/cassationPrecedents';
import { 
  Scale, 
  BookOpen, 
  Search, 
  Filter, 
  Copy, 
  Check, 
  Download, 
  ShieldCheck, 
  FileText, 
  ChevronRight, 
  ArrowLeft, 
  Layers, 
  AlertCircle, 
  Sparkles,
  Database,
  ExternalLink,
  UploadCloud,
  CheckCircle2,
  Clock,
  X
} from 'lucide-react';

interface KuusaaMurtiiwwanIjibbaataa28Props {
  currentLang: Language;
  onSendToExplain?: (query: string) => void;
  onOpenAdminImporter?: () => void;
}

export const KuusaaMurtiiwwanIjibbaataa28: React.FC<KuusaaMurtiiwwanIjibbaataa28Props> = ({
  currentLang,
  onSendToExplain,
  onOpenAdminImporter,
}) => {
  const [selectedVolumeNum, setSelectedVolumeNum] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedCaseModal, setSelectedCaseModal] = useState<UnifiedCassationCase | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Pagination state for volume detail list
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const allCases = useMemo(() => getAllUnifiedCassationCases(), []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Compute stats per volume (1 to 28)
  const volumeStats = useMemo(() => {
    const map = new Map<number, { count: number; cases: UnifiedCassationCase[]; hasPdf: boolean; status: string }>();
    
    for (const vol of ALL_CASSATION_VOLUMES) {
      const casesInVol = allCases.filter(c => c.volume === vol);
      let status = 'PDF hin fe\'amne';
      let hasPdf = false;
      if (casesInVol.length > 0) {
        hasPdf = true;
        status = casesInVol.length >= 10 ? 'Guutuu (Complete)' : 'Gartokkee (Partial)';
      }
      map.set(vol, {
        count: casesInVol.length,
        cases: casesInVol,
        hasPdf,
        status,
      });
    }
    return map;
  }, [allCases]);

  // Filter cases when a specific volume is selected
  const currentVolumeCases = useMemo(() => {
    if (selectedVolumeNum === null) return [];
    let items = allCases.filter(c => c.volume === selectedVolumeNum);

    if (categoryFilter !== 'all') {
      items = items.filter(c => c.category === categoryFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      items = items.filter(c => 
        c.fileNumber.toLowerCase().includes(q) ||
        c.parties.om.toLowerCase().includes(q) ||
        c.parties.am.toLowerCase().includes(q) ||
        c.parties.en.toLowerCase().includes(q) ||
        c.legalIssue.om.toLowerCase().includes(q) ||
        c.legalIssue.am.toLowerCase().includes(q) ||
        c.bindingPrinciple.om.toLowerCase().includes(q) ||
        c.statutoryProvisions.some(sp => sp.toLowerCase().includes(q))
      );
    }

    return items;
  }, [allCases, selectedVolumeNum, categoryFilter, searchQuery]);

  const paginatedCases = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return currentVolumeCases.slice(start, start + pageSize);
  }, [currentVolumeCases, currentPage]);

  const totalPages = Math.ceil(currentVolumeCases.length / pageSize) || 1;

  const handleCopyCitation = (c: UnifiedCassationCase, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const citation = formatCassationCitation(c, currentLang);
    navigator.clipboard.writeText(citation).then(() => {
      setCopiedId(c.id);
      showToast(`Galmee Lakk. ${c.fileNumber} waraabbameera! 📋`);
      setTimeout(() => setCopiedId(null), 2000);
    }).catch(() => {
      showToast('Waraabuu hin dandeenye.');
    });
  };

  const handleDownloadTxt = (c: UnifiedCassationCase) => {
    const content = formatCassationCitation(c, currentLang);
    const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Murtii_Ijibbaataa_Galmee_${c.fileNumber}_Jildii_${c.volume}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Faayilli Galmee ${c.fileNumber} buufameera! 📥`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 px-5 py-3 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xs shadow-2xl flex items-center gap-2 animate-in slide-in-from-top-3 border border-amber-300">
          <span>⚖️</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold uppercase tracking-wider">
              <Scale className="w-3.5 h-3.5" />
              <span>Kuusaa Murtiiwwan Dhaddacha Ijibbaataa • Jildii 1–28</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {currentLang === 'om'
                ? 'Kuusaa Murtiiwwan Dhaddacha Ijibbaataa MMWF (Jildii 1–28)'
                : currentLang === 'en'
                ? 'Federal Supreme Court Cassation Decisions Master Archive (Vol. 1–28)'
                : 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት ውሳኔዎች ዋና መዝገብ (ቅጽ 1–28)'}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
              {currentLang === 'om'
                ? 'Mana Murtii Waliigalaa Federaalaa Dhaddacha Ijibbaataa jildiiwwan 1 hanga 28tti jiran guutuu isaanii qorachuuf, murtiiwwan madda PDF irraa mirkanaa\'an ilaaluuf, fi qajeeltoo dirqisiisaa argachuuf qindaa\'e.'
                : 'Federal Supreme Court Cassation Division Volumes 1 through 28 organized for verified research, full text viewing, and binding legal ratios.'}
            </p>
          </div>

          {onOpenAdminImporter && (
            <button
              type="button"
              onClick={onOpenAdminImporter}
              className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all flex items-center gap-2 shadow-lg cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Admin PDF Import & OCR Indexing</span>
            </button>
          )}
        </div>
      </div>

      {/* Breadcrumb / Navigation State */}
      {selectedVolumeNum !== null ? (
        <div className="space-y-6">
          {/* Volume Detail Header Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedVolumeNum(null);
                  setSearchQuery('');
                  setCategoryFilter('all');
                }}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 hover:border-amber-500 transition-colors cursor-pointer"
                title="Back to Volumes Grid"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <span className="text-xs font-mono text-amber-400 uppercase font-bold tracking-wider">Jildii {selectedVolumeNum}ffaa</span>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  Murtiiwwan Jildii {selectedVolumeNum} (Volume {selectedVolumeNum} Decisions)
                </h2>
              </div>
            </div>

            {/* Volume Stats & Search Input */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 sm:w-72">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Lakk. Galmee, Maqaa, ykn Seera..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 pl-9 font-mono"
                />
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-amber-300 font-mono focus:outline-none focus:border-amber-500"
              >
                <option value="all">Mata Duree Hunda (All Categories)</option>
                <option value="labor">Hojjetaa (Labour)</option>
                <option value="property">Lafa & Qabeenya (Property)</option>
                <option value="contract">Waliigaltee (Contracts)</option>
                <option value="procedure">SDFHH (Civil Procedure)</option>
                <option value="family">Maatii (Family)</option>
                <option value="commercial">Daldala (Commercial)</option>
                <option value="criminal">Yakka (Criminal)</option>
                <option value="administrative">Bulchiinsa (Administrative)</option>
              </select>
            </div>
          </div>

          {/* Decisions List Table / Cards */}
          {currentVolumeCases.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center space-y-4">
              <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center mx-auto text-amber-400">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white">Jildii kanaaf murtiiwwan hin argamne</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Murtiiwwan jildii kanaaf PDF dhugaa ykn madda mirkanaa'e ammaaf hin fe'amne. Faayilli PDF yeroo dhiyaatu sirna hordoffii kana irratti ni mul'ata.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedVolumeNum(null);
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 text-amber-300 text-xs font-bold hover:bg-slate-700"
              >
                Gara Jildiiwwan Hundaatti Deebi'i
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-2">
                <span>Waliigala Murtii Mirkanaa'ee: <strong className="text-amber-400">{currentVolumeCases.length}</strong></span>
                <span>Fuula {currentPage} / {totalPages}</span>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {paginatedCases.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCaseModal(c)}
                    className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-2xl p-5 shadow-xl transition-all cursor-pointer group space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono font-bold text-xs">
                          Galmee Lakk. {c.fileNumber}
                        </span>
                        <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-mono text-[11px]">
                          {c.volumeLabel}
                        </span>
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px]">
                          ✓ Mirkanaa'e
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => handleCopyCitation(c, e)}
                          className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500 text-slate-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5 text-amber-400" />
                          <span>Cite</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadTxt(c);
                          }}
                          className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500 text-slate-300 hover:text-white transition-colors"
                          title="Download TXT"
                        >
                          <Download className="w-4 h-4 text-amber-400" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono text-slate-300">
                      <div>
                        <span className="text-slate-500 mr-1">Falmitoota:</span>
                        <strong className="text-white">{c.parties.om}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 mr-1">Guyyaa:</span>
                        <span>{c.decisionDate}</span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 space-y-1">
                      <div className="font-bold text-amber-300/90">Qajeeltoo Dirqisiisaa Seeraa:</div>
                      <p className="line-clamp-2 leading-relaxed">{c.bindingPrinciple.om}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500">Tumaalee:</span>
                        <span className="text-amber-400/90">{c.statutoryProvisions.join('; ')}</span>
                      </div>
                      <div className="flex items-center gap-1 text-amber-400 group-hover:translate-x-1 transition-transform">
                        <span>Murtii Guutuu Dubbisi</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 text-xs font-bold"
                  >
                    Fuula Dura (Prev)
                  </button>
                  <span className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 text-xs font-mono font-bold">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 text-xs font-bold"
                  >
                    Fuula Itti Aanu (Next)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Volumes 1-28 Grid View */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Jildiiwwan Dhaddacha Ijibbaataa (Volumes 1–28)</h2>
                <p className="text-xs text-slate-400">Jildii tokko filachuudhaan murtiiwwan isaa hunda tarreeffamaa keessaa argadhaa.</p>
              </div>
            </div>

            <div className="text-xs font-mono text-amber-400 bg-slate-950 px-4 py-2 rounded-xl border border-slate-800">
              Waliigala Jildii: <strong className="text-white">28</strong> | Waliigala Murtii: <strong className="text-white">{allCases.length}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {ALL_CASSATION_VOLUMES.map((volNum) => {
              const stat = volumeStats.get(volNum) || { count: 0, cases: [], hasPdf: false, status: 'PDF hin fe\'amne' };
              const isComplete = stat.hasPdf;

              return (
                <div
                  key={volNum}
                  onClick={() => {
                    setSelectedVolumeNum(volNum);
                    setCurrentPage(1);
                  }}
                  className={`bg-slate-900 border rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between group hover:-translate-y-1 ${
                    isComplete 
                      ? 'border-amber-500/40 hover:border-amber-400 bg-gradient-to-br from-slate-900 to-amber-950/20' 
                      : 'border-slate-800 hover:border-slate-700 opacity-85'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono font-black text-xs">
                        Jildii {volNum}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        isComplete ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {stat.status}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
                        Volume {volNum} Cassation
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 font-mono">
                        {stat.count > 0 ? `${stat.count} Murtii Mirkanaa'e` : 'PDF hin fe\'amne'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-500">{isComplete ? 'Murtii Guutuu' : 'Awaiting PDF'}</span>
                    <span className="text-amber-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform font-bold">
                      Bani <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full Decision Modal Viewer */}
      {selectedCaseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-amber-500/30 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono font-bold text-sm">
                  Galmee Lakk. {selectedCaseModal.fileNumber}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {selectedCaseModal.volumeLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCaseModal(null)}
                className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono">
                <div>
                  <span className="text-slate-500 block">Falmitoota (Parties):</span>
                  <strong className="text-white">{selectedCaseModal.parties.om}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Guyyaa Murtii (Decision Date):</span>
                  <span className="text-amber-300">{selectedCaseModal.decisionDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Mana Murtii (Court):</span>
                  <span className="text-slate-300">{selectedCaseModal.courtName.om}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Gosa Dhimmaa (Category):</span>
                  <span className="text-sky-300 uppercase">{selectedCaseModal.category}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-amber-400 text-xs font-mono uppercase tracking-wider">Qabxii Falmii Seeraa (Legal Issue):</h4>
                <p className="text-slate-200 leading-relaxed bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                  {selectedCaseModal.legalIssue.om}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-emerald-400 text-xs font-mono uppercase tracking-wider">Qajeeltoo Dirqisiisaa Seeraa (Binding Ratio Decidendi):</h4>
                <p className="text-white font-medium leading-relaxed bg-emerald-950/10 p-4 rounded-2xl border border-emerald-500/30">
                  {selectedCaseModal.bindingPrinciple.om}
                </p>
              </div>

              {selectedCaseModal.kutaa3OcrPrinciple && (
                <div className="space-y-2">
                  <h4 className="font-bold text-amber-300 text-xs font-mono uppercase tracking-wider">Baafata Hiikoo Seeraa (OCR Principle):</h4>
                  <p className="text-slate-300 leading-relaxed bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono">
                    {selectedCaseModal.kutaa3OcrPrinciple}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="font-bold text-slate-400 text-xs font-mono uppercase tracking-wider">Tumaalee Seeraa Caqasaman:</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedCaseModal.statutoryProvisions.map((sp, idx) => (
                    <span key={idx} className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono text-xs">
                      {sp}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between pt-4 border-t border-slate-800 gap-3">
              <button
                type="button"
                onClick={() => handleCopyCitation(selectedCaseModal)}
                className="px-4 py-2.5 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-2 hover:bg-amber-400 transition-colors shadow"
              >
                <Copy className="w-4 h-4" />
                <span>Cite / Copy Citation</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadTxt(selectedCaseModal)}
                  className="px-4 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-amber-300 hover:border-amber-500 text-xs font-bold flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .TXT</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCaseModal(null)}
                  className="px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
                >
                  Cufi (Close)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
