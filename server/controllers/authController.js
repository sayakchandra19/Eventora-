const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const OTP = require("../models/OTP");
const { sendOTPEmail } = require("../utils/email");
const {
  OTP_EXPIRY_SECONDS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
} = require("../utils/otp");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function isValidEmail(email) {
  return email.length > 0 && email.length <= 254 && EMAIL_REGEX.test(email);
}

function generateToken(id, role) {
  if (!process.env.JWT_SECRET) {
    const err = new Error("JWT_SECRET is not configured");
    err.statusCode = 500;
    err.publicMessage = "Server authentication configuration error";
    throw err;
  }
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

/**
 * Generate, send via email, and store a hashed OTP for the given email and action.
 * Enforces cooldown when `respectCooldown` is true.
 */
async function issueOtp({ email, action, respectCooldown = false }) {
  const existingOtp = await OTP.findOne({ email, action }).sort({
    createdAt: -1,
  });

  if (respectCooldown && existingOtp?.lastSentAt) {
    const elapsedMs = Date.now() - existingOtp.lastSentAt.getTime();
    const cooldownMs = OTP_RESEND_COOLDOWN_SECONDS * 1000;
    if (elapsedMs < cooldownMs) {
      const retryAfter = Math.max(
        1,
        Math.ceil((cooldownMs - elapsedMs) / 1000)
      );
      return { sent: false, cooldown: true, retryAfter };
    }
  }

  const otp = generateOtp();
  const hashedOtp = hashOtp(otp);

  const emailResult = await sendOTPEmail(email, otp, action);
  if (!emailResult.success) {
    return { sent: false, cooldown: false, error: emailResult.error };
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_SECONDS * 1000);

  await OTP.deleteMany({ email, action });
  await OTP.create({
    email,
    otp: hashedOtp,
    action,
    attempts: 0,
    lastSentAt: now,
    createdAt: now,
    expiresAt,
  });

  return { sent: true, cooldown: false };
}

/**
 * Validate and consume a submitted OTP for the given email and action.
 */
async function consumeOtp({ email, action, submittedOtp }) {
  const otpRecord = await OTP.findOne({ email, action }).sort({
    createdAt: -1,
  });

  if (!otpRecord) {
    return { ok: false, status: 400, message: "Invalid OTP" };
  }

  if (otpRecord.expiresAt.getTime() <= Date.now()) {
    await OTP.deleteMany({ email, action });
    return { ok: false, status: 400, message: "OTP has expired" };
  }

  if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
    await OTP.deleteMany({ email, action });
    return {
      ok: false,
      status: 429,
      message: "Too many failed OTP attempts. Please request a new OTP.",
    };
  }

  const otpStr =
    typeof submittedOtp === "number"
      ? String(submittedOtp)
      : typeof submittedOtp === "string"
      ? submittedOtp.trim()
      : "";

  const isValidFormat = /^\d{6}$/.test(otpStr);
  const isMatch = isValidFormat && verifyOtpHash(otpStr, otpRecord.otp);

  if (!isMatch) {
    otpRecord.attempts += 1;
    if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
      await OTP.deleteMany({ email, action });
      return {
        ok: false,
        status: 429,
        message: "Too many failed OTP attempts. Please request a new OTP.",
      };
    }
    await otpRecord.save();
    return { ok: false, status: 400, message: "Invalid OTP" };
  }

  await OTP.deleteMany({ email, action });
  return { ok: true };
}

// Register User
exports.registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const normalizedEmail = normalizeEmail(email);

    if (
      !trimmedName ||
      !normalizedEmail ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Name, email, and password are required",
      });
    }

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      return res.status(400).json({
        message: "Name must be between 2 and 100 characters",
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long",
      });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(409).json({ message: "User already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
      role: "user",
      isVerified: false,
    });

    const otpResult = await issueOtp({
      email: normalizedEmail,
      action: "account_verification",
    });

    if (!otpResult.sent) {
      await OTP.deleteMany({
        email: normalizedEmail,
        action: "account_verification",
      });
      await User.deleteOne({ _id: user._id });

      return res.status(502).json({
        message: "Failed to send verification email. Please try again.",
      });
    }

    return res.status(201).json({
      message:
        "User created successfully, verification mail sent please check your mail",
      email: user.email,
      expiresIn: OTP_EXPIRY_SECONDS,
    });
  } catch (error) {
    return next(error);
  }
};

