/**
 * email.service.js
 *
 * Resend-powered transactional email service.
 *
 * Required env vars:
 *   RESEND_API_KEY  — from https://resend.com/api-keys
 *   EMAIL_FROM      — verified sender address  (e.g. noreply@yourdomain.com)
 *                     Use onboarding@resend.dev only for local testing.
 *
 * Optional:
 *   APP_URL         — backend base URL  (for email-verification links)
 *   CLIENT_URL      — frontend base URL (for password-reset links)
 */

import { Resend } from 'resend';

// ── Client ────────────────────────────────────────────────────────────────────

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_ADDRESS = process.env.EMAIL_FROM
  ? `Engineer MIS <${process.env.EMAIL_FROM}>`
  : 'Engineer MIS <onboarding@resend.dev>';

if (!process.env.RESEND_API_KEY) {
  console.warn('[Email] RESEND_API_KEY is not set — emails will not be delivered.');
}

// ── Shared HTML layout ────────────────────────────────────────────────────────

function buildEmail({ to, subject, heading, body, buttonLabel, buttonUrl }) {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#1e293b;border-radius:12px;overflow:hidden;border:1px solid #334155;">

          <!-- Header -->
          <tr>
            <td style="background:#1d4ed8;padding:28px 32px;">
              <p style="margin:0;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;">
                ⚡ Engineer MIS
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 12px;font-size:18px;font-weight:600;color:#f1f5f9;">${heading}</h2>
              <p style="margin:0 0 28px;font-size:14px;line-height:1.7;color:#94a3b8;">${body}</p>

              <!-- CTA button -->
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="border-radius:8px;background:#2563eb;">
                    <a href="${buttonUrl}"
                       style="display:inline-block;padding:12px 28px;font-size:14px;font-weight:600;
                              color:#ffffff;text-decoration:none;border-radius:8px;">
                      ${buttonLabel}
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Fallback URL -->
              <p style="margin:24px 0 0;font-size:12px;color:#475569;">
                If the button doesn't work, copy and paste this link into your browser:<br/>
                <a href="${buttonUrl}" style="color:#60a5fa;word-break:break-all;">${buttonUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px;border-top:1px solid #334155;">
              <p style="margin:0;font-size:12px;color:#475569;">
                This email was sent by Engineer MIS. If you did not request this, you can safely ignore it.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { to, subject, html };
}

// ── Send helper ───────────────────────────────────────────────────────────────

/**
 * Sends one email via Resend. Returns true on success, false on failure.
 * Never throws — callers decide how to react to a failed send.
 */
async function sendMail({ to, subject, html }) {
  if (!process.env.RESEND_API_KEY) {
    console.error(`[Email] Cannot send to ${to} — RESEND_API_KEY is missing.`);
    return false;
  }

  try {
    const { data, error } = await resend.emails.send({
      from:    FROM_ADDRESS,
      to:      [to],
      subject,
      html,
    });

    if (error) {
      console.error(`[Email] Resend rejected send to ${to}:`, error.message);
      return false;
    }

    console.log(`[Email] Sent to ${to} — resend id: ${data.id}`);
    return true;
  } catch (err) {
    console.error(`[Email] Unexpected error sending to ${to}:`, err.message);
    return false;
  }
}

// ── Public functions ──────────────────────────────────────────────────────────

/**
 * Send an email verification link to a newly registered user.
 * Returns true if the email was sent, false if it failed.
 */
export async function sendVerificationEmail(email, rawToken) {
  const appUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 5001}`;
  const url    = `${appUrl}/api/auth/verify-email?token=${rawToken}`;

  const mail = buildEmail({
    to:          email,
    subject:     'Verify your Engineer MIS account',
    heading:     'Confirm your email address',
    body:        'Thanks for registering. Click the button below to verify your email address and activate your account. This link is valid for <strong style="color:#f1f5f9;">24 hours</strong>.',
    buttonLabel: 'Verify Email',
    buttonUrl:   url,
  });

  return sendMail(mail);
}

/**
 * Send a password-reset link.
 * Returns true if the email was sent, false if it failed.
 */
export async function sendResetPasswordEmail(email, rawToken) {
  const clientUrl = process.env.CLIENT_URL || process.env.APP_URL || 'http://localhost:5173';
  const url       = `${clientUrl}/reset-password?token=${rawToken}`;

  const mail = buildEmail({
    to:          email,
    subject:     'Reset your Engineer MIS password',
    heading:     'Password reset request',
    body:        'We received a request to reset your password. Click the button below to set a new one. This link expires in <strong style="color:#f1f5f9;">15 minutes</strong>. If you did not request a password reset, ignore this email.',
    buttonLabel: 'Reset Password',
    buttonUrl:   url,
  });

  return sendMail(mail);
}
