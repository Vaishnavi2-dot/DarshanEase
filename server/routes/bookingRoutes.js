const express = require("express");
const router = express.Router();

// const {
//   createBooking,
//   getMyBookings
// } = require("../controllers/bookingController");

const {
  createBooking,
  getMyBookings,
  cancelBooking,
  getBookingReceipt
} = require("../controllers/bookingController");

const { protect } = require("../middleware/auth");

// User creates booking
router.post("/", protect, createBooking);

// Get logged in user's bookings
router.get("/my", protect, getMyBookings);
router.delete("/:id", protect, cancelBooking);
router.get("/:id/receipt", protect, getBookingReceipt);

module.exports = router;