// Login User
exports.loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || typeof password !== "string" || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res
        .status(401)
        .json({ message: "User not found, please Sign Up first" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isVerified && user.role === "user") {
      await issueOtp({
        email: normalizedEmail,
        action: "account_verification",
        respectCooldown: true,
      });

      return res.status(403).json({
        message: "User not verified, please verify your email",
      });
    }

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      message: "User logged in successfully",
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      token,
    });
  } catch (error) {
    return next(error);
  }
};

// Verify OTP
exports.verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !otp) {
      return res.status(400).json({
        message: "Email and OTP are required",
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: "User is already verified" });
    }

    const verification = await consumeOtp({
      email: normalizedEmail,
      action: "account_verification",
      submittedOtp: otp,
    });

    if (!verification.ok) {
      return res
        .status(verification.status)
        .json({ message: verification.message });
    }

    user.isVerified = true;
    await user.save();

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      message: "User verified successfully",
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      token,
    });
  } catch (error) {
    return next(error);
  }
};

// Resend Verification OTP
exports.resendOTP = async (req, res, next) => {
  try {
    const { email } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: "User is already verified" });
    }

    const otpResult = await issueOtp({
      email: normalizedEmail,
      action: "account_verification",
      respectCooldown: true,
    });

    if (otpResult.cooldown) {
      return res.status(429).json({
        message: `Please wait ${otpResult.retryAfter} seconds before requesting a new OTP`,
        retryAfter: otpResult.retryAfter,
      });
    }

    if (!otpResult.sent) {
      return res.status(502).json({
        message: "Failed to send verification email. Please try again.",
      });
    }

    return res.status(200).json({
      message: "OTP sent successfully",
      expiresIn: OTP_EXPIRY_SECONDS,
    });
  } catch (error) {
    return next(error);
  }
};

// Forgot Password
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const otpResult = await issueOtp({
      email: normalizedEmail,
      action: "password_reset",
      respectCooldown: true,
    });

    if (otpResult.cooldown) {
      return res.status(429).json({
        message: `Please wait ${otpResult.retryAfter} seconds before requesting a new OTP`,
        retryAfter: otpResult.retryAfter,
      });
    }

    if (!otpResult.sent) {
      return res.status(502).json({
        message: "Failed to send password reset email. Please try again.",
      });
    }

    return res.status(200).json({
      message: "Password reset OTP sent successfully",
      expiresIn: OTP_EXPIRY_SECONDS,
    });
  } catch (error) {
    return next(error);
  }
};

// Reset Password
exports.resetPassword = async (req, res, next) => {
  try {
    const { email, otp, password } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !otp || typeof password !== "string" || !password) {
      return res.status(400).json({
        message: "Email, OTP, and new password are required",
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const verification = await consumeOtp({
      email: normalizedEmail,
      action: "password_reset",
      submittedOtp: otp,
    });

    if (!verification.ok) {
      return res
        .status(verification.status)
        .json({ message: verification.message });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();

    return res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    return next(error);
  }
};

// Verify Token
exports.verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication token missing" });
    }

    const token = authHeader.split(" ")[1]?.trim();
    if (!token) {
      return res.status(401).json({ message: "Authentication token missing" });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Server authentication configuration error",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (_err) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (!user.isVerified && user.role === "user") {
      return res.status(403).json({
        message: "User not verified, please verify your email",
      });
    }

    return res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
    });
  } catch (error) {
    return next(error);
  }
};
