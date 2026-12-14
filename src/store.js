// مخزن بسيط: KV في الإنتاج، وذاكرة في الاختبارات والتشغيل المحلي.
// لو عايز تغيّر المخزن بعدين (D1 مثلاً)، ده الملف الوحيد اللي بيتغير.

const mem = new Map();

function memStore() {
  const now = () => Date.now();
  const alive = (e) => e && (!e.exp || e.exp > now());
  return {
    kind: "memory",
    async get(key) {
      const e = mem.get(key);
      return alive(e) ? e.value : null;
    },
    async put(key, value, ttl) {
      mem.set(key, { value: String(value), exp: ttl ? now() + ttl * 1000 : 0 });
    },
    async del(key) {
      mem.delete(key);
    },
    async list(prefix, limit = 100) {
      return [...mem.keys()].filter((k) => k.startsWith(prefix) && alive(mem.get(k))).slice(0, limit);
    },
  };
}

function kvStore(kv) {
  return {
    kind: "kv",
    async get(key) {
      return await kv.get(key);
    },
    async put(key, value, ttl) {
      if (ttl) await kv.put(key, String(value), { expirationTtl: ttl });
      else await kv.put(key, String(value));
    },
    async del(key) {
      await kv.delete(key);
    },
    async list(prefix, limit = 100) {
      const res = await kv.list({ prefix, limit });
      return res.keys.map((k) => k.name);
    },
  };
}

export function createStore(env) {
  return env && env.BOT_KV ? kvStore(env.BOT_KV) : memStore();
}

export function resetMemoryStore() {
  mem.clear();
}

export async function getNum(store, key) {
  const n = Number(await store.get(key));
  return Number.isFinite(n) ? n : 0;
}

export async function getJSON(store, key, fallback = null) {
  const raw = await store.get(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function putJSON(store, key, value, ttl) {
  await store.put(key, JSON.stringify(value), ttl);
}
