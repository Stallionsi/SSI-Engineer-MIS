import mongoose from 'mongoose';
import Technology from '../models/Technology.js';

/**
 * List technologies with optional filters.
 *   vendor = Vendor ObjectId string  → only techs linked to that vendor
 *   parent = Technology ObjectId str → only sub-techs of that parent
 *   parent = 'null'                  → only top-level techs (parent is null)
 *   topLevel = true                  → same as parent = 'null'
 */
export async function getAllTechnologies({ vendor, parent, topLevel } = {}) {
  const filter = {};

  if (vendor && mongoose.isValidObjectId(vendor)) {
    filter.vendor = new mongoose.Types.ObjectId(vendor);
  }

  if (topLevel === 'true' || topLevel === true || parent === 'null') {
    filter.parent = null;
  } else if (parent && mongoose.isValidObjectId(parent)) {
    filter.parent = new mongoose.Types.ObjectId(parent);
  }

  return Technology.find(filter)
    .populate('vendor', 'name')
    .populate('parent', 'name')
    .sort({ name: 1 })
    .lean();
}

/**
 * Returns the full vendor → technology → sub-technology tree.
 * Used by the cascading filter and the Technologies admin page.
 */
export async function getHierarchy() {
  const all = await Technology.find()
    .populate('vendor', 'name')
    .populate('parent', 'name')
    .sort({ name: 1 })
    .lean();

  // Separate top-level from sub-level
  const topLevel = all.filter(t => !t.parent);
  const subLevel  = all.filter(t =>  t.parent);

  // Index top-level by _id, attach empty subTechnologies array
  const topById = {};
  for (const t of topLevel) {
    topById[String(t._id)] = { ...t, subTechnologies: [] };
  }

  // Attach sub-technologies to their parents
  for (const sub of subLevel) {
    const pid = String(sub.parent?._id ?? sub.parent);
    if (topById[pid]) {
      topById[pid].subTechnologies.push(sub);
    }
  }

  // Group top-level techs by vendor
  const vendorMap = {};
  for (const tech of Object.values(topById)) {
    const vid  = tech.vendor ? String(tech.vendor._id ?? tech.vendor) : '__none__';
    const vname = tech.vendor?.name ?? 'No Vendor';
    if (!vendorMap[vid]) {
      vendorMap[vid] = {
        _id:          vid === '__none__' ? null : (tech.vendor?._id ?? null),
        name:         vname,
        technologies: [],
      };
    }
    vendorMap[vid].technologies.push(tech);
  }

  return Object.values(vendorMap);
}

export async function createTechnology(data) {
  let { vendor, parent, ...rest } = data;

  // Normalize empty strings to null
  vendor = vendor || null;
  parent = parent || null;

  // Sub-technology: if vendor not explicitly provided, inherit from parent
  if (parent && !vendor && mongoose.isValidObjectId(parent)) {
    const parentDoc = await Technology.findById(parent).lean();
    if (parentDoc?.vendor) vendor = parentDoc.vendor;
  }

  const tech = await Technology.create({ ...rest, vendor, parent });
  return tech.populate([
    { path: 'vendor', select: 'name' },
    { path: 'parent', select: 'name' },
  ]);
}

export async function updateTechnology(id, data) {
  let { vendor, parent, ...rest } = data;

  // Normalize empty strings to null
  vendor = vendor || null;
  parent = parent || null;

  const tech = await Technology.findByIdAndUpdate(
    id,
    { ...rest, vendor, parent },
    { new: true, runValidators: true }
  )
    .populate('vendor', 'name')
    .populate('parent', 'name');

  if (!tech) throw Object.assign(new Error('Technology not found'), { status: 404 });
  return tech;
}

export async function deleteTechnology(id) {
  // Cascade: delete all sub-technologies under this one
  await Technology.deleteMany({ parent: id });
  const tech = await Technology.findByIdAndDelete(id);
  if (!tech) throw Object.assign(new Error('Technology not found'), { status: 404 });
  return tech;
}
