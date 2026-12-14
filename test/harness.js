// اختبار محلي كامل من غير تليجرام ومن غير أي مفتاح API.
// بيشغّل نفس كود الـ Worker، وبيستبدل الشبكة بردود وهمية.
// التشغيل: npm test

import worker, { handleUpdate } from "../src/index.js";
import { loadConfig } from "../src/config.js";
import { resetMemoryStore, createStore, putJSON } from "../src/store.js";
import { QUIZ } from "../src/data/quiz.js";
import { DUAS } from "../src/data/duas.js";
import { countOf } from "../src/features/adhkar-parts.js";
import { runPrayerCron, registerUser } from "../src/features/cron.js";
import { buildPrompt } from "../src/features/model.js";

// ---------------- شبكة وهمية ----------------

let calls = [];
let sent = [];

const PRAYER_SAMPLE = {
  code: 200,
  status: "OK",
  data: {
    timings: {
      Fajr: "05:10", Sunrise: "06:43", Dhuhr: "11:50",
      Asr: "14:38", Maghrib: "16:57", Isha: "18:20",
    },
    date: { hijri: { day: "5", month: { ar: "رَجَب" }, year: "1448" } },
  },
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  const body = init.body ? JSON.parse(init.body) : {};
  if (u.startsWith("https://api.telegram.org/")) {
    const method = u.split("/").pop();
    calls.push({ method, body });
    if (body.text) sent.push(body.text);
    if (method === "getFile") return jsonResponse({ ok: true, result: { file_path: "documents/file_1.pdf" } });
    if (method === "setWebhook") return jsonResponse({ ok: true, result: true });
    return jsonResponse({ ok: true, result: { message_id: calls.length } });
  }
  if (u.includes("api.aladhan.com")) return jsonResponse(PRAYER_SAMPLE);
  if (u.includes("pdf.example")) return jsonResponse({ text: "نص مستخرج من الملف عن إدارة المشروعات والمخاطر." });
  return jsonResponse({ ok: false, error: "unexpected url " + u }, 404);
};

// ---------------- أدوات ----------------

const BASE_ENV = {
  TELEGRAM_TOKEN: "123:TEST",
  MODEL_PROVIDER: "mock",
  PDF_HANDOFF_URL: "https://pdf.example/extract",
};

function updateMessage(uid, text) {
  return {
    update_id: 1,
    message: {
      message_id: 1,
      chat: { id: uid, type: "private" },
      from: { id: uid, first_name: "مازن" },
      text,
    },
  };
}

function updateDocument(uid, extra = {}) {
  return {
    update_id: 2,
    message: {
      message_id: 2,
      chat: { id: uid, type: "private" },
      from: { id: uid, first_name: "مازن" },
      document: { file_id: "FILE1", file_name: "cv.pdf", mime_type: "application/pdf", file_size: 200000, ...extra },
    },
  };
}

function updateCallback(uid, data) {
  return {
    update_id: 3,
    callback_query: {
      id: "cb" + Math.random().toString(36).slice(2),
      from: { id: uid, first_name: "مازن" },
      message: { message_id: 99, chat: { id: uid, type: "private" } },
      data,
    },
  };
}

let failures = 0;
let passes = 0;

async function scenario(name, fn, envOverrides = {}) {
  resetMemoryStore();
  calls = [];
  sent = [];
  const env = { ...BASE_ENV, ...envOverrides };
  const cfg = loadConfig(env);
  try {
    await fn({ env, cfg, uid: 900000 + passes + failures });
    // أي رسالة بتتجاوز حد تليجرام هتترفض في الحقيقة، فبنفحصها هنا في كل سيناريو
    for (const text of sent) {
      if (text.length > 4096) throw new Error(`رسالة أطول من حد تليجرام: ${text.length} حرف`);
    }
    passes++;
    console.log(`✅ ${name}`);
  } catch (err) {
    failures++;
    console.log(`❌ ${name}\n   ${err.message}`);
  }
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function lastText() {
  return sent[sent.length - 1] || "";
}

function anyText(sub) {
  return sent.some((t) => t.includes(sub));
}

// ---------------- السيناريوهات ----------------

await scenario("GET / بيرد إن البوت شغال", async ({ env }) => {
  const res = await worker.fetch(new Request("https://bot.example/"), env, {});
  assert(res.status === 200, "status مش 200");
  assert((await res.text()).includes("bot ok"), "محتوى الرد غلط");
});

await scenario("/start بيبعت القائمة", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateMessage(uid, "/start"));
  const menuCall = calls.find((c) => c.method === "sendMessage");
  assert(menuCall, "مفيش رسالة اتبعتت");
  const rows = menuCall.body.reply_markup?.inline_keyboard || [];
  assert(rows.length >= 4, "القائمة قصيرة");
  const labels = rows.flat().map((b) => b.text).join(" ");
  for (const label of ["مواقيت", "الأذكار", "تلخيص", "ترجمة", "سيرة", "تصحيح", "مسابقة", "المتصدرين"]) {
    assert(labels.includes(label), "زرار ناقص: " + label);
  }
});

