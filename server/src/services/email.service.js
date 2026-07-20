import nodemailer from "nodemailer";

/**
 * SIGNALHIRE — ELITE EMAIL SERVICE
 * Handles outgoing transactional emails via SMTP or Ethereal fallback.
 */

let transporter;

async function getTransporter() {
  if (transporter) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    // Production / Configured SMTP
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT || "587"),
      secure: SMTP_PORT === "465",
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
  } else {
    // Development Fallback: Ethereal Email (Auto-generated)
    console.log("⚠️ No SMTP configuration found. Creating ethereal test account...");
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  return transporter;
}

export async function sendResetEmail(email, token) {
  const mailTransporter = await getTransporter();
  const resetUrl = `${process.env.CLIENT_ORIGIN || "http://localhost:5174"}/reset-password/${token}`;

  const mailOptions = {
    from: `"SignalHire Studio" <noreply@signalhire.ai>`,
    to: email,
    subject: "Reset your SignalHire Studio Password",
    text: `You requested a password reset. Please click the link below to reset your password:\n\n${resetUrl}\n\nIf you did not request this, please ignore this email. Link expires in 1 hour.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
        <h2 style="color: #38c7ff;">SignalHire Studio</h2>
        <p>You requested a password reset for your account.</p>
        <p>Click the button below to set a new password:</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #38c7ff; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">Reset Password</a>
        <p style="font-size: 12px; color: #666; margin-top: 20px;">
          If the button doesn't work, copy and paste this link into your browser:<br>
          <a href="${resetUrl}">${resetUrl}</a>
        </p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="font-size: 11px; color: #999;">If you did not request this, you can safely ignore this email. This link will expire in 1 hour.</p>
      </div>
    `,
  };

  const info = await mailTransporter.sendMail(mailOptions);

  if (nodemailer.getTestMessageUrl(info)) {
    console.log("📧 Test Email URL:", nodemailer.getTestMessageUrl(info));
    return nodemailer.getTestMessageUrl(info);
  }

  return true;
}
