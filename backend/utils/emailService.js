'use strict';

const { Resend } = require('resend');

/*
 * Email delivery via Resend.
 * - Set RESEND_API_KEY (https://resend.com/api-keys) and optionally
 *   EMAIL_FROM (defaults to onboarding@resend.dev for testing; verify a
 *   domain at resend.com/domains for production sending).
 * - Every sender here is graceful when email is not configured: it
 *   returns { success: false, error: 'Email not configured' } and never
 *   throws, so callers can treat email as best-effort.
 */

const NOT_CONFIGURED = 'Email not configured';

function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout(bodyHtml) {
  return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #5227FF;">Subscription Manager</h2>
        ${bodyHtml}
        <hr style="border: 1px solid #eee; margin: 20px 0;">
        <p style="color: #666; font-size: 12px;">This is an automated email, please do not reply.</p>
      </div>
    `;
}

async function sendEmail({ to, subject, html }) {
  const resend = getResendClient();
  if (!resend) {
    console.warn('[emailService] RESEND_API_KEY is not set; skipping email send.');
    return { success: false, error: NOT_CONFIGURED };
  }
  try {
    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
      to,
      subject,
      html,
    });
    if (error) {
      console.error('[emailService] Resend error:', error.message || error);
      return { success: false, error: error.message || 'Email send failed' };
    }
    return { success: true, messageId: data && data.id };
  } catch (error) {
    console.error('[emailService] Error sending email:', error.message);
    return { success: false, error: error.message };
  }
}

/** Password-reset link email for the forgot-password flow. */
const sendPasswordResetEmail = async (email, resetUrl) => {
  const safeUrl = escapeHtml(resetUrl);
  return sendEmail({
    to: email,
    subject: 'Reset your password - Subscription Manager',
    html: layout(`
        <p>Hello,</p>
        <p>We received a request to reset your Subscription Manager password.</p>
        <p><a href="${safeUrl}" style="display:inline-block;padding:10px 18px;background:#5227FF;color:#fff;text-decoration:none;border-radius:6px;">Reset password</a></p>
        <p>Or open this link: <a href="${safeUrl}">${safeUrl}</a></p>
        <p>This link expires in 1 hour. If you didn't request this, please ignore this email — your password will not change.</p>
    `),
  });
};

function formatDate(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/**
 * Renewal reminder for one subscription.
 * `subscription` may carry a precomputed `daysUntil` for the wording.
 */
const sendReminderEmail = async (email, subscription) => {
  const sub = subscription || {};
  const name = escapeHtml(sub.name || 'your subscription');
  const currency = escapeHtml(sub.currency || 'INR');
  const price = Number.isFinite(Number(sub.price)) ? Number(sub.price) : null;
  const due = formatDate(sub.nextBillingDate);
  const days = Number.isFinite(Number(sub.daysUntil)) ? Number(sub.daysUntil) : null;
  const when =
    days === null ? '' : days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;

  const details = [
    price !== null ? `<li>Amount: <strong>${currency} ${escapeHtml(price)}</strong></li>` : '',
    sub.billingCycle ? `<li>Billing cycle: ${escapeHtml(sub.billingCycle)}</li>` : '',
    due ? `<li>Next billing date: <strong>${escapeHtml(due)}</strong>${when ? ` (${when})` : ''}</li>` : '',
    sub.paymentMethod ? `<li>Payment method: ${escapeHtml(sub.paymentMethod)}</li>` : '',
  ]
    .filter(Boolean)
    .join('');

  return sendEmail({
    to: email,
    subject: `Reminder: ${sub.name || 'Subscription'} renews ${when || 'soon'} - Subscription Manager`,
    html: layout(`
        <p>Hello,</p>
        <p>Your subscription <strong>${name}</strong> is due to renew${when ? ` <strong>${when}</strong>` : ' soon'}.</p>
        ${details ? `<ul>${details}</ul>` : ''}
        <p>If you no longer use it, consider cancelling before the billing date.</p>
    `),
  });
};

module.exports = {
  sendPasswordResetEmail,
  sendReminderEmail,
  isEmailConfigured,
  escapeHtml,
  getResendClient,
};
