const selectedTrip = JSON.parse(
  localStorage.getItem("selectedTrip") || "null"
);

if (!selectedTrip) {
  window.location.href = "index.html";
}

const languageButton = document.getElementById("languageButton");
const languageLabel = document.getElementById("languageLabel");
const ticketCountSelect = document.getElementById("ticketCount");
const seatGrid = document.getElementById("seatGrid");
const seatInstruction = document.getElementById("seatInstruction");
const selectedSeatText = document.getElementById("selectedSeatText");
const holdTimer = document.getElementById("holdTimer");
const continueButton = document.getElementById("continueButton");

const seatButtons = [...document.querySelectorAll(".seat")];

function currentTripRouteKey() {
  return `${selectedTrip.fromEn}|${selectedTrip.toEn}`;
}

function getCompanyReservedSeatNumbers() {
  const officeReservations = JSON.parse(
    localStorage.getItem("companyReservedSeats") || "[]"
  );

  const customerBookings = JSON.parse(
    localStorage.getItem("customerBookedSeats") || "[]"
  );

  const key =
    `${selectedTrip.companySlug}|${currentTripRouteKey()}|${selectedTrip.travelDate}`;

  const officeRecord = officeReservations.find(item => item.key === key);
  const customerRecord = customerBookings.find(item => item.key === key);

  return [
    ...(officeRecord ? officeRecord.seats.map(String) : []),
    ...(customerRecord ? customerRecord.seats.map(String) : [])
  ].filter((value, index, array) => array.indexOf(value) === index);
}

function applyCompanyReservedSeats() {
  const reservedSeats = getCompanyReservedSeatNumbers();

  seatButtons.forEach(button => {
    const isReserved = reservedSeats.includes(button.dataset.seat);

    button.classList.toggle("booked", isReserved);
    button.disabled = isReserved;
    button.setAttribute("aria-disabled", String(isReserved));
  });
}


let currentLanguage =
  localStorage.getItem("sudanTravelLanguage") || "en";

let ticketCount = 0;
let selectedSeats = [];
let holdExpiresAt = null;
let timerInterval = null;

function applyLanguage(language) {
  currentLanguage = language;
  const isArabic = language === "ar";

  document.documentElement.lang = language;
  document.documentElement.dir = isArabic ? "rtl" : "ltr";

  document.querySelectorAll("[data-en][data-ar]").forEach((element) => {
    element.textContent = element.dataset[language];
  });

  languageLabel.textContent = isArabic ? "English" : "العربية";
  localStorage.setItem("sudanTravelLanguage", language);

  document.title = isArabic
    ? "اختيار المقاعد | باص السودان"
    : "Choose Seats | Sudan bus";

  fillSummary();
  updateSeatInterface();
  updateHoldTimer();
  window.SudanTravelClock?.update();
}

function fillSummary() {
  document.getElementById("summaryCompany").textContent =
    currentLanguage === "ar"
      ? selectedTrip.companyAr
      : selectedTrip.companyEn;

  document.getElementById("summaryRoute").textContent =
    currentLanguage === "ar"
      ? `${selectedTrip.fromAr} ← ${selectedTrip.toAr}`
      : `${selectedTrip.fromEn} → ${selectedTrip.toEn}`;

  document.getElementById("summaryDate").textContent =
    selectedTrip.travelDate;

  document.getElementById("summaryDeparture").textContent =
    selectedTrip.departure;

  const totalPrice = ticketCount > 0
    ? Number(selectedTrip.price) * ticketCount
    : Number(selectedTrip.price);

  document.getElementById("summaryPrice").textContent =
    `${totalPrice.toLocaleString()} SDG`;
}

function resetSeatSelection() {
  selectedSeats = [];
  holdExpiresAt = null;
  continueButton.disabled = true;
  localStorage.removeItem("selectedSeat");

  seatButtons.forEach((seat) => {
    seat.classList.remove("selected");
  });

  clearHoldTimer();
  updateSeatInterface();
}

