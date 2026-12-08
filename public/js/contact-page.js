// public/js/contact-page.js
document.addEventListener("DOMContentLoaded", () => {
  const { showToast, escapeHtml } = window.PCR;
  const form = document.getElementById("contactForm");
  const statusEl = document.getElementById("contactStatus");
  const submitBtn = document.getElementById("contactSubmitBtn");

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (statusEl) statusEl.innerHTML = "";

    const name = document.getElementById("cName").value.trim();
    const email = document.getElementById("cEmail").value.trim();
    const subject = document.getElementById("cSubject").value.trim();
    const message = document.getElementById("cMessage").value.trim();

    if (name.length < 2) {
      statusEl.innerHTML = `<div class="alert alert-error">Please enter your full name.</div>`;
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      statusEl.innerHTML = `<div class="alert alert-error">Please enter a valid email address.</div>`;
      return;
    }
    if (message.length < 5) {
      statusEl.innerHTML = `<div class="alert alert-error">Please enter a message of at least 5 characters.</div>`;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending Message...";

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();

      if (res.ok) {
        statusEl.innerHTML = `<div class="alert alert-success">${escapeHtml(data.msg || "Message sent successfully.")}</div>`;
        showToast("Inquiry sent successfully", "success");
        form.reset();
      } else {
        statusEl.innerHTML = `<div class="alert alert-error">${escapeHtml(data.msg || "Unable to send message right now.")}</div>`;
      }
    } catch (err) {
      console.error("Contact error:", err);
      statusEl.innerHTML = `<div class="alert alert-error">Network error. Please try again shortly.</div>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Inquiry";
    }
  });
});
