// public/js/cars-page.js
document.addEventListener("DOMContentLoaded", () => {
  const {
    getTodayISO,
    renderCarCard,
    renderSkeletonCards,
    openBookingModal,
    escapeHtml,
  } = window.PCR;

  const gridEl = document.getElementById("carsGrid");
  const paginationEl = document.getElementById("carsPagination");
  const countEl = document.getElementById("carsCountText");
  const tripBannerEl = document.getElementById("tripContextBanner");

  const searchInput = document.getElementById("filterSearch");
  const brandSelect = document.getElementById("filterBrand");
  const categorySelect = document.getElementById("filterCategory");
  const transmissionSelect = document.getElementById("filterTransmission");
  const fuelSelect = document.getElementById("filterFuel");
  const maxPriceSelect = document.getElementById("filterMaxPrice");
  const sortSelect = document.getElementById("filterSort");
  const availCheckbox = document.getElementById("filterAvailableOnly");
  const resetBtn = document.getElementById("resetFiltersBtn");

  const urlParams = new URLSearchParams(window.location.search);
  const today = getTodayISO();
  const prefill = {
    pickupLocation: urlParams.get("pickupLocation") || "",
    dropoffLocation: urlParams.get("dropoffLocation") || "",
    startDate: urlParams.get("startDate") || "",
    endDate: urlParams.get("endDate") || "",
    pickupTime: urlParams.get("pickupTime") || "",
    returnTime: urlParams.get("returnTime") || "",
  };

  if (prefill.startDate && prefill.endDate && tripBannerEl) {
    tripBannerEl.innerHTML = `
      <div class="alert alert-info" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:20px;">
        <span>Checking live availability for <strong>${escapeHtml(prefill.startDate)}</strong> to <strong>${escapeHtml(prefill.endDate)}</strong>${prefill.pickupLocation ? ` · Pick-up: <strong>${escapeHtml(prefill.pickupLocation)}</strong>` : ""}.</span>
        <button type="button" class="btn btn-outline btn-sm" id="clearDatesBtn">Clear Dates</button>
      </div>
    `;
    document.getElementById("clearDatesBtn")?.addEventListener("click", () => {
      prefill.startDate = "";
      prefill.endDate = "";
      tripBannerEl.innerHTML = "";
      window.history.replaceState({}, "", "/car.html");
      fetchCars(1);
    });
  }

  let currentPage = 1;
  let visibleCars = [];

  async function populateFilterOptions() {
    try {
      const res = await fetch("/api/cars");
      const allCars = await res.json();
      if (!Array.isArray(allCars)) return;

      const brands = [...new Set(allCars.map((c) => (c.brand || "").trim()).filter(Boolean))].sort();
      const categories = [...new Set(allCars.map((c) => (c.category || "Luxury").trim()).filter(Boolean))].sort();

      brands.forEach((b) => {
        const opt = document.createElement("option");
        opt.value = b;
        opt.textContent = b;
        brandSelect?.appendChild(opt);
      });
      categories.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat;
        opt.textContent = cat;
        categorySelect?.appendChild(opt);
      });
    } catch {
      // Non-blocking
    }
  }

  async function fetchCars(page = 1) {
    currentPage = page;
    renderSkeletonCards(gridEl, 6);
    if (paginationEl) paginationEl.innerHTML = "";

    const params = new URLSearchParams({
      page: String(page),
      limit: "9",
    });

    if (searchInput?.value.trim()) params.set("search", searchInput.value.trim());
    if (brandSelect?.value && brandSelect.value !== "all") params.set("brand", brandSelect.value);
    if (categorySelect?.value && categorySelect.value !== "all") params.set("category", categorySelect.value);
    if (transmissionSelect?.value && transmissionSelect.value !== "all") params.set("transmission", transmissionSelect.value);
    if (fuelSelect?.value && fuelSelect.value !== "all") params.set("fuelType", fuelSelect.value);
    if (maxPriceSelect?.value && maxPriceSelect.value !== "all") params.set("maxPrice", maxPriceSelect.value);
    if (sortSelect?.value) params.set("sort", sortSelect.value);
    if (availCheckbox?.checked) params.set("availableOnly", "true");

    if (prefill.startDate && prefill.endDate && prefill.startDate >= today) {
      params.set("startDate", prefill.startDate);
      params.set("endDate", prefill.endDate);
    }

    try {
      const res = await fetch(`/api/cars?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Failed to load vehicles");

      visibleCars = data.cars || [];
      const pagination = data.pagination || { total: visibleCars.length, page: 1, pages: 1 };

      if (countEl) {
        countEl.textContent = `Showing ${visibleCars.length} of ${pagination.total} ${pagination.total === 1 ? "vehicle" : "vehicles"}`;
      }

      if (!visibleCars.length) {
        gridEl.innerHTML = `
          <div class="empty-state">
            <h3>No vehicles match your filters</h3>
            <p>Try clearing one or more filters, increasing the maximum daily rate, or selecting different rental dates.</p>
            <button type="button" class="btn btn-primary" id="emptyResetBtn">Reset All Filters</button>
          </div>
        `;
        document.getElementById("emptyResetBtn")?.addEventListener("click", resetFilters);
        return;
      }

      gridEl.innerHTML = visibleCars.map((c, idx) => renderCarCard(c, { lazy: idx > 2 })).join("");
      renderPagination(pagination);
    } catch (err) {
      console.error("Cars load error:", err);
      gridEl.innerHTML = `
        <div class="empty-state">
          <h3>Could not retrieve vehicles</h3>
          <p>${escapeHtml(err.message || "Network error occurred while loading the fleet.")}</p>
          <button type="button" class="btn btn-primary" id="retryCarsBtn">Retry</button>
        </div>
      `;
      document.getElementById("retryCarsBtn")?.addEventListener("click", () => fetchCars(currentPage));
    }
  }

  function renderPagination(p) {
    if (!paginationEl || p.pages <= 1) return;
    let html = `<button type="button" class="page-btn" data-page="${p.page - 1}" ${p.page <= 1 ? "disabled" : ""}>&lsaquo;</button>`;
    for (let i = 1; i <= p.pages; i++) {
      html += `<button type="button" class="page-btn ${i === p.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    html += `<button type="button" class="page-btn" data-page="${p.page + 1}" ${p.page >= p.pages ? "disabled" : ""}>&rsaquo;</button>`;
    paginationEl.innerHTML = html;
  }

  function resetFilters() {
    if (searchInput) searchInput.value = "";
    if (brandSelect) brandSelect.value = "all";
    if (categorySelect) categorySelect.value = "all";
    if (transmissionSelect) transmissionSelect.value = "all";
    if (fuelSelect) fuelSelect.value = "all";
    if (maxPriceSelect) maxPriceSelect.value = "all";
    if (sortSelect) sortSelect.value = "newest";
    if (availCheckbox) availCheckbox.checked = false;
    fetchCars(1);
  }

  // Debounced search + instant select updates
  let searchTimer;
  searchInput?.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => fetchCars(1), 250);
  });

  [brandSelect, categorySelect, transmissionSelect, fuelSelect, maxPriceSelect, sortSelect, availCheckbox].forEach((el) => {
    el?.addEventListener("change", () => fetchCars(1));
  });

  resetBtn?.addEventListener("click", resetFilters);

  paginationEl?.addEventListener("click", (e) => {
    const btn = e.target.closest(".page-btn");
    if (!btn || btn.disabled) return;
    const page = Number(btn.dataset.page);
    if (page >= 1) {
      fetchCars(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  gridEl?.addEventListener("click", (e) => {
    const btn = e.target.closest(".book-car-btn");
    if (!btn) return;
    const carId = btn.dataset.carId;
    const car = visibleCars.find((c) => c._id === carId);
    if (car) openBookingModal(car, prefill);
  });

  populateFilterOptions();
  fetchCars(1);
});
