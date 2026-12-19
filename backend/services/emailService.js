import dns from "node:dns/promises";
import nodemailer from "nodemailer";

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "trashmail.com",
  "fakeinbox.com",
  "getnada.com",
  "dispostable.com",
  "sharklasers.com",
  "maildrop.cc",
  "throwawaymail.com",
  "mintemail.com"
]);

const GMAIL_TYPOS = new Set([
  "gmial.com",
  "gamil.com",
  "gnail.com",
  "gmal.com",
  "gmaill.com",
  "gmail.co",
  "gmail.con",
  "gmail.cm"
]);

const TRUSTED_MAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "proton.me",
  "protonmail.com"
]);

const mxCache = new Map();
let cachedTransporter = null;
let cachedTransporterKey = "";
let lastWarmAttemptAt = 0;

function resolveMxWithTimeout(domain, timeoutMs = 2000) {
  return Promise.race([
    dns.resolveMx(domain),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("DNS_TIMEOUT")), timeoutMs)
    )
  ]);
}

/**
 * Validates that an email is not a disposable/typo/non-existent domain using DNS MX lookup.
 */
export async function validateRealEmailAddress(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
    return { valid: false, message: "Please enter a valid email address." };
  }

  const domain = normalized.split("@")[1];
  if (GMAIL_TYPOS.has(domain)) {
    return {
      valid: false,
      message: `Invalid email domain "@${domain}". Did you mean "@gmail.com"?`
    };
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      message:
        "Temporary or disposable email addresses are not allowed. Please use your real Gmail address."
    };
  }

  if (TRUSTED_MAIL_DOMAINS.has(domain)) {
    return { valid: true };
  }

  const cached = mxCache.get(domain);
  if (cached && Date.now() - cached.checkedAt < 60 * 60 * 1000) {
    return cached.result;
  }

  try {
    const mxRecords = await resolveMxWithTimeout(domain, 2000);
    if (!Array.isArray(mxRecords) || mxRecords.length === 0) {
      const result = {
        valid: false,
        message: "This email domain cannot receive mail. Please enter a real Gmail address."
      };
      mxCache.set(domain, { checkedAt: Date.now(), result });
      return result;
    }
  } catch (err) {
    if (err.code === "ENOTFOUND" || err.code === "ENODATA") {
      const result = {
        valid: false,
        message: "This email domain does not exist. Please enter a real Gmail address."
      };
      mxCache.set(domain, { checkedAt: Date.now(), result });
      return result;
    }
    // If DNS lookup temporarily times out, allow SMTP OTP check to be the gate
  }

  const okResult = { valid: true };
  mxCache.set(domain, { checkedAt: Date.now(), result: okResult });
  return okResult;
}

export function isGmailConfigured() {
  return Boolean(
    process.env.BREVO_API_KEY?.trim() ||
      process.env.GMAIL_WEBHOOK_URL?.trim() ||
      (process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim())
  );
}

function getGmailTransporter() {
  const user = process.env.GMAIL_USER.trim();
  const pass = process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, "");
  const key = `${user}:${pass}`;

  if (cachedTransporter && cachedTransporterKey === key) {
    return cachedTransporter;
  }

  if (cachedTransporter) {
    try {
      cachedTransporter.close();
    } catch {
      // ignore close errors
    }
  }

  cachedTransporterKey = key;
  cachedTransporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
    family: 4,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    auth: { user, pass }
  });

  return cachedTransporter;
}

/**
 * Pre-warms the pooled Gmail SMTP TLS/AUTH connection in the background
 * so student OTP requests send immediately.
 */
export function warmGmailTransporter() {
  if (
    process.env.BREVO_API_KEY?.trim() ||
    process.env.GMAIL_WEBHOOK_URL?.trim()
  ) {
    return;
  }
  if (!process.env.GMAIL_USER?.trim() || !process.env.GMAIL_APP_PASSWORD?.trim()) {
    return;
  }
  const now = Date.now();
  if (now - lastWarmAttemptAt < 30_000) return;
  lastWarmAttemptAt = now;

  try {
    const transporter = getGmailTransporter();
    transporter.verify().catch(() => {});
  } catch {
    // non-fatal background warmup
  }
}

