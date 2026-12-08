// public/admin/js/cars.js
document.addEventListener("DOMContentLoaded", () => {
  const {
    apiFetch,
    requireAuth,
    renderShell,
    escapeHtml,
    formatCurrency,
    getImageUrl,
    showToast,
    openModal,
    closeModal,
    confirmAction,
  } = window.AdminCore;

  if (!requireAuth()) return;

  const tableBody = document.getElementById("carTableBody");
  const searchInput = document.getElementById("searchCars");
  const availFilter = document.getElementById("filterCarAvail");
  const addForm = document.getElementById("addCarForm");
  const addBtn = document.getElementById("addCarBtn");
  const addStatus = document.getElementById("addCarStatus");
  const imgInput = document.getElementById("image");
  const preview = document.getElementById("preview");

  let allCars = [];

  renderShell("cars", {
    onSearch: (q) => {
      if (searchInput) searchInput.value = q;
      renderCars();
    },
  });

  if (window.location.hash === "#add-vehicle") {
    document.getElementById("add-vehicle")?.scrollIntoView({ behavior: "smooth" });
    document.getElementById("name")?.focus();
  }

  imgInput?.addEventListener("change", () => {
    if (imgInput.files && imgInput.files[0]) {
      preview.src = URL.createObjectURL(imgInput.files[0]);
      preview.style.display = "block";
    } else {
      preview.style.display = "none";
    }
  });

  async function loadCars() {
    tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">Loading vehicles...</td></tr>`;
    try {
      const res = await apiFetch("/api/admin/cars");
      const cars = await res.json();
      allCars = Array.isArray(cars) ? cars : [];
      renderCars();
    } catch (err) {
      console.error(err);
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--danger);">Failed to load vehicles</td></tr>`;
    }
  }

  function renderCars() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const availVal = availFilter?.value || "all";

    const filtered = allCars.filter((car) => {
      const matchesText =
        !q ||
        (car.name || "").toLowerCase().includes(q) ||
        (car.brand || "").toLowerCase().includes(q) ||
        (car.category || "").toLowerCase().includes(q);
      const isAvail = car.isAvailable !== false;
      const matchesAvail =
        availVal === "all" ||
        (availVal === "available" && isAvail) ||
        (availVal === "unavailable" && !isAvail);
      return matchesText && matchesAvail;
    });

    if (!filtered.length) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No matching vehicles found.</td></tr>`;
      return;
    }

    tableBody.innerHTML = filtered
      .map((car) => {
        const isAvail = car.isAvailable !== false;
        return `
          <tr>
            <td>
              <img src="${escapeHtml(getImageUrl(car.image))}" alt="${escapeHtml(car.name)}" style="width:78px; height:50px; object-fit:cover; border-radius:8px; border:1px solid var(--border-glass);" />
            </td>
            <td>
              <strong>${escapeHtml(car.name)}</strong>
              <div style="font-size:12px; color:var(--text-muted);">${escapeHtml(car.brand)} · ${escapeHtml(car.category || "Luxury")}</div>
            </td>
            <td>${car.seats || 4} Seats</td>
            <td>${escapeHtml(car.transmission || "Automatic")} · ${escapeHtml(car.fuelType || "Petrol")}</td>
            <td><strong style="color:var(--cyan);">${formatCurrency(car.pricePerDay)}</strong>/day</td>
            <td>
              <span class="badge ${isAvail ? "badge-ok" : "badge-bad"}">${isAvail ? "Available" : "Unavailable"}</span>
            </td>
            <td>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-glass btn-sm edit-car-btn" data-id="${escapeHtml(car._id)}">Edit</button>
                <button type="button" class="btn btn-glass btn-sm toggle-car-btn" data-id="${escapeHtml(car._id)}">${isAvail ? "Set Off" : "Set On"}</button>
                <button type="button" class="btn btn-danger btn-sm delete-car-btn" data-id="${escapeHtml(car._id)}" data-name="${escapeHtml(car.name)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  searchInput?.addEventListener("input", renderCars);
  availFilter?.addEventListener("change", renderCars);

  addForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (addStatus) addStatus.innerHTML = "";

    const name = document.getElementById("name").value.trim();
    const brand = document.getElementById("brand").value.trim();
    const category = document.getElementById("category").value;
    const transmission = document.getElementById("transmission").value;
    const fuelType = document.getElementById("fuelType").value;
    const seats = document.getElementById("seats").value;
    const luggage = document.getElementById("luggage").value;
    const pricePerDay = document.getElementById("price").value;
    const description = document.getElementById("description").value.trim();
    const isAvailable = document.getElementById("isAvailable").checked;
    const image = imgInput.files[0];

    if (!name || !brand || !seats || !pricePerDay || !image) {
      addStatus.innerHTML = `<div class="alert alert-error">Name, brand, seats, daily rate, and vehicle photo are required.</div>`;
      return;
    }

    const formData = new FormData();
    formData.append("name", name);
    formData.append("brand", brand);
    formData.append("category", category);
    formData.append("transmission", transmission);
    formData.append("fuelType", fuelType);
    formData.append("seats", seats);
    formData.append("luggage", luggage || "2");
    formData.append("pricePerDay", pricePerDay);
    formData.append("description", description);
    formData.append("isAvailable", String(isAvailable));
    formData.append("image", image);

    addBtn.disabled = true;
    addBtn.textContent = "Uploading Vehicle...";

    try {
      const res = await apiFetch("/api/admin/upload-car", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (res.ok) {
        showToast("Vehicle added to fleet", "success");
        addForm.reset();
        preview.style.display = "none";
        await loadCars();
      } else {
        addStatus.innerHTML = `<div class="alert alert-error">${escapeHtml(data.msg || "Failed to add vehicle")}</div>`;
      }
    } catch (err) {
      addStatus.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || "Upload failed")}</div>`;
    } finally {
      addBtn.disabled = false;
      addBtn.textContent = "Add Vehicle";
    }
  });

  tableBody?.addEventListener("click", async (e) => {
    const editBtn = e.target.closest(".edit-car-btn");
    const toggleBtn = e.target.closest(".toggle-car-btn");
    const deleteBtn = e.target.closest(".delete-car-btn");

    if (editBtn) {
      const car = allCars.find((c) => c._id === editBtn.dataset.id);
      if (car) openEditCarModal(car);
      return;
    }

    if (toggleBtn) {
      const car = allCars.find((c) => c._id === toggleBtn.dataset.id);
      if (!car) return;
      const nextAvail = !(car.isAvailable !== false);
      try {
        const res = await apiFetch(`/api/admin/cars/${encodeURIComponent(car._id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isAvailable: nextAvail }),
        });
        const data = await res.json();
        if (res.ok) {
          showToast(`${car.name} marked ${nextAvail ? "Available" : "Unavailable"}`, "success");
          loadCars();
        } else {
          showToast(data.msg || "Update failed", "error");
        }
      } catch {
        showToast("Could not update availability", "error");
      }
      return;
    }

    if (deleteBtn) {
      const carId = deleteBtn.dataset.id;
      const carName = deleteBtn.dataset.name || "this vehicle";
      const ok = await confirmAction(
        "Delete Vehicle",
        `Are you sure you want to permanently remove "${carName}" from the fleet?`,
        "Delete Vehicle"
      );
      if (!ok) return;

      try {
        const res = await apiFetch(`/api/admin/cars/${encodeURIComponent(carId)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (res.ok) {
          showToast("Vehicle deleted", "success");
          loadCars();
        } else {
          showToast(data.msg || "Delete failed", "error");
        }
      } catch {
        showToast("Could not delete vehicle", "error");
      }
    }
  });

  function openEditCarModal(car) {
    openModal(
      `Edit ${car.name}`,
      `
      <div id="editCarStatus"></div>
      <form id="editCarForm">
        <div class="form-grid" style="grid-template-columns:1fr 1fr; margin-bottom:12px;">
          <div class="field"><label for="ecName">Model Name</label><input id="ecName" class="input" value="${escapeHtml(car.name)}" required /></div>
          <div class="field"><label for="ecBrand">Brand</label><input id="ecBrand" class="input" value="${escapeHtml(car.brand)}" required /></div>
          <div class="field">
            <label for="ecCategory">Category</label>
            <select id="ecCategory" class="select">
              ${["Luxury", "Sedan", "SUV", "Sports", "Convertible", "Compact"]
                .map((opt) => `<option value="${opt}" ${(car.category || "Luxury") === opt ? "selected" : ""}>${opt}</option>`)
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="ecTransmission">Transmission</label>
            <select id="ecTransmission" class="select">
              ${["Automatic", "Manual"]
                .map((opt) => `<option value="${opt}" ${(car.transmission || "Automatic") === opt ? "selected" : ""}>${opt}</option>`)
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="ecFuel">Fuel Type</label>
            <select id="ecFuel" class="select">
              ${["Petrol", "Diesel", "Electric", "Hybrid"]
                .map((opt) => `<option value="${opt}" ${(car.fuelType || "Petrol") === opt ? "selected" : ""}>${opt}</option>`)
                .join("")}
            </select>
          </div>
          <div class="field"><label for="ecSeats">Seats</label><input id="ecSeats" type="number" min="1" max="20" class="input" value="${car.seats || 4}" required /></div>
          <div class="field"><label for="ecPrice">Daily Rate (₹)</label><input id="ecPrice" type="number" min="0" class="input" value="${car.pricePerDay || 0}" required /></div>
          <div class="field">
            <label for="ecAvail">Availability</label>
            <select id="ecAvail" class="select">
              <option value="true" ${car.isAvailable !== false ? "selected" : ""}>Available</option>
              <option value="false" ${car.isAvailable === false ? "selected" : ""}>Unavailable</option>
            </select>
          </div>
        </div>
        <div class="field" style="margin-bottom:12px;">
          <label for="ecDesc">Description</label>
          <textarea id="ecDesc" class="textarea">${escapeHtml(car.description || "")}</textarea>
        </div>
        <div class="field" style="margin-bottom:16px;">
          <label for="ecImage">Replace Photo (optional)</label>
          <input id="ecImage" type="file" accept="image/*" class="input" />
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn btn-glass" id="ecCancelBtn">Cancel</button>
          <button type="submit" class="btn btn-cyan" id="ecSaveBtn">Save Changes</button>
        </div>
      </form>
      `
    );

    document.getElementById("ecCancelBtn").addEventListener("click", closeModal);
    document.getElementById("editCarForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById("ecSaveBtn");
      const statusBox = document.getElementById("editCarStatus");
      saveBtn.disabled = true;
      saveBtn.textContent = "Saving...";

      const formData = new FormData();
      formData.append("name", document.getElementById("ecName").value.trim());
      formData.append("brand", document.getElementById("ecBrand").value.trim());
      formData.append("category", document.getElementById("ecCategory").value);
      formData.append("transmission", document.getElementById("ecTransmission").value);
      formData.append("fuelType", document.getElementById("ecFuel").value);
      formData.append("seats", document.getElementById("ecSeats").value);
      formData.append("pricePerDay", document.getElementById("ecPrice").value);
      formData.append("isAvailable", document.getElementById("ecAvail").value);
      formData.append("description", document.getElementById("ecDesc").value.trim());

      const file = document.getElementById("ecImage").files[0];
      if (file) formData.append("image", file);

      try {
        const res = await apiFetch(`/api/admin/cars/${encodeURIComponent(car._id)}`, {
          method: "PATCH",
          body: formData,
        });
        const data = await res.json();
        if (res.ok) {
          closeModal();
          showToast("Vehicle updated", "success");
          loadCars();
        } else {
          statusBox.innerHTML = `<div class="alert alert-error">${escapeHtml(data.msg || "Failed to update vehicle")}</div>`;
          saveBtn.disabled = false;
          saveBtn.textContent = "Save Changes";
        }
      } catch (err) {
        statusBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || "Network error")}</div>`;
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
      }
    });
  }

  loadCars();
});
