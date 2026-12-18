import nodemailer from "nodemailer";

export function isGmailConfigured() {
  return Boolean(
    process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()
  );
}

function createGmailTransporter() {
  const user = process.env.GMAIL_USER.trim();
  const pass = process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, "");

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass }
  });
}

/**
 * Send a 6-digit verification or password-reset OTP email via Gmail SMTP.
 */
export async function sendOtpEmail({ to, otp, purpose = "reset" }) {
  if (!isGmailConfigured()) {
    return { sent: false, reason: "Gmail SMTP not configured" };
  }

  const transporter = createGmailTransporter();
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

  await transporter.sendMail({
    from: `"Education Hub" <${process.env.GMAIL_USER.trim()}>`,
    to,
    subject,
    text: `${heading}: Your OTP is ${otp}. Do not share this code with anyone.`,
    html
  });

  return { sent: true };
}
