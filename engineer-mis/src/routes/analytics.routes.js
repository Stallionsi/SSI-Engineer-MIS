import { Router }                  from 'express';
import { authenticate }            from '../middleware/auth.middleware.js';
import { requireAdmin }            from '../middleware/role.middleware.js';
import { getAnalyticsDashboard }   from '../controllers/analytics.controller.js';

const router = Router();

router.get('/dashboard', authenticate, requireAdmin, getAnalyticsDashboard);

export default router;
