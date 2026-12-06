# SEERAAI PRO — preliminary read-only source findings

**Status:** PRELIMINARY / SOURCE-REVIEW ONLY. No repository files were edited. No tests, build, emulator, live Firebase, production API, or production deployment were executed.

**Repository reviewed:** `ayee71/SEERAAI-`, branch `main` (GitHub source retrieval). A previously referenced branch `feature/permanent-legal-document-library` was not found by branch search; do not assume it exists.

## 1. Architecture and module location

- `package.json`: existing package `sai-ethio-legal-ai`, version `5.0.0`; React 19, Vite 8, Tailwind CSS 4, `@tailwindcss/vite`, `lucide-react`, Firebase 11, `html2canvas`, `jspdf`, `docx`.
- `src/App.tsx`: existing `safeLazy` view-loading pattern and `activeTab` view selection. Existing branches include `courtModules`, `templates`, `caseRuling`, and court personnel views.
- `src/components/Navbar.tsx`: desktop navigation items.
- `src/components/BottomNavbar.tsx`: mobile dock plus expandable “all sections” menu.
- Existing court-related views: `src/views/CourtModulesView.tsx`, `CourtPersonnelFolderView.tsx`, `CourtAIDashboardView.tsx`, `CaseRulingAnalysisView.tsx`, and `DocumentTemplatesView.tsx`.
- Existing print/export paths include `src/components/PrintView.tsx`, `src/components/PdfExportModal.tsx`, and `src/services/statuteExportService.ts`.
- Proposed module location after approval: `src/views/DoobbaaJudgmentCalculatorView.tsx`, loaded through `safeLazy` and `activeTab`; navigation additions in `Navbar.tsx` and `BottomNavbar.tsx`. Confirm all current tab IDs and the exact current branch before implementation.

## 2. Confirmed source-level risks

### 2.1 Synthetic Telegram archive generation — REMOVE from production legal authority path after approval

`src/data/telegramMasterArchive.ts` contains a loop that generates archive entries for every Telegram post number from 128 through 3428. For each generated entry it computes a made-up `fileNumber` using `130000 + postNum * 7`, assigns a post URL by concatenating the generated post number, and fills title/summary/principle/article fields by repeating a small static topic catalogue. These records are algorithmically generated, not individually retrieved/authenticated legal decisions.

The archive is consumed by `src/views/CassationLibraryView.tsx`, `src/components/TelegramArchiveSearch.tsx`, `src/hooks/useMergedPrecedents.ts`, `src/services/archiveAssistantService.ts`, and `src/server/legal/authoritativeLegalEngine.ts`. The authoritative engine also defaults to `MASTER_FILES[0]` when no matched precedent exists. This is a critical legal-answer/cassation-citation risk. Preserve authentic individually verified records; quarantine synthetic fixtures from user-facing search and all legal answer retrieval.

### 2.2 Hardcoded operational/demo records in court modules — REPAIR/REMOVE from live production presentation

`src/views/CourtModulesView.tsx` initializes local state with fixed sample audit logs, staff users, queue requests, TV screens, announcements, role definitions and sample templates. The records are not loaded from a real service in the visible initialization path. Unless every such section is explicitly labelled TEST/DEMO and isolated, they must not appear as live court operations or real staff data. Trace each state variable to its UI and actions before changing it.

### 2.3 Synthetic court case fallback — REPAIR, high priority

`src/services/courtCaseService.ts` defines `DEFAULT_CASE_DOCKETS` with fabricated-looking sample case numbers, names, parties, dates and petition summaries. More seriously, `assignCaseToJudgeInFirestore()` creates a new record when the requested Firestore case is missing, using `CR-2026/` plus a random number and placeholder claimant/respondent values (including `Claimant`, `Respondent`, `Obbo Tolaa`, `Adde Guutamaa`). It then continues with local cache updates and notification behavior even after the Firestore operation catch path. This can create misleading local records/notifications and potentially write a non-genuine case record. The approved repair should reject assignment for a missing case rather than invent a case; do not delete existing user records.

`DEFAULT_CASE_DOCKETS` appears imported in `CourtAIDashboardView.tsx` and `CourtroomAudioRecorder.tsx`; full usage/reachability needs further trace before removing the constant.

### 2.4 Document analysis false fallback — REPAIR, high priority

`src/services/api.ts`, function `analyzeLegalDocument()`, catches API errors and returns a fabricated fallback `analysis` string. The text says, in Afaan Oromoo, that the document was successfully uploaded and suggests its text exists in an index, even though the API call failed. It returns this as a normal `AnalyzeDocumentResponse` with `modelUsed: 'offline-fallback'`. This can make OCR/document extraction failure look like successful processing. Replace with an explicit error/partial-result shape; do not invent extracted text.

### 2.5 Missing document replaced with generated text — REPAIR, high priority

