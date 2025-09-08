const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");
const {
  createBooking,
  getUserBookings,
  getRideBookings,
  cancelBooking,
  updateBookingStatus
} = require("../controllers/booking.controller");

const router = express.Router();

// Rider creates booking
router.post("/", authMiddleware, createBooking);

// Rider views own bookings
router.get("/me", authMiddleware, getUserBookings);

// Driver views bookings for their ride
router.get("/ride/:rideId", authMiddleware, getRideBookings);

// Rider cancels booking
router.delete("/:bookingId", authMiddleware, cancelBooking);

// Driver updates booking status
router.put("/:bookingId/status", authMiddleware, updateBookingStatus);

module.exports = router;