await scenario("مواقيت الصلاة بتيجي من AlAdhan وبتتعرض صح", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "prayer"));
  const text = lastText();
  assert(text.includes("مواقيت الصلاة"), "العنوان ناقص");
  assert(text.includes("القاهرة"), "المدينة ناقصة");
  assert(text.includes("5:10 ص"), "الفجر غلط: " + text);
  assert(text.includes("4:57 م"), "المغرب غلط");
  assert(text.includes("1448"), "التاريخ الهجري ناقص");
});

await scenario("تغيير المدينة بيتحفظ ويغيّر الحساب", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "city:alexandria"));
  assert(anyText("الإسكندرية"), "مفيش تأكيد للمدينة");
  const aladhan = calls.length;
  await handleUpdate(env, cfg, updateCallback(uid, "prayer"));
  assert(lastText().includes("الإسكندرية"), "المواقيت لسه على القاهرة");
  assert(aladhan > 0, "مفيش نداء للشبكة");
});

await scenario("الأذكار: القائمة ثم باب كامل", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "adhkar"));
  const menu = calls.find((c) => c.method === "sendMessage");
  const rows = menu.body.reply_markup?.inline_keyboard || [];
  assert(rows.length >= 4, "أبواب الأذكار ناقصة");
  await handleUpdate(env, cfg, updateCallback(uid, "a:sleep"));
  assert(anyText("أذكار النوم"), "مفيش باب النوم");
  assert(anyText("حصن المسلم"), "المصدر مش مذكور");
});

await scenario("تلخيص: بيطلب النص، وبعدها بيرد", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "f:sum"));
  assert(lastText().includes("ابعت النص"), "مفيش طلب للنص");
  await handleUpdate(env, cfg, updateMessage(uid, "ده نص طويل عن إدارة المشروعات وأهم المخاطر."));
  assert(anyText("بشتغل عليه"), "مفيش رسالة انتظار");
  assert(anyText("رد تجريبي"), "مفيش رد من المزوّد");
  assert(anyText("باقي لك النهاردة"), "مفيش عدّاد الاستخدام");
});

await scenario("ترجمة: الاتجاه بيتحدد أوتوماتيك", async ({ env, cfg, uid }) => {
  const arToEn = buildPrompt("trans", "السلام عليكم");
  assert(arToEn.system.includes("من العربية إلى الإنجليزية"), "اتجاه عربي→إنجليزي غلط");
  const enToAr = buildPrompt("trans", "Good morning");
  assert(enToAr.system.includes("من الإنجليزية إلى العربية"), "اتجاه إنجليزي→عربي غلط");
  await handleUpdate(env, cfg, updateCallback(uid, "f:trans"));
  await handleUpdate(env, cfg, updateMessage(uid, "Hello, I need a translation."));
  assert(anyText("رد تجريبي"), "مفيش ترجمة");
});

await scenario("سيرة ذاتية ورسالة تعريف", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "cv"));
  assert(lastText().includes("عايز إيه"), "مفيش قائمة السيرة");
  await handleUpdate(env, cfg, updateCallback(uid, "cv:cover"));
  assert(lastText().includes("رسالة تعريف") || lastText().includes("اسمك"), "مفيش طلب البيانات");
  await handleUpdate(env, cfg, updateMessage(uid, "اسمي مازن، بقدم على وظيفة خدمة عملاء في شركة اتصالات."));
  assert(anyText("رد تجريبي"), "مفيش رد");
});

await scenario("تصحيح لغوي", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "f:proof"));
  await handleUpdate(env, cfg, updateMessage(uid, "انا رحت السوق واشتريت فاكهة كتير"));
  assert(anyText("رد تجريبي"), "مفيش تصحيح");
});

await scenario("سقف المستخدم اليومي بيقفل", async ({ env, cfg, uid }) => {
  for (let i = 0; i < 2; i++) {
    await handleUpdate(env, cfg, updateCallback(uid, "f:sum"));
    await handleUpdate(env, cfg, updateMessage(uid, "نص " + i));
  }
  await handleUpdate(env, cfg, updateCallback(uid, "f:sum"));
  await handleUpdate(env, cfg, updateMessage(uid, "نص تالت"));
  assert(anyText("خلصت الـ2 استخدام"), "السقف ما اشتغلش: " + sent.join(" | "));
}, { LIMIT_PER_USER_PER_DAY: "2" });

await scenario("السقف العام بيقفل على الكل", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "f:sum"));
  await handleUpdate(env, cfg, updateMessage(uid, "نص أول"));
  await handleUpdate(env, cfg, updateCallback(uid + 1, "f:sum"));
  await handleUpdate(env, cfg, updateMessage(uid + 1, "نص تاني"));
  assert(anyText("وصلت حدّها اليومي"), "السقف العام ما اشتغلش: " + sent.join(" | "));
}, { LIMIT_GLOBAL_PER_DAY: "1" });

