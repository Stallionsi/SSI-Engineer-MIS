/**
 * upload.service.js — Data Ingestion Pipeline (strict format)
 *
 * Accepted format (XLSX / CSV):
 *   Vendor | Technology | Sub Technology | Name | Experience |
 *   Rate   | Communication | Attitude | Linkedin Profile | Remark
 *
 * XLSX multi-sheet:
 *   Each sheet is processed independently.
 *   If a row has no Vendor value, the sheet name is used as the Vendor.
 *
 * Pipeline per row:
 *   parse → mapColumns → cleanRow → validateRow → merge by name → bulk write
 *
 * Deduplication: by Name (case-insensitive)
 * Duplicate handling: 'skip' (default) or 'update'
 *
 * Rejection policy:
 *   Invalid rows are rejected — row number + reason logged in summary.errors
 */

import path     from 'path';
import XLSX     from 'xlsx';
import { parseFile, parseXLSXSheets }                      from '../utils/fileParser.js';
import { mapColumns, cleanRow, validateRow, debugMappedRows } from '../utils/columnMapper.js';
import Engineer  from '../models/Engineer.js';
import UploadLog from '../models/UploadLog.js';

// ── Ingestion ────────────────────────────────────────────────────────────────

/**
 * Build one Engineer document from a single cleaned row.
 * Each Excel row = one engineer record. No within-file merging.
 */
function rowToDocument(row) {
  return {
    name:            row.name,
    rate:            row.rate,
    communication:   row.communication   ?? null,
    attitude:        row.attitude        ?? null,
    availability:    'Available',
    experienceYears: row.experienceYears,
    skills:          [row._skill],
    linkedin:        row.linkedin        ?? null,
    notes:           row.notes           ?? null,
  };
}

