import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { generateToken, hashToken, expiresInMinutes } from '../utils/token.util.js';
import { sendVerificationEmail, sendResetPasswordEmail } from './email.service.js';

// ── Login ─────────────────────────────────────────────────────────────────────

export async function login(email, password) {
  const user = await User.findOne({ email });

  // Same error for both bad email and bad password — prevents user enumeration
  const credentialError = Object.assign(
    new Error('Invalid email or password'),
    { status: 401 }
  );

  if (!user) throw credentialError;

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw credentialError;

  // Block unverified users — separate, distinct message
  if (!user.isVerified) {
    throw Object.assign(
      new Error('Please verify your email before logging in'),
      { status: 403 }
    );
  }

  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  return { token, role: user.role };
}

// ── Register ──────────────────────────────────────────────────────────────────

export async function register(email, password) {
  // Check for duplicate before creating — gives a cleaner error than the Mongoose 11000
  const existing = await User.findOne({ email });
  if (existing) {
    throw Object.assign(new Error('An account with that email already exists'), { status: 409 });
  }

  const rawToken = generateToken();

  const user = await User.create({
    email,
    password,                              // pre-save hook hashes it
    isVerified:               false,
    verificationToken:        hashToken(rawToken),
    verificationTokenExpires: expiresInMinutes(24 * 60), // 24 hours
  });

  // Returns true if email was delivered to SMTP, false if SMTP rejected it.
  const emailSent = await sendVerificationEmail(email, rawToken);

  return { id: user._id, email: user.email, emailSent };
}

// ── Resend verification email ─────────────────────────────────────────────────

export async function resendVerification(email) {
  const user = await User.findOne({ email: email.toLowerCase() });

  // Always respond the same way — don't reveal whether the address is registered
  if (!user || user.isVerified) return { emailSent: true };

  // Issue a fresh token (old one may have expired)
  const rawToken = generateToken();
  user.verificationToken        = hashToken(rawToken);
  user.verificationTokenExpires = expiresInMinutes(24 * 60);
  await user.save();

  const emailSent = await sendVerificationEmail(email, rawToken);
  return { emailSent };
}

// ── Verify email ──────────────────────────────────────────────────────────────

export async function verifyEmail(rawToken) {
  const hashed = hashToken(rawToken);

  const user = await User.findOne({
    verificationToken:        hashed,
    verificationTokenExpires: { $gt: new Date() },
  });

  if (!user) {
    throw Object.assign(
      new Error('Verification link is invalid or has expired'),
      { status: 400 }
    );
  }

  user.isVerified               = true;
  user.verificationToken        = null;
  user.verificationTokenExpires = null;
  await user.save();
}

// ── Forgot password ───────────────────────────────────────────────────────────

export async function forgotPassword(email) {
  const user = await User.findOne({ email });

  // Always return success — never reveal whether the email is registered
  if (!user) return;

  const rawToken = generateToken();

  user.resetPasswordToken   = hashToken(rawToken);
  user.resetPasswordExpires = expiresInMinutes(15);
  await user.save();

  await sendResetPasswordEmail(email, rawToken);
}

// ── Reset password ────────────────────────────────────────────────────────────

export async function resetPassword(rawToken, newPassword) {
  const hashed = hashToken(rawToken);

  const user = await User.findOne({
    resetPasswordToken:   hashed,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    throw Object.assign(
      new Error('Reset link is invalid or has expired'),
      { status: 400 }
    );
  }

  user.password             = newPassword;  // pre-save hook re-hashes
  user.resetPasswordToken   = null;         // token consumed — cannot be reused
  user.resetPasswordExpires = null;
  await user.save();
}
