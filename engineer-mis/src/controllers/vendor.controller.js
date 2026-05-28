import * as vendorService from '../services/vendor.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getVendors = asyncHandler(async (req, res) => {
  const vendors = await vendorService.getAllVendors();
  res.json({ success: true, count: vendors.length, data: vendors });
});

export const createVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.createVendor(req.body);
  res.status(201).json({ success: true, data: vendor });
});

export const updateVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.updateVendor(req.params.id, req.body);
  res.json({ success: true, data: vendor });
});

export const deleteVendor = asyncHandler(async (req, res) => {
  await vendorService.deleteVendor(req.params.id);
  res.json({ success: true, message: 'Vendor deleted' });
});
