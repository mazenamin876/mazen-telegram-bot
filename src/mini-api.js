// واجهة التطبيق المصغّر (Mini App): التحقق من تليجرام، الأسئلة، الإجابات، المتصدرين.
// كل الطلبات لازم تكون موقعة بـ initData من تليجرام، عشان محدش يزوّر user id أو نقط.

import { getJSON, putJSON, getNum } from "./store.js";
import { cairoDate } from "./time.js";
import { dailyQuestion, byId, pointsFor, visibleBank, getWeekly, leaderboard, rankOf, addBonusPoints } from "./features/quiz.js";
import { ADHKAR } from "./data/adhkar.js";
import { DUAS } from "./data/duas.js";
import { ADHKAR_ORDER } from "./features/adhkar.js";
import { splitEntry, countOf, partKey } from "./features/adhkar-parts.js";
import { PRAYERS, prayerKey, isPrayerKey, prayerSetKey, khatmaToday, pagesPerDayFor, QURAN_PAGES, KHATMA_POINTS, PRAYER_SET_POINTS } from "./features/tasks.js";
import { registerUser } from "./features/cron.js";

const DAY_TTL = 60 * 60 * 48;

// الرُتب بتطلع بالنقط. مفيش أي جايزة مالية، رتبة واسم بس.
export const RANKS = [
  { min: 0, title: "مبتدئ" },
  { min: 10, title: "طالب" },
  { min: 25, title: "حافظ" },
  { min: 50, title: "متقن" },
  { min: 100, title: "عَلَم" },
];

export function rankTitle(points) {
  let t = RANKS[0].title;
  for (const r of RANKS) if (points >= r.min) t = r.title;
  return t;
}

export function nextRank(points) {
  const n = RANKS.find((r) => r.min > points);
  return n ? { title: n.title, remaining: n.min - points } : null;
}
const WEEK_TTL = 60 * 60 * 24 * 14;

function hex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(keyBytes, msgBytes) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return await crypto.subtle.sign("HMAC", key, msgBytes);
}

// التوثيق حسب مواصفات تليجرام: secret = HMAC("WebAppData", bot_token)
export async function verifyInitData(initData, botToken, maxAgeSec = 86400) {
  if (!initData || typeof initData !== "string") return { ok: false, error: "مفيش بيانات تليجرام" };
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return { ok: false, error: "التوقيع ناقص" };
  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");

  const enc = new TextEncoder();
  const secret = await hmac(enc.encode("WebAppData"), enc.encode(botToken));
  const sig = hex(await hmac(secret, enc.encode(dataCheckString)));
  if (sig !== hash) return { ok: false, error: "التوقيع غلط" };

  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return { ok: false, error: "البيانات قديمة، اقفل وافتح تاني" };

  let user = null;
  try {
    user = JSON.parse(params.get("user") || "null");
  } catch {
    user = null;
  }
  if (!user || !user.id) return { ok: false, error: "مفيش مستخدم" };
  return { ok: true, user, authDate };
}

// كاش قصير للمتصدرين جوه الـ Worker نفسه: الاستطلاع كل شوية ما يستهلكش KV.
let lbCache = { week: "", at: 0, rows: [] };
const LB_TTL_MS = 10000;

function shortKey(uid) {
  let h = 2166136261;
  const str = String(uid);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

async function topRows(store, week, limit = 20) {
  const now = Date.now();
  if (lbCache.week === week && now - lbCache.at < LB_TTL_MS) return lbCache.rows;
  const rows = await leaderboard(store, week, limit);
  lbCache = { week, at: now, rows };
  return rows;
}

async function streakOf(store, week, uid) {
  const row = await getJSON(store, `lb:${week}:${uid}`, null);
  return row && row.streak ? row.streak : 0;
}

async function award(store, week, uid, name, correct, points, today) {
  const row = await getWeekly(store, week, uid);
  if (name) row.name = name;
  row.total += 1;
  if (correct) {
    row.correct += 1;
    row.points += points;
  }
  if (row.lastDay !== today) {
    const y = new Date(today + "T00:00:00Z");
    y.setUTCDate(y.getUTCDate() - 1);
    const yesterday = y.toISOString().slice(0, 10);
    row.streak = row.lastDay === yesterday ? (row.streak || 0) + 1 : 1;
    row.lastDay = today;
  }
  await putJSON(store, `lb:${week}:${uid}`, row, WEEK_TTL);
  return row;
}

// تقدير عدد التكرار من نص الذكر نفسه (حصن المسلم بيقول "ثلاثاً" و"سبعاً"...)
function shortLabel(text) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (t.length <= 62) return t;
  const cut = t.slice(0, 62);
  const sp = cut.lastIndexOf(" ");
  return (sp > 32 ? cut.slice(0, sp) : cut) + "…";
}

