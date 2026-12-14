// سيرفر محلي: بيشغّل نفس كود الـ Worker على HTTP، وبيطبع أي رسالة البوت كان هيبعتها
// بدل ما يبعتها لتليجرام فعلاً. مفيد عشان تجرب من غير توكن ومن غير نشر.
//
// التشغيل:
//   node test/server.js
// وبعدين من تيرمنال تاني:
//   curl -s localhost:8787/webhook -H 'content-type: application/json' \
//     -d '{"message":{"message_id":1,"chat":{"id":1},"from":{"id":1,"first_name":"مازن"},"text":"/start"}}'
//
// لو حطيت TELEGRAM_TOKEN الحقيقي في البيئة، الرسائل هتتبعت فعلاً للمستخدم صاحب الـ chat id.

import http from "node:http";
import worker from "../src/index.js";
import { loadConfig } from "../src/config.js";

const PORT = Number(process.env.PORT || 8787);
const REAL_TOKEN = process.env.TELEGRAM_TOKEN || "";
const env = {
  TELEGRAM_TOKEN: REAL_TOKEN || "0:LOCAL",
  MODEL_PROVIDER: process.env.MODEL_PROVIDER || "mock",
  MODEL_NAME: process.env.MODEL_NAME || "",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  PDF_HANDOFF_URL: process.env.PDF_HANDOFF_URL || "",
  LIMIT_PER_USER_PER_DAY: process.env.LIMIT_PER_USER_PER_DAY || "8",
  LIMIT_GLOBAL_PER_DAY: process.env.LIMIT_GLOBAL_PER_DAY || "400",
};
loadConfig(env);

if (!REAL_TOKEN) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith("https://api.telegram.org/")) {
      const method = u.split("/").pop();
      const body = init.body ? JSON.parse(init.body) : {};
      if (method === "sendMessage" || method === "editMessageText") {
        console.log(`\n--- ${method} → chat ${body.chat_id}`);
        console.log(body.text);
        if (body.reply_markup) console.log("[أزرار] " + JSON.stringify(body.reply_markup.inline_keyboard.map((r) => r.map((b) => b.text))));
      } else {
        console.log(`\n--- ${method} ${JSON.stringify(body).slice(0, 120)}`);
      }
      return new Response(JSON.stringify({ ok: true, result: { message_id: Date.now() % 100000 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return realFetch(url, init);
  };
  console.log("مفيش TELEGRAM_TOKEN: الرسائل هتتطبع هنا بس، مش هتتبعت.");
}

http
  .createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks).toString("utf8");
    const request = new Request(`http://localhost:${PORT}${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
    });
    try {
      const response = await worker.fetch(request, env, { waitUntil() {} });
      res.writeHead(response.status, { "content-type": response.headers.get("content-type") || "text/plain" });
      res.end(await response.text());
    } catch (err) {
      console.error(err);
      res.writeHead(500);
      res.end("error");
    }
  })
  .listen(PORT, () => console.log(`شغال على http://localhost:${PORT}`));
