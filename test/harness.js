// اختبار محلي كامل من غير تليجرام ومن غير أي مفتاح API.
// بيشغّل نفس كود الـ Worker، وبيستبدل الشبكة بردود وهمية.
// التشغيل: npm test

import worker, { handleUpdate } from "../src/index.js";
import { loadConfig } from "../src/config.js";
import { resetMemoryStore } from "../src/store.js";
import { QUIZ } from "../src/data/quiz.js";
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

console.log(`\n${passes} نجحوا، ${failures} فشلوا`);
if (failures > 0) process.exit(1);
