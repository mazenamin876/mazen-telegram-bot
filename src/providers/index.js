// مزوّدو الموديل. كلهم نفس الشكل: chat(env, cfg, {system, user, maxTokens}) -> نص.
// تغيير المزوّد = تغيير MODEL_PROVIDER في wrangler.toml، مش تغيير كود.

async function postJSON(url, body, headers = {}, timeoutMs = 25000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("رد مش JSON: " + text.slice(0, 200));
    }
  } finally {
    clearTimeout(timer);
  }
}

function mockReply(system, user) {
  const head = String(user).replace(/\s+/g, " ").slice(0, 90);
  return `[رد تجريبي] وصلني طلبك: "${head}".\nده رد وهمي عشان تشوف الشكل من غير أي مفتاح API.`;
}

async function gemini(env, cfg, system, user, maxTokens) {
  const key = env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY مش موجود");
  const model = cfg.model.name || "gemini-2.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const data = await postJSON(
    url,
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { temperature: cfg.model.temperature, maxOutputTokens: maxTokens },
    },
    { "x-goog-api-key": key },
    cfg.model.timeoutMs
  );
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const out = parts.map((p) => p.text || "").join("").trim();
  if (!out) throw new Error("رد فاضي من Gemini: " + JSON.stringify(data).slice(0, 200));
  return out;
}

async function openAICompatible(env, cfg, system, user, maxTokens, { baseUrl, apiKey, model }) {
  if (!apiKey) throw new Error("مفتاح المزوّد مش موجود");
  const data = await postJSON(
    `${baseUrl.replace(/\/$/, "")}/chat/completions`,
    {
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: cfg.model.temperature,
      max_tokens: maxTokens,
    },
    { authorization: `Bearer ${apiKey}` },
    cfg.model.timeoutMs
  );
  const out = data?.choices?.[0]?.message?.content?.trim();
  if (!out) throw new Error("رد فاضي من المزوّد: " + JSON.stringify(data).slice(0, 200));
  return out;
}

async function groq(env, cfg, system, user, maxTokens) {
  return openAICompatible(env, cfg, system, user, maxTokens, {
    baseUrl: "https://api.groq.com/openai/v1",
    apiKey: env.GROQ_API_KEY,
    model: cfg.model.name || "llama-3.3-70b-versatile",
  });
}

async function openai(env, cfg, system, user, maxTokens) {
  return openAICompatible(env, cfg, system, user, maxTokens, {
    baseUrl: env.MODEL_BASE_URL || "https://api.openai.com/v1",
    apiKey: env.MODEL_API_KEY,
    model: cfg.model.name || "gpt-4o-mini",
  });
}

async function workersAI(env, cfg, system, user, maxTokens) {
  if (!env.AI) throw new Error("Workers AI مش مربوط (binding AI)");
  const model = cfg.model.name || "@cf/meta/llama-3.1-8b-instruct";
  const res = await env.AI.run(model, {
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    max_tokens: maxTokens,
    temperature: cfg.model.temperature,
  });
  const out = (res?.response || "").trim();
  if (!out) throw new Error("رد فاضي من Workers AI");
  return out;
}

export async function chat(env, cfg, { system, user, maxTokens }) {
  const tokens = maxTokens || cfg.model.maxOutputTokens;
  switch (cfg.model.provider) {
    case "mock":
      return mockReply(system, user);
    case "gemini":
      return gemini(env, cfg, system, user, tokens);
    case "groq":
      return groq(env, cfg, system, user, tokens);
    case "openai":
      return openai(env, cfg, system, user, tokens);
    case "workersai":
      return workersAI(env, cfg, system, user, tokens);
    default:
      throw new Error(`مزوّد غير معروف: ${cfg.model.provider}`);
  }
}
