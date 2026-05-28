import { Router }       from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireAdmin } from '../middleware/role.middleware.js';
import {
  createUser,
  getUsers,
  updateUserRole,
  deleteUser,
} from '../controllers/user.controller.js';

const router = Router();

router.get('/',            authenticate, requireAdmin, getUsers);
router.post('/',           authenticate, requireAdmin, createUser);
router.patch('/:id/role',  authenticate, requireAdmin, updateUserRole);
router.delete('/:id',      authenticate, requireAdmin, deleteUser);

export default router;