// لو عنوان خانة بيبان زي عنوان خانة قبلها (نفس البداية)، نبدأ عنوانها من أول حرف
// بيفرق بينهم، عشان الشبكة ما تعرضش خانتين شكلهم واحد.
const AR_MARK = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/;

// بنقارن الحروف بس (من غير تشكيل ولا مسافات ولا علامات) عشان نعرف الخانتين اللي
// عنوانهم المقطوع بيتقري زي بعض.
function sigOf(text) {
  const t = String(text || "");
  const chars = [];
  const pos = [];
  for (let k = 0; k < t.length; k++) {
    const ch = t[k];
    if (AR_MARK.test(ch)) continue;
    if (/[\u0621-\u064AA-Za-z0-9]/.test(ch)) { chars.push(ch); pos.push(k); }
  }
  return { sig: chars.join(""), pos };
}

function tailFrom(text, sig, skip) {
  const src = String(text || "");
  let start = sig.pos[Math.min(skip, sig.pos.length - 1)];
  // لو القطع وقع جوّه كلمة، نرجع لأول الكلمة عشان العنوان يبدأ بكلمة كاملة
  if (/[\u0621-\u064A]/.test(src[start - 1] || " ")) {
    const before = src.slice(0, start);
    const sp = before.search(/\s(?=\S*$)/);
    if (sp >= 0) start = sp + 1;
  }
  return src.slice(start).replace(/^[\s،,.:؛…()]+/, "").replace(/[\s،,.:؛…()]+$/, "").trim();
}

// لو خانتين في نفس الباب عنوانهم المقطوع بيتقري زي بعض، بنعيد عنوان واحدة منهم
// يبدأ من أول حرف بيفرق بينهم، عشان الشبكة ما تعرضش خانتين شكلهم واحد.
function distinctLabels(cells) {
  for (let i = 0; i < cells.length; i++) {
    const b = String(cells[i].text || "");
    const sb = sigOf(b);
    const lb = sigOf(shortLabel(b)).sig;
    for (let j = 0; j < i; j++) {
      const a = String(cells[j].text || "");
      const la = sigOf(shortLabel(a)).sig;
      let p = 0;
      while (p < la.length && p < lb.length && la[p] === lb[p]) p++;
      const collide = la === lb || p >= Math.min(la.length, lb.length) * 0.8;
      if (!collide) continue;
      const sa = sigOf(a).sig;
      let L = 0;
      while (L < sa.length && L < sb.sig.length && sa[L] === sb.sig[L]) L++;
      const tailA = tailFrom(a, sigOf(a), L);
      const tailB = tailFrom(b, sb, L);
      let target = cells[i];
      let tail = tailB;
      if (sb.sig.startsWith(sa) && tailA.length >= 6) { target = cells[j]; tail = tailA; }
      else if (tailB.length < 6 && tailA.length >= 6) { target = cells[j]; tail = tailA; }
      if (tail.length >= 6) target.label = "…" + shortLabel(tail).replace(/^…+/, "");
      break;
    }
  }
  return cells;
}

const PREAMBLE = /^الحمد لله وحده\s*[،,]\s*والصلاة والسلام على من لا نبي بعده/;

const TAB_LABEL = {
  morning: "الصباح والمساء",
  sleep: "النوم",
  wake: "الاستيقاظ",
  after_prayer: "بعد الصلاة",
  istighfar: "استغفار",
  tasbih: "تسبيح",
};

