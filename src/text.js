export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// تليجرام بيقبل 4096 حرف في الرسالة. بنقسم على السطور وبنحط هامش أمان.
export function chunk(text, size = 3800) {
  const src = String(text ?? "");
  if (!src) return [];
  const parts = [];
  let cur = "";
  for (const line of src.split("\n")) {
    if (cur && cur.length + line.length + 1 > size) {
      parts.push(cur);
      cur = line;
    } else {
      cur = cur ? cur + "\n" + line : line;
    }
  }
  if (cur) parts.push(cur);
  return parts.flatMap((p) => {
    if (p.length <= size) return [p];
    const out = [];
    for (let i = 0; i < p.length; i += size) out.push(p.slice(i, i + size));
    return out;
  });
}

export function isArabic(s) {
  return /[\u0600-\u06FF]/.test(String(s ?? ""));
}

// "05:10" -> "5:10 ص"
export function to12(hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm ?? ""));
  if (!m) return String(hhmm ?? "");
  let h = Number(m[1]);
  const suffix = h < 12 ? "ص" : "م";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m[2]} ${suffix}`;
}

export function truncate(s, n) {
  const str = String(s ?? "");
  return str.length <= n ? str : str.slice(0, n - 1) + "…";
}
