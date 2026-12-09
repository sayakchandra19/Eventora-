const crypto = require("crypto");

const OTP_EXPIRY_SECONDS = 300;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtp(otp) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(otp), salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyOtpHash(submittedOtp, storedHash) {
  if (typeof submittedOtp !== "string" || typeof storedHash !== "string") {
    return false;
  }

  const parts = storedHash.split(":");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return false;
  }

  const [salt, expectedHex] = parts;
  const expectedBuffer = Buffer.from(expectedHex, "hex");
  const actualBuffer = crypto.scryptSync(submittedOtp, salt, 32);

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

module.exports = {
  OTP_EXPIRY_SECONDS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
};
