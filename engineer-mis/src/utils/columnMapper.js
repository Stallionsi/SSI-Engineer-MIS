/**
 * columnMapper.js — strict 10-column format
 *
 * ONLY accepted columns (case/spacing normalised):
 *   Vendor | Technology | Sub Technology | Name | Experience |
 *   Rate   | Communication | Attitude | Linkedin Profile | Remark
 *
 * Any other columns are silently ignored.
 * Files missing required columns are rejected at the header-validation stage.
 */

// ── Canonical field → accepted header aliases ─────────────────────────────────

const FIELD_ALIASES = {
  // Engineer-level
  name: [
    'name', 'engineername', 'fullname', 'candidatename', 'resourcename', 'engineer',
  ],
  experienceYears: [
    'experience', 'exp', 'years', 'experienceyears', 'totalexperience', 'totalexp', 'yoe',
  ],
  rate: [
    'rate', 'billingrate', 'hourlyrate', 'billrate', 'cost',
  ],
  communication: [
    'communication', 'comm', 'communicationskills', 'communicationlevel',
  ],
  attitude: [
    'attitude', 'workattitude', 'behavior', 'behaviour',
  ],
  linkedin: [
    'linkedinprofile', 'linkedin', 'linkedinurl', 'linkedinlink', 'linkedinid',
  ],
  notes: [
    'remark', 'remarks', 'notes', 'comments', 'additionalinfo',
  ],

  // Skill-level (assembled into skills[0])
  'skill.vendor': [
    'vendor', 'vendorname', 'oem', 'manufacturer', 'techvendor',
  ],
  'skill.category': [
    'technology', 'techcategory', 'domain', 'category', 'techname',
  ],
  'skill.product': [
    'subtechnology', 'sub technology', 'subtech', 'sub-technology',
    'subtechnology', 'product', 'producttechnology', 'skill',
  ],
};

// Reverse lookup: normalised alias → canonical field
const ALIAS_MAP = (() => {
  const map = {};
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    for (const alias of aliases) {
      map[normaliseKey(alias)] = field;
    }
  }
  return map;
})();

// ── Helpers ───────────────────────────────────────────────────────────────────

function normaliseKey(key) {
  return String(key).toLowerCase().trim().replace(/[^a-z0-9]/g, '');
}

function titleCase(str) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function titleCaseWords(str) {
  return str.split(/\s+/).map(titleCase).join(' ');
}

/**
 * Extracts a number from strings like "10+ Years", "5 yrs", "3.5", "~7".
 * Returns NaN when nothing numeric is found.
 */
function extractNumber(raw) {
  const cleaned = String(raw).replace(/[^\d.]/g, '');
  return cleaned === '' ? NaN : parseFloat(cleaned);
}

function normaliseLinkedIn(raw) {
  if (!raw || !String(raw).trim()) return null;
  const s = String(raw).trim();
  // Accept full URL or just a profile handle
  if (s.startsWith('http://') || s.startsWith('https://') || s.includes('linkedin.com')) {
    return s;
  }
  // Short handle → full URL
  if (/^[\w-]+$/.test(s)) return `https://www.linkedin.com/in/${s}`;
  return s; // return as-is if unrecognised format
}

// ── 1. Column mapping ─────────────────────────────────────────────────────────

/**
 * Maps raw Excel/CSV row keys → canonical field names.
 * Unrecognised columns are silently dropped.
 */
export function mapColumns(rawRow) {
  const mapped = {};
  for (const [rawKey, value] of Object.entries(rawRow)) {
    const canonical = ALIAS_MAP[normaliseKey(rawKey)];
    if (canonical && !(canonical in mapped)) {
      mapped[canonical] = value;
    }
  }
  return mapped;
}

// ── 2. Data cleaning & normalisation ─────────────────────────────────────────

