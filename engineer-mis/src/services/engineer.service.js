import Engineer from '../models/Engineer.js';

// ── Filter option aggregation ─────────────────────────────────────────────────

/**
 * Returns all distinct values for every filter dimension.
 * Used by the frontend filter panel to populate its dropdowns/checkboxes.
 *
 * Runs two aggregation pipelines in parallel:
 *   1. Main  — category, subCategory, vendor, product
 *   2. Core  — coreSkills (nested array requires a second $unwind)
 */
export async function getFilterOptions() {
  const [result] = await Engineer.aggregate([
    { $match: { deleted: { $ne: true } } },
    { $unwind: { path: '$skills', preserveNullAndEmptyArrays: false } },
    {
      $group: {
        _id:        null,
        categories: { $addToSet: '$skills.category' },
        vendors:    { $addToSet: '$skills.vendor'   },
        products:   { $addToSet: '$skills.product'  },
      },
    },
  ]);

  const r    = result ?? {};
  const sort = arr => (arr ?? []).filter(Boolean).sort((a, b) => a.localeCompare(b));

  return {
    categories: sort(r.categories),
    vendors:    sort(r.vendors),
    products:   sort(r.products),
  };
}

// ── Search + filter ───────────────────────────────────────────────────────────

/**
 * Searches engineers with a combination of:
 *   - Full-text search (name, vendor, product, category, coreSkills, notes)
 *   - Skill-level filters: category, subCategory, vendor, product, coreSkill
 *     → Uses $elemMatch so ALL selected dimensions must match within ONE skill entry
 *   - Top-level filters: availability, minExp / maxExp
 *   - Pagination: page, limit
 *
 * Multi-value filters are accepted as comma-separated strings or arrays.
 */
export async function searchEngineers({
  search,
  // Direct ID list (used by upload preview)
  ids,
  // Skill filters (multi-select — comma-separated or array)
  category, vendor, product,
  // Top-level filters
  availability, minExp, maxExp,
  // Engineer type filter ('IN' | 'US')
  engineerType,
  // Pagination
  page = 1, limit = 15,
} = {}) {
  const filter = {};

  // ── ID list filter (upload preview) ──────────────────────────────────────
  if (ids) {
    const idArr = Array.isArray(ids) ? ids : ids.split(',').map(s => s.trim()).filter(Boolean);
    if (idArr.length) {
      const mongoose = (await import('mongoose')).default;
      filter._id = { $in: idArr.map(id => new mongoose.Types.ObjectId(id)) };
    }
  }

  // ── Text search ───────────────────────────────────────────────────────────
  if (search?.trim()) {
    const term = search.trim();
    filter.$or = [
      { name:               { $regex: term, $options: 'i' } },
      { 'skills.vendor':    { $regex: term, $options: 'i' } },
      { 'skills.product':   { $regex: term, $options: 'i' } },
      { 'skills.category':  { $regex: term, $options: 'i' } },
      { notes:              { $regex: term, $options: 'i' } },
      { linkedin:           { $regex: term, $options: 'i' } },
    ];
  }

  // ── Skill-level filters (combined with $elemMatch) ────────────────────────
  const skillFilter = {};

  const toArray = v => {
    if (!v) return [];
    if (Array.isArray(v)) return v.filter(Boolean);
    return v.split(',').map(s => s.trim()).filter(Boolean);
  };

  const cats  = toArray(category);
  const vens  = toArray(vendor);
  const prods = toArray(product);

  if (cats.length)  skillFilter.category = { $in: cats  };
  if (vens.length)  skillFilter.vendor   = { $in: vens  };
  if (prods.length) skillFilter.product  = { $in: prods };

  if (Object.keys(skillFilter).length > 0) {
    filter.skills = { $elemMatch: skillFilter };
  }

  // ── Availability filter ───────────────────────────────────────────────────
  if (availability) {
    const avails = toArray(availability);
    if (avails.length === 1) filter.availability = avails[0];
    else if (avails.length > 1) filter.availability = { $in: avails };
  }

  // ── Experience range ──────────────────────────────────────────────────────
  if (minExp !== undefined && minExp !== '') {
    filter.experienceYears = { ...(filter.experienceYears ?? {}), $gte: Number(minExp) };
  }
  if (maxExp !== undefined && maxExp !== '') {
    filter.experienceYears = { ...(filter.experienceYears ?? {}), $lte: Number(maxExp) };
  }

  // ── Engineer type ─────────────────────────────────────────────────────────
  // Existing records without engineerType are treated as Indian ('IN').
  if (engineerType === 'US') {
    filter.engineerType = 'US';
  } else if (engineerType === 'IN') {
    // Match explicit 'IN' OR records where the field is missing/null (legacy Indian records)
    filter.$and = [
      ...(filter.$and ?? []),
      { $or: [{ engineerType: 'IN' }, { engineerType: null }, { engineerType: { $exists: false } }] },
    ];
  }

  const pageNum  = Math.max(1, Number(page)  || 1);
  const pageSize = Math.max(1, Number(limit) || 15);
  const skip     = (pageNum - 1) * pageSize;

  // Exclude soft-deleted records
  filter.deleted = { $ne: true };

  const [data, total] = await Promise.all([
    Engineer.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    Engineer.countDocuments(filter),
  ]);

  return { data, total };
}

