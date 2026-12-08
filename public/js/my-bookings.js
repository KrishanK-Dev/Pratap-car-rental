// public/js/my-bookings.js
document.addEventListener("DOMContentLoaded", async () => {
  const { escapeHtml, formatCurrency, getCarImageUrl, showToast } = window.PCR;
  const container = document.getElementById("myBookingsContainer");
  const token = localStorage.getItem("token");

  if (!token) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Sign in to view your reservations</h3>
        <p>Access your booking history, reservation references, and trip statuses.</p>
        <a href="/login.html?next=/my-bookings.html" class="btn btn-gold">Sign In</a>
      </div>
    `;
    return;
  }

  async function loadMyBookings() {
    container.innerHTML = `<div class="info-card" style="text-align:center; color:var(--text-muted);">Loading your reservations...</div>`;
    try {
      const res = await fetch("/api/bookings/my", {
        headers: { Authorization: "Bearer " + token },
      });

      if (res.status === 401) {
        localStorage.removeItem("token");
        window.location.href = "/login.html?next=/my-bookings.html";
        return;
      }

      const list = await res.json();
      if (!res.ok) throw new Error(list.msg || "Failed to load bookings");

      if (!list.length) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>No bookings found yet</h3>
            <p>When you reserve a vehicle while signed in (or using your account email), it will appear here.</p>
            <a href="/car.html" class="btn btn-gold">Browse Our Fleet</a>
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:16px;">
          ${list
            .map((b) => {
              const car = b.carId;
              const pillClass =
                b.status === "Confirmed" || b.status === "Completed"
                  ? "pill-available"
                  : b.status === "Cancelled"
                  ? "pill-unavailable"
                  : "pill-pending";
              const startStr = new Date(b.startDate).toLocaleDateString();
              const endStr = new Date(b.endDate).toLocaleDateString();

              return `
                <article class="info-card" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:20px;">
                  <div style="display:flex; align-items:center; gap:16px; min-width:260px; flex:1;">
                    <img src="${escapeHtml(getCarImageUrl(car?.image))}" alt="${escapeHtml(car?.name || "Vehicle")}" style="width:104px; height:68px; object-fit:cover; border-radius:var(--radius-sm); flex-shrink:0;" />
                    <div>
                      <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
                        <span class="pill ${pillClass}">${escapeHtml(b.status)}</span>
                        <span style="font-size:12px; font-weight:700; color:var(--text-muted);">${escapeHtml(b.bookingRef || b._id.slice(-6).toUpperCase())}</span>
                      </div>
                      <h3 style="font-size:18px; margin-bottom:4px;">${escapeHtml(car ? `${car.brand} ${car.name}` : "Vehicle Record Unavailable")}</h3>
                      <div style="font-size:13.5px; color:var(--text-secondary);">
                        ${startStr} &rarr; ${endStr}${b.days ? ` (${b.days} ${b.days === 1 ? "day" : "days"})` : ""} · ${escapeHtml(b.pickupLocation || "Main Showroom")}
                      </div>
                    </div>
                  </div>

                  <div style="display:flex; align-items:center; gap:16px;">
                    <div style="text-align:right;">
                      <div style="font-size:12px; color:var(--text-muted);">${escapeHtml(b.paymentStatus || "Pay on Confirmation")}</div>
                      <div style="font-family:var(--font-display); font-size:20px; font-weight:700; color:var(--navy);">
                        ${b.totalPrice !== undefined ? formatCurrency(b.totalPrice) : car ? formatCurrency(car.pricePerDay) + "/day" : "—"}
                      </div>
                    </div>
                    ${
                      b.status === "Pending"
                        ? `<button type="button" class="btn btn-danger-outline btn-sm cancel-booking-btn" data-id="${escapeHtml(b._id)}">Cancel</button>`
                        : ""
                    }
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      `;
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  container.addEventListener("click", async (e) => {
    const btn = e.target.closest(".cancel-booking-btn");
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = "Cancelling...";
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(btn.dataset.id)}/cancel`, {
        method: "PATCH",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Reservation cancelled", "success");
        loadMyBookings();
      } else {
        showToast(data.msg || "Could not cancel booking", "error");
        btn.disabled = false;
        btn.textContent = "Cancel";
      }
    } catch {
      showToast("Network error", "error");
      btn.disabled = false;
      btn.textContent = "Cancel";
    }
  });

  loadMyBookings();
});
