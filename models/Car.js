const mongoose = require("mongoose");

const carSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: { type: String, default: "Luxury", trim: true },
    transmission: { type: String, default: "Automatic", trim: true },
    fuelType: { type: String, default: "Petrol", trim: true },
    seats: { type: Number, required: true, min: 1, max: 20 },
    luggage: { type: Number, default: 2, min: 0 },
    mileage: { type: String, default: "Unlimited km option", trim: true },
    pricePerDay: { type: Number, required: true, min: 0 },
    image: { type: String, default: "" },
    description: { type: String, default: "", trim: true },
    features: { type: [String], default: undefined },
    isAvailable: { type: Boolean, default: true }
  },
  { timestamps: true }
);

carSchema.index({ brand: 1, category: 1, isAvailable: 1 });
carSchema.index({ pricePerDay: 1 });

module.exports = mongoose.model("Car", carSchema);
