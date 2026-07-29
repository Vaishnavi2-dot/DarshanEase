const Booking = require("../models/Booking");
const DarshanSlot = require("../models/DarshanSlot");
const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");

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

/*
----------------------------------
DOWNLOAD BOOKING RECEIPT (PDF)
----------------------------------
Generates a ticket-style PDF receipt for a single booking. Only the
booking's owner or an Admin can download it — same ownership pattern
as cancelBooking, just read-only instead of a mutation.
*/
const MAROON = "#7a2321";
const GOLD = "#c9a227";
const CREAM = "#fbf3e7";
const CHARCOAL = "#2b211b";

exports.getBookingReceipt = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("userId", "name email")
      .populate({
        path: "slotId",
        populate: { path: "templeId", select: "templeName location" }
      });

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const isOwner = booking.userId?._id?.toString() === req.user.id;
    const isAdmin = req.user.role === "ADMIN";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to view this receipt" });
    }

    const temple = booking.slotId?.templeId;
    const slot = booking.slotId;

    // QR code encodes a simple verification string — booking ID plus
    // a short prefix, scannable at the temple entrance if this were
    // wired up to a verification screen later.
    const qrText = `DARSHANEASE|BOOKING|${booking._id}`;
    const qrDataUrl = await QRCode.toDataURL(qrText, { margin: 1, width: 200 });
    const qrBuffer = Buffer.from(qrDataUrl.split(",")[1], "base64");

    const doc = new PDFDocument({ size: [400, 640], margin: 0 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=darshan_receipt_${booking._id}.pdf`);
    doc.pipe(res);

    // ---- Header band ----
    doc.rect(0, 0, 400, 120).fill(MAROON);
    doc
      .fillColor(CREAM)
      .font("Helvetica-Bold")
      .fontSize(24)
      .text("DarshanEase", 0, 36, { align: "center" });
    doc
      .fillColor(GOLD)
      .font("Helvetica")
      .fontSize(11)
      .text("DARSHAN BOOKING RECEIPT", 0, 70, { align: "center", characterSpacing: 1.5 });

    // ---- Body background ----
    doc.rect(0, 120, 400, 640 - 120).fill(CREAM);

    // ---- Temple name ----
    doc
      .fillColor(MAROON)
      .font("Helvetica-Bold")
      .fontSize(19)
      .text(temple?.templeName || "Temple", 30, 145, { width: 340, align: "center" });
    doc
      .fillColor(CHARCOAL)
      .font("Helvetica")
      .fontSize(10)
      .text(temple?.location || "", 30, 170, { width: 340, align: "center" });

    // ---- Gold divider ----
    doc.moveTo(30, 195).lineTo(370, 195).lineWidth(1.2).strokeColor(GOLD).stroke();

    // ---- Details table ----
    const rows = [
      ["Booking ID", booking._id.toString()],
      ["Devotee Name", booking.userId?.name || "N/A"],
      ["Date", slot?.date ? new Date(slot.date).toDateString() : "N/A"],
      ["Time", slot ? `${slot.startTime} - ${slot.endTime}` : "N/A"],
      ["Seats Booked", String(booking.numberOfSeats)],
      ["Price per Seat", `₹${slot?.price ?? 0}`],
      ["Total Amount", booking.totalAmount === 0 ? "Free" : `₹${booking.totalAmount}`],
      ["Booked On", new Date(booking.createdAt).toLocaleString()]
    ];

    let y = 215;
    rows.forEach(([label, value], i) => {
      if (i % 2 === 0) {
        doc.rect(30, y - 4, 340, 24).fill("#f2e6d3");
      }
      doc
        .fillColor(CHARCOAL)
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(label, 40, y, { width: 140 });
      doc
        .fillColor(CHARCOAL)
        .font("Helvetica")
        .fontSize(9.5)
        .text(value, 185, y, { width: 175, align: "right" });
      y += 24;
    });

    // ---- QR code ----
    const qrY = y + 20;
    doc.image(qrBuffer, 150, qrY, { width: 100, height: 100 });
    doc
      .fillColor(CHARCOAL)
      .font("Helvetica")
      .fontSize(8)
      .text("Scan at the temple entrance for verification", 30, qrY + 108, { width: 340, align: "center" });

    // ---- Perforation-style divider ----
    const perfY = qrY + 135;
    doc
      .dash(3, { space: 3 })
      .moveTo(30, perfY)
      .lineTo(370, perfY)
      .strokeColor("#c9b79c")
      .stroke()
      .undash();

    // ---- Footer ----
    doc
      .fillColor(MAROON)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("Please carry a valid photo ID along with this receipt.", 30, perfY + 16, { width: 340, align: "center" });
    doc
      .fillColor(CHARCOAL)
      .font("Helvetica-Oblique")
      .fontSize(9)
      .text("Thank you for booking with DarshanEase", 30, perfY + 34, { width: 340, align: "center" });

    doc.end();

  } catch (error) {
    console.error("Receipt generation error:", error);
    res.status(500).json({ message: "Failed to generate receipt" });
  }
};
