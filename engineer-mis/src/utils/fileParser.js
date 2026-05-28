import { Readable } from 'stream';
import csvParser from 'csv-parser';
import xlsx from 'xlsx';
import path from 'path';

const IS_DEV = process.env.NODE_ENV !== 'production';

// Sheet names to always skip (case-insensitive)
const SKIP_SHEETS = new Set(['technology_master']);

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Parse an uploaded file buffer into an array of plain row objects.
 * Each key is the original header string (un-mapped); mapping is done later.
 * Used for CSV and single-sheet XLSX (legacy path).
 */
export async function parseFile(buffer, originalName) {
  const ext = path.extname(originalName).toLowerCase();

  if (ext === '.csv')              return parseCSV(buffer);
  if (ext === '.xlsx' || ext === '.xls') return parseXLSX(buffer);

  throw Object.assign(new Error(`Unsupported file type: ${ext}`), { status: 400 });
}

/**
 * Parse a multi-sheet XLSX workbook into an array of sheet descriptors.
 * Sheets listed in SKIP_SHEETS (e.g. "Technology_Master") are silently ignored.
 * Empty sheets are also skipped.
 *
 * Returns: Array<{ name: string, rows: Array<Object> }>
 *   - name: original sheet name (used as technology fallback in the service layer)
 *   - rows: plain row objects with original header strings as keys
 */
export function parseXLSXSheets(buffer) {
  const workbook = xlsx.read(buffer, { type: 'buffer', raw: false, dense: false });

  const results = [];

  for (const sheetName of workbook.SheetNames) {
    if (SKIP_SHEETS.has(sheetName.trim().toLowerCase())) {
      IS_DEV && console.log(`[fileParser] Skipping sheet: "${sheetName}"`);
      continue;
    }

    const sheet  = workbook.Sheets[sheetName];
    const allRows = xlsx.utils.sheet_to_json(sheet, {
      header:    1,
      defval:    '',
      blankrows: false,
    });

    if (allRows.length === 0) {
      IS_DEV && console.log(`[fileParser] Empty sheet, skipping: "${sheetName}"`);
      continue;
    }

    const headerIdx  = detectHeaderRow(allRows);
    const rawHeaders = allRows[headerIdx].map(h => String(h ?? '').trim());

    const dataRows = allRows
      .slice(headerIdx + 1)
      .filter(row => row.some(cell => cell !== '' && cell !== null && cell !== undefined))
      .map(row =>
        Object.fromEntries(
          rawHeaders
            .map((header, i) => [header, row[i] !== undefined ? row[i] : ''])
            .filter(([header]) => header !== '')
        )
      );

    if (dataRows.length === 0) {
      IS_DEV && console.log(`[fileParser] No data rows in sheet: "${sheetName}"`);
      continue;
    }

    IS_DEV && logRawRows(dataRows, `Sheet: ${sheetName}`);
    results.push({ name: sheetName, rows: dataRows });
  }

  return results;
}

// ── CSV ───────────────────────────────────────────────────────────────────────

function parseCSV(buffer) {
  return new Promise((resolve, reject) => {
    // Strip UTF-8 BOM (EF BB BF) that Excel often prepends
    const cleaned = stripBOM(buffer);
    const rows    = [];

    Readable.from(cleaned)
      .pipe(csvParser({
        // Trim every header before csv-parser stores it as a key
        mapHeaders: ({ header }) => header.trim(),
      }))
      .on('data', row => rows.push(row))
      .on('end', () => {
        logRawRows(rows, 'CSV');
        resolve(rows);
      })
      .on('error', reject);
  });
}

// ── XLSX ──────────────────────────────────────────────────────────────────────

function parseXLSX(buffer) {
  const workbook = xlsx.read(buffer, {
    type:  'buffer',
    raw:   false,    // format numbers / dates as strings where possible
    dense: false,
  });

  // Find first sheet that actually contains data
  const sheet = findFirstDataSheet(workbook);

  // Read everything as a 2-D array (no header magic yet)
  const allRows = xlsx.utils.sheet_to_json(sheet, {
    header:  1,       // return arrays, not objects
    defval:  '',      // empty cells → '' rather than undefined
    blankrows: false, // skip fully-empty rows
  });

  logRawRows(allRows, 'XLSX raw arrays');

  if (allRows.length === 0) throw new Error('Excel file has no data');

  // Detect which row index holds the actual column headers
  const headerIdx = detectHeaderRow(allRows);

  const rawHeaders = allRows[headerIdx].map(h => String(h ?? '').trim());

  // Convert every row after the header into a plain object
  const dataRows = allRows
    .slice(headerIdx + 1)
    .filter(row => row.some(cell => cell !== '' && cell !== null && cell !== undefined))
    .map(row =>
      Object.fromEntries(
        rawHeaders
          .map((header, i) => [header, row[i] !== undefined ? row[i] : ''])
          .filter(([header]) => header !== '')   // skip blank header columns
      )
    );

  logRawRows(dataRows, 'XLSX objects');
  return dataRows;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Strip UTF-8 BOM from a Buffer */
function stripBOM(buf) {
  if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
    return buf.slice(3);
  }
  return buf;
}

/**
 * Return the first sheet that has more than one occupied cell.
 * Falls back to the first sheet if none qualify.
 */
function findFirstDataSheet(workbook) {
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    // A sheet with data has keys beyond just '!ref', '!margins', etc.
    const dataCells = Object.keys(sheet).filter(k => !k.startsWith('!'));
    if (dataCells.length > 1) return sheet;
  }
  // fallback
  return workbook.Sheets[workbook.SheetNames[0]];
}

/**
 * Scan the first 10 rows and return the index of the most likely header row.
 *
 * Scoring heuristic:
 *   - A header row contains mostly non-empty string cells (column labels)
 *   - A data row usually contains numbers, dates, or mixed types
 *   - We pick the first row that has ≥ 2 non-empty string cells
 */
function detectHeaderRow(rows) {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i];
    const stringCells = row.filter(
      cell => cell !== '' && cell !== null && cell !== undefined && typeof cell === 'string'
    );
    if (stringCells.length >= 2) return i;
  }
  return 0; // safe fallback
}

/** Log first N raw rows in development for debugging. */
function logRawRows(rows, label = '', n = 3) {
  if (!IS_DEV) return;
  const sample = rows.slice(0, n);
  console.log(`\n── Raw parsed rows [${label}] (first ${sample.length}) ──`);
  sample.forEach((row, i) => console.log(`  [${i}]`, JSON.stringify(row)));
  console.log('──────────────────────────────────────────────\n');
}
