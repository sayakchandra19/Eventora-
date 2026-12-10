const Booking = require("../models/Bookings.js");
const OTP = require("../models/OTP");
const Event = require("../models/Event");
const { sendOTPEmail, sendBookingEmail } = require("../utils/email");

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};
exports.sendBookingOTP = async (req, res) => {
  const otp = generateOTP();
  await OTP.deleteMany({
    email: req.user.email,
    action: "event_booking",
  });
  await OTP.create({
    email: req.user.email,
    otp: otp,
    action: "event_booking",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });
  await sendOTPEmail(req.user.email, otp, "event_booking");
  res.status(200).json({
    success: true,
    message: "OTP sent successfully",
  });
};

exports.bookEvent = async (req, res) => {
  const { eventId, otp } = req.body;
  const seats = Number(req.body.seats) || 1;

  // 1 check if the otp is valid
  const otpDoc = await OTP.findOne({
    email: req.user.email,
    otp: otp,
    action: "event_booking",
  });
  if (!otpDoc || otpDoc.expiresAt <= new Date()) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired OTP",
    });
  }
  const event = await Event.findById(eventId);
  if (!event) {
    return res.status(404).json({
      success: false,
      message: "Event not found",
    });
  }
  const availableSeats = Number(event.availableSeats);
  if (!Number.isFinite(availableSeats) || availableSeats < seats) {
    return res.status(400).json({
      success: false,
      message: "Not enough seats available",
    });
  }
  event.availableSeats = String(availableSeats - seats);
  await event.save();

  // User already booked an event.
  const booking = await Booking.create({
    event: eventId,
    user: req.user.id,
    seats,
    totalAmount: event.price * seats,
    status: "pending",
    paymentStatus: "pending",
  });
  await OTP.findOneAndDelete({
    email: req.user.email,
    otp: otp,
    action: "event_booking",
  });
  await sendBookingEmail(req.user.email, req.user.name, event.title);
  res.status(200).json({
    success: true,
    message: "Event booked successfully",
    booking,
  });
};

exports.confirmBooking = async (req, res) => {
  const paymentStatus = req.body.paymentStatus;
  if (!["paid", "pending", "refunded", "failed"].includes(paymentStatus)) {
    return res.status(400).json({
      success: false,
      message: "Invalid payment status",
    });
  }
  const booking = await Booking.findById(req.params.id).populate("event");
  if (!booking) {
    return res.status(404).json({
      success: false,
      message: "Booking not found",
    });
  }
  if (booking.status === "confirmed") {
    return res.status(400).json({
      success: false,
      message: "Booking already confirmed",
    });
  }
  const event = await Event.findById(booking.event);
  if (event.totalSeats <= 0) {
    return res.status(404).json({
      error: "No seats left",
    });
  }

  booking.paymentStatus = paymentStatus;
  if (paymentStatus === "paid") {
    booking.status = "confirmed";
  }
  await booking.save();
  //Admin confirm booking, Send email to the user
  await sendBookingEmail(req.user.email, event.title, booking._id);
  res.status(200).json({
    success: true,
    message: "Booking updated successfully",
    booking,
  });
};

exports.getAllBookings = async (_req, res) => {
  try {
    const bookings = await Booking.find({})
      .populate("user", "name email role")
      .populate("event", "title date location venue price catagory")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Error fetching all bookings:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve bookings",
    });
  }
};

exports.getMyBookings = async (req, res) => {
  const bookings = await Booking.find({ user: req.user.id }).populate("event");
  res.json({
    bookings,
  });
};

exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return res.status(404).json({
      success: false,
      message: "Booking not found",
    });
  }
  if (booking.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to cancel this booking",
    });
  }
  if (booking.status === "cancelled") {
    return res.status(400).json({
      success: false,
      message: "Booking already cancelled",
    });
  }

  const event = await Event.findById(booking.event);
  if (event) {
    const availableSeats = Number(event.availableSeats) || 0;
    event.availableSeats = String(availableSeats + booking.seats);
    await event.save();
  }

  booking.status = "cancelled";
  booking.cancelledAt = new Date();
  if (booking.paymentStatus === "paid") {
    booking.paymentStatus = "refunded";
  }
  await booking.save();

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    booking,
  });
};

exports.sendOTP = exports.sendBookingOTP;
exports.createBooking = exports.bookEvent;
