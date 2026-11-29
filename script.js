const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
menuButton?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Tutup menu" : "Buka menu");
});
nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  nav.classList.remove("open");
  menuButton?.setAttribute("aria-expanded", "false");
  menuButton?.setAttribute("aria-label", "Buka menu");
}));

const timeZone = "Asia/Jakarta";
const currentDate = document.getElementById("current-date");
const currentTime = document.getElementById("current-time");
const hijriDate = document.getElementById("hijri-date");
const prayerTimes = document.getElementById("prayer-times");
const prayerStatus = document.getElementById("prayer-status");
const prayerSchedule = [
  { key: "Fajr", label: "Subuh" },
  { key: "Dhuhr", label: "Dzuhur" },
  { key: "Asr", label: "Ashar" },
  { key: "Maghrib", label: "Maghrib" },
  { key: "Isha", label: "Isya" }
];

function updateClock() {
  const now = new Date();
  if (currentDate) {
    currentDate.textContent = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone
    }).format(now);
  }
  if (currentTime) {
    currentTime.textContent = `${new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZone
    }).format(now)} WIB`;
  }
}

function getMinutesInSalatiga() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone
  }).formatToParts(new Date());
  const hour = Number(parts.find(part => part.type === "hour")?.value);
  const minute = Number(parts.find(part => part.type === "minute")?.value);
  return hour * 60 + minute;
}

async function loadPrayerTimes() {
  if (!prayerTimes || !prayerStatus) return;

  try {
    const response = await fetch("https://api.aladhan.com/v1/timings?latitude=-7.3305&longitude=110.5084&method=20");
    if (!response.ok) throw new Error(`Jadwal sholat gagal dimuat (${response.status}).`);

    const result = await response.json();
    const timings = result.data?.timings;
    if (!timings || prayerSchedule.some(prayer => !timings[prayer.key])) {
      throw new Error("Data jadwal sholat tidak lengkap.");
    }

    prayerSchedule.forEach(prayer => {
      const row = prayerTimes.querySelector(`[data-prayer="${prayer.key}"]`);
      const time = timings[prayer.key].match(/\d{1,2}:\d{2}/)?.[0];
      if (!row || !time) throw new Error(`Waktu ${prayer.label} tidak tersedia.`);
      row.querySelector("time").textContent = time;
      row.querySelector("time").dateTime = time;
    });

    const hijri = result.data.date?.hijri;
    if (hijriDate && hijri) {
      hijriDate.textContent = `${hijri.day} ${hijri.month.en} ${hijri.year} H`;
    }

    const nextPrayer = prayerSchedule.find(prayer => {
      const [hour, minute] = timings[prayer.key].match(/\d{1,2}:\d{2}/)[0].split(":").map(Number);
      return hour * 60 + minute >= getMinutesInSalatiga();
    }) || prayerSchedule[0];
    prayerTimes.querySelectorAll(".prayer-time-row").forEach(row => row.classList.remove("is-next"));
    prayerTimes.querySelector(`[data-prayer="${nextPrayer.key}"]`)?.classList.add("is-next");
    prayerStatus.textContent = `Berikutnya: ${nextPrayer.label}`;
  } catch (error) {
    prayerStatus.textContent = "Jadwal sholat belum dapat dimuat. Silakan coba lagi nanti.";
    console.error("Tidak dapat memuat jadwal sholat:", error);
  } finally {
    prayerTimes.setAttribute("aria-busy", "false");
  }
}

const year = document.getElementById("year");
if (year) year.textContent = new Intl.DateTimeFormat("id-ID", { year: "numeric", timeZone }).format(new Date());

updateClock();
window.setInterval(updateClock, 1000);
loadPrayerTimes();
