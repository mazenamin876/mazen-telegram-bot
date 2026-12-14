import { ADHKAR } from "../data/adhkar.js";

// الأذكار نص بس: لا صوت ولا صور.
export const ADHKAR_ORDER = ["morning", "sleep", "wake", "after_prayer", "istighfar", "tasbih"];

export function chapterTitle(id) {
  return ADHKAR.chapters[id]?.title || "";
}

export function renderChapter(id) {
  const ch = ADHKAR.chapters[id];
  if (!ch || !ch.entries?.length) return "";
  const body = ch.entries.map((e, i) => `${i + 1}. ${e.text}`).join("\n\n");
  return `📿 ${ch.title}\n\n${body}\n\n(المصدر: ${ADHKAR.source})`;
}

export function chapterMenuRows() {
  const rows = [];
  for (let i = 0; i < ADHKAR_ORDER.length; i += 2) {
    rows.push(
      ADHKAR_ORDER.slice(i, i + 2).map((id) => ({
        text: chapterTitle(id),
        callback_data: `a:${id}`,
      }))
    );
  }
  rows.push([{ text: "رجوع", callback_data: "menu" }]);
  return rows;
}