// الصلاة على النبي ﷺ كعدّاد مستقل: النص من الكتاب نفسه (زي ما هو) وعدده عشر مرات
const SALAWAT_ENTRY = (() => {
  const list = (ADHKAR.chapters.morning && ADHKAR.chapters.morning.entries) || [];
  const found = list.find((e) => /^اللهم صل وسلم على نبينا محمد/.test(String(e.text || "")));
  return found || { text: "اللهم صل وسلم على نبينا محمد", note: "" };
})();

export function adhkarPayload() {
  return {
    ok: true,
    source: ADHKAR.source,
    chapters: ADHKAR_ORDER.map((id) => {
      const ch = ADHKAR.chapters[id];
      if (!ch) return null;
      const cells = [];
      ch.entries.forEach((e, i) => {
        const parts = splitEntry(e.text);
        parts.forEach((part, j) => {
          // سطر افتتاح الباب في الكتاب مش ذكر بعدد، فمش بيتعرض في القائمة
          if (PREAMBLE.test(part.text)) return;
          cells.push({
            key: partKey(id, i, j, parts.length),
            label: shortLabel(part.text),
            text: part.text,
            count: part.count,
            ref: e.note || "",
          });
        });
      });
      return { id, title: ch.title, tab: TAB_LABEL[id] || ch.title, cells: distinctLabels(cells) };
    }).filter(Boolean).concat([{
      id: "salawat",
      title: "الصلاة على النبي ﷺ",
      tab: "صلِّ على محمد",
      cells: [{
        key: "salawat:0",
        label: shortLabel(SALAWAT_ENTRY.text),
        text: SALAWAT_ENTRY.text,
        count: 10,
        ref: SALAWAT_ENTRY.note || "",
      }],
    }]),
  };
}


// ---------- مواقيت الصلاة: AlAdhan، من غير أي مفتاح ----------
const PRAYER_CACHE_TTL = 60 * 60 * 12;
const CAIRO = { lat: 30.0444, lon: 31.2357 };
const METHOD_NAMES = {
  5: "الهيئة المصرية العامة للمساحة",
  4: "جامعة أم القرى",
  3: "رابطة العالم الإسلامي",
  2: "الجمعية الإسلامية بأمريكا الشمالية",
  1: "جامعة العلوم الإسلامية بكراتشي",
  0: "شيعي إثنا عشري",
};

function cleanTime(v) {
  return String(v || "").split(" ")[0].trim();
}

async function fetchPrayerTimes(env, cfg, lat, lon, date) {
  const method = Number((cfg && cfg.prayer && cfg.prayer.method) || 5);
  const [y, m, d] = date.split("-");
  const url =
    `https://api.aladhan.com/v1/timings/${d}-${m}-${y}` +
    `?latitude=${lat}&longitude=${lon}&method=${method}`;
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error("aladhan " + res.status);
  const j = await res.json();
  const t = j && j.data && j.data.timings;
  if (!t) throw new Error("aladhan payload");
  const h = j.data.date && j.data.date.hijri;
  return {
    date,
    times: {
      fajr: cleanTime(t.Fajr),
      sunrise: cleanTime(t.Sunrise),
      dhuhr: cleanTime(t.Dhuhr),
      asr: cleanTime(t.Asr),
      maghrib: cleanTime(t.Maghrib),
      isha: cleanTime(t.Isha),
    },
    hijri: h ? `${h.day} ${h.month.ar} ${h.year}` : "",
    method,
    methodName: METHOD_NAMES[method] || "طريقة رقم " + method,
    source: "AlAdhan (api.aladhan.com)",
  };
}

