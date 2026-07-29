/*
================================================================
DarshanEase — Database Seed Script
================================================================
Run this ONCE, locally, pointed at whichever database you want to
seed (local Mongo or your Atlas cluster — whatever MONGO_URI is
set to in server/.env at the time you run it).

This is how you get your FIRST Admin account. There is no public
signup for Admin/Organizer by design (see authController.register —
public registration is locked to role: "USER" on purpose, so a
random visitor can never self-assign an elevated role). Once you
have an Admin account from this script, you can create further
Organizer accounts from the Admin Dashboard UI without ever
touching the database directly again.

Usage:
  cd server
  node seed.js

This script is idempotent — safe to run multiple times. It checks
for existing users/temples by email/name before creating anything,
so re-running it won't create duplicates.
================================================================
*/

const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");

dotenv.config({ path: "./.env" });
const connectDB = require("./config/db");
const User = require("./models/User");
const Temple = require("./models/Temple");
const DarshanSlot = require("./models/DarshanSlot");

const ADMIN_EMAIL = "admin@darshanease.com";
const ADMIN_PASSWORD = "Admin@123";

const DEFAULT_ORG_PASSWORD = "Organizer@123";

const TEMPLES = [
  {
    templeName: "Iskcon Temple",
    location: "Bengaluru, Karnataka",
    darshanStartTime: "04:15",
    darshanEndTime: "20:30",
    imageUrl: "/images/iskon_temple.png",
    organizerEmail: "org.iskcon@darshanease.com",
    organizerName: "Iskcon Temple Organizer",
    price: 100
  },
  {
    templeName: "Badrinath Temple",
    location: "Badrinath, Uttarakhand",
    darshanStartTime: "04:30",
    darshanEndTime: "21:00",
    imageUrl: "/images/badrinath_temple.png",
    organizerEmail: "org.badrinath@darshanease.com",
    organizerName: "Badrinath Temple Organizer",
    price: 50
  },
  {
    templeName: "Somnath Temple",
    location: "Prabhas Patan, Gujarat",
    darshanStartTime: "06:00",
    darshanEndTime: "21:30",
    imageUrl: "/images/somnath_temple.png",
    organizerEmail: "org.somnath@darshanease.com",
    organizerName: "Somnath Temple Organizer",
    price: 100
  },
  {
    templeName: "Shree Jagannath Temple",
    location: "Puri, Odisha",
    darshanStartTime: "05:00",
    darshanEndTime: "22:00",
    imageUrl: "/images/jagannath_temple.png",
    organizerEmail: "org.jagannath@darshanease.com",
    organizerName: "Jagannath Temple Organizer",
    price: 100
  },
  {
    templeName: "Golden Temple",
    location: "Amritsar, Punjab",
    darshanStartTime: "00:00",
    darshanEndTime: "23:59",
    imageUrl: "/images/golden_temple_style.png",
    organizerEmail: "org.goldentemple@darshanease.com",
    organizerName: "Golden Temple Organizer",
    price: 0 // Gurudwara darshan is traditionally free for all visitors
  },
  {
    templeName: "Kashi Vishwanath Temple",
    location: "Varanasi, Uttar Pradesh",
    darshanStartTime: "03:00",
    darshanEndTime: "23:00",
    imageUrl: "/images/shiva_temple.png",
    organizerEmail: "org.kashivishwanath@darshanease.com",
    organizerName: "Kashi Vishwanath Organizer",
    price: 150
  },
  {
    templeName: "Meenakshi Amman Temple",
    location: "Madurai, Tamil Nadu",
    darshanStartTime: "05:00",
    darshanEndTime: "21:30",
    imageUrl: "/images/south_indian_temple.png",
    organizerEmail: "org.meenakshi@darshanease.com",
    organizerName: "Meenakshi Amman Temple Organizer",
    price: 50
  }
];

// Generates 3 upcoming slots (today+1, +2, +3) for a temple, two
// time windows each, so every seeded temple is immediately bookable.
const buildSlotsForTemple = (templeId, price) => {
  const slots = [];
  const timeWindows = [
    { startTime: "06:00", endTime: "08:00" },
    { startTime: "17:00", endTime: "19:00" }
  ];

  for (let dayOffset = 1; dayOffset <= 3; dayOffset++) {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    date.setHours(0, 0, 0, 0);

    timeWindows.forEach((window) => {
      slots.push({
        templeId,
        date,
        startTime: window.startTime,
        endTime: window.endTime,
        availableSeats: 50,
        price
      });
    });
  }

  return slots;
};

const runSeed = async () => {
  try {
    await connectDB();
    console.log("Connected to DB. Starting seed...\n");

    // ---- 1. Admin account ----
    let admin = await User.findOne({ email: ADMIN_EMAIL });
    if (!admin) {
      const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);
      admin = await User.create({
        name: "System Admin",
        email: ADMIN_EMAIL,
        password: hashedPassword,
        role: "ADMIN"
      });
      console.log(`Created Admin account: ${ADMIN_EMAIL}`);
    } else {
      console.log(`Admin account already exists: ${ADMIN_EMAIL}`);
    }

    // ---- 2. Organizers + Temples + Slots ----
    for (const templeData of TEMPLES) {
      let organizer = await User.findOne({ email: templeData.organizerEmail });
      if (!organizer) {
        const hashedPassword = await bcrypt.hash(DEFAULT_ORG_PASSWORD, 10);
        organizer = await User.create({
          name: templeData.organizerName,
          email: templeData.organizerEmail,
          password: hashedPassword,
          role: "ORGANIZER"
        });
        console.log(`Created Organizer: ${organizer.email}`);
      }

      let temple = await Temple.findOne({ templeName: templeData.templeName });
      if (!temple) {
        temple = await Temple.create({
          templeName: templeData.templeName,
          location: templeData.location,
          darshanStartTime: templeData.darshanStartTime,
          darshanEndTime: templeData.darshanEndTime,
          imageUrl: templeData.imageUrl,
          organizer: organizer._id
        });
        console.log(`Created Temple: ${temple.templeName}`);

        const slots = buildSlotsForTemple(temple._id, templeData.price);
        await DarshanSlot.insertMany(slots);
        console.log(`  -> Added ${slots.length} slots for ${temple.templeName}`);
      } else {
        console.log(`Temple already exists, skipping: ${temple.templeName}`);
      }
    }

    console.log("\n✅ Seed complete.\n");
    console.log("Admin login:");
    console.log(`  Email: ${ADMIN_EMAIL}`);
    console.log(`  Password: ${ADMIN_PASSWORD}`);
    console.log("\nOrganizer login (all organizers share this password):");
    console.log(`  Password: ${DEFAULT_ORG_PASSWORD}`);
    console.log("  Emails: org.iskcon@darshanease.com, org.badrinath@darshanease.com, etc. (see TEMPLES list above)");
    console.log("\n⚠️  Change these passwords after your first login — these are seed defaults, not meant for production use.");

  } catch (error) {
    console.error("Seeding error:", error);
  } finally {
    process.exit(0);
  }
};

runSeed();