`src/services/courtDocuments.ts`, function `getCourtDocumentBlob()`, tries `dataUrl`, then Firebase Storage, but after both fail returns a newly generated text Blob containing metadata such as court, title, file name and date. That is not the original uploaded document. Do not present or download it as the stored original file. Return an explicit retrieval error instead.

### 2.6 Court document upload can be partially successful — REPAIR

`uploadCourtDocument()` uploads bytes to Firebase Storage and then writes Firestore metadata. If Firestore metadata persistence fails, it catches the error, attempts localStorage fallback and then continues. The Storage object may genuinely exist while the canonical Firestore record does not. UI must not announce full document registration/saving unless both required operations are complete. Preserve the object and record the partial state honestly; any reconciliation/deletion policy needs approval.

### 2.7 Static Telegram metrics and seed records — REMOVE from live status claims / BLOCKED pending provider verification

`src/services/telegramLegalService.ts` defines `MONITORED_CHANNELS` with hardcoded `totalHarvestedCount` values and `lastSyncDate: new Date().toISOString()` at module initialization. `src/services/telegramLegalHarvesterService.ts` exposes these as `totalPostsFound` and `lastScrapedTime`. It also maps `SEED_TELEGRAM_LEGAL_DOCS` into `HARVESTED_TELEGRAM_LEGAL_POSTS` with `isIngested: true`; `getStoredHarvestedPosts()` returns seeded data. These are not evidence of a successful live harvest or current synchronization. Keep live Telegram operations only when actual requests and provider status have been verified.

### 2.8 Legal-answer pipeline — mixed findings; further source-provenance review required

`src/server/legal/legalAnswerService.ts` contains a real server-side Gemini client using `GEMINI_API_KEY`, calls `searchLegalSources()`, and has an explicit `INSUFFICIENT_SOURCES` response when no source is retrieved. This is a sound control in the inspected function, but live Gemini connectivity and end-to-end behavior were not tested.

`src/server/legal/legalSearch.ts` maps `OROMIA_AND_FEDERAL_LEGISLATION_DB` entries into legal source records with `status: "VERIFIED"`, `sourceAuthenticityConfirmed: true`, a generic official Gazette source name and a hardcoded reviewer label. The origin, original source files, review evidence and actual source metadata for every local database item must be checked before such records are trusted. A generic hardcoded verification label is not proof of legal authenticity.

`src/server/legal/authoritativeLegalEngine.ts` has deterministic/template answer construction and uses `MASTER_FILES[0]` when no matching precedent exists. The exact live call path for this legacy engine was not fully established in this read-only pass; treat it as a high-priority audit target, not as proven active in every request.

### 2.9 OCR dependency — BLOCKED / not found in inspected dependency manifest

The inspected `package.json` contains `html2canvas`, `jspdf` and `lucide-react`; Tesseract.js was not found in the package manifest or repository search. Do not assume Tesseract is installed because the original HTML references it. Recheck the complete current branch and lockfile before any dependency changes.

## 3. Confirmed app-level dependencies for module integration

- Tailwind CSS in the app is v4, whereas the original HTML referenced Tailwind CDN v3.4.17. Do not load both frameworks; port styles to the existing app.
- The app already uses `lucide-react`; do not add a separate Lucide CDN.
- Use existing `safeLazy` + `activeTab` architecture rather than a new router if the current main-branch structure remains the same.
- Reuse existing print/export services after testing A4 output; do not add a separate standalone print site.
- No Doobbaa module component, new route, Firestore schema or new collection has been created in this review.

## 4. Security/data caveats

- `src/services/courtDocuments.ts` derives user context from Firebase Auth and custom token claims, but this frontend helper alone does not prove server-side authorization or active Firestore/Storage rule correctness.
- Live Firestore Rules, Storage Rules, claims, production Cloud Run configuration, provider secrets and institution isolation were not accessed or tested in this review.
- Existing court records must not be deleted or replaced while removing synthetic fallback paths.
- No rules, schema, user data, documents, storage objects, AI secrets or production configuration were changed.

## 5. Test/build status

- GitHub source-file retrieval: EXECUTED for selected files.
- Full repository checkout in the local runtime: NOT AVAILABLE in this review.
- `npm install`: NOT RUN.
- `npm run lint`: NOT RUN.
- `npm run build`: NOT RUN.
- Automated tests: NOT RUN.
- Firebase Emulator tests: NOT RUN.
- Live OpenAI/Gemini requests: NOT RUN.
- Live Telegram requests/webhook: NOT RUN.
- Live Firebase/Storage/Auth checks: NOT RUN.
- Production deployment: NOT RUN.

## 6. Current decision

**NOT READY — FUNCTIONALITY OR ACCURACY ISSUES REMAIN.**

This is a preliminary source-based status, not a complete application certification. The synthetic legal archive generation, false OCR/document-analysis fallback, generated substitute document Blob, sample court operations data and fabricated missing-case fallback require prioritized repair/removal after human approval. Legal-source provenance and runtime/security verification remain incomplete.