async function ingestEngineers(mappedRows, { onDuplicate, dryRun, sourceSheet = null }, summary) {
  const cleanedRows = [];

  // ── Clean + validate each row ──────────────────────────────────────────────
  for (let i = 0; i < mappedRows.length; i++) {
    const rowNum = i + 2; // 1-based, row 1 is header
    try {
      const cleaned = cleanRow(mappedRows[i], { sheetName: sourceSheet });

      if (cleaned.experienceYears === undefined) cleaned.experienceYears = 0;
      if (cleaned.rate            === undefined) cleaned.rate            = 0;

      validateRow(cleaned);
      cleanedRows.push({ ...cleaned, _rowNum: rowNum });
    } catch (err) {
      summary.errors.push({ row: rowNum, message: err.message });
    }
  }

  console.log(`[upload] Sheet "${sourceSheet}" — ${mappedRows.length} rows parsed, ${cleanedRows.length} valid, ${summary.errors.length} errors`);

  if (dryRun) {
    summary.inserted += cleanedRows.length;
    return;
  }

  // ── Push validation errors into records ──────────────────────────────────
  for (const e of summary.errors) {
    if (!summary.records) summary.records = [];
    summary.records.push({ row: e.row, name: '—', vendor: '—', category: '—', status: 'error', note: e.message });
  }

  // ── One row → one engineer document, dedup by name + vendor + category ────
  const toInsert = [];
  const toUpdate = [];

  for (const row of cleanedRows) {
    const doc     = rowToDocument(row);
    const payload = { ...doc, sourceSheet };
    const skill   = doc.skills[0] ?? {};

    // Duplicate = same name AND same primary vendor + category (excluding soft-deleted)
    const dupQuery = {
      deleted: { $ne: true },
      name: { $regex: `^${escapeRegex(doc.name)}$`, $options: 'i' },
      skills: { $elemMatch: {
        vendor:   skill.vendor   ?? '__none__',
        category: skill.category ?? '__none__',
      }},
    };

    const existing = await Engineer.findOne(dupQuery).lean();

    if (existing) {
      if (onDuplicate === 'update') {
        toUpdate.push({ id: existing._id, data: payload, name: doc.name, skill });
      } else {
        summary.skipped++;
        if (!summary.records) summary.records = [];
        summary.records.push({
          row:      row._rowNum,
          name:     doc.name,
          vendor:   skill.vendor   ?? '—',
          category: skill.category ?? '—',
          product:  skill.product  ?? '—',
          exp:      doc.experienceYears,
          rate:     doc.rate,
          status:   'skipped',
          note:     'Already exists',
        });
      }
    } else {
      toInsert.push({ payload, name: doc.name, skill, rowNum: row._rowNum, exp: doc.experienceYears, rate: doc.rate });
    }
  }

  console.log(`[upload] Writing: ${toInsert.length} inserts, ${toUpdate.length} updates, ${summary.skipped} skipped`);

  // Bulk insert
  if (toInsert.length) {
    const docs = toInsert.map(r => r.payload);
    try {
      const result = await Engineer.insertMany(docs, { ordered: false, rawResult: true });
      const insertedCount = result?.insertedCount ?? docs.length;
      summary.inserted    += insertedCount;
      // Track inserted IDs
      const insertedDocs = result?.ops ?? [];
      insertedDocs.forEach((d, i) => {
        const src = toInsert[i];
        if (!summary.insertedIds) summary.insertedIds = [];
        if (d?._id) summary.insertedIds.push(String(d._id));
        if (!summary.records) summary.records = [];
        summary.records.push({
          row:      src?.rowNum,
          name:     src?.name,
          vendor:   src?.skill?.vendor   ?? '—',
          category: src?.skill?.category ?? '—',
          product:  src?.skill?.product  ?? '—',
          exp:      src?.exp,
          rate:     src?.rate,
          status:   'inserted',
        });
      });
      // If ops not available, still mark all as inserted
      if (!insertedDocs.length) {
        toInsert.forEach(src => {
          if (!summary.records) summary.records = [];
          summary.records.push({
            row:      src.rowNum,
            name:     src.name,
            vendor:   src.skill?.vendor   ?? '—',
            category: src.skill?.category ?? '—',
            product:  src.skill?.product  ?? '—',
            exp:      src.exp,
            rate:     src.rate,
            status:   'inserted',
          });
        });
      }
      console.log(`[upload] Inserted ${insertedCount} engineers`);
    } catch (bulkErr) {
      const actualInserted = bulkErr.result?.result?.nInserted ?? bulkErr.result?.nInserted ?? 0;
      summary.inserted += actualInserted;
      console.log(`[upload] Partial insert: ${actualInserted} succeeded`);
      (bulkErr.writeErrors ?? bulkErr.errors ?? []).forEach(e => {
        summary.errors.push({ row: '?', message: e.errmsg ?? e.message ?? String(e) });
      });
      // Mark all as errors since we can't distinguish which succeeded
      toInsert.forEach(src => {
        if (!summary.records) summary.records = [];
        summary.records.push({ row: src.rowNum, name: src.name, vendor: src.skill?.vendor ?? '—', category: src.skill?.category ?? '—', status: 'error', note: 'Bulk insert failed' });
      });
    }
  }

  // Sequential updates
  for (const { id, data, name, skill } of toUpdate) {
    try {
      await Engineer.findByIdAndUpdate(id, data, { runValidators: true });
      summary.updated++;
      if (!summary.records) summary.records = [];
      summary.records.push({
        name,
        vendor:   skill?.vendor   ?? '—',
        category: skill?.category ?? '—',
        product:  skill?.product  ?? '—',
        status:   'updated',
      });
    } catch (err) {
      summary.errors.push({ row: '?', message: `Update failed for "${name}": ${err.message}` });
      if (!summary.records) summary.records = [];
      summary.records.push({ name, vendor: skill?.vendor ?? '—', category: skill?.category ?? '—', status: 'error', note: err.message });
    }
  }

  console.log(`[upload] Done — inserted:${summary.inserted} updated:${summary.updated} skipped:${summary.skipped} errors:${summary.errors.length}`);
}

// ── Header validation ────────────────────────────────────────────────────────

const REQUIRED_COLUMNS = ['name', 'skill.vendor', 'skill.category'];

