/**
 * SEERAAI PRO — Standalone Single-File `index.html` Application Generator
 *
 * Packages the audited, fully functional Baafata Murteewwan Dhaddacha Ijibbaataa,
 * Keewwataan Barbaadi, Oromia 2015/2016 Court Fee Calculator, Offline PDF Vault (IndexedDB),
 * Unkaalee Himannaa, and Yaadannoo Koo into a self-contained single `index.html` file
 * with real indexed data and zero fabricated static counters.
 */

import type { UnifiedCassationCase } from './unifiedCassationService';
import {
  FEDERAL_REFERENCE_INSTRUMENTS,
  type FederalReferenceInstrument,
} from '../shared/federalReferenceDatabase';

export interface SingleHtmlExportOptions {
  cases: UnifiedCassationCase[];
  instruments?: FederalReferenceInstrument[];
}

interface CompactEmbeddedTemplate {
  id: string;
  title: string;
  basis: string;
  summary: string;
  body: string;
}

const EMBEDDED_TEMPLATES: CompactEmbeddedTemplate[] = [
  {
    id: 'tpl_civil_claim',
    title: 'Unka Himannaa Siiviilii (SDFHH Kwt. 222)',
    basis: 'Seera Adeemsa Falmii Hariiroo Hawaasaa (SDFHH) Kwt. 222-224',
    summary: 'Caasaa himannaa hariiroo hawaasaa bu’uura keewwata 222tiin qophaa’u.',
    body: `MANA MURTII ____________________ TIif
Bakka: ____________________
Guyyaa: ____ / ____ / 20__ B.A.

Lakkoofsa Galmee: [Mana Murtiitiin Kennama]
Himataa: ________________________ (Teessoo: ________________________)
Himatamaa: ______________________ (Teessoo: ________________________)

HIMANNAA DHIMMA HARIIROO HAWAASAA (SDFHH Kwt. 222)
1. Aangoo Mana Murtii (Jurisdiction): Dhimmi kun bu'uura SDFHH Kwt. ___ fi gatii falmii Birrii ______ tiin aangoo Mana Murtii kanaa jala jira.
2. Seenaa fi Ijoo Dubbii (Material Facts):
   - [Tarreeffama dhimmichaa guyyaa, bakka fi haala raawwii waliin barreessi]
3. Bu'uura Seeraa (Legal Basis):
   - [Tumaalee Seera Hariiroo Hawaasaa ykn Labsii ilaallatu caqasi]
4. Tarreeffama Ragaalee (List of Evidence - SDFHH Kwt. 223):
   - Ragaalee Barreeffamaa: ________________________
   - Ragaalee Namaa: _____________________________
5. Gaaffii Murtii (Relief Sought):
   - Himatamaan Birrii ______ / qabeenya ______ akka kaffalu / deebisu akka murtaa'u kabajaan gaafanna.

Mallattoo Himataa / Abukaatoo: ____________________`,
  },
  {
    id: 'tpl_defense',
    title: 'Unka Deebii Himatamaa (SDFHH Kwt. 234)',
    basis: 'SDFHH Kwt. 234 & Kwt. 244 (Mormii Sadarkaa Duraa)',
    summary: 'Deebii himannaa siiviilii fi mormii sadarkaa duraa.',
    body: `MANA MURTII ____________________ TIif
Lakkoofsa Galmee: ____________________
Himatamaa (Deebii Kennaa): ________________________
Himataa: ________________________________________

DEEBII HIMANNAA (SDFHH Kwt. 234)
1. Mormii Sadarkaa Duraa (Preliminary Objections - SDFHH Kwt. 244, yoo jiraate):
   - [Aangoo mana murtii, darbiinsa yeroo, murtee duraanii (Res Judicata), ykn ga'umsa falmii]
2. Deebii Ijoo Dubbii Irratti (Substantive Response):
   - Qabxii himataa lakk. ___ nan amana / nan haala sababni isaas: ______________
3. Ragaalee Ittisaa:
   - Ragaalee barreeffamaa fi ragaalee namaa itti fufanii jiran.
4. Gaaffii Dhumaa: Himannaan himataa kufaa akka ta'u kabajaan gaafadha.

Mallattoo Himatamaa: ____________________`,
  },
  {
    id: 'tpl_appeal',
    title: "Unka Iyyata Ol-iyyannoo (SDFHH Kwt. 323-327)",
    basis: 'SDFHH Kwt. 323 (Yeroo Guyyaa 60) fi Kwt. 327',
    summary: "Iyyata ol-iyyannoo murtii mana murtii jalaa irratti dhiyaatu.",
    body: `MANA MURTII OL'AANAA / WALIIGALAA ____________________ TIif
Ol-iyyataa: ________________________
Deebii Kennaa: _____________________
Galmee Mana Murtii Jalaa Lakk.: __________ (Guyyaa Murtii: __________)

IYYATA OL-IYYANNOO (SDFHH Kwt. 327)
1. Seenaa Gabaabaa Galmee Jalaa:
   - Manni Murtii Aanaa/Ol'aanaa ______ gaafa ______ murtii kenneera.
2. Qabxiilee Dogoggoraa (Grounds of Appeal):
   - Dogoggora Hiika Seeraa: ________________________
   - Dogoggora Madaallii Ragaa: ____________________
3. Bu'uura Yeroo Ol-iyyannoo:
   - Murtichi gaafa ______ kennamee guyyaa 60 keessatti (SDFHH Kwt. 323) dhiyaateera.
4. Gaaffii Murtii: Murtichi jalaa fooyya'ee / diigamee murtii haqaa akka kennamu gaafanna.

Mallattoo Ol-iyyataa: ____________________`,
  },
  {
    id: 'tpl_cassation',
    title: 'Unka Iyyata Dhaddacha Ijibbaataa (Labsii 1234/2013 & 216/2011)',
    basis: 'Labsii Manneen Murtii Federaalaa 1234/2013 Kwt. 10 & Labsii Oromiyaa 216/2011 Kwt. 29',
    summary: 'Iyyata dhaddacha ijibbaataa dogoggora seeraa bu’uuraa irratti dhiyaatu.',
    body: `MANA MURTII WALIIGALAA DHADDACHA IJIBBAATAA TIif
Iyyataa: ________________________
Waamamaa: ______________________
Galmeewwan Jalaa: Mana Murtii ______ Lakk. ______ fi Mana Murtii Ol-iyyannoo Lakk. ______

IYYATA DHADDACHA IJIBBAATAA (Guyyaa 90 Keessatti)
1. Dandeettii Iyyataa (Admissibility):
   - Murtii dhumaa gaafa ______ kenname irratti guyyaa 90 keessatti dhiyaateera.
2. Dogoggora Seeraa Bu'uuraa (Fundamental Error of Law):
   - Tumaa seeraa caqasame: ________________________
   - Murtii ijibbaataa duraanii wajjin wal-faallessu (yoo jiraate): Galmee Lakk. ______
3. Gaaffii Murtii: Murtichi jalaa dogoggora seeraa bu'uuraa waan qabuuf akka diigamu kabajaan gaafanna.

Mallattoo Iyyataa: ____________________`,
  },
  {
    id: 'tpl_injunction',
    title: 'Unka Iyyata Dhorkaa Yeroo (SDFHH Kwt. 154-156)',
    basis: 'SDFHH Kwt. 154 - 156 (Temporary Injunction)',
    summary: 'Iyyata qabeenyi falmii irra jiru akka hin gurguramne ykn hin jijjiiramne dhorkuuf dhiyaatu.',
    body: `MANA MURTII ____________________ TIif
Lakkoofsa Galmee: ____________________
Iyyataa: ________________________
Deebii Kennaa: ___________________

IYYATA AJAAJA DHORKAA YEROO (SDFHH Kwt. 154-156)
1. Sababa Ariifachiisaa: Qabeenyi/lafti falmii jala jiru hanga murtii dhumaatti yoo hin dhorkamne miidhaa hin deebine (irreparable injury) ni qaqqabsiisa.
2. Ragaa Deeggarsaa fi Kaffaltii (Dambii Kaffaltii Abbaa Seerummaa): Nagaheen kaffaltii dhorkaa dhiyaateera.
3. Gaaffii: Hanga falmiin xumuramutti ajajni dhorkaa akka bahu kabajaan gaafanna.

Mallattoo Iyyataa: ____________________`,
  },
];

export function safeEmbedJsonInHtmlScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function generateSingleFileCassationHtml(options: SingleHtmlExportOptions): string {
  const { cases, instruments = FEDERAL_REFERENCE_INSTRUMENTS } = options;

  // Compact 9-tuple format keeps all 4,300+ cases compact & offline-ready:
  // [fileNumber, volume, jurisdiction('o'|'f'), category, decisionDate, partiesOm, issueOm, principleOm, statutesJoined]
  const compactCases = cases.map((c) => [
    c.fileNumber,
    c.volume,
    c.courtJurisdiction === 'oromia' ? 'o' : 'f',
    c.category,
    c.decisionDate,
    c.parties.om,
    c.legalIssue.om,
    c.bindingPrinciple.om,
    c.statutoryProvisions.join('; '),
  ]);

  const compactArticles = instruments.flatMap((inst) =>
    inst.verifiedArticles.map((art) => [
      inst.title.om,
      inst.canonicalNumber,
      inst.jurisdiction,
      art.articleNumber,
      art.title.om,
      art.ruleSummary.om,
      (art.linkedCassationFiles || []).join(', '),
    ])
  );

  const casesJson = safeEmbedJsonInHtmlScript(compactCases);
  const articlesJson = safeEmbedJsonInHtmlScript(compactArticles);
  const templatesJson = safeEmbedJsonInHtmlScript(EMBEDDED_TEMPLATES);

  return `<!DOCTYPE html>
<html lang="om">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>SeeraAI Pro — Murteewwan Dhaddacha Ijibbaataa (Offline Single App)</title>
  <style>
    :root {
      --bg-page: #f4f6f9;
      --bg-header-start: #122136;
      --bg-header-end: #1c3150;
      --bg-card: #ffffff;
      --bg-card-subtle: #f8fafc;
      --text-main: #0f172a;
      --text-muted: #475569;
      --border-soft: #e2e8f0;
      --accent-blue: #1e40af;
      --accent-teal: #0f766e;
      --accent-gold: #b45309;
      --shadow-card: 0 2px 10px rgba(15, 23, 42, 0.05);
      --radius-lg: 18px;
      --radius-md: 14px;
      --font-scale: 1;
    }

    body.dark {
      --bg-page: #0b1120;
      --bg-header-start: #0f172a;
      --bg-header-end: #1e293b;
      --bg-card: #111827;
      --bg-card-subtle: #1e293b;
      --text-main: #f1f5f9;
      --text-muted: #94a3b8;
      --border-soft: #1f2937;
      --shadow-card: 0 4px 16px rgba(0, 0, 0, 0.35);
    }

    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html { font-size: calc(16px * var(--font-scale)); }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Segoe UI", Roboto, Arial, sans-serif;
      background-color: var(--bg-page);
      color: var(--text-main);
      line-height: 1.5;
      transition: background-color 0.2s ease, color 0.2s ease;
    }
    .app-shell { min-height: 100vh; display: flex; flex-direction: column; }

    .header {
      background: linear-gradient(135deg, var(--bg-header-start), var(--bg-header-end));
      color: #ffffff;
      padding: 16px 16px 26px 16px;
      border-bottom-left-radius: 22px;
      border-bottom-right-radius: 22px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.2);
    }
    .header-row {
      max-width: 960px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand-row { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .app-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.24);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .header-title { margin: 0; font-size: 1.05rem; font-weight: 700; line-height: 1.28; }
    .header-subtitle { margin: 3px 0 0 0; font-size: 0.78rem; color: #cbd5e1; font-variant-numeric: tabular-nums; }
    .header-controls { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .ctrl-btn {
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.25);
      color: #ffffff;
      border-radius: 10px;
      height: 36px;
      min-width: 36px;
      padding: 0 10px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
    }

    .search-wrap { max-width: 960px; width: 100%; margin: -18px auto 0 auto; padding: 0 16px; position: relative; z-index: 10; }
    .search-box {
      background: var(--bg-card);
      border: 1px solid var(--border-soft);
      border-radius: var(--radius-md);
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1);
      display: flex;
      align-items: center;
      padding: 4px 12px;
      gap: 10px;
    }
    .search-input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text-main);
      font-size: 0.94rem;
      padding: 10px 0;
      outline: none;
      min-width: 0;
    }
    .clear-btn {
      display: none;
      background: var(--bg-card-subtle);
      color: var(--text-muted);
      border: none;
      border-radius: 50%;
      width: 26px;
      height: 26px;
      cursor: pointer;
      font-weight: 700;
    }
    .clear-btn.visible { display: inline-flex; align-items: center; justify-content: center; }

    .content { max-width: 960px; width: 100%; margin: 18px auto 36px auto; padding: 0 16px; flex: 1; }
    .section-head-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 18px 0 12px 0; }
    .section-head { font-size: 0.96rem; font-weight: 700; margin: 0; }
    .primary-pill-btn {
      background: var(--accent-teal);
      color: #ffffff;
      border: none;
      border-radius: 10px;
      padding: 8px 13px;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
    }

    .featured-card {
      width: 100%;
      background: var(--bg-card);
      border: 1px solid var(--border-soft);
      border-radius: var(--radius-lg);
      padding: 16px;
      box-shadow: var(--shadow-card);
      display: flex;
      align-items: center;
      gap: 14px;
      cursor: pointer;
      text-align: left;
      color: inherit;
      margin-bottom: 14px;
    }
    .icon-badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-weight: 800;
      font-size: 1rem;
      flex-shrink: 0;
    }
    .card-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    @media (min-width: 720px) { .card-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    .menu-card {
      background: var(--bg-card);
      border: 1px solid var(--border-soft);
      border-radius: var(--radius-lg);
      padding: 15px 14px;
      box-shadow: var(--shadow-card);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      cursor: pointer;
      text-align: left;
      color: inherit;
      min-height: 112px;
    }
    .menu-card:hover, .featured-card:hover { border-color: #d97706; }
    .card-title { font-size: 0.92rem; font-weight: 700; margin: 0; line-height: 1.3; }
    .card-sub { font-size: 0.76rem; color: var(--text-muted); margin: 4px 0 0 0; font-variant-numeric: tabular-nums; }
    .hidden-card { display: none !important; }

    .direct-results {
      background: var(--bg-card);
      border: 1px solid var(--border-soft);
      border-radius: var(--radius-lg);
      padding: 14px;
      margin-bottom: 16px;
      display: none;
    }
    .direct-results.visible { display: block; }
    .item-box {
      background: var(--bg-card-subtle);
      border: 1px solid var(--border-soft);
      border-radius: 12px;
      padding: 12px;
      margin-top: 8px;
    }
    .item-box h4 { margin: 0 0 4px 0; font-size: 0.88rem; }
    .item-box p { margin: 0; font-size: 0.8rem; color: var(--text-muted); }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.72);
      display: none;
      align-items: flex-end;
      justify-content: center;
      z-index: 60;
      padding: 12px;
    }
    .modal-backdrop.open { display: flex; }
    @media (min-width: 640px) { .modal-backdrop { align-items: center; } }
    .modal-sheet {
      background: var(--bg-card);
      color: var(--text-main);
      width: 100%;
      max-width: 720px;
      max-height: 90vh;
      border-radius: 20px;
      border: 1px solid var(--border-soft);
      box-shadow: 0 22px 48px rgba(0, 0, 0, 0.4);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      border-bottom: 1px solid var(--border-soft);
      gap: 10px;
    }
    .modal-title { margin: 0; font-size: 1rem; font-weight: 700; }
    .close-btn {
      background: var(--bg-card-subtle);
      color: var(--text-main);
      border: 1px solid var(--border-soft);
      border-radius: 10px;
      width: 34px;
      height: 34px;
      font-size: 1.1rem;
      cursor: pointer;
    }
    .modal-body { padding: 16px 18px 22px 18px; overflow-y: auto; }
    .field-label { display: block; font-size: 0.78rem; font-weight: 700; margin: 10px 0 4px 0; color: var(--text-muted); }
    .field-input, .field-select, .field-textarea {
      width: 100%;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--border-soft);
      background: var(--bg-card-subtle);
      color: var(--text-main);
      font-family: inherit;
      font-size: 0.88rem;
    }
    .btn {
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid var(--border-soft);
      background: var(--bg-card);
      color: var(--text-main);
    }
    .btn-primary { background: var(--accent-blue); color: #ffffff; border-color: var(--accent-blue); }
    .btn-gold { background: #d97706; color: #ffffff; border-color: #d97706; }
    .btn-danger { color: #dc2626; border-color: rgba(220, 38, 38, 0.35); }
    .btn-confirm { background: #dc2626; color: #ffffff; border-color: #dc2626; }
    .row-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .pdf-frame { width: 100%; height: 62vh; border: 1px solid var(--border-soft); border-radius: 12px; background: #ffffff; margin-top: 10px; }
    .pre-text { white-space: pre-wrap; font-size: 0.8rem; background: var(--bg-card-subtle); border: 1px solid var(--border-soft); border-radius: 12px; padding: 12px; margin-top: 8px; }
    .footer-note { text-align: center; font-size: 0.76rem; color: var(--text-muted); margin-top: 24px; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <div class="app-shell">
    <header class="header">
      <div class="header-row">
        <div class="brand-row">
          <div class="app-icon" aria-hidden="true">⚖️</div>
          <div>
            <h1 class="header-title">SeeraAI Pro — Murteewwan Dhaddacha Ijibbaataa</h1>
            <p class="header-subtitle" id="headerStats">Offline Single-HTML App</p>
          </div>
        </div>
        <div class="header-controls">
          <button type="button" class="ctrl-btn" id="fontDecBtn" title="Qubee xiqqeessi">A-</button>
          <button type="button" class="ctrl-btn" id="fontIncBtn" title="Qubee guddisi">A+</button>
          <button type="button" class="ctrl-btn" id="themeBtn" title="Light / Dark">Dark</button>
        </div>
      </div>
    </header>

    <div class="search-wrap">
      <div class="search-box">
        <span aria-hidden="true">🔍</span>
        <input type="text" id="globalSearch" class="search-input" placeholder="Lakk. galmee, keewwata, PDF, ykn yaadannoo barbaadi..." />
        <button type="button" id="clearSearchBtn" class="clear-btn" aria-label="Haqi">×</button>
      </div>
    </div>

    <main class="content">
      <div id="directSearchBox" class="direct-results"></div>

      <section id="secDecisions">
        <div class="section-head-row">
          <h2 class="section-head">Murteewwan &amp; Keewwata Seeraa</h2>
          <button type="button" class="primary-pill-btn" id="quickAddPdfBtn">+ PDF Dabali</button>
        </div>

        <button type="button" class="featured-card searchable-card" data-id="published" data-keywords="murteewwan ijibbaataa maxxanfaman published federal oromia">
          <div class="icon-badge" style="background:#d97706;">📚</div>
          <div>
            <div class="card-title">Murteewwan Ijibbaataa Maxxanfaman</div>
            <p class="card-sub" id="sub_published">Lakkaa'aa jira...</p>
          </div>
        </button>

        <div class="card-grid">
          <button type="button" class="menu-card searchable-card" data-id="criminal" data-keywords="yakka criminal adabbii sdfy">
            <div class="icon-badge" style="background:#dc2626;">⚖</div>
            <div>
              <h3 class="card-title">Maxxansa Addaa Yakkaa</h3>
              <p class="card-sub" id="sub_criminal">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="seven_judges" data-keywords="abbootii seeraa 7 seven judges">
            <div class="icon-badge" style="background:#7c3aed;">🏛</div>
            <div>
              <h3 class="card-title">Murteewwan Abbootii Seeraa 7</h3>
              <p class="card-sub" id="sub_seven_judges">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="women_children" data-keywords="daa'imman dubartoota maatii family children women">
            <div class="icon-badge" style="background:#be185d;">👩</div>
            <div>
              <h3 class="card-title">Maxxansa Addaa Daa'immanii fi Dubartootaa</h3>
              <p class="card-sub" id="sub_women_children">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="unpublished" data-keywords="hin maxxanfamne unpublished pdf">
            <div class="icon-badge" style="background:#b45309;">📁</div>
            <div>
              <h3 class="card-title">Murteewwan Hin Maxxanfamne</h3>
              <p class="card-sub" id="sub_unpublished">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="hof" data-keywords="mana maree federeeshinii heera constitutional hof">
            <div class="icon-badge" style="background:#2563eb;">📜</div>
            <div>
              <h3 class="card-title">Murteewwan Mana Maree Federeeshinii</h3>
              <p class="card-sub" id="sub_hof">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="by_article" data-keywords="keewwataan barbaadi statute article code">
            <div class="icon-badge" style="background:#059669;">📖</div>
            <div>
              <h3 class="card-title">Keewwataan Barbaadi</h3>
              <p class="card-sub" id="sub_by_article">Tumaalee Mirkanaa'oo</p>
            </div>
          </button>
        </div>
      </section>

      <section id="secTools">
        <div class="section-head-row">
          <h2 class="section-head">Meeshaalee Seeraa</h2>
        </div>

        <div class="card-grid">
          <button type="button" class="menu-card searchable-card" data-id="forms" data-keywords="unkaalee himannaa foormii templates">
            <div class="icon-badge" style="background:#0f766e;">📝</div>
            <div>
              <h3 class="card-title">Unkaalee Himannaa</h3>
              <p class="card-sub" id="sub_forms">Unkaalee Seeraa</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="fee_calc" data-keywords="herrega kaffaltii abbaa seerummaa dambii 2015">
            <div class="icon-badge" style="background:#16a34a;">💰</div>
            <div>
              <h3 class="card-title">Herrega Kaffaltii Abbaa Seerummaa</h3>
              <p class="card-sub">Dambii Oromiyaa 2015/2016</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="notes" data-keywords="yaadannoo koo notes galmee">
            <div class="icon-badge" style="background:#0284c7;">🗒</div>
            <div>
              <h3 class="card-title">Yaadannoo Koo</h3>
              <p class="card-sub" id="sub_notes">0 Yaadannoo</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="about" data-keywords="waa'ee keenya madda seeraa offline">
            <div class="icon-badge" style="background:#1d4ed8;">ℹ</div>
            <div>
              <h3 class="card-title">Waa'ee Baafataa &amp; Madda</h3>
              <p class="card-sub">Offline Index + IndexedDB</p>
            </div>
          </button>
        </div>
      </section>

      <p class="footer-note" id="footerNote">SeeraAI Pro • Single-HTML Offline App</p>
    </main>
  </div>

  <div class="modal-backdrop" id="modalBackdrop" role="dialog" aria-modal="true">
    <div class="modal-sheet">
      <div class="modal-header">
        <h3 class="modal-title" id="modalTitle">Kutaa</h3>
        <button type="button" class="close-btn" id="closeModalBtn" aria-label="Cufi">×</button>
      </div>
      <div class="modal-body" id="modalBody"></div>
    </div>
  </div>

  <script>
    (function () {
      // Embedded verified records from SEERAAI PRO
      // Case tuple: [fileNumber, volume, court('o'|'f'), category, decisionDate, partiesOm, issueOm, principleOm, statutes]
      const RAW_CASES = ${casesJson};
      // Article tuple: [instTitle, canonicalNum, jurisdiction, articleNum, title, ruleSummary, linkedFiles]
      const RAW_ARTICLES = ${articlesJson};
      const TEMPLATES = ${templatesJson};

      const CASES = RAW_CASES.map(function (r, idx) {
        return {
          idx: idx,
          fn: String(r[0] || ''),
          vol: Number(r[1] || 0),
          court: r[2] === 'o' ? 'Oromiyaa (MMWO)' : 'Federaala (MMWF)',
          cat: String(r[3] || 'other'),
          date: String(r[4] || ''),
          parties: String(r[5] || ''),
          issue: String(r[6] || ''),
          principle: String(r[7] || ''),
          statutes: String(r[8] || '')
        };
      });

      const ARTICLES = RAW_ARTICLES.map(function (a, idx) {
        return {
          idx: idx,
          inst: String(a[0] || ''),
          num: String(a[1] || ''),
          jur: String(a[2] || ''),
          art: String(a[3] || ''),
          title: String(a[4] || ''),
          summary: String(a[5] || ''),
          linked: String(a[6] || '')
        };
      });

      const STORAGE_THEME = 'seeraai_theme';
      const STORAGE_SCALE = 'seeraai_font_scale';
      const STORAGE_NOTES = 'seeraai_notes';
      const DB_NAME = 'seeraai_pdf_db';
      const STORE_NAME = 'pdfs';

      const CAT_LABELS = {
        published: 'Murteewwan Ijibbaataa Maxxanfaman',
        criminal: 'Maxxansa Addaa Yakkaa',
        seven_judges: 'Murteewwan Abbootii Seeraa 7',
        women_children: "Maxxansa Addaa Daa'immanii fi Dubartootaa",
        unpublished: 'Murteewwan Hin Maxxanfamne',
        hof: 'Murteewwan Mana Maree Federeeshinii',
        forms: 'Unkaalee Himannaa'
      };

      let fontScale = 1;
      let notes = [];
      let pdfListCache = [];
      let pdfDb = null;
      let activePreviewUrl = null;
      let pendingDeletePdfId = null;
      let pendingDeleteNoteId = null;

      function escapeHtml(str) {
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

      // Theme & Font Scale
      const themeBtn = document.getElementById('themeBtn');
      function applyTheme(mode) {
        const dark = mode === 'dark';
        document.body.classList.toggle('dark', dark);
        themeBtn.textContent = dark ? 'Light' : 'Dark';
      }
      applyTheme(safeGet(STORAGE_THEME) || 'light');
      themeBtn.addEventListener('click', function () {
        const next = document.body.classList.contains('dark') ? 'light' : 'dark';
        applyTheme(next);
        safeSet(STORAGE_THEME, next);
      });

      const savedScale = parseFloat(safeGet(STORAGE_SCALE) || '1');
      if (!Number.isNaN(savedScale)) fontScale = Math.min(1.25, Math.max(0.85, savedScale));
      document.documentElement.style.setProperty('--font-scale', fontScale.toFixed(2));
      function updateScale(delta) {
        fontScale = Math.min(1.25, Math.max(0.85, +(fontScale + delta).toFixed(2)));
        document.documentElement.style.setProperty('--font-scale', fontScale.toFixed(2));
        safeSet(STORAGE_SCALE, String(fontScale));
      }
      document.getElementById('fontDecBtn').addEventListener('click', function () { updateScale(-0.08); });
      document.getElementById('fontIncBtn').addEventListener('click', function () { updateScale(0.08); });

      // Notes Persistence
      try { notes = JSON.parse(safeGet(STORAGE_NOTES) || '[]') || []; } catch (e) { notes = []; }

      // IndexedDB PDF Vault
      function openPdfDB() {
        return new Promise(function (resolve, reject) {
          if (pdfDb) { resolve(pdfDb); return; }
          if (!window.indexedDB) { reject(new Error('IndexedDB hin deggeramu')); return; }
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = function (e) {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
          };
          req.onsuccess = function (e) { pdfDb = e.target.result; resolve(pdfDb); };
          req.onerror = function () { reject(req.error); };
        });
      }

      function getAllPdfs() {
        return openPdfDB().then(function (db) {
          return new Promise(function (resolve) {
            const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll();
            req.onsuccess = function () {
              pdfListCache = (req.result || []).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
              resolve(pdfListCache);
            };
            req.onerror = function () { pdfListCache = []; resolve([]); };
          });
        }).catch(function () { pdfListCache = []; return []; });
      }

      function addPdfRecord(rec) {
        return openPdfDB().then(function (db) {
          return new Promise(function (resolve, reject) {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(rec);
            tx.oncomplete = function () { resolve(rec); };
            tx.onerror = function () { reject(tx.error); };
          });
        });
      }

      function deletePdfRecord(id) {
        return openPdfDB().then(function (db) {
          return new Promise(function (resolve, reject) {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).delete(id);
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { reject(tx.error); };
          });
        });
      }

      function filterCategoryCases(catId) {
        if (catId === 'published') return CASES.filter(function (c) { return c.vol >= 1; });
        if (catId === 'criminal') {
          return CASES.filter(function (c) {
            const t = (c.cat + ' ' + c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase();
            return c.cat === 'criminal' || t.includes('seera yakkaa') || t.includes('sdfy') || t.includes('criminal');
          });
        }
        if (catId === 'seven_judges') {
          return CASES.filter(function (c) {
            const t = (c.parties + ' ' + c.issue + ' ' + c.principle).toLowerCase();
            return t.includes('abbootii seeraa 7') || t.includes('seven judges') || t.includes('ሰባት ዳኞች');
          });
        }
        if (catId === 'women_children') {
          return CASES.filter(function (c) {
            const t = (c.cat + ' ' + c.issue + ' ' + c.principle).toLowerCase();
            return c.cat === 'family' || t.includes("daa'im") || t.includes('dubart') || t.includes('maatii') || t.includes('nafaqaa');
          });
        }
        if (catId === 'unpublished') {
          return CASES.filter(function (c) { return c.vol === 0; });
        }
        if (catId === 'hof') {
          return CASES.filter(function (c) {
            const t = (c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase();
            return t.includes('mana maree federeeshinii') || t.includes('hiika heeraa') || t.includes('house of federation');
          });
        }
        return [];
      }

      function updateDashboardCounts() {
        const pdfCounts = {};
        pdfListCache.forEach(function (p) { pdfCounts[p.category] = (pdfCounts[p.category] || 0) + 1; });

        ['published', 'criminal', 'seven_judges', 'women_children', 'unpublished', 'hof'].forEach(function (id) {
          const el = document.getElementById('sub_' + id);
          if (!el) return;
          const n = filterCategoryCases(id).length;
          const p = pdfCounts[id] || 0;
          el.textContent = n.toLocaleString() + ' Galmee Indexii · ' + p + ' PDF Offline';
        });

        document.getElementById('sub_by_article').textContent = ARTICLES.length + " Keewwata Mirkanaa'e";
        document.getElementById('sub_forms').textContent = TEMPLATES.length + ' Unkaalee · ' + (pdfCounts.forms || 0) + ' PDF';
        document.getElementById('sub_notes').textContent = notes.length + ' Yaadannoo';
        document.getElementById('headerStats').textContent =
          CASES.length.toLocaleString() + ' Galmee · ' + ARTICLES.length + ' Keewwata · ' + pdfListCache.length + ' PDF';
      }

      // Modal Helpers
      const modalBackdrop = document.getElementById('modalBackdrop');
      const modalTitle = document.getElementById('modalTitle');
      const modalBody = document.getElementById('modalBody');

      function revokePreviewUrl() {
        if (activePreviewUrl) {
          try { URL.revokeObjectURL(activePreviewUrl); } catch (e) {}
          activePreviewUrl = null;
        }
      }

      function openModal(title, html) {
        modalTitle.textContent = title;
        modalBody.innerHTML = html;
        modalBackdrop.classList.add('open');
      }

      function closeModal() {
        revokePreviewUrl();
        pendingDeletePdfId = null;
        pendingDeleteNoteId = null;
        modalBackdrop.classList.remove('open');
      }

      document.getElementById('closeModalBtn').addEventListener('click', closeModal);
      modalBackdrop.addEventListener('click', function (e) {
        if (e.target === modalBackdrop) closeModal();
      });

      function formatSize(bytes) {
        if (!bytes) return '0 B';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(2) + ' MB';
      }

      function renderCaseModal(caseObj) {
        openModal(
          'Galmee Lakk. ' + caseObj.fn,
          '<div class="item-box">' +
          '  <h4>' + escapeHtml(caseObj.court) + ' · Jildii ' + escapeHtml(String(caseObj.vol)) + ' · ' + escapeHtml(caseObj.date) + '</h4>' +
          '  <p><strong>Falmitoota:</strong> ' + escapeHtml(caseObj.parties) + '</p>' +
          '</div>' +
          '<div class="item-box"><h4>Ijoo Dubbii</h4><p>' + escapeHtml(caseObj.issue) + '</p></div>' +
          '<div class="item-box"><h4>Qajeeltoo Dirqisiisaa</h4><p>' + escapeHtml(caseObj.principle) + '</p></div>' +
          '<div class="item-box"><h4>Tumaalee Caqasaman</h4><p>' + escapeHtml(caseObj.statutes) + '</p></div>'
        );
      }

      function renderPdfViewer(pdf, returnCat) {
        revokePreviewUrl();
        const url = URL.createObjectURL(pdf.blob);
        activePreviewUrl = url;
        openModal(
          pdf.title || pdf.fileName,
          '<div class="row-actions">' +
          '  <button type="button" class="btn" id="backBtn">← Deebi\\'i</button>' +
          '  <a class="btn btn-primary" href="' + url + '" download="' + escapeHtml(pdf.fileName) + '" style="text-decoration:none;">⬇ Buufadhu</a>' +
          '</div>' +
          '<p class="card-sub">' + (pdf.caseNo ? 'Galmee ' + escapeHtml(pdf.caseNo) + ' · ' : '') + escapeHtml(formatSize(pdf.size)) + '</p>' +
          '<iframe class="pdf-frame" src="' + url + '" title="' + escapeHtml(pdf.title || pdf.fileName) + '"></iframe>'
        );
        document.getElementById('backBtn').addEventListener('click', function () {
          revokePreviewUrl();
          if (returnCat === 'all') renderAddPdfModal('published');
          else renderCategoryModal(returnCat);
        });
      }

      function renderPdfCards(container, items, returnCat) {
        if (!items.length) {
          container.innerHTML = '<p class="card-sub">Kutaa kana keessa faayilli PDF kuufame hin jiru.</p>';
          return;
        }
        container.innerHTML = items.map(function (p) {
          const delUi = pendingDeletePdfId === p.id
            ? '<button type="button" class="btn btn-confirm" data-act="confirm-del" data-id="' + escapeHtml(p.id) + '">Mirkaneessi</button>' +
              '<button type="button" class="btn" data-act="cancel-del" data-id="' + escapeHtml(p.id) + '">Dhiisi</button>'
            : '<button type="button" class="btn btn-danger" data-act="ask-del" data-id="' + escapeHtml(p.id) + '">Haqi</button>';

          return '<div class="item-box">' +
            '  <h4>' + escapeHtml(p.title || p.fileName) + '</h4>' +
            '  <p>' + (p.caseNo ? 'Galmee ' + escapeHtml(p.caseNo) + ' · ' : '') + escapeHtml(formatSize(p.size)) + ' · ' + escapeHtml(p.dateStr || '') + '</p>' +
            '  <div class="row-actions">' +
            '    <button type="button" class="btn btn-gold" data-act="view" data-id="' + escapeHtml(p.id) + '">Ilaali</button>' +
            '    <button type="button" class="btn" data-act="dl" data-id="' + escapeHtml(p.id) + '">Buufadhu</button>' +
                 delUi +
            '  </div>' +
            '</div>';
        }).join('');

        container.onclick = function (e) {
          const btn = e.target.closest('[data-act]');
          if (!btn) return;
          const act = btn.dataset.act;
          const id = btn.dataset.id;
          const rec = pdfListCache.find(function (x) { return x.id === id; });
          if (!rec) return;
          if (act === 'view') renderPdfViewer(rec, returnCat);
          else if (act === 'dl') {
            const url = URL.createObjectURL(rec.blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = rec.fileName || 'murtee.pdf';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
          } else if (act === 'ask-del') {
            pendingDeletePdfId = id;
            renderPdfCards(container, items, returnCat);
          } else if (act === 'cancel-del') {
            pendingDeletePdfId = null;
            renderPdfCards(container, items, returnCat);
          } else if (act === 'confirm-del') {
            pendingDeletePdfId = null;
            deletePdfRecord(id).then(getAllPdfs).then(function () {
              updateDashboardCounts();
              if (returnCat === 'all') renderAddPdfModal('published');
              else renderCategoryModal(returnCat);
            });
          }
        };
      }

      function renderAddPdfModal(defaultCat) {
        const opts = Object.keys(CAT_LABELS).map(function (k) {
          return '<option value="' + k + '"' + (k === defaultCat ? ' selected' : '') + '>' + escapeHtml(CAT_LABELS[k]) + '</option>';
        }).join('');

        openModal(
          'PDF Murtee Offline Dabali',
          '<label class="field-label">Kutaa Murtee Filadhu</label>' +
          '<select id="pdfCat" class="field-select">' + opts + '</select>' +
          '<label class="field-label">Mata-duree (dirqama miti)</label>' +
          '<input id="pdfTitle" class="field-input" placeholder="Fkn: Falmii Lafa Qonnaa" />' +
          '<label class="field-label">Lakkoofsa Galmee (dirqama miti)</label>' +
          '<input id="pdfCaseNo" class="field-input" placeholder="Fkn: 378431" />' +
          '<label class="field-label">Faayila .pdf Filadhu (max 50 MB)</label>' +
          '<input id="pdfFiles" type="file" accept="application/pdf,.pdf" multiple class="field-input" />' +
          '<div class="row-actions"><button type="button" class="btn btn-primary" id="savePdfBtn">Kuusi (Offline)</button></div>' +
          '<div id="pdfStatus" class="card-sub" style="margin-top:8px;"></div>' +
          '<div id="allPdfContainer" style="margin-top:12px;"></div>'
        );

        renderPdfCards(document.getElementById('allPdfContainer'), pdfListCache, 'all');

        document.getElementById('savePdfBtn').addEventListener('click', function () {
          const files = Array.from(document.getElementById('pdfFiles').files || []);
          const st = document.getElementById('pdfStatus');
          if (!files.length) { st.textContent = 'Maaloo dura faayila PDF filadhu.'; return; }
          for (let i = 0; i < files.length; i++) {
            const f = files[i];
            if (!f.name.toLowerCase().endsWith('.pdf') && f.type !== 'application/pdf') {
              st.textContent = 'Faayilli "' + f.name + '" PDF miti.';
              return;
            }
            if (f.size <= 0 || f.size > 50 * 1024 * 1024) {
              st.textContent = 'Guddinni faayilaa sirrii miti (max 50 MB).';
              return;
            }
          }
          const cat = document.getElementById('pdfCat').value;
          const title = document.getElementById('pdfTitle').value.trim();
          const caseNo = document.getElementById('pdfCaseNo').value.trim();
          const dateStr = new Date().toLocaleDateString('en-GB');
          Promise.all(files.map(function (file, idx) {
            return addPdfRecord({
              id: 'pdf_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 6),
              category: cat,
              title: files.length === 1 && title ? title : file.name.replace(/\\.pdf$/i, ''),
              caseNo: caseNo,
              fileName: file.name,
              size: file.size,
              dateStr: dateStr,
              createdAt: Date.now() + idx,
              blob: file
            });
          })).then(getAllPdfs).then(function () {
            updateDashboardCounts();
            renderAddPdfModal(cat);
          });
        });
      }

      function renderCategoryModal(catId) {
        const catPdfs = pdfListCache.filter(function (p) { return p.category === catId; });
        const catCases = filterCategoryCases(catId);

        let formsHtml = '';
        if (catId === 'forms') {
          formsHtml = '<div><h4 style="margin:12px 0 6px 0; font-size:0.9rem;">Unkaalee Qophaa\\'oo (' + TEMPLATES.length + ')</h4>' +
            TEMPLATES.map(function (t) {
              return '<div class="item-box"><h4>' + escapeHtml(t.title) + '</h4><p>' + escapeHtml(t.basis) + '</p>' +
                '<pre class="pre-text">' + escapeHtml(t.body) + '</pre></div>';
            }).join('') + '</div>';
        }

        openModal(
          CAT_LABELS[catId] || 'Kutaa',
          '<div class="row-actions">' +
          '  <button type="button" class="btn btn-gold" id="catAddPdfBtn">+ PDF Dabali</button>' +
          '</div>' +
          '<h4 style="margin:14px 0 6px 0; font-size:0.9rem;">PDF Offline (' + catPdfs.length + ')</h4>' +
          '<div id="catPdfContainer"></div>' +
          formsHtml +
          (catId !== 'forms'
            ? '<div style="margin-top:14px;">' +
              '  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">' +
              '    <h4 style="margin:0; font-size:0.9rem;">Murteewwan Indexii (' + catCases.length + ')</h4>' +
              '    <input id="catCaseSearch" class="field-input" style="max-width:240px;" placeholder="Lakk. galmee calali..." />' +
              '  </div>' +
              '  <div id="catCasesList"></div>' +
              '</div>'
            : '')
        );

        renderPdfCards(document.getElementById('catPdfContainer'), catPdfs, catId);
        document.getElementById('catAddPdfBtn').addEventListener('click', function () { renderAddPdfModal(catId); });

        if (catId !== 'forms') {
          const listEl = document.getElementById('catCasesList');
          function drawCases(filterQ) {
            const q = (filterQ || '').trim().toLowerCase();
            const hits = !q ? catCases : catCases.filter(function (c) {
              return (c.fn + ' ' + c.parties + ' ' + c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase().includes(q);
            });
            if (!hits.length) {
              listEl.innerHTML = '<p class="card-sub" style="margin-top:8px;">Galmeen indexii argame hin jiru.</p>';
              return;
            }
            listEl.innerHTML = hits.slice(0, 60).map(function (c) {
              return '<div class="item-box">' +
                '  <h4>Galmee Lakk. ' + escapeHtml(c.fn) + ' · Jildii ' + escapeHtml(String(c.vol)) + ' · ' + escapeHtml(c.court) + '</h4>' +
                '  <p><strong>' + escapeHtml(c.parties) + '</strong></p>' +
                '  <p style="margin-top:4px;">' + escapeHtml(c.principle) + '</p>' +
                '  <div class="row-actions"><button type="button" class="btn btn-primary" data-case-idx="' + c.idx + '">Murtii Guutuu Ilaali</button></div>' +
                '</div>';
            }).join('');
          }
          drawCases('');
          listEl.onclick = function (e) {
            const b = e.target.closest('[data-case-idx]');
            if (!b) return;
            const c = CASES[Number(b.dataset.caseIdx)];
            if (c) renderCaseModal(c);
          };
          const searchInp = document.getElementById('catCaseSearch');
          if (searchInp) searchInp.addEventListener('input', function () { drawCases(searchInp.value); });
        }
      }

      function renderByArticleModal() {
        openModal(
          'Keewwataan Barbaadi',
          '<input id="artSearchInp" class="field-input" placeholder="Lakkoofsa keewwataa ykn seera barreessi (fkn: 1723, 323, 6, 1156)..." />' +
          '<div id="artResults" style="margin-top:12px;"></div>'
        );
        const inp = document.getElementById('artSearchInp');
        const out = document.getElementById('artResults');
        function draw(qRaw) {
          const q = (qRaw || '').trim().toLowerCase().replace(/\\b(?:kwt|k|art|keeyyata)\\.?\\s*(\\d+)/gi, '$1');
          const toks = q ? q.split(/\\s+/).filter(Boolean) : [];
          const artHits = toks.length
            ? ARTICLES.filter(function (a) {
                const s = (a.inst + ' ' + a.num + ' ' + a.art + ' ' + a.title + ' ' + a.summary).toLowerCase();
                return toks.every(function (t) { return s.includes(t); });
              }).slice(0, 25)
            : ARTICLES.slice(0, 12);

          const caseHits = toks.length
            ? CASES.filter(function (c) {
                const s = (c.fn + ' ' + c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase();
                return toks.every(function (t) { return s.includes(t); });
              }).slice(0, 20)
            : [];

          let html = '<h4 style="margin:0 0 6px 0; font-size:0.88rem;">Tumaalee Seeraa (' + artHits.length + ')</h4>';
          html += artHits.length
            ? artHits.map(function (a) {
                return '<div class="item-box"><h4>' + escapeHtml(a.inst) + ' (' + escapeHtml(a.num) + ') · Kwt. ' + escapeHtml(a.art) + '</h4>' +
                  '<p><strong>' + escapeHtml(a.title) + '</strong> — ' + escapeHtml(a.summary) + '</p></div>';
              }).join('')
            : '<p class="card-sub">Keewwanni argame hin jiru.</p>';

          if (toks.length) {
            html += '<h4 style="margin:14px 0 6px 0; font-size:0.88rem;">Murteewwan Ijibbaataa (' + caseHits.length + ')</h4>';
            html += caseHits.length
              ? caseHits.map(function (c) {
                  return '<div class="item-box"><h4>Galmee Lakk. ' + escapeHtml(c.fn) + ' · Jildii ' + escapeHtml(String(c.vol)) + '</h4>' +
                    '<p>' + escapeHtml(c.principle) + '</p>' +
                    '<div class="row-actions"><button type="button" class="btn btn-primary" data-case-idx="' + c.idx + '">Bani</button></div></div>';
                }).join('')
              : '<p class="card-sub">Galmeen argame hin jiru.</p>';
          }
          out.innerHTML = html;
          out.onclick = function (e) {
            const b = e.target.closest('[data-case-idx]');
            if (!b) return;
            const c = CASES[Number(b.dataset.caseIdx)];
            if (c) renderCaseModal(c);
          };
        }
        draw('');
        inp.addEventListener('input', function () { draw(inp.value); });
      }

      // Authentic Oromia 2015/2016 Statutory Court Fee Engine
      function calcOromiaFee(opts) {
        if (opts.exemption !== 'none') {
          if (opts.exemption !== 'labor_under_100k' || opts.amount <= 100000) {
            return { total: 0, base: 0, breakdown: ['Bilisa (%100 Exempt)'] };
          }
        }
        let base = 0;
        const lines = [];
        if (opts.category === 'monetary') {
          const amt = Math.max(0, opts.amount);
          if (amt <= 20000) {
            base = Math.max(200, Math.round(amt * 0.10));
            lines.push('0 – 20,000 ETB (10%, xiqqaan 200): ' + base.toLocaleString() + ' ETB');
          } else {
            let rem = amt;
            const tiers = [
              ['0 – 20,000', 20000, 0.10],
              ['20,001 – 50,000', 30000, 0.08],
              ['50,001 – 100,000', 50000, 0.07],
              ['100,001 – 200,000', 100000, 0.06],
              ['200,001 – 500,000', 300000, 0.05],
              ['500,001 – 1,000,000', 500000, 0.04],
              ['1,000,000 oli', Infinity, 0.03]
            ];
            for (let i = 0; i < tiers.length && rem > 0; i++) {
              const seg = Math.min(rem, tiers[i][1]);
              const fee = Math.round(seg * tiers[i][2]);
              base += fee;
              lines.push(tiers[i][0] + ' (' + Math.round(tiers[i][2] * 100) + '%): ' + fee.toLocaleString() + ' ETB');
              rem -= seg;
            }
          }
        } else if (opts.category === 'non_monetary') {
          const fixed = { first_instance: 200, high_court: 300, supreme_court: 500, cassation: 600 };
          base = fixed[opts.level] || 200;
          lines.push('Kaffaltii Dhaabbataa (' + opts.level + '): ' + base + ' ETB');
        } else if (opts.category === 'appeal') {
          base = Math.max(200, Math.round((opts.lowerFee || 400) * 0.50));
          lines.push("Ol-iyyannoo (%50 kaffaltii jalaa): " + base.toLocaleString() + ' ETB');
        } else {
          base = 600;
          lines.push('Iyyata Dhaddacha Ijibbaataa (Dhaabbataa): 600 ETB');
        }
        const witnessFee = Math.max(0, opts.witnesses) * 50;
        const copyFee = Math.max(0, opts.pages) * 5;
        const injFee = opts.injunction ? 100 : 0;
        const extra = witnessFee + copyFee + injFee;
        if (extra > 0) lines.push('Tajaajila dabalataa (Ragaa/Koppii/Dhorkaa): ' + extra.toLocaleString() + ' ETB');
        return { total: base + extra, base: base, breakdown: lines };
      }

      function renderFeeCalcModal() {
        openModal(
          'Herrega Kaffaltii Abbaa Seerummaa (Dambii 2015/2016)',
          '<p class="card-sub">Bu’uura Dambii Kaffaltii Tajaajila Abbaa Seerummaa Manneen Murtii Oromiyaa Bara 2015/2016.</p>' +
          '<label class="field-label">Gosa Dhimmaa</label>' +
          '<select id="feeCat" class="field-select">' +
          '  <option value="monetary">Dhimma Maallaqaa (Graduated Tariff)</option>' +
          '  <option value="non_monetary">Dhimma Gatii Maallaqaa Hin Qabne</option>' +
          '  <option value="appeal">Ol-iyyannoo (%50 Kaffaltii Jalaa)</option>' +
          '  <option value="cassation">Dhaddacha Ijibbaataa (600 ETB)</option>' +
          '</select>' +
          '<label class="field-label">Sadarkaa Mana Murtii</label>' +
          '<select id="feeLevel" class="field-select">' +
          '  <option value="first_instance">Mana Murtii Aanaa (200 ETB)</option>' +
          '  <option value="high_court">Mana Murtii Ol\\'aanaa (300 ETB)</option>' +
          '  <option value="supreme_court">Mana Murtii Waliigalaa (500 ETB)</option>' +
          '  <option value="cassation">Dhaddacha Ijibbaataa (600 ETB)</option>' +
          '</select>' +
          '<label class="field-label">Gatii Maallaqa Falmii (ETB)</label>' +
          '<input id="feeAmount" type="number" min="0" value="50000" class="field-input" />' +
          '<label class="field-label">Kaffaltii Mana Murtii Jalaa (Ol-iyyannoof qofa)</label>' +
          '<input id="feeLower" type="number" min="0" value="400" class="field-input" />' +
          '<label class="field-label">Mirga Bilisaa (Exemption)</label>' +
          '<select id="feeExempt" class="field-select">' +
          '  <option value="none">Hin qabu (Idilee)</option>' +
          '  <option value="child_maintenance">Nafaqaa &amp; Mirga Daa\\'immanii</option>' +
          '  <option value="labor_under_100k">Himata Hojjetaa 100,000 ETB Gadi</option>' +
          '  <option value="poverty_legal_aid">Waraqaa Hiyyummaa Mirkanaa\\'e</option>' +
          '</select>' +
          '<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">' +
          '  <div><label class="field-label">Baay\\'ina Ragaa (x50 ETB)</label><input id="feeWit" type="number" min="0" value="0" class="field-input" /></div>' +
          '  <div><label class="field-label">Fuula Koppii (x5 ETB)</label><input id="feePages" type="number" min="0" value="0" class="field-input" /></div>' +
          '</div>' +
          '<label style="display:flex; align-items:center; gap:8px; margin-top:10px; font-size:0.82rem;">' +
          '  <input type="checkbox" id="feeInj" /> Ajaja Dhorkaa Yeroo (+100 ETB)</label>' +
          '<div class="row-actions"><button type="button" class="btn btn-primary" id="calcFeeBtn">Herregi</button></div>' +
          '<div id="feeOut"></div>'
        );

        function compute() {
          const amount = parseFloat(document.getElementById('feeAmount').value);
          const lowerFee = parseFloat(document.getElementById('feeLower').value);
          const out = document.getElementById('feeOut');
          if (Number.isNaN(amount) || amount < 0) {
            out.innerHTML = '<div class="item-box"><p style="color:#dc2626;">Maaloo hanga maallaqaa sirrii galchi.</p></div>';
            return;
          }
          const res = calcOromiaFee({
            category: document.getElementById('feeCat').value,
            level: document.getElementById('feeLevel').value,
            amount: amount,
            lowerFee: Number.isNaN(lowerFee) ? 400 : lowerFee,
            exemption: document.getElementById('feeExempt').value,
            witnesses: parseInt(document.getElementById('feeWit').value || '0', 10) || 0,
            pages: parseInt(document.getElementById('feePages').value || '0', 10) || 0,
            injunction: document.getElementById('feeInj').checked
          });
          out.innerHTML = '<div class="item-box"><h4>Waliigala Kaffaltii Abbaa Seerummaa: ' +
            res.total.toLocaleString() + ' ETB</h4>' +
            res.breakdown.map(function (b) { return '<p>• ' + escapeHtml(b) + '</p>'; }).join('') +
            '</div>';
        }
        document.getElementById('calcFeeBtn').addEventListener('click', compute);
        compute();
      }

      function renderNotesModal() {
        const listHtml = notes.length
          ? notes.map(function (n) {
              const delUi = pendingDeleteNoteId === n.id
                ? '<button type="button" class="btn btn-confirm" data-note-act="confirm" data-id="' + escapeHtml(n.id) + '">Mirkaneessi</button>' +
                  '<button type="button" class="btn" data-note-act="cancel" data-id="' + escapeHtml(n.id) + '">Dhiisi</button>'
                : '<button type="button" class="btn btn-danger" data-note-act="ask" data-id="' + escapeHtml(n.id) + '">Haqi</button>';
              return '<div class="item-box"><h4>' + escapeHtml(n.text) + '</h4>' +
                '<p>' + (n.caseNo ? 'Galmee ' + escapeHtml(n.caseNo) + ' · ' : '') + escapeHtml(n.dateStr || n.date || '') + '</p>' +
                '<div class="row-actions">' + delUi + '</div></div>';
            }).join('')
          : '<p class="card-sub" style="margin-top:10px;">Yaadannoon galmaa\\'e hin jiru.</p>';

        openModal(
          'Yaadannoo Koo (' + notes.length + ')',
          '<label class="field-label">Lakkoofsa Galmee (dirqama miti)</label>' +
          '<input id="noteCaseNo" class="field-input" placeholder="Fkn: 378431" />' +
          '<label class="field-label">Yaadannoo Haaraa</label>' +
          '<textarea id="noteTxt" rows="3" class="field-textarea" placeholder="Qabxii falmii barreessi..."></textarea>' +
          '<div class="row-actions"><button type="button" class="btn btn-primary" id="saveNoteBtn">Yaadannoo Kuusi</button></div>' +
          '<div id="notesListWrap" style="margin-top:12px;">' + listHtml + '</div>'
        );

        document.getElementById('saveNoteBtn').addEventListener('click', function () {
          const txt = document.getElementById('noteTxt').value.trim();
          const caseNo = document.getElementById('noteCaseNo').value.trim();
          if (!txt) return;
          notes.unshift({
            id: 'note_' + Date.now(),
            text: txt,
            caseNo: caseNo || undefined,
            dateStr: new Date().toLocaleDateString('en-GB')
          });
          safeSet(STORAGE_NOTES, JSON.stringify(notes));
          updateDashboardCounts();
          renderNotesModal();
        });

        document.getElementById('notesListWrap').addEventListener('click', function (e) {
          const b = e.target.closest('[data-note-act]');
          if (!b) return;
          const act = b.dataset.noteAct;
          const id = b.dataset.id;
          if (act === 'ask') { pendingDeleteNoteId = id; renderNotesModal(); }
          else if (act === 'cancel') { pendingDeleteNoteId = null; renderNotesModal(); }
          else if (act === 'confirm') {
            pendingDeleteNoteId = null;
            notes = notes.filter(function (n) { return n.id !== id; });
            safeSet(STORAGE_NOTES, JSON.stringify(notes));
            updateDashboardCounts();
            renderNotesModal();
          }
        });
      }

      // Global search across cards, embedded cases, articles, PDFs & notes
      const globalSearch = document.getElementById('globalSearch');
      const clearSearchBtn = document.getElementById('clearSearchBtn');
      const directSearchBox = document.getElementById('directSearchBox');
      const cards = Array.from(document.querySelectorAll('.searchable-card'));

      function handleGlobalSearch() {
        const q = globalSearch.value.trim().toLowerCase();
        clearSearchBtn.classList.toggle('visible', q.length > 0);

        cards.forEach(function (card) {
          const hay = (card.textContent + ' ' + (card.dataset.keywords || '')).toLowerCase();
          card.classList.toggle('hidden-card', Boolean(q) && !hay.includes(q));
        });

        if (!q) {
          directSearchBox.classList.remove('visible');
          directSearchBox.innerHTML = '';
          return;
        }

        const toks = q.split(/\\s+/).filter(Boolean);
        const caseHits = CASES.filter(function (c) {
          const hay = (c.fn + ' ' + c.parties + ' ' + c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase();
          return toks.every(function (t) { return hay.includes(t); });
        }).slice(0, 8);

        const pdfHits = pdfListCache.filter(function (p) {
          const hay = (p.title + ' ' + p.caseNo + ' ' + p.fileName).toLowerCase();
          return toks.every(function (t) { return hay.includes(t); });
        }).slice(0, 6);

        const noteHits = notes.filter(function (n) {
          return toks.every(function (t) { return (n.text + ' ' + (n.caseNo || '')).toLowerCase().includes(t); });
        }).slice(0, 6);

        if (!caseHits.length && !pdfHits.length && !noteHits.length) {
          directSearchBox.classList.add('visible');
          directSearchBox.innerHTML = '<p class="card-sub">Galmeen, PDF ykn yaadannoon "' + escapeHtml(q) + '" wal-simu hin argamne.</p>';
          return;
        }

        let html = '<h3 style="margin:0 0 6px 0; font-size:0.9rem;">Bu\\'aa Barbaachaa Kallattii</h3>';
        html += caseHits.map(function (c) {
          return '<div class="item-box"><h4>Galmee Lakk. ' + escapeHtml(c.fn) + ' · Jildii ' + escapeHtml(String(c.vol)) + '</h4>' +
            '<p>' + escapeHtml(c.principle) + '</p>' +
            '<div class="row-actions"><button type="button" class="btn btn-primary" data-search-case="' + c.idx + '">Bani</button></div></div>';
        }).join('');
        html += pdfHits.map(function (p) {
          return '<div class="item-box"><h4>PDF: ' + escapeHtml(p.title || p.fileName) + '</h4>' +
            '<div class="row-actions"><button type="button" class="btn btn-gold" data-search-pdf="' + escapeHtml(p.id) + '">Ilaali</button></div></div>';
        }).join('');
        html += noteHits.map(function (n) {
          return '<div class="item-box"><h4>Yaadannoo: ' + escapeHtml(n.text) + '</h4></div>';
        }).join('');

        directSearchBox.innerHTML = html;
        directSearchBox.classList.add('visible');
      }

      directSearchBox.addEventListener('click', function (e) {
        const cb = e.target.closest('[data-search-case]');
        if (cb) {
          const c = CASES[Number(cb.dataset.searchCase)];
          if (c) renderCaseModal(c);
          return;
        }
        const pb = e.target.closest('[data-search-pdf]');
        if (pb) {
          const p = pdfListCache.find(function (x) { return x.id === pb.dataset.searchPdf; });
          if (p) renderPdfViewer(p, 'all');
        }
      });

      globalSearch.addEventListener('input', handleGlobalSearch);
      clearSearchBtn.addEventListener('click', function () {
        globalSearch.value = '';
        handleGlobalSearch();
        globalSearch.focus();
      });

      document.getElementById('quickAddPdfBtn').addEventListener('click', function () { renderAddPdfModal('published'); });

      cards.forEach(function (card) {
        card.addEventListener('click', function () {
          const id = card.dataset.id;
          if (id === 'by_article') { renderByArticleModal(); return; }
          if (id === 'fee_calc') { renderFeeCalcModal(); return; }
          if (id === 'notes') { renderNotesModal(); return; }
          if (id === 'about') {
            openModal(
              "Waa'ee Baafataa & Madda Seeraa",
              '<div class="item-box"><h4>Madda Qabatamaa</h4><p>Appiin Single-HTML kun murteewwan dhugaa ' +
              CASES.length.toLocaleString() + ' fi keewwattoota mirkanaa\\'oo ' + ARTICLES.length +
              ' of keessaa qaba; faayiloonni PDF isin dabaltan ammoo offline IndexedDB keessatti kuufamu.</p></div>'
            );
            return;
          }
          renderCategoryModal(id);
        });
      });

      updateDashboardCounts();
      getAllPdfs().then(updateDashboardCounts);
    })();
  </script>
</body>
</html>
`;
}
