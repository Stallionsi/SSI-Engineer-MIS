import Vendor from '../models/Vendor.js';

export async function getAllVendors() {
  return Vendor.find().sort({ name: 1 }).lean();
}

export async function createVendor(data) {
  return Vendor.create(data);
}

export async function updateVendor(id, data) {
  const vendor = await Vendor.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!vendor) throw Object.assign(new Error('Vendor not found'), { status: 404 });
  return vendor;
}

export async function deleteVendor(id) {
  const vendor = await Vendor.findByIdAndDelete(id);
  if (!vendor) throw Object.assign(new Error('Vendor not found'), { status: 404 });
  return vendor;
}
