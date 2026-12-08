const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { body } = require("express-validator");
const { adminAuth: auth, adminOnly } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const Car = require("../models/Car");
const Booking = require("../models/Booking");
const User = require("../models/User");
const adminController = require("../controllers/adminController");
const { findOverlappingConfirmedBookings } = require("../utils/bookingHelpers");

// ✅ Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

// ✅ MULTER STORAGE with strict image filter & size limit
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (allowedMimeTypes.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only image files (JPG, PNG, WEBP, AVIF) are allowed"));
    }
  },
});

// ✅ Admin Password Recovery
router.post(
  "/forgot-password",
  [body("email").isEmail().normalizeEmail().withMessage("Valid email is required")],
  validate,
  adminController.forgotPassword
);

router.post(
  "/reset-password",
  [
    body("token").notEmpty().withMessage("Reset token is required"),
    body("id").isMongoId().withMessage("Valid admin account ID is required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  ],
  validate,
  adminController.resetPassword
);

// ✅ Current Authenticated Admin Profile
router.get("/me", auth, adminOnly, (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name || "Administrator",
    email: req.user.email,
    role: req.user.role,
  });
});

// Helper: compute realized booking amount strictly from Confirmed / Completed bookings
function getRealizedAmount(booking) {
  if (!booking || (booking.status !== "Confirmed" && booking.status !== "Completed")) {
    return 0;
  }
  if (typeof booking.totalPrice === "number" && !Number.isNaN(booking.totalPrice)) {
    return booking.totalPrice;
  }
  if (booking.carId?.pricePerDay && booking.startDate && booking.endDate) {
    const start = new Date(booking.startDate).getTime();
    const end = new Date(booking.endDate).getTime();
    if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
      const days = Math.max(1, Math.ceil((end - start) / 86400000));
      if (days <= 180) return days * Number(booking.carId.pricePerDay);
    }
  }
  return 0;
}

