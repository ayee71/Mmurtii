import React, { useState, useMemo } from 'react';
import { Language } from '../i18n/translations';
import { getAllUnifiedCassationCases, formatCassationCitation, UnifiedCassationCase } from '../services/unifiedCassationService';
import { 
  Scale, 
  Search, 
  BookOpen, 
  FileText, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Copy, 
  ExternalLink, 
  ChevronRight, 
  ArrowLeft, 
  Filter,
  Sparkles,
  Layers,
  Calendar,
  User,
  Hash
} from 'lucide-react';

interface Volumes1To28MasterViewProps {
  currentLang: Language;
  onSendToExplain?: (query: string) => void;
}

export const Volumes1To28MasterView: React.FC<Volumes1To28MasterViewProps> = ({
  currentLang,
  onSendToExplain,
}) => {
  const [selectedVolume, setSelectedVolume] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedCaseModal, setSelectedCaseModal] = useState<UnifiedCassationCase | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const allCases = useMemo(() => getAllUnifiedCassationCases(), []);

  // Generate volume metadata for volumes 1 to 28
  const volumesMetadata = useMemo(() => {
    const vols = [];
    for (let i = 1; i <= 28; i++) {
      const volCases = allCases.filter(c => c.volume === i);
      const isComplete = volCases.length > 0;
      vols.push({
        volumeNumber: i,
        title: `Jildii ${i}ffaa (Volume ${i})`,
        caseCount: volCases.length,
        status: isComplete ? (volCases.length > 10 ? 'Guutuu (Complete)' : 'Gartokkee (Partial)') : 'PDF hin fe’amne (Not Uploaded)',
        isLoaded: isComplete,
        lastScanned: isComplete ? '2026-02-15' : '—',
        cases: volCases
      });
    }
    return vols;
  }, [allCases]);

  const currentVolumeCases = useMemo(() => {
    if (selectedVolume === null) return [];
    return allCases.filter(c => c.volume === selectedVolume);
  }, [allCases, selectedVolume]);

  const filteredCases = useMemo(() => {
    let list = selectedVolume !== null ? currentVolumeCases : allCases;
    const q = searchQuery.toLowerCase().trim();

    if (categoryFilter !== 'all') {
      list = list.filter(item => item.category === categoryFilter);
    }

    if (q) {
      list = list.filter(item => 
        item.fileNumber.toLowerCase().includes(q) ||
        item.parties.om.toLowerCase().includes(q) ||
        item.parties.am.toLowerCase().includes(q) ||
        item.parties.en.toLowerCase().includes(q) ||
        item.legalIssue.om.toLowerCase().includes(q) ||
        item.bindingPrinciple.om.toLowerCase().includes(q) ||
        item.statutoryProvisions.some(p => p.toLowerCase().includes(q))
      );
    }

    return list;
  }, [selectedVolume, currentVolumeCases, allCases, searchQuery, categoryFilter]);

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
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 px-5 py-3 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xs shadow-2xl flex items-center gap-2 border border-amber-300">
          <span>⚖️</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold uppercase tracking-wider">
              <Scale className="w-3.5 h-3.5" />
              <span>Kuusaa Murtiiwwan Dhaddacha Ijibbaataa MMWF (Jildii 1–28)</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {currentLang === 'om'
                ? 'Kuusaa Murtiiwwan Dhaddacha Ijibbaataa MMWF (Jildii 1–28)'
                : 'የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት ውሳኔዎች ማህደር (ቅጽ 1–28)'}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {currentLang === 'om'
                ? 'Jildii 1 hanga 28tti jiran tokkoon tokkoon isaanii adda baasuun murtiiwwan mirkanaa\'an, qajeeltoo dirqisiisaa seeraa, fi fuula madda original qabaatee bakka tokkotti dhihaate.'
                : 'Volumes 1 through 28 complete Supreme Court Cassation Bench precedents, binding legal principles, and authoritative source tracking.'}
            </p>
          </div>

          {selectedVolume !== null && (
            <button
              type="button"
              onClick={() => setSelectedVolume(null)}
              className="px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-amber-300 hover:bg-slate-700 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Gara Jildiiwwan Hundaatti Deebi'i (All Volumes)</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              currentLang === 'om'
                ? "Lakk. Galmee, Abbaa Dhimmaa, Qajeeltoo Seeraa, ykn Seera Caqasame barbaadi..."
                : "በመዝገብ ቁጥር፣ ተከራካሪ ወገን፣ አስገዳጅ የሕግ ትርጉም ወይም በአዋጅ ይፈልጉ..."
            }
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 pl-11 font-mono transition-all shadow-inner"
          />
          <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-3.5" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-mono text-slate-500 uppercase tracking-wider mr-1">Gosa Dhimmaa:</span>
          {[
            { id: 'all', label: 'Hunda (All)' },
            { id: 'labor', label: 'Hojjetaa (Labour)' },
            { id: 'land', label: 'Lafa & Qabeenya (Property)' },
            { id: 'contract', label: 'Waliigaltee (Contracts)' },
            { id: 'procedure', label: 'SDFHH (Civil Procedure)' },
            { id: 'family', label: 'Maatii (Family)' },
            { id: 'commercial', label: 'Daldala (Commercial)' },
            { id: 'criminal', label: 'Yakka (Criminal)' },
            { id: 'administrative', label: 'Bulchiinsa (Admin)' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area: Either Volume Cards Grid or Volume Cases List */}
      {selectedVolume === null ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-400" />
              <span>Jildii 1 hanga 28 (Volumes 1–28 Master Directory)</span>
            </h2>
            <span className="text-xs font-mono text-slate-400">
              Waliigala Jildii: 28 | Mirkanaa'an: {volumesMetadata.filter(v => v.isLoaded).length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {volumesMetadata.map((vol) => (
              <div
                key={vol.volumeNumber}
                onClick={() => setSelectedVolume(vol.volumeNumber)}
                className={`bg-slate-900 border rounded-2xl p-5 transition-all duration-200 cursor-pointer flex flex-col justify-between group hover:shadow-2xl hover:-translate-y-1 ${
                  vol.isLoaded 
                    ? 'border-slate-800 hover:border-amber-500/50' 
                    : 'border-slate-800/60 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 font-mono text-xs font-bold">
                      Jildii {vol.volumeNumber}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                      vol.isLoaded ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                    }`}>
                      {vol.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
                      {vol.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 font-mono">
                      Murtiiwwan: <strong className="text-white">{vol.caseCount > 0 ? `${vol.caseCount} mirkanaa'an` : 'PDF hin fe’amne'}</strong>
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-between text-xs text-amber-400 font-bold">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Murtii Dubbisi</span>
                  </span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Jildii {selectedVolume}ffaa — Murtiiwwan Mirkanaa'an ({filteredCases.length})</span>
              </h2>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Dhaddacha Ijibbaataa Mana Murtii Waliigalaa Federaalaa
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Source Verified</span>
              </span>
            </div>
          </div>

          {filteredCases.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
              <h3 className="text-base font-bold text-white">Murtii tokkoyyuu hin argamne</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Jildii kanaaf ykn barbaacha filatameef galmeen hin argamne ykn PDF fe'amuu eeggachaa jira.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCases.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedCaseModal(c)}
                  className="bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-5 transition-all cursor-pointer group shadow-lg space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold">
                        Galmee Lakk. {c.fileNumber}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-mono">
                        {c.volumeLabel}
                      </span>
                      <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        <span>{c.decisionDate}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleCopyCitation(c, e)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                        title="Copy Citation"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Cite</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadTxt(c);
                        }}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                        title="Download TXT"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-white group-hover:text-amber-300 transition-colors flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>{c.parties.om}</span>
                    </h4>
                  </div>

                  <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 space-y-1.5 font-mono text-xs">
                    <p className="text-amber-300/90 font-bold">
                      • Qajeeltoo Dirqisiisaa Seeraa:
                    </p>
                    <p className="text-slate-300 leading-relaxed line-clamp-2">
                      {c.bindingPrinciple.om}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Full Decision Viewer Modal */}
      {selectedCaseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="bg-slate-900 border border-amber-500/30 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-6 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold">
                  <span>Galmee Lakk. {selectedCaseModal.fileNumber}</span>
                  <span>•</span>
                  <span>{selectedCaseModal.volumeLabel}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white">
                  {selectedCaseModal.parties.om}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCaseModal(null)}
                className="p-2 rounded-2xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-slate-300 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <div>
                  <span className="text-slate-500 block">Mana Murtii:</span>
                  <span className="font-bold text-white">{selectedCaseModal.courtName.om}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Guyyaa Murtii:</span>
                  <span className="font-bold text-white">{selectedCaseModal.decisionDate}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block">Tumaalee Seeraa Caqasaman:</span>
                  <span className="font-bold text-amber-300">{selectedCaseModal.statutoryProvisions.join('; ')}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-mono text-amber-400 uppercase tracking-wider font-bold">
                  Qabxii Falmii Seeraa (Legal Issue):
                </h4>
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-slate-200 leading-relaxed">
                  {selectedCaseModal.legalIssue.om}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-bold">
                  Qajeeltoo Dirqisiisaa Seeraa / Cuunfaa Murtii (Ratio Decidendi):
                </h4>
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {selectedCaseModal.bindingPrinciple.om}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => handleCopyCitation(selectedCaseModal)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Cite / Copy Citation</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTxt(selectedCaseModal)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold hover:bg-slate-700 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Buufadhu (.txt)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedCaseModal(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-xs font-bold transition-all cursor-pointer"
              >
                Cufi (Close)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
