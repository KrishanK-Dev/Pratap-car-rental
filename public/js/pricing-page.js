// public/js/pricing-page.js
document.addEventListener("DOMContentLoaded", async () => {
  const { escapeHtml, formatCurrency, getCarImageUrl, openBookingModal } = window.PCR;
  const tbody = document.getElementById("pricingTableBody");
  const mobileWrap = document.getElementById("pricingMobileCards");
  let cars = [];

  async function loadPricing() {
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:32px;">Loading transparent fleet rates...</td></tr>`;
    }

    try {
      const res = await fetch("/api/cars");
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Could not load pricing");

      cars = Array.isArray(data) ? data : data.cars || [];
      if (!cars.length) {
        if (tbody) {
          tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:32px; color:var(--text-muted);">No vehicles currently listed.</td></tr>`;
        }
        return;
      }

      if (tbody) {
        tbody.innerHTML = cars
          .map((car) => {
            const daily = Number(car.pricePerDay || 0);
            const weekend3Day = Math.round(daily * 3 * 0.95);
            const weekly = Math.round(daily * 7 * 0.9);
            const monthly = Math.round(daily * 30 * 0.8);
            const isAvail = car.isAvailable !== false;

            return `
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:14px;">
                    <img src="${escapeHtml(getCarImageUrl(car.image))}" alt="${escapeHtml(car.name)}" loading="lazy" style="width:84px; height:54px; object-fit:cover; border-radius:var(--radius-sm); flex-shrink:0;" />
                    <div>
                      <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-muted);">${escapeHtml(car.brand)} · ${escapeHtml(car.category || "Luxury")}</div>
                      <a href="/car-single.html?id=${encodeURIComponent(car._id)}" style="font-family:var(--font-display); font-weight:700; color:var(--navy);">${escapeHtml(car.name)}</a>
                      <div style="font-size:12px; color:var(--text-muted);">${car.seats || 4} Seats · ${escapeHtml(car.transmission || "Automatic")} · ${escapeHtml(car.fuelType || "Petrol")}</div>
                    </div>
                  </div>
                </td>
                <td><strong style="font-size:16px; color:var(--navy);">${formatCurrency(daily)}</strong><span style="font-size:12px; color:var(--text-muted);"> /day</span></td>
                <td><strong>${formatCurrency(weekend3Day)}</strong><span style="font-size:12px; color:var(--text-muted); display:block;">5% off 3+ days</span></td>
                <td><strong>${formatCurrency(weekly)}</strong><span style="font-size:12px; color:var(--text-muted); display:block;">10% off weekly</span></td>
                <td><strong>${formatCurrency(monthly)}</strong><span style="font-size:12px; color:var(--text-muted); display:block;">20% off monthly</span></td>
                <td>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="pill ${isAvail ? "pill-available" : "pill-unavailable"}">${isAvail ? "Available" : "Unavailable"}</span>
                    <button type="button" class="btn btn-gold btn-sm book-car-btn" data-car-id="${escapeHtml(car._id)}" ${!isAvail ? "disabled" : ""}>Book</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join("");
      }

      if (mobileWrap) {
        mobileWrap.innerHTML = cars
          .map((car) => {
            const daily = Number(car.pricePerDay || 0);
            const weekly = Math.round(daily * 7 * 0.9);
            const monthly = Math.round(daily * 30 * 0.8);
            const isAvail = car.isAvailable !== false;
            return `
              <div class="info-card" style="padding:18px;">
                <div style="display:flex; justify-content:space-between; align-items:start; gap:12px; margin-bottom:12px;">
                  <div>
                    <div class="car-brand">${escapeHtml(car.brand)}</div>
                    <h3 style="font-size:17px;">${escapeHtml(car.name)}</h3>
                  </div>
                  <span class="pill ${isAvail ? "pill-available" : "pill-unavailable"}">${isAvail ? "Available" : "Unavailable"}</span>
                </div>
                <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; padding:12px 0; border-top:1px solid var(--border); border-bottom:1px solid var(--border); margin-bottom:14px; font-size:13px;">
                  <div><span style="color:var(--text-muted); display:block;">Daily</span><strong>${formatCurrency(daily)}</strong></div>
                  <div><span style="color:var(--text-muted); display:block;">Weekly</span><strong>${formatCurrency(weekly)}</strong></div>
                  <div><span style="color:var(--text-muted); display:block;">Monthly</span><strong>${formatCurrency(monthly)}</strong></div>
                </div>
                <button type="button" class="btn btn-gold btn-sm btn-block book-car-btn" data-car-id="${escapeHtml(car._id)}" ${!isAvail ? "disabled" : ""}>Book This Vehicle</button>
              </div>
            `;
          })
          .join("");
      }
    } catch (err) {
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:32px; color:var(--danger);">${escapeHtml(err.message)}</td></tr>`;
      }
    }
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".book-car-btn");
    if (!btn) return;
    const car = cars.find((c) => c._id === btn.dataset.carId);
    if (car) openBookingModal(car);
  });

  loadPricing();
});