function updateSeatInterface() {
  const hasTicketCount = ticketCount >= 1 && ticketCount <= 10;

  seatGrid.classList.toggle("seats-disabled", !hasTicketCount);
  seatGrid.setAttribute("aria-disabled", String(!hasTicketCount));

  if (!hasTicketCount) {
    seatInstruction.textContent =
      currentLanguage === "ar"
        ? "اختر عدد التذاكر حتى تتمكن من اختيار المقاعد."
        : "Select the number of tickets to enable seat selection.";

    selectedSeatText.textContent =
      currentLanguage === "ar"
        ? "لم يتم تحديد عدد التذاكر بعد"
        : "Ticket count has not been selected yet";

    continueButton.disabled = true;
    fillSummary();
    return;
  }

  const remaining = ticketCount - selectedSeats.length;

  if (remaining > 0) {
    seatInstruction.textContent =
      currentLanguage === "ar"
        ? `اختر ${remaining} ${remaining === 1 ? "مقعد إضافي" : "مقاعد إضافية"}.`
        : `Select ${remaining} more ${remaining === 1 ? "seat" : "seats"}.`;
  } else {
    seatInstruction.textContent =
      currentLanguage === "ar"
        ? "تم اختيار العدد المطلوب من المقاعد."
        : "The required number of seats has been selected.";
  }

  if (selectedSeats.length === 0) {
    selectedSeatText.textContent =
      currentLanguage === "ar"
        ? `اختر ${ticketCount} ${ticketCount === 1 ? "مقعد" : "مقاعد"}`
        : `Select ${ticketCount} ${ticketCount === 1 ? "seat" : "seats"}`;
  } else {
    const seatsValue = selectedSeats.join(", ");

    selectedSeatText.textContent =
      currentLanguage === "ar"
        ? `المقاعد المختارة: ${seatsValue} (${selectedSeats.length}/${ticketCount})`
        : `Selected seats: ${seatsValue} (${selectedSeats.length}/${ticketCount})`;
  }

  continueButton.disabled =
    selectedSeats.length !== ticketCount ||
    !holdExpiresAt ||
    Date.now() >= holdExpiresAt;

  fillSummary();
}

function clearHoldTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  holdTimer.textContent = "";
}

function updateHoldTimer() {
  if (selectedSeats.length === 0 || !holdExpiresAt) {
    holdTimer.textContent = "";
    return;
  }

  const remaining = holdExpiresAt - Date.now();

  if (remaining <= 0) {
    holdTimer.textContent =
      currentLanguage === "ar"
        ? "انتهت مدة الحجز المؤقت."
        : "The temporary hold has expired.";
    return;
  }

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  const value =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  holdTimer.textContent =
    currentLanguage === "ar"
      ? `المقاعد محفوظة لك مؤقتاً: ${value}`
      : `Seats held temporarily: ${value}`;
}

function startHoldTimer() {
  clearHoldTimer();
  updateHoldTimer();

  timerInterval = setInterval(() => {
    if (!holdExpiresAt || Date.now() < holdExpiresAt) {
      updateHoldTimer();
      return;
    }

    resetSeatSelection();

    alert(
      currentLanguage === "ar"
        ? "انتهت مدة حجز المقاعد. اختر المقاعد مرة أخرى."
        : "The seat hold expired. Please select the seats again."
    );
  }, 1000);
}

ticketCountSelect.addEventListener("change", () => {
  ticketCount = Number(ticketCountSelect.value) || 0;
  resetSeatSelection();
});

seatButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.classList.contains("booked") || button.disabled) {
      return;
    }

    if (ticketCount < 1 || ticketCount > 10) {
      ticketCountSelect.focus();
      return;
    }

    const seatNumber = button.dataset.seat;
    const existingIndex = selectedSeats.indexOf(seatNumber);

    if (existingIndex >= 0) {
      selectedSeats.splice(existingIndex, 1);
      button.classList.remove("selected");
    } else {
      if (selectedSeats.length >= ticketCount) {
        alert(
          currentLanguage === "ar"
            ? `لا يمكنك اختيار أكثر من ${ticketCount} مقاعد.`
            : `You cannot select more than ${ticketCount} seats.`
        );
        return;
      }

      selectedSeats.push(seatNumber);
      button.classList.add("selected");
    }

    selectedSeats.sort((a, b) => Number(a) - Number(b));

    if (selectedSeats.length > 0) {
      holdExpiresAt = Date.now() + 10 * 60 * 1000;
      startHoldTimer();
    } else {
      holdExpiresAt = null;
      clearHoldTimer();
    }

    localStorage.setItem(
      "selectedSeat",
      JSON.stringify({
        ticketCount,
        seatNumbers: selectedSeats,
        seatNumber: selectedSeats.join(", "),
        holdExpiresAt,
        trip: selectedTrip
      })
    );

    updateSeatInterface();
  });
});

document.getElementById("backButton").addEventListener("click", () => {
  window.location.href = "trips.html";
});

continueButton.addEventListener("click", () => {
  if (
    ticketCount < 1 ||
    ticketCount > 10 ||
    selectedSeats.length !== ticketCount ||
    !holdExpiresAt ||
    Date.now() >= holdExpiresAt
  ) {
    updateSeatInterface();
    return;
  }

  localStorage.setItem(
    "selectedSeat",
    JSON.stringify({
      ticketCount,
      seatNumbers: selectedSeats,
      seatNumber: selectedSeats.join(", "),
      holdExpiresAt,
      trip: selectedTrip
    })
  );

  window.location.href = "passenger.html";
});

languageButton.addEventListener("click", () => {
  applyLanguage(currentLanguage === "en" ? "ar" : "en");
});

applyCompanyReservedSeats();
applyLanguage(currentLanguage);
