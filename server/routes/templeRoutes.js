const express = require("express");
const router = express.Router();

const {
  getAllTemples,
  getTempleById,
  createTemple,
  updateTemple,
  deleteTemple,
  getMyTemple,
  getTempleItinerary
} = require("../controllers/templeController");

const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/role");

// Public
router.get("/", getAllTemples);
router.get("/my", protect, authorize("ORGANIZER"), getMyTemple);
router.get("/:id", getTempleById);
router.get("/:id/itinerary", getTempleItinerary);

// Admin Only
router.post("/", protect, authorize("ADMIN"), createTemple);
router.put("/:id", protect, authorize("ADMIN"), updateTemple);
router.delete("/:id", protect, authorize("ADMIN"), deleteTemple);
module.exports = router;