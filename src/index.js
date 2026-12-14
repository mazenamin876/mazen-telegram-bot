import { loadConfig } from "./config.js";
import { createStore, getNum, getJSON, putJSON } from "./store.js";
import { telegram } from "./telegram.js";
import { cairoDate } from "./time.js";
import { chunk, esc } from "./text.js";
import { CITIES, DEFAULT_CITY, CITY_ORDER } from "./data/cities.js";
import * as C from "./copy.js";
import { fetchTimings, renderPrayer } from "./features/prayer.js";
import { chapterMenuRows, renderChapter } from "./features/adhkar.js";
import { runModelFeature } from "./features/model.js";
import { chat } from "./providers/index.js";
import { renderMiniApp } from "./miniapp.js";
import { handleMiniApi } from "./mini-api.js";
import { runPrayerCron, registerUser } from "./features/cron.js";
import {
  dailyQuestion,
  byId,
  randomForLevel,
  pointsFor,
  renderQuestion,
  questionKeyboard,
  addPoints,
  leaderboard,
  rankOf,
} from "./features/quiz.js";

const DAY_TTL = 60 * 60 * 48;
const STATE_TTL = 60 * 30;

// ---------------- لوحات ----------------

function menuKeyboard() {
  return [
    [{ text: "🕌 مواقيت الصلاة", callback_data: "prayer" }, { text: "📿 الأذكار", callback_data: "adhkar" }],
    [{ text: "📝 تلخيص", callback_data: "f:sum" }, { text: "🌍 ترجمة", callback_data: "f:trans" }],
    [{ text: "📄 سيرة / رسالة", callback_data: "cv" }, { text: "✍️ تصحيح", callback_data: "f:proof" }],
    [{ text: "🎯 مسابقة", callback_data: "quiz" }, { text: "🏆 المتصدرين", callback_data: "top" }],
    [{ text: "📍 مدينتي", callback_data: "city" }],
  ];
}

function cityKeyboard() {
  const rows = [];
  for (let i = 0; i < CITY_ORDER.length; i += 2) {
    rows.push(
      CITY_ORDER.slice(i, i + 2).map((key) => ({ text: CITIES[key].name, callback_data: `city:${key}` }))
    );
  }
  rows.push([{ text: "رجوع", callback_data: "menu" }]);
  return rows;
}

function cvKeyboard() {
  return [
    [{ text: "سيرة ذاتية", callback_data: "cv:resume" }, { text: "رسالة تعريف", callback_data: "cv:cover" }],
    [{ text: "رجوع", callback_data: "menu" }],
  ];
}

function quizKeyboard(appUrl) {
  const rows = [];
  if (appUrl) rows.push([{ text: "🎮 العب في التطبيق", web_app: { url: appUrl } }]);
  return rows.concat([
    [{ text: "سؤال اليوم", callback_data: "q:daily" }],
    [
      { text: "سهل", callback_data: "q:lvl:1" },
      { text: "متوسط", callback_data: "q:lvl:2" },
      { text: "صعب", callback_data: "q:lvl:3" },
    ],
    [{ text: "🏆 المتصدرين", callback_data: "top" }, { text: "رجوع", callback_data: "menu" }],
  ]);
}

// ---------------- أدوات ----------------

async function sendMenu(tg, chatId, name) {
  await tg.sendMessage(chatId, C.menu(name), { reply_markup: { inline_keyboard: menuKeyboard() } });
}

async function setState(store, uid, mode) {
  await store.put(`s:${uid}`, mode, STATE_TTL);
}

async function takeQuota(store, cfg, uid, today) {
  const userKey = `u:${today}:${uid}`;
  const used = await getNum(store, userKey);
  if (used >= cfg.limits.perUserPerDay) return { ok: false, reason: "user" };
  const globalKey = `g:${today}`;
  const global = await getNum(store, globalKey);
  if (global >= cfg.limits.globalPerDay) return { ok: false, reason: "global" };
  await store.put(userKey, String(used + 1), DAY_TTL);
  await store.put(globalKey, String(global + 1), DAY_TTL);
  return { ok: true, remaining: cfg.limits.perUserPerDay - used - 1 };
}

