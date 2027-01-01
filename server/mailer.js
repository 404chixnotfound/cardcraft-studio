/**
 * Sends one-time verification codes by email.
 *
 * Provider is chosen from the environment, in order:
 *   1. BREVO_API_KEY             → Brevo HTTPS API (from BREVO_FROM)
 *   2. RESEND_API_KEY            → Resend API (from RESEND_FROM)
 *   3. SMTP_USER + SMTP_PASS     → any SMTP server (Gmail app
 *      password works locally; note Render blocks outbound SMTP)
 *   4. none                      → code is written to the server log
 *      only (local development). It is NEVER returned to the client.
 */
const nodemailer = require('nodemailer');

let transporter = null;
function smtp() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return transporter;
}

async function sendOtpEmail(email, code) {
  const subject = `${code} is your CardCraft verification code`;
  const text = `Your CardCraft verification code is ${code}. It expires in 10 minutes.\n\nIf you didn't create a CardCraft account, you can ignore this email.`;
  const html = `<div style="font-family:Arial,sans-serif;color:#211f1c;max-width:420px;margin:auto;padding:24px">
    <p style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#e45328;font-weight:700">CardCraft</p>
    <h2 style="margin:8px 0">Verify your email</h2>
    <p>Enter this code to finish creating your account. It expires in 10 minutes.</p>
    <p style="font-size:34px;font-weight:800;letter-spacing:.35em;background:#f5f4f1;border:1px solid #deddd8;border-radius:12px;padding:16px;text-align:center">${code}</p>
    <p style="color:#686661;font-size:13px">If you didn't create a CardCraft account, you can ignore this email.</p>
  </div>`;

  if (process.env.BREVO_API_KEY) {
    const from = process.env.BREVO_FROM || process.env.SMTP_USER;
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'CardCraft', email: from },
        to: [{ email }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Brevo failed (${res.status})`);
    return 'brevo';
  }

  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || 'CardCraft <onboarding@resend.dev>',
        to: [email],
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) throw new Error(`Resend failed (${res.status})`);
    return 'resend';
  }

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    await smtp().sendMail({
      from: process.env.SMTP_FROM || `CardCraft <${process.env.SMTP_USER}>`,
      to: email,
      subject,
      text,
      html,
    });
    return 'smtp';
  }

  console.log(`[dev mailer] OTP for ${email}: ${code}`);
  return 'log';
}

module.exports = { sendOtpEmail };
