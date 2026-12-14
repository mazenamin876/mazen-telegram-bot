// تقسيم ذكر واحد في «حصن المسلم» لبِتاته اللي الكتاب نفسه بيفصلها بعدد أو فاصل.
// القاعدة: ما بنغيّرش ولا حرف. كل بت نصه جزء حرفي (substring) من نص الأصل.
// لو الكتاب سايب الذكر قطعة واحدة بعدد واحد، بيفضل قطعة واحدة زي ما هو.

const COUNT_33_34 = "ثلاث(?:اً|ا)?\\s*وثلاثين|أربع(?:اً|ا)?\\s*وثلاثين";

export function countOf(text) {
  const t = String(text || "");
  if (/أربع(اً|ا|ة)?\s*وثلاثين/.test(t)) return 34;
  if (/ثلاث(اً|ا)?\s*وثلاثين/.test(t)) return 33;
  if (/مائة|مئة/.test(t)) return 100;
  if (/سبع(اً|ا)?\s*مرات|سبع مرات/.test(t)) return 7;
  if (/عشر(ة)?\s*مرات|عشر مرات/.test(t)) return 10;
  if (/مرتين|مرّتين/.test(t)) return 2;
  if (/ثلاث(اً|ا)?\s*مرات|ثلاث مرات|ثلاثاً|ثلاثا(?![^\s])/.test(t)) return 3;
  if (/أربع(اً|ا)?\s*مرات|أربع مرات|أربعاً/.test(t)) return 4;
  return 1;
}

function phraseCount(phrase) {
  return /أربع/.test(phrase) ? 34 : 33;
}

// ١) شقوق كل واحد ليه عدده جوّه قوسين:
//    «سبحان الله ( ثلاثاً وثلاثين ) والحمد لله ( ثلاثاً وثلاثين ) والله أكبر ( أربعاً وثلاثين )»
function byOwnMarkers(src) {
  const re = new RegExp(`([^()]+?)\\s*\\(\\s*(${COUNT_33_34})\\s*\\)`, "g");
  const parts = [];
  let m;
  let leftover = src;
  while ((m = re.exec(src))) {
    parts.push({ text: m[1].trim(), count: phraseCount(m[2]) });
    leftover = leftover.replace(m[0], "");
  }
  if (parts.length >= 2 && leftover.trim() === "") return parts;
  return null;
}

// ٢) مجموعة أذكار بعدد واحد مشترك بعد القوس، وبعدها ذكر تاني:
//    «سبحان الله ، والحمد لله ، والله أكبر ( ثلاثاً وثلاثين ) لا إله إلا الله وحده ...»
function bySharedMarker(src) {
  const re = new RegExp(`^([\\s\\S]+?)\\s*\\(\\s*(${COUNT_33_34})\\s*\\)\\s*([\\s\\S]*)$`);
  const m = src.match(re);
  if (!m) return null;
  const group = m[1].trim();
  const rest = m[3].trim();
  const items = group.split(/\s*،\s*/).map((s) => s.trim()).filter(Boolean);
  if (items.length < 2) return null;
  const n = phraseCount(m[2]);
  const parts = items.map((t) => ({ text: t, count: n }));
  if (rest) parts.push({ text: rest, count: countOf(rest) });
  return parts;
}

// ٣) ذكرين مفصولين بنقطتين في الكتاب: «أستغفر الله ثلاثاً .. اللهم أنت السلام ...»
function byDots(src) {
  if (src.indexOf("..") < 0) return null;
  const chunks = src.split(/\s*\.\.\s*/).map((s) => s.trim()).filter(Boolean);
  if (chunks.length < 2) return null;
  return chunks.map((t) => ({ text: t, count: countOf(t) }));
}

export function splitEntry(text) {
  const src = String(text || "").trim();
  if (!src) return [];
  const parts = byOwnMarkers(src) || bySharedMarker(src) || byDots(src);
  if (parts && parts.length) return parts;
  return [{ text: src, count: countOf(src) }];
}

// مفتاح العدّاد: بنسيب المفتاح القديم `chapter:index` للذكر اللي لسه ذكر واحد،
// عشان الأعداد اللي اتحفظت قبل التقسيم ما تضيعش.
export function partKey(chapterId, entryIndex, partIndex, partCount) {
  return partCount > 1 ? `${chapterId}:${entryIndex}:${partIndex}` : `${chapterId}:${entryIndex}`;
}