// هدف العدّاد: المستخدم يختار 33 أو 99 أو 100 أو 1000 (أو عدد الذكر نفسه من
// المصدر)، والعدّاد بيقف عند الهدف اللي اتختار ومش بيعدّيه أبداً.
const FREE_TARGETS = [33, 99, 100, 1000];
let ADHKAR_TARGETS = null;
function adhkarTargets() {
  if (!ADHKAR_TARGETS) {
    ADHKAR_TARGETS = {};
    adhkarPayload().chapters.forEach((ch) => {
      ch.cells.forEach((c) => { ADHKAR_TARGETS[c.key] = c.count; });
    });
  }
  return ADHKAR_TARGETS;
}
// الأدعية: العدّاد بس للدعاء اللي فيه عدد مذكور في الكتاب، وهدفه هو العدد ده
let DUA_TARGETS = null;
function duaTargets() {
  if (!DUA_TARGETS) {
    DUA_TARGETS = {};
    DUAS.chapters.forEach((ch) => {
      ch.entries.forEach((e, i) => {
        const n = countOf(e.text);
        if (n > 1) DUA_TARGETS["dua:" + ch.id + ":" + i] = n;
      });
    });
  }
  return DUA_TARGETS;
}
function sourceTarget(k) {
  if (isPrayerKey(k)) return prayerPartTarget(k);
  return adhkarTargets()[k] || duaTargets()[k] || 0;
}
function isDuaKey(k) {
  return !!duaTargets()[k];
}
function allowedTargets(k) {
  const own = sourceTarget(k);
  if (isPrayerKey(k)) return [own];
  if (isDuaKey(k)) return [own];
  const out = FREE_TARGETS.slice();
  if (own && out.indexOf(own) < 0) out.push(own);
  return own ? out : FREE_TARGETS;
}
function tasbihTarget(k, st) {
  const own = sourceTarget(k);
  const chosen = Number(st.targets[k]);
  if (chosen && allowedTargets(k).indexOf(chosen) >= 0) return chosen;
  return own || (k === "free" ? 33 : 0);
}

// نقاط الأذكار: الذكر اللي بيوصل هدفه بياخد نقاط، بس مرة واحدة في اليوم لكل ذكر،
// وبحد أقصى يومي عشان الشبكة ما تتلعبش بالدوس السريع.
const ADHKAR_POINTS = 2;
const ADHKAR_DAILY_CAP = 20;
function adhkarDayKey(today, uid) {
  return `ad:${today.date}:${uid}`;
}
async function adhkarDay(store, today, uid) {
  const st = (await getJSON(store, adhkarDayKey(today, uid), null)) || { cells: {}, points: 0 };
  const points = Number(st.points || 0);
  return { cells: st.cells || {}, points, left: Math.max(0, ADHKAR_DAILY_CAP - points), cap: ADHKAR_DAILY_CAP };
}
async function awardOnce(store, today, uid, name, key, points) {
  const st = await adhkarDay(store, today, uid);
  if (st.cells[key] !== undefined) {
    return { awarded: 0, points: st.points, left: st.left, cap: st.cap, repeat: true };
  }
  const gain = Math.min(Math.max(0, Number(points) || 0), st.left);
  st.cells[key] = gain;
  st.points += gain;
  await putJSON(store, adhkarDayKey(today, uid), { cells: st.cells, points: st.points }, DAY_TTL);
  if (gain > 0) await addBonusPoints(store, today.week, uid, name, gain, today.date);
  return { awarded: gain, points: st.points, left: Math.max(0, st.cap - st.points), cap: st.cap, repeat: false };
}

function minsOf(hhmm) {
  const p = String(hhmm || "").split(":");
  const h = Number(p[0]);
  const m = Number(p[1]);
  return isFinite(h) && isFinite(m) ? h * 60 + m : -1;
}
function cairoNowMinutes() {
  try {
    const s = new Date().toLocaleTimeString("en-GB", { timeZone: "Africa/Cairo", hour12: false });
    return minsOf(s.slice(0, 5));
  } catch (e) {
    return -1;
  }
}