// ---------------- الميزات ----------------

async function showPrayer(cfg, store, tg, chatId, uid) {
  const pref = await getJSON(store, `p:${uid}`, { city: DEFAULT_CITY });
  const today = cairoDate();
  try {
    const data = await fetchTimings(cfg, pref.city, today.dmy);
    await tg.sendMessage(chatId, esc(renderPrayer(data, today.weekday, today.human)), {
      reply_markup: { inline_keyboard: [[{ text: "تغيير المدينة", callback_data: "city" }]] },
    });
  } catch (err) {
    console.error("prayer", err);
    await tg.sendMessage(chatId, C.prayerError);
  }
}

async function runModel(env, cfg, store, tg, { chatId, uid, kind, input }) {
  const today = cairoDate().date;
  const quota = await takeQuota(store, cfg, uid, today);
  if (!quota.ok) {
    await tg.sendMessage(
      chatId,
      quota.reason === "user" ? C.capUser(cfg.limits.perUserPerDay) : C.capGlobal
    );
    return;
  }
  await tg.sendMessage(chatId, C.working);
  try {
    const out = await runModelFeature(env, cfg, kind, input);
    for (const part of chunk(out)) await tg.sendMessage(chatId, esc(part));
    await tg.sendMessage(chatId, C.remaining(quota.remaining));
  } catch (err) {
    console.error("model", err);
    await tg.sendMessage(chatId, C.modelError);
  }
}

async function onDocument(env, cfg, store, tg, { msg, chatId, uid }) {
  const doc = msg.document || {};
  const isPdf = doc.mime_type === "application/pdf" || /\.pdf$/i.test(doc.file_name || "");
  if (!isPdf) return tg.sendMessage(chatId, C.onlyPdf);
  if (doc.file_size && doc.file_size > cfg.pdf.maxBytes) {
    return tg.sendMessage(chatId, C.pdfTooBig(Math.round(cfg.pdf.maxBytes / 1048576)));
  }
  // تحليل PDF محتاج CPU أكتر من حد الـ Worker المجاني (10ms)،
  // فبنبعته لخدمة استخراج خارجية لو مربوطة. غير كده بنقول للمستخدم ينسخ النص.
  if (!cfg.pdf.handoffUrl) return tg.sendMessage(chatId, C.pdfNotReady);

  const quota = await takeQuota(store, cfg, uid, cairoDate().date);
  if (!quota.ok) {
    return tg.sendMessage(
      chatId,
      quota.reason === "user" ? C.capUser(cfg.limits.perUserPerDay) : C.capGlobal
    );
  }
  await tg.sendMessage(chatId, C.working);
  try {
    const file = await tg.getFile(doc.file_id);
    const res = await fetch(cfg.pdf.handoffUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ file_url: tg.fileUrl(file.file_path), mime_type: doc.mime_type }),
    });
    if (!res.ok) throw new Error("handoff HTTP " + res.status);
    const data = await res.json();
    const text = String(data.text || "").trim();
    if (!text) throw new Error("نص فاضي من خدمة الاستخراج");
    const out = await runModelFeature(env, cfg, "sum", text.slice(0, cfg.maxInputChars * 3));
    for (const part of chunk(out)) await tg.sendMessage(chatId, esc(part));
    await tg.sendMessage(chatId, C.remaining(quota.remaining));
  } catch (err) {
    console.error("pdf", err);
    await tg.sendMessage(chatId, C.modelError);
  }
}