await scenario("المسابقة: سؤال، إجابة صح، ونقط", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "q:lvl:1"));
  const questionCall = calls.filter((c) => c.method === "sendMessage").pop();
  const rows = questionCall.body.reply_markup?.inline_keyboard || [];
  assert(rows.length === 4, "الاختيارات مش 4");
  const answerData = rows[0][0].callback_data;
  const qid = answerData.split(":")[2];
  const question = QUIZ.find((q) => q.id === qid);
  assert(question, "السؤال مش موجود في البنك");
  await handleUpdate(env, cfg, updateCallback(uid, `q:ans:${qid}:${question.answer}`));
  assert(anyText("صح"), "مفيش تأكيد إجابة صح: " + sent.join(" | "));
  assert(anyText("المصدر"), "المصدر مش مذكور");
  assert(anyText("نقطتك الأسبوع"), "النقط مش مذكورة");
  await handleUpdate(env, cfg, updateCallback(uid, `q:ans:${qid}:${question.answer}`));
  assert(anyText("جاوبت السؤال ده خلاص"), "مفيش منع تكرار");
});

await scenario("المسابقة: سؤال اليوم مرة واحدة", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "q:daily"));
  const questionCall = calls.filter((c) => c.method === "sendMessage").pop();
  const rows = questionCall.body.reply_markup?.inline_keyboard || [];
  const qid = rows[0][0].callback_data.split(":")[2];
  const question = QUIZ.find((q) => q.id === qid);
  await handleUpdate(env, cfg, updateCallback(uid, `q:ans:${qid}:${question.answer}`));
  await handleUpdate(env, cfg, updateCallback(uid, "q:daily"));
  assert(anyText("جاوبت سؤال النهاردة خلاص"), "مفيش منع لإعادة سؤال اليوم: " + sent.join(" | "));
});

await scenario("المتصدرين بيعرضوا النقط", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "q:lvl:2"));
  const questionCall = calls.filter((c) => c.method === "sendMessage").pop();
  const qid = questionCall.body.reply_markup.inline_keyboard[0][0].callback_data.split(":")[2];
  const question = QUIZ.find((q) => q.id === qid);
  await handleUpdate(env, cfg, updateCallback(uid, `q:ans:${qid}:${question.answer}`));
  await handleUpdate(env, cfg, updateCallback(uid, "top"));
  assert(anyText("المتصدرين"), "مفيش عنوان المتصدرين");
  assert(anyText("مازن"), "اسم اللاعب مش في القائمة: " + sent.join(" | "));
});

await scenario("PDF من غير خدمة استخراج: بيقول للمستخدم ينسخ النص", async ({ env, cfg, uid }) => {
  const noPdfEnv = { ...env, PDF_HANDOFF_URL: "" };
  await handleUpdate(noPdfEnv, loadConfig(noPdfEnv), updateDocument(uid));
  assert(lastText().includes("انسخ النص"), "الرسالة غلط: " + lastText());
});

await scenario("PDF مع خدمة استخراج: بيتلخص", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateDocument(uid));
  assert(anyText("بشتغل عليه"), "مفيش انتظار");
  assert(anyText("رد تجريبي"), "مفيش تلخيص من النص المستخرج: " + sent.join(" | "));
});

await scenario("ملف مش PDF بيترفض", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateDocument(uid, { mime_type: "image/jpeg", file_name: "photo.jpg" }));
  assert(lastText().includes("PDF"), "الرد غلط: " + lastText());
});

await scenario("نص من غير حالة بيرجّع القائمة", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateMessage(uid, "كلام عشوائي"));
  assert(lastText().includes("اختار"), "مفيش قائمة: " + lastText());
});

await scenario("أطول باب أذكار بيتقسم على رسايل", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "a:morning"));
  assert(sent.length >= 2, "الباب الطويل اتبعت في رسالة واحدة");
  assert(sent.every((t) => t.length <= 4096), "فيه رسالة طويلة");
});

await scenario("نص أطول من الحد بيترفض بلطف", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "f:sum"));
  await handleUpdate(env, cfg, updateMessage(uid, "ا".repeat(4500)));
  assert(lastText().includes("طويل"), "مفيش رسالة طول: " + lastText());
  assert(!anyText("بشتغل عليه"), "اشتغل على نص أطول من الحد");
});

await scenario("زرار مش معروف بيرجّع القائمة", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateCallback(uid, "xyz"));
  assert(lastText().includes("اختار"), "مفيش قائمة");
});

await scenario("/help بيفتح القائمة", async ({ env, cfg, uid }) => {
  await handleUpdate(env, cfg, updateMessage(uid, "/help"));
  const menuCall = calls.find((c) => c.method === "sendMessage");
  assert(menuCall?.body.reply_markup?.inline_keyboard?.length >= 4, "مفيش أزرار");
});

await scenario("سر الويبهوك: الطلب من غير الهيدر بيترفض", async ({ env }) => {
  const secretEnv = { ...env, WEBHOOK_SECRET: "s3cr3t" };
  const bad = await worker.fetch(
    new Request("https://bot.example/webhook", { method: "POST", body: JSON.stringify(updateMessage(1, "/start")) }),
    secretEnv,
    {}
  );
  assert(bad.status === 403, "المفروض 403، طلع " + bad.status);
  const good = await worker.fetch(
    new Request("https://bot.example/webhook", {
      method: "POST",
      headers: { "x-telegram-bot-api-secret-token": "s3cr3t" },
      body: JSON.stringify(updateMessage(1, "/start")),
    }),
    secretEnv,
    {}
  );
  assert(good.status === 200, "المفروض 200، طلع " + good.status);
});

