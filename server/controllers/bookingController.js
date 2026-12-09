const Booking = require("../models/Booking");
const OTP = require("../models/Otp");
const Event = require("../models/Event");
const { sendOTPEmail, sendBookingEmail } = require("../utils/email");

const generateOTP = () => {
  Math.floor(100000 + Math.random() * 900000).toString();
};
exports.sendBookingOTP = async (req, res) => {
  const otp = generateOTP();
  await OTP.create({ email: req}) 
  
};