async function showTop(store, tg, chatId, uid) {
  const week = cairoDate().week;
  const rows = await leaderboard(store, week, 10);
  if (!rows.length) return tg.sendMessage(chatId, C.topEmpty);
  const lines = rows.map((r, i) => `${i + 1}. ${r.name || "مستخدم"} — ${r.points} نقطة`);
  let text = `${C.topTitle}\n\n${lines.join("\n")}`;
  if (!rows.some((r) => r.uid === String(uid))) {
    const mine = await rankOf(store, week, uid);
    if (mine) text += C.topYou(mine.rank, mine.points);
  }
  await tg.sendMessage(chatId, esc(text));
}

// ---------------- المسابقة ----------------

async function sendQuizMenu(tg, chatId, appUrl) {
  await tg.sendMessage(chatId, `${C.quizIntro}\n\n${C.quizMenu}`, {
    reply_markup: { inline_keyboard: quizKeyboard(appUrl) },
  });
}

async function sendDaily(cfg, store, tg, chatId, uid) {
  const today = cairoDate();
  const question = dailyQuestion(cfg, today.date);
  if (!question) return tg.sendMessage(chatId, C.quizNoQuestions);
  const state = await getJSON(store, `qz:${today.date}:${uid}`, { answers: 0, ids: [], daily: "" });
  if (state.daily) return tg.sendMessage(chatId, C.quizAlready);
  await tg.sendMessage(chatId, renderQuestion(question, { isDaily: true }), {
    reply_markup: { inline_keyboard: questionKeyboard(question) },
  });
}

async function sendLevel(cfg, tg, chatId, level) {
  const question = randomForLevel(cfg, level);
  if (!question) return tg.sendMessage(chatId, C.quizNoQuestions);
  await tg.sendMessage(chatId, renderQuestion(question), {
    reply_markup: { inline_keyboard: questionKeyboard(question) },
  });
}

async function answerQuestion(env, cfg, store, tg, { data, chatId, messageId, uid, name }) {
  const parts = data.split(":");
  const qid = parts[2];
  const chosen = Number(parts[3]);
  const question = byId(cfg, qid);
  if (!question) return;

  const today = cairoDate();
  const key = `qz:${today.date}:${uid}`;
  const state = await getJSON(store, key, { answers: 0, ids: [], daily: "" });

  if (state.ids.includes(qid)) {
    try {
      await tg.editMessageText(chatId, messageId, C.quizRepeat);
    } catch {
      await tg.sendMessage(chatId, C.quizRepeat);
    }
    return;
  }
  if (state.answers >= cfg.limits.quizAnswersPerDay) {
    return tg.sendMessage(chatId, C.quizCap(cfg.limits.quizAnswersPerDay));
  }

  const correct = chosen === question.answer;
  const points = pointsFor(question);
  const isDaily = dailyQuestion(cfg, today.date)?.id === qid;

  state.answers += 1;
  state.ids.push(qid);
  if (isDaily) state.daily = qid;
  await putJSON(store, key, state, DAY_TTL);

  const row = await addPoints(store, today.week, uid, name, correct, points);

  const result = [
    correct ? C.quizCorrect(points) : C.quizWrong(question.options[question.answer]),
    C.quizSource(question.source),
    C.quizScore(row.points),
  ].join("");

  const body = `${renderQuestion(question, { isDaily })}\n\n${esc(result)}`;
  const markup = {
    inline_keyboard: [
      [{ text: "سؤال تاني", callback_data: `q:lvl:${question.level}` }],
      [{ text: "🏆 المتصدرين", callback_data: "top" }],
    ],
  };
  try {
    await tg.editMessageText(chatId, messageId, body, { reply_markup: markup });
  } catch {
    await tg.sendMessage(chatId, body, { reply_markup: markup });
  }
}

// ---------------- التوجيه ----------------