await scenario("كل أزرار المسابقة أقل من حد تليجرام 64 بايت", async () => {
  const { questionKeyboard } = await import("../src/features/quiz.js");
  for (const q of QUIZ) {
    for (const row of questionKeyboard(q)) {
      for (const btn of row) {
        const bytes = new TextEncoder().encode(btn.callback_data).length;
        assert(bytes <= 64, `callback_data طويل: ${btn.callback_data}`);
      }
    }
  }
  assert(QUIZ.every((q) => q.options.length === 4), "سؤال مش 4 اختيارات");
  assert(QUIZ.every((q) => q.answer >= 0 && q.answer < q.options.length), "إجابة برّه الاختيارات");
  const ids = new Set(QUIZ.map((q) => q.id));
  assert(ids.size === QUIZ.length, "فيه id مكرر");
  assert(QUIZ.every((q) => q.source && q.status), "سؤال من غير مصدر أو حالة");
});

// ---------------- التطبيق المصغّر ----------------

import { createHmac } from "node:crypto";

function signInit(userId, token, overrides = {}) {
  const params = new URLSearchParams();
  params.set("auth_date", String(Math.floor(Date.now() / 1000)));
  params.set("query_id", "AAH_test");
  params.set("user", JSON.stringify({ id: userId, first_name: "مازن" }));
  for (const [k, v] of Object.entries(overrides)) params.set(k, v);
  const dcs = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const hash = createHmac("sha256", secret).update(dcs).digest("hex");
  params.set("hash", hash);
  return params.toString();
}

