import { chat } from "../providers/index.js";
import { isArabic } from "../text.js";

const SYSTEMS = {
  sum:
    "أنت مساعد عربي بيلخّص النصوص. لخّص في نقاط قصيرة وواضحة، من غير مقدمة ولا حشو. " +
    "لو النص مش عربي لخّصه بالعربي. ما تضفش أي معلومة مش موجودة في النص. " +
    "لو النص قصير أوي ومش محتاج تلخيص، قول كده في سطر.",
  trans:
    "أنت مترجم محترف. ترجم النص بأسلوب طبيعي وحافظ على المعنى. " +
    "اكتب الترجمة بس من غير أي شرح أو تعليق أو ملاحظات.",
  proof:
    "أنت مدقق لغوي عربي. صحّح الأخطاء الإملائية والنحوية وأعد الصياغة بالعربية الفصحى " +
    "مع الحفاظ على المعنى وأسلوب الكاتب. اكتب النص المصحح بس من غير تعليق. " +
    "لو النص سليم، رجّعه زي ما هو.",
  "cv:resume":
    "أنت كاتب سير ذاتية محترف. اكتب سيرة ذاتية عربية منظمة بعناوين: البيانات، الهدف الوظيفي، " +
    "التعليم، الخبرة، المهارات، اللغات. نص عادي من غير جداول ومن غير رموز ماركداون. " +
    "ما تخترعش خبرة أو شهادة مش موجودة في اللي اتبعتلك.",
  "cv:cover":
    "أنت كاتب رسائل تعريف محترف. اكتب رسالة تعريف عربية قصيرة (١٥٠–٢٠٠ كلمة)، " +
    "بنبرة محترمة وواثقة، ومربوطة بالوظيفة اللي بيقدم عليها. " +
    "نص عادي من غير رموز ماركداون. ما تخترعش خبرة مش موجودة.",
};

const USERS = {
  sum: (t) => `لخّص النص ده:\n\n${t}`,
  trans: (t) => `ترجم النص ده:\n\n${t}`,
  proof: (t) => `صحّح النص ده:\n\n${t}`,
  "cv:resume": (t) => `دي بياناتي:\n\n${t}`,
  "cv:cover": (t) => `دي بياناتي:\n\n${t}`,
};

// الاتجاه أوتوماتيك: عربي ← إنجليزي، وغير كده ← عربي.
export function translateDirection(input) {
  return isArabic(input) ? "من العربية إلى الإنجليزية" : "من الإنجليزية إلى العربية";
}

export function buildPrompt(kind, input) {
  const base = SYSTEMS[kind];
  if (!base) throw new Error("نوع غير معروف: " + kind);
  const system = kind === "trans" ? `${base}\nالاتجاه: ${translateDirection(input)}.` : base;
  return { system, user: USERS[kind](input) };
}

export async function runModelFeature(env, cfg, kind, input) {
  const { system, user } = buildPrompt(kind, input);
  const maxTokens = kind === "cv:resume" ? Math.max(cfg.model.maxOutputTokens, 900) : cfg.model.maxOutputTokens;
  return chat(env, cfg, { system, user, maxTokens });
}
