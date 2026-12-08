// utils/bookingHelpers.js
const crypto = require("crypto");
const Booking = require("../models/Booking");

/**
 * Parse YYYY-MM-DD or ISO date string into UTC midnight Date.
 * Returns null if invalid.
 */
function parseUtcDate(value) {
  if (!value) return null;
  const str = String(value).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const d = new Date(Date.UTC(year, month, day));
    if (
      d.getUTCFullYear() !== year ||
      d.getUTCMonth() !== month ||
      d.getUTCDate() !== day
    ) {
      return null;
    }
    return d;
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

/**
 * Compute whole rental days between two UTC dates (minimum 1 day for same-day).
 */
function computeRentalDays(startUtc, endUtc) {
  const diffMs = endUtc.getTime() - startUtc.getTime();
  const diffDays = Math.ceil(diffMs / 86400000);
  return Math.max(1, diffDays);
}

/**
 * Validate pickup and return dates. Returns { start, end, days, error }.
 */
function validateRentalRange(startDateStr, endDateStr, { allowPast = false } = {}) {
  const start = parseUtcDate(startDateStr);
  const end = parseUtcDate(endDateStr);
  if (!start || !end) {
    return { error: "Please provide valid pick-up and return dates." };
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (!allowPast && start < todayUtc) {
    return { error: "Pick-up date cannot be in the past." };
  }

  if (end < start) {
    return { error: "Return date must be on or after pick-up date." };
  }

  const days = computeRentalDays(start, end);
  if (days > 180) {
    return { error: "Online bookings are limited to 180 days. Contact us for longer leases." };
  }

  return { start, end, days };
}

/**
 * Find confirmed bookings for a car overlapping [start, end].
 */
async function findOverlappingConfirmedBookings(carId, start, end, excludeBookingId = null) {
  const query = {
    carId,
    status: "Confirmed",
    startDate: { $lte: end },
    endDate: { $gte: start },
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }
  return Booking.find(query).select("startDate endDate status").lean();
}

/**
 * Generate a unique human-friendly booking reference e.g. PCR-A7F912.
 */
async function generateBookingRef() {
  for (let i = 0; i < 5; i++) {
    const candidate = "PCR-" + crypto.randomBytes(3).toString("hex").toUpperCase();
    const exists = await Booking.exists({ bookingRef: candidate });
    if (!exists) return candidate;
  }
  return "PCR-" + Date.now().toString(36).toUpperCase();
}

module.exports = {
  parseUtcDate,
  computeRentalDays,
  validateRentalRange,
  findOverlappingConfirmedBookings,
  generateBookingRef,
};
