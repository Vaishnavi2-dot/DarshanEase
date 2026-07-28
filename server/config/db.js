const mongoose = require("mongoose");
const dns = require("dns");

// Some networks (college/hostel wifi, certain ISPs and routers, some
// antivirus/firewall software) block or mishandle DNS SRV record
// lookups, which mongodb+srv:// connection strings require. The OS's
// default DNS resolver can silently refuse these queries even though
// normal browsing works fine (queries look like "querySrv ECONNREFUSED").
// Explicitly using Google's public DNS avoids depending on whatever
// network this happens to run on.
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;