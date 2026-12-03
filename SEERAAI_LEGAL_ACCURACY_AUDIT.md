# SEERAAI PRO — Legal Answer Accuracy & Grounding Audit

**Audit Date:** 2026-12-02  
**Languages Verified:** Afaan Oromoo (`om`), Amharic (`am`), English (`en`)  

---

## 1. Source Hierarchy & Verification Policy
- Retrieval and prompt layers (`src/server/legal/legalSearch.ts`, `src/server/legal/legalPrompt.ts`, `server-app.ts`) preserve explicit authority tiers:
  1. Federal primary statutes & Constitution (`OROMIA_AND_FEDERAL_LEGISLATION_DB`, `SDFHH_ARTICLES_DATABASE`)
  2. Oromia regional laws & regulations
  3. Binding Federal & Regional Supreme Court Cassation decisions (`CASSATION_PRECEDENTS_DATA`, `CASSATION_VOL_1_TO_25_DATA` [742 records], `BINDING_STATUTORY_INTERPRETATIONS_DB`, `COMPACT_PRECEDENTS_DATA`)
  4. Ingested/authenticated institutional documents (`documentIngestionPipeline.ts`, `legalSourceWorkflowService.ts`)
  5. Secondary / Telegram archive posts (`MASTER_FILES` — explicitly kept distinct from official Negarit Gazeta URLs and toggleable via `includeTelegramArchive`).

---

## 2. Citation Validation & Query-Word Anchoring
- **Boundary-Safe Identifier Matching:** Verified in `tests/legal_citation_relevance.test.ts` Test #1 (`27` does not match `2027`; `6` does not match `62`).
- **Chained Article Bug Fixed:** Fixed `analyzeQueryTokens()` (`src/shared/legalKeywordMatcher.ts`) and `analyzeLegalQuestion()` (`src/server/legal/questionUnderstanding.ts`) so multi-article questions like `"kwt 2146 fi 2147"` extract both `2146` and `2147`.
- **Repeal Supersession & False Positive Fix:** Active Oromia Rural Land Proclamation `248/2015` continues to outrank repealed `130/1999`; also corrected `tests/legal_citation_relevance.test.ts` Test #4 where `id.includes('130')` previously false-matched newly indexed Cassation File No. `13002` (`stat_interp_13002`).
- **Query-Word Relevance Provenance:** Retrieved citations populate `matchedTerms` and `whyRelevant` explaining exact word, stem, and article/case matches (`tests/veteran_legal_grounding_and_trilingual.test.ts` Test #3; `tests/legal_citation_relevance.test.ts` Test #7).
- **Topic Isolation:** Verified that wrongful death / bee-attack tort queries (`kanniisa`, `beenyaa du'aa`, `2095`, `2146`, `baasii awwaalchaa`, `qallaba`) do NOT top-rank unrelated rural land expropriation proclamations (`tests/veteran_legal_grounding_and_trilingual.test.ts` Test #3).

---

## 3. Unsupported-Answer & Fabrication Prevention
- **Nonsense & Non-Existent Law Rejection:** Verified in both `tests/veteran_legal_grounding_and_trilingual.test.ts` Test #4 (`Labsii Lakk 9876543/2099 Keeyyata 999`) and `tests/legal_citation_relevance.test.ts` Test #7 (`Labsii Lakk 99999999/2099 kwt 8888`) — returns `verification: 'INSUFFICIENT_SOURCES'`, `citations: []`, and localized refusal stating insufficient verified sources.
- **Streaming Anti-Fabrication Directive:** `/api/legal/stream` (`server-app.ts`) now injects explicit `evidenceStatusDirective` (`NO_VERIFIED_SOURCES_RETRIEVED`) instructing the model never to guess proclamation numbers, article numbers, or Cassation file numbers when grounding is empty.
- **Deep Jurist Structure:** `legalPrompt.ts` enforces separation of supplied facts vs established facts, statutory text vs AI legal reasoning, statutory hierarchy, burden/standard of proof, limitation periods, and Federal vs Oromia differences.

---

## 4. Multilingual Quality (`om` / `am` / `en`)
- **Single-Language Strictness:** `tests/ai_output_language.test.ts` (10/10 PASS) confirms 3×3 input/output language adherence (`om`, `am`, `en`) without flipping output language to input language, and enforces invariant citation preservation (`withResponseLanguagePolicy`).
- **Simultaneous All-3-Languages (`Afaan Sadanuu`):** Verified via `extractTrilingualSeparatedVersions()` (`tests/veteran_legal_grounding_and_trilingual.test.ts` Test #6; `tests/foundational_glossary_and_history.test.ts` Test #5) and interactive tab switching in `StreamingLegalResponse.tsx` + `DocumentViewer.tsx`.
- **Terminology Consistency:** `foundationalLegalGlossary.ts` injects authoritative trilingual legal term mappings into both `legalPrompt.ts` and `/api/legal/stream`.

---

## 5. Known Accuracy Limitations
1. In the test sandbox, Gemini API requests hit quota cooldown (`[answerLegalQuestion] Gemini quota cooldown active; using deterministic legal engine`), so live generative LLM prose formatting against Gemini 4 / OpenAI could not be freshly sampled for subjective prose review.
2. Specific Civil Code 1960 article full verbatim texts beyond indexed records rely on retrieved summaries/provisions in `OROMIA_AND_FEDERAL_LEGISLATION_DB` / `CASSATION_VOL_1_TO_25_DATA`; when an article text is absent from the local/Firestore repository, the anti-fabrication guard intentionally refuses to invent verbatim statutory wording.
