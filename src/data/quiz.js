// بنك أسئلة المسابقة.
//
// status: "unreviewed" معناها إن محدش متخصص راجعها لسه. اقرأ docs/quiz-sources.md قبل النشر.
// sourceType:
//   ayah       = آية قرآنية، رقمها ونصها اتأكدوا من واجهة قرآنية (api.alquran.cloud)
//   hadith     = حديث من الصحيحين أو غيرهما
//   sirah      = السيرة النبوية
//   mushaf     = ترتيب المصحف / تقسيمه
//   consensus  = أمر متفق عليه بين المذاهب أو معلوم بالضرورة
//
// كل سؤال 4 اختيارات، والإجابة الصح واحدة بس.

export const QUIZ = [
  // ---------- سهل ----------
  {
    id: "q001", level: 1, cat: "fiqh", status: "unreviewed", sourceType: "hadith",
    q: "كم عدد أركان الإسلام؟",
    options: ["ثلاثة", "أربعة", "خمسة", "سبعة"],
    answer: 2,
    source: "حديث «بُني الإسلام على خمس» — رواه البخاري ومسلم",
  },
  {
    id: "q002", level: 1, cat: "fiqh", status: "unreviewed", sourceType: "hadith",
    q: "كم عدد الصلوات المفروضة في اليوم والليلة؟",
    options: ["ثلاث", "خمس", "ست", "سبع"],
    answer: 1,
    source: "فرض الصلوات الخمس ليلة الإسراء والمعراج — متفق عليه",
  },
  {
    id: "q003", level: 1, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "في أي شهر هجري يصوم المسلمون؟",
    options: ["شعبان", "رمضان", "رجب", "ذو الحجة"],
    answer: 1,
    source: "سورة البقرة، الآية 185",
  },
  {
    id: "q004", level: 1, cat: "quran", status: "unreviewed", sourceType: "mushaf",
    q: "ما أول سورة في المصحف؟",
    options: ["البقرة", "الفاتحة", "العلق", "الناس"],
    answer: 1,
    source: "ترتيب المصحف — سورة الفاتحة أول سورة، وعدد آياتها 7",
  },
  {
    id: "q005", level: 1, cat: "fiqh", status: "unreviewed", sourceType: "consensus",
    q: "كم عدد ركعات صلاة المغرب؟",
    options: ["ركعتان", "ثلاث", "أربع", "خمس"],
    answer: 1,
    source: "السنة العملية المتواترة، ومتفق عليه بين المذاهب",
  },
  {
    id: "q006", level: 1, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "إلى أي مكان يتوجه المسلمون في الصلاة؟",
    options: ["بيت المقدس", "المسجد الحرام بمكة", "المسجد النبوي", "جبل عرفة"],
    answer: 1,
    source: "سورة البقرة، الآية 144",
  },
  {
    id: "q007", level: 1, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "ما اسم الكتاب الذي أنزله الله على محمد ﷺ؟",
    options: ["التوراة", "الإنجيل", "القرآن", "الزبور"],
    answer: 2,
    source: "سورة البقرة، الآية 185",
  },
  {
    id: "q008", level: 1, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "في أي مدينة يوجد المسجد الحرام؟",
    options: ["المدينة المنورة", "مكة المكرمة", "القدس", "الطائف"],
    answer: 1,
    source: "سورة آل عمران، الآية 96",
  },

  // ---------- متوسط ----------
  {
    id: "q009", level: 2, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "في أي سورة توجد آية الكرسي؟",
    options: ["آل عمران", "البقرة", "النساء", "الأنعام"],
    answer: 1,
    source: "سورة البقرة، الآية 255",
  },
  {
    id: "q010", level: 2, cat: "quran", status: "unreviewed", sourceType: "mushaf",
    q: "ما أطول سورة في القرآن الكريم؟",
    options: ["آل عمران", "البقرة", "النساء", "الأعراف"],
    answer: 1,
    source: "سورة البقرة، وعدد آياتها 286 — أطول سور المصحف",
  },
  {
    id: "q011", level: 2, cat: "seerah", status: "unreviewed", sourceType: "sirah",
    q: "ما أول مسجد بناه النبي ﷺ بعد الهجرة؟",
    options: ["المسجد النبوي", "مسجد قباء", "المسجد الأقصى", "مسجد القبلتين"],
    answer: 1,
    source: "السيرة النبوية لابن هشام",
  },
  {
    id: "q012", level: 2, cat: "seerah", status: "unreviewed", sourceType: "sirah",
    q: "من أول الخلفاء الراشدين؟",
    options: ["عمر بن الخطاب", "أبو بكر الصديق", "عثمان بن عفان", "علي بن أبي طالب"],
    answer: 1,
    source: "السيرة والتواريخ، وبإجماع المسلمين",
  },
  {
    id: "q013", level: 2, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "في أي غزوة انتصر المسلمون على قريش في رمضان من السنة الثانية للهجرة؟",
    options: ["أُحد", "بدر", "الخندق", "حنين"],
    answer: 1,
    source: "سورة آل عمران، الآية 123",
  },
  {
    id: "q014", level: 2, cat: "seerah", status: "unreviewed", sourceType: "sirah",
    q: "من الصحابي الملقب بـ«سيف الله المسلول»؟",
    options: ["خالد بن الوليد", "سعد بن أبي وقاص", "عمرو بن العاص", "أبو عبيدة بن الجراح"],
    answer: 0,
    source: "السيرة النبوية — لقّبه النبي ﷺ بهذا اللقب",
  },
  {
    id: "q015", level: 2, cat: "quran", status: "unreviewed", sourceType: "mushaf",
    q: "كم عدد أجزاء القرآن الكريم؟",
    options: ["20", "30", "40", "60"],
    answer: 1,
    source: "تقسيم المصحف المتواتر",
  },
  {
    id: "q016", level: 2, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "في أي سورة ذُكرت قصة أصحاب الكهف؟",
    options: ["الكهف", "مريم", "الأنبياء", "القصص"],
    answer: 0,
    source: "سورة الكهف، الآية 9",
  },
  {
    id: "q017", level: 2, cat: "seerah", status: "unreviewed", sourceType: "sirah",
    q: "من أول زوجات النبي ﷺ؟",
    options: ["عائشة", "خديجة بنت خويلد", "حفصة", "سودة"],
    answer: 1,
    source: "السيرة النبوية لابن هشام",
  },
  {
    id: "q018", level: 2, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "من الملك الذي نزل بالوحي على النبي ﷺ؟",
    options: ["ميكائيل", "جبريل", "إسرافيل", "مالك"],
    answer: 1,
    source: "سورة البقرة، الآية 97",
  },

  // ---------- صعب ----------
  {
    id: "q019", level: 3, cat: "seerah", status: "unreviewed", sourceType: "sirah",
    q: "كم سنة دعا النبي ﷺ في مكة قبل الهجرة؟",
    options: ["10 سنوات", "13 سنة", "15 سنة", "20 سنة"],
    answer: 1,
    source: "السيرة النبوية لابن هشام",
  },
  {
    id: "q020", level: 3, cat: "seerah", status: "unreviewed", sourceType: "sirah",
    q: "في أي غزوة استُشهد حمزة بن عبد المطلب؟",
    options: ["بدر", "أُحد", "الخندق", "خيبر"],
    answer: 1,
    source: "السيرة النبوية لابن هشام",
  },
  {
    id: "q021", level: 3, cat: "fiqh", status: "unreviewed", sourceType: "sirah",
    q: "في أي سنة هجرية فُرض صيام رمضان؟",
    options: ["الأولى", "الثانية", "الثالثة", "الرابعة"],
    answer: 1,
    source: "السيرة النبوية — فُرض صيام رمضان في السنة الثانية للهجرة",
  },
  {
    id: "q022", level: 3, cat: "quran", status: "unreviewed", sourceType: "mushaf",
    q: "أي سورة من هذه سُميت باسم امرأة؟",
    options: ["مريم", "النساء", "المجادلة", "الطلاق"],
    answer: 0,
    source: "سورة مريم — السورة التاسعة عشرة في المصحف",
  },
  {
    id: "q023", level: 3, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "في أي سورة وردت قصة يوسف عليه السلام كاملة؟",
    options: ["يوسف", "هود", "يونس", "الأنبياء"],
    answer: 0,
    source: "سورة يوسف",
  },
  {
    id: "q024", level: 3, cat: "quran", status: "unreviewed", sourceType: "hadith",
    q: "من الصحابي الذي كُلّف بجمع القرآن في خلافة أبي بكر؟",
    options: ["زيد بن ثابت", "أُبي بن كعب", "ابن مسعود", "معاذ بن جبل"],
    answer: 0,
    source: "صحيح البخاري — باب جمع القرآن",
  },
  {
    id: "q025", level: 3, cat: "quran", status: "unreviewed", sourceType: "ayah",
    q: "ما أول ما نزل من القرآن؟",
    options: ["الفاتحة", "﴿اقرأ﴾ من سورة العلق", "البقرة", "المدثر"],
    answer: 1,
    source: "سورة العلق، الآية 1 — متفق عليه",
  },
  {
    id: "q026", level: 3, cat: "seerah", status: "unreviewed", sourceType: "sirah",
    q: "ما اسم الغزوة التي حفر فيها المسلمون خندقًا حول المدينة؟",
    options: ["أُحد", "الخندق (الأحزاب)", "بدر", "تبوك"],
    answer: 1,
    source: "السيرة النبوية — غزوة الخندق في السنة الخامسة للهجرة",
  },
];