// ── CRUD ─────────────────────────────────────────────────────────────────────

export async function createEngineer(data) {
  return Engineer.create(data);
}

export async function updateEngineer(id, data) {
  const engineer = await Engineer.findByIdAndUpdate(id, data, {
    new:           true,
    runValidators: true,
  });
  if (!engineer) throw Object.assign(new Error('Engineer not found'), { status: 404 });
  return engineer;
}

// ── Soft delete (move to bin) ─────────────────────────────────────────────────

export async function deleteEngineer(id) {
  const engineer = await Engineer.findOneAndUpdate(
    { _id: id, deleted: { $ne: true } },
    { deleted: true, deletedAt: new Date() },
    { new: true }
  );
  if (!engineer) throw Object.assign(new Error('Engineer not found'), { status: 404 });
  return engineer;
}

// ── Bin operations ────────────────────────────────────────────────────────────

export async function getBinEngineers({ page = 1, limit = 20 } = {}) {
  const pageNum  = Math.max(1, Number(page));
  const pageSize = Math.max(1, Number(limit));
  const skip     = (pageNum - 1) * pageSize;
  const filter   = { deleted: true };

  const [data, total] = await Promise.all([
    Engineer.find(filter).sort({ deletedAt: -1 }).skip(skip).limit(pageSize).lean(),
    Engineer.countDocuments(filter),
  ]);
  return { data, total };
}

export async function restoreEngineer(id) {
  const engineer = await Engineer.findOneAndUpdate(
    { _id: id, deleted: true },
    { deleted: false, deletedAt: null },
    { new: true }
  );
  if (!engineer) throw Object.assign(new Error('Engineer not found in bin'), { status: 404 });
  return engineer;
}

export async function permanentDelete(id) {
  const engineer = await Engineer.findOneAndDelete({ _id: id, deleted: true });
  if (!engineer) throw Object.assign(new Error('Engineer not found in bin'), { status: 404 });
  return engineer;
}

export async function emptyBin() {
  return Engineer.deleteMany({ deleted: true });
}

// ── Hard delete all (admin clear) ────────────────────────────────────────────

export async function deleteAllEngineers() {
  return Engineer.deleteMany({});
}

// ── XLSX Export ───────────────────────────────────────────────────────────────

export async function exportEngineers() {
  const XLSX = (await import('xlsx')).default;

  const engineers = await Engineer.find({ deleted: { $ne: true } })
    .sort({ createdAt: -1 })
    .lean();

  // Flatten: one row per skill entry
  const rows = [];
  for (const eng of engineers) {
    const skills = eng.skills?.length ? eng.skills : [{}];
    for (const skill of skills) {
      const row = {
        Name:                eng.name               ?? '',
        Contact:             eng.contact            ?? '',
        Vendor:              skill.vendor           ?? '',
        Technology:          skill.category         ?? '',
        'Sub Technology':    skill.product          ?? '',
        Experience:          eng.experienceYears    ?? '',
        'OEM Experience':    eng.oemExperienceYears ?? '',
        Rate:                eng.rate               ?? '',
        Communication:       eng.communication      ?? '',
        Attitude:            eng.attitude           ?? '',
        Availability:        eng.availability       ?? '',
        'Linkedin Profile':  eng.linkedin           ?? '',
        Remark:              eng.notes              ?? '',
      };
      // Spread custom fields as individual columns
      if (eng.customFields?.length) {
        for (const cf of eng.customFields) {
          row[cf.key] = cf.value ?? '';
        }
      }
      rows.push(row);
    }
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  // Column widths
  ws['!cols'] = [
    { wch: 25 }, { wch: 18 }, { wch: 18 }, { wch: 22 }, { wch: 22 },
    { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 15 }, { wch: 12 },
    { wch: 18 }, { wch: 35 }, { wch: 30 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Engineers');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}
