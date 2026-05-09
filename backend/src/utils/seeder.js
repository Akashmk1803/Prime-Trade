require("dotenv").config({ path: "../../.env" });
const mongoose = require("mongoose");
const User = require("../models/user.model");
const connectDB = require("../config/database");

const seedAdmin = async () => {
  try {
    // Connect to database
    await connectDB();

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: "admin@primetrade.com" });
    if (existingAdmin) {
      console.log("⚠️ Admin user already exists!");
      process.exit(0);
    }

    // Create admin user
    const adminUser = new User({
      name: "Super Admin",
      email: "admin@primetrade.com",
      password: "Admin123!",
      role: "admin",
      isActive: true,
    });

    await adminUser.save();
    console.log("✅ Admin user seeded successfully!");
    console.log("Email: admin@primetrade.com");
    console.log("Password: Admin123!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding admin user:", error.message);
    process.exit(1);
  }
};

seedAdmin();
