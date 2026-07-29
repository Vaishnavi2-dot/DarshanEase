const mongoose = require("mongoose");

const templeSchema = new mongoose.Schema({
  templeName: String,
  location: String,
  darshanStartTime: String,
  darshanEndTime: String,
  imageUrl: {
    type: String,
    default: "https://images.unsplash.com/photo-1595844730298-b960ff86cf50?auto=format&fit=crop&q=80&w=800"
  },
  // Cached geocoding result for the `location` string, so the
  // itinerary feature only has to call the Geocoding API once per
  // temple rather than on every request.
  lat: Number,
  lon: Number,
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
});

module.exports = mongoose.model("Temple", templeSchema);