// public/admin/js/admin-core.js
(function () {
  const SVG_ICONS = {
    overview: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
    fleet: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`,
    bookings: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    customers: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    payments: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
    analytics: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
    settings: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    bell: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    chevron: `<svg class="chevron-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-left:auto;"><polyline points="6 9 12 15 18 9"/></svg>`,
  };

  function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  function formatCurrency(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
  }

  function getImageUrl(path) {
    if (!path) return "/images/car-1.jpg";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return "/" + path.replace(/^\/+/, "");
  }

  function getToken() {
    return localStorage.getItem("adminToken");
  }

  function requireAuth() {
    // Server middleware (requireAdminPage) already protects admin HTML routes via HttpOnly cookie.
    // Client-side apiFetch independently verifies session via cookie or adminToken header.
    return true;
  }

  async function logout() {
    try {
      await fetch("/api/admin/logout", { method: "POST", credentials: "same-origin" });
    } catch {
      // Ignore network hiccup and clear client token cleanly
    }
    localStorage.removeItem("adminToken");
    window.location.href = "/admin/login";
  }

  async function apiFetch(url, options = {}) {
    const token = getToken();
    const headers = { ...(options.headers || {}) };
    if (token) {
      headers.Authorization = "Bearer " + token;
    }

    const res = await fetch(url, {
      ...options,
      credentials: "same-origin",
      headers,
    });

    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem("adminToken");
      window.location.href = "/admin/login";
      throw new Error("Admin session expired");
    }

    return res;
  }

  function showToast(message, type = "info") {
    let stack = document.getElementById("adminToastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "adminToastStack";
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    const el = document.createElement("div");
    el.className = `toast ${type === "success" ? "ok" : type === "error" ? "err" : ""}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s";
      setTimeout(() => el.remove(), 220);
    }, 3500);
  }

  function ensureModal() {
    let backdrop = document.getElementById("adminModalBackdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "adminModalBackdrop";
      backdrop.className = "modal-backdrop";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-head">
            <h3 id="adminModalTitle">Dialog</h3>
            <button type="button" class="modal-close" id="adminModalClose" aria-label="Close">&times;</button>
          </div>
          <div class="modal-body" id="adminModalBody"></div>
        </div>
      `;
      document.body.appendChild(backdrop);
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
      });
      document.getElementById("adminModalClose").addEventListener("click", closeModal);
    }
    return backdrop;
  }

  function closeModal() {
    document.getElementById("adminModalBackdrop")?.classList.remove("open");
  }

  function openModal(title, htmlContent) {
    const backdrop = ensureModal();
    document.getElementById("adminModalTitle").textContent = title;
    document.getElementById("adminModalBody").innerHTML = htmlContent;
    backdrop.classList.add("open");
  }

  function confirmAction(title, message, confirmLabel = "Confirm") {
    return new Promise((resolve) => {
      openModal(
        title,
        `<p style="margin:0 0 20px; color:var(--text-muted);">${escapeHtml(message)}</p>
         <div style="display:flex; justify-content:flex-end; gap:10px;">
           <button type="button" class="btn btn-glass" id="confirmNoBtn">Cancel</button>
           <button type="button" class="btn btn-danger" id="confirmYesBtn">${escapeHtml(confirmLabel)}</button>
         </div>`
      );
      document.getElementById("confirmNoBtn").addEventListener("click", () => {
        closeModal();
        resolve(false);
      });
      document.getElementById("confirmYesBtn").addEventListener("click", () => {
        closeModal();
        resolve(true);
      });
    });
  }

  function renderShell(activeKey, { onSearch } = {}) {
    const viewport = document.getElementById("adminViewport");
    const topnav = document.getElementById("adminTopnav");
    const sidebar = document.getElementById("adminSidebar");
    const searchParam = new URLSearchParams(window.location.search);
    const isAddCar = window.location.hash === "#add-vehicle";
    const isPayments = searchParam.get("tab") === "payments";

    const topNavItems = [
      { key: "dashboard", href: "/admin/dashboard", label: "Overview" },
      { key: "cars", href: "/admin/cars", label: "Vehicles" },
      { key: "bookings", href: "/admin/bookings", label: "Bookings" },
      { key: "analytics", href: "/admin/dashboard#analyticsSection", label: "Statistics" },
      { key: "reports", href: "/admin/dashboard#reportsSection", label: "Reports" },
    ];

    if (topnav) {
      topnav.className = "admin-topnav";
      topnav.innerHTML = `
        <div class="topnav-left">
          <button type="button" class="icon-btn" id="adminMenuBtn" aria-label="Toggle sidebar">${SVG_ICONS.menu}</button>
          <a href="/admin/dashboard" class="brand-lockup">
            <span class="brand-orb">${SVG_ICONS.fleet}</span>
            <span>PRATAP <span>FLEET</span></span>
          </a>
        </div>

        <nav class="topnav-links" aria-label="Primary Admin Navigation">
          ${topNavItems
            .map(
              (item) =>
                `<a href="${item.href}" class="${item.key === activeKey ? "active" : ""}">${item.label}</a>`
            )
            .join("")}
        </nav>

        <div class="topnav-right">
          <div class="topnav-search-wrap" id="topnavSearchWrap">
            <input type="search" id="topnavSearchInput" class="topnav-search-input" placeholder="Search bookings, cars..." />
            <button type="button" class="icon-btn" id="topnavSearchBtn" aria-label="Search">${SVG_ICONS.search}</button>
          </div>

          <div style="position:relative;">
            <button type="button" class="icon-btn" id="notifToggleBtn" aria-label="Notifications">
              ${SVG_ICONS.bell}
              <span class="notif-badge empty" id="notifBadge">0</span>
            </button>
            <div class="dropdown-panel" id="notifDropdown">
              <div class="dropdown-head">
                <span>Fleet &amp; Booking Alerts</span>
                <a href="/admin/bookings" style="color:var(--cyan); font-size:12px;">View all</a>
              </div>
              <div id="notifList" style="display:flex; flex-direction:column; gap:8px; font-size:12.5px; color:var(--text-muted);">
                Loading notifications...
              </div>
            </div>
          </div>

          <div style="position:relative;">
            <button type="button" class="profile-chip" id="profileMenuBtn" aria-label="Admin profile menu">
              <span class="avatar-circle" id="topnavAvatar">AD</span>
              <span class="profile-name" id="topnavAdminName">Admin</span>
            </button>
            <div class="dropdown-panel narrow" id="profileDropdown">
              <div class="dropdown-head">
                <div>
                  <div id="dropAdminName" style="font-size:13.5px;">Administrator</div>
                  <div id="dropAdminEmail" style="font-size:11.5px; color:var(--text-muted); font-weight:400;">—</div>
                </div>
              </div>
              <a href="/admin/settings" class="dropdown-item">Account Settings</a>
              <a href="/index.html" class="dropdown-item">Public Website</a>
              <button type="button" class="dropdown-item" id="dropLogoutBtn" style="color:var(--pink);">Logout</button>
            </div>
          </div>
        </div>
      `;
    }

    if (sidebar) {
      sidebar.className = "admin-sidebar";
      sidebar.innerHTML = `
        <nav class="sidebar-nav" aria-label="Sidebar Navigation">
          <a href="/admin/dashboard" class="sidebar-link ${activeKey === "dashboard" ? "active" : ""}">
            ${SVG_ICONS.overview}<span class="nav-label">Overview</span>
          </a>

          <button type="button" class="sidebar-group-btn" id="fleetGroupToggle">
            ${SVG_ICONS.fleet}<span class="nav-label">Fleet Management</span>${SVG_ICONS.chevron}
          </button>
          <div class="sidebar-subnav" id="fleetSubnav">
            <a href="/admin/cars" class="${activeKey === "cars" && !isAddCar ? "active" : ""}">All Vehicles</a>
            <a href="/admin/cars#add-vehicle" class="${activeKey === "cars" && isAddCar ? "active" : ""}">Add Vehicle</a>
          </div>

          <a href="/admin/bookings" class="sidebar-link ${activeKey === "bookings" && !isPayments ? "active" : ""}">
            ${SVG_ICONS.bookings}<span class="nav-label">Bookings</span>
          </a>

          <a href="/admin/users" class="sidebar-link ${activeKey === "users" ? "active" : ""}">
            ${SVG_ICONS.customers}<span class="nav-label">Customers</span>
          </a>

          <a href="/admin/bookings?tab=payments" class="sidebar-link ${activeKey === "bookings" && isPayments ? "active" : ""}">
            ${SVG_ICONS.payments}<span class="nav-label">Payments</span>
          </a>

          <a href="/admin/dashboard#analyticsSection" class="sidebar-link">
            ${SVG_ICONS.analytics}<span class="nav-label">Analytics</span>
          </a>

          <a href="/admin/settings" class="sidebar-link ${activeKey === "settings" ? "active" : ""}">
            ${SVG_ICONS.settings}<span class="nav-label">Settings</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-admin-card">
            <span class="avatar-circle" id="sidebarAvatar">AD</span>
            <div class="sidebar-admin-meta">
              <strong id="sidebarAdminName">Administrator</strong>
              <span id="sidebarAdminEmail">Loading...</span>
            </div>
          </div>
          <button type="button" class="btn btn-glass" id="sidebarLogoutBtn" style="width:100%;">
            <span class="nav-label">Logout</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      `;
    }

    let overlay = document.getElementById("adminSidebarOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "adminSidebarOverlay";
      overlay.className = "sidebar-overlay";
      document.body.appendChild(overlay);
    }

    const menuBtn = document.getElementById("adminMenuBtn");
    menuBtn?.addEventListener("click", () => {
      if (window.innerWidth <= 860) {
        sidebar?.classList.toggle("open");
        overlay.classList.toggle("open");
      } else {
        viewport?.classList.toggle("sidebar-collapsed");
      }
    });
    overlay.addEventListener("click", () => {
      sidebar?.classList.remove("open");
      overlay.classList.remove("open");
    });

    document.getElementById("fleetGroupToggle")?.addEventListener("click", () => {
      document.getElementById("fleetSubnav")?.classList.toggle("collapsed");
    });

    // Search toggle & live callback
    const searchWrap = document.getElementById("topnavSearchWrap");
    const searchBtn = document.getElementById("topnavSearchBtn");
    const searchInput = document.getElementById("topnavSearchInput");
    searchBtn?.addEventListener("click", () => {
      const opened = searchWrap.classList.toggle("open");
      if (opened) searchInput.focus();
    });
    searchInput?.addEventListener("input", (e) => {
      if (typeof onSearch === "function") onSearch(e.target.value);
    });
    searchInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && typeof onSearch !== "function" && searchInput.value.trim()) {
        window.location.href = `/admin/bookings?q=${encodeURIComponent(searchInput.value.trim())}`;
      }
    });

    // Dropdown toggles
    const notifBtn = document.getElementById("notifToggleBtn");
    const notifDrop = document.getElementById("notifDropdown");
    const profBtn = document.getElementById("profileMenuBtn");
    const profDrop = document.getElementById("profileDropdown");

    notifBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      profDrop?.classList.remove("open");
      notifDrop?.classList.toggle("open");
    });
    profBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      notifDrop?.classList.remove("open");
      profDrop?.classList.toggle("open");
    });
    document.addEventListener("click", () => {
      notifDrop?.classList.remove("open");
      profDrop?.classList.remove("open");
    });

    document.getElementById("sidebarLogoutBtn")?.addEventListener("click", logout);
    document.getElementById("dropLogoutBtn")?.addEventListener("click", logout);

    loadAdminChromeData();
  }

  async function loadAdminChromeData() {
    try {
      const [meRes, analyticsRes] = await Promise.all([
        apiFetch("/api/admin/me"),
        apiFetch("/api/admin/analytics?range=all"),
      ]);

      if (meRes.ok) {
        const me = await meRes.json();
        const name = me.name || "Administrator";
        const initials = name
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase() || "AD";

        ["topnavAvatar", "sidebarAvatar"].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.textContent = initials;
        });
        ["topnavAdminName", "sidebarAdminName", "dropAdminName"].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.textContent = name;
        });
        ["sidebarAdminEmail", "dropAdminEmail"].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.textContent = me.email || "";
        });
      }

      if (analyticsRes.ok) {
        const data = await analyticsRes.json();
        updateNotificationChrome(data.notifications);
      }
    } catch {
      // Redirect handled inside apiFetch if 401/403
    }
  }

  function updateNotificationChrome(notif) {
    if (!notif) return;
    const badge = document.getElementById("notifBadge");
    const listEl = document.getElementById("notifList");
    const unread = Number(notif.unreadCount || 0);

    if (badge) {
      badge.textContent = unread > 99 ? "99+" : String(unread);
      badge.classList.toggle("empty", unread === 0);
    }

    if (listEl) {
      const items = notif.items || [];
      if (!items.length && !notif.maintenanceCount) {
        listEl.innerHTML = `<div style="padding:10px 0; text-align:center;">All caught up! No pending booking alerts.</div>`;
        return;
      }
      const rows = items.map(
        (item) => `
          <a href="/admin/bookings" class="dropdown-item" style="background:rgba(3,11,50,0.45); border:1px solid var(--border-glass);">
            <div>
              <strong style="display:block; color:var(--text-white);">${escapeHtml(item.bookingRef)} · ${escapeHtml(item.customer)}</strong>
              <span style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(item.car)} · Pending review</span>
            </div>
            <span class="badge badge-warn">Pending</span>
          </a>
        `
      );
      if (notif.maintenanceCount > 0) {
        rows.push(`
          <a href="/admin/cars" class="dropdown-item" style="background:rgba(245,0,87,0.1); border:1px solid rgba(245,0,87,0.25);">
            <span><strong>${notif.maintenanceCount}</strong> vehicle(s) marked unavailable</span>
            <span class="badge badge-bad">Fleet</span>
          </a>
        `);
      }
      listEl.innerHTML = rows.join("");
    }
  }

  window.AdminCore = {
    escapeHtml,
    formatCurrency,
    getImageUrl,
    requireAuth,
    logout,
    apiFetch,
    showToast,
    openModal,
    closeModal,
    confirmAction,
    renderShell,
    updateNotificationChrome,
  };
})();