function validateHeaders(mappedRows, sheetLabel = 'file') {
  if (!mappedRows.length) return;
  const keys = new Set(mappedRows.flatMap(r => Object.keys(r)));

  const missing = REQUIRED_COLUMNS.filter(c => !keys.has(c));
  if (missing.length) {
    const labels = {
      name:             'Name',
      'skill.vendor':   'Vendor',
      'skill.category': 'Technology',
    };
    throw Object.assign(
      new Error(
        `"${sheetLabel}" is missing required column(s): ${missing.map(c => labels[c]).join(', ')}. ` +
        'Download the template from the Upload page for the correct column format.'
      ),
      { status: 400 }
    );
  }
}

// ── Public API ───────────────────────────────────────────────────────────────

export async function processUpload(buffer, originalName, { onDuplicate = 'skip', dryRun = false, uploadedBy }) {
  const ext  = path.extname(originalName).toLowerCase();
  const opts = { onDuplicate, dryRun };

  const summary = {
    dataType:     'engineer',
    total:        0,   // raw rows parsed from file
    inserted:     0,   // new engineer records created
    updated:      0,   // existing engineers updated
    skipped:      0,   // duplicates skipped (onDuplicate=skip)
    errors:       [],  // rows that failed validation or DB write
    insertedIds:  [],  // _ids of newly created engineers (for preview)
    sheets:       [],
  };

  // ── Multi-sheet XLSX ────────────────────────────────────────────────────────
  if (ext === '.xlsx' || ext === '.xls') {
    const sheets = parseXLSXSheets(buffer);

    if (!sheets.length) {
      throw Object.assign(
        new Error('No processable sheets found — file is empty or all sheets were skipped'),
        { status: 400 }
      );
    }

    for (const { name: sheetName, rows } of sheets) {
      const ss = {
        sheet:       sheetName,
        total:       rows.length,
        inserted:    0,
        updated:     0,
        skipped:     0,
        errors:      [],
        insertedIds: [],
        records:     [],   // per-row outcome for sheet breakdown
      };

      const mappedRows = rows.map(row => mapColumns(row));

      console.log(`\n── Processing sheet: "${sheetName}" (${mappedRows.length} rows) ──`);
      if (process.env.NODE_ENV !== 'production') debugMappedRows(mappedRows);

      summary.total += mappedRows.length;
      validateHeaders(mappedRows, sheetName);

      await ingestEngineers(mappedRows, { ...opts, sourceSheet: sheetName }, ss);

      summary.inserted += ss.inserted;
      summary.updated  += ss.updated;
      summary.skipped  += ss.skipped;
      summary.errors.push(...ss.errors);
      summary.insertedIds.push(...(ss.insertedIds ?? []));
      summary.sheets.push(ss);  // ss.records is included inside ss
    }

  // ── CSV ──────────────────────────────────────────────────────────────────────
  } else {
    const rawRows = await parseFile(buffer, originalName);
    if (!rawRows.length) {
      throw Object.assign(new Error('File is empty or contains no data rows'), { status: 400 });
    }

    const mappedRows = rawRows.map(mapColumns);
    if (process.env.NODE_ENV !== 'production') debugMappedRows(mappedRows);

    summary.total = mappedRows.length;
    validateHeaders(mappedRows, originalName);
    await ingestEngineers(mappedRows, opts, summary);
  }

  console.log(`\n[upload] FINAL — total:${summary.total} inserted:${summary.inserted} updated:${summary.updated} skipped:${summary.skipped} errors:${summary.errors.length}`);

  // ── Persist upload log ──────────────────────────────────────────────────────
  if (!dryRun) {
    UploadLog.create({
      fileName:   originalName,
      uploadedBy,
      dataType:   summary.dataType,
      dryRun:     false,
      total:      summary.total,
      inserted:   summary.inserted,
      updated:    summary.updated,
      skipped:    summary.skipped,
      errors:     summary.errors,
    }).catch(err => console.error('UploadLog save failed:', err.message));
  }

  return summary;
}

// ── Template generation ──────────────────────────────────────────────────────