async function apiPost(env, path, body) {
  const res = await worker.fetch(
    new Request(`https://bot.example${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    env,
    {}
  );
  return await res.json();
}

await scenario("صفحة التطبيق المصغّر بتفتح وفيها كل التابات", async ({ env }) => {
  const res = await worker.fetch(new Request("https://bot.example/app"), env, {});
  assert(res.status === 200, "status مش 200");
  const html = await res.text();
  for (const word of ["الأذكار", "المتصدرين", "tgWebAppData"]) {
    assert(html.includes(word), "ناقص: " + word);
  }
  assert(html.includes('dir="rtl"'), "مش RTL");
});

await scenario("API بترفض توقيع مزيّف", async ({ env }) => {
  const bad = await apiPost(env, "/api/question", { initData: "user=%7B%22id%22%3A1%7D&hash=deadbeef" });
  assert(bad.ok === false, "قبل توقيع غلط");
  const none = await apiPost(env, "/api/question", {});
  assert(none.ok === false, "قبل طلب من غير بيانات");
});

await scenario("API بتقبل توقيع صحيح وبتدي سؤال", async ({ env }) => {
  const initData = signInit(424242, env.TELEGRAM_TOKEN);
  const q = await apiPost(env, "/api/question", { initData });
  assert(q.ok === true, "الطلب فشل: " + JSON.stringify(q));
  assert(q.question && q.question.options.length === 4, "السؤال مش كامل");
});

await scenario("الإجابة بتمنح نقط والمتصدرين بيظهر فيها", async ({ env }) => {
  const initData = signInit(424243, env.TELEGRAM_TOKEN);
  const q = await apiPost(env, "/api/question", { initData });
  const { byId } = await import("../src/features/quiz.js");
  const question = byId(loadConfig(env), q.question.id);
  const a = await apiPost(env, "/api/answer", { initData, qid: q.question.id, choice: question.answer });
  assert(a.ok && a.correct, "الإجابة الصح ما اتحسبتش: " + JSON.stringify(a));
  assert(a.points >= 1, "مفيش نقط");
  const again = await apiPost(env, "/api/answer", { initData, qid: q.question.id, choice: question.answer });
  assert(again.ok === false, "سمح بتكرار نفس السؤال");
  const top = await apiPost(env, "/api/top", { initData });
  assert(top.ok && top.rows.some((r) => r.me), "المستخدم مش في المتصدرين");
});

await scenario("عدّاد كل ذكر لوحده: بيتزود ويتصفّر ويتحفظ وبيوقف عند هدفه", async ({ env }) => {
  const initData = signInit(424244, env.TELEGRAM_TOKEN);
  const s0 = await apiPost(env, "/api/tasbih", { initData, action: "state" });
  assert(s0.ok && !s0.counts["morning:2"], "البداية مش صفر: " + JSON.stringify(s0));
  // morning:2 (المعوذتين) عدده في المصدر 3، فما ينفعش يعدّي 3
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "morning:2" });
  const s2 = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "morning:2" });
  assert(s2.counts["morning:2"] === 2, "عدّاد الصباح مش 2: " + JSON.stringify(s2.counts));
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "morning:2" });
  const s3 = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "morning:2" });
  assert(s3.counts["morning:2"] === 3, "العدّاد عدّى هدفه: " + JSON.stringify(s3.counts));
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "sleep:1" });
  const s4 = await apiPost(env, "/api/tasbih", { initData, action: "state" });
  assert(s4.counts["sleep:1"] === 1, "عدّاد تاني ما اتحفظش لوحده");
  assert(s4.counts["morning:2"] === 3, "عدّاد الصباح اتلغبط لما زوّدنا ذكر تاني");
  const s5 = await apiPost(env, "/api/tasbih", { initData, action: "reset", key: "morning:2" });
  assert(s5.counts["morning:2"] === 0, "التصفير ما اشتغلش");
  assert(s5.counts["sleep:1"] === 1, "التصفير مسح ذكر تاني");
});

await scenario("شرائح الهدف بتحدد سقف العدّاد والعدّاد بيقف عنده", async ({ env }) => {
  const initData = signInit(424243, env.TELEGRAM_TOKEN);
  // الذكر ده عدده 1، والمستخدم اختار 99 → العدّاد يقف عند 99
  const r = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "morning:1", target: 99 });
  assert(r.targets["morning:1"] === 99, "الهدف ما اتغيّرش: " + JSON.stringify(r.targets));
  for (let i = 0; i < 5; i++) await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "morning:1" });
  let st = await apiPost(env, "/api/tasbih", { initData, action: "state" });
  assert(st.counts["morning:1"] === 6, "العدّاد مش 6: " + JSON.stringify(st.counts));
  // هدف مش من الشرائح ما يتقبلش
  const bad = await apiPost(env, "/api/tasbih", { initData, action: "state", key: "morning:1", target: 7 });
  assert(bad.targets["morning:1"] === 99, "هدف غير مسموح اتقبل: " + JSON.stringify(bad.targets));
  // التسبيح الحر ليه نفس الشرائح
  const f = await apiPost(env, "/api/tasbih", { initData, action: "state", key: "free", target: 1000 });
  assert(f.targets.free === 1000, "هدف التسبيح الحر ما اتغيّرش: " + JSON.stringify(f.targets));
});

await scenario("العدد المحفوظ اللي عدّى هدفه بيتقصّر للهدف", async ({ env }) => {
  const initData = signInit(424239, env.TELEGRAM_TOKEN);
  const store = createStore(env);
  await putJSON(store, "tb:424239", { counts: { "after_prayer:0:0": 12, "morning:2": 99 }, targets: {} }, 3600);
  const st = await apiPost(env, "/api/tasbih", { initData, action: "state" });
  assert(st.counts["after_prayer:0:0"] === 3, "12 ما اتقصّرش لـ3: " + JSON.stringify(st.counts));
  assert(st.counts["morning:2"] === 3, "99 ما اتقصّرش لـ3: " + JSON.stringify(st.counts));
});

await scenario("نقاط الأذكار: بتتحسب في السيرفر مرة واحدة للذكر في اليوم", async ({ env }) => {
  const initData = signInit(424238, env.TELEGRAM_TOKEN);
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  const last = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  assert(last.counts["after_prayer:0:0"] === 3, "العدّاد مش 3: " + JSON.stringify(last.counts));
  assert(last.award.awarded === 2, "ما خدش نقطتين: " + JSON.stringify(last.award));
  assert(last.points === 2, "المجموع مش 2: " + last.points);
  assert(last.day.left === 18 && last.day.cap === 20, "المتبقي غلط: " + JSON.stringify(last.day));
  await apiPost(env, "/api/tasbih", { initData, action: "reset", key: "after_prayer:0:0" });
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  const rep = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  assert(rep.award.awarded === 0 && rep.award.repeat === true, "نقاط اتكررت: " + JSON.stringify(rep.award));
  assert(rep.points === 2, "المجموع اتغيّر: " + rep.points);
});

await scenario("الحد اليومي لنقاط الأذكار 20 نقطة", async ({ env }) => {
  const initData = signInit(424237, env.TELEGRAM_TOKEN);
  const d = await apiPost(env, "/api/adhkar", { initData });
  const ones = [];
  d.chapters.forEach((ch) => ch.cells.forEach((c) => { if (c.count === 1) ones.push(c.key); }));
  let last = null;
  for (const k of ones.slice(0, 14)) last = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: k });
  assert(last.points === 20, "المجموع مش 20: " + last.points);
  const st = await apiPost(env, "/api/tasbih", { initData, action: "state" });
  assert(st.day.left === 0 && st.day.cap === 20, "المتبقي غلط: " + JSON.stringify(st.day));
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  const over = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:0:0" });
  assert(over.award.awarded === 0, "نقاط زيادة بعد الحد: " + JSON.stringify(over.award));
  assert(over.points === 20, "المجموع عدّى الحد: " + over.points);
});

await scenario("مهام اليوم: خمس مهام صلاة + ورد الختمة", async ({ env }) => {
  const initData = signInit(424235, env.TELEGRAM_TOKEN);
  const d = await apiPost(env, "/api/tasks", { initData });
  assert(d.ok === true && Array.isArray(d.tasks), "مفيش مهام: " + JSON.stringify(d).slice(0, 120));
  assert(d.tasks.length === 5, "عدد المهام مش 5: " + d.tasks.length);
  assert(d.tasks.every((t) => t.total > 0), "فيه مهمة من غير أجزاء");
  assert(d.khatma && d.khatma.active === false, "الختمة بدأت لوحدها");
});

await scenario("مهمة أذكار الصلاة: النقاط للمجموعة لما كل الأجزاء تخلص", async ({ env }) => {
  const initData = signInit(424234, env.TELEGRAM_TOKEN);
  const store = createStore(env);
  const first = await apiPost(env, "/api/tasks", { initData });
  await putJSON(store, "u:424234", {
    day: first.day,
    times: { fajr: "00:01", dhuhr: "00:02", asr: "00:03", maghrib: "00:04", isha: "00:05" },
  }, 3600);
  const t0 = await apiPost(env, "/api/tasks", { initData });
  assert(t0.tasks.every((t) => t.state === "open"), "الحالة مش open: " + JSON.stringify(t0.tasks.map((t) => t.state)));
  const adh = await apiPost(env, "/api/adhkar", { initData });
  const ap = adh.chapters.find((x) => x.id === "after_prayer");
  let last = null;
  for (const cell of ap.cells) {
    for (let i = 0; i < cell.count; i++) {
      last = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "ap:fajr:" + cell.key });
    }
  }
  assert(last.award.awarded === 5, "نقاط المجموعة مش 5: " + JSON.stringify(last.award));
  assert(last.award.set === "fajr", "المجموعة مش فجر: " + JSON.stringify(last.award));
  const t1 = await apiPost(env, "/api/tasks", { initData });
  const fajr = t1.tasks.find((t) => t.id === "fajr");
  assert(fajr.state === "done" && fajr.done === fajr.total, "المهمة مش done: " + JSON.stringify(fajr));
  const again = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "ap:fajr:" + ap.cells[0].key });
  assert(again.award.awarded === 0, "نقاط اتكررت للمجموعة: " + JSON.stringify(again.award));
});

await scenario("الختمة: خطة 30 يوم، الورد، والنقاط، والتأخير بيرحّل", async ({ env }) => {
  const initData = signInit(424233, env.TELEGRAM_TOKEN);
  const s = await apiPost(env, "/api/khatma", { initData, action: "start", days: 30 });
  assert(s.ok && s.khatma.active, "الختمة ما بدأتش");
  assert(s.khatma.perDay === 21, "الصفحات في اليوم مش 21: " + s.khatma.perDay);
  assert(s.khatma.from === 1 && s.khatma.to === 21, "الورد مش 1-21: " + JSON.stringify(s.khatma));
  assert(s.khatma.juzFrom === 1 && s.khatma.juzTo === 2, "الأجزاء غلط: " + JSON.stringify(s.khatma));
  const done = await apiPost(env, "/api/khatma", { initData, action: "done" });
  assert(done.khatma.readPages === 21 && done.khatma.doneToday === true, "الورد ما اتسجلش: " + JSON.stringify(done.khatma));
  assert(done.award.awarded === 3, "نقاط الختمة مش 3: " + JSON.stringify(done.award));
  const again = await apiPost(env, "/api/khatma", { initData, action: "done" });
  assert(again.award.awarded === 0, "نقاط الختمة اتكررت");
  const store = createStore(env);
  const d = new Date(Date.now() - 3 * 86400000);
  const startDate = d.toISOString().slice(0, 10);
  await putJSON(store, "kh:424233", { startDate, days: 30, readPages: 21, lastDone: "" }, 3600);
  const late = await apiPost(env, "/api/khatma", { initData });
  assert(late.khatma.behind === 42, "المتأخر مش 42: " + late.khatma.behind);
  assert(late.khatma.pagesToday === 63, "ورد النهارده مش 63: " + late.khatma.pagesToday);
  assert(late.khatma.from === 22 && late.khatma.to === 84, "النطاق غلط: " + late.khatma.from + "-" + late.khatma.to);
});

await scenario("ورقة الفتح: بتتغيّر كل فتحة وبتتقفل من الإعدادات", async ({ env }) => {
  const initData = signInit(424232, env.TELEGRAM_TOKEN);
  const a = await apiPost(env, "/api/open", { initData });
  const b = await apiPost(env, "/api/open", { initData });
  assert(a.ok && a.enabled && a.item && a.item.text, "مفيش ورقة: " + JSON.stringify(a).slice(0, 120));
  assert(a.item.text !== b.item.text, "الورقة ما اتغيرتش");
  const off = await apiPost(env, "/api/settings", { initData, action: "set", openCard: false });
  assert(off.settings.openCard === false, "الإعداد ما اتسجلش");
  const c2 = await apiPost(env, "/api/open", { initData });
  assert(c2.enabled === false, "الورقة لسه بتظهر بعد القفل");
  const back = await apiPost(env, "/api/settings", { initData, action: "set", openCard: true });
  assert(back.settings.openCard === true, "ما رجعتش تفتح");
});

await scenario("الكرون: بيبعت رسالة وقت الصلاة مرة واحدة", async ({ env }) => {
  const store = createStore(env);
  const nowHM = new Date().toLocaleTimeString("en-GB", { timeZone: "Africa/Cairo", hour12: false }).slice(0, 5);
  const day = (await apiPost(env, "/api/tasks", { initData: signInit(424231, env.TELEGRAM_TOKEN) })).day;
  await registerUser(store, "424231", { name: "مازن" });
  await putJSON(store, "u:424231", { day, times: { fajr: nowHM, dhuhr: "23:58", asr: "23:59", maghrib: "23:57", isha: "23:56" } }, 3600);
  const r1 = await runPrayerCron(env, store, new Date());
  assert(r1.sent === 1, "ما بعتش رسالة: " + JSON.stringify(r1));
  assert(calls.some((x) => x.method === "sendMessage" && /حان وقت الفجر/.test((x.body && x.body.text) || "")), "نص الرسالة غلط");
  const r2 = await runPrayerCron(env, store, new Date());
  assert(r2.sent === 0, "بعتنى تاني لنفس الصلاة: " + JSON.stringify(r2));
});

await scenario("الأدعية: أبواب من حصن المسلم ونصوصها زي المصدر بالحرف", async ({ env }) => {
  const initData = signInit(424236, env.TELEGRAM_TOKEN);
  const list = await apiPost(env, "/api/duas", { initData });
  assert(list.ok === true && Array.isArray(list.chapters), "قائمة الأدعية فشلت: " + JSON.stringify(list).slice(0, 120));
  assert(list.chapters.length === 95, "عدد الأبواب مش 95: " + list.chapters.length);
  assert(/حصن المسلم/.test(list.source), "المصدر مش مذكور: " + list.source);
  const total = list.chapters.reduce((a, ch) => a + ch.count, 0);
  assert(total === 163, "عدد الأدعية مش 163: " + total);
  const one = await apiPost(env, "/api/dua", { initData, ch: list.chapters[0].id });
  assert(one.ok && one.chapter && one.chapter.entries.length === list.chapters[0].count, "نصوص الباب الأول ناقصة");
  const src = DUAS.chapters[0];
  one.chapter.entries.forEach((e, i) => {
    assert(e.text === src.entries[i].text, "النص اتغيّر في " + e.key);
    assert(e.note === src.entries[i].note, "التخريج اتغيّر في " + e.key);
  });
  const counted = [];
  for (const ch of DUAS.chapters.slice(0, 30)) {
    ch.entries.forEach((e, i) => { if (countOf(e.text) > 1) counted.push({ key: "dua:" + ch.id + ":" + i, n: countOf(e.text) }); });
  }
  assert(counted.length > 0, "مفيش ولا دعاء بعدد في أول 30 باب");
  const k = counted[0].key;
  const st = await apiPost(env, "/api/tasbih", { initData, action: "state", key: k, target: 100 });
  assert(st.targets[k] === undefined, "هدف دعاء اتغيّر من الشرائح: " + JSON.stringify(st.targets));
  const inc = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: k });
  assert(inc.counts[k] === 1, "عدّاد الدعاء ما اشتغلش: " + JSON.stringify(inc.counts));
});

await scenario("مواقيت الصلاة: بترجع الأوقات والهجري وطريقة الحساب", async ({ env }) => {
  const initData = signInit(424246, env.TELEGRAM_TOKEN);
  const d = await apiPost(env, "/api/prayer", { initData, lat: 30.05, lon: 31.24 });
  assert(d.ok === true, "الطلب فشل: " + JSON.stringify(d));
  assert(d.times && d.times.fajr === "05:10" && d.times.isha === "18:20", "المواقيت غلط: " + JSON.stringify(d.times));
  assert(d.hijri && /1448/.test(d.hijri), "التاريخ الهجري ناقص: " + d.hijri);
  assert(Number(d.method) === 5 && /مساحة/.test(d.methodName), "طريقة الحساب مش مذكورة: " + JSON.stringify({m:d.method, n:d.methodName}));
  assert(/aladhan/i.test(d.source), "المصدر مش مذكور: " + d.source);
  assert(d.fallback === false, "طلعت fallback من غير سبب");
});

await scenario("مواقيت من غير موقع بترجع القاهرة كبديل", async ({ env }) => {
  const initData = signInit(424247, env.TELEGRAM_TOKEN);
  const d = await apiPost(env, "/api/prayer", { initData });
  assert(d.ok === true && d.fallback === true, "ما رجعش بديل: " + JSON.stringify(d));
  assert(d.city === "القاهرة", "اسم المدينة البديلة غلط: " + d.city);
});

await scenario("مواقيت بتترفض من غير توقيع تليجرام", async ({ env }) => {
  const bad = await apiPost(env, "/api/prayer", { lat: 30, lon: 31 });
  assert(bad.ok === false, "قبل طلب من غير توقيع");
});

await scenario("الأذكار بترجع أبواب وخانات وأعداد", async ({ env }) => {
  const initData = signInit(424245, env.TELEGRAM_TOKEN);
  const d = await apiPost(env, "/api/adhkar", { initData });
  assert(d.ok && d.chapters.length >= 5, "أبواب ناقصة");
  const all = d.chapters.flatMap((c) => c.cells);
  assert(all.length > 50, "خانات قليلة: " + all.length);
  assert(all.every((e) => typeof e.count === "number" && e.count >= 1), "عدد ناقص");
  assert(all.some((e) => e.count > 1), "مفيش ولا ذكر بعدد أكبر من واحد");
  assert(all.every((e) => e.key && e.label && e.text), "خانة من غير مفتاح أو عنوان");
  assert(new Set(all.map((e) => e.key)).size === all.length, "فيه مفاتيح مكررة");
  assert(d.source && /حصن المسلم/.test(d.source), "المصدر مش مذكور: " + d.source);
  assert(!all.some((e) => /^الحمد لله وحده/.test(e.text)), "سطر افتتاح الباب ظاهر كذكر بعدد");
});

await scenario("الأذكار متقسّمة لخانات من غير ما يتغير ولا حرف", async () => {
  const { ADHKAR } = await import("../src/data/adhkar.js");
  const { splitEntry } = await import("../src/features/adhkar-parts.js");
  const chapter = (id) => ADHKAR.chapters[id].entries;
  const ap = chapter("after_prayer");

  // أذكار بعد الصلاة: التسبيح ٣٣/٣٣/٣٣ والتهليل لوحده
  const tasbih = splitEntry(ap[3].text);
  assert(tasbih.length === 4, "عدد أجزاء التسبيح غلط: " + tasbih.length);
  assert(tasbih[0].text === "سبحان الله" && tasbih[0].count === 33, "سبحان الله غلط");
  assert(tasbih[1].text === "والحمد لله" && tasbih[1].count === 33, "الحمد لله غلط");
  assert(tasbih[2].text === "والله أكبر" && tasbih[2].count === 33, "الله أكبر غلط");
  assert(/^لا إله إلا الله وحده لا شريك له/.test(tasbih[3].text) && tasbih[3].count === 1, "التهليل غلط");

  // الاستغفار بعد الصلاة: استغفار ٣ ثم «اللهم أنت السلام»
  const first = splitEntry(ap[0].text);
  assert(first.length === 2 && first[0].count === 3 && /^اللهم أنت السلام/.test(first[1].text), "أول ذكر بعد الصلاة غلط");

  // النوم: ثلاث تسبيحات بأعدادها
  const sleep = splitEntry(chapter("sleep")[7].text);
  assert(sleep.length === 3 && sleep[2].count === 34, "تسبيح النوم غلط: " + JSON.stringify(sleep.map((p) => p.count)));

  // كل جزء لازم يكون نصه موجود حرفيًا في الأصل، ومفيش حرف اتغير
  for (const [cid, ch] of Object.entries(ADHKAR.chapters)) {
    ch.entries.forEach((e, i) => {
      splitEntry(e.text).forEach((p) => {
        assert(e.text.includes(p.text), `الجزء مش موجود حرفيًا في ${cid}[${i}]: ${p.text.slice(0, 30)}`);
        assert(p.text.trim() === p.text, `مسافات زيادة في ${cid}[${i}]`);
      });
    });
  }

  // اللي الكتاب سايبه ذكر واحد بعدد واحد يفضل ذكر واحد
  const quls = splitEntry(chapter("morning")[2].text);
  assert(quls.length === 1 && quls[0].count === 3, "المعوذات اتقسمت وهي ذكر واحد");
});

await scenario("خانة التسبيح بعد الصلاة ليها عدّاد مستقل", async ({ env }) => {
  const initData = signInit(424248, env.TELEGRAM_TOKEN);
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:3:0" });
  await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:3:0" });
  const s = await apiPost(env, "/api/tasbih", { initData, action: "inc", key: "after_prayer:3:1" });
  assert(s.counts["after_prayer:3:0"] === 2, "عدّاد سبحان الله غلط");
  assert(s.counts["after_prayer:3:1"] === 1, "عدّاد الحمد لله غلط");
  const d = await apiPost(env, "/api/adhkar", { initData });
  const keys = d.chapters.flatMap((c) => c.cells.map((x) => x.key));
  assert(keys.includes("after_prayer:3:0") && keys.includes("after_prayer:3:3"), "مفاتيح الخانات مش مطابقة");
});

await scenario("بنك الأسئلة كبير ومصادره كاملة", async () => {
  const { QUIZ } = await import("../src/data/quiz.js");
  assert(QUIZ.length >= 300, "البنك صغير: " + QUIZ.length);
  assert(QUIZ.every((q) => q.source && q.status), "سؤال من غير مصدر");
  assert(QUIZ.filter((q) => q.basis === "ayah").length >= 100, "أسئلة الآيات قليلة");
  const quran = QUIZ.filter((q) => q.cat === "quran");
  assert(quran.every((q) => /سورة/.test(q.source)), "مصدر قرآني من غير سورة");
});

console.log(`\n${passes} نجحوا، ${failures} فشلوا`);
if (failures > 0) process.exit(1);