async function onMessage(env, cfg, store, tg, msg) {
  const chatId = msg.chat.id;
  const uid = String(msg.from?.id ?? chatId);
  const name = msg.from?.first_name || "يا صاحبي";

  if (msg.document) return onDocument(env, cfg, store, tg, { msg, chatId, uid });

  const text = (msg.text || "").trim();
  if (!text) return tg.sendMessage(chatId, C.onlyText);

  const cmd = /^\/([a-z_]+)/i.exec(text)?.[1]?.toLowerCase();
  if (cmd) {
    if (cmd === "start" || cmd === "help" || cmd === "menu") return sendMenu(tg, chatId, name);
    if (cmd === "prayer") return showPrayer(cfg, store, tg, chatId, uid);
    if (cmd === "top") return showTop(store, tg, chatId, uid);
    if (cmd === "quiz") return sendQuizMenu(tg, chatId, `${env.APP_ORIGIN || ""}/app`);
  }

  const mode = await store.get(`s:${uid}`);
  if (!mode) return sendMenu(tg, chatId, name);

  await store.del(`s:${uid}`);
  if (text.length > cfg.maxInputChars) return tg.sendMessage(chatId, C.tooLong(cfg.maxInputChars));
  return runModel(env, cfg, store, tg, { chatId, uid, kind: mode, input: text });
}

async function onCallback(env, cfg, store, tg, cq) {
  const data = String(cq.data || "");
  const chatId = cq.message?.chat?.id;
  const messageId = cq.message?.message_id;
  const uid = String(cq.from?.id);
  const name = cq.from?.first_name || "يا صاحبي";

  try {
    await tg.answerCallbackQuery(cq.id);
  } catch {
    /* لو الإجابة اتأخرت تليجرام بيرفضها، مش مشكلة */
  }

  if (data === "menu") return sendMenu(tg, chatId, name);
  if (data === "prayer") return showPrayer(cfg, store, tg, chatId, uid);
  if (data === "top") return showTop(store, tg, chatId, uid);

  if (data === "adhkar") {
    return tg.sendMessage(chatId, C.adhkarMenu, { reply_markup: { inline_keyboard: chapterMenuRows() } });
  }
  if (data.startsWith("a:")) {
    const text = renderChapter(data.slice(2));
    if (!text) return tg.sendMessage(chatId, C.adhkarEmpty);
    for (const part of chunk(text)) await tg.sendMessage(chatId, esc(part));
    return;
  }

  if (data === "cv") {
    return tg.sendMessage(chatId, C.cvMenu, { reply_markup: { inline_keyboard: cvKeyboard() } });
  }
  if (data === "cv:resume") {
    await setState(store, uid, "cv:resume");
    return tg.sendMessage(chatId, C.askCvResume);
  }
  if (data === "cv:cover") {
    await setState(store, uid, "cv:cover");
    return tg.sendMessage(chatId, C.askCvCover);
  }
  if (data === "f:sum" || data === "f:trans" || data === "f:proof") {
    const kind = data.slice(2);
    await setState(store, uid, kind);
    const ask = kind === "sum" ? C.askSum : kind === "trans" ? C.askTrans : C.askProof;
    return tg.sendMessage(chatId, ask);
  }

  if (data === "city") {
    return tg.sendMessage(chatId, C.cityMenu, { reply_markup: { inline_keyboard: cityKeyboard() } });
  }
  if (data.startsWith("city:")) {
    const key = data.slice(5);
    const city = CITIES[key];
    if (!city) return;
    await putJSON(store, `p:${uid}`, { city: key });
    await tg.sendMessage(chatId, C.citySet(city.name));
    return showPrayer(cfg, store, tg, chatId, uid);
  }

  if (data === "quiz") return sendQuizMenu(tg, chatId, `${env.APP_ORIGIN || ""}/app`);
  if (data === "q:daily") return sendDaily(cfg, store, tg, chatId, uid);
  if (data.startsWith("q:lvl:")) return sendLevel(cfg, tg, chatId, Number(data.slice(6)));
  if (data.startsWith("q:ans:")) {
    return answerQuestion(env, cfg, store, tg, { data, chatId, messageId, uid, name });
  }

  return sendMenu(tg, chatId, name);
}