/**
 * Converts a mapped row into a clean Engineer payload.
 *
 * Returns:
 * {
 *   name, rate, communication, attitude, experienceYears, linkedin, notes,
 *   _skill: { category, vendor, product }
 * }
 */
export function cleanRow(mapped, { sheetName = null } = {}) {
  const row = {};

  // name
  if (mapped.name && String(mapped.name).trim()) {
    row.name = titleCaseWords(String(mapped.name).trim());
  }

  // experienceYears — handles "10+ Years", "5 yrs", "3", etc.
  if (mapped.experienceYears !== undefined && String(mapped.experienceYears).trim() !== '') {
    const num = extractNumber(mapped.experienceYears);
    if (!isNaN(num)) row.experienceYears = num;
  }

  // rate
  if (mapped.rate !== undefined && String(mapped.rate).trim() !== '') {
    const num = extractNumber(mapped.rate);
    if (!isNaN(num)) row.rate = num;
  }

  // attitude
  if (mapped.attitude && String(mapped.attitude).trim()) {
    row.attitude = titleCase(String(mapped.attitude).trim());
  }

  // communication — accept numeric 1-5 scale → labels
  if (mapped.communication !== undefined && String(mapped.communication).trim() !== '') {
    const raw = String(mapped.communication).trim();
    const num = Number(raw);
    if (!isNaN(num)) {
      const SCALE = { 5: 'Excellent', 4: 'Good', 3: 'Average', 2: 'Poor', 1: 'Poor' };
      row.communication = SCALE[Math.round(num)] ?? raw;
    } else {
      row.communication = titleCase(raw);
    }
  }

  // linkedin
  row.linkedin = normaliseLinkedIn(mapped.linkedin);

  // notes (from "Remark" column)
  const rawNotes = mapped.notes ? String(mapped.notes).trim() : '';
  row.notes = rawNotes || null;

  // ── Skill entry ─────────────────────────────────────────────────────────────
  const skill = {};

  // vendor — fall back to sheet name when absent
  const rawVendor = mapped['skill.vendor'] ? String(mapped['skill.vendor']).trim() : '';
  skill.vendor = rawVendor
    ? titleCaseWords(rawVendor)
    : sheetName ? titleCaseWords(sheetName) : null;

  // category ← Technology column
  skill.category = mapped['skill.category']
    ? titleCaseWords(String(mapped['skill.category']).trim())
    : null;

  // product ← Sub Technology column
  skill.product = mapped['skill.product']
    ? titleCaseWords(String(mapped['skill.product']).trim())
    : null;

  row._skill = skill;
  return row;
}

// ── 3. Validation ─────────────────────────────────────────────────────────────

/**
 * Throws if the cleaned row violates any strict validation rule.
 *
 * Required: name, experience, rate, vendor OR technology
 */
export function validateRow(row) {
  if (!row.name)
    throw new Error('Missing required field: Name');
  if (row.experienceYears === undefined || row.experienceYears === null)
    throw new Error('Missing required field: Experience');
  if (row.rate === undefined || row.rate === null)
    throw new Error('Missing required field: Rate');
  if (!row._skill)
    throw new Error('No skill data found in row');
  if (!row._skill.vendor && !row._skill.category)
    throw new Error('Missing required skill field: Vendor or Technology');
  if (!row._skill.vendor)
    throw new Error('Missing required skill field: Vendor');
  if (!row._skill.category)
    throw new Error('Missing required skill field: Technology');
  if (row.rate < 0)
    throw new Error('Rate must be >= 0');
  if (row.experienceYears < 0)
    throw new Error('Experience must be >= 0');
}

// ── 4. Debug helper ───────────────────────────────────────────────────────────

export function debugMappedRows(rows, n = 3) {
  const sample = rows.slice(0, n);
  console.log(`\n── Mapped rows sample (first ${sample.length}) ──`);
  sample.forEach((row, i) => console.log(`  Row ${i + 2}:`, JSON.stringify(row)));
  console.log('────────────────────────────────────────\n');
}
