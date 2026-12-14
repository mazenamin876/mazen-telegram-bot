// كل حاجة قابلة للتغيير من غير ما تلمس الكود:
// قيم wrangler.toml [vars] أو الأسرار (secrets) بتتقرأ هنا.

function num(v, d) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

function bool(v, d) {
  if (v === undefined || v === null || v === "") return d;
  return /^(1|true|yes|on)$/i.test(String(v));
}

export function loadConfig(env = {}) {
  return {
    limits: {
      // استخدامات الذكاء الاصطناعي لكل مستخدم في اليوم
      perUserPerDay: num(env.LIMIT_PER_USER_PER_DAY, 8),
      // سقف اليوم لكل المستخدمين، عشان الباقة المجانية ما تخلصش في ساعة
      globalPerDay: num(env.LIMIT_GLOBAL_PER_DAY, 400),
      // أقصى عدد إجابات مسابقة للمستخدم في اليوم
      quizAnswersPerDay: num(env.LIMIT_QUIZ_PER_DAY, 20),
    },
    model: {
      provider: String(env.MODEL_PROVIDER || "mock").toLowerCase(),
      name: env.MODEL_NAME || "",
      temperature: num(env.MODEL_TEMPERATURE, 0.4),
      maxOutputTokens: num(env.MODEL_MAX_TOKENS, 700),
      timeoutMs: num(env.MODEL_TIMEOUT_MS, 25000),
    },
    prayer: {
      // 5 = الهيئة المصرية العامة للمساحة
      method: num(env.PRAYER_METHOD, 5),
      // كاش الـ CDN لطلب المواقيت (ثواني)
      cacheTtl: num(env.PRAYER_CACHE_TTL, 3600),
    },
    pdf: {
      // خدمة استخراج نص من PDF (اختياري). من غيرها البوت بيقول للمستخدم ينسخ النص.
      handoffUrl: env.PDF_HANDOFF_URL || "",
      maxBytes: num(env.PDF_MAX_BYTES, 5 * 1024 * 1024),
    },
    quiz: {
      showDraft: bool(env.QUIZ_SHOW_DRAFT, true),
    },
    // لو اتحدد، لازم تليجرام يبعت الهيدر السري مع كل تحديث
    webhookSecret: env.WEBHOOK_SECRET || "",
    maxInputChars: num(env.MAX_INPUT_CHARS, 4000),
  };
}
