import React, { useState, useMemo } from 'react';
import { CassationPrecedent } from '../data/cassationPrecedents';
import { 
  BookOpen, 
  Scale, 
  ShieldAlert, 
  Gavel, 
  Home, 
  Briefcase, 
  FileText, 
  Users, 
  Landmark, 
  ChevronRight, 
  Hash,
  Search
} from 'lucide-react';
import { Language } from '../i18n/translations';

interface CassationBaafataProps {
  categories: { id: string; label: string }[];
  precedents: CassationPrecedent[];
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  onSelectArticle: (article: string) => void;
  onSelectRuling?: (fileNumber: string) => void;
  onOpenStatute?: (statuteQuery: string, fileNumber?: string) => void;
  currentLang: Language;
}

export const CassationBaafata: React.FC<CassationBaafataProps> = ({
  categories,
  precedents,
  selectedCategory,
  onSelectCategory,
  onSelectArticle,
  onSelectRuling,
  onOpenStatute,
  currentLang,
}) => {
  const [expandedArticle, setExpandedArticle] = useState<string | null>(null);
  const [mmwoVolumeTab, setMmwoVolumeTab] = useState<'all' | 7 | 8 | 9 | 10 | 11>('all');
  const [mmwoFilterQuery, setMmwoFilterQuery] = useState('');

  // MMWO Vol 7-11 Baafata Rulings (148 full-text Oromia Cassation Decisions)
  const mmwoRulings = useMemo(() => {
    const base = precedents.filter((p) => p.id.startsWith('mmwo_'));
    const q = mmwoFilterQuery.toLowerCase().trim();
    return base.filter((p) => {
      if (mmwoVolumeTab !== 'all' && p.volume !== mmwoVolumeTab) return false;
      if (!q) return true;
      return (
        p.fileNumber.toLowerCase().includes(q) ||
        p.parties.om.toLowerCase().includes(q) ||
        p.bindingPrinciple.om.toLowerCase().includes(q) ||
        p.statutoryProvisions.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [precedents, mmwoVolumeTab, mmwoFilterQuery]);

  // Group precedents by article for the selected category (supports multi-article citations)
  const articleGroups = useMemo(() => {
    if (selectedCategory === 'all') return [];
    
    const catPrecedents = precedents.filter(p => p.category === selectedCategory);
    const groups: { [key: string]: CassationPrecedent[] } = {};

    catPrecedents.forEach(p => {
      p.statutoryProvisions.forEach(prov => {
        const matches = prov.matchAll(/(?:Art\.?|Kwt\.?|K\.?|Keeyyata|Anqats|አንቀጽ)\s*([\d,\s()a-zA-Z\-fiእና]+)/gi);
        for (const match of matches) {
          const nums = (match[1] || '').match(/\b\d{1,4}\b/g);
          if (nums) {
            nums.forEach((artNum) => {
              if (!groups[artNum]) groups[artNum] = [];
              if (!groups[artNum].some(existing => existing.id === p.id)) {
                groups[artNum].push(p);
              }
            });
          }
        }
      });
    });

    return Object.entries(groups)
      .sort(([a], [b]) => parseInt(a, 10) - parseInt(b, 10));
  }, [selectedCategory, precedents]);

  // Pre-calculate category counts for efficiency
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    precedents.forEach(p => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [precedents]);

  const getIcon = (id: string) => {
    switch (id) {
      case 'sdfhh': return <Scale className="w-5 h-5 text-amber-400" />;
      case 'sdfy': return <ShieldAlert className="w-5 h-5 text-rose-400" />;
      case 'civil': return <BookOpen className="w-5 h-5 text-emerald-400" />;
      case 'criminal': return <Gavel className="w-5 h-5 text-red-400" />;
      case 'administrative': return <Landmark className="w-5 h-5 text-sky-400" />;
      case 'property': return <Home className="w-5 h-5 text-orange-400" />;
      case 'labor': return <Briefcase className="w-5 h-5 text-yellow-400" />;
      case 'contract': return <FileText className="w-5 h-5 text-indigo-400" />;
      case 'family': return <Users className="w-5 h-5 text-pink-400" />;
      case 'commercial': return <Landmark className="w-5 h-5 text-blue-400" />;
      default: return <Landmark className="w-5 h-5 text-slate-400" />;
    }
  };

  const thematicGroups = [
    { 
      id: 'late_appeals', 
      label: currentLang === 'om' ? 'Ol-iyyannoo Yeroo Darbe' : 'Late Appeals', 
      icon: <ShieldAlert className="w-5 h-5 text-rose-400" />,
      article: '323',
      description: currentLang === 'om' ? 'Murtiilee iyyannoo yeroon irra darbe irratti kennaman' : 'Rulings on admissibility of out-of-time appeals'
    },
    { 
      id: 'jurisdiction', 
      label: currentLang === 'om' ? 'Aangoo Abbaa Seerummaa' : 'Jurisdiction', 
      icon: <Scale className="w-5 h-5 text-sky-400" />,
      article: '6',
      description: currentLang === 'om' ? 'Murtiilee aangoo mana murtii irratti kennaman' : 'Rulings on material and pecuniary jurisdiction'
    },
    { 
      id: 'execution', 
      label: currentLang === 'om' ? 'Raawwachiisa Murtii' : 'Execution', 
      icon: <Gavel className="w-5 h-5 text-emerald-400" />,
      article: '372',
      description: currentLang === 'om' ? 'Murtiilee raawwachiisa murtii irratti kennaman' : 'Rulings on execution of court decrees'
    }
  ];

  const handleStatuteClick = (e: React.MouseEvent, statute: string, fileNumber?: string) => {
    e.stopPropagation();
    if (onOpenStatute) {
      onOpenStatute(statute, fileNumber);
    } else {
      onSelectArticle(statute);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* 1. View Header with Integrated Menu (Thematic Folders) */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-[2.5rem] shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-4 rounded-3xl bg-amber-500 text-slate-950 shadow-xl shadow-amber-500/20">
              <Landmark className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-white font-serif-legal tracking-tight">Baafata Murteewwanii</h2>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                Cassation Master Index Hub • Lakk. Galmee ykn Seera Tuquun Murtii Guutuu Dubbisaa
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-black border border-emerald-500/30 uppercase tracking-wider">
              Live Database
            </span>
          </div>
        </div>

        {/* Thematic Directory Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {thematicGroups.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => {
                if (onOpenStatute) {
                  onOpenStatute(`SDFHH Kwt. ${theme.article}`);
                } else {
                  onSelectCategory('sdfhh'); 
                  onSelectArticle(theme.article);
                }
              }}
              className="flex items-center gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-900 transition-all text-left group shadow-lg cursor-pointer"
            >
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 group-hover:border-amber-500/20 transition-colors shrink-0">
                {theme.icon}
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-black text-slate-100 group-hover:text-amber-300 transition-colors uppercase tracking-tight">{theme.label}</h4>
                <p className="text-[9px] text-slate-500 font-bold truncate mt-0.5">{theme.description}</p>
              </div>
            </button>
          ))}
        </div>

        {/* MMWO Vol 7-11 Baafata (148 Full Verbatim Oromia Cassation Decisions) */}
        <div className="pt-4 border-t border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-sm">⚖️</span>
                <h3 className="text-xs sm:text-sm font-black text-emerald-400 uppercase tracking-wider">
                  Baafata Murtiilee Dhaddacha Ijibbaataa Oromiyaa (MMWO Jildii 7–11)
                </h3>
              </div>
              <p className="text-[11px] text-slate-400">
                Lakkoofsa galmee ykn tumaa seeraa hiikkoon itti kenname cuqaasuun murtii guutuu kallattiin dubbisaa.
              </p>
            </div>
            <span className="text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full border border-emerald-500/30 self-start sm:self-center">
              {mmwoRulings.length} Murtii Guutuu
            </span>
          </div>

          <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 7, 8, 9, 10, 11] as const).map((vol) => (
                <button
                  key={String(vol)}
                  type="button"
                  onClick={() => setMmwoVolumeTab(vol)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold cursor-pointer border transition-all ${
                    mmwoVolumeTab === vol
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-emerald-500/40'
                  }`}
                >
                  {vol === 'all' ? 'Jildii 7–11 Hunda' : `Jildii ${vol}`}
                </button>
              ))}
            </div>

            <div className="relative md:w-72">
              <Search className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={mmwoFilterQuery}
                onChange={(e) => setMmwoFilterQuery(e.target.value)}
                placeholder="Lakk. Galmee ykn Seera (fkn: 378431, 72/1995)..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {mmwoRulings.map((p) => (
              <div
                key={p.id}
                onClick={() => onSelectRuling?.(p.fileNumber)}
                className="bg-slate-950 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 text-left cursor-pointer transition-all group shadow-md flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRuling?.(p.fileNumber);
                    }}
                    className="text-[11px] font-mono font-black px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer transition-colors"
                    title="Murtii guutuu kallattiin bani"
                  >
                    Lakk. {p.fileNumber}
                  </button>
                  <span className="text-[10px] font-mono text-emerald-300 font-bold">
                    Jildii {p.volume} • {p.yearEC}
                  </span>
                </div>

                <h4 className="text-xs font-bold text-slate-100 group-hover:text-emerald-300 transition-colors line-clamp-1">
                  {p.parties.om}
                </h4>

                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                  {p.bindingPrinciple.om}
                </p>

                {p.statutoryProvisions.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {p.statutoryProvisions.slice(0, 2).map((prov, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => handleStatuteClick(e, prov, p.fileNumber)}
                        className="px-2 py-0.5 rounded-md bg-slate-900 hover:bg-emerald-950/60 border border-slate-800 hover:border-emerald-400 text-emerald-300 font-mono text-[10px] cursor-pointer truncate max-w-full"
                        title={`Tumaa seeraa "${prov}" fi murtii guutuu bani`}
                      >
                        ⚖️ {prov}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-900">
                  <span className="uppercase text-slate-500 font-bold">{p.category}</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                    <span>Murtii Guutuu</span>
                    <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Telegram Archive Cassation Decisions */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm">✈️</span>
              <h3 className="text-xs font-black text-amber-400 uppercase tracking-wider">
                Murtiilee Dhaddacha Ijibbaataatiin Laatame (Telegram Archive &amp; Master Files)
              </h3>
            </div>
            <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-full border border-amber-500/30">
              {precedents.filter(p => p.id.startsWith('file-') || p.courtName?.om?.includes('Telegram')).length} Telegram Decisions
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {precedents
              .filter(p => p.id.startsWith('file-') || p.courtName?.om?.includes('Telegram'))
              .slice(0, 6)
              .map(p => (
                <div
                  key={p.id}
                  onClick={() => onSelectRuling?.(p.fileNumber)}
                  className="bg-slate-950 border border-slate-800 hover:border-amber-500/50 rounded-2xl p-4 text-left cursor-pointer transition-all group shadow-md space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRuling?.(p.fileNumber);
                      }}
                      className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-500/30 cursor-pointer"
                    >
                      Lakk. Galmee {p.fileNumber}
                    </button>
                    <span className="text-[9px] font-mono text-amber-400">
                      {p.volume ? `Vol. ${p.volume}` : 'Telegram Master'}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-100 group-hover:text-amber-300 transition-colors line-clamp-1">
                    {p.parties.om}
                  </h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    <strong>Hikkoo / Holding:</strong> {p.bindingPrinciple.om}
                  </p>
                  {p.statutoryProvisions.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.statutoryProvisions.slice(0, 2).map((prov, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={(e) => handleStatuteClick(e, prov, p.fileNumber)}
                          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-amber-500/20 border border-slate-800 hover:border-amber-400 text-amber-300 font-mono text-[10px] cursor-pointer truncate max-w-full"
                        >
                          ⚖️ {prov}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1 border-t border-slate-900">
                    <span className="uppercase text-amber-500/80 font-bold">{p.category}</span>
                    <span className="text-amber-400 font-bold">Murtii Bani →</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* 2. Browse by Legal Area */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <Hash className="w-4 h-4 text-amber-500" />
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Browse by Legal Area (Gosa Seeraan)</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.filter(c => c.id !== 'all').map((cat) => {
            const isActive = selectedCategory === cat.id;
            const count = categoryCounts[cat.id] || 0;
            
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onSelectCategory(cat.id);
                  setExpandedArticle(null);
                  setTimeout(() => {
                    const el = document.getElementById('index-directory-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className={`group text-left p-5 rounded-3xl border transition-all flex flex-col gap-4 h-full relative overflow-hidden cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/15 border-amber-500 shadow-2xl shadow-amber-500/10'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/80'
                }`}
              >
                {isActive && <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500" />}
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-2xl transition-colors ${isActive ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-amber-500/70 border border-slate-800'}`}>
                    {getIcon(cat.id)}
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-mono font-bold text-slate-500">Cases</span>
                    <span className={`text-lg font-black font-mono ${isActive ? 'text-white' : 'text-slate-400'}`}>
                      {count.toString().padStart(2, '0')}
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className={`text-xs font-black tracking-tight uppercase ${isActive ? 'text-amber-300' : 'text-slate-100 group-hover:text-amber-400'}`}>
                    {cat.label.split('(')[0].trim()}
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium leading-tight">
                    {cat.label.includes('(') ? cat.label.split('(')[1].replace(')', '') : ''}
                  </p>
                </div>
                <div className={`mt-auto flex items-center gap-1.5 text-[9px] font-black uppercase transition-all ${isActive ? 'text-amber-400' : 'text-slate-500 group-hover:text-amber-400'}`}>
                  <span>Open Index</span>
                  <ChevronRight className={`w-3 h-3 transition-transform ${isActive ? 'translate-x-1' : ''}`} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Article Navigation with Nested Rulings */}
      {selectedCategory !== 'all' && (
        <div id="index-directory-section" className="mt-8 space-y-6 animate-in slide-in-from-bottom-4 duration-500 scroll-mt-24">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500 text-slate-950">
                <Hash className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white uppercase tracking-tighter">
                  {categories.find(c => c.id === selectedCategory)?.label.split('(')[0]}: Article Index
                </h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                  Keeyyata ykn Lakk. Galmee tuquun murtii guutuu dubbisaa
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-amber-500 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
                {articleGroups.length} Indexed Articles
              </span>
            </div>
          </div>
          
          {articleGroups.length === 0 ? (
            <div className="p-12 text-center bg-slate-900/50 rounded-3xl border border-slate-800 border-dashed">
              <div className="w-10 h-10 text-slate-700 mx-auto mb-3 flex items-center justify-center text-2xl">🏛️</div>
              <p className="text-slate-500 text-sm font-medium">No article-specific precedents indexed for this category yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {articleGroups.map(([art, group]) => (
                <div key={art} className="group/item flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedArticle(expandedArticle === art ? null : art)}
                    className={`flex items-center justify-between px-5 py-4 rounded-2xl border transition-all text-left cursor-pointer ${
                      expandedArticle === art
                        ? 'bg-amber-500 border-amber-400 text-slate-950 shadow-xl shadow-amber-500/10'
                        : 'bg-slate-900 border-slate-800 text-amber-300 hover:border-amber-500/40 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs ${expandedArticle === art ? 'bg-slate-950 text-amber-500' : 'bg-slate-950 text-slate-500'}`}>
                        {art}
                      </div>
                      <span className="text-xs font-black uppercase tracking-tight">K. {art}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-mono border ${expandedArticle === art ? 'bg-slate-950/20 border-slate-950/20 text-slate-900' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                        {group.length}
                      </span>
                      <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${expandedArticle === art ? 'rotate-90' : ''}`} />
                    </div>
                  </button>

                  {expandedArticle === art && (
                    <div className="mx-2 flex flex-col gap-2 p-3 rounded-2xl bg-slate-950/50 border border-slate-800/50 animate-in fade-in slide-in-from-top-2 duration-300">
                      {group.map((p) => (
                        <div
                          key={p.id}
                          onClick={() => onSelectRuling?.(p.fileNumber)}
                          className="group/card text-left px-4 py-3 rounded-xl hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 transition-all cursor-pointer space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black text-amber-500 group-hover/card:text-amber-400 flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              Lakk. {p.fileNumber}
                            </span>
                            <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-900 px-2 py-0.5 rounded-md border border-slate-800">
                              VOL. {p.volume}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 font-bold leading-snug line-clamp-2">
                            {p.parties.om}
                          </div>
                          {p.statutoryProvisions.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {p.statutoryProvisions.slice(0, 2).map((prov, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={(e) => handleStatuteClick(e, prov, p.fileNumber)}
                                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-emerald-950/60 border border-slate-800 hover:border-emerald-400 text-emerald-300 font-mono text-[10px] cursor-pointer truncate max-w-full"
                                >
                                  ⚖️ {prov}
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center justify-between text-[9px] text-slate-500 font-bold uppercase tracking-widest pt-1 border-t border-slate-900">
                            <span>📅 {p.yearEC} B.A.</span>
                            <span className="text-amber-400 font-black">Murtii Guutuu Bani →</span>
                          </div>
                        </div>
                      ))}
                      
                      <button 
                        type="button"
                        onClick={() => onOpenStatute ? onOpenStatute(`K. ${art}`) : onSelectArticle(art)}
                        className="w-full py-2 mt-1 text-[9px] font-black text-center text-amber-400 hover:text-amber-300 uppercase tracking-widest transition-colors border-t border-slate-900 cursor-pointer"
                      >
                        Seera K. {art} &amp; Murtiilee Hunda Ilaali →
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

