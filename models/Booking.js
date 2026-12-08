const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: { type: String, unique: true, sparse: true, trim: true },
    carId: { type: mongoose.Schema.Types.ObjectId, ref: "Car", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    pickupLocation: { type: String, default: "Main Showroom", trim: true },
    dropoffLocation: { type: String, default: "Main Showroom", trim: true },
    pickupTime: { type: String, default: "10:00", trim: true },
    returnTime: { type: String, default: "10:00", trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: { type: Number, min: 1 },
    pricePerDaySnapshot: { type: Number, min: 0 },
    totalPrice: { type: Number, min: 0 },
    paymentStatus: { type: String, default: "Pay on Confirmation" },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Cancelled", "Completed"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

bookingSchema.index({ carId: 1, status: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ email: 1, createdAt: -1 });

module.exports = mongoose.model("Booking", bookingSchema);
