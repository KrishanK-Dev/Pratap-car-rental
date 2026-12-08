// public/admin/js/settings.js
document.addEventListener("DOMContentLoaded", async () => {
  const { apiFetch, requireAuth, renderShell, escapeHtml, showToast } = window.AdminCore;
  if (!requireAuth()) return;
  renderShell("settings");

  const profileBox = document.getElementById("adminProfileInfo");
  const healthBox = document.getElementById("systemHealthInfo");
  const resetTrigger = document.getElementById("sendAdminResetBtn");
  const resetStatus = document.getElementById("adminResetTriggerStatus");

  let adminEmail = "";

  try {
    const [meRes, healthRes] = await Promise.all([
      apiFetch("/api/admin/me"),
      fetch("/api/health"),
    ]);

    if (meRes.ok) {
      const me = await meRes.json();
      adminEmail = me.email;
      profileBox.innerHTML = `
        <div style="display:grid; gap:10px; font-size:14px;">
          <div><span style="color:var(--text-muted);">Name:</span> <strong>${escapeHtml(me.name)}</strong></div>
          <div><span style="color:var(--text-muted);">Email:</span> <strong>${escapeHtml(me.email)}</strong></div>
          <div><span style="color:var(--text-muted);">Role:</span> <span class="badge badge-cyan">${escapeHtml(me.role)}</span></div>
        </div>
      `;
    }

    const h = await healthRes.json();
    healthBox.innerHTML = `
      <div style="display:grid; gap:10px; font-size:14px;">
        <div><span style="color:var(--text-muted);">API Server:</span> <span class="badge ${h.status === "ok" ? "badge-ok" : "badge-bad"}">${escapeHtml(h.status)}</span></div>
        <div><span style="color:var(--text-muted);">MongoDB:</span> <span class="badge ${h.db === "connected" ? "badge-ok" : "badge-bad"}">${escapeHtml(h.db)}</span></div>
        <div><span style="color:var(--text-muted);">Uptime:</span> <strong>${h.uptime ?? 0}s</strong></div>
      </div>
    `;
  } catch (err) {
    console.error("Settings load error:", err);
  }

  resetTrigger?.addEventListener("click", async () => {
    if (!adminEmail) return;
    resetTrigger.disabled = true;
    resetTrigger.textContent = "Sending Reset Email...";
    try {
      const res = await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: adminEmail }),
      });
      const data = await res.json();
      resetStatus.innerHTML = `<div class="alert ${res.ok ? "alert-success" : "alert-error"}">${escapeHtml(data.msg || "Request sent.")}</div>`;
      if (res.ok) showToast("Password reset link requested", "success");
    } catch {
      resetStatus.innerHTML = `<div class="alert alert-error">Failed to request password reset.</div>`;
    } finally {
      resetTrigger.disabled = false;
      resetTrigger.textContent = "Send Password Reset Email";
    }
  });
});
