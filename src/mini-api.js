// واجهة التطبيق المصغّر (Mini App): التحقق من تليجرام، الأسئلة، الإجابات، المتصدرين.
// كل الطلبات لازم تكون موقعة بـ initData من تليجرام، عشان محدش يزوّر user id أو نقط.

import { getJSON, putJSON, getNum } from "./store.js";
import { cairoDate } from "./time.js";
import { dailyQuestion, byId, pointsFor, visibleBank, getWeekly, leaderboard } from "./features/quiz.js";
import { ADHKAR } from "./data/adhkar.js";
import { ADHKAR_ORDER } from "./features/adhkar.js";

const DAY_TTL = 60 * 60 * 48;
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
    if (row.lastDay === today) {
      // نفس اليوم: المتتالية ثابتة
    } else {
      const y = new Date(today + "T00:00:00Z");
      y.setUTCDate(y.getUTCDate() - 1);
      const yesterday = y.toISOString().slice(0, 10);
      row.streak = row.lastDay === yesterday ? (row.streak || 0) + 1 : 1;
      row.lastDay = today;
    }
  }
  await putJSON(store, `lb:${week}:${uid}`, row, WEEK_TTL);
  return row;
}

// تقدير عدد التكرار من نص الذكر نفسه (حصن المسلم بيقول "ثلاثاً" و"سبعاً"...)
function countFor(text) {
  const t = String(text || "");
  if (/أربع(اً|ا|ة)?\s*وثلاثين|أربعاً وثلاثين/.test(t)) return 34;
  if (/ثلاث(اً|ا)?\s*وثلاثين|ثلاثاً وثلاثين/.test(t)) return 33;
  if (/مائة|مئة/.test(t)) return 100;
  if (/سبع(اً|ا| مرات)/.test(t)) return 7;
  if (/عشر(ة)? مرات|عشر مرات/.test(t)) return 10;
  if (/ثلاث(اً|ا)?( مرات)?\b|ثلاث مرات/.test(t)) return 3;
  if (/مرتين|مرّتين/.test(t)) return 2;
  return 1;
}

function adhkarPayload() {
  return {
    ok: true,
    chapters: ADHKAR_ORDER.map((id) => {
      const ch = ADHKAR.chapters[id];
      if (!ch) return null;
      return {
        id,
        title: ch.title,
        entries: ch.entries.map((e) => ({ text: e.text, count: countFor(e.text) })),
      };
    }).filter(Boolean),
    source: ADHKAR.source,
  };
}

export async function handleMiniApi(env, cfg, store, path, body) {
  const tgUser = await verifyInitData(body.initData, env.TELEGRAM_TOKEN);
  if (!tgUser.ok) return { ok: false, error: tgUser.error };

  const uid = String(tgUser.user.id);
  const name = [tgUser.user.first_name, tgUser.user.last_name].filter(Boolean).join(" ") || "لاعب";
  const today = cairoDate();
  const row = await getWeekly(store, today.week, uid);

  if (path === "/api/question") {
    const dayState = await getJSON(store, `qz:${today.date}:${uid}`, { answers: 0, ids: [], daily: "" });
    let q = null;
    let isDaily = false;
    if (!dayState.daily) {
      q = dailyQuestion(cfg, today.date);
      isDaily = !!q;
    }
    if (!q) {
      const bank = visibleBank(cfg);
      const pool = bank.filter((x) => !dayState.ids.includes(x.id));
      q = pool.length ? pool[Math.floor(Math.random() * pool.length)] : bank[Math.floor(Math.random() * bank.length)] || null;
    }
    if (!q) return { ok: true, points: row.points, streak: row.streak || 0, question: null, message: "مفيش أسئلة جاهزة." };
    return {
      ok: true,
      points: row.points,
      streak: row.streak || 0,
      isDaily,
      question: { id: q.id, level: q.level, q: q.q, options: q.options },
    };
  }

  if (path === "/api/answer") {
    const q = byId(cfg, String(body.qid || ""));
    if (!q) return { ok: false, error: "سؤال مش معروف" };
    const key = `qz:${today.date}:${uid}`;
    const state = await getJSON(store, key, { answers: 0, ids: [], daily: "" });
    if (state.ids.includes(q.id)) return { ok: false, error: "جاوبت السؤال ده خلاص" };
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
    return {
      ok: true,
      correct,
      answer: q.answer,
      answerText: q.options[q.answer],
      source: q.source,
      gain: correct ? gain : 0,
      points: updated.points,
      streak: updated.streak || 0,
    };
  }

  if (path === "/api/adhkar") {
    return adhkarPayload();
  }

  if (path === "/api/tasbih") {
    const key = `tb:${uid}`;
    const cur = (await getJSON(store, key, { count: 0, target: 33 })) || { count: 0, target: 33 };
    const action = String(body.action || "state");
    if (action === "inc") {
      cur.count = Math.max(0, Number(cur.count || 0) + 1);
    } else if (action === "reset") {
      cur.count = 0;
    }
    if (body.target && [33, 99, 100, 1000].includes(Number(body.target))) cur.target = Number(body.target);
    if (action !== "state") await putJSON(store, key, cur, 60 * 60 * 24 * 365);
    return { ok: true, count: cur.count, target: cur.target };
  }

  if (path === "/api/top") {
    const rows = await leaderboard(store, today.week, 10);
    return {
      ok: true,
      points: row.points,
      streak: row.streak || 0,
      rows: rows.map((r) => ({ name: r.name, points: r.points, me: r.uid === uid })),
    };
  }

  return { ok: false, error: "مسار مش معروف" };
}
