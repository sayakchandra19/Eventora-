const path = require("path");
const nodemailer = require("nodemailer");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "../.env") });

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const OTP_EMAIL_COPY = {
  account_verification: {
    subject: "Verify Your Email Address - Eventora",
    badge: "Email Verification",
    title: "Verify Your Eventora Account",
    message:
      "Please use the following one-time password (OTP) to verify your new Eventora account.",
  },
  event_booking: {
    subject: "Eventora Booking Verification",
    badge: "Booking Verification",
    title: "Confirm Your Event Booking",
    message:
      "Please use the following one-time password (OTP) to verify and confirm your event booking.",
  },
  password_reset: {
    subject: "Reset Your Password - Eventora",
    badge: "Password Reset",
    title: "Reset Your Eventora Password",
    message:
      "You requested to reset your Eventora password. Use the one-time password (OTP) below to proceed.",
  },
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hasSmtpCredentials() {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

function renderEmailShell({ badge, title, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F5F7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#252525;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#F5F5F7" style="background-color:#F5F5F7;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background-color:#FFFFFF;border-radius:16px;border:1px solid #E6E3F2;overflow:hidden;">
          <tr>
            <td height="6" bgcolor="#6C3BDB" style="background-color:#6C3BDB;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td align="center" style="padding:28px 36px 20px 36px;border-bottom:1px solid #F0EFF6;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                <tr>
                  <td align="center" valign="middle" bgcolor="#6C3BDB" style="background-color:#6C3BDB;width:34px;height:34px;border-radius:9px;font-size:18px;font-weight:800;color:#FFFFFF;line-height:34px;text-align:center;">E</td>
                  <td width="10">&nbsp;</td>
                  <td align="left" valign="middle" style="font-size:22px;font-weight:800;letter-spacing:-0.4px;color:#252525;">Eventora</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:34px 36px 30px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 16px auto;">
                <tr>
                  <td align="center" bgcolor="#F3EEFF" style="background-color:#F3EEFF;border:1px solid #E2D6FC;border-radius:999px;padding:6px 14px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#6C3BDB;">
                    ${escapeHtml(badge)}
                  </td>
                </tr>
              </table>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td align="center" bgcolor="#FAFAFC" style="background-color:#FAFAFC;border-top:1px solid #EFEFF5;padding:20px 36px 24px 36px;">
              <p style="margin:0 0 4px 0;font-size:13px;font-weight:600;color:#252525;">&copy; 2026 Eventora</p>
              <p style="margin:0;font-size:12px;color:#6E6E78;">Making every event memorable.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendBookingEmail(userEmailOrPayload, userNameArg, eventTitleArg) {
  const payload =
    userEmailOrPayload && typeof userEmailOrPayload === "object"
      ? userEmailOrPayload
      : { email: userEmailOrPayload, name: userNameArg, eventTitle: eventTitleArg };

  const { email, name, eventTitle } = payload;

  if (!hasSmtpCredentials()) {
    return { success: false, error: "SMTP credentials are not configured" };
  }
  if (!email || !eventTitle) {
    return { success: false, error: "Recipient email and event title are required" };
  }

  const safeName = escapeHtml(name || "Guest");
  const safeEvent = escapeHtml(eventTitle);

  const html = renderEmailShell({
    badge: "Booking Confirmed",
    title: `Booking Confirmed: ${eventTitle}`,
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:24px;font-weight:700;line-height:32px;color:#252525;text-align:center;">Hi ${safeName}!</h1>
      <p style="margin:0 0 24px 0;font-size:15px;line-height:24px;color:#52525E;text-align:center;">
        Your booking for the event below is confirmed. Thank you for choosing Eventora.
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr>
          <td align="center" bgcolor="#F7F4FF" style="background-color:#F7F4FF;border:1.5px solid #D4C4FA;border-radius:12px;padding:20px;">
            <div style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#6C3BDB;">Confirmed Event</div>
            <div style="margin:0;font-size:19px;font-weight:700;color:#252525;">${safeEvent}</div>
          </td>
        </tr>
      </table>`,
  });

  try {
    const info = await module.exports.transporter.sendMail({
      from: `"Eventora" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: `Booking Confirmed: ${eventTitle}`,
      text: `Hi ${name || "Guest"}, your booking for "${eventTitle}" is confirmed. Thank you for choosing Eventora.`,
      html,
    });
    console.log(`Booking email sent successfully to ${email}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Error sending booking email:", error.message || error);
    return { success: false, error: error.message || "Failed to send email" };
  }
}

async function sendOTPEmail(userEmailOrPayload, otpArg, typeArg = "account_verification") {
  const payload =
    userEmailOrPayload && typeof userEmailOrPayload === "object"
      ? userEmailOrPayload
      : { email: userEmailOrPayload, otp: otpArg, type: typeArg };

  const { email, otp, type = "account_verification" } = payload;

  if (!hasSmtpCredentials()) {
    return { success: false, error: "SMTP credentials are not configured" };
  }
  if (!email || !otp) {
    return { success: false, error: "Recipient email and OTP are required" };
  }

  const copy = OTP_EMAIL_COPY[type] || OTP_EMAIL_COPY.account_verification;
  const safeOtp = escapeHtml(otp);

  const html = renderEmailShell({
    badge: copy.badge,
    title: copy.subject,
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:24px;font-weight:700;line-height:32px;color:#252525;text-align:center;">${escapeHtml(copy.title)}</h1>
      <p style="margin:0 0 26px 0;font-size:15px;line-height:24px;color:#52525E;text-align:center;">
        ${escapeHtml(copy.message)}
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 20px 0;">
        <tr>
          <td align="center" bgcolor="#F7F4FF" style="background-color:#F7F4FF;border:1.5px solid #D4C4FA;border-radius:12px;padding:22px 16px;">
            <div style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#6C3BDB;">Your Verification Code</div>
            <div style="margin:0;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;letter-spacing:7px;line-height:42px;color:#6C3BDB;">${safeOtp}</div>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 20px 0;font-size:14px;line-height:22px;color:#252525;text-align:center;">
        This code expires in <strong style="color:#6C3BDB;">5 minutes</strong>.
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr>
          <td bgcolor="#FAFAFC" style="background-color:#FAFAFC;border-left:3px solid #6C3BDB;border-radius:0 8px 8px 0;padding:12px 14px;">
            <p style="margin:0;font-size:13px;line-height:20px;color:#555562;">
              If you did not request this code, please ignore this email.
            </p>
          </td>
        </tr>
      </table>`,
  });

  try {
    const info = await module.exports.transporter.sendMail({
      from: `"Eventora" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: copy.subject,
      text: `${copy.message}\n\nVerification Code: ${otp}\n\nThis code expires in 5 minutes. If you did not request this, please ignore this email.`,
      html,
    });
    console.log(`OTP sent to ${email} for ${type}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Error sending OTP email to ${email} for ${type}:`, error.message || error);
    return { success: false, error: error.message || "Failed to send OTP email" };
  }
}

module.exports = {
  transporter,
  sendBookingEmail,
  sendOTPEmail,
  sendOtpEmail: sendOTPEmail,
};
