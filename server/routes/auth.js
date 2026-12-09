const express = require("express");
const router = express.Router();
const {
  registerUser,
  loginUser,
  verifyOTP,
  resendOTP,
  forgotPassword,
  resetPassword,
  verifyToken,
} = require("../controllers/authController");
const {
  resendOtpLimiter,
  verifyOtpLimiter,
} = require("../middleware/rateLimiter");

// Register
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

// OTP Verification & Resend
router.post("/verify-otp", verifyOtpLimiter, verifyOTP);
router.post("/resend-otp", resendOtpLimiter, resendOTP);

// Password Reset
router.post("/forgot-password", resendOtpLimiter, forgotPassword);
router.post("/reset-password", verifyOtpLimiter, resetPassword);

// Verify JWT Token
router.get("/verify-token", verifyToken);

module.exports = router;
