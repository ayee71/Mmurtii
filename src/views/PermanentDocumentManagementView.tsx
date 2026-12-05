/**
 * SEERAAI PRO — PERMANENT LEGAL DOCUMENT MANAGEMENT VIEW
 * Comprehensive admin and researcher dashboard for uploading, organizing, verifying,
 * version-controlling, OCR-processing, and searching permanent legal documents
 * (including Oromia Land Administration Directive 01/2009 and custom library additions).
 */

import React, { useState, useEffect } from 'react';
import { Language, translations } from '../i18n/translations';
import {
  FileText, Upload, Search, CheckCircle2, Shield, FolderPlus, Layers,
  Calendar, Building, Tag, Hash, Globe, Clock, RefreshCw, Eye, Trash2,
  AlertCircle, Check, Copy, CheckCheck, BookOpen, Filter, Plus, ChevronRight, Download
} from 'lucide-react';
import {
  PermanentLegalDocument,
  getStoredPermanentDocuments,
  uploadPermanentLegalDocument,
  searchPermanentDocuments,
  Jurisdiction,
  LegalDocumentCategory
} from '../services/permanentLegalDocumentService';

interface PermanentDocumentManagementViewProps {
  currentLang: Language;
}

export const PermanentDocumentManagementView: React.FC<PermanentDocumentManagementViewProps> = ({ currentLang }) => {
  const t = translations[currentLang] || translations.om;
  const [documents, setDocuments] = useState<PermanentLegalDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedJurisdictionFilter, setSelectedJurisdictionFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'library' | 'upload' | 'batch' | 'categories' | 'history'>('library');

  // Upload Form State
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDocNumber, setUploadDocNumber] = useState('');
  const [uploadYear, setUploadYear] = useState(new Date().getFullYear());
  const [uploadAuthority, setUploadAuthority] = useState('Biiroo Bulchiinsaa fi Itti Fayyadama Lafa Baadiyyaa Oromiyaa');
  const [uploadJurisdiction, setUploadJurisdiction] = useState<Jurisdiction>('oromia');
  const [uploadCategory, setUploadCategory] = useState<string>('land_administration_documents');
  const [uploadDateIssuance, setUploadDateIssuance] = useState(new Date().toISOString().split('T')[0]);
  const [uploadEffectiveDate, setUploadEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [uploadLanguage, setUploadLanguage] = useState<'om' | 'am' | 'en' | 'multilingual'>('om');
  const [uploadKeywords, setUploadKeywords] = useState('lafa, waraqaa ragaa, seeraan ala, qajeelfama');
  const [uploadRelatedLaws, setUploadRelatedLaws] = useState('Dambii Lakk. 151/2005');
  const [uploadSourceRef, setUploadSourceRef] = useState('Official Regional Gazeta / Direct Submission');
  const [uploadRawText, setUploadRawText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadToast, setUploadToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Selected Document for Preview Modal
  const [previewDoc, setPreviewDoc] = useState<PermanentLegalDocument | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  // Categories list
  const [customCategories, setCustomCategories] = useState<Array<{ id: string; name: string }>>([
    { id: 'federal_constitution', name: 'Federal Constitution' },
    { id: 'federal_proclamations', name: 'Federal Proclamations' },
    { id: 'federal_regulations', name: 'Federal Regulations' },
    { id: 'federal_directives', name: 'Federal Directives' },
    { id: 'oromia_regional_laws', name: 'Oromia Regional Laws' },
    { id: 'oromia_regional_regulations', name: 'Oromia Regional Regulations' },
    { id: 'oromia_regional_directives', name: 'Oromia Regional Directives' },
    { id: 'federal_cassation_decisions', name: 'Federal Cassation Decisions' },
    { id: 'oromia_court_decisions', name: 'Oromia Court Decisions' },
    { id: 'court_judgments', name: 'Court Judgments' },
    { id: 'legal_textbooks', name: 'Legal Textbooks' },
    { id: 'legal_research_papers', name: 'Legal Research Papers' },
    { id: 'land_administration_documents', name: 'Land Administration Documents' },
    { id: 'evidence_legal_references', name: 'Evidence & Legal Reference Documents' },
    { id: 'other_legal_documents', name: 'Other Legal Documents' }
  ]);
  const [newCatName, setNewCatName] = useState('');

  useEffect(() => {
    loadDocs();
  }, []);

  const loadDocs = () => {
    const all = getStoredPermanentDocuments();
    setDocuments(all);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      loadDocs();
      return;
    }
    const results = searchPermanentDocuments(searchQuery);
    setDocuments(results);
  };

  const handleFileUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadRawText.trim()) {
      setUploadToast({
        text: currentLang === 'om' ? 'Mata duree fi qabiyyee barreeffamaa guutuun barbaachisaa dha.' : 'Title and document text content are required.',
        type: 'error'
      });
      return;
    }

    setUploading(true);
    try {
      const kw = uploadKeywords.split(',').map((k) => k.trim()).filter(Boolean);
      const rl = uploadRelatedLaws.split(',').map((r) => r.trim()).filter(Boolean);

      await uploadPermanentLegalDocument({
        title: uploadTitle.trim(),
        documentNumber: uploadDocNumber.trim() || 'REG-' + Math.floor(Math.random() * 9000 + 1000),
        yearOfIssuance: Number(uploadYear) || new Date().getFullYear(),
        issuingAuthority: uploadAuthority.trim(),
        jurisdiction: uploadJurisdiction,
        category: uploadCategory,
        dateOfIssuance: uploadDateIssuance,
        effectiveDate: uploadEffectiveDate,
        language: uploadLanguage,
        keywords: kw,
        relatedLaws: rl,
        sourceReference: uploadSourceRef.trim(),
        uploadedBy: 'Authenticated Admin',
        rawTextContent: uploadRawText.trim()
      });

      setUploadToast({
        text: currentLang === 'om' ? '✓ Sanadni seeraa milkaa\'inaan ol-kaafamee AI research engine irratti maxxanfameera!' : '✓ Legal document uploaded, OCR indexed, and published to AI engine successfully!',
        type: 'success'
      });

      setUploadTitle('');
      setUploadDocNumber('');
      setUploadRawText('');
      loadDocs();
      setActiveTab('library');
    } catch (err: any) {
      setUploadToast({
        text: `⚠️ Upload failed: ${err?.message || 'Unknown error'}`,
        type: 'error'
      });
    } finally {
      setUploading(false);
      setTimeout(() => setUploadToast(null), 5000);
    }
  };

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    const newId = 'cat_' + Math.random().toString(36).substring(2, 8);
    setCustomCategories([...customCategories, { id: newId, name: newCatName.trim() }]);
    setNewCatName('');
  };

  const filteredDocs = documents.filter((d) => {
    if (selectedCategoryFilter !== 'all' && d.category !== selectedCategoryFilter) return false;
    if (selectedJurisdictionFilter !== 'all' && d.jurisdiction !== selectedJurisdictionFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in duration-300 text-slate-100">
      {/* Toast Notification */}
      {uploadToast && (
        <div className={`fixed top-24 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border animate-in slide-in-from-top-3 ${
          uploadToast.type === 'error' ? 'bg-rose-950/90 border-rose-500/50 text-rose-200' : 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
        }`}>
          <span>{uploadToast.type === 'error' ? '⚠️' : '✨'}</span>
          <span className="text-xs font-bold">{uploadToast.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5 animate-pulse" />
            <span>SEERAAI PRO • Permanent Legal Knowledge Library</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            {currentLang === 'om' ? 'Kuusaa Galmee Seeraa Dhaabbataa & Bulchiinsa Fe\'iinsaa' : 'ቋሚ የሕግ ሰነዶች ቤተ-መጻሕፍት እና አስተዳደር'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            {currentLang === 'om'
              ? 'Sanadoota seeraa haaraa (Labsiilee, Dambiiwwan, Qajeelfamoota akka Qajeelfama Lakk. 01/2009, Murtiiwwan Ijibbaataa) fe\'uudhaan akka qorataman, OCR dhaan qulqulloofnee AI legal research engine waliin wal-qabatan taasisaa.'
              : 'አዲስ የሕግ ሰነዶችን (አዋጆች፣ ደንቦች፣ መመሪያዎች እንደ ቁጥር 01/2009፣ የሰበር ውሳኔዎች) በመጫን በAI የሕግ ምርምር ሞተር ውስጥ እንዲካተቱ ያድርጉ።'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition-all shadow-lg flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Upload className="w-4 h-4" />
            <span>{currentLang === 'om' ? 'Sanada Haaraa Fe\'i (Upload)' : 'አዲስ ሰነድ ጫን'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'library', labelOm: 'Kuusaa Sanadoota (Library)', labelAm: 'የሰነዶች ቤተ-መጻሕፍት', icon: BookOpen },
          { id: 'upload', labelOm: 'Sanada Haaraa Fe\'uu', labelAm: 'አዲስ ሰነድ መጫኛ', icon: Upload },
          { id: 'categories', labelOm: 'Ramaddii (Categories)', labelAm: 'ምድቦች', icon: Layers },
          { id: 'history', labelOm: 'Seenaa Version & Audit', labelAm: 'የверсион ታሪክ', icon: Clock }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-lg'
                  : 'bg-slate-900/80 text-slate-400 border border-slate-800 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{currentLang === 'om' ? tab.labelOm : tab.labelAm}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LIBRARY & SEARCH */}
      {activeTab === 'library' && (
        <div className="space-y-6">
          {/* Search & Filter Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col md:flex-row items-center gap-4">
            <form onSubmit={handleSearch} className="flex-1 relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={currentLang === 'om' ? 'Mata duree, lakk. qajeelfamaa, ykn jechoota furtuu barbaadi...' : 'ርዕስ፣ የሰነድ ቁጥር ወይም ቁልፍ ቃላት ይፈልጉ...'}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-11 pr-4 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </form>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="all">📁 {currentLang === 'om' ? 'Ramaddii Hunda' : 'ሁሉም ምድቦች'}</option>
                {customCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <select
                value={selectedJurisdictionFilter}
                onChange={(e) => setSelectedJurisdictionFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="all">⚖️ {currentLang === 'om' ? 'Aangoowwan Hunda' : 'ሁሉም ስልጣኖች'}</option>
                <option value="oromia">Oromia Regional</option>
                <option value="federal">Federal</option>
                <option value="both">Both Federal & Regional</option>
              </select>
            </div>
          </div>

          {/* Documents Grid / List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between space-y-4 transition-all hover:shadow-2xl"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-mono font-bold uppercase tracking-wider">
                      {doc.documentNumber}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                      ✓ Published
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white line-clamp-2 leading-snug">
                    {doc.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-3">
                    {doc.summary || doc.extractedText.slice(0, 180)}...
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-800">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span className="flex items-center gap-1.5 truncate">
                      <Building className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{doc.issuingAuthority}</span>
                    </span>
                    <span className="shrink-0">{doc.yearOfIssuance}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1 overflow-hidden h-6">
                      {(doc.keywords || []).slice(0, 2).map((kw, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[10px] text-slate-300">
                          #{kw}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{currentLang === 'om' ? 'Ilaali' : 'ይመልከቱ'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD NEW DOCUMENT */}
      {activeTab === 'upload' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-4xl mx-auto">
          <div className="space-y-2 mb-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Upload className="w-5 h-5 text-amber-400" />
              <span>{currentLang === 'om' ? 'Sanada Seeraa Haaraa Fe\'uu & Galmeessuu' : 'አዲስ የሕግ ሰነድ መጫኛ እና ምዝገባ'}</span>
            </h2>
            <p className="text-xs text-slate-400">
              {currentLang === 'om'
                ? 'Sanadicha (PDF, DOCX, TXT, OCR Image) fe\'aa ykn qabiyyee barreeffamaa isaa galchaa. Sanadni kun battalumatti AI research engine keessatti ni qoratama.'
                : 'ሰነዱን (PDF, DOCX, TXT, ምስል) ይጫኑ ወይም የጽሑፍ ይዘቱን ያስገቡ። ሰነዱ ወዲያውኑ በAI የምርምር ሞተር ውስጥ ይካተታል።'}
            </p>
          </div>

          <form onSubmit={handleFileUploadSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">
                  {currentLang === 'om' ? 'Mata Duree Sanadichaa (Title)*' : 'የሰነዱ ርዕስ*'}
                </label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. Qajeelfama Lakk. 01/2009..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">
                  {currentLang === 'om' ? 'Lakkoofsa Sanadichaa (Document Number)*' : 'የሰነድ ቁጥር*'}
                </label>
                <input
                  type="text"
                  required
                  value={uploadDocNumber}
                  onChange={(e) => setUploadDocNumber(e.target.value)}
                  placeholder="e.g. BBIFLB/132 or Proclamation No. 1156/2019"
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">
                  {currentLang === 'om' ? 'Qaama Baase (Issuing Authority)' : 'ያወጣው አካል'}
                </label>
                <input
                  type="text"
                  value={uploadAuthority}
                  onChange={(e) => setUploadAuthority(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">
                  {currentLang === 'om' ? 'Ramaddii Sanadichaa (Category)' : 'የሰነዱ ምድብ'}
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  {customCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">
                  {currentLang === 'om' ? 'Aangoowwan (Jurisdiction)' : 'የስልጣን ክልል'}
                </label>
                <select
                  value={uploadJurisdiction}
                  onChange={(e) => setUploadJurisdiction(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="oromia">Oromia Regional</option>
                  <option value="federal">Federal</option>
                  <option value="both">Both Federal & Regional</option>
                  <option value="international">International</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">
                  {currentLang === 'om' ? 'Afaan (Language)' : 'ቋንቋ'}
                </label>
                <select
                  value={uploadLanguage}
                  onChange={(e) => setUploadLanguage(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="om">Afaan Oromoo</option>
                  <option value="am">Amharic (አማርኛ)</option>
                  <option value="en">English</option>
                  <option value="multilingual">Multilingual</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300">
                {currentLang === 'om' ? 'Qabiyyee Barreeffamaa & Keewwattoota (Raw Text & OCR Content)*' : 'የጽሑፍ ይዘት እና አንቀጾች*'}
              </label>
              <textarea
                required
                rows={10}
                value={uploadRawText}
                onChange={(e) => setUploadRawText(e.target.value)}
                placeholder="Sanadicha asitti paste godhaa ykn OCR dhaan baasee barreessaa..."
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-800">
              <button
                type="submit"
                disabled={uploading}
                className="px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all flex items-center gap-2 cursor-pointer shadow-xl active:scale-95 disabled:opacity-50"
              >
                <Upload className={`w-4 h-4 ${uploading ? 'animate-spin' : ''}`} />
                <span>{uploading ? 'Processing & Indexing...' : 'Upload & Publish to AI Engine'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">
                {currentLang === 'om' ? 'Ramaddiiwwan Seeraa (Legal Categories)' : 'የሕግ ምድቦች'}
              </h2>
              <p className="text-xs text-slate-400">
                {currentLang === 'om' ? 'Ramaddii haaraa dabaluun sanadoota haala sirrii ta\'een qindeessaa.' : 'አዲስ ምድብ በመጨመር ሰነዶችን በሥርዓት ያደራጁ።'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Ramaddii haaraa (e.g. Environmental Law)..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{currentLang === 'om' ? 'Ramaddii Dabali' : 'ምድብ ጨምር'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
            {customCategories.map((c) => (
              <div key={c.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                <span className="text-xs font-bold text-white">{c.name}</span>
                <span className="text-[10px] font-mono text-amber-400 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">
                  Active
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: VERSION HISTORY & AUDIT */}
      {activeTab === 'history' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-4xl mx-auto space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">
              {currentLang === 'om' ? 'Seenaa Version & Audit Trail' : 'የВерсион ታሪክ እና ኦዲት'}
            </h2>
            <p className="text-xs text-slate-400">
              {currentLang === 'om' ? 'Sanadoota jijjiiraman, version isaanii fi SHA-256 hash galmee irraa hordofaa.' : 'የተሻሻሉ ሰነዶችን, версию እና SHA-256 ሃሽ ይከታተሉ።'}
            </p>
          </div>

          <div className="space-y-4">
            {documents.map((doc) => (
              <div key={doc.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-300">{doc.title}</span>
                  <span className="text-[10px] font-mono text-slate-400">SHA-256: {doc.sha256Hash.slice(0, 16)}...</span>
                </div>
                <div className="text-xs text-slate-300 space-y-1">
                  {(doc.auditLogs || []).map((log, idx) => (
                    <div key={idx} className="flex items-center justify-between border-t border-slate-900 pt-2">
                      <span className="text-emerald-400 font-mono">[{log.action}] {log.details}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{log.timestamp} ({log.user})</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950">
              <div className="space-y-1">
                <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-mono font-bold uppercase">
                  {previewDoc.documentNumber}
                </span>
                <h3 className="text-lg font-black text-white">{previewDoc.title}</h3>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 font-mono">
                <div>
                  <span className="text-slate-500 block text-[10px]">ISSUING AUTHORITY</span>
                  <span className="text-white font-bold">{previewDoc.issuingAuthority}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">YEAR / DATE</span>
                  <span className="text-white font-bold">{previewDoc.yearOfIssuance} ({previewDoc.dateOfIssuance})</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">JURISDICTION</span>
                  <span className="text-amber-400 font-bold uppercase">{previewDoc.jurisdiction}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">STATUS</span>
                  <span className="text-emerald-400 font-bold uppercase">{previewDoc.verificationStatus}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">Extracted Text & Legal Provisions</h4>
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 font-mono text-slate-200 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto select-all">
                  {previewDoc.extractedText}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">SHA-256 Cryptographic Hash & Verification</h4>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between font-mono text-[11px] text-amber-300">
                  <span className="truncate select-all">{previewDoc.sha256Hash}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(previewDoc.sha256Hash);
                      setCopiedHash(true);
                      setTimeout(() => setCopiedHash(false), 2000);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copiedHash ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedHash ? 'Copied' : 'Copy Hash'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950 flex justify-end">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
