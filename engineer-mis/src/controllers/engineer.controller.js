import Engineer from '../models/Engineer.js';
import * as engineerService from '../services/engineer.service.js';
import { asyncHandler }    from '../utils/asyncHandler.js';

export const getFilterOptions = asyncHandler(async (req, res) => {
  const options = await engineerService.getFilterOptions();
  res.json({ success: true, data: options });
});

export const getEngineers = asyncHandler(async (req, res) => {
  const { data, total } = await engineerService.searchEngineers(req.query);
  res.json({ success: true, count: total, data });
});

export const createEngineer = asyncHandler(async (req, res) => {
  const data = { ...req.body, createdBy: req.user.id };
  const engineer = await engineerService.createEngineer(data);
  res.status(201).json({ success: true, data: engineer });
});

export const updateEngineer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isAdmin = req.user.role === 'admin';

  if (!isAdmin) {
    // Contributors can only edit profiles they created
    const existing = await Engineer.findById(id).select('createdBy deleted').lean();
    if (!existing || existing.deleted) {
      return res.status(404).json({ message: 'Engineer not found' });
    }
    if (String(existing.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ message: 'You can only edit profiles you created' });
    }
  }

  const engineer = await engineerService.updateEngineer(id, req.body);
  res.json({ success: true, data: engineer });
});

export const deleteEngineer = asyncHandler(async (req, res) => {
  await engineerService.deleteEngineer(req.params.id);
  res.json({ success: true, message: 'Engineer moved to bin' });
});

export const deleteAllEngineers = asyncHandler(async (req, res) => {
  const { deletedCount } = await engineerService.deleteAllEngineers();
  res.json({ success: true, message: `Deleted ${deletedCount} engineers` });
});

// ── Bin ───────────────────────────────────────────────────────────────────────

export const getBin = asyncHandler(async (req, res) => {
  const { data, total } = await engineerService.getBinEngineers(req.query);
  res.json({ success: true, count: total, data });
});

export const restoreEngineer = asyncHandler(async (req, res) => {
  const engineer = await engineerService.restoreEngineer(req.params.id);
  res.json({ success: true, data: engineer });
});

export const permanentDelete = asyncHandler(async (req, res) => {
  await engineerService.permanentDelete(req.params.id);
  res.json({ success: true, message: 'Permanently deleted' });
});

export const emptyBin = asyncHandler(async (req, res) => {
  const { deletedCount } = await engineerService.emptyBin();
  res.json({ success: true, message: `Emptied bin — ${deletedCount} records removed` });
});

// ── Export ────────────────────────────────────────────────────────────────────

export const exportEngineers = asyncHandler(async (req, res) => {
  const buffer = await engineerService.exportEngineers();
  const date   = new Date().toISOString().slice(0, 10);
  res.set({
    'Content-Type':        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="engineers_${date}.xlsx"`,
    'Content-Length':      buffer.length,
  });
  res.send(buffer);
});
