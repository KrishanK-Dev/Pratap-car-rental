// public/admin/js/admin-auth.js
document.addEventListener("DOMContentLoaded", () => {
  const escapeHtml = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );

  // Admin Login
  const loginForm = document.getElementById("adminLoginForm");
  if (loginForm) {
    const emailInput = document.getElementById("email");
    const savedEmail = localStorage.getItem("adminEmail");
    if (savedEmail && emailInput) emailInput.value = savedEmail;

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = document.getElementById("adminAuthStatus");
      const btn = document.getElementById("adminLoginBtn");
      status.innerHTML = "";

      const email = emailInput.value.trim();
      const password = document.getElementById("password").value;

      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        status.innerHTML = `<div class="alert alert-error">Please enter a valid admin email.</div>`;
        return;
      }
      if (!password) {
        status.innerHTML = `<div class="alert alert-error">Please enter your password.</div>`;
        return;
      }

      btn.disabled = true;
      btn.textContent = "Signing in...";

      try {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (res.ok && data.token) {
          localStorage.setItem("adminToken", data.token);
          if (document.getElementById("rememberMe")?.checked) {
            localStorage.setItem("adminEmail", email);
          } else {
            localStorage.removeItem("adminEmail");
          }
          window.location.href = "/admin/dashboard";
        } else {
          status.innerHTML = `<div class="alert alert-error">${escapeHtml(data.msg || "Invalid admin credentials.")}</div>`;
        }
      } catch {
        status.innerHTML = `<div class="alert alert-error">Server error. Please try again.</div>`;
      } finally {
        btn.disabled = false;
        btn.textContent = "Sign In to Admin Portal";
      }
    });
  }

  // Admin Forgot Password
  const forgotForm = document.getElementById("adminForgotForm");
  if (forgotForm) {
    forgotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = document.getElementById("adminAuthStatus");
      const btn = document.getElementById("sendBtn");
      const email = document.getElementById("email").value.trim();
      status.innerHTML = "";

      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        status.innerHTML = `<div class="alert alert-error">Please enter a valid email address.</div>`;
        return;
      }

      btn.disabled = true;
      btn.textContent = "Sending...";

      try {
        const res = await fetch("/api/admin/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        status.innerHTML = `<div class="alert ${res.ok ? "alert-success" : "alert-error"}">${escapeHtml(data.msg || "Request processed.")}</div>`;
      } catch {
        status.innerHTML = `<div class="alert alert-error">Server error. Try again later.</div>`;
      } finally {
        btn.disabled = false;
        btn.textContent = "Send Reset Link";
      }
    });
  }

  // Admin Reset Password (passes token AND id required by backend controller!)
  const resetForm = document.getElementById("adminResetForm");
  if (resetForm) {
    resetForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = document.getElementById("adminAuthStatus");
      const btn = document.getElementById("resetBtn");
      const params = new URLSearchParams(window.location.search);
      const token = params.get("token");
      const id = params.get("id");
      const password = document.getElementById("password").value;
      status.innerHTML = "";

      if (!token || !id) {
        status.innerHTML = `<div class="alert alert-error">Reset link is missing token or account ID.</div>`;
        return;
      }
      if (password.length < 6) {
        status.innerHTML = `<div class="alert alert-error">Password must be at least 6 characters.</div>`;
        return;
      }

      btn.disabled = true;
      btn.textContent = "Updating...";

      try {
        const res = await fetch("/api/admin/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, id, password }),
        });
        const data = await res.json();
        status.innerHTML = `<div class="alert ${res.ok ? "alert-success" : "alert-error"}">${escapeHtml(data.msg || "Unable to reset password.")}</div>`;
        if (res.ok) {
          setTimeout(() => {
            window.location.href = "/admin/login";
          }, 1500);
        }
      } catch {
        status.innerHTML = `<div class="alert alert-error">Server error. Try again later.</div>`;
      } finally {
        btn.disabled = false;
        btn.textContent = "Reset Password";
      }
    });
  }
});
