import { Router } from 'express';
import { authenticate }             from '../middleware/auth.middleware.js';
import { requireAdmin, requireAdminOrContributor } from '../middleware/role.middleware.js';
import {
  getFilterOptions,
  getEngineers,
  createEngineer,
  updateEngineer,
  deleteEngineer,
  deleteAllEngineers,
  getBin,
  restoreEngineer,
  permanentDelete,
  emptyBin,
  exportEngineers,
} from '../controllers/engineer.controller.js';

const router = Router();

// Static routes — must be registered before /:id
router.get('/filters', authenticate,               getFilterOptions);
router.get('/export',  authenticate, requireAdmin, exportEngineers);   // admin-only
router.get('/bin',     authenticate, requireAdmin, getBin);
router.post('/bin/:id/restore', authenticate, requireAdmin, restoreEngineer);
router.delete('/bin',           authenticate, requireAdmin, emptyBin);
router.delete('/bin/:id',       authenticate, requireAdmin, permanentDelete);
router.delete('/all',           authenticate, requireAdmin, deleteAllEngineers);

// Dynamic routes
router.get('/',      authenticate,                              getEngineers);
router.post('/',     authenticate, requireAdminOrContributor,  createEngineer);  // contributors can add
router.put('/:id',   authenticate, requireAdminOrContributor,  updateEngineer);  // ownership checked in controller
router.delete('/:id',authenticate, requireAdmin,               deleteEngineer);  // admin-only

export default router;
