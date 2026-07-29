const Temple = require("../models/Temple");

exports.createTemple = async (req, res) => {
  const { templeName, location, darshanStartTime, darshanEndTime, organizerId } = req.body;

  const temple = await Temple.create({
    templeName,
    location,
    darshanStartTime,
    darshanEndTime,
    organizer: organizerId
  });

  res.status(201).json(temple);
};

exports.getAllTemples = async (req, res) => {
  try {
    const temples = await Temple.find();
    res.json(temples);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTempleById = async (req, res) => {
  try {
    const temple = await Temple.findById(req.params.id);

    if (!temple) {
      return res.status(404).json({ message: "Temple not found" });
    }

    res.json(temple);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateTemple = async (req, res) => {
  try {
    const temple = await Temple.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!temple) {
      return res.status(404).json({ message: "Temple not found" });
    }

    res.json(temple);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteTemple = async (req, res) => {
  try {
    const temple = await Temple.findByIdAndDelete(req.params.id);

    if (!temple) {
      return res.status(404).json({ message: "Temple not found" });
    }

    res.json({ message: "Temple deleted successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyTemple = async (req, res) => {
  const temples = await Temple.find({ organizer: req.user.id });
  res.json(temples);
};

/*
----------------------------------
NEARBY ITINERARY SUGGESTIONS
----------------------------------
Uses Geoapify's Geocoding API (to turn the temple's stored location
string into coordinates, cached on the Temple document after the
first call) and Places API (to find nearby attractions, food, and
other places of worship within a few km).

Optional ?time=HH:MM query param lets the frontend pass the actual
slot time being booked, so the intro message can be tailored
(morning vs evening) instead of always generic.
*/
exports.getTempleItinerary = async (req, res) => {
  try {
    const apiKey = process.env.GEOAPIFY_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        available: false,
        message: "Itinerary suggestions aren't configured yet."
      });
    }

    const temple = await Temple.findById(req.params.id);
    if (!temple) {
      return res.status(404).json({ message: "Temple not found" });
    }

    // Geocode once, cache on the temple document.
    if (temple.lat == null || temple.lon == null) {
      const geoUrl = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(temple.location)}&limit=1&format=json&apiKey=${apiKey}`;
      const geoRes = await fetch(geoUrl);
      const geoData = await geoRes.json();

      const result = geoData.results?.[0];
      if (!result) {
        return res.status(200).json({
          available: false,
          message: "Couldn't determine this temple's location for suggestions."
        });
      }

      temple.lat = result.lat;
      temple.lon = result.lon;
      await temple.save();
    }

    const categories = [
      "tourism.sights",
      "tourism.attraction",
      "catering.restaurant",
      "catering.cafe",
      "religion.place_of_worship",
      "natural"
    ].join(",");

    const radiusMeters = 5000;
    const placesUrl = `https://api.geoapify.com/v2/places?categories=${categories}&filter=circle:${temple.lon},${temple.lat},${radiusMeters}&bias=proximity:${temple.lon},${temple.lat}&limit=15&apiKey=${apiKey}`;

    const placesRes = await fetch(placesUrl);
    const placesData = await placesRes.json();

    const attractions = [];
    const food = [];
    const worship = [];

    (placesData.features || []).forEach((f) => {
      const props = f.properties;
      if (!props?.name) return; // skip unnamed OSM nodes, not useful to show

      const entry = {
        name: props.name,
        address: props.formatted,
        distanceMeters: Math.round(props.distance || 0)
      };

      const cats = props.categories || [];
      if (cats.some((c) => c.startsWith("catering"))) {
        food.push(entry);
      } else if (cats.some((c) => c.startsWith("religion"))) {
        worship.push(entry);
      } else {
        attractions.push(entry);
      }
    });

    // Tailor the intro line if the frontend told us what time the
    // darshan slot is at.
    let intro = `Here's what's nearby ${temple.templeName} to plan your visit around.`;
    const time = req.query.time;
    if (time) {
      const hour = parseInt(time.split(":")[0], 10);
      if (hour < 11) {
        intro = `Your darshan is in the morning — here's where to grab breakfast and what to see nearby afterward.`;
      } else if (hour < 17) {
        intro = `Your darshan is in the afternoon — here are nearby spots for lunch and sightseeing.`;
      } else {
        intro = `Your darshan is in the evening — here are nearby dinner spots and sights worth an evening visit.`;
      }
    }

    res.json({
      available: true,
      intro,
      attractions: attractions.slice(0, 6),
      food: food.slice(0, 6),
      worship: worship.slice(0, 4)
    });

  } catch (error) {
    console.error("Itinerary error:", error);
    res.status(200).json({
      available: false,
      message: "Couldn't load nearby suggestions right now."
    });
  }
};