// ورقة الفتح: نصوص قصيرة من حصن المسلم بس (أذكار وأدعية)، من غير أي مصدر تاني
let OPEN_POOL = null;
function openCardPool() {
  if (OPEN_POOL) return OPEN_POOL;
  const out = [];
  const push = (text, note, kind, from) => {
    const t = String(text || "").trim();
    if (t.length < 18 || t.length > 130) return;
    if (/[{}]/.test(t)) return;            // الآيات الطويلة مش مناسبة لورقة قصيرة
    out.push({ text: t, note: String(note || ""), kind, from });
  };
  ADHKAR_ORDER.forEach((id) => {
    const ch = ADHKAR.chapters[id];
    if (!ch) return;
    ch.entries.forEach((e) => push(e.text, e.note, "ذكر", ch.title));
  });
  DUAS.chapters.forEach((ch) => {
    ch.entries.forEach((e) => push(e.text, e.note, "دعاء", ch.title));
  });
  const seen = new Set();
  OPEN_POOL = out.filter((x) => {
    if (seen.has(x.text)) return false;
    seen.add(x.text);
    return true;
  });
  return OPEN_POOL;
}

// خانات أذكار بعد الصلاة (أجزاء المهمة) — هدف كل جزء ثابت من المصدر
let AP_CELLS = null;
function afterPrayerCells() {
  if (!AP_CELLS) {
    const ch = adhkarPayload().chapters.find((x) => x.id === "after_prayer");
    AP_CELLS = (ch ? ch.cells : []).map((x) => ({ key: x.key, count: x.count }));
  }
  return AP_CELLS;
}
function prayerPartTarget(k) {
  const parts = String(k).split(":");
  if (parts.length < 3 || parts[0] !== "ap") return 0;
  const cellKey = parts.slice(2).join(":");
  const cell = afterPrayerCells().find((x) => x.key === cellKey);
  return cell ? cell.count : 0;
}
function prayerOf(k) {
  const parts = String(k).split(":");
  return parts[0] === "ap" ? parts[1] : "";
}
function prayerSetDone(counts, prayer) {
  const cells = afterPrayerCells();
  if (!cells.length) return false;
  return cells.every((cell) => Number(counts[prayerKey(prayer, cell.key)] || 0) >= cell.count);
}
function prayerSetProgress(counts, prayer) {
  const cells = afterPrayerCells();
  let done = 0;
  cells.forEach((cell) => { if (Number(counts[prayerKey(prayer, cell.key)] || 0) >= cell.count) done += 1; });
  return { done, total: cells.length };
}

// ---------- حالة المستخدم (موقعه ومواقيته) ----------
function userKey(uid) { return `u:${uid}`; }
async function userState(store, uid) {
  return (await getJSON(store, userKey(uid), null)) || {};
}
async function saveUserState(store, uid, patch) {
  const cur = await userState(store, uid);
  const next = Object.assign({}, cur, patch);
  await putJSON(store, userKey(uid), next, 60 * 60 * 24 * 60);
  return next;
}

