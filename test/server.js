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
    // شاشة معاينة للمطورين: تفتح التطبيق المصغّر جوّه iframe وتدوس على حاجة
    // عشان ناخد لقطات من غير تليجرام. بتشتغل محليًا بس.
    if (req.url.startsWith("/__preview")) {
      const u = new URL(req.url, "http://localhost");
      const init = u.searchParams.get("init") || "";
      const step = u.searchParams.get("step") || "list";
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#eef1f5}iframe{border:0;width:430px;height:932px;display:block}</style>
<iframe id="f" src="/app?tgWebAppData=${encodeURIComponent(init)}"></iframe>
<script>
var step = ${JSON.stringify(step)};
var f = document.getElementById("f");
var done = 0;
setInterval(function () {
  var d; try { d = f.contentDocument; } catch (e) { return; }
  if (!d || !d.body) return;
  if (done === 0) {
    if (!d.getElementById("noanim")) {
      var st = d.createElement("style"); st.id = "noanim";
      st.textContent = "*{animation:none!important;transition:none!important}";
      d.head.appendChild(st);
    }
    if (step === "welcome") { done = 3; return; }
    var tabId = step.indexOf("top") === 0 ? "tab-top" : "tab-adhkar";
    var t = d.getElementById(tabId); if (t) { t.click(); done = 1; } return;
  }
  if (done === 1) {
    if (!d.querySelector(".srow")) return;
    done = 2;
    if (step.indexOf("tab:") === 0) {
      var chips = d.querySelectorAll(".tchip"); var i = Number(step.slice(4));
      if (chips[i]) { chips[i].click(); done = 3; }
    } else if (step.indexOf("row:") === 0) {
      var rows = d.querySelectorAll(".srow"); var j = Number(step.slice(4));
      if (rows[j]) { rows[j].click(); done = 3; }
    }
    return;
  }
  if (done === 2 && step.indexOf("row:") === 0) {
    var rows2 = d.querySelectorAll(".srow"); var k = Number(step.slice(4));
    if (rows2[k]) { rows2[k].click(); done = 3; }
  }
}, 120);
</script>`);
      return;
    }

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
