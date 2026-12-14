// المدن المصرية الأساسية. ضيف أي مدينة بنفس الشكل.
// الإحداثيات هي اللي بتتحسب منها المواقيت، مش الاسم.
export const CITIES = {
  cairo: { name: "القاهرة", lat: 30.0444, lon: 31.2357 },
  giza: { name: "الجيزة", lat: 30.0131, lon: 31.2089 },
  alexandria: { name: "الإسكندرية", lat: 31.2001, lon: 29.9187 },
  fayoum: { name: "الفيوم", lat: 29.3084, lon: 30.8428 },
  mansoura: { name: "المنصورة", lat: 31.0409, lon: 31.3785 },
  asyut: { name: "أسيوط", lat: 27.1809, lon: 31.1837 },
};

export const DEFAULT_CITY = "cairo";
export const CITY_ORDER = ["cairo", "giza", "alexandria", "fayoum", "mansoura", "asyut"];
