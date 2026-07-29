const User = require("../models/User");
const Temple = require("../models/Temple");
const DarshanSlot = require("../models/DarshanSlot");
const Booking = require("../models/Booking");
const bcrypt = require("bcryptjs");

/*
----------------------------------
ADMIN DASHBOARD STATS
----------------------------------
*/
exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalTemples,
      totalSlots,
      totalBookings,
      revenueData
    ] = await Promise.all([
      User.countDocuments(),
      Temple.countDocuments(),
      DarshanSlot.countDocuments(),
      Booking.countDocuments(),
      Booking.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalAmount" }
          }
        }
      ])
    ]);

    const totalRevenue =
      revenueData.length > 0 ? revenueData[0].totalRevenue : 0;

    res.status(200).json({
      totalUsers,
      totalTemples,
      totalSlots,
      totalBookings,
      totalRevenue
    });

  } catch (error) {
    console.error("Admin dashboard error:", error);
    res.status(500).json({
      message: "Failed to fetch dashboard statistics"
    });
  }
};


/*
----------------------------------
MONTHLY ANALYTICS
----------------------------------
*/
exports.getMonthlyAnalytics = async (req, res) => {
  try {
    const analytics = await Booking.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          totalBookings: { $sum: 1 },
          totalRevenue: { $sum: "$totalAmount" }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    res.status(200).json(analytics);

  } catch (error) {
    console.error("Monthly analytics error:", error);
    res.status(500).json({
      message: "Failed to fetch monthly analytics"
    });
  }
};
const { Parser } = require("json2csv");

exports.exportBookingsReport = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("userId", "name email")
      .populate("slotId");

    const formattedData = bookings.map(b => ({
      BookingID: b._id,
      UserName: b.userId?.name || "N/A",
      UserEmail: b.userId?.email || "N/A",
      SlotDate: b.slotId?.date || "N/A",
      StartTime: b.slotId?.startTime || "N/A",
      EndTime: b.slotId?.endTime || "N/A",
      SeatsBooked: b.numberOfSeats,
      TotalAmount: b.totalAmount,
      CreatedAt: b.createdAt
    }));

    // Explicit fields so json2csv still produces a valid (header-only)
    // CSV when there are zero bookings yet, instead of throwing
    // ("Data should not be empty or the fields option should be included").
    const fields = [
      "BookingID", "UserName", "UserEmail", "SlotDate",
      "StartTime", "EndTime", "SeatsBooked", "TotalAmount", "CreatedAt"
    ];
    const parser = new Parser({ fields });
    const csv = parser.parse(formattedData);

    res.header("Content-Type", "text/csv");
    res.attachment("darshan_bookings_report.csv");
    return res.send(csv);

  } catch (error) {
    console.error("Export error:", error);
    res.status(500).json({ message: "Failed to export report" });
  }
};

/*
----------------------------------
CREATE ORGANIZER (Admin only)
----------------------------------
Registration is intentionally locked to the USER role for anyone who
signs up publicly (see authController.register). Organizer and Admin
accounts should never be self-assignable from a public form, so the
only way to create one is through an existing Admin, here.
*/
exports.createOrganizer = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "A user with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const organizer = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "ORGANIZER"
    });

    res.status(201).json({
      message: "Organizer created successfully",
      organizer: {
        _id: organizer._id,
        name: organizer.name,
        email: organizer.email,
        role: organizer.role
      }
    });

  } catch (error) {
    console.error("Create organizer error:", error);
    res.status(500).json({ message: "Failed to create organizer" });
  }
};

/*
----------------------------------
LIST ORGANIZERS (Admin only)
----------------------------------
Used by the admin panel's temple-creation form, so an admin can pick
which organizer a new temple should be assigned to.
*/
exports.listOrganizers = async (req, res) => {
  try {
    const organizers = await User.find({ role: "ORGANIZER" }).select("name email");
    res.status(200).json(organizers);
  } catch (error) {
    console.error("List organizers error:", error);
    res.status(500).json({ message: "Failed to fetch organizers" });
  }
};