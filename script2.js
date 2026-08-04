const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
const toast = document.getElementById("toast");

const bookingButtons = document.querySelectorAll(".book-btn");
const detailsButtons = document.querySelectorAll(".details-btn");
const navigationLinks = document.querySelectorAll(".main-nav a");

const editSearchButton = document.getElementById("editSearch");
const previousDayButton = document.getElementById("prevDay");
const nextDayButton = document.getElementById("nextDay");
const dateDisplay = document.getElementById("dateDisplay");
const tripDate = document.getElementById("tripDate");
const searchInput = document.getElementById("destinationSearch");
const suggestions = document.getElementById("suggestions");
const noTripsMessage = document.getElementById("noTripsMessage");
const tripRows = [...document.querySelectorAll(".trip-row:not(.trip-header)")];

let toastTimer;
let selectedDate = new Date();

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

bookingButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const tripRow = button.closest(".trip-row");
    showToast(`تم اختيار رحلة ${tripRow?.dataset.route || "الرحلة المختارة"}`);
  });
});

detailsButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const tripRow = button.closest(".trip-row");
    showToast(`عرض تفاصيل رحلة ${tripRow?.dataset.route || "الرحلة المختارة"}`);
  });
});

function toInputDate(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().split("T")[0];
}

function updateDateUI() {
  if (tripDate) tripDate.value = toInputDate(selectedDate);
  if (dateDisplay) {
    dateDisplay.textContent = `📅 ${selectedDate.toLocaleDateString("ar-EG", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    })}`;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const chosen = new Date(selectedDate);
  chosen.setHours(0, 0, 0, 0);
  if (previousDayButton) previousDayButton.disabled = chosen <= today;
}

if (tripDate) {
  const todayValue = toInputDate(new Date());
  tripDate.min = todayValue;
  tripDate.value = todayValue;
  tripDate.addEventListener("change", () => {
    if (!tripDate.value) return;
    selectedDate = new Date(`${tripDate.value}T12:00:00`);
    updateDateUI();
    showToast("تم تحديث تاريخ الرحلة");
  });
}

previousDayButton?.addEventListener("click", () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const candidate = new Date(selectedDate);
  candidate.setDate(candidate.getDate() - 1);
  candidate.setHours(0, 0, 0, 0);
  if (candidate < today) {
    showToast("لا يمكن اختيار تاريخ سابق");
    return;
  }
  selectedDate = candidate;
  updateDateUI();
});

nextDayButton?.addEventListener("click", () => {
  selectedDate.setDate(selectedDate.getDate() + 1);
  updateDateUI();
});

dateDisplay?.addEventListener("click", () => tripDate?.showPicker?.());

function getDestination(row) {
  return row.children[1]?.querySelector("strong")?.textContent.trim() || "";
}

function filterTrips() {
  const query = (searchInput?.value || "").trim().toLowerCase();
  let visibleCount = 0;

  tripRows.forEach((row) => {
    const destination = getDestination(row).toLowerCase();
    const route = (row.dataset.route || "").toLowerCase();
    const matches = !query || destination.includes(query) || route.includes(query);
    row.style.display = matches ? "grid" : "none";
    if (matches) visibleCount += 1;
  });

  if (noTripsMessage) {
    noTripsMessage.style.display = visibleCount === 0 ? "block" : "none";
  }
}

function getDestinations() {
  return [...new Set(tripRows.map(getDestination).filter(Boolean))];
}

function positionSuggestions() {
  if (!searchInput || !suggestions) return;
  const rect = searchInput.getBoundingClientRect();
  suggestions.style.position = "fixed";
  suggestions.style.top = `${rect.bottom + 6}px`;
  suggestions.style.left = `${rect.left}px`;
  suggestions.style.width = `${rect.width}px`;
}

function updateSuggestions() {
  if (!searchInput || !suggestions) return;
  const query = searchInput.value.trim().toLowerCase();
  const matches = getDestinations().filter((destination) =>
    !query || destination.toLowerCase().includes(query)
  );

  suggestions.innerHTML = "";
  if (!matches.length) {
    suggestions.style.display = "none";
    return;
  }

  matches.forEach((destination) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "suggestion-item";
    item.textContent = destination;
    item.addEventListener("click", () => {
      searchInput.value = destination;
      suggestions.style.display = "none";
      filterTrips();
    });
    suggestions.appendChild(item);
  });

  positionSuggestions();
  suggestions.style.display = "block";
}

searchInput?.addEventListener("input", () => {
  updateSuggestions();
  filterTrips();
});

searchInput?.addEventListener("focus", updateSuggestions);

editSearchButton?.addEventListener("click", () => {
  if (searchInput) searchInput.value = "";
  selectedDate = new Date();
  updateDateUI();
  filterTrips();
  if (suggestions) suggestions.style.display = "none";
  searchInput?.focus();
  showToast("تمت إعادة ضبط البحث");
});

navigationLinks.forEach((link) => {
  link.addEventListener("click", () => {
    mainNav?.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  });
});

document.addEventListener("click", (event) => {
  if (mainNav && menuToggle) {
    const clickedInsideMenu = mainNav.contains(event.target);
    const clickedMenuButton = menuToggle.contains(event.target);
    if (!clickedInsideMenu && !clickedMenuButton) {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  }

  if (!event.target.closest(".search-box") && suggestions) {
    suggestions.style.display = "none";
  }
});

window.addEventListener("resize", () => {
  if (suggestions?.style.display === "block") positionSuggestions();
});

window.addEventListener("scroll", () => {
  if (suggestions?.style.display === "block") positionSuggestions();
}, true);

updateDateUI();
filterTrips();
