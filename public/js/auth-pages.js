// public/js/auth-pages.js
document.addEventListener("DOMContentLoaded", () => {
  const { escapeHtml, showToast } = window.PCR;

  // Password visibility toggles
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.togglePassword;
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
      btn.textContent = isPassword ? "Hide" : "Show";
    });
  });

  // Login Form
  const loginForm = document.getElementById("loginForm");
  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("authStatus");
    const btn = document.getElementById("loginSubmitBtn");
    status.innerHTML = "";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      status.innerHTML = `<div class="alert alert-error">Please enter a valid email address.</div>`;
      return;
    }
    if (!password) {
      status.innerHTML = `<div class="alert alert-error">Please enter your password.</div>`;
      return;
    }

    btn.disabled = true;
    btn.textContent = "Signing in...";

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (res.ok && data.token) {
        localStorage.setItem("token", data.token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
        showToast("Signed in successfully", "success");
        const nextUrl = new URLSearchParams(window.location.search).get("next") || "/index.html";
        window.location.href = nextUrl.startsWith("/") ? nextUrl : "/index.html";
      } else {
        status.innerHTML = `<div class="alert alert-error">${escapeHtml(data.msg || "Invalid email or password.")}</div>`;
      }
    } catch {
      status.innerHTML = `<div class="alert alert-error">Unable to connect to the server. Please try again.</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Sign In";
    }
  });

  // Signup Form
  const signupForm = document.getElementById("signupForm");
  signupForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("authStatus");
    const btn = document.getElementById("signupSubmitBtn");
    status.innerHTML = "";

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (name.length < 2) {
      status.innerHTML = `<div class="alert alert-error">Full name must be at least 2 characters.</div>`;
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      status.innerHTML = `<div class="alert alert-error">Please enter a valid email address.</div>`;
      return;
    }
    if (password.length < 6) {
      status.innerHTML = `<div class="alert alert-error">Password must be at least 6 characters.</div>`;
      return;
    }

    btn.disabled = true;
    btn.textContent = "Creating Account...";

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (res.ok) {
        status.innerHTML = `<div class="alert alert-success">Account created! Redirecting to sign in...</div>`;
        showToast("Account created successfully", "success");
        setTimeout(() => {
          window.location.href = "/login.html";
        }, 1200);
      } else {
        status.innerHTML = `<div class="alert alert-error">${escapeHtml(data.msg || "Could not create account.")}</div>`;
      }
    } catch {
      status.innerHTML = `<div class="alert alert-error">Server error. Please try again later.</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Create Account";
    }
  });

  // Forgot Password Form
  const forgotForm = document.getElementById("forgotForm");
  forgotForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("authStatus");
    const btn = document.getElementById("forgotSubmitBtn");
    status.innerHTML = "";

    const email = document.getElementById("email").value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      status.innerHTML = `<div class="alert alert-error">Please enter a valid email address.</div>`;
      return;
    }

    btn.disabled = true;
    btn.textContent = "Sending Reset Link...";

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      status.innerHTML = `<div class="alert ${res.ok ? "alert-success" : "alert-error"}">${escapeHtml(data.msg || "Unable to send reset link.")}</div>`;
    } catch {
      status.innerHTML = `<div class="alert alert-error">Server error. Please try again later.</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Send Reset Link";
    }
  });

  // Reset Password Form
  const resetForm = document.getElementById("resetForm");
  resetForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("authStatus");
    const btn = document.getElementById("resetSubmitBtn");
    status.innerHTML = "";

    const token = new URLSearchParams(window.location.search).get("token");
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword")?.value;

    if (!token) {
      status.innerHTML = `<div class="alert alert-error">Invalid or missing password reset token.</div>`;
      return;
    }
    if (password.length < 6) {
      status.innerHTML = `<div class="alert alert-error">Password must be at least 6 characters.</div>`;
      return;
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      status.innerHTML = `<div class="alert alert-error">Passwords do not match.</div>`;
      return;
    }

    btn.disabled = true;
    btn.textContent = "Updating Password...";

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();

      if (res.ok) {
        status.innerHTML = `<div class="alert alert-success">${escapeHtml(data.msg || "Password updated!")}</div>`;
        setTimeout(() => {
          window.location.href = "/login.html";
        }, 1500);
      } else {
        status.innerHTML = `<div class="alert alert-error">${escapeHtml(data.msg || "Invalid or expired reset link.")}</div>`;
      }
    } catch {
      status.innerHTML = `<div class="alert alert-error">Server error. Please try again later.</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Reset Password";
    }
  });
});
