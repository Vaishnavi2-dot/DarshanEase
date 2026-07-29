/*
================================================================
One-off migration: fix zero-price slots from the original seed.js
================================================================
The first version of seed.js created every slot with price: 0 —
this script corrects slots that are still at that placeholder value,
for the 7 known seeded temples. It will NOT touch any slot with a
non-zero price, so anything an organizer has already priced
correctly (through the UI) is left alone.

Run once:
  cd server
  node fixSlotPrices.js
================================================================
*/

const dotenv = require("dotenv");
dotenv.config({ path: "./.env" });

const connectDB = require("./config/db");
const Temple = require("./models/Temple");
const DarshanSlot = require("./models/DarshanSlot");

const PRICES = {
  "Iskcon Temple": 100,
  "Badrinath Temple": 50,
  "Somnath Temple": 100,
  "Shree Jagannath Temple": 100,
  "Golden Temple": 0, // intentionally free — Gurudwara darshan tradition
  "Kashi Vishwanath Temple": 150,
  "Meenakshi Amman Temple": 50
};

const run = async () => {
  try {
    await connectDB();
    console.log("Connected. Fixing slot prices...\n");

    let totalUpdated = 0;

    for (const [templeName, price] of Object.entries(PRICES)) {
      if (price === 0) continue; // nothing to fix, already correct

      const temple = await Temple.findOne({ templeName });
      if (!temple) {
        console.log(`Skipping "${templeName}" — not found in this database.`);
        continue;
      }

      const result = await DarshanSlot.updateMany(
        { templeId: temple._id, price: 0 },
        { $set: { price } }
      );

      console.log(`${templeName}: updated ${result.modifiedCount} slot(s) to ₹${price}`);
      totalUpdated += result.modifiedCount;
    }

    console.log(`\n✅ Done. ${totalUpdated} slot(s) updated in total.`);
    console.log("Note: any bookings made BEFORE this fix already have their");
    console.log("totalAmount locked in at the old (₹0) price — that's normal,");
    console.log("a price change shouldn't retroactively alter a past transaction.");
    console.log("Only new bookings made after this fix will reflect the corrected price.");

  } catch (error) {
    console.error("Migration error:", error);
  } finally {
    process.exit(0);
  }
};

run();
