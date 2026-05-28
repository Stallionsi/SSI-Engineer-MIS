/**
 * token.util.js
 *
 * Secure token generation for email verification and password reset.
 *
 * Strategy:
 *   - Generate a cryptographically random 32-byte hex string (sent in the email link).
 *   - Store only the SHA-256 hash of that token in the database.
 *   - On verification: hash the incoming token and compare with the stored hash.
 *
 * Why SHA-256 (not bcrypt)?
 *   Tokens are 256-bit random values — brute-forcing is infeasible regardless
 *   of hashing algorithm. SHA-256 is fast here by design; bcrypt's cost factor
 *   buys nothing when the input entropy is already this high.
 */

import crypto from 'crypto';

/**
 * Generate a raw token to embed in an email link.
 * @returns {string} 64-character hex string
 */
export function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash a raw token for safe storage in MongoDB.
 * @param {string} rawToken
 * @returns {string} SHA-256 hex digest
 */
export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Return the Date object for N minutes from now.
 * @param {number} minutes
 * @returns {Date}
 */
export function expiresInMinutes(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000);
}
