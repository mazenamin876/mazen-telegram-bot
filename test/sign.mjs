// يوقّع initData زي تليجرام (لتجربة التطبيق محليًا على مقاس موبايل)
import { createHmac } from "node:crypto";

const token = process.env.TELEGRAM_TOKEN || "123:TEST";
const uid = Number(process.env.UID || 555000111);
const params = new URLSearchParams();
params.set("auth_date", String(Math.floor(Date.now() / 1000)));
params.set("query_id", "AAH_local");
params.set("user", JSON.stringify({ id: uid, first_name: "مازن" }));
const dcs = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
const secret = createHmac("sha256", "WebAppData").update(token).digest();
params.set("hash", createHmac("sha256", secret).update(dcs).digest("hex"));
process.stdout.write(params.toString());