export function generateTemplate() {
  // ── Strict 10-column format ───────────────────────────────────────────────
  // Column order matches the screenshot / recruiter workflow exactly.
  const headers = [
    'Vendor',           // 0 — required → skills.vendor
    'Technology',       // 1 — required → skills.category
    'Sub Technology',   // 2 — optional → skills.product
    'Name',             // 3 — required
    'Experience',       // 4 — required → experienceYears
    'Rate',             // 5 — required
    'Communication',    // 6
    'Attitude',         // 7
    'Linkedin Profile', // 8 → linkedin
    'Remark',           // 9 → notes
  ];

  // ── Sample rows ──────────────────────────────────────────────────────────
  // Two rows share the same Name → system merges them into one record with 2 skills
  const samples = [
    ['Cisco',       'Routing & Switching', 'Cisco IOS / IOS-XE', 'Arjun Sharma',  6, 850, 'Good',      'Excellent', 'linkedin.com/in/arjunsharma', ''],
    ['Cisco',       'Security',            'ASA / FTD Firewall',  'Arjun Sharma',  6, 850, '',          '',          '',                            ''],
    ['Cisco',       'Wireless',            'Catalyst Center',     'Priya Nair',    8, 1050,'Excellent', 'Excellent', '',                            'Available from July'],
    ['CrowdStrike', 'Security',            'Falcon EDR',          'Ravi Kumar',    4, 700, 'Average',   'Good',      '',                            ''],
    ['HPE',         'Data Center',         'ProLiant / Synergy',  'Sneha Patel',   5, 780, 'Good',      'Good',      '',                            ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, ...samples]);
  ws['!cols'] = [14, 20, 22, 20, 10, 8, 14, 12, 28, 22].map(w => ({ wch: w }));

  // Freeze header row
  ws['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activeCell: 'A2', sqref: 'A2' };

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Upload Format');

  // ── README sheet ─────────────────────────────────────────────────────────
  const readmeData = [
    ['ENGINEER UPLOAD TEMPLATE', '', '', ''],
    ['', '', '', ''],
    ['REQUIRED COLUMNS (file will be rejected if missing)', '', '', ''],
    ['Column',            'Maps to',             'Required?', 'Notes'],
    ['Vendor',            'skills.vendor',        'YES',       'OEM / Manufacturer (e.g. Cisco, HPE)'],
    ['Technology',        'skills.category',      'YES',       'Practice area (e.g. Routing & Switching)'],
    ['Sub Technology',    'skills.product',       'No',        'Specific product (e.g. Catalyst Center)'],
    ['Name',              'name',                 'YES',       'Full name of the engineer'],
    ['Experience',        'experienceYears',      'YES',       'Years (e.g. "5", "10+", "3 yrs")'],
    ['Rate',              'rate',                 'YES',       'Billing rate in ₹/hr'],
    ['Communication',     'communication',        'No',        'Excellent / Good / Average / Poor'],
    ['Attitude',          'attitude',             'No',        'Excellent / Good / Average / Poor'],
    ['Linkedin Profile',  'linkedin',             'No',        'Full URL or short handle'],
    ['Remark',            'notes',                'No',        'Any additional remarks'],
    ['', '', '', ''],
    ['MULTI-SKILL ENGINEERS', '', '', ''],
    ['Add one row per skill. Rows with the same Name are merged into a single record.', '', '', ''],
    ['Example: Arjun Sharma on rows 2 and 3 → one engineer with 2 skills.', '', '', ''],
    ['', '', '', ''],
    ['SHEET NAME AS VENDOR', '', '', ''],
    ['If the Vendor column is blank, the sheet name is used as the vendor.', '', '', ''],
    ['This lets you create one sheet per vendor with no Vendor column needed.', '', '', ''],
  ];

  const readme = XLSX.utils.aoa_to_sheet(readmeData);
  readme['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 10 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(wb, readme, 'README');

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

export async function getUploadHistory() {
  return UploadLog.find()
    .populate('uploadedBy', 'email role')
    .sort({ createdAt: -1 })
    .lean();
}

// ── Utility ──────────────────────────────────────────────────────────────────

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
