import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { query } from '../db.js';
import { resolveNotificationCategory } from './notification-category.js';

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function readProviders() {
  const rows = await query(
    "SELECT setting_key, setting_value FROM platform_settings WHERE setting_key IN ('email_provider', 'push_provider')"
  );
  return Object.fromEntries(rows.map((row) => [row.setting_key, String(row.setting_value || '').toUpperCase()]));
}

async function sendWithResend({ to, subject, text }) {
  if (!config.integrations.resendApiKey) return false;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.integrations.resendApiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: config.integrations.emailFrom,
      to: [to],
      subject,
      text,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#17212b"><h2>${escapeHtml(subject)}</h2><p>${escapeHtml(text)}</p><p style="color:#687684">É pra já · serviços certos, sem espera</p></div>`
    })
  });
  if (!response.ok) throw new Error(`Resend respondeu com status ${response.status}.`);
  return true;
}

async function sendWithSmtp({ to, subject, text }) {
  const smtp = config.integrations.smtp;
  if (!smtp.host || !smtp.user || !smtp.password) return false;
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: { user: smtp.user, pass: smtp.password }
  });
  await transport.sendMail({
    from: config.integrations.emailFrom,
    to,
    subject,
    text,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#17212b"><h2>${escapeHtml(subject)}</h2><p>${escapeHtml(text)}</p><p style="color:#687684">É pra já · serviços certos, sem espera</p></div>`
  });
  return true;
}

export async function sendConfiguredEmail({ to, subject, text }) {
  const providers = await readProviders();
  if (providers.email_provider === 'RESEND') {
    return sendWithResend({ to, subject, text });
  }
  if (providers.email_provider === 'SMTP') {
    return sendWithSmtp({ to, subject, text });
  }
  return false;
}

async function sendExpoPush(tokens, { title, message, actionView }) {
  if (!tokens.length) return false;
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(config.integrations.expoAccessToken ? { Authorization: `Bearer ${config.integrations.expoAccessToken}` } : {})
    },
    body: JSON.stringify(tokens.map((token) => ({
      to: token,
      sound: 'default',
      title,
      body: message,
      data: actionView ? { actionView } : {}
    })))
  });
  if (!response.ok) throw new Error(`Expo Push respondeu com status ${response.status}.`);
  return true;
}

function categoryIsEnabled(preference, category) {
  if (category === 'billing') return Boolean(preference.billing_updates);
  if (category === 'marketing') return Boolean(preference.marketing_enabled);
  if (category === 'service') return Boolean(preference.service_updates);
  return true;
}

export async function dispatchExternalNotification({ userId, title, message, actionView = null, category = null }) {
  try {
    const [users, preferences, providers] = await Promise.all([
      query('SELECT email FROM users WHERE id = ? AND status = \'ATIVO\' LIMIT 1', [userId]),
      query(
        `SELECT email_enabled, push_enabled, service_updates, billing_updates, marketing_enabled
        FROM notification_preferences
        WHERE user_id = ?
        LIMIT 1`,
        [userId]
      ),
      readProviders()
    ]);
    const user = users[0];
    if (!user) return;
    const preference = preferences[0] || {
      email_enabled: true,
      push_enabled: true,
      service_updates: true,
      billing_updates: true,
      marketing_enabled: false
    };
    const resolvedCategory = resolveNotificationCategory(actionView, category);
    if (!categoryIsEnabled(preference, resolvedCategory)) return;

    if (preference.email_enabled && providers.email_provider === 'RESEND') {
      await sendWithResend({ to: user.email, subject: title, text: message });
    } else if (preference.email_enabled && providers.email_provider === 'SMTP') {
      await sendWithSmtp({ to: user.email, subject: title, text: message });
    }

    if (preference.push_enabled && providers.push_provider === 'EXPO') {
      const tokens = await query(
        "SELECT token FROM user_device_tokens WHERE user_id = ? AND platform = 'EXPO' ORDER BY last_seen_at DESC LIMIT 20",
        [userId]
      );
      await sendExpoPush(tokens.map((row) => row.token), { title, message, actionView });
    }
  } catch (error) {
    console.error('Falha ao enviar comunicação externa:', error.message);
  }
}
