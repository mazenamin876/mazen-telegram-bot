import { CITIES, DEFAULT_CITY } from "../data/cities.js";
import { to12 } from "../text.js";

// AlAdhan: مجاني، من غير مفتاح. method=5 = الهيئة المصرية العامة للمساحة.
// بنستخدم مسار الإحداثيات عشان نتجنب أي لبس في اسم المدينة،
// وبنبعت التاريخ نفسه بدل ما نعتمد على "النهاردة" بتوقيت السيرفر.
export async function fetchTimings(cfg, cityKey, dmy) {
  const city = CITIES[cityKey] || CITIES[DEFAULT_CITY];
  const url =
    `https://api.aladhan.com/v1/timings/${dmy}` +
    `?latitude=${city.lat}&longitude=${city.lon}&method=${cfg.prayer.method}`;
  const res = await fetch(url, { cf: { cacheTtl: cfg.prayer.cacheTtl } });
  if (!res.ok) throw new Error("aladhan HTTP " + res.status);
  const data = await res.json();
  if (!data || data.code !== 200 || !data.data?.timings) throw new Error("aladhan: رد غير متوقع");
  return { city, timings: data.data.timings, hijri: data.data.date?.hijri || null };
}

const ORDER = [
  ["Fajr", "الفجر"],
  ["Sunrise", "الشروق"],
  ["Dhuhr", "الظهر"],
  ["Asr", "العصر"],
  ["Maghrib", "المغرب"],
  ["Isha", "العشاء"],
];

export function renderPrayer({ city, timings, hijri }, weekday, humanDate) {
  const lines = ORDER.map(([key, label]) => `${label}  ${to12(timings[key])}`);
  const hijriLine = hijri ? `\n${hijri.day} ${hijri.month?.ar || ""} ${hijri.year} هـ` : "";
  return (
    `🕌 مواقيت الصلاة في ${city.name}\n` +
    `${weekday} ${humanDate}${hijriLine}\n\n` +
    lines.join("\n") +
    `\n\nالحساب: الهيئة المصرية العامة للمساحة.`
  );
}
