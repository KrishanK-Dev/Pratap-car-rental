const express = require("express");
const { body } = require("express-validator");
const router = express.Router();
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Car = require("../models/Car");
const User = require("../models/User");
const { auth } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  validateRentalRange,
  findOverlappingConfirmedBookings,
  generateBookingRef,
} = require("../utils/bookingHelpers");

// ✅ Public aggregate stats (no sensitive user/booking data exposed)
router.get("/stats", async (req, res, next) => {
  try {
    const [totalCars, availableCars, totalBookings, totalUsers] = await Promise.all([
      Car.countDocuments(),
      Car.countDocuments({ isAvailable: { $ne: false } }),
      Booking.countDocuments(),
      User.countDocuments(),
    ]);
    res.json({ totalCars, availableCars, totalBookings, totalUsers });
  } catch (err) {
    next(err);
  }
});

// ✅ Get logged-in user's bookings
router.get("/my", auth, async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      $or: [{ userId: req.user._id }, { email: req.user.email }],
    })
      .populate("carId")
      .sort({ createdAt: -1, _id: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

// ✅ Allow logged-in user to cancel their own Pending booking
router.patch("/:id/cancel", auth, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ msg: "Booking not found" });

    const ownsBooking =
      (booking.userId && String(booking.userId) === String(req.user._id)) ||
      (booking.email && booking.email.toLowerCase() === req.user.email.toLowerCase());

    if (!ownsBooking) {
      return res.status(403).json({ msg: "You are not authorized to cancel this booking" });
    }
    if (booking.status !== "Pending") {
      return res.status(400).json({ msg: `Cannot cancel a ${booking.status} booking online. Please contact support.` });
    }

    booking.status = "Cancelled";
    await booking.save();
    res.json({ msg: "Booking cancelled successfully", booking });
  } catch (err) {
    next(err);
  }
});

// ✅ Create booking with validation, backend pricing, overlap & duplicate guard
router.post(
  "/",
  [
    body("carId").isMongoId().withMessage("Valid vehicle selection is required"),
    body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Full name must be at least 2 characters"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email address is required"),
    body("phone")
      .trim()
      .matches(/^[+\d\s()-]{7,20}$/)
      .withMessage("Valid phone number is required"),
    body("startDate").notEmpty().withMessage("Pick-up date is required"),
    body("endDate").notEmpty().withMessage("Return date is required"),
  ],
  validate,
  async (req, res, next) => {
    try {
      const {
        carId,
        name,
        email,
        phone,
        startDate,
        endDate,
        pickupLocation,
        dropoffLocation,
        pickupTime,
        returnTime,
      } = req.body;

      const range = validateRentalRange(startDate, endDate, { allowPast: false });
      if (range.error) {
        return res.status(400).json({ msg: range.error });
      }

      const car = await Car.findById(carId);
      if (!car) return res.status(404).json({ msg: "Vehicle not found" });
      if (car.isAvailable === false) {
        return res.status(409).json({ msg: "This vehicle is currently unavailable for rental." });
      }

      // Check overlapping confirmed reservations
      const conflicts = await findOverlappingConfirmedBookings(car._id, range.start, range.end);
      if (conflicts.length > 0) {
        return res.status(409).json({
          msg: "This vehicle is already confirmed for overlapping dates. Please choose different dates.",
        });
      }

      // Prevent accidental duplicate submissions within 2 minutes
      const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
      const duplicate = await Booking.findOne({
        carId: car._id,
        email: String(email).trim().toLowerCase(),
        startDate: range.start,
        endDate: range.end,
        status: { $in: ["Pending", "Confirmed"] },
        createdAt: { $gte: twoMinutesAgo },
      });
      if (duplicate) {
        return res.status(409).json({
          msg: `Duplicate request detected. Your reservation (${duplicate.bookingRef || "pending"}) was already submitted.`,
        });
      }

      // Attach userId if a valid bearer token is provided
      let userId;
      const authHeader = req.headers.authorization || req.headers.Authorization;
      if (authHeader) {
        try {
          const token = authHeader.split(" ")[1] || authHeader;
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          if (decoded?.id) userId = decoded.id;
        } catch {
          // Guest booking allowed if token is missing/expired
        }
      }

      const pricePerDaySnapshot = Number(car.pricePerDay || 0);
      const totalPrice = range.days * pricePerDaySnapshot;
      const bookingRef = await generateBookingRef();

      const bookingPayload = {
        bookingRef,
        carId: car._id,
        ...(userId ? { userId } : {}),
        name: String(name).trim(),
        email: String(email).trim().toLowerCase(),
        phone: String(phone).trim(),
        pickupLocation: pickupLocation ? String(pickupLocation).trim() : "Main Showroom",
        dropoffLocation: dropoffLocation ? String(dropoffLocation).trim() : "Main Showroom",
        pickupTime: pickupTime ? String(pickupTime).trim() : "10:00",
        returnTime: returnTime ? String(returnTime).trim() : "10:00",
        startDate: range.start,
        endDate: range.end,
        days: range.days,
        pricePerDaySnapshot,
        totalPrice,
        paymentStatus: "Pay on Confirmation",
        status: "Pending",
      };

      const booking = new Booking(bookingPayload);

      // Use transaction if MongoDB cluster supports replica set sessions; fall back cleanly on standalone
      let savedBooking = null;
      let session = null;
      try {
        session = await mongoose.startSession();
        await session.withTransaction(async () => {
          const raceConflict = await Booking.findOne({
            carId: car._id,
            status: "Confirmed",
            startDate: { $lte: range.end },
            endDate: { $gte: range.start },
          }).session(session);
          if (raceConflict) {
            const err = new Error("This vehicle was just confirmed for overlapping dates.");
            err.statusCode = 409;
            throw err;
          }
          savedBooking = await booking.save({ session });
        });
      } catch (txErr) {
        if (txErr.statusCode === 409) throw txErr;
        // Standalone MongoDB deployments throw code 20 / Transaction numbers error; save normally after re-checking
        const recheck = await findOverlappingConfirmedBookings(car._id, range.start, range.end);
        if (recheck.length > 0) {
          return res.status(409).json({
            msg: "This vehicle is already confirmed for overlapping dates.",
          });
        }
        savedBooking = await booking.save();
      } finally {
        if (session) await session.endSession();
      }

      const responseObj = savedBooking.toObject();
      responseObj.car = {
        _id: car._id,
        name: car.name,
        brand: car.brand,
        image: car.image,
        pricePerDay: car.pricePerDay,
      };

      res.status(201).json(responseObj);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
