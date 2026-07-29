const Temple = require("../models/Temple");
const DarshanSlot = require("../models/DarshanSlot");
const Booking = require("../models/Booking");

exports.getOrganizerStats = async (req, res) => {
  try {
    // Find temples owned by this organizer
    const temples = await Temple.find({ organizer: req.user.id });

    const templeIds = temples.map(t => t._id);

    // Find slots under those temples
    const slots = await DarshanSlot.find({
      templeId: { $in: templeIds }
    });

    const slotIds = slots.map(s => s._id);

    // Get booking stats
    const totalBookings = await Booking.countDocuments({
      slotId: { $in: slotIds }
    });

    const revenueData = await Booking.aggregate([
      {
        $match: { slotId: { $in: slotIds } }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" }
        }
      }
    ]);

    const totalRevenue =
      revenueData.length > 0 ? revenueData[0].totalRevenue : 0;

    res.json({
      totalTemples: temples.length,
      totalSlots: slots.length,
      totalBookings,
      totalRevenue
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/*
----------------------------------
GET ORGANIZER'S BOOKING DETAILS
----------------------------------
Stats above only give counts. This returns the actual list — who
booked, how many seats, for which temple/date/time, and how much
they paid — scoped to temples this organizer owns. Same ownership
pattern as the rest of this controller: never trust a temple ID from
the client, always derive it from the logged-in organizer.
*/
exports.getOrganizerBookings = async (req, res) => {
  try {
    const temples = await Temple.find({ organizer: req.user.id });
    const templeIds = temples.map(t => t._id);

    const slots = await DarshanSlot.find({ templeId: { $in: templeIds } });
    const slotIds = slots.map(s => s._id);

    const bookings = await Booking.find({ slotId: { $in: slotIds } })
      .populate("userId", "name email")
      .populate({
        path: "slotId",
        populate: { path: "templeId", select: "templeName" }
      })
      .sort({ createdAt: -1 });

    const details = bookings.map(b => ({
      _id: b._id,
      userName: b.userId?.name || "Unknown",
      userEmail: b.userId?.email || "Unknown",
      templeName: b.slotId?.templeId?.templeName || "Unknown",
      date: b.slotId?.date || null,
      startTime: b.slotId?.startTime || "",
      endTime: b.slotId?.endTime || "",
      numberOfSeats: b.numberOfSeats,
      totalAmount: b.totalAmount,
      bookedAt: b.createdAt
    }));

    res.json(details);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};