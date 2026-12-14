// كل الكلام اللي البوت بيقوله. مكان واحد، عشان تعديل النبرة يبقى سهل.

export const onlyText = "ابعتلي نص عادي، أو ابدأ من القائمة: /start";

export const menu = (name) => `أهلاً ${name} 👋\nاختار من اللي تحت:`;
export const menuAgain = "تحت أمرك، اختار:";
export const notUnderstood = "مش فاهم الطلب ده. اختار من القائمة:";

export const prayerError = "مش قادر أجيب المواقيت دلوقتي. جرّب تاني بعد شوية.";
export const prayerFooter = "الحساب: الهيئة المصرية العامة للمساحة.";

export const adhkarMenu = "اختار الأذكار:";
export const adhkarEmpty = "مفيش أذكار محمّلة.";

export const askSum = "ابعت النص اللي عايز تلخصه، وأنا أعملك ملخص في نقاط.";
export const askTrans = "ابعت النص وأنا أترجمه. عربي ← إنجليزي، وإنجليزي ← عربي، أوتوماتيك.";
export const askProof = "ابعت النص وأنا أصحح الأخطاء وأعيد الصياغة.";
export const cvMenu = "عايز إيه؟";
export const askCvResume =
  "ابعتلي في رسالة واحدة: اسمك، الوظيفة اللي بتقدم عليها، شغلك السابق أو خبرتك، تعليمك، وأي مهارات أو لغات.";
export const askCvCover =
  "ابعتلي في رسالة واحدة: اسمك، الوظيفة والشركة اللي بتراسلهم، خبرتك باختصار، وليه إنت مناسب.";

export const working = "بشتغل عليه...";
export const remaining = (n) =>
  n > 0 ? `باقي لك النهاردة ${n} استخدام من خدمات الذكاء الاصطناعي.` : "ده آخر استخدام ليك النهاردة.";
export const capUser = (n) =>
  `خلصت الـ${n} استخدام بتوع النهاردة. المواقيت والأذكار شغالين عادي، والباقي يرجع بعد منتصف الليل.`;
export const capGlobal = "الخدمة وصلت حدّها اليومي. جرّب بكرة إن شاء الله.";
export const modelError = "حصلت مشكلة في المعالجة. جرّب تاني بعد شوية.";
export const tooLong = (n) => `النص طويل أوي. أقصى طول ${n} حرف.`;

export const onlyPdf = "ابعت نص، أو ملف PDF.";
export const pdfTooBig = (mb) => `الملف كبير. أقصى حجم ${mb} ميجا.`;
export const pdfNotReady =
  "ملفات PDF لسه مش مدعومة في النسخة دي. افتح الملف وانسخ النص وابعتهولي، وأنا ألخصه على طول.";

export const quizIntro =
  "🎯 مسابقة\nكل إجابة صح بنقط. النقط بتتجمع على مدار الأسبوع، والمتصدرين بيظهروا كل أسبوع من جديد.";
export const quizMenu = "اختار:";
export const quizNoQuestions = "الأسئلة لسه مش جاهزة.";
export const quizAlready = "جاوبت سؤال النهاردة خلاص. شوف المتصدرين 🏆";
export const quizCap = (n) => `جاوبت ${n} سؤال النهاردة. كمّل بكرة.`;
export const quizRepeat = "جاوبت السؤال ده خلاص النهاردة.";
export const quizCorrect = (p) => `✅ صح. +${p} نقطة`;
export const quizWrong = (ans) => `❌ لأ. الإجابة الصح: ${ans}`;
export const quizSource = (s) => (s ? `\n📖 المصدر: ${s}` : "");
export const quizScore = (p) => `\nنقطتك الأسبوع ده: ${p}`;

export const topTitle = "🏆 المتصدرين الأسبوع ده";
export const topEmpty = "مفيش حد على المتصدرين لسه. كون أول واحد 🎯";
export const topYou = (rank, p) => `\n\nمكانك: ${rank} بـ${p} نقطة.`;

export const cityMenu = "اختار مدينتك:";
export const citySet = (name) => `تمام، خليتها ${name}.`;
