import { Router } from 'express';
import {
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
  resendVerificationHandler,
  verifyEmailHandler,
  forgotPasswordHandler,
  resetPasswordHandler,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// ── Existing routes (unchanged) ───────────────────────────────────────────────
router.post('/login',  loginHandler);
router.post('/logout', logoutHandler);
router.get('/me',      authenticate, meHandler);

// ── New routes ────────────────────────────────────────────────────────────────
router.post('/register',             registerHandler);
router.post('/resend-verification',  resendVerificationHandler);
router.get('/verify-email',          verifyEmailHandler);  // GET — clicked from email link
router.post('/forgot-password',      forgotPasswordHandler);
router.post('/reset-password',       resetPasswordHandler);

export default router;
