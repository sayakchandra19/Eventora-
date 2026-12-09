const mongoose = require("mongoose");

const OTPSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        index: true,
    },

    otp: {
        type: String,
        required: true,
    },

    action: {
        type: String,
        enum: ["account_verification", "event_booking", "password_reset"],
        default: "account_verification",
        required: true,
    },

    attempts: {
        type: Number,
        default: 0,
    },

    lastSentAt: {
        type: Date,
        default: Date.now,
    },

    createdAt: {
        type: Date,
        default: Date.now,
    },

    // Single TTL index (5 min grace after expiresAt so expired OTPs can be reported explicitly)
    expiresAt: {
        type: Date,
        required: true,
        expires: 300,
    },
});

module.exports = mongoose.model("OTP", OTPSchema);
