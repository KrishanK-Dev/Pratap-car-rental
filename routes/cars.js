const express = require("express");
const { body } = require("express-validator");
const router = express.Router();
const Car = require("../models/Car");
const Booking = require("../models/Booking");
const { adminAuth, adminOnly } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  validateRentalRange,
  findOverlappingConfirmedBookings,
} = require("../utils/bookingHelpers");

// ✅ Test route
router.get("/test", (req, res) => {
  res.json({ msg: "Cars route working properly" });
});

// ✅ Create car (Admin only)
router.post(
  "/",
  adminAuth,
  adminOnly,
  [
    body("name").trim().notEmpty().withMessage("Car name is required"),
    body("brand").trim().notEmpty().withMessage("Brand is required"),
    body("seats").isInt({ min: 1, max: 20 }).withMessage("Seats must be between 1 and 20"),
    body("pricePerDay").isFloat({ min: 0 }).withMessage("Price per day must be 0 or higher"),
  ],
  validate,
  async (req, res, next) => {
    try {
      const newCar = new Car(req.body);
      await newCar.save();
      res.status(201).json(newCar);
    } catch (err) {
      next(err);
    }
  }
);

// ✅ Get all cars (supports search, filter, sort, date availability, optional pagination)
router.get("/", async (req, res, next) => {
  try {
    const {
      search,
      brand,
      category,
      transmission,
      fuelType,
      minPrice,
      maxPrice,
      minSeats,
      availableOnly,
      sort,
      startDate,
      endDate,
      page,
      limit,
    } = req.query;

    const query = {};
    if (search) {
      const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { name: { $regex: safe, $options: "i" } },
        { brand: { $regex: safe, $options: "i" } },
        { category: { $regex: safe, $options: "i" } },
      ];
    }
    if (brand && brand !== "all") query.brand = new RegExp(`^${String(brand).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    if (category && category !== "all") query.category = new RegExp(`^${String(category).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    if (transmission && transmission !== "all") query.transmission = new RegExp(`^${String(transmission).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    if (fuelType && fuelType !== "all") query.fuelType = new RegExp(`^${String(fuelType).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    if (minSeats) query.seats = { $gte: Number(minSeats) || 1 };

    if (minPrice || maxPrice) {
      query.pricePerDay = {};
      if (minPrice) query.pricePerDay.$gte = Number(minPrice) || 0;
      if (maxPrice) query.pricePerDay.$lte = Number(maxPrice);
    }

    if (availableOnly === "true") {
      query.isAvailable = { $ne: false };
    }

    let sortObj = { _id: -1 };
    if (sort === "price_asc") sortObj = { pricePerDay: 1, _id: -1 };
    else if (sort === "price_desc") sortObj = { pricePerDay: -1, _id: -1 };
    else if (sort === "name_asc") sortObj = { name: 1 };

    let busyCarIds = null;
    if (startDate && endDate) {
      const range = validateRentalRange(startDate, endDate, { allowPast: false });
      if (range.error) {
        return res.status(400).json({ msg: range.error });
      }
      const busyIds = await Booking.find({
        status: "Confirmed",
        startDate: { $lte: range.end },
        endDate: { $gte: range.start },
      }).distinct("carId");
      busyCarIds = new Set(busyIds.map((id) => String(id)));
    }

    const docs = await Car.find(query).sort(sortObj);
    let cars = docs.map((doc) => {
      const obj = doc.toObject();
      if (busyCarIds) {
        obj.availableForDates = obj.isAvailable !== false && !busyCarIds.has(String(obj._id));
      } else {
        obj.availableForDates = obj.isAvailable !== false;
      }
      return obj;
    });

    if (availableOnly === "true" && busyCarIds) {
      cars = cars.filter((c) => c.availableForDates);
    }

    if (page !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
      const total = cars.length;
      const startIdx = (pageNum - 1) * limitNum;
      return res.json({
        cars: cars.slice(startIdx, startIdx + limitNum),
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.max(1, Math.ceil(total / limitNum)),
        },
      });
    }

    res.json(cars);
  } catch (err) {
    next(err);
  }
});

// ✅ Check single car availability for date range
router.get("/:id/availability", async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) return res.status(404).json({ msg: "Car not found" });

    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.json({
        available: car.isAvailable !== false,
        pricePerDay: car.pricePerDay,
        reason: car.isAvailable === false ? "Vehicle is currently marked unavailable by fleet admin." : null,
      });
    }

    const range = validateRentalRange(startDate, endDate, { allowPast: false });
    if (range.error) {
      return res.status(400).json({ available: false, msg: range.error });
    }

    if (car.isAvailable === false) {
      return res.json({
        available: false,
        days: range.days,
        pricePerDay: car.pricePerDay,
        estimatedTotal: range.days * Number(car.pricePerDay || 0),
        reason: "This vehicle is currently undergoing maintenance or unavailable.",
      });
    }

    const conflicts = await findOverlappingConfirmedBookings(car._id, range.start, range.end);
    const available = conflicts.length === 0;

    res.json({
      available,
      days: range.days,
      pricePerDay: car.pricePerDay,
      estimatedTotal: range.days * Number(car.pricePerDay || 0),
      conflictingRanges: conflicts.map((c) => ({ startDate: c.startDate, endDate: c.endDate })),
      reason: available ? null : "Selected dates overlap an existing confirmed reservation.",
    });
  } catch (err) {
    next(err);
  }
});

// ✅ Get single car by ID + upcoming confirmed booked date ranges (no PII)
router.get("/:id", async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) return res.status(404).json({ msg: "Car not found" });

    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const bookedRanges = await Booking.find({
      carId: car._id,
      status: "Confirmed",
      endDate: { $gte: todayUtc },
    })
      .select("startDate endDate -_id")
      .sort({ startDate: 1 })
      .lean();

    const carObj = car.toObject();
    carObj.bookedRanges = bookedRanges;
    res.json(carObj);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
