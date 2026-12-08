// public/js/car-detail.js
document.addEventListener("DOMContentLoaded", async () => {
  const {
    escapeHtml,
    formatCurrency,
    getCarImageUrl,
    getTodayISO,
    addDaysISO,
    openBookingModal,
    renderCarCard,
  } = window.PCR;

  const params = new URLSearchParams(window.location.search);
  const carId = params.get("id");

  const breadcrumbName = document.getElementById("breadcrumbCarName");
  const bannerTitle = document.getElementById("bannerCarTitle");
  const detailContent = document.getElementById("carDetailContent");
  const relatedGrid = document.getElementById("relatedCarsGrid");

  if (!carId) {
    detailContent.innerHTML = `
      <div class="empty-state">
        <h3>No vehicle selected</h3>
        <p>Browse our fleet to select a vehicle and view its full specifications and availability.</p>
        <a href="/car.html" class="btn btn-primary">Explore Our Cars</a>
      </div>
    `;
    return;
  }

  let relatedCars = [];

  try {
    const res = await fetch(`/api/cars/${encodeURIComponent(carId)}`);
    const car = await res.json();
    if (!res.ok) throw new Error(car.msg || "Vehicle not found");

    document.title = `${car.brand} ${car.name} | Pratap Car Rental`;
    if (breadcrumbName) breadcrumbName.textContent = car.name;
    if (bannerTitle) bannerTitle.textContent = `${car.brand} ${car.name}`;

    const today = getTodayISO();
    const defaultEnd = addDaysISO(today, 2);
    const isAvail = car.isAvailable !== false;
    const bookedRanges = Array.isArray(car.bookedRanges) ? car.bookedRanges : [];

    const bookedListHtml = bookedRanges.length
      ? bookedRanges
          .map(
            (r) =>
              `<li style="padding:8px 12px; background:var(--bg); border:1px solid var(--border); border-radius:var(--radius-sm); font-size:13.5px;">
                Reserved: <strong>${new Date(r.startDate).toLocaleDateString()}</strong> &rarr; <strong>${new Date(r.endDate).toLocaleDateString()}</strong>
              </li>`
          )
          .join("")
      : `<li style="color:var(--success); font-size:14px;">No upcoming confirmed reservations blocking this vehicle.</li>`;

    detailContent.innerHTML = `
      <div class="detail-layout">
        <div>
          <div class="detail-gallery">
            <div class="detail-gallery-img">
              <img src="${escapeHtml(getCarImageUrl(car.image))}" alt="${escapeHtml(car.brand)} ${escapeHtml(car.name)}" />
            </div>
          </div>

          <div class="detail-card" style="margin-top:24px;">
            <div class="tabs" role="tablist">
              <button type="button" class="tab-btn active" data-tab="specs" role="tab" aria-selected="true">Specifications</button>
              <button type="button" class="tab-btn" data-tab="terms" role="tab" aria-selected="false">Rental Information</button>
              <button type="button" class="tab-btn" data-tab="availability" role="tab" aria-selected="false">Booked Dates</button>
            </div>

            <div class="tab-panel active" id="tab-specs">
              <div class="spec-grid">
                <div class="spec-tile"><div class="spec-tile-label">Brand</div><div class="spec-tile-value">${escapeHtml(car.brand)}</div></div>
                <div class="spec-tile"><div class="spec-tile-label">Category</div><div class="spec-tile-value">${escapeHtml(car.category || "Luxury")}</div></div>
                <div class="spec-tile"><div class="spec-tile-label">Seating Capacity</div><div class="spec-tile-value">${car.seats || 4} Passengers</div></div>
                <div class="spec-tile"><div class="spec-tile-label">Transmission</div><div class="spec-tile-value">${escapeHtml(car.transmission || "Automatic")}</div></div>
                <div class="spec-tile"><div class="spec-tile-label">Fuel Type</div><div class="spec-tile-value">${escapeHtml(car.fuelType || "Petrol")}</div></div>
                <div class="spec-tile"><div class="spec-tile-label">Luggage Capacity</div><div class="spec-tile-value">${car.luggage ?? 2} Bags</div></div>
              </div>
              <p style="margin:0; color:var(--text-secondary); font-size:14.5px;">
                ${escapeHtml(car.description || `The ${car.brand} ${car.name} is inspected prior to every handover and equipped with climate control, Bluetooth connectivity, safety airbags, and 24/7 roadside support.`)}
              </p>
            </div>

            <div class="tab-panel" id="tab-terms">
              <ul style="margin:0; padding-left:18px; color:var(--text-secondary); font-size:14.5px; display:flex; flex-direction:column; gap:10px;">
                <li><strong>Mileage Policy:</strong> ${escapeHtml(car.mileage || "Unlimited km option")}</li>
                <li><strong>Payment Policy:</strong> Pay on Confirmation — no upfront online card charge required.</li>
                <li><strong>Required Documents:</strong> Valid government driving licence and original photo ID at pick-up.</li>
                <li><strong>Condition Guarantee:</strong> Clean interior, sanitized cabin, and full safety check before dispatch.</li>
              </ul>
            </div>

            <div class="tab-panel" id="tab-availability">
              <p style="margin:0 0 12px; color:var(--text-secondary); font-size:14px;">Upcoming confirmed reservation windows for this vehicle:</p>
              <ul style="list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:8px;">
                ${bookedListHtml}
              </ul>
            </div>
          </div>
        </div>

        <aside class="detail-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span class="pill pill-navy">${escapeHtml(car.category || "Luxury")}</span>
            <span class="pill ${isAvail ? "pill-available" : "pill-unavailable"}">${isAvail ? "Available" : "Unavailable"}</span>
          </div>

          <h2 style="font-size:26px; color:var(--navy); margin-bottom:6px;">${escapeHtml(car.name)}</h2>
          <p style="margin:0 0 18px; color:var(--text-muted); font-size:14px;">${escapeHtml(car.brand)} · ${car.seats || 4} Seats · ${escapeHtml(car.transmission || "Automatic")}</p>

          <div style="padding:16px; background:var(--bg); border:1px solid var(--border); border-radius:var(--radius-md); margin-bottom:20px; display:flex; justify-content:space-between; align-items:baseline;">
            <span style="font-size:14px; color:var(--text-secondary);">Daily Rental Rate</span>
            <div>
              <strong style="font-family:var(--font-display); font-size:28px; color:var(--navy);">${formatCurrency(car.pricePerDay)}</strong>
              <span style="font-size:13px; color:var(--text-muted);">/day</span>
            </div>
          </div>

          <div class="grid-2" style="gap:12px; margin-bottom:14px;">
            <div class="field">
              <label for="cdStartDate">Pick-up Date</label>
              <input type="date" id="cdStartDate" class="input" min="${today}" value="${today}" />
            </div>
            <div class="field">
              <label for="cdEndDate">Return Date</label>
              <input type="date" id="cdEndDate" class="input" min="${today}" value="${defaultEnd}" />
            </div>
          </div>

          <div id="cdEstimateBox" style="padding:14px; background:var(--bg); border:1px solid var(--border); border-radius:var(--radius-md); margin-bottom:18px; font-size:14px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
              <span style="color:var(--text-secondary);">Estimated Trip Cost</span>
              <strong id="cdTotalValue" style="color:var(--navy);">${formatCurrency(2 * Number(car.pricePerDay || 0))}</strong>
            </div>
            <div id="cdAvailMsg" style="font-size:13px; color:var(--text-muted);">Checking availability...</div>
          </div>

          <button type="button" class="btn btn-gold btn-lg btn-block" id="cdBookBtn" ${!isAvail ? "disabled" : ""}>
            ${isAvail ? "Reserve This Vehicle" : "Currently Unavailable"}
          </button>
          <a href="/car.html" class="btn btn-outline btn-block" style="margin-top:10px;">Back to All Vehicles</a>
        </aside>
      </div>
    `;

    // Tabs
    detailContent.querySelectorAll(".tab-btn").forEach((tab) => {
      tab.addEventListener("click", () => {
        detailContent.querySelectorAll(".tab-btn").forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        detailContent.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        document.getElementById(`tab-${tab.dataset.tab}`)?.classList.add("active");
      });
    });

    const cdStart = document.getElementById("cdStartDate");
    const cdEnd = document.getElementById("cdEndDate");
    const cdTotal = document.getElementById("cdTotalValue");
    const cdAvailMsg = document.getElementById("cdAvailMsg");
    const cdBookBtn = document.getElementById("cdBookBtn");

    async function checkDetailAvailability() {
      const s = cdStart.value;
      const e = cdEnd.value;
      if (s) cdEnd.min = s;
      try {
        const avRes = await fetch(
          `/api/cars/${encodeURIComponent(car._id)}/availability?startDate=${encodeURIComponent(s)}&endDate=${encodeURIComponent(e)}`
        );
        const av = await avRes.json();
        if (!avRes.ok) {
          cdAvailMsg.innerHTML = `<span style="color:var(--danger);">${escapeHtml(av.msg || "Invalid date range")}</span>`;
          cdTotal.textContent = "—";
          cdBookBtn.disabled = true;
          return;
        }
        cdTotal.textContent = `${formatCurrency(av.estimatedTotal)} (${av.days} ${av.days === 1 ? "day" : "days"})`;
        if (av.available) {
          cdAvailMsg.innerHTML = `<span style="color:var(--success); font-weight:600;">Available for selected dates</span>`;
          cdBookBtn.disabled = false;
        } else {
          cdAvailMsg.innerHTML = `<span style="color:var(--danger); font-weight:600;">${escapeHtml(av.reason || "Unavailable")}</span>`;
          cdBookBtn.disabled = true;
        }
      } catch {
        cdAvailMsg.textContent = "Check availability inside the booking form.";
      }
    }

    cdStart.addEventListener("change", checkDetailAvailability);
    cdEnd.addEventListener("change", checkDetailAvailability);
    checkDetailAvailability();

    cdBookBtn.addEventListener("click", () => {
      openBookingModal(car, { startDate: cdStart.value, endDate: cdEnd.value });
    });

    // Load Related Vehicles
    const allRes = await fetch("/api/cars");
    const allCars = await allRes.json();
    if (Array.isArray(allCars) && relatedGrid) {
      const others = allCars.filter((c) => c._id !== car._id);
      relatedCars = others.filter((c) => c.brand === car.brand).slice(0, 3);
      if (relatedCars.length < 3) {
        const extra = others.filter((c) => !relatedCars.some((r) => r._id === c._id)).slice(0, 3 - relatedCars.length);
        relatedCars = relatedCars.concat(extra);
      }
      relatedGrid.innerHTML = relatedCars.length
        ? relatedCars.map((r) => renderCarCard(r)).join("")
        : `<div class="empty-state"><p>No other vehicles available right now.</p></div>`;

      relatedGrid.addEventListener("click", (e) => {
        const btn = e.target.closest(".book-car-btn");
        if (!btn) return;
        const targetCar = relatedCars.find((r) => r._id === btn.dataset.carId);
        if (targetCar) openBookingModal(targetCar);
      });
    }
  } catch (err) {
    console.error("Car detail error:", err);
    detailContent.innerHTML = `
      <div class="empty-state">
        <h3>Vehicle not found</h3>
        <p>${escapeHtml(err.message || "We could not load this vehicle.")}</p>
        <a href="/car.html" class="btn btn-primary">Return to Our Fleet</a>
      </div>
    `;
  }
});
