const express = require("express");
const router = express.Router();

const {
  getDashboardStats,
  getMonthlyAnalytics,
  exportBookingsReport,
  createOrganizer,
  listOrganizers
} = require("../controllers/adminController");

const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/role");

/*
----------------------------------
ADMIN ONLY ROUTES
----------------------------------
*/

router.get("/dashboard", protect, authorize("ADMIN"), getDashboardStats);

router.get("/stats", protect, authorize("ADMIN"), getDashboardStats);

router.get("/analytics", protect, authorize("ADMIN"), getMonthlyAnalytics);

router.get("/export", protect, authorize("ADMIN"), exportBookingsReport);

router.post("/create-organizer", protect, authorize("ADMIN"), createOrganizer);

router.get("/organizers", protect, authorize("ADMIN"), listOrganizers);

module.exports = router;