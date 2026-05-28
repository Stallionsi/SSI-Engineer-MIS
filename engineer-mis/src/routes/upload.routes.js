import { Router } from 'express';
import { authenticate }  from '../middleware/auth.middleware.js';
import { requireAdmin }  from '../middleware/role.middleware.js';
import { uploadMiddleware } from '../config/multer.config.js';
import { uploadFile, uploadHistory, downloadTemplate } from '../controllers/upload.controller.js';

const router = Router();

// Wrap multer so its errors flow through the centralized error handler
function handleUpload(req, res, next) {
  uploadMiddleware(req, res, err => {
    if (err) return next(err);
    next();
  });
}

// POST /api/upload/csv   — admin only
router.post('/csv', authenticate, requireAdmin, handleUpload, uploadFile);

// GET  /api/upload/history  — admin only
router.get('/history',  authenticate, requireAdmin, uploadHistory);

// GET  /api/upload/template — admin only — returns XLSX file
router.get('/template', authenticate, requireAdmin, downloadTemplate);

export default router;
