// public/admin/js/dashboard-mixed.js
document.addEventListener("DOMContentLoaded", () => {
  const {
    apiFetch,
    requireAuth,
    renderShell,
    escapeHtml,
    formatCurrency,
    getImageUrl,
    showToast,
    updateNotificationChrome,
  } = window.AdminCore;

  if (!requireAuth()) return;

  const yy = document.getElementById("yy");
  if (yy) yy.textContent = new Date().getFullYear();

  let currentRange = "all";
  let currentTab = "recent";
  let currentSearch = "";
  let cachedData = null;

  let revenueLineChart = null;
  let bookingBarChart = null;
  let fleetDonutChart = null;

  renderShell("dashboard", {
    onSearch: (query) => {
      currentSearch = query.trim().toLowerCase();
      renderBookingsTable();
    },
  });

  // Circular Ring Helper (r=30 => circumference = 188.5)
  function animateRing(circleId, labelId, pct, textOverride = null) {
    const circle = document.getElementById(circleId);
    const label = document.getElementById(labelId);
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const circumference = 188.5;
    if (circle) {
      requestAnimationFrame(() => {
        circle.style.strokeDashoffset = String(circumference - (clamped / 100) * circumference);
      });
    }
    if (label) {
      label.textContent = textOverride !== null ? textOverride : `${clamped}%`;
    }
  }

  async function loadAnalytics(range = "all") {
    currentRange = range;
    const badgeMap = { all: "All Time", "12m": "Last 12 Months", "90d": "Last 90 Days", "30d": "Last 30 Days" };
    const badgeEl = document.getElementById("revRangeBadge");
    if (badgeEl) badgeEl.textContent = badgeMap[range] || "All Time";

    try {
      const res = await apiFetch(`/api/admin/analytics?range=${encodeURIComponent(range)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Failed to load analytics");

      cachedData = data;
      updateNotificationChrome(data.notifications);
      renderKPIs(data.kpis);
      renderCharts(data);
      renderProgressCards(data.kpis);
      renderSpotlight(data.featuredHeroVehicle, data.kpis);
      renderTopVehicles(data.topVehicles);
      renderBookingsTable();
      renderActivityFeed(data.recentUsers, data.recentBookings);
    } catch (err) {
      console.error("Analytics error:", err);
      showToast(err.message || "Failed to load dashboard analytics", "error");
    }
  }

  function renderKPIs(k) {
    if (!k) return;

    document.getElementById("kpiTotalCars").textContent = k.totalCars ?? 0;
    document.getElementById("kpiTotalCarsMeta").textContent = `${k.currentlyBookedCars ?? 0} booked today · ${k.unavailableCars ?? 0} off`;
    animateRing("ringTotalCars", "ringTotalCarsLabel", k.fleetUtilizationPct);

    document.getElementById("kpiAvailableCars").textContent = k.availableCars ?? 0;
    document.getElementById("kpiAvailMeta").textContent = `${k.availabilityPct ?? 0}% of total fleet`;
    animateRing("ringAvailCars", "ringAvailCarsLabel", k.availabilityPct);

    const sc = k.statusCounts || {};
    document.getElementById("kpiActiveBookings").textContent = k.activeBookings ?? 0;
    document.getElementById("kpiBookingBreakdown").textContent = `${sc.Pending || 0} pending · ${sc.Cancelled || 0} cancelled · ${k.totalBookings || 0} total`;
    const confirmedShare = k.totalBookings > 0 ? Math.round(((k.activeBookings || 0) / k.totalBookings) * 100) : 0;
    animateRing("ringActiveBookings", "ringActiveBookingsLabel", confirmedShare);

    document.getElementById("kpiMonthlyRevenue").textContent = formatCurrency(k.monthlyRevenue || 0);
    const compEl = document.getElementById("kpiMonthlyComp");
    if (k.monthlyRevenueChangePct !== null && k.monthlyRevenueChangePct !== undefined) {
      const sign = k.monthlyRevenueChangePct >= 0 ? "+" : "";
      compEl.textContent = `${sign}${k.monthlyRevenueChangePct}% vs last month (${formatCurrency(k.previousMonthRevenue)})`;
      animateRing("ringMonthlyRev", "ringMonthlyRevLabel", Math.min(100, Math.abs(k.monthlyRevenueChangePct)), `${sign}${k.monthlyRevenueChangePct}%`);
    } else {
      compEl.textContent = `All-time realized: ${formatCurrency(k.allTimeRevenue || 0)}`;
      const share = k.allTimeRevenue > 0 ? Math.round(((k.monthlyRevenue || 0) / k.allTimeRevenue) * 100) : 0;
      animateRing("ringMonthlyRev", "ringMonthlyRevLabel", share);
    }
  }

  function renderCharts(data) {
    if (!window.Chart) return;
    const series = data.series || [];
    const labels = series.map((s) => s.label);
    const revenues = series.map((s) => s.revenue);
    const confirmedSeries = series.map((s) => s.confirmed + (s.completed || 0));
    const pendingSeries = series.map((s) => s.pending);
    const cancelledSeries = series.map((s) => s.cancelled);

    Chart.defaults.color = "#929BBE";
    Chart.defaults.font.family = "'Inter', sans-serif";

    // 1. Revenue Line Chart (Pink Revenue + Cyan Confirmed Bookings)
    const revWrap = document.getElementById("revenueChartContainer");
    if (revenueLineChart) revenueLineChart.destroy();
    if (!series.length) {
      revWrap.innerHTML = `<div class="empty-block">No booking history found in this date range.</div>`;
    } else {
      if (!revWrap.querySelector("canvas")) revWrap.innerHTML = `<canvas id="revenueLineChart"></canvas>`;
      const ctx1 = document.getElementById("revenueLineChart").getContext("2d");
      const pinkGrad = ctx1.createLinearGradient(0, 0, 0, 240);
      pinkGrad.addColorStop(0, "rgba(245, 0, 87, 0.35)");
      pinkGrad.addColorStop(1, "rgba(245, 0, 87, 0.0)");

      revenueLineChart = new Chart(ctx1, {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: "Realized Revenue (₹)",
              data: revenues,
              borderColor: "#F50057",
              backgroundColor: pinkGrad,
              borderWidth: 2.5,
              pointBackgroundColor: "#F50057",
              pointRadius: 3.5,
              tension: 0.4,
              fill: true,
              yAxisID: "y",
            },
            {
              label: "Confirmed Trips",
              data: confirmedSeries,
              borderColor: "#00D9EF",
              backgroundColor: "transparent",
              borderWidth: 2,
              pointBackgroundColor: "#00D9EF",
              pointRadius: 3,
              tension: 0.4,
              yAxisID: "y1",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { labels: { usePointStyle: true, boxWidth: 8 } },
            tooltip: {
              backgroundColor: "#0E163B",
              borderColor: "rgba(0, 217, 239, 0.35)",
              borderWidth: 1,
            },
          },
          scales: {
            x: { grid: { display: false } },
            y: {
              beginAtZero: true,
              grid: { color: "rgba(146, 155, 190, 0.1)" },
              ticks: { callback: (v) => "₹" + Number(v).toLocaleString("en-IN") },
            },
            y1: {
              beginAtZero: true,
              position: "right",
              grid: { display: false },
              ticks: { precision: 0 },
            },
          },
        },
      });
    }

    // 2. Booking Status Bar Chart
    const barWrap = document.getElementById("bookingChartContainer");
    if (bookingBarChart) bookingBarChart.destroy();
    if (!series.length) {
      barWrap.innerHTML = `<div class="empty-block">No booking volume recorded in this period.</div>`;
    } else {
      if (!barWrap.querySelector("canvas")) barWrap.innerHTML = `<canvas id="bookingBarChart"></canvas>`;
      const ctx2 = document.getElementById("bookingBarChart").getContext("2d");

      const cyanGrad = ctx2.createLinearGradient(0, 0, 0, 220);
      cyanGrad.addColorStop(0, "#00D9EF");
      cyanGrad.addColorStop(1, "#287BFF");

      const purpleGrad = ctx2.createLinearGradient(0, 0, 0, 220);
      purpleGrad.addColorStop(0, "#A100FF");
      purpleGrad.addColorStop(1, "rgba(161, 0, 255, 0.45)");

      const pinkBarGrad = ctx2.createLinearGradient(0, 0, 0, 220);
      pinkBarGrad.addColorStop(0, "#F50057");
      pinkBarGrad.addColorStop(1, "rgba(245, 0, 87, 0.45)");

      bookingBarChart = new Chart(ctx2, {
        type: "bar",
        data: {
          labels,
          datasets: [
            { label: "Confirmed", data: confirmedSeries, backgroundColor: cyanGrad, borderRadius: 6 },
            { label: "Pending", data: pendingSeries, backgroundColor: purpleGrad, borderRadius: 6 },
            { label: "Cancelled", data: cancelledSeries, backgroundColor: pinkBarGrad, borderRadius: 6 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { usePointStyle: true, boxWidth: 8 } },
            tooltip: { backgroundColor: "#0E163B", borderColor: "rgba(245,0,87,0.35)", borderWidth: 1 },
          },
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "rgba(146, 155, 190, 0.1)" } },
          },
        },
      });
    }

    // 3. Fleet Distribution Donut Chart
    const donutWrap = document.getElementById("fleetDonutContainer");
    const dist = data.fleetDistribution || { available: 0, booked: 0, maintenance: 0 };
    const totalFleet = dist.available + dist.booked + dist.maintenance;
    if (fleetDonutChart) fleetDonutChart.destroy();
    if (!totalFleet) {
      donutWrap.innerHTML = `<div class="empty-block">No vehicles registered yet.</div>`;
    } else {
      if (!donutWrap.querySelector("canvas")) donutWrap.innerHTML = `<canvas id="fleetDonutChart"></canvas>`;
      const ctx3 = document.getElementById("fleetDonutChart").getContext("2d");
      fleetDonutChart = new Chart(ctx3, {
        type: "doughnut",
        data: {
          labels: ["Available", "Booked Today", "Unavailable / Maint."],
          datasets: [{
            data: [dist.available, dist.booked, dist.maintenance],
            backgroundColor: ["#00D9EF", "#A100FF", "#F50057"],
            borderColor: "#151C42",
            borderWidth: 3,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "66%",
          plugins: {
            legend: { position: "bottom", labels: { usePointStyle: true, padding: 14 } },
          },
        },
      });
    }
  }

  function renderProgressCards(k) {
    const monthlyVal = document.getElementById("progMonthlyVal");
    const monthlyBar = document.getElementById("progMonthlyBar");
    const monthlyNote = document.getElementById("progMonthlyNote");

    const weeklyVal = document.getElementById("progWeeklyVal");
    const weeklyBar = document.getElementById("progWeeklyBar");
    const weeklyNote = document.getElementById("progWeeklyNote");

    monthlyVal.textContent = formatCurrency(k.monthlyRevenue || 0);
    const mPct = k.allTimeRevenue > 0 ? Math.min(100, Math.round(((k.monthlyRevenue || 0) / k.allTimeRevenue) * 100)) : 0;
    requestAnimationFrame(() => {
      monthlyBar.style.width = `${mPct}%`;
    });

    if (k.monthlyRevenueChangePct !== null && k.monthlyRevenueChangePct !== undefined) {
      const sign = k.monthlyRevenueChangePct >= 0 ? "+" : "";
      monthlyNote.textContent = `${sign}${k.monthlyRevenueChangePct}% vs previous month (${formatCurrency(k.previousMonthRevenue)})`;
    } else {
      monthlyNote.textContent = `All-time realized revenue: ${formatCurrency(k.allTimeRevenue || 0)}`;
    }

    weeklyVal.textContent = formatCurrency(k.weeklyRevenue || 0);
    const wPct = k.allTimeRevenue > 0 ? Math.min(100, Math.round(((k.weeklyRevenue || 0) / k.allTimeRevenue) * 100)) : 0;
    requestAnimationFrame(() => {
      weeklyBar.style.width = `${wPct}%`;
    });

    if (k.weeklyRevenueChangePct !== null && k.weeklyRevenueChangePct !== undefined) {
      const sign = k.weeklyRevenueChangePct >= 0 ? "+" : "";
      weeklyNote.textContent = `${sign}${k.weeklyRevenueChangePct}% vs prior 7 days (${formatCurrency(k.previousWeekRevenue)})`;
    } else {
      weeklyNote.textContent = k.weeklyRevenue > 0 ? "No realized revenue in prior 7 days for comparison" : "No confirmed bookings recorded in the last 7 days";
    }
  }

  function renderSpotlight(car, k) {
    const img = document.getElementById("heroSpotImg");
    const brand = document.getElementById("heroSpotBrand");
    const name = document.getElementById("heroSpotName");
    const price = document.getElementById("heroSpotPrice");
    const pendingNote = document.getElementById("pendingPipelineNote");
    const sub = document.getElementById("spotlightSub");

    if (car) {
      img.src = getImageUrl(car.image);
      img.alt = car.name;
      brand.textContent = car.brand || "Fleet";
      name.textContent = car.name;
      price.textContent = `${formatCurrency(car.pricePerDay)}/day`;
      sub.textContent = car.bookingCount ? `${car.bookingCount} bookings · ${formatCurrency(car.revenue)} realized` : "Featured fleet vehicle";
    } else {
      name.textContent = "No vehicles added yet";
      price.textContent = "—";
    }

    if (pendingNote && k) {
      pendingNote.textContent = `Pending pipeline: ${k.statusCounts?.Pending || 0} (${formatCurrency(k.pendingPotentialRevenue || 0)})`;
    }
  }

  function renderTopVehicles(list) {
    const el = document.getElementById("topVehiclesList");
    if (!el) return;
    if (!list || !list.length) {
      el.innerHTML = `<li class="empty-block">No vehicle booking history available yet.</li>`;
      return;
    }

    el.innerHTML = list
      .map(
        (v) => `
      <li class="vehicle-rank-item">
        <img src="${escapeHtml(getImageUrl(v.image))}" alt="${escapeHtml(v.name)}" loading="lazy" />
        <div style="min-width:0; flex:1;">
          <strong style="display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(v.name)}</strong>
          <span style="font-size:12px; color:var(--text-muted);">${escapeHtml(v.brand)} · ${v.bookingCount} ${v.bookingCount === 1 ? "booking" : "bookings"} (${v.confirmedCount} confirmed)</span>
        </div>
        <div style="text-align:right; flex-shrink:0;">
          <strong style="color:var(--cyan); font-family:var(--font-display);">${formatCurrency(v.revenue)}</strong>
          <span style="display:block; font-size:11px; color:var(--text-muted);">realized</span>
        </div>
      </li>
    `
      )
      .join("");
  }

  function renderBookingsTable() {
    const tbody = document.getElementById("dashboardBookingsBody");
    if (!tbody || !cachedData) return;

    const source = currentTab === "upcoming" ? cachedData.upcomingTrips || [] : cachedData.recentBookings || [];
    const filtered = !currentSearch
      ? source
      : source.filter((b) => {
          const ref = (b.bookingRef || b._id || "").toLowerCase();
          const user = (b.userId?.name || b.name || "").toLowerCase();
          const car = (b.carId?.name || "").toLowerCase();
          return ref.includes(currentSearch) || user.includes(currentSearch) || car.includes(currentSearch);
        });

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">${currentTab === "upcoming" ? "No upcoming pickups or returns scheduled." : "No matching bookings found."}</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((b) => {
        const ref = b.bookingRef || String(b._id).slice(-6).toUpperCase();
        const user = b.userId?.name || b.name || "—";
        const car = b.carId?.name || "Removed";
        const dates = `${new Date(b.startDate).toLocaleDateString()} → ${new Date(b.endDate).toLocaleDateString()}`;
        const badgeClass =
          b.status === "Confirmed" || b.status === "Completed"
            ? "badge-ok"
            : b.status === "Cancelled"
            ? "badge-bad"
            : "badge-warn";
        return `
          <tr>
            <td><strong>${escapeHtml(ref)}</strong></td>
            <td>${escapeHtml(user)}</td>
            <td>${escapeHtml(car)}</td>
            <td>${escapeHtml(dates)}</td>
            <td><span class="badge ${badgeClass}">${escapeHtml(b.status || "Pending")}</span></td>
          </tr>
        `;
      })
      .join("");
  }

  function renderActivityFeed(users, bookings) {
    const el = document.getElementById("activityFeedList");
    if (!el) return;

    const items = [];
    (bookings || []).slice(0, 3).forEach((b) => {
      items.push(
        `<li class="feed-item"><strong>${escapeHtml(b.userId?.name || b.name || "Customer")}</strong> requested <strong>${escapeHtml(b.carId?.name || "Vehicle")}</strong> · <span class="badge ${b.status === "Confirmed" ? "badge-ok" : b.status === "Cancelled" ? "badge-bad" : "badge-warn"}">${escapeHtml(b.status)}</span></li>`
      );
    });
    (users || []).slice(0, 2).forEach((u) => {
      items.push(
        `<li class="feed-item">New account: <strong>${escapeHtml(u.name || u.email)}</strong> joined ${u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "recently"}</li>`
      );
    });

    el.innerHTML = items.length ? items.join("") : `<li class="empty-block">No recent customer activity recorded.</li>`;
  }

  // Range Pills
  document.getElementById("rangeFilterGroup")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-pill");
    if (!btn) return;
    document.querySelectorAll("#rangeFilterGroup .filter-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    loadAnalytics(btn.dataset.range);
  });

  // Recent vs Upcoming Tabs
  document.getElementById("bookingsPanelTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-pill");
    if (!btn) return;
    document.querySelectorAll("#bookingsPanelTabs .filter-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentTab = btn.dataset.panel;
    renderBookingsTable();
  });

  // Real CSV Export
  document.getElementById("exportCsvBtn")?.addEventListener("click", async () => {
    try {
      const res = await apiFetch("/api/admin/bookings");
      const list = await res.json();
      if (!Array.isArray(list) || !list.length) {
        showToast("No booking data to export", "error");
        return;
      }
      const headers = ["Reference", "Customer", "Email", "Phone", "Vehicle", "StartDate", "EndDate", "Status", "TotalPrice"];
      const csvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
      const rows = list.map((b) =>
        [
          b.bookingRef || b._id,
          b.userId?.name || b.name || "",
          b.email || b.userId?.email || "",
          b.phone || "",
          b.carId?.name || "",
          b.startDate ? new Date(b.startDate).toISOString().slice(0, 10) : "",
          b.endDate ? new Date(b.endDate).toISOString().slice(0, 10) : "",
          b.status || "Pending",
          b.totalPrice ?? "",
        ]
          .map(csvCell)
          .join(",")
      );
      const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pratap-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Bookings CSV exported", "success");
    } catch {
      showToast("Failed to export report", "error");
    }
  });

  loadAnalytics("all");
});
