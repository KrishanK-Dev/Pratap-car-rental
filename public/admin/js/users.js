// public/admin/js/users.js
document.addEventListener("DOMContentLoaded", () => {
  const { apiFetch, requireAuth, renderShell, escapeHtml } = window.AdminCore;
  if (!requireAuth()) return;

  const body = document.getElementById("userTableBody");
  const searchInput = document.getElementById("userSearch");
  const roleFilter = document.getElementById("userRoleFilter");
  const countEl = document.getElementById("userCountBadge");

  renderShell("users", {
    onSearch: (q) => {
      if (searchInput) searchInput.value = q;
      renderUsers();
    },
  });

  let allUsers = [];

  async function loadUsers() {
    body.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:24px; color:var(--text-muted);">Loading accounts...</td></tr>`;
    try {
      const res = await apiFetch("/api/admin/users");
      const users = await res.json();
      allUsers = Array.isArray(users) ? users : [];
      renderUsers();
    } catch (err) {
      console.error(err);
      body.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:24px; color:var(--danger);">Failed to load users</td></tr>`;
    }
  }

  function renderUsers() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const role = roleFilter?.value || "all";

    const filtered = allUsers.filter((u) => {
      const textOk =
        !q ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q);
      const roleOk = role === "all" || (u.role || "user") === role;
      return textOk && roleOk;
    });

    if (countEl) countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "account" : "accounts"}`;

    if (!filtered.length) {
      body.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:24px; color:var(--text-muted);">No matching accounts found.</td></tr>`;
      return;
    }

    body.innerHTML = filtered
      .map((u) => {
        const isAdmin = u.role === "admin";
        return `
          <tr>
            <td><strong>${escapeHtml(u.name || "—")}</strong></td>
            <td>${escapeHtml(u.email)}</td>
            <td><span class="badge ${isAdmin ? "badge-cyan" : "badge-ok"}">${escapeHtml(u.role || "user")}</span></td>
            <td>${u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}</td>
          </tr>
        `;
      })
      .join("");
  }

  searchInput?.addEventListener("input", renderUsers);
  roleFilter?.addEventListener("change", renderUsers);
  loadUsers();
});
