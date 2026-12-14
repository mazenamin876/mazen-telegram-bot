import { QUIZ } from "../data/quiz.js";
import { getJSON, putJSON } from "../store.js";
import { esc } from "../text.js";

const WEEK_TTL = 60 * 60 * 24 * 14;

export function pointsFor(question) {
  return question.level; // سهل ١، متوسط ٢، صعب ٣
}

export function visibleBank(cfg) {
  return cfg.quiz.showDraft ? QUIZ : QUIZ.filter((q) => q.status === "reviewed");
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// نفس السؤال لكل الناس في نفس اليوم، وبيتغير كل يوم.
export function dailyQuestion(cfg, dateStr) {
  const bank = visibleBank(cfg);
  if (!bank.length) return null;
  return bank[hash(dateStr) % bank.length];
}

export function byId(cfg, id) {
  return visibleBank(cfg).find((q) => q.id === id) || null;
}

export function randomForLevel(cfg, level) {
  const pool = visibleBank(cfg).filter((q) => q.level === level);
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function renderQuestion(question, { isDaily = false } = {}) {
  const tag = isDaily ? "سؤال اليوم" : ["سهل", "متوسط", "صعب"][question.level - 1] || "";
  const head = `🎯 <b>${esc(tag)}</b>\n`;
  return head + esc(question.q);
}

export function questionKeyboard(question) {
  return question.options.map((opt, i) => [
    { text: opt, callback_data: `q:ans:${question.id}:${i}` },
  ]);
}

export async function getWeekly(store, week, uid) {
  return await getJSON(store, `lb:${week}:${uid}`, { name: "", points: 0, correct: 0, total: 0 });
}

export async function addPoints(store, week, uid, name, correct, points) {
  const row = await getWeekly(store, week, uid);
  if (name) row.name = name;
  row.total += 1;
  if (correct) {
    row.correct += 1;
    row.points += points;
  }
  await putJSON(store, `lb:${week}:${uid}`, row, WEEK_TTL);
  return row;
}

// نقاط زيادة (زي نقاط الأذكار) من غير ما تلمس عدّاد إجابات المسابقة
export async function addBonusPoints(store, week, uid, name, points, today) {
  const row = await getWeekly(store, week, uid);
  if (name) row.name = name;
  row.points += Math.max(0, Number(points) || 0);
  if (today && row.lastDay !== today) {
    const y = new Date(today + "T00:00:00Z");
    y.setUTCDate(y.getUTCDate() - 1);
    const yesterday = y.toISOString().slice(0, 10);
    row.streak = row.lastDay === yesterday ? (row.streak || 0) + 1 : 1;
    row.lastDay = today;
  }
  await putJSON(store, `lb:${week}:${uid}`, row, WEEK_TTL);
  return row;
}

export async function leaderboard(store, week, limit = 10) {
  const prefix = `lb:${week}:`;
  const keys = await store.list(prefix, 200);
  const rows = [];
  for (const key of keys) {
    const row = await getJSON(store, key, null);
    if (row) rows.push({ uid: key.slice(prefix.length), ...row });
  }
  rows.sort((a, b) => b.points - a.points || b.correct - a.correct);
  return rows.slice(0, limit);
}

export async function rankOf(store, week, uid) {
  const prefix = `lb:${week}:`;
  const keys = await store.list(prefix, 200);
  const rows = [];
  for (const key of keys) {
    const row = await getJSON(store, key, null);
    if (row) rows.push({ uid: key.slice(prefix.length), ...row });
  }
  rows.sort((a, b) => b.points - a.points || b.correct - a.correct);
  const idx = rows.findIndex((r) => r.uid === String(uid));
  return idx >= 0 ? { rank: idx + 1, points: rows[idx].points } : null;
}