// ✅ Full Analytics Aggregation for Futuristic Dashboard
router.get("/analytics", auth, adminOnly, async (req, res, next) => {
  try {
    const range = ["30d", "90d", "12m", "all"].includes(req.query.range) ? req.query.range : "all";

    const [cars, bookings, users] = await Promise.all([
      Car.find().sort({ _id: -1 }).lean(),
      Booking.find().populate("carId userId", "-password").sort({ createdAt: -1, _id: -1 }).lean(),
      User.find().select("-password").sort({ createdAt: -1, _id: -1 }).lean(),
    ]);

    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const todayEnd = new Date(todayStart.getTime() + 86400000 - 1);

    const totalCars = cars.length;
    const availableCars = cars.filter((c) => c.isAvailable !== false).length;
    const unavailableCars = Math.max(0, totalCars - availableCars);

    const currentlyBookedCarIds = new Set(
      bookings
        .filter((b) => {
          if (b.status !== "Confirmed" || !b.carId) return false;
          const s = new Date(b.startDate);
          const e = new Date(b.endDate);
          return s <= todayEnd && e >= todayStart;
        })
        .map((b) => String(b.carId._id || b.carId))
    );
    const currentlyBookedCars = currentlyBookedCarIds.size;

    const statusCounts = { Pending: 0, Confirmed: 0, Cancelled: 0, Completed: 0, total: bookings.length };
    bookings.forEach((b) => {
      if (statusCounts[b.status] !== undefined) statusCounts[b.status] += 1;
    });

    // Period boundaries
    const curMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const prevMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const curWeekStart = new Date(todayStart.getTime() - 6 * 86400000);
    const prevWeekStart = new Date(curWeekStart.getTime() - 7 * 86400000);

    let allTimeRevenue = 0;
    let monthlyRevenue = 0;
    let previousMonthRevenue = 0;
    let weeklyRevenue = 0;
    let previousWeekRevenue = 0;
    let pendingPotentialRevenue = 0;

    bookings.forEach((b) => {
      const effectiveDate = new Date(b.createdAt || b.startDate);
      const realized = getRealizedAmount(b);

      if (b.status === "Pending" && typeof b.totalPrice === "number") {
        pendingPotentialRevenue += b.totalPrice;
      }

      if (realized > 0) {
        allTimeRevenue += realized;
        if (!Number.isNaN(effectiveDate.getTime())) {
          if (effectiveDate >= curMonthStart) {
            monthlyRevenue += realized;
          } else if (effectiveDate >= prevMonthStart && effectiveDate < curMonthStart) {
            previousMonthRevenue += realized;
          }

          if (effectiveDate >= curWeekStart) {
            weeklyRevenue += realized;
          } else if (effectiveDate >= prevWeekStart && effectiveDate < curWeekStart) {
            previousWeekRevenue += realized;
          }
        }
      }
    });

    const monthlyRevenueChangePct =
      previousMonthRevenue > 0
        ? Math.round(((monthlyRevenue - previousMonthRevenue) / previousMonthRevenue) * 100)
        : null;
    const weeklyRevenueChangePct =
      previousWeekRevenue > 0
        ? Math.round(((weeklyRevenue - previousWeekRevenue) / previousWeekRevenue) * 100)
        : null;

    // Build chronological chart buckets according to range
    const bucketsMap = new Map();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    if (range === "30d") {
      for (let i = 29; i >= 0; i--) {
        const d = new Date(todayStart.getTime() - i * 86400000);
        const key = d.toISOString().slice(0, 10);
        const label = `${monthNames[d.getUTCMonth()]} ${d.getUTCDate()}`;
        bucketsMap.set(key, { key, label, revenue: 0, confirmed: 0, pending: 0, cancelled: 0, completed: 0 });
      }
      bookings.forEach((b) => {
        const d = new Date(b.createdAt || b.startDate);
        if (Number.isNaN(d.getTime())) return;
        const key = d.toISOString().slice(0, 10);
        const bucket = bucketsMap.get(key);
        if (!bucket) return;
        bucket.revenue += getRealizedAmount(b);
        const st = (b.status || "Pending").toLowerCase();
        if (bucket[st] !== undefined) bucket[st] += 1;
      });
    } else if (range === "90d" || range === "12m") {
      const monthsCount = range === "90d" ? 3 : 12;
      for (let i = monthsCount - 1; i >= 0; i--) {
        const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
        const label = `${monthNames[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(-2)}`;
        bucketsMap.set(key, { key, label, revenue: 0, confirmed: 0, pending: 0, cancelled: 0, completed: 0 });
      }
      bookings.forEach((b) => {
        const d = new Date(b.createdAt || b.startDate);
        if (Number.isNaN(d.getTime())) return;
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
        const bucket = bucketsMap.get(key);
        if (!bucket) return;
        bucket.revenue += getRealizedAmount(b);
        const st = (b.status || "Pending").toLowerCase();
        if (bucket[st] !== undefined) bucket[st] += 1;
      });
    } else {
      // "all": chronological months across all valid bookings (sorted ascending)
      bookings.forEach((b) => {
        const d = new Date(b.createdAt || b.startDate);
        if (Number.isNaN(d.getTime()) || d.getUTCFullYear() < 2020) return;
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
        const label = `${monthNames[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(-2)}`;
        if (!bucketsMap.has(key)) {
          bucketsMap.set(key, { key, label, revenue: 0, confirmed: 0, pending: 0, cancelled: 0, completed: 0 });
        }
        const bucket = bucketsMap.get(key);
        bucket.revenue += getRealizedAmount(b);
        const st = (b.status || "Pending").toLowerCase();
        if (bucket[st] !== undefined) bucket[st] += 1;
      });
    }

    const series = [...bucketsMap.values()].sort((a, b) => a.key.localeCompare(b.key));

    // Top-performing vehicles (real bookings & realized revenue per car)
    const carPerfMap = new Map();
    cars.forEach((c) => {
      carPerfMap.set(String(c._id), {
        _id: c._id,
        name: c.name,
        brand: c.brand,
        image: c.image,
        pricePerDay: c.pricePerDay,
        isAvailable: c.isAvailable !== false,
        bookingCount: 0,
        confirmedCount: 0,
        revenue: 0,
      });
    });

    bookings.forEach((b) => {
      if (!b.carId) return;
      const cid = String(b.carId._id || b.carId);
      const entry = carPerfMap.get(cid);
      if (!entry) return;
      entry.bookingCount += 1;
      if (b.status === "Confirmed" || b.status === "Completed") {
        entry.confirmedCount += 1;
        entry.revenue += getRealizedAmount(b);
      }
    });

    const topVehicles = [...carPerfMap.values()]
      .filter((v) => v.bookingCount > 0)
      .sort((a, b) => b.revenue - a.revenue || b.bookingCount - a.bookingCount)
      .slice(0, 5);

    // Upcoming pickups & returns
    const upcomingTrips = bookings
      .filter((b) => {
        if (b.status === "Cancelled" || b.status === "Completed") return false;
        const end = new Date(b.endDate);
        return !Number.isNaN(end.getTime()) && end >= todayStart;
      })
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
      .slice(0, 6);

    const pendingAlerts = bookings
      .filter((b) => b.status === "Pending")
      .slice(0, 5)
      .map((b) => ({
        _id: b._id,
        bookingRef: b.bookingRef || String(b._id).slice(-6).toUpperCase(),
        customer: b.userId?.name || b.name || "Customer",
        car: b.carId?.name || "Vehicle",
        startDate: b.startDate,
        endDate: b.endDate,
      }));

    res.json({
      range,
      kpis: {
        totalCars,
        availableCars,
        unavailableCars,
        currentlyBookedCars,
        availabilityPct: totalCars > 0 ? Math.round((availableCars / totalCars) * 100) : 0,
        fleetUtilizationPct: totalCars > 0 ? Math.min(100, Math.round((currentlyBookedCars / totalCars) * 100)) : 0,
        activeBookings: statusCounts.Confirmed,
        totalBookings: bookings.length,
        totalUsers: users.length,
        statusCounts,
        monthlyRevenue,
        previousMonthRevenue,
        monthlyRevenueChangePct,
        weeklyRevenue,
        previousWeekRevenue,
        weeklyRevenueChangePct,
        allTimeRevenue,
        pendingPotentialRevenue,
      },
      series,
      fleetDistribution: {
        available: Math.max(0, availableCars - currentlyBookedCars),
        booked: currentlyBookedCars,
        maintenance: unavailableCars,
      },
      topVehicles,
      featuredHeroVehicle: topVehicles[0] || cars[0] || null,
      recentBookings: bookings.slice(0, 8),
      upcomingTrips,
      recentUsers: users.slice(0, 5),
      notifications: {
        unreadCount: statusCounts.Pending + unavailableCars,
        pendingCount: statusCounts.Pending,
        maintenanceCount: unavailableCars,
        items: pendingAlerts,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ✅ Dashboard Stats
router.get("/dashboard", auth, adminOnly, async (req, res, next) => {
  try {
    const [totalCars, availableCars, totalBookings, pendingBookings, activeBookings, totalUsers, revenueAgg] =
      await Promise.all([
        Car.countDocuments(),
        Car.countDocuments({ isAvailable: { $ne: false } }),
        Booking.countDocuments(),
        Booking.countDocuments({ status: "Pending" }),
        Booking.countDocuments({ status: "Confirmed" }),
        User.countDocuments(),
        Booking.aggregate([
          { $match: { status: { $in: ["Confirmed", "Completed"] } } },
          { $group: { _id: null, total: { $sum: { $ifNull: ["$totalPrice", 0] } } } },
        ]),
      ]);

    const totalRevenue = revenueAgg[0]?.total || 0;
    res.json({
      totalCars,
      availableCars,
      totalBookings,
      pendingBookings,
      activeBookings,
      totalUsers,
      totalRevenue,
    });
  } catch (err) {
    next(err);
  }
});

// ✅ Add new car with image
router.post("/upload-car", auth, adminOnly, upload.single("image"), async (req, res, next) => {
  try {
    const {
      name,
      brand,
      category,
      transmission,
      fuelType,
      seats,
      luggage,
      mileage,
      pricePerDay,
      description,
      isAvailable,
    } = req.body;

    if (!name || !brand || !seats || !pricePerDay) {
      return res.status(400).json({ msg: "Name, brand, seats, and daily rate are required" });
    }
    if (!req.file) return res.status(400).json({ msg: "Vehicle image is required" });

    const seatsNum = Number(seats);
    const priceNum = Number(pricePerDay);
    if (Number.isNaN(seatsNum) || seatsNum < 1 || seatsNum > 20) {
      return res.status(400).json({ msg: "Seats must be between 1 and 20" });
    }
    if (Number.isNaN(priceNum) || priceNum < 0) {
      return res.status(400).json({ msg: "Price per day must be a valid non-negative number" });
    }

    const car = new Car({
      name: String(name).trim(),
      brand: String(brand).trim(),
      category: category ? String(category).trim() : "Luxury",
      transmission: transmission ? String(transmission).trim() : "Automatic",
      fuelType: fuelType ? String(fuelType).trim() : "Petrol",
      seats: seatsNum,
      luggage: luggage !== undefined && luggage !== "" ? Number(luggage) : 2,
      mileage: mileage ? String(mileage).trim() : "Unlimited km option",
      pricePerDay: priceNum,
      description: description ? String(description).trim() : "",
      isAvailable: isAvailable === undefined ? true : isAvailable === "true" || isAvailable === true,
      image: "uploads/" + req.file.filename,
    });

    await car.save();
    res.status(201).json({ msg: "Car added successfully", car });
  } catch (err) {
    next(err);
  }
});

// ✅ Update Car (supports JSON or multipart with optional image)
router.patch("/cars/:id", auth, adminOnly, upload.single("image"), async (req, res, next) => {
  try {
    const existing = await Car.findById(req.params.id);
    if (!existing) return res.status(404).json({ msg: "Car not found" });

    const {
      name,
      brand,
      category,
      transmission,
      fuelType,
      seats,
      luggage,
      mileage,
      pricePerDay,
      description,
      isAvailable,
    } = req.body;

    if (name !== undefined && String(name).trim()) existing.name = String(name).trim();
    if (brand !== undefined && String(brand).trim()) existing.brand = String(brand).trim();
    if (category !== undefined && String(category).trim()) existing.category = String(category).trim();
    if (transmission !== undefined && String(transmission).trim()) existing.transmission = String(transmission).trim();
    if (fuelType !== undefined && String(fuelType).trim()) existing.fuelType = String(fuelType).trim();
    if (mileage !== undefined) existing.mileage = String(mileage).trim();
    if (description !== undefined) existing.description = String(description).trim();

    if (seats !== undefined && seats !== "") {
      const s = Number(seats);
      if (Number.isNaN(s) || s < 1 || s > 20) return res.status(400).json({ msg: "Seats must be 1–20" });
      existing.seats = s;
    }
    if (luggage !== undefined && luggage !== "") {
      existing.luggage = Math.max(0, Number(luggage) || 0);
    }
    if (pricePerDay !== undefined && pricePerDay !== "") {
      const p = Number(pricePerDay);
      if (Number.isNaN(p) || p < 0) return res.status(400).json({ msg: "Invalid price per day" });
      existing.pricePerDay = p;
    }
    if (isAvailable !== undefined) {
      existing.isAvailable = isAvailable === true || isAvailable === "true";
    }
    if (req.file) {
      existing.image = "uploads/" + req.file.filename;
    }

    await existing.save();
    res.json({ msg: "Car updated successfully", car: existing });
  } catch (err) {
    next(err);
  }
});

// ✅ Delete Car
router.delete("/cars/:id", auth, adminOnly, async (req, res, next) => {
  try {
    const car = await Car.findByIdAndDelete(req.params.id);
    if (!car) return res.status(404).json({ msg: "Car not found" });
    res.json({ msg: "Car deleted" });
  } catch (err) {
    next(err);
  }
});

// ✅ Get All Cars
router.get("/cars", auth, adminOnly, async (req, res, next) => {
  try {
    const cars = await Car.find().sort({ _id: -1 });
    res.json(cars);
  } catch (err) {
    next(err);
  }
});

// ✅ Bookings
router.get("/bookings", auth, adminOnly, async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate("carId userId", "-password")
      .sort({ createdAt: -1, _id: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

// ✅ Update booking status (with overlap guard when confirming)
router.patch("/bookings/:id", auth, adminOnly, async (req, res, next) => {
  try {
    const allowedStatuses = ["Pending", "Confirmed", "Cancelled", "Completed"];
    const { status } = req.body;
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ msg: "Invalid booking status" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ msg: "Booking not found" });

    if (status === "Confirmed") {
      const conflicts = await findOverlappingConfirmedBookings(
        booking.carId,
        booking.startDate,
        booking.endDate,
        booking._id
      );
      if (conflicts.length > 0) {
        return res.status(409).json({
          msg: "Cannot confirm: another confirmed booking already overlaps these dates for this vehicle.",
        });
      }
    }

    booking.status = status;
    await booking.save();
    res.json(booking);
  } catch (err) {
    next(err);
  }
});

// ✅ Delete booking
router.delete("/bookings/:id", auth, adminOnly, async (req, res, next) => {
  try {
    const deleted = await Booking.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ msg: "Booking not found" });
    res.json({ msg: "Booking deleted" });
  } catch (err) {
    next(err);
  }
});

// ✅ Get Users
router.get("/users", auth, adminOnly, async (req, res, next) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1, _id: -1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// ✅ Admin Login
router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const admin = await User.findOne({ email });

      if (!admin) return res.status(400).json({ msg: "Invalid admin credentials" });
      if (admin.role !== "admin") return res.status(403).json({ msg: "Admin access required" });

      const isMatch = await bcrypt.compare(password, admin.password);
      if (!isMatch) return res.status(400).json({ msg: "Invalid admin credentials" });

      const token = jwt.sign(
        { id: admin._id, role: admin.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES || "7d" }
      );

      res.cookie("adminToken", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: Boolean(req.secure || req.headers["x-forwarded-proto"] === "https"),
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/",
      });

      res.json({
        token,
        user: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
      });
    } catch (err) {
      next(err);
    }
  }
);

// ✅ Admin Logout (clears HttpOnly session cookie)
router.post("/logout", (req, res) => {
  res.clearCookie("adminToken", { path: "/" });
  res.json({ msg: "Admin logged out" });
});

module.exports = router;
