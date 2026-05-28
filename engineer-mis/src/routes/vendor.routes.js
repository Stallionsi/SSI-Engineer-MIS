import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireAdmin } from '../middleware/role.middleware.js';
import { getVendors, createVendor, updateVendor, deleteVendor } from '../controllers/vendor.controller.js';

const router = Router();

router.get('/',       authenticate,               getVendors);
router.post('/',      authenticate, requireAdmin, createVendor);
router.put('/:id',    authenticate, requireAdmin, updateVendor);
router.delete('/:id', authenticate, requireAdmin, deleteVendor);

export default router;
