const express = require("express");
const router = express.Router();

const { getOrganizerStats, getOrganizerBookings } = require("../controllers/organizerController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/role");

router.get("/stats", protect, authorize("ORGANIZER"), getOrganizerStats);
router.get("/bookings", protect, authorize("ORGANIZER"), getOrganizerBookings);

module.exports = router;