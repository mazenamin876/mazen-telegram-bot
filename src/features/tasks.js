// مهام اليوم: أذكار بعد كل صلاة + ورد القرآن (الختمة).
// الحساب كله هنا في السيرفر، والعميل ما بيبعتش أي تقدّم بنفسه.

export const PRAYERS = [
  { id: "fajr", name: "الفجر" },
  { id: "dhuhr", name: "الظهر" },
  { id: "asr", name: "العصر" },
  { id: "maghrib", name: "المغرب" },
  { id: "isha", name: "العشاء" },
];

// مفتاح عدّاد جزء من أذكار صلاة معيّنة
export function prayerKey(prayer, cellKey) {
  return `ap:${prayer}:${cellKey}`;
}

export function isPrayerKey(k) {
  return String(k).startsWith("ap:");
}

// مفتاح المجموعة نفسها (لما تخلص كل الأجزاء)
export function prayerSetKey(prayer) {
  return `set:${prayer}`;
}

// ---------- الختمة ----------
export const QURAN_PAGES = 604;
export const PAGE_PER_JUZ = 20; // مصحف المدينة: كل جزء ٢٠ صفحة تقريباً
export const KHATMA_POINTS = 3;
export const PRAYER_SET_POINTS = 5;

export function juzOf(page) {
  const p = Math.max(1, Math.min(QURAN_PAGES, Math.floor(page)));
  return Math.min(30, Math.floor((p - 1) / PAGE_PER_JUZ) + 1);
}

function dayDiff(fromISO, toISO) {
  const a = Date.parse(fromISO + "T00:00:00Z");
  const b = Date.parse(toISO + "T00:00:00Z");
  if (!isFinite(a) || !isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

export function pagesPerDayFor(days) {
  const d = Math.max(1, Math.min(3650, Math.floor(Number(days) || 0)));
  return { days: d, perDay: Math.ceil(QURAN_PAGES / d) };
}

// حالة الختمة النهارده: الورد الحالي، اللي ورا، اللي قدام
export function khatmaToday(rec, todayISO) {
  if (!rec || !rec.startDate || !rec.days) return { active: false };
  const days = Math.max(1, Math.floor(rec.days));
  const perDay = Math.ceil(QURAN_PAGES / days);
  const read = Math.max(0, Math.min(QURAN_PAGES, Math.floor(rec.readPages || 0)));
  const elapsed = Math.max(1, dayDiff(rec.startDate, todayISO) + 1); // اليوم الأول = 1
  const daysLeft = Math.max(0, days - elapsed + 1);
  const dueBefore = Math.min(QURAN_PAGES, perDay * (elapsed - 1));
  const dueToday = Math.min(QURAN_PAGES, perDay * elapsed);
  const behind = Math.max(0, dueBefore - read);
  const ahead = Math.max(0, read - dueToday);
  const from = Math.min(QURAN_PAGES, read + 1);
  const to = Math.min(QURAN_PAGES, read + perDay + behind);
  const doneToday = rec.lastDone === todayISO;
  return {
    active: true,
    days,
    perDay,
    readPages: read,
    percent: Math.round((read / QURAN_PAGES) * 1000) / 10,
    from,
    to,
    pagesToday: Math.max(0, to - from + 1),
    juzFrom: juzOf(from),
    juzTo: juzOf(to),
    behind,
    ahead,
    daysLeft,
    doneToday,
    finished: read >= QURAN_PAGES,
    startDate: rec.startDate,
  };
}