export async function handleUpdate(env, cfg, update) {
  const store = createStore(env);
  const tg = telegram(env);
  if (update.callback_query) return onCallback(env, cfg, store, tg, update.callback_query);
  if (update.message) return onMessage(env, cfg, store, tg, update.message);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cfg = loadConfig(env);

    if (request.method === "GET") {
      if (url.pathname === "/") return new Response("bot ok");
      if (url.pathname === "/admin/webhook") {
        try {
          const tg = telegram(env);
          await tg.setWebhook(`${url.origin}/webhook`, cfg.webhookSecret);
          let menu = "menu button not set";
          try {
            await tg.setChatMenuButton(`${url.origin}/app`);
            menu = "menu button set to " + url.origin + "/app";
          } catch (e) {
            menu = "menu button error: " + e.message;
          }
          return new Response(`webhook set: ${url.origin}/webhook\n${menu}`);
        } catch (err) {
          return new Response("error: " + err.message, { status: 500 });
        }
      }
      // فحص سريع: المخزن والموديل شغالين ولا لأ. بيرجع JSON.
      if (url.pathname === "/app") {
        return new Response(renderMiniApp(), {
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
        });
      }
      if (url.pathname === "/admin/selftest") {
        if (cfg.webhookSecret && request.headers.get("x-telegram-bot-api-secret-token") !== cfg.webhookSecret) {
          return new Response("forbidden", { status: 403 });
        }
        const store = createStore(env);
        const out = { provider: cfg.model.provider, model: cfg.model.name, store: "", ai: "" };
        try {
          await store.put("selftest", "1", 60);
          out.store = (await store.get("selftest")) === "1" ? "ok" : "mismatch";
        } catch (err) {
          out.store = "error: " + err.message;
        }
        try {
          out.ai = await chat(env, cfg, { system: "أجب بكلمة واحدة بس.", user: "قل: تم", maxTokens: 16 });
        } catch (err) {
          out.ai = "error: " + err.message;
        }
        return new Response(JSON.stringify(out, null, 2), { headers: { "content-type": "application/json" } });
      }
      return new Response("not found", { status: 404 });
    }

    if (request.method !== "POST") return new Response("method not allowed", { status: 405 });

    // /api/* بتحمي نفسها بتوقيع initData، فمش محتاجة سر الويبهوك
    if (
      cfg.webhookSecret &&
      !url.pathname.startsWith("/api/") &&
      request.headers.get("x-telegram-bot-api-secret-token") !== cfg.webhookSecret
    ) {
      return new Response("forbidden", { status: 403 });
    }

    if (url.pathname.startsWith("/api/")) {
      let body = {};
      try {
        body = await request.json();
      } catch {
        body = {};
      }
      const store = createStore(env);
      const result = await handleMiniApi(env, cfg, store, url.pathname, body);
      return new Response(JSON.stringify(result), {
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
      });
    }

    let update = null;
    try {
      update = await request.json();
    } catch {
      return new Response("ok");
    }

    try {
      const chatId = update && update.message && update.message.chat ? update.message.chat.id
        : update && update.callback_query && update.callback_query.message ? update.callback_query.message.chat.id
        : update && update.callback_query && update.callback_query.from ? update.callback_query.from.id
        : null;
      if (chatId) {
        const store = createStore(env);
        await registerUser(store, chatId, {
          name: (update.message && update.message.from && update.message.from.first_name) ||
                (update.callback_query && update.callback_query.from && update.callback_query.from.first_name) || "",
        });
      }
      await handleUpdate(env, cfg, update);
    } catch (err) {
      // بنرد 200 دايمًا عشان تليجرام ما يعيدش نفس التحديث فيلف ويدور
      console.error("update failed", err);
    }
    return new Response("ok");
  },

  // كرون المواقيت: كل 5 دقايق بيدور على مستخدم وقته جاء ويبعتله رسالة
  async scheduled(event, env) {
    const store = createStore(env);
    try {
      const res = await runPrayerCron(env, store, new Date());
      console.log("prayer cron", JSON.stringify(res));
    } catch (err) {
      console.error("cron failed", err);
    }
  },
};
