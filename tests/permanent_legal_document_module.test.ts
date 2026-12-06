import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import JSZip from 'jszip';

import legalAnswerRoute from '../src/server/legal/legalAnswerRoute';
import { searchLegalSources } from '../src/server/legal/legalSearch';
import { synthesizeAuthoritativeLegalAnswer } from '../src/server/legal/authoritativeLegalEngine';
import { answerLegalQuestion } from '../src/server/legal/legalAnswerService';
import {
  addCustomLegalCategory,
  checkPotentialDuplicates,
  getLegalAuditHistory,
  getLegalSourceById,
  listLegalCategories,
  parseLegalSectionsFromText,
  reviewLegalSource,
} from '../src/server/legal/legalSourceWorkflowService';
import {
  DEFAULT_MAX_UPLOAD_BYTES,
  getIndexedChunksForSource,
  getMaxUploadBytes,
  ingestUploadedDocument,
  setMaxUploadBytes,
} from '../src/server/legal/documentIngestionPipeline';

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`FAIL: ${name}\n  -> ${err?.message || err}`);
  }
}

async function createMinimalDocxBuffer(paragraphText: string): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>'
  );
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:body>
        <w:p><w:r><w:t>${paragraphText}</w:t></w:r></w:p>
      </w:body>
    </w:document>`
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function createMinimalXlsxBuffer(cellText: string): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    'xl/sharedStrings.xml',
    `<?xml version="1.0" encoding="UTF-8"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>${cellText}</t></si></sst>`
  );
  zip.file(
    'xl/worksheets/sheet1.xml',
    '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row></sheetData></worksheet>'
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function createMinimalPptxBuffer(slideText: string): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    'ppt/slides/slide1.xml',
    `<?xml version="1.0" encoding="UTF-8"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${slideText}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function requestJson(
  server: http.Server,
  method: string,
  urlPath: string,
  body?: unknown
): Promise<{ status: number; json: any }> {
  const addr = server.address() as { port: number };
  const payload = body !== undefined ? JSON.stringify(body) : undefined;
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: urlPath,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode || 0, json: data ? JSON.parse(data) : null });
          } catch {
            resolve({ status: res.statusCode || 0, json: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function main() {
  console.log('--- SEERAAI PRO PERMANENT LEGAL DOCUMENT MODULE VERIFICATION ---\n');

  await runTest('1. Official Oromia Directive BBIFLB/132 (Qajeelfama 01/2009) is seeded verbatim and searchable', async () => {
    const seeded = await getLegalSourceById(null, 'oro_dir_01_2009_bbiflb_132');
    assert.ok(seeded, 'Seeded Qajeelfama 01/2009 must exist in library');
    assert.equal(seeded.status, 'VERIFIED');
    assert.equal(seeded.workflowStatus, 'PUBLISHED');
    assert.ok(seeded.sha256Checksum && seeded.sha256Checksum.length === 64, 'Must compute real SHA-256 hash');
    assert.ok((seeded.sections || []).length >= 10, 'Must parse numbered articles 1-15 into sections');
    assert.ok((seeded.relevantText || '').includes('darbiinsa yeroon kufaa ta\'a'), 'Must preserve exact Afaan Oromoo text');

    const searchRes = await searchLegalSources(null, {
      query: 'Qajeelfama 01/2009 waraqaan ragaa abbaa qabiyyummaa lafa baadiyyaa seeraan ala kenname',
      jurisdiction: 'oromia',
      mode: 'deep',
    });
    assert.equal(searchRes.ok, true);
    assert.ok(searchRes.results.some((r) => r.id === 'oro_dir_01_2009_bbiflb_132' || r.proclamationNumber?.includes('01/2009')));

    const synth = synthesizeAuthoritativeLegalAnswer({
      prompt: 'Waraqaan ragaa lafa baadiyyaa seeraan ala kenname Qajeelfama 01/2009 darbiinsa yeroo meeqa qaba?',
      language: 'om',
      targets: ['om'],
      noBillingMode: true,
    });
    assert.equal(synth.hasVerifiedEvidence, true);
    assert.ok(synth.text.includes('01/2009'), 'Must cite Directive 01/2009');
  });

  await runTest('2. All 15 official categories exist and admin can add custom categories', async () => {
    const cats = await listLegalCategories(null);
    assert.ok(cats.length >= 15, 'Must include all 15 official legal categories');
    const created = await addCustomLegalCategory(null, {
      name: 'Municipal Urban Lease Directives',
      uid: 'test_admin_1',
      role: 'admin',
      email: 'admin@saiethio.com',
    });
    assert.equal(created.name, 'Municipal Urban Lease Directives');
    const after = await listLegalCategories(null);
    assert.ok(after.some((c) => c.name === 'Municipal Urban Lease Directives'));
  });

  let createdDocxSourceId = '';
  let createdDocxSha = '';
  let createdDocxBase64 = '';

  await runTest('3. DOCX, XLSX, PPTX, TXT, legacy .doc, scanned TIFF/PNG, and corrupt PDF extraction behave honestly', async () => {
    // 3a. DOCX upload & sectioning
    const docxText =
      'Oromia Urban Land Lease Directive No. 77/2026\nArticle 1: Scope of Application\nThis directive regulates commercial plot auction procedures.\nArticle 2: Notice Period\nAuction notice must be published 15 days in advance.';
    const docxBuf = await createMinimalDocxBuffer(docxText);
    createdDocxBase64 = docxBuf.toString('base64');
    const docxJob = await ingestUploadedDocument(null, {
      title: 'Test Oromia Urban Lease Directive 77/2026',
      category: 'Oromia Regional Directives',
      jurisdiction: 'oromia',
      proclamationNumber: 'Directive 77/2026',
      fileName: 'urban_lease_77_2026.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileBase64: createdDocxBase64,
      verificationStatus: 'VERIFIED',
      isPublic: true,
      uploaderUid: 'admin_test_1',
      uploaderRole: 'admin',
    });
    assert.equal(docxJob.status, 'completed');
    assert.ok(docxJob.sourceId);
    createdDocxSourceId = docxJob.sourceId!;
    createdDocxSha = docxJob.sha256Checksum;
    const chunks = getIndexedChunksForSource(createdDocxSourceId);
    assert.ok(chunks.length >= 1, 'DOCX upload must produce indexed chunks');

    // 3b. XLSX extraction
    const xlsxBuf = await createMinimalXlsxBuffer('Proclamation 99/2026 Tax Schedule Rate 15%');
    const xlsxJob = await ingestUploadedDocument(null, {
      title: 'Test Tax Schedule XLSX',
      category: 'Federal Directives',
      jurisdiction: 'federal',
      fileName: 'tax_schedule.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      fileBase64: xlsxBuf.toString('base64'),
      uploaderUid: 'admin_test_1',
      uploaderRole: 'admin',
    });
    assert.ok(xlsxJob.status === 'completed' || xlsxJob.status === 'needs_review');
    const xlsxSrc = await getLegalSourceById(null, xlsxJob.sourceId!);
    assert.ok(xlsxSrc?.relevantText?.includes('Tax Schedule Rate 15%'));

    // 3c. PPTX extraction
    const pptxBuf = await createMinimalPptxBuffer('Cassation Slide Principle: Burden of Proof in Civil Suits');
    const pptxJob = await ingestUploadedDocument(null, {
      title: 'Test Judicial Seminar PPTX',
      category: 'Legal Research Papers',
      jurisdiction: 'federal',
      fileName: 'judicial_seminar.pptx',
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      fileBase64: pptxBuf.toString('base64'),
      uploaderUid: 'admin_test_1',
      uploaderRole: 'admin',
    });
    assert.ok(pptxJob.status === 'completed' || pptxJob.status === 'needs_review');
    const pptxSrc = await getLegalSourceById(null, pptxJob.sourceId!);
    assert.ok(pptxSrc?.relevantText?.includes('Burden of Proof'));

    // 3d. Scanned TIFF / PNG without API key flags human review & never fabricates text
    const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
    const tiffJob = await ingestUploadedDocument(null, {
      title: 'Scanned Court Order TIFF',
      category: 'Court Judgments',
      jurisdiction: 'oromia',
      fileName: 'court_order_scan.tiff',
      mimeType: 'image/tiff',
      fileBase64: fakePng.toString('base64'),
      uploaderUid: 'admin_test_1',
      uploaderRole: 'admin',
    });
    assert.equal(tiffJob.ocrApplied, true);
    assert.equal(tiffJob.needsHumanReview, true);

    // 3e. Corrupted PDF does not fabricate text
    const badPdf = Buffer.from('NOT_A_REAL_PDF_BINARY_CORRUPT');
    const pdfJob = await ingestUploadedDocument(null, {
      title: 'Corrupt PDF Sample',
      category: 'Federal Proclamations',
      jurisdiction: 'federal',
      fileName: 'corrupt_sample.pdf',
      mimeType: 'application/pdf',
      fileBase64: badPdf.toString('base64'),
      uploaderUid: 'admin_test_1',
      uploaderRole: 'admin',
    });
    assert.equal(pdfJob.needsHumanReview, true);
    assert.ok(pdfJob.warnings.length > 0, 'Corrupt PDF must report extraction warning');

    // 3f. Legacy .doc binary flags human review
    const legacyDoc = Buffer.from('BinaryHeader\x00\x01\x02Article 5 Land Possession Verification\x00\x00', 'utf8');
    const docJob = await ingestUploadedDocument(null, {
      title: 'Legacy Word .doc',
      category: 'Land Administration Documents',
      jurisdiction: 'oromia',
      fileName: 'legacy_land.doc',
      mimeType: 'application/msword',
      fileBase64: legacyDoc.toString('base64'),
      uploaderUid: 'admin_test_1',
      uploaderRole: 'admin',
    });
    assert.equal(docJob.needsHumanReview, true);
  });

  await runTest('4. Server-side file format validation and configurable max upload size reject invalid files', async () => {
    await assert.rejects(
      () =>
        ingestUploadedDocument(null, {
          fileName: 'malware.exe',
          mimeType: 'application/x-msdownload',
          textContent: 'MZ',
          uploaderUid: 'admin_1',
          uploaderRole: 'admin',
        }),
      /UNSUPPORTED_FILE_TYPE/
    );

    const originalMax = getMaxUploadBytes();
    try {
      setMaxUploadBytes(2048);
      const oversized = Buffer.alloc(4096, 'A');
      await assert.rejects(
        () =>
          ingestUploadedDocument(null, {
            fileName: 'huge.txt',
            mimeType: 'text/plain',
            fileBase64: oversized.toString('base64'),
            uploaderUid: 'admin_1',
            uploaderRole: 'admin',
          }),
        /FILE_TOO_LARGE/
      );
    } finally {
      setMaxUploadBytes(originalMax || DEFAULT_MAX_UPLOAD_BYTES);
    }
  });

  await runTest('5. Unavailable metadata stays "unknown", duplicate detection catches matches, and version control preserves history', async () => {
    const src = await getLegalSourceById(null, createdDocxSourceId);
    assert.ok(src);
    assert.equal(src.issuingInstitution, 'unknown');
    assert.equal(src.yearOfIssuance, 'unknown');

    const dup = checkPotentialDuplicates({
      sha256Checksum: createdDocxSha,
      documentNumber: 'Directive 77/2026',
      title: 'Test Oromia Urban Lease Directive 77/2026',
    });
    assert.equal(dup.hasDuplicate, true);
    assert.equal(dup.exactSha256Match?.id, createdDocxSourceId);

    // Re-uploading identical binary without allowNewVersion marks job as duplicate
    const dupJob = await ingestUploadedDocument(null, {
      title: 'Duplicate Attempt',
      category: 'Oromia Regional Directives',
      jurisdiction: 'oromia',
      fileName: 'urban_lease_77_2026.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileBase64: createdDocxBase64,
      uploaderUid: 'admin_test_1',
      uploaderRole: 'admin',
    });
    assert.equal(dupJob.status, 'duplicate');

    // Uploading v2 preserves v1
    const v2Job = await ingestUploadedDocument(null, {
      title: 'Test Oromia Urban Lease Directive 77/2026',
      category: 'Oromia Regional Directives',
      jurisdiction: 'oromia',
      fileName: 'urban_lease_77_2026_v2.txt',
      mimeType: 'text/plain',
      textContent:
        'Article 1: Amended Scope\nNotice period extended to 30 days under Amendment Directive 77/2026-Rev2.',
      allowNewVersion: true,
      targetSourceId: createdDocxSourceId,
      changeNote: 'Extended notice period from 15 days to 30 days',
      verificationStatus: 'VERIFIED',
      uploaderUid: 'admin_test_2',
      uploaderRole: 'admin',
    });
    assert.equal(v2Job.status, 'completed');
    const updatedSrc = await getLegalSourceById(null, createdDocxSourceId);
    assert.equal(updatedSrc?.versions?.length, 2, 'Must preserve both v1 and v2');
    assert.equal(updatedSrc?.versions?.[0].versionNumber, 1);
    assert.equal(updatedSrc?.versions?.[1].versionNumber, 2);

    const marked = await reviewLegalSource(null, {
      sourceId: createdDocxSourceId,
      action: 'MARK_AMENDED',
      reviewerUid: 'admin_test_2',
      reviewerRole: 'admin',
      reviewNotes: 'Marked amended after v2 notice extension',
    });
    assert.equal(marked.source.amendmentStatus, 'amended');

    const audit = await getLegalAuditHistory(null, 50);
    assert.ok(audit.some((a) => a.sourceId === createdDocxSourceId && a.action === 'SOURCE_VERSION_ADDED'));
  });

  await runTest('6. Newly published document is immediately searchable by AI engine & missing queries return MAADDI SEERAA GAHAA HIN JIRU.', async () => {
    const searchRes = await searchLegalSources(null, {
      query: 'Amendment Directive 77/2026-Rev2 30 days notice period',
      jurisdiction: 'oromia',
      mode: 'deep',
    });
    assert.equal(searchRes.ok, true);
    assert.ok(searchRes.results.some((r) => r.id === createdDocxSourceId), 'Newly published v2 doc must be immediately searchable');

    const missingAns = await answerLegalQuestion(
      null,
      {
        question: 'qqqzzz999888nonexistentlawcitation777666',
        language: 'om',
        outputLanguage: 'om',
        jurisdiction: 'both',
      },
      'test-req-missing'
    );
    assert.equal(missingAns.verification, 'INSUFFICIENT_SOURCES');
    assert.ok(missingAns.answer.includes('MAADDI SEERAA GAHAA HIN JIRU.'), 'Must emit exact insufficient sources gate');
  });

  await runTest('7. Unauthorized callers are blocked on new Permanent Document Library endpoints & unpublished/tenant docs', async () => {
    const confJob = await ingestUploadedDocument(null, {
      title: 'Confidential Court Bench Memo 88',
      category: 'Evidence and Legal Reference Documents',
      jurisdiction: 'oromia',
      fileName: 'bench_memo_88.txt',
      mimeType: 'text/plain',
      textContent: 'Confidential judicial bench deliberation memo.',
      isPublic: false,
      institutionId: 'court_east_shewa',
      verificationStatus: 'UNDER_REVIEW',
      uploaderUid: 'court_admin_1',
      uploaderRole: 'court_admin',
    });
    assert.ok(confJob.sourceId);

    const app = express();
    app.use(express.json());
    app.use('/api/legal', legalAnswerRoute);
    const server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      assert.equal((await requestJson(server, 'POST', '/api/legal/ingestion/upload', { fileName: 'x.txt' })).status, 401);
      assert.equal((await requestJson(server, 'POST', '/api/legal/categories', { name: 'Injected' })).status, 401);
      assert.equal((await requestJson(server, 'POST', `/api/legal/sources/${createdDocxSourceId}/versions`, { fileName: 'v3.txt' })).status, 401);
      assert.equal((await requestJson(server, 'GET', '/api/legal/audit')).status, 401);
      assert.equal((await requestJson(server, 'GET', '/api/legal/ingestion/config')).status, 401);
      assert.equal((await requestJson(server, 'GET', `/api/legal/sources/${confJob.sourceId}/content`)).status, 401);

      // Search must not leak confidential tenant document to public caller
      const publicSearch = await searchLegalSources(null, {
        query: 'Confidential judicial bench deliberation memo',
        jurisdiction: 'oromia',
      });
      assert.ok(!publicSearch.results.some((r) => r.id === confJob.sourceId));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  await runTest('8. Language preservation & structured section parsing never alter original wording', () => {
    const original = 'Boqonnaa 1\n1) Mata duree gabaabaa\nQajeelfamni kun lakk. 01/2009 jedhama.\n2) Hiika\nWaraqaa ragaa seeraan ala.';
    const sections = parseLegalSectionsFromText(original);
    assert.equal(sections.length, 2);
    assert.equal(sections[0].chapter, 'Boqonnaa 1');
    assert.equal(sections[0].articleNumber, '1');
    assert.ok(sections[0].content.includes("Qajeelfamni kun lakk. 01/2009 jedhama."));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'firestore.rules')));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'storage.rules')));
  });

  console.log(`\nPermanent Legal Document Module Verification: ${passed}/${passed + failed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal test failure:', err);
  process.exit(1);
});
