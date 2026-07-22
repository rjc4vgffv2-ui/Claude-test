const STORAGE_KEY = "deskbook.bookings.v1";
const NAME_KEY = "deskbook.username.v1";

const DESKS = [
  { id: "F1", zone: "Fenster", x: 30, y: 16 },
  { id: "F2", zone: "Fenster", x: 50, y: 16 },
  { id: "F3", zone: "Fenster", x: 70, y: 16 },
  { id: "F4", zone: "Fenster", x: 30, y: 30 },
  { id: "F5", zone: "Fenster", x: 50, y: 30 },
  { id: "F6", zone: "Fenster", x: 70, y: 30 },

  { id: "M1", zone: "Mittelinsel", x: 25, y: 48 },
  { id: "M2", zone: "Mittelinsel", x: 40, y: 48 },
  { id: "M3", zone: "Mittelinsel", x: 55, y: 48 },
  { id: "M4", zone: "Mittelinsel", x: 70, y: 48 },
  { id: "M5", zone: "Mittelinsel", x: 25, y: 62 },
  { id: "M6", zone: "Mittelinsel", x: 40, y: 62 },
  { id: "M7", zone: "Mittelinsel", x: 55, y: 62 },
  { id: "M8", zone: "Mittelinsel", x: 70, y: 62 },

  { id: "R1", zone: "Ruhezone", x: 12, y: 74 },
  { id: "R2", zone: "Ruhezone", x: 24, y: 74 },
  { id: "R3", zone: "Ruhezone", x: 12, y: 88 },
  { id: "R4", zone: "Ruhezone", x: 24, y: 88 },
];

const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

let bookings = loadBookings();
let selectedDate = todayISO();

const els = {
  userName: document.getElementById("userName"),
  datePicker: document.getElementById("datePicker"),
  prevDay: document.getElementById("prevDay"),
  nextDay: document.getElementById("nextDay"),
  quickDates: document.getElementById("quickDates"),
  desks: document.getElementById("desks"),
  floorplanDate: document.getElementById("floorplanDate"),
  myBookings: document.getElementById("myBookings"),
  toast: document.getElementById("toast"),
};

init();

function init() {
  els.userName.value = localStorage.getItem(NAME_KEY) || "";
  els.userName.addEventListener("input", () => {
    localStorage.setItem(NAME_KEY, els.userName.value.trim());
    render();
  });

  els.datePicker.value = selectedDate;
  els.datePicker.addEventListener("change", () => {
    selectedDate = els.datePicker.value || todayISO();
    render();
  });

  els.prevDay.addEventListener("click", () => shiftDate(-1));
  els.nextDay.addEventListener("click", () => shiftDate(1));

  renderQuickDates();
  renderDesks();
  render();
}

function shiftDate(days) {
  const d = new Date(selectedDate + "T00:00:00");
  d.setDate(d.getDate() + days);
  selectedDate = toISO(d);
  els.datePicker.value = selectedDate;
  render();
}

function renderQuickDates() {
  els.quickDates.innerHTML = "";
  const base = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = toISO(d);
    const btn = document.createElement("button");
    btn.textContent = i === 0 ? "Heute" : `${WEEKDAYS[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`;
    btn.dataset.date = iso;
    btn.addEventListener("click", () => {
      selectedDate = iso;
      els.datePicker.value = iso;
      render();
    });
    els.quickDates.appendChild(btn);
  }
}

function renderDesks() {
  els.desks.innerHTML = "";
  DESKS.forEach((desk) => {
    const el = document.createElement("div");
    el.className = "desk";
    el.dataset.deskId = desk.id;
    el.style.left = desk.x + "%";
    el.style.top = desk.y + "%";
    el.innerHTML = `<span class="desk-icon">🪑</span><span class="desk-label">${desk.id}</span>`;
    el.addEventListener("click", () => handleDeskClick(desk.id));
    els.desks.appendChild(el);
  });
}

function handleDeskClick(deskId) {
  const name = els.userName.value.trim();
  if (!name) {
    showToast("Bitte trage zuerst deinen Namen ein.");
    els.userName.focus();
    return;
  }

  const existing = bookings.find((b) => b.date === selectedDate && b.deskId === deskId);

  if (existing && existing.name.toLowerCase() === name.toLowerCase()) {
    bookings = bookings.filter((b) => b !== existing);
    saveBookings();
    showToast(`Buchung für ${deskId} storniert.`);
    render();
    return;
  }

  if (existing) {
    showToast(`${deskId} ist am ${formatDate(selectedDate)} bereits von ${existing.name} belegt.`);
    return;
  }

  bookings.push({ date: selectedDate, deskId, name });
  saveBookings();
  showToast(`${deskId} für ${formatDate(selectedDate)} gebucht.`);
  render();
}

function render() {
  const name = els.userName.value.trim().toLowerCase();

  els.floorplanDate.textContent = `Grundriss – ${formatDate(selectedDate)}`;

  document.querySelectorAll(".quick-dates button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.date === selectedDate);
  });

  DESKS.forEach((desk) => {
    const el = els.desks.querySelector(`[data-desk-id="${desk.id}"]`);
    const booking = bookings.find((b) => b.date === selectedDate && b.deskId === desk.id);
    el.classList.remove("mine", "taken");
    el.title = "";
    if (booking) {
      const isMine = name && booking.name.toLowerCase() === name;
      el.classList.add(isMine ? "mine" : "taken");
      el.title = isMine ? `Deine Buchung (klicken zum Stornieren)` : `Belegt von ${booking.name}`;
    } else {
      el.title = `${desk.id} (${desk.zone}) – frei`;
    }
  });

  renderMyBookings(name);
}

function renderMyBookings(name) {
  els.myBookings.innerHTML = "";
  if (!name) {
    els.myBookings.innerHTML = `<li class="empty">Trage deinen Namen ein, um Buchungen zu sehen</li>`;
    return;
  }

  const mine = bookings
    .filter((b) => b.name.toLowerCase() === name)
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  if (mine.length === 0) {
    els.myBookings.innerHTML = `<li class="empty">Noch keine Buchungen</li>`;
    return;
  }

  mine.forEach((b) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${formatDate(b.date)} – Platz ${b.deskId}</span>`;
    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "Stornieren";
    cancelBtn.addEventListener("click", () => {
      bookings = bookings.filter((x) => x !== b);
      saveBookings();
      render();
      showToast(`Buchung für ${b.deskId} storniert.`);
    });
    li.appendChild(cancelBtn);
    els.myBookings.appendChild(li);
  });
}

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveBookings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function todayISO() {
  return toISO(new Date());
}

function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

let toastTimer;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2500);
}
