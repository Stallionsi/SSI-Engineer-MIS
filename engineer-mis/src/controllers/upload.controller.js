import { processUpload, getUploadHistory, generateTemplate } from '../services/upload.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * POST /api/upload/csv
 * Multipart field name: "file"
 * Query params: ?dryRun=true|false  &  ?onDuplicate=skip|update
 */
export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded. Use field name "file".' });
  }

  const dryRun      = req.query.dryRun      === 'true';
  const onDuplicate = req.query.onDuplicate === 'update' ? 'update' : 'skip';

  const summary = await processUpload(
    req.file.buffer,
    req.file.originalname,
    { onDuplicate, dryRun, uploadedBy: req.user.id }
  );

  res.status(200).json({
    success: true,
    dryRun,
    onDuplicate,
    ...summary,
  });
});

/**
 * GET /api/upload/history
 * Returns past upload logs (admin only)
 */
export const uploadHistory = asyncHandler(async (_req, res) => {
  const logs = await getUploadHistory();
  res.json({ success: true, count: logs.length, data: logs });
});

/**
 * GET  /api/upload/template
 * Streams a downloadable XLSX template (admin only)
 */
export const downloadTemplate = asyncHandler(async (_req, res) => {
  const buffer = generateTemplate();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="engineer_upload_template.xlsx"');
  res.send(buffer);
});
