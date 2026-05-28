import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireAdmin } from '../middleware/role.middleware.js';
import {
  getTechnologies,
  getHierarchy,
  createTechnology,
  updateTechnology,
  deleteTechnology,
} from '../controllers/technology.controller.js';

const router = Router();

// /hierarchy must come before /:id to avoid being treated as an ID param
router.get('/hierarchy', authenticate, getHierarchy);

router.get('/',      authenticate,               getTechnologies);
router.post('/',     authenticate, requireAdmin, createTechnology);
router.put('/:id',   authenticate, requireAdmin, updateTechnology);
router.delete('/:id',authenticate, requireAdmin, deleteTechnology);

export default router;
