// public/js/home.js
document.addEventListener("DOMContentLoaded", () => {
  const {
    getTodayISO,
    addDaysISO,
    renderCarCard,
    renderSkeletonCards,
    openBookingModal,
    showToast,
    escapeHtml,
  } = window.PCR;

  const searchForm = document.getElementById("heroSearchForm");
  const pickupDateEl = document.getElementById("hsStartDate");
  const returnDateEl = document.getElementById("hsEndDate");
  const searchStatusEl = document.getElementById("heroSearchStatus");
  const fleetContainer = document.getElementById("featuredFleetGrid");
  const fleetSubtitleEl = document.getElementById("featuredFleetSubtitle");
  const viewAllLink = document.getElementById("viewFullFleetLink");

  const today = getTodayISO();
  if (pickupDateEl && returnDateEl) {
    pickupDateEl.min = today;
    pickupDateEl.value = today;
    returnDateEl.min = today;
    returnDateEl.value = addDaysISO(today, 2);

    pickupDateEl.addEventListener("change", () => {
      if (pickupDateEl.value) {
        returnDateEl.min = pickupDateEl.value;
        if (returnDateEl.value && returnDateEl.value < pickupDateEl.value) {
          returnDateEl.value = pickupDateEl.value;
        }
      }
    });
  }

  let currentPrefill = {};
  let loadedCars = [];

  async function loadFeaturedCars(query = "") {
    if (!fleetContainer) return;
    renderSkeletonCards(fleetContainer, 6);

    try {
      const url = query ? `/api/cars?${query}` : "/api/cars";
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.msg || "Could not load vehicles");
      }

      loadedCars = Array.isArray(data) ? data : data.cars || [];
      const slice = loadedCars.slice(0, 6);

      if (!slice.length) {
        fleetContainer.innerHTML = `
          <div class="empty-state">
            <h3>No vehicles available for these dates</h3>
            <p>All matching vehicles are currently reserved during this window. Try adjusting your pick-up or return dates.</p>
            <button type="button" class="btn btn-outline" id="resetHomeSearchBtn">Show All Fleet</button>
          </div>
        `;
        document.getElementById("resetHomeSearchBtn")?.addEventListener("click", () => {
          currentPrefill = {};
          if (searchStatusEl) searchStatusEl.innerHTML = "";
          if (fleetSubtitleEl) {
            fleetSubtitleEl.textContent = "Hand-picked luxury sedans, sports coupes, and SUVs maintained to showroom standards.";
          }
          loadFeaturedCars();
        });
        return;
      }

      fleetContainer.innerHTML = slice.map((c, idx) => renderCarCard(c, { lazy: idx > 2 })).join("");
    } catch (err) {
      console.error("Error loading featured fleet:", err);
      fleetContainer.innerHTML = `
        <div class="empty-state">
          <h3>Unable to load fleet</h3>
          <p>${escapeHtml(err.message || "Please check your connection and try again.")}</p>
          <button type="button" class="btn btn-primary" id="retryHomeCarsBtn">Retry</button>
        </div>
      `;
      document.getElementById("retryHomeCarsBtn")?.addEventListener("click", () => loadFeaturedCars(query));
    }
  }

  // Event delegation for Book Now buttons
  fleetContainer?.addEventListener("click", (e) => {
    const btn = e.target.closest(".book-car-btn");
    if (!btn) return;
    const carId = btn.dataset.carId;
    const car = loadedCars.find((c) => c._id === carId);
    if (car) openBookingModal(car, currentPrefill);
  });

  // Booking Search Form
  searchForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (searchStatusEl) searchStatusEl.innerHTML = "";

    const pickupLocation = document.getElementById("hsPickupLocation").value.trim();
    const dropoffLocation = document.getElementById("hsDropoffLocation").value.trim();
    const startDate = pickupDateEl.value;
    const endDate = returnDateEl.value;
    const pickupTime = document.getElementById("hsPickupTime").value;
    const returnTime = document.getElementById("hsReturnTime").value;

    if (!pickupLocation) {
      searchStatusEl.innerHTML = `<div class="alert alert-error" style="margin-top:14px; margin-bottom:0;">Please enter a pick-up location.</div>`;
      return;
    }
    if (!startDate || !endDate || endDate < startDate) {
      searchStatusEl.innerHTML = `<div class="alert alert-error" style="margin-top:14px; margin-bottom:0;">Please choose a valid pick-up and return date range.</div>`;
      return;
    }

    currentPrefill = {
      pickupLocation,
      dropoffLocation: dropoffLocation || pickupLocation,
      startDate,
      endDate,
      pickupTime,
      returnTime,
    };

    const params = new URLSearchParams({
      startDate,
      endDate,
      availableOnly: "true",
    });

    const fullPageParams = new URLSearchParams(currentPrefill);
    if (viewAllLink) {
      viewAllLink.href = `/car.html?${fullPageParams.toString()}`;
    }

    await loadFeaturedCars(params.toString());

    const count = loadedCars.length;
    if (fleetSubtitleEl) {
      fleetSubtitleEl.textContent = `${count} ${count === 1 ? "vehicle" : "vehicles"} verified available from ${startDate} to ${endDate}.`;
    }
    if (searchStatusEl) {
      searchStatusEl.innerHTML = `<div class="alert alert-success" style="margin-top:14px; margin-bottom:0;">Found <strong>${count}</strong> available ${count === 1 ? "vehicle" : "vehicles"} for ${escapeHtml(startDate)} → ${escapeHtml(endDate)}. <a href="/car.html?${fullPageParams.toString()}" style="text-decoration:underline; font-weight:700; margin-left:6px;">Filter full fleet &rarr;</a></div>`;
    }
    showToast(`Showing ${count} available vehicles`, "success");
    document.getElementById("featured-fleet")?.scrollIntoView({ behavior: "smooth" });
  });

  // Live Fleet & Reservation Stats
  async function loadStats() {
    try {
      const res = await fetch("/api/bookings/stats");
      if (!res.ok) return;
      const stats = await res.json();
      const setStat = (id, val) => {
        const el = document.getElementById(id);
        if (el && val !== undefined) el.textContent = Number(val).toLocaleString("en-IN");
      };
      setStat("statTotalCars", stats.totalCars);
      setStat("statAvailableCars", stats.availableCars);
      setStat("statTotalBookings", stats.totalBookings);
      setStat("statTotalUsers", stats.totalUsers);
    } catch {
      // Keep graceful defaults
    }
  }

  loadFeaturedCars();
  loadStats();
});
