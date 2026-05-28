import {
  login,
  register,
  resendVerification,
  verifyEmail,
  forgotPassword,
  resetPassword,
} from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production', // HTTPS only in prod
  sameSite: 'lax',
  maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

// ── Existing handlers (unchanged behaviour) ───────────────────────────────────

export const loginHandler = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const { token, role } = await login(email, password);

  res.cookie('token', token, COOKIE_OPTIONS);
  res.json({ success: true, role });
});

export const logoutHandler = (_req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out' });
};

export const meHandler = (req, res) => {
  res.json({ success: true, user: { id: req.user.id, role: req.user.role } });
};

// ── New handlers ──────────────────────────────────────────────────────────────

export const registerHandler = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  const { emailSent } = await register(email, password);

  res.status(201).json({
    success:   true,
    emailSent, // lets the frontend know if SMTP delivery failed
    message:   emailSent
      ? 'Account created. Please check your email (and spam folder) to verify your account.'
      : 'Account created, but we could not send the verification email right now. Use the "Resend verification email" option on the login page.',
  });
});

export const resendVerificationHandler = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required' });

  const { emailSent } = await resendVerification(email);

  res.json({
    success:   true,
    emailSent,
    message:   emailSent
      ? 'Verification email sent. Please check your inbox and spam folder.'
      : 'Could not send the email right now. Please try again in a few minutes.',
  });
});

export const verifyEmailHandler = asyncHandler(async (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.status(400).json({ message: 'Verification token is required' });
  }

  await verifyEmail(token);

  // Redirect to the frontend login page with a success flag.
  // Falls back to a plain JSON response if CLIENT_URL is not set.
  const clientUrl = process.env.CLIENT_URL;
  if (clientUrl) {
    return res.redirect(`${clientUrl}/login?verified=true`);
  }
  res.json({ success: true, message: 'Email verified. You can now log in.' });
});

export const forgotPasswordHandler = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  await forgotPassword(email);

  // Always return the same message — never reveal whether the email exists
  res.json({
    success: true,
    message: 'If that email is registered, you will receive a password reset link shortly.',
  });
});

export const resetPasswordHandler = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    return res.status(400).json({ message: 'Token and new password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  await resetPassword(token, password);

  res.json({ success: true, message: 'Password updated. You can now log in with your new password.' });
});
