// public/js/about-page.js
document.addEventListener("DOMContentLoaded", async () => {
  try {
    const res = await fetch("/api/bookings/stats");
    if (!res.ok) return;
    const stats = await res.json();
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el && val !== undefined) el.textContent = Number(val).toLocaleString("en-IN");
    };
    set("aboutTotalCars", stats.totalCars);
    set("aboutAvailableCars", stats.availableCars);
    set("aboutTotalBookings", stats.totalBookings);
    set("aboutTotalUsers", stats.totalUsers);
  } catch {
    // Graceful fallback
  }
});