async function sendViaBrevo({ to, subject, text, html }) {
  const apiKey = process.env.BREVO_API_KEY.trim();
  const senderEmail = (
    process.env.BREVO_SENDER_EMAIL ||
    process.env.GMAIL_USER ||
    ""
  ).trim();

  if (!senderEmail) {
    throw new Error(
      "Set GMAIL_USER or BREVO_SENDER_EMAIL in Render Environment Variables to use Brevo."
    );
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      sender: { name: "Education Hub", email: senderEmail },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html
    }),
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Brevo API error (${response.status}): ${errText || response.statusText}`);
  }

  return { sent: true, provider: "brevo" };
}

async function sendViaWebhook({ to, otp, purpose, subject, text, html }) {
  const webhookUrl = process.env.GMAIL_WEBHOOK_URL.trim();
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      secret: process.env.GMAIL_WEBHOOK_SECRET || process.env.JWT_SECRET,
      to,
      otp,
      purpose,
      subject,
      text,
      html
    }),
    signal: AbortSignal.timeout(12000)
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gmail webhook error (${response.status}): ${errText || response.statusText}`);
  }

  return { sent: true, provider: "webhook" };
}

/**
 * Send a 6-digit verification or password-reset OTP email via HTTPS API (Brevo / Webhook) or Gmail SMTP.
 */
export async function sendOtpEmail({ to, otp, purpose = "reset" }) {
  if (!isGmailConfigured()) {
    return { sent: false, reason: "Email OTP not configured" };
  }

  const isRegister = purpose === "register";
  const subject = isRegister
    ? "Education Hub — Email Verification OTP"
    : "Education Hub — Password Reset OTP";

  const heading = isRegister
    ? "Verify Your Student Account"
    : "Reset Your Password";
  const description = isRegister
    ? "Use the 6-digit OTP below to complete your Education Hub (MATHEMATICS SEMESTER FOR HS) registration."
    : "Use the 6-digit OTP below to reset your Education Hub (MATHEMATICS SEMESTER FOR HS) password.";

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #f0f2f5; padding: 24px;">
      <div style="background: #ffffff; border-radius: 12px; padding: 28px; border: 1px solid #e2e8f0;">
        <h2 style="color: #1e3a8a; margin-top: 0;">${heading}</h2>
        <p style="color: #334155; font-size: 15px; line-height: 1.5;">${description}</p>
        <div style="margin: 22px 0; padding: 16px; background: #eff6ff; border: 2px solid #bfdbfe; border-radius: 8px; text-align: center;">
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1e3a8a;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 13px;">This code expires in <strong>10–15 minutes</strong>. If you did not request this, you can safely ignore this email.</p>
      </div>
    </div>
  `;

  const text = `${heading}: Your OTP is ${otp}. Do not share this code with anyone.`;

  if (process.env.BREVO_API_KEY?.trim()) {
    return sendViaBrevo({ to, subject, text, html });
  }

  if (process.env.GMAIL_WEBHOOK_URL?.trim()) {
    return sendViaWebhook({ to, otp, purpose, subject, text, html });
  }

  const transporter = getGmailTransporter();
  try {
    await transporter.sendMail({
      from: `"Education Hub" <${process.env.GMAIL_USER.trim()}>`,
      to,
      subject,
      text,
      html
    });
  } catch (err) {
    if (
      err.code === "ETIMEDOUT" ||
      err.code === "ESOCKET" ||
      err.code === "ECONNREFUSED" ||
      /timeout/i.test(err.message || "")
    ) {
      throw new Error(
        "SMTP port 465 is blocked on Render Free Tier. Add BREVO_API_KEY or GMAIL_WEBHOOK_URL in Render Environment Variables to deliver OTP over HTTPS."
      );
    }
    throw err;
  }

  return { sent: true, provider: "smtp" };
}
