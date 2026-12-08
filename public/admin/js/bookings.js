// public/admin/js/bookings.js
document.addEventListener("DOMContentLoaded", () => {
  const {
    apiFetch,
    requireAuth,
    renderShell,
    escapeHtml,
    formatCurrency,
    showToast,
    confirmAction,
  } = window.AdminCore;

  if (!requireAuth()) return;

  const body = document.getElementById("bookingTableBody");
  const searchInput = document.getElementById("searchBooking");
  const filterGroup = document.getElementById("bookingStatusFilters");
  const pageTitle = document.getElementById("bookingsPageTitle");
  const pageSub = document.getElementById("bookingsPageSub");

  const params = new URLSearchParams(window.location.search);
  const initialQuery = params.get("q") || "";
  const isPaymentsView = params.get("tab") === "payments";

  if (searchInput && initialQuery) searchInput.value = initialQuery;
  if (isPaymentsView && pageTitle && pageSub) {
    pageTitle.textContent = "Payments & Revenue Ledger";
    pageSub.textContent = "Realized revenue includes Confirmed and Completed trips only. Pending and Cancelled requests are excluded.";
  }

  renderShell("bookings", {
    onSearch: (q) => {
      if (searchInput) searchInput.value = q;
      renderBookings();
    },
  });

  let allBookings = [];
  let activeStatusFilter = isPaymentsView ? "Confirmed" : "All";
  if (isPaymentsView && filterGroup) {
    filterGroup.querySelectorAll(".filter-pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.status === "Confirmed");
    });
  }

  async function loadBookings() {
    body.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">Loading bookings...</td></tr>`;
    try {
      const [bookRes, analyticsRes] = await Promise.all([
        apiFetch("/api/admin/bookings"),
        apiFetch("/api/admin/analytics?range=all"),
      ]);
      const list = await bookRes.json();
      allBookings = Array.isArray(list) ? list : [];

      if (analyticsRes.ok) {
        const analytics = await analyticsRes.json();
        const k = analytics.kpis || {};
        document.getElementById("sumRealized").textContent = formatCurrency(k.allTimeRevenue || 0);
        document.getElementById("sumPendingRev").textContent = formatCurrency(k.pendingPotentialRevenue || 0);
        document.getElementById("sumConfirmedCount").textContent = k.statusCounts?.Confirmed ?? 0;
        document.getElementById("sumPendingCount").textContent = k.statusCounts?.Pending ?? 0;
      }

      renderBookings();
    } catch (err) {
      console.error(err);
      body.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--danger);">Failed to load bookings</td></tr>`;
    }
  }

  function renderBookings() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const filtered = allBookings.filter((b) => {
      const statusOk = activeStatusFilter === "All" || b.status === activeStatusFilter;
      const user = (b.userId?.name || b.name || "").toLowerCase();
      const email = (b.email || b.userId?.email || "").toLowerCase();
      const phone = (b.phone || "").toLowerCase();
      const car = (b.carId?.name || "").toLowerCase();
      const ref = (b.bookingRef || b._id || "").toLowerCase();
      const queryOk = !q || user.includes(q) || email.includes(q) || phone.includes(q) || car.includes(q) || ref.includes(q);
      return statusOk && queryOk;
    });

    if (!filtered.length) {
      body.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No matching bookings found.</td></tr>`;
      return;
    }

    body.innerHTML = filtered
      .map((b) => {
        const user = b.userId?.name || b.name || "Unknown";
        const email = b.email || b.userId?.email || "";
        const phone = b.phone || "";
        const car = b.carId?.name || "Vehicle removed";
        const ref = b.bookingRef || String(b._id).slice(-6).toUpperCase();
        const dates = `${new Date(b.startDate).toLocaleDateString()} → ${new Date(b.endDate).toLocaleDateString()}`;
        const total = typeof b.totalPrice === "number" ? formatCurrency(b.totalPrice) : "—";

        const badgeClass =
          b.status === "Confirmed" || b.status === "Completed"
            ? "badge-ok"
            : b.status === "Cancelled"
            ? "badge-bad"
            : "badge-warn";

        return `
          <tr>
            <td><strong>${escapeHtml(ref)}</strong></td>
            <td>
              <strong>${escapeHtml(user)}</strong>
              <div style="font-size:12px; color:var(--text-muted);">${escapeHtml(email)}${phone ? ` · ${escapeHtml(phone)}` : ""}</div>
            </td>
            <td>${escapeHtml(car)}</td>
            <td>
              ${escapeHtml(dates)}
              ${b.days ? `<div style="font-size:12px; color:var(--text-muted);">${b.days} ${b.days === 1 ? "day" : "days"} · ${escapeHtml(b.paymentStatus || "Pay on Confirmation")}</div>` : ""}
            </td>
            <td><strong style="color:${b.status === "Confirmed" || b.status === "Completed" ? "var(--cyan)" : "var(--text-muted)"};">${escapeHtml(total)}</strong></td>
            <td><span class="badge ${badgeClass}">${escapeHtml(b.status || "Pending")}</span></td>
            <td>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${b.status !== "Confirmed" ? `<button type="button" class="btn btn-ok btn-sm status-btn" data-id="${escapeHtml(b._id)}" data-status="Confirmed">Confirm</button>` : ""}
                ${b.status !== "Cancelled" ? `<button type="button" class="btn btn-glass btn-sm status-btn" data-id="${escapeHtml(b._id)}" data-status="Cancelled">Cancel</button>` : ""}
                ${b.status === "Confirmed" ? `<button type="button" class="btn btn-cyan btn-sm status-btn" data-id="${escapeHtml(b._id)}" data-status="Completed">Complete</button>` : ""}
                <button type="button" class="btn btn-danger btn-sm delete-booking-btn" data-id="${escapeHtml(b._id)}" data-ref="${escapeHtml(ref)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  filterGroup?.addEventListener("click", (e) => {
    const pill = e.target.closest(".filter-pill");
    if (!pill) return;
    filterGroup.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeStatusFilter = pill.dataset.status;
    renderBookings();
  });

  searchInput?.addEventListener("input", renderBookings);

  body?.addEventListener("click", async (e) => {
    const statusBtn = e.target.closest(".status-btn");
    const deleteBtn = e.target.closest(".delete-booking-btn");

    if (statusBtn) {
      const id = statusBtn.dataset.id;
      const status = statusBtn.dataset.status;
      statusBtn.disabled = true;
      try {
        const res = await apiFetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        const data = await res.json();
        if (res.ok) {
          showToast(`Booking marked ${status}`, "success");
          loadBookings();
        } else {
          showToast(data.msg || "Could not update status", "error");
          statusBtn.disabled = false;
        }
      } catch {
        showToast("Network error", "error");
        statusBtn.disabled = false;
      }
      return;
    }

    if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      const ref = deleteBtn.dataset.ref;
      const ok = await confirmAction(
        "Delete Booking",
        `Are you sure you want to permanently remove booking ${ref}?`,
        "Delete Booking"
      );
      if (!ok) return;

      try {
        const res = await apiFetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (res.ok) {
          showToast("Booking deleted", "success");
          loadBookings();
        } else {
          showToast(data.msg || "Delete failed", "error");
        }
      } catch {
        showToast("Could not delete booking", "error");
      }
    }
  });

  loadBookings();
});
