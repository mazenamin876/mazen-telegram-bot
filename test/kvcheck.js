// فحص سريع لمخزن KV جوه بيئة Cloudflare الحقيقية (workerd).
// التشغيل:
//   npx wrangler dev --local --config test/kvcheck.toml --port 8799
//   curl -s localhost:8799/
// بيطبع نتيجة كل عملية، ولو فيه فشل بيظهر في الرد.

import { createStore, getNum, getJSON, putJSON } from "../src/store.js";

export default {
  async fetch(request, env) {
    const store = createStore(env);
    const out = { kind: store.kind, steps: [] };
    const step = async (name, fn) => {
      try {
        out.steps.push({ name, result: await fn() });
      } catch (err) {
        out.steps.push({ name, error: String(err && err.message) });
      }
    };

    await step("put/get", async () => {
      await store.put("kv:test:a", "42", 120);
      return await store.get("kv:test:a");
    });
    await step("getNum", async () => getNum(store, "kv:test:a"));
    await step("putJSON/getJSON", async () => {
      await putJSON(store, "kv:test:json", { points: 7, name: "مازن" }, 120);
      return await getJSON(store, "kv:test:json", null);
    });
    await step("list", async () => await store.list("kv:test:", 10));
    await step("missing key", async () => await store.get("kv:test:nope"));
    await step("delete", async () => {
      await store.del("kv:test:a");
      return await store.get("kv:test:a");
    });

    return new Response(JSON.stringify(out, null, 2), { headers: { "content-type": "application/json" } });
  },
};
