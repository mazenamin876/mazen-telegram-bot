// كرون المواقيت: بيبعت رسالة تليجرام لما يدخل وقت صلاة، وبيوجّه لأذكار الصلاة دي.
// مفيش أي طلب لـ AlAdhan من هنا: بنستخدم المواقيت المحفوظة لكل مستخدم من آخر فتحة للتطبيق.

import { getJSON, putJSON } from "../store.js";
import { cairoDate } from "../time.js";
import { telegram } from "../telegram.js";
import { PRAYERS } from "./tasks.js";

export const INDEX_KEY = "idx:users";
const NOTIFY_WINDOW_MIN = 12; // الكرون كل 5 دقايق، فالنافذة 12 دقيقة تضمن إننا ما نفوّتش صلاة

function minsOf(hhmm) {
  const p = String(hhmm || "").split(":");
  const h = Number(p[0]);
  const m = Number(p[1]);
  return isFinite(h) && isFinite(m) ? h * 60 + m : -1;
}

function cairoNowMinutes(date = new Date()) {
  try {
    const s = date.toLocaleTimeString("en-GB", { timeZone: "Africa/Cairo", hour12: false });
    return minsOf(s.slice(0, 5));
  } catch (e) {
    return -1;
  }
}

export async function registerUser(store, uid, patch = {}) {
  const idx = (await getJSON(store, INDEX_KEY, null)) || { users: {} };
  idx.users = idx.users || {};
  const cur = idx.users[String(uid)] || {};
  const next = Object.assign({}, cur, patch);
  const changed = JSON.stringify(cur) !== JSON.stringify(next);
  if (changed) {
    idx.users[String(uid)] = next;
    await putJSON(store, INDEX_KEY, idx, 60 * 60 * 24 * 90);
  }
  return changed;
}

export async function listUsers(store) {
  const idx = (await getJSON(store, INDEX_KEY, null)) || { users: {} };
  return idx.users || {};
}

export function prayerMessage(prayerName) {
  return (
    "🕌 <b>حان وقت " + prayerName + "</b>\n" +
    "أذكار بعد الصلاة جاهزة — افتح التطبيق وكمّل الورد بتاعك."
  );
}

// بيرجع ملخص التشغيل (للاختبارات وللوج)
export async function runPrayerCron(env, store, now = new Date()) {
  const today = cairoDate(now);
  const nowMin = cairoNowMinutes(now);
  const users = await listUsers(store);
  const appUrl = (env && env.APP_ORIGIN ? env.APP_ORIGIN : "https://mazen-bot.mazenamin876.workers.dev") + "/app";
  let sent = 0;
  let skipped = 0;
  let blocked = 0;

  // مواقيت القاهرة المحفوظة: بديل للمستخدمين اللي لسه ما فتحوش التطبيق النهارده
  const cairoKey = `pr:30.04,31.24,${today.date}`;
  let cairoTimes = null;
  let cairoChecked = false;

  for (const uid of Object.keys(users)) {
    const meta = users[uid] || {};
    if (meta.blocked) { blocked += 1; continue; }
    const u = await getJSON(store, `u:${uid}`, null);
    let times = u && u.day === today.date ? u.times : null;
    if (!times) {
      if (!cairoChecked) {
        const cached = await getJSON(store, cairoKey, null);
        cairoTimes = cached && cached.times ? cached.times : null;
        cairoChecked = true;
      }
      times = cairoTimes;
    }
    if (!times) { skipped += 1; continue; }
    const already = (u && u.sent) || {};
    let changed = false;
    for (const pr of PRAYERS) {
      const at = minsOf(times[pr.id]);
      if (at < 0) continue;
      const due = nowMin >= at && nowMin - at <= NOTIFY_WINDOW_MIN;
      if (!due) continue;
      if (already[pr.id] === today.date) continue;
      try {
        const tg = telegram(env);
        await tg.sendMessage(uid, prayerMessage(pr.name), {
          reply_markup: {
            inline_keyboard: [[{ text: "افتح أذكار " + pr.name, web_app: { url: appUrl } }]],
          },
        });
        already[pr.id] = today.date;
        changed = true;
        sent += 1;
      } catch (err) {
        const msg = String(err && err.message ? err.message : err);
        if (/blocked|chat not found|user is deactivated|forbidden/i.test(msg)) {
          // المستخدم قافل البوت — بنسجله وبنبطّل نبعتله من غير أي إزعاج
          await registerUser(store, uid, { blocked: true });
          blocked += 1;
        }
      }
    }
    if (changed) await putJSON(store, `u:${uid}`, Object.assign({}, u || { day: today.date, times }, { sent: already }), 60 * 60 * 24 * 60);
  }
  return { day: today.date, users: Object.keys(users).length, sent, skipped, blocked };
}
