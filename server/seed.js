const path = require("path");
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

const User = require("./models/User");
const Event = require("./models/Event");
const Booking = require("./models/Bookings");

dotenv.config({ path: path.join(__dirname, ".env") });

async function seedDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not set in server/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB");

  const seedEmails = [
    "admin@eventora.com",
    "aarav@eventora.com",
    "priya@eventora.com",
  ];

  // Clear previous seed records while keeping any manually registered users intact
  await Booking.deleteMany({});
  await Event.deleteMany({});
  await User.deleteMany({ email: { $in: seedEmails } });

  const adminPassword = await bcrypt.hash("Admin@123", 10);
  const userPassword = await bcrypt.hash("User@123", 10);

  const [adminUser, aaravUser, priyaUser] = await User.insertMany([
    {
      name: "Eventora Admin",
      email: "admin@eventora.com",
      password: adminPassword,
      role: "admin",
      isVerified: true,
    },
    {
      name: "Aarav Sharma",
      email: "aarav@eventora.com",
      password: userPassword,
      role: "user",
      isVerified: true,
    },
    {
      name: "Priya Sen",
      email: "priya@eventora.com",
      password: userPassword,
      role: "user",
      isVerified: true,
    },
  ]);

  const events = await Event.insertMany([
    {
      title: "Midnight Echoes Indie Music Fest",
      description:
        "An open-air evening featuring live indie bands, acoustic sets, and curated food stalls.",
      date: new Date("2026-12-22T18:30:00.000Z"),
      location: "Kolkata",
      venue: "Eco Park Open Air Amphitheatre",
      price: 799,
      image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4",
      catagory: "Music",
      totalSeats: "250",
      availableSeats: "248",
      createdBy: adminUser._id,
    },
    {
      title: "BuildFest AI & Cloud Summit 2026",
      description:
        "Full-day developer conference covering distributed systems, GenAI workflows, and live architecture demos.",
      date: new Date("2026-12-28T09:30:00.000Z"),
      location: "Bengaluru",
      venue: "Bangalore International Exhibition Centre",
      price: 1499,
      image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87",
      catagory: "Tech",
      totalSeats: "400",
      availableSeats: "399",
      createdBy: adminUser._id,
    },
    {
      title: "Laugh Lounge Stand-Up Special",
      description:
        "Two hours of non-stop stand-up comedy with headlining comics from across India.",
      date: new Date("2027-01-05T19:00:00.000Z"),
      location: "Mumbai",
      venue: "Habitat Comedy Club, Khar",
      price: 599,
      image: "https://images.unsplash.com/photo-1527224857830-43a7acc85260",
      catagory: "Comedy",
      totalSeats: "120",
      availableSeats: "120",
      createdBy: adminUser._id,
    },
    {
      title: "Canvas & Clay Sunset Workshop",
      description:
        "Guided pottery and acrylic painting session for beginners with all materials included.",
      date: new Date("2027-01-12T16:00:00.000Z"),
      location: "Delhi",
      venue: "Hauz Khas Studio Collective",
      price: 999,
      image: "https://images.unsplash.com/photo-1513364776144-60967b0f800f",
      catagory: "Art",
      totalSeats: "40",
      availableSeats: "40",
      createdBy: adminUser._id,
    },
    {
      title: "City Night 10K Marathon",
      description:
        "Illuminated night run through central boulevards with timing chips, hydration zones, and finisher medals.",
      date: new Date("2027-01-19T20:00:00.000Z"),
      location: "Pune",
      venue: "Balewadi Sports Complex",
      price: 650,
      image: "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3",
      catagory: "Sports",
      totalSeats: "500",
      availableSeats: "500",
      createdBy: adminUser._id,
    },
  ]);

  const bookings = await Booking.insertMany([
    {
      user: aaravUser._id,
      event: events[0]._id,
      seats: 2,
      totalAmount: events[0].price * 2,
      status: "confirmed",
      paymentStatus: "paid",
    },
    {
      user: priyaUser._id,
      event: events[1]._id,
      seats: 1,
      totalAmount: events[1].price * 1,
      status: "pending",
      paymentStatus: "pending",
    },
    {
      user: aaravUser._id,
      event: events[2]._id,
      seats: 3,
      totalAmount: events[2].price * 3,
      status: "cancelled",
      paymentStatus: "refunded",
      cancelledAt: new Date(),
    },
  ]);

  console.log("Seed completed successfully:");
  console.log(`- Users inserted: 3 (admin@eventora.com / Admin@123, aarav@eventora.com & priya@eventora.com / User@123)`);
  console.log(`- Events inserted: ${events.length}`);
  console.log(`- Bookings inserted: ${bookings.length}`);
}

seedDatabase()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  });
