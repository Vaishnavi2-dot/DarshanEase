const Booking = require("../models/Booking");
const DarshanSlot = require("../models/DarshanSlot");

// Create Booking
exports.createBooking = async (req, res) => {
  try {
    const { slotId, numberOfSeats } = req.body;

    if (!numberOfSeats || numberOfSeats <= 0) {
      return res.status(400).json({ message: "Invalid number of seats" });
    }

    // Atomically check availability + deduct seats in one step
    const slot = await DarshanSlot.findOneAndUpdate(
      { _id: slotId, availableSeats: { $gte: numberOfSeats } },
      { $inc: { availableSeats: -numberOfSeats } },
      { new: true }
    );

    if (!slot) {
      // Either the slot doesn't exist, or it didn't have enough seats
      const exists = await DarshanSlot.exists({ _id: slotId });
      if (!exists) {
        return res.status(404).json({ message: "Slot not found" });
      }
      return res.status(400).json({ message: "Not enough seats available" });
    }

    // Calculate total
    const totalAmount = numberOfSeats * slot.price;

    // Create booking
    const booking = await Booking.create({
      userId: req.user._id,
      slotId,
      numberOfSeats,
      bookingDate: new Date(),
      totalAmount
    });

    res.status(201).json(booking);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id })
      .populate("slotId")
      .populate({
        path: "slotId",
        populate: { path: "templeId" }
      });

    res.json(bookings);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Make sure user owns this booking
    if (booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to cancel this booking" });
    }

    // Atomically restore seats (avoids a lost-update race if two
    // cancellations for the same slot happen at the same time)
    const slot = await DarshanSlot.findByIdAndUpdate(
      booking.slotId,
      { $inc: { availableSeats: booking.numberOfSeats } },
      { new: true }
    );

    if (!slot) {
      return res.status(404).json({ message: "Slot not found" });
    }

    // Delete booking
    await booking.deleteOne();

    res.json({ message: "Booking cancelled and seats restored" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
