const express = require("express");
const router = express.Router();

const { protect, admin } = require("../middleware/auth");
const {
  getAllBookings,
  createBooking,
  sendOTP,
  getMyBookings,
  confirmBooking,
  cancelBooking,
} = require('../controllers/bookingController.js');

router.get('/', protect, admin, getAllBookings);
router.post('/', protect, createBooking);
router.post('/send-otp', protect, sendOTP);
router.get('/my', protect, getMyBookings);
router.put('/:id/confirm', protect, admin, confirmBooking);
router.delete('/:id', protect, cancelBooking);

module.exports = router;