export async function handleMiniApi(env, cfg, store, path, body) {
  const tgUser = await verifyInitData(body.initData, env.TELEGRAM_TOKEN);
  if (!tgUser.ok) return { ok: false, error: tgUser.error };

  const uid = String(tgUser.user.id);
  const name = [tgUser.user.first_name, tgUser.user.last_name].filter(Boolean).join(" ") || "لاعب";
  const today = cairoDate();
  const row = await getWeekly(store, today.week, uid);

  if (path === "/api/question") {
    const dayState = await getJSON(store, `qz:${today.date}:${uid}`, { answers: 0, ids: [], daily: "", served: [] });
    const level = Number(body.level || 0);
    let q = null;
    let isDaily = false;
    if (!level && !dayState.daily) {
      q = dailyQuestion(cfg, today.date);
      isDaily = !!q;
    }
    if (!q) {
      const bank = visibleBank(cfg);
      const pool = bank.filter((x) => !dayState.ids.includes(x.id) && (!level || x.level === level));
      const fallback = bank.filter((x) => !dayState.ids.includes(x.id));
      const list = pool.length ? pool : fallback.length ? fallback : bank;
      q = list[Math.floor(Math.random() * list.length)] || null;
    }
    if (!q) return { ok: true, points: row.points, streak: row.streak || 0, question: null, message: "مفيش أسئلة جاهزة." };
    dayState.served = [...new Set([...(dayState.served || []), q.id])].slice(-60);
    await putJSON(store, `qz:${today.date}:${uid}`, dayState, DAY_TTL);
    const rank = await rankOf(store, today.week, uid);
    return {
      ok: true,
      points: row.points,
      streak: row.streak || 0,
      rankTitle: rankTitle(row.points),
      nextRank: nextRank(row.points),
      rank: rank ? rank.rank : null,
      isDaily,
      question: { id: q.id, level: q.level, q: q.q, options: q.options },
    };
  }

  if (path === "/api/answer") {
    const q = byId(cfg, String(body.qid || ""));
    if (!q) return { ok: false, error: "سؤال مش معروف" };
    const key = `qz:${today.date}:${uid}`;
    const state = await getJSON(store, key, { answers: 0, ids: [], daily: "", served: [] });
    if (state.ids.includes(q.id)) return { ok: false, error: "جاوبت السؤال ده خلاص" };
    if (Array.isArray(state.served) && state.served.length && !state.served.includes(q.id)) {
      return { ok: false, error: "السؤال ده مش من ضمن اللي اتعرض عليك" };
    }
    if (state.answers >= cfg.limits.quizAnswersPerDay) return { ok: false, error: `جاوبت ${cfg.limits.quizAnswersPerDay} سؤال النهاردة، كمّل بكرة` };

    const global = await getNum(store, `gq:${today.date}`);
    if (global >= cfg.limits.quizAnswersPerDay * 50) return { ok: false, error: "المسابقة وصلت حدّها النهاردة" };

    const choice = Number(body.choice);
    const correct = choice === q.answer;
    const gain = pointsFor(q);
    const isDaily = dailyQuestion(cfg, today.date)?.id === q.id;

    state.answers += 1;
    state.ids.push(q.id);
    if (isDaily) state.daily = q.id;
    await putJSON(store, key, state, DAY_TTL);
    await store.put(`gq:${today.date}`, String(global + 1), DAY_TTL);

    const updated = await award(store, today.week, uid, name, correct, gain, today.date);
    const rank = await rankOf(store, today.week, uid);
    return {
      ok: true,
      correct,
      answer: q.answer,
      answerText: q.options[q.answer],
      source: q.source,
      gain: correct ? gain : 0,
      points: updated.points,
      streak: updated.streak || 0,
      rankTitle: rankTitle(updated.points),
      nextRank: nextRank(updated.points),
      rank: rank ? rank.rank : null,
      answersToday: state.answers,
      answersCap: cfg.limits.quizAnswersPerDay,
    };
  }

  if (path === "/api/adhkar") {
    return adhkarPayload();
  }

  if (path === "/api/tasbih") {
    const key = `tb:${uid}`;
    const st = (await getJSON(store, key, null)) || { counts: {}, targets: {} };
    st.counts = st.counts || {};
    st.targets = st.targets || {};
    const action = String(body.action || "state");
    const k = String(body.key || "free").slice(0, 40);
    const t = Number(body.target);
    if (t && allowedTargets(k).indexOf(t) >= 0) st.targets[k] = t;
    const target = tasbihTarget(k, st);
    let award = { awarded: 0 };
    if (action === "inc") {
      const cur = Math.max(0, Number(st.counts[k] || 0));
      st.counts[k] = target ? Math.min(target, cur + 1) : cur;
      // النقاط بتتحسب هنا في السيرفر لما العدّاد يوصل هدفه — مش بطلب من العميل
      if (target && st.counts[k] >= target) {
        if (isPrayerKey(k)) {
          const prayer = prayerOf(k);
          if (prayerSetDone(st.counts, prayer)) {
            award = await awardOnce(store, today, uid, name, prayerSetKey(prayer), PRAYER_SET_POINTS);
            award.set = prayer;
          }
        } else {
          award = await awardOnce(store, today, uid, name, k, ADHKAR_POINTS);
        }
      }
    } else if (action === "reset") {
      st.counts[k] = 0;
    }
    // أي عدد محفوظ قبل كده وعدّى هدفه بيتقصّر للهدف بدل ما يتعرض زي ما هو
    Object.keys(st.counts).forEach((kk) => {
      const tt = tasbihTarget(kk, st);
      if (tt && Number(st.counts[kk]) > tt) st.counts[kk] = tt;
    });
    if (action !== "state") await putJSON(store, key, st, 60 * 60 * 24 * 365);
    const day = await adhkarDay(store, today, uid);
    const fresh = award.awarded > 0 ? await getWeekly(store, today.week, uid) : row;
    return {
      ok: true,
      counts: st.counts,
      targets: st.targets,
      award,
      day: { points: day.points, left: day.left, cap: day.cap },
      points: fresh.points,
      rankTitle: rankTitle(fresh.points),
      nextRank: nextRank(fresh.points),
    };
  }

  // قائمة أبواب الأدعية: عناوين وأعداد بس، عشان الصفحة تفضل خفيفة
  if (path === "/api/duas") {
    return {
      ok: true,
      source: DUAS.source,
      chapters: DUAS.chapters.map((ch) => ({ id: ch.id, title: ch.title, count: ch.entries.length })),
    };
  }

  // نصوص باب واحد من الأدعية لما المستخدم يفتحه
  if (path === "/api/dua") {
    const id = String(body.ch || "").slice(0, 12);
    const ch = DUAS.chapters.find((x) => x.id === id);
    if (!ch) return { ok: false, error: "الباب مش موجود" };
    return {
      ok: true,
      source: DUAS.source,
      chapter: {
        id: ch.id,
        title: ch.title,
        entries: ch.entries.map((e, i) => ({
          key: "dua:" + ch.id + ":" + i,
          text: e.text,
          note: e.note,
          count: countOf(e.text),
        })),
      },
    };
  }

  // ---------- مهام اليوم: أذكار بعد كل صلاة + ورد الختمة ----------
  if (path === "/api/tasks") {
    const us = await userState(store, uid);
    const tb = (await getJSON(store, `tb:${uid}`, null)) || { counts: {}, targets: {} };
    const counts = tb.counts || {};
    let times = (us.day === today.date && us.times) ? us.times : null;
    if (!times) {
      const lat = Number(us.lat);
      const lon = Number(us.lon);
      const cacheKey = (isFinite(lat) && isFinite(lon))
        ? `pr:${lat.toFixed(2)},${lon.toFixed(2)},${today.date}`
        : `pr:${CAIRO.lat.toFixed(2)},${CAIRO.lon.toFixed(2)},${today.date}`;
      const cached = await getJSON(store, cacheKey, null);
      if (cached && cached.times) times = cached.times;
    }
    const nowMin = cairoNowMinutes();
    const tasks = PRAYERS.map((pr) => {
      const at = times ? times[pr.id] || "" : "";
      const prog = prayerSetProgress(counts, pr.id);
      const done = prog.total > 0 && prog.done >= prog.total;
      let state = "upcoming";
      if (done) state = "done";
      else if (at && nowMin >= minsOf(at)) state = "open";
      return { id: pr.id, name: pr.name, at, state, done: prog.done, total: prog.total, points: PRAYER_SET_POINTS };
    });
    const khRec = await getJSON(store, `kh:${uid}`, null);
    return {
      ok: true,
      day: today.date,
      hasTimes: !!times,
      tasks,
      khatma: khatmaToday(khRec, today.date),
      khatmaPoints: KHATMA_POINTS,
      points: row.points,
      rankTitle: rankTitle(row.points),
    };
  }

  // ---------- ختمة القرآن ----------
  if (path === "/api/khatma") {
    const kkey = `kh:${uid}`;
    const rec = await getJSON(store, kkey, null);
    const action = String(body.action || "state");
    if (action === "start") {
      const plan = pagesPerDayFor(body.days);
      const fresh = { startDate: today.date, days: plan.days, readPages: 0, lastDone: "" };
      await putJSON(store, kkey, fresh, 60 * 60 * 24 * 400);
      return { ok: true, khatma: khatmaToday(fresh, today.date) };
    }
    if (action === "reset") {
      await store.del(kkey);
      return { ok: true, khatma: { active: false } };
    }
    if (action === "done") {
      if (!rec) return { ok: false, error: "مفيش ختمة شغالة" };
      const st = khatmaToday(rec, today.date);
      if (st.doneToday) return { ok: true, khatma: st, award: { awarded: 0, repeat: true }, points: row.points };
      const next = Object.assign({}, rec, {
        readPages: Math.min(QURAN_PAGES, Number(rec.readPages || 0) + st.pagesToday),
        lastDone: today.date,
      });
      await putJSON(store, kkey, next, 60 * 60 * 24 * 400);
      const award = await awardOnce(store, today, uid, name, `khatma:${today.date}`, KHATMA_POINTS);
      const fresh = award.awarded > 0 ? await getWeekly(store, today.week, uid) : row;
      return { ok: true, khatma: khatmaToday(next, today.date), award, points: fresh.points };
    }
    return { ok: true, khatma: khatmaToday(rec, today.date) };
  }

  // ---------- الإعدادات ----------
  if (path === "/api/settings") {
    const us = await userState(store, uid);
    let openCard = us.openCard !== false;
    if (String(body.action || "get") === "set") {
      openCard = body.openCard !== false;
      await saveUserState(store, uid, { openCard });
    }
    return { ok: true, settings: { openCard } };
  }

  // ---------- ورقة الفتح: ذكر أو دعاء قصير من المصادر اللي اتأكدنا منها ----------
  if (path === "/api/open") {
    const us = await userState(store, uid);
    if (us.openCard === false) return { ok: true, enabled: false };
    const n = Number(us.openCount || 0) + 1;
    await saveUserState(store, uid, { openCount: n });
    const pool = openCardPool();
    const item = pool.length ? pool[n % pool.length] : null;
    return { ok: true, enabled: true, item };
  }

  if (path === "/api/prayer") {
    const lat = Number(body.lat);
    const lon = Number(body.lon);
    const okLat = Number.isFinite(lat) && Math.abs(lat) <= 90;
    const okLon = Number.isFinite(lon) && Math.abs(lon) <= 180;
    const useLat = okLat ? lat : CAIRO.lat;
    const useLon = okLon ? lon : CAIRO.lon;
    const fallback = !(okLat && okLon);
    const key = `pr:${useLat.toFixed(2)},${useLon.toFixed(2)},${today.date}`;
    let data = null;
    const cached = await getJSON(store, key, null);
    if (cached && cached.times && cached.times.fajr) data = cached;
    if (!data) {
      try {
        data = await fetchPrayerTimes(env, cfg, useLat, useLon, today.date);
        await putJSON(store, key, data, PRAYER_CACHE_TTL);
      } catch (e) {
        return { ok: false, error: "المواقيت مش متاحة دلوقتي" };
      }
    }
    // بنحفظ موقع المستخدم ومواقيته عشان المهام والكرون يستخدموها من غير أي طلب جديد
    await registerUser(store, uid, { name });
    await saveUserState(store, uid, {
      lat: fallback ? null : Number(useLat.toFixed(3)),
      lon: fallback ? null : Number(useLon.toFixed(3)),
      day: today.date,
      times: data.times,
      city: fallback ? "القاهرة" : "موقعك الحالي",
    });
    return { ok: true, fallback, city: fallback ? "القاهرة" : "موقعك الحالي", ...data };
  }

  if (path === "/api/top") {
    const rows = await topRows(store, today.week, 20);
    const mine = await rankOf(store, today.week, uid);
    return {
      ok: true,
      points: row.points,
      streak: row.streak || 0,
      rankTitle: rankTitle(row.points),
      rank: mine ? mine.rank : null,
      players: rows.length,
      rows: rows.map((r) => ({
        k: shortKey(r.uid),
        name: r.name,
        points: r.points,
        me: r.uid === uid,
        rankTitle: rankTitle(r.points),
      })),
    };
  }

  return { ok: false, error: "مسار مش معروف" };
}
