// public/js/site.js
// Shared Design System Runtime: Header, Footer, Auth State, Booking Modal, Toasts, Helpers

(function () {
  const ICONS = {
    logo: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`,
    menu: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    close: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    seats: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>`,
    gear: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    fuel: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="3" y1="22" x2="15" y2="22"/><line x1="4" y1="9" x2="14" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/></svg>`,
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
    const num = Number(amount || 0);
    return "₹" + num.toLocaleString("en-IN");
  }

  function getCarImageUrl(path) {
    if (!path) return "/images/car-1.jpg";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return "/" + path.replace(/^\/+/, "");
  }

  function getTodayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDaysISO(isoDate, days) {
    const base = isoDate ? new Date(isoDate + "T00:00:00Z") : new Date();
    base.setUTCDate(base.getUTCDate() + days);
    return base.toISOString().slice(0, 10);
  }

  function calcDays(startStr, endStr) {
    if (!startStr || !endStr) return 1;
    const start = new Date(startStr + "T00:00:00Z");
    const end = new Date(endStr + "T00:00:00Z");
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0;
    return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
  }

  // Toast Container
  function ensureToastContainer() {
    let container = document.getElementById("siteToastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "siteToastContainer";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = "info", duration = 4000) {
    const container = ensureToastContainer();
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, duration);
  }

  // Auth State
  let currentUser = null;
  function getStoredUser() {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function syncAuthState() {
    const token = localStorage.getItem("token");
    if (!token) {
      currentUser = null;
      return null;
    }
    currentUser = getStoredUser();
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: "Bearer " + token },
      });
      if (res.ok) {
        currentUser = await res.json();
        localStorage.setItem("user", JSON.stringify(currentUser));
      } else if (res.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        currentUser = null;
      }
    } catch {
      // Keep cached user if offline momentarily
    }
    return currentUser;
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    currentUser = null;
    showToast("You have been signed out.", "info");
    renderHeader();
    if (window.location.pathname.endsWith("/my-bookings.html")) {
      window.location.href = "/index.html";
    }
  }

  function getActiveRoute() {
    const path = window.location.pathname.split("/").pop() || "index.html";
    return path;
  }

  function renderHeader() {
    const headerEl = document.getElementById("siteHeader");
    if (!headerEl) return;

    const active = getActiveRoute();
    const token = localStorage.getItem("token");
    const user = currentUser || getStoredUser();
    const firstName = user?.name ? String(user.name).split(" ")[0] : "Account";

    const navItems = [
      { href: "/index.html", label: "Home" },
      { href: "/car.html", label: "Our Cars" },
      { href: "/services.html", label: "Services" },
      { href: "/pricing.html", label: "Pricing" },
      { href: "/about.html", label: "About Us" },
      { href: "/contact.html", label: "Contact" },
    ];

    const isActive = (href) => {
      const page = href.split("/").pop();
      if (active === "" && page === "index.html") return true;
      if (active === "car-single.html" && page === "car.html") return true;
      return active === page;
    };

    headerEl.className = "site-header";
    headerEl.innerHTML = `
      <div class="container nav-inner">
        <a href="/index.html" class="brand-logo" aria-label="Pratap Car Rental Home">
          <span class="brand-mark">${ICONS.logo}</span>
          <span class="brand-wordmark">PRATAP <span>CAR RENTAL</span></span>
        </a>

        <ul class="nav-links" aria-label="Primary Navigation">
          ${navItems
            .map(
              (item) =>
                `<li><a href="${item.href}" class="${isActive(item.href) ? "active" : ""}">${item.label}</a></li>`
            )
            .join("")}
        </ul>

        <div class="nav-actions">
          ${
            token
              ? `
                <a href="/my-bookings.html" class="nav-user-pill ${active === "my-bookings.html" ? "active" : ""}">
                  <span>My Bookings (${escapeHtml(firstName)})</span>
                </a>
                <button type="button" class="btn btn-outline-light btn-sm" data-action="logout">Logout</button>
              `
              : `
                <a href="/login.html" class="btn btn-outline-light btn-sm">Sign In</a>
              `
          }
          <a href="/car.html" class="btn btn-gold btn-sm">Book Now</a>
        </div>

        <button type="button" class="mobile-toggle" id="mobileMenuBtn" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="mobileDrawer">
          ${ICONS.menu}
        </button>
      </div>
    `;

    let drawer = document.getElementById("mobileDrawer");
    if (!drawer) {
      drawer = document.createElement("div");
      drawer.id = "mobileDrawer";
      drawer.className = "mobile-drawer";
      drawer.setAttribute("aria-hidden", "true");
      document.body.appendChild(drawer);
    }

    drawer.innerHTML = `
      ${navItems
        .map(
          (item) =>
            `<a href="${item.href}" class="${isActive(item.href) ? "active" : ""}">${item.label}</a>`
        )
        .join("")}
      <div class="mobile-drawer-divider"></div>
      ${
        token
          ? `
            <a href="/my-bookings.html" class="${active === "my-bookings.html" ? "active" : ""}">My Bookings (${escapeHtml(firstName)})</a>
            <button type="button" class="mobile-nav-btn" data-action="logout">Logout</button>
          `
          : `
            <a href="/login.html" class="${active === "login.html" ? "active" : ""}">Sign In</a>
            <a href="/signup.html" class="${active === "signup.html" ? "active" : ""}">Create Account</a>
          `
      }
      <div class="mobile-drawer-divider"></div>
      <a href="/car.html" class="btn btn-gold btn-block">Explore &amp; Book Now</a>
    `;

    const menuBtn = document.getElementById("mobileMenuBtn");
    menuBtn?.addEventListener("click", () => {
      const open = drawer.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
      drawer.setAttribute("aria-hidden", String(!open));
      menuBtn.innerHTML = open ? ICONS.close : ICONS.menu;
    });

    headerEl.querySelectorAll('[data-action="logout"]').forEach((btn) =>
      btn.addEventListener("click", logout)
    );
    drawer.querySelectorAll('[data-action="logout"]').forEach((btn) =>
      btn.addEventListener("click", logout)
    );
  }

  function renderFooter() {
    const footerEl = document.getElementById("siteFooter");
    if (!footerEl) return;

    const year = new Date().getFullYear();
    footerEl.className = "site-footer";
    footerEl.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div class="footer-col">
            <a href="/index.html" class="brand-logo" style="margin-bottom:14px;">
              <span class="brand-mark">${ICONS.logo}</span>
              <span class="brand-wordmark">PRATAP <span>CAR RENTAL</span></span>
            </a>
            <p style="font-size:14px; color:#94A3B8; max-width:300px; margin:0;">
              Trusted self-drive and chauffeur-driven vehicle rentals with transparent daily pricing, verified maintenance standards, and seamless online reservations.
            </p>
          </div>

          <div class="footer-col">
            <h3>Explore</h3>
            <ul class="footer-links">
              <li><a href="/index.html">Home</a></li>
              <li><a href="/car.html">Our Fleet</a></li>
              <li><a href="/pricing.html">Pricing &amp; Plans</a></li>
              <li><a href="/about.html">About Us</a></li>
              <li><a href="/contact.html">Contact Support</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>Services</h3>
            <ul class="footer-links">
              <li><a href="/services.html#airport">Airport Transfers</a></li>
              <li><a href="/services.html#corporate">Corporate Travel</a></li>
              <li><a href="/services.html#wedding">Wedding &amp; Events</a></li>
              <li><a href="/services.html#outstation">City &amp; Outstation</a></li>
              <li><a href="/my-bookings.html">Manage Reservation</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>Contact &amp; Hours</h3>
            <ul class="footer-links">
              <li><a href="/contact.html">Submit an Online Inquiry</a></li>
              <li><span style="color:#94A3B8;">Daily Support: 07:00 AM – 10:00 PM IST</span></li>
              <li><span style="color:#94A3B8;">Reservations: Instant Online Request</span></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>&copy; ${year} Pratap Car Rental. All rights reserved.</span>
          <div class="footer-bottom-links" style="flex-wrap:wrap; align-items:center;">
            <a href="#" data-policy="privacy">Privacy Policy</a>
            <a href="#" data-policy="terms">Rental Terms</a>
            <a href="/admin/login" aria-label="Admin Login" style="display:inline-flex; align-items:center; gap:6px; color:#C9A45C; font-weight:500;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><rect x="9.5" y="11" width="5" height="4" rx="1"/><path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11"/></svg>
              <span>Admin Login</span>
            </a>
          </div>
        </div>
      </div>
    `;

    footerEl.querySelectorAll("[data-policy]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const type = e.currentTarget.dataset.policy;
        if (type === "privacy") {
          openInfoModal(
            "Privacy Policy",
            `<p>Pratap Car Rental collects only the contact details needed to process your reservation, manage account access, and respond to customer support inquiries.</p>
             <p>Account passwords are encrypted with bcrypt, and booking contact records are strictly used for trip coordination and confirmation updates.</p>`
          );
        } else {
          openInfoModal(
            "Rental Terms & Cancellation",
            `<p><strong>Reservation Confirmation:</strong> Online bookings are created in <em>Pending</em> status and verified against fleet availability. Payment is arranged upon confirmation with no upfront online card charge.</p>
             <p><strong>Driver Requirements:</strong> A valid government-issued driving licence and photo ID are required at vehicle handover.</p>
             <p><strong>Cancellations:</strong> Pending bookings may be cancelled anytime from your My Bookings page or by contacting support.</p>`
          );
        }
      });
    });
  }

  // Reusable Info Modal
  function ensureModalRoot() {
    let modal = document.getElementById("siteModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "siteModal";
      modal.className = "modal-backdrop";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.innerHTML = `
        <div class="modal-dialog">
          <div class="modal-head">
            <h2 id="siteModalTitle">Modal</h2>
            <button type="button" class="modal-close" id="siteModalClose" aria-label="Close modal">
              ${ICONS.close}
            </button>
          </div>
          <div class="modal-body" id="siteModalBody"></div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
      document.getElementById("siteModalClose").addEventListener("click", closeModal);
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("open")) {
          closeModal();
        }
      });
    }
    return modal;
  }

  function closeModal() {
    const modal = document.getElementById("siteModal");
    if (modal) {
      modal.classList.remove("open");
      document.body.style.overflow = "";
    }
  }

  function openInfoModal(title, htmlContent) {
    const modal = ensureModalRoot();
    document.getElementById("siteModalTitle").textContent = title;
    document.getElementById("siteModalBody").innerHTML = `
      <div style="color:var(--text-secondary); font-size:14.5px; line-height:1.7;">${htmlContent}</div>
      <div style="margin-top:20px; text-align:right;">
        <button type="button" class="btn btn-primary btn-sm" id="infoModalOk">Close</button>
      </div>
    `;
    document.getElementById("infoModalOk").addEventListener("click", closeModal);
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  // Interactive Booking Modal
  async function openBookingModal(carOrId, prefill = {}) {
    const modal = ensureModalRoot();
    document.getElementById("siteModalTitle").textContent = "Complete Your Reservation";
    document.getElementById("siteModalBody").innerHTML = `<p style="color:var(--text-muted);">Loading vehicle details...</p>`;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";

    let car = typeof carOrId === "object" && carOrId ? carOrId : null;
    if (!car && carOrId) {
      try {
        const res = await fetch(`/api/cars/${encodeURIComponent(carOrId)}`);
        if (res.ok) car = await res.json();
      } catch {
        // handled below
      }
    }

    if (!car) {
      document.getElementById("siteModalBody").innerHTML = `
        <div class="alert alert-error">Could not load vehicle information. Please try again.</div>
      `;
      return;
    }

    const user = currentUser || getStoredUser();
    const today = getTodayISO();
    const defaultStart = prefill.startDate && prefill.startDate >= today ? prefill.startDate : today;
    const defaultEnd =
      prefill.endDate && prefill.endDate >= defaultStart ? prefill.endDate : addDaysISO(defaultStart, 2);

    const bodyEl = document.getElementById("siteModalBody");
    bodyEl.innerHTML = `
      <div style="display:flex; gap:14px; align-items:center; padding:14px; background:var(--bg); border:1px solid var(--border); border-radius:var(--radius-md); margin-bottom:18px;">
        <img src="${escapeHtml(getCarImageUrl(car.image))}" alt="${escapeHtml(car.name)}" style="width:96px; height:64px; object-fit:cover; border-radius:var(--radius-sm); flex-shrink:0;" />
        <div style="min-width:0; flex:1;">
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted);">${escapeHtml(car.brand)} · ${escapeHtml(car.category || "Luxury")}</div>
          <div style="font-family:var(--font-display); font-size:17px; font-weight:700; color:var(--navy);">${escapeHtml(car.name)}</div>
          <div style="font-size:13px; color:var(--text-secondary);">${car.seats || 4} Seats · ${escapeHtml(car.transmission || "Automatic")} · ${escapeHtml(car.fuelType || "Petrol")}</div>
        </div>
        <div style="text-align:right; flex-shrink:0;">
          <div style="font-family:var(--font-display); font-weight:700; font-size:18px; color:var(--navy);">${formatCurrency(car.pricePerDay)}</div>
          <div style="font-size:12px; color:var(--text-muted);">per day</div>
        </div>
      </div>

      <div id="bookingModalStatus"></div>

      <form id="bookingModalForm" novalidate>
        <div class="grid-2" style="gap:14px; margin-bottom:14px;">
          <div class="field">
            <label for="bmPickupLocation">Pick-up Location</label>
            <input type="text" id="bmPickupLocation" class="input" value="${escapeHtml(prefill.pickupLocation || "Main Showroom")}" required />
          </div>
          <div class="field">
            <label for="bmDropoffLocation">Drop-off Location</label>
            <input type="text" id="bmDropoffLocation" class="input" value="${escapeHtml(prefill.dropoffLocation || prefill.pickupLocation || "Main Showroom")}" required />
          </div>
        </div>

        <div class="grid-2" style="gap:14px; margin-bottom:14px;">
          <div class="field">
            <label for="bmStartDate">Pick-up Date</label>
            <input type="date" id="bmStartDate" class="input" min="${today}" value="${escapeHtml(defaultStart)}" required />
          </div>
          <div class="field">
            <label for="bmEndDate">Return Date</label>
            <input type="date" id="bmEndDate" class="input" min="${escapeHtml(defaultStart)}" value="${escapeHtml(defaultEnd)}" required />
          </div>
        </div>

        <div class="grid-2" style="gap:14px; margin-bottom:14px;">
          <div class="field">
            <label for="bmPickupTime">Pick-up Time</label>
            <select id="bmPickupTime" class="select">
              <option value="08:00">08:00 AM</option>
              <option value="10:00" selected>10:00 AM</option>
              <option value="12:00">12:00 PM</option>
              <option value="14:00">02:00 PM</option>
              <option value="16:00">04:00 PM</option>
              <option value="18:00">06:00 PM</option>
              <option value="20:00">08:00 PM</option>
            </select>
          </div>
          <div class="field">
            <label for="bmReturnTime">Return Time</label>
            <select id="bmReturnTime" class="select">
              <option value="08:00">08:00 AM</option>
              <option value="10:00" selected>10:00 AM</option>
              <option value="12:00">12:00 PM</option>
              <option value="14:00">02:00 PM</option>
              <option value="16:00">04:00 PM</option>
              <option value="18:00">06:00 PM</option>
              <option value="20:00">08:00 PM</option>
            </select>
          </div>
        </div>

        <div id="bmSummaryBox" style="padding:14px; background:var(--bg); border:1px solid var(--border); border-radius:var(--radius-md); margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:14px; margin-bottom:6px;">
            <span style="color:var(--text-secondary);">Rental Duration</span>
            <strong id="bmDaysText">—</strong>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:15px;">
            <span style="color:var(--navy); font-weight:600;">Estimated Total</span>
            <strong id="bmTotalText" style="font-size:18px; color:var(--navy);">—</strong>
          </div>
          <div id="bmAvailabilityNote" style="margin-top:8px; font-size:13px;"></div>
        </div>

        <div class="field" style="margin-bottom:12px;">
          <label for="bmName">Full Name</label>
          <input type="text" id="bmName" class="input" placeholder="Enter your full name" value="${escapeHtml(user?.name || "")}" required />
        </div>

        <div class="grid-2" style="gap:14px; margin-bottom:16px;">
          <div class="field">
            <label for="bmEmail">Email Address</label>
            <input type="email" id="bmEmail" class="input" placeholder="name@example.com" value="${escapeHtml(user?.email || "")}" required />
          </div>
          <div class="field">
            <label for="bmPhone">Phone Number</label>
            <input type="tel" id="bmPhone" class="input" placeholder="+91 98765 43210" required />
          </div>
        </div>

        <p style="font-size:12.5px; color:var(--text-muted); margin:0 0 16px;">
          Payment policy: <strong>Pay on Confirmation</strong>. No online card charge is taken during reservation submission.
        </p>

        <button type="submit" class="btn btn-gold btn-lg btn-block" id="bmSubmitBtn">
          Submit Booking Request
        </button>
      </form>
    `;

    if (prefill.pickupTime) document.getElementById("bmPickupTime").value = prefill.pickupTime;
    if (prefill.returnTime) document.getElementById("bmReturnTime").value = prefill.returnTime;

    const startInput = document.getElementById("bmStartDate");
    const endInput = document.getElementById("bmEndDate");
    const daysText = document.getElementById("bmDaysText");
    const totalText = document.getElementById("bmTotalText");
    const availNote = document.getElementById("bmAvailabilityNote");
    const statusBox = document.getElementById("bookingModalStatus");
    const submitBtn = document.getElementById("bmSubmitBtn");

    async function refreshAvailability() {
      const s = startInput.value;
      const e = endInput.value;
      if (s) endInput.min = s;

      const d = calcDays(s, e);
      if (!d) {
        daysText.textContent = "Invalid range";
        totalText.textContent = "—";
        availNote.innerHTML = `<span style="color:var(--danger);">Return date must be on or after pick-up date.</span>`;
        submitBtn.disabled = true;
        return;
      }

      daysText.textContent = `${d} ${d === 1 ? "day" : "days"} × ${formatCurrency(car.pricePerDay)}`;
      totalText.textContent = formatCurrency(d * Number(car.pricePerDay || 0));
      availNote.innerHTML = `<span style="color:var(--text-muted);">Checking real-time fleet availability...</span>`;

      try {
        const res = await fetch(
          `/api/cars/${encodeURIComponent(car._id)}/availability?startDate=${encodeURIComponent(s)}&endDate=${encodeURIComponent(e)}`
        );
        const data = await res.json();
        if (!res.ok) {
          availNote.innerHTML = `<span style="color:var(--danger);">${escapeHtml(data.msg || "Invalid date range")}</span>`;
          submitBtn.disabled = true;
          return;
        }
        daysText.textContent = `${data.days} ${data.days === 1 ? "day" : "days"} × ${formatCurrency(data.pricePerDay)}`;
        totalText.textContent = formatCurrency(data.estimatedTotal);
        if (data.available) {
          availNote.innerHTML = `<span style="color:var(--success); font-weight:600;">Available for your selected dates</span>`;
          submitBtn.disabled = false;
        } else {
          availNote.innerHTML = `<span style="color:var(--danger); font-weight:600;">${escapeHtml(data.reason || "Unavailable for these dates")}</span>`;
          submitBtn.disabled = true;
        }
      } catch {
        availNote.innerHTML = `<span style="color:var(--warning);">Unable to verify live availability right now.</span>`;
        submitBtn.disabled = false;
      }
    }

    startInput.addEventListener("change", refreshAvailability);
    endInput.addEventListener("change", refreshAvailability);
    refreshAvailability();

    document.getElementById("bookingModalForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      statusBox.innerHTML = "";

      const payload = {
        carId: car._id,
        pickupLocation: document.getElementById("bmPickupLocation").value.trim(),
        dropoffLocation: document.getElementById("bmDropoffLocation").value.trim(),
        startDate: startInput.value,
        endDate: endInput.value,
        pickupTime: document.getElementById("bmPickupTime").value,
        returnTime: document.getElementById("bmReturnTime").value,
        name: document.getElementById("bmName").value.trim(),
        email: document.getElementById("bmEmail").value.trim(),
        phone: document.getElementById("bmPhone").value.trim(),
      };

      if (!payload.name || payload.name.length < 2) {
        statusBox.innerHTML = `<div class="alert alert-error">Please enter your full name.</div>`;
        return;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email)) {
        statusBox.innerHTML = `<div class="alert alert-error">Please enter a valid email address.</div>`;
        return;
      }
      if (!/^[+\d\s()-]{7,20}$/.test(payload.phone)) {
        statusBox.innerHTML = `<div class="alert alert-error">Please enter a valid phone number.</div>`;
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting Reservation...";

      try {
        const headers = { "Content-Type": "application/json" };
        const token = localStorage.getItem("token");
        if (token) headers.Authorization = "Bearer " + token;

        const res = await fetch("/api/bookings", {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (!res.ok) {
          statusBox.innerHTML = `<div class="alert alert-error">${escapeHtml(data.msg || "Could not complete booking.")}</div>`;
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit Booking Request";
          return;
        }

        showToast(`Booking ${data.bookingRef || ""} submitted!`, "success");
        bodyEl.innerHTML = `
          <div style="text-align:center; padding:8px 0 12px;">
            <span class="pill pill-available" style="margin-bottom:14px;">Reservation Received · ${escapeHtml(data.status)}</span>
            <h3 style="font-size:22px; color:var(--navy); margin-bottom:6px;">Booking Reference: ${escapeHtml(data.bookingRef || data._id)}</h3>
            <p style="color:var(--text-secondary); margin:0 0 20px; font-size:14.5px;">
              We have recorded your reservation for <strong>${escapeHtml(car.name)}</strong>. Payment status: <strong>${escapeHtml(data.paymentStatus || "Pay on Confirmation")}</strong>.
            </p>
            <div style="text-align:left; background:var(--bg); border:1px solid var(--border); border-radius:var(--radius-md); padding:16px; margin-bottom:20px; font-size:14px;">
              <div style="display:flex; justify-content:space-between; margin-bottom:8px;"><span>Customer</span><strong>${escapeHtml(data.name)}</strong></div>
              <div style="display:flex; justify-content:space-between; margin-bottom:8px;"><span>Dates</span><strong>${escapeHtml(payload.startDate)} → ${escapeHtml(payload.endDate)} (${data.days || 1} days)</strong></div>
              <div style="display:flex; justify-content:space-between; margin-bottom:8px;"><span>Pick-up / Drop-off</span><strong>${escapeHtml(payload.pickupLocation)} → ${escapeHtml(payload.dropoffLocation)}</strong></div>
              <div style="display:flex; justify-content:space-between;"><span>Calculated Total</span><strong style="color:var(--navy); font-size:16px;">${formatCurrency(data.totalPrice)}</strong></div>
            </div>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
              ${localStorage.getItem("token") ? `<a href="/my-bookings.html" class="btn btn-primary">View My Bookings</a>` : ""}
              <button type="button" class="btn btn-gold" id="bmDoneBtn">Done</button>
            </div>
          </div>
        `;
        document.getElementById("bmDoneBtn").addEventListener("click", closeModal);
      } catch (err) {
        console.error("Booking error:", err);
        statusBox.innerHTML = `<div class="alert alert-error">Network error while submitting booking. Please try again.</div>`;
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Booking Request";
      }
    });
  }

  // Shared Car Card Template
  function renderCarCard(car, { lazy = true } = {}) {
    const isAvail = car.availableForDates !== undefined ? car.availableForDates : car.isAvailable !== false;
    const statusPill = isAvail
      ? `<span class="pill pill-available">Available</span>`
      : `<span class="pill pill-unavailable">Unavailable</span>`;

    return `
      <article class="car-card">
        <a href="/car-single.html?id=${encodeURIComponent(car._id)}" class="car-card-media">
          <img src="${escapeHtml(getCarImageUrl(car.image))}" alt="${escapeHtml(car.brand)} ${escapeHtml(car.name)}" ${lazy ? 'loading="lazy"' : ""} decoding="async" />
          <div class="car-badge-row">
            <span class="pill pill-navy">${escapeHtml(car.category || "Luxury")}</span>
            ${statusPill}
          </div>
        </a>
        <div class="car-card-body">
          <div class="car-card-top">
            <div>
              <div class="car-brand">${escapeHtml(car.brand)}</div>
              <h3 class="car-title"><a href="/car-single.html?id=${encodeURIComponent(car._id)}">${escapeHtml(car.name)}</a></h3>
            </div>
            <div class="car-price">
              <div class="car-price-amount">${formatCurrency(car.pricePerDay)}</div>
              <span class="car-price-unit">per day</span>
            </div>
          </div>

          <div class="car-specs">
            <div class="car-spec-item" title="Seats">${ICONS.seats}<span>${car.seats || 4} Seats</span></div>
            <div class="car-spec-item" title="Transmission">${ICONS.gear}<span>${escapeHtml(car.transmission || "Automatic")}</span></div>
            <div class="car-spec-item" title="Fuel">${ICONS.fuel}<span>${escapeHtml(car.fuelType || "Petrol")}</span></div>
          </div>

          <div class="car-card-actions">
            <a href="/car-single.html?id=${encodeURIComponent(car._id)}" class="btn btn-outline btn-sm">View Details</a>
            <button type="button" class="btn btn-gold btn-sm book-car-btn" data-car-id="${escapeHtml(car._id)}" ${!isAvail ? "disabled" : ""}>
              ${isAvail ? "Book Now" : "Booked"}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderSkeletonCards(container, count = 6) {
    if (!container) return;
    container.innerHTML = Array.from({ length: count })
      .map(
        () => `
      <div class="car-card" aria-hidden="true">
        <div class="skeleton" style="aspect-ratio:16/10; width:100%; border-radius:0;"></div>
        <div class="car-card-body">
          <div class="skeleton" style="height:14px; width:40%; margin-bottom:10px;"></div>
          <div class="skeleton" style="height:22px; width:75%; margin-bottom:18px;"></div>
          <div class="skeleton" style="height:36px; width:100%; margin-bottom:16px;"></div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="skeleton" style="height:38px;"></div>
            <div class="skeleton" style="height:38px;"></div>
          </div>
        </div>
      </div>`
      )
      .join("");
  }

  document.addEventListener("DOMContentLoaded", async () => {
    renderHeader();
    renderFooter();
    await syncAuthState();
    renderHeader();
  });

  window.PCR = {
    escapeHtml,
    formatCurrency,
    getCarImageUrl,
    getTodayISO,
    addDaysISO,
    calcDays,
    showToast,
    openInfoModal,
    openBookingModal,
    closeModal,
    renderCarCard,
    renderSkeletonCards,
    syncAuthState,
    getStoredUser,
    logout,
  };
})();
