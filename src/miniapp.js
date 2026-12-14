// صفحة التطبيق المصغّر: مسابقة + أذكار + عدّاد تسبيح + متصدرين حيّين.
// HTML + CSS + JS بس. مفيش أي صورة أو خط أو سكربت من مكان تالت.

import { SURAH_NAMES } from "./data/surah-names.js";

export function renderMiniApp() {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<meta name="theme-color" content="#0b1020">
<title>مساعد</title>
<style>
  :root{
    --bg:#0b1020; --card:#1b2244; --card2:#232b52; --ink:#f2f5ff; --muted:#9aa5cc;
    --gold:#ffc857; --green:#3ddc97; --red:#ff6b6b; --violet:#8b5cf6; --line:rgba(255,255,255,.08);
  }
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  html,body{margin:0;padding:0;color:var(--ink);min-height:100%;
    background:radial-gradient(120% 80% at 50% 0%,#1a2450 0%,var(--bg) 55%,#070a15 100%);
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif}
  body{padding:12px 14px 104px}
  .wrap{max-width:520px;margin:0 auto}

  .top{display:flex;gap:8px;margin-bottom:10px}
  .bar{height:8px;border-radius:99px;background:rgba(255,255,255,.07);overflow:hidden;margin:0 0 14px}
  .bar>i{display:block;height:100%;width:100%;border-radius:99px;transform:scaleX(0);transform-origin:right center;
    background:linear-gradient(90deg,var(--violet),var(--green));transition:transform .45s cubic-bezier(.2,.8,.2,1)}

  .card{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:22px;
    padding:20px;box-shadow:0 18px 40px -20px rgba(0,0,0,.9);animation:in .28s ease both;margin-bottom:14px}
  @keyframes in{from{opacity:0;transform:translateY(12px) scale(.99)}to{opacity:1;transform:none}}

  h2.big{font-size:26px;margin:6px 0 8px;text-align:center;line-height:1.4}
  p.sub{color:var(--muted);text-align:center;font-size:14px;line-height:1.8;margin:0 0 18px}

  .btn{width:100%;border:0;border-radius:18px;padding:17px;font-family:inherit;font-size:17px;font-weight:800;
    color:#fff;background:linear-gradient(90deg,#6a5cff,#8b5cf6);cursor:pointer;margin-top:10px}
  .btn:active{transform:scale(.99)}
  .btn.ghost{background:transparent;border:1px solid var(--line);color:var(--muted);font-weight:700;font-size:15px}

  .pick{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:right;
    background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:18px;padding:18px;color:var(--ink);
    font-family:inherit;font-size:17px;font-weight:800;cursor:pointer;margin-bottom:12px}
  .pick small{display:block;color:var(--muted);font-weight:600;font-size:12px;margin-top:4px}
  .pick em{font-style:normal;color:var(--gold);font-size:14px;font-weight:800}

  .qtag{display:inline-block;font-size:12px;color:var(--gold);border:1px solid rgba(255,200,87,.35);
    border-radius:99px;padding:4px 10px;margin-bottom:12px}
  .q{font-size:19px;line-height:1.75;font-weight:700;margin:0 0 16px;white-space:pre-line}
  .opt{width:100%;text-align:right;background:rgba(255,255,255,.04);color:var(--ink);border:1px solid var(--line);
    border-radius:16px;padding:16px;font-size:16px;font-family:inherit;margin-bottom:10px;cursor:pointer;
    transition:transform .12s,background .2s,border-color .2s}
  .opt:active{transform:scale(.985)}
  .opt.right{background:rgba(61,220,151,.14);border-color:rgba(61,220,151,.6);animation:pop .3s}
  .opt.wrong{background:rgba(255,107,107,.12);border-color:rgba(255,107,107,.55);animation:shake .3s}
  @keyframes pop{50%{transform:scale(1.02)}}
  @keyframes shake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
  .fb{font-size:15px;line-height:1.8;margin-top:6px}
  .src{display:block;color:var(--muted);font-size:13px;margin-top:8px}
  .gain{color:var(--green);font-weight:800}

  .prog{display:flex;align-items:center;justify-content:space-between;color:var(--muted);font-size:13px;margin-bottom:8px}
  .prog b{color:var(--ink)}

  .score{font-size:56px;font-weight:800;text-align:center;line-height:1;margin:10px 0 4px;
    background:linear-gradient(180deg,#fff,#9aa5cc);-webkit-background-clip:text;background-clip:text;color:transparent}
  .move{text-align:center;font-size:16px;font-weight:700;margin:10px 0 0}
  .move.up{color:var(--green)} .move.down{color:var(--red)} .move.same{color:var(--muted)}

  .tabs{position:fixed;inset:auto 0 0 0;max-width:520px;margin-inline:auto;display:flex;gap:4px;
    padding:8px 10px calc(9px + env(safe-area-inset-bottom));
    background:linear-gradient(180deg,rgba(11,16,32,.15),rgba(8,11,22,.97) 45%);backdrop-filter:blur(14px)}
  .tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;background:transparent;border:0;
    color:var(--muted);font-family:inherit;font-size:11px;font-weight:700;padding:8px 4px 6px;
    border-radius:16px;cursor:pointer;transition:background .18s,color .18s}
  .tab i{font-style:normal;font-size:19px;line-height:1}
  .tab.on{background:rgba(139,92,246,.16);color:var(--ink)}

  .board{position:relative}
  .row{display:flex;align-items:center;gap:12px;padding:13px 10px;border-radius:14px;margin-bottom:6px;
    background:rgba(255,255,255,.03);border:1px solid transparent;will-change:transform}
  .row.me{background:rgba(106,92,255,.16);border-color:rgba(139,92,246,.5)}
  .row.moved{animation:glow .9s ease}
  @keyframes glow{0%{box-shadow:0 0 0 0 rgba(61,220,151,.55)}100%{box-shadow:0 0 0 14px rgba(61,220,151,0)}}
  .rank{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;font-weight:800;font-size:14px;
    background:rgba(255,255,255,.06);color:var(--muted);flex:none}
  .rank.g{background:linear-gradient(180deg,#ffd76a,#f0a500);color:#2a1c00}
  .rank.s{background:linear-gradient(180deg,#dfe6f5,#a9b4cc);color:#1a1f2e}
  .rank.b{background:linear-gradient(180deg,#e0a878,#b5764a);color:#2a1608}
  .who{flex:1;min-width:0}
  .who b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .who small{color:var(--muted);font-size:11px}
  .pts{color:var(--gold);font-weight:800;font-size:16px;flex:none}
  .live{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:12px;margin-bottom:10px}
  .dot{width:7px;height:7px;border-radius:50%;background:var(--green);animation:pulse 1.6s infinite}
  @keyframes pulse{50%{opacity:.25}}

  .refbox{margin:10px 0 0;text-align:right}.refbox summary{cursor:pointer;font-size:13px;color:#2b6cb0;list-style:none}.refbox summary::-webkit-details-marker{display:none}.refbox p{margin:8px 0 0;font-size:12px;line-height:1.9;color:#4a5568}
  .dial{width:200px;height:200px;margin:8px auto 14px;border-radius:50%;display:grid;place-items:center;
    background:radial-gradient(circle at 50% 35%,#2b3566,#151a33 70%);border:2px solid rgba(255,255,255,.1);
    box-shadow:0 0 0 10px rgba(106,92,255,.07),inset 0 0 40px rgba(0,0,0,.5);cursor:pointer;
    transition:transform .08s;user-select:none}
  .dial:active{transform:scale(.97)}
  .dial b{font-size:50px;line-height:1;font-weight:800}
  .dial span{display:block;color:var(--muted);font-size:13px;margin-top:8px;text-align:center}
  .chips{display:flex;gap:8px;justify-content:center;margin:6px 0 4px}
  .tchip{background:rgba(255,255,255,.05);border:1px solid var(--line);color:var(--muted);border-radius:12px;
    padding:9px 14px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer}
  .tchip.on{background:rgba(61,220,151,.14);border-color:rgba(61,220,151,.5);color:var(--ink)}
  .ghost2{width:100%;margin-top:12px;background:transparent;border:1px solid var(--line);color:var(--muted);
    border-radius:14px;padding:13px;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}

  /* كأس الاحتفال: CSS بس، من غير أي صورة أو ميديا */
  .celebrate{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:60}
  .celebrate .wrapc{display:flex;flex-direction:column;align-items:center;gap:10px;
    animation:pop .55s cubic-bezier(.2,1.7,.45,1) both, fadeup .55s ease 1.15s forwards}
  .cup{position:relative;width:104px;height:104px;animation:cupin .5s cubic-bezier(.2,1.7,.45,1) both}
  .cup .bowl{position:absolute;left:50%;top:14px;transform:translateX(-50%);width:62px;height:50px;
    background:linear-gradient(160deg,#ffd76a,#f0a92a 70%);border-radius:6px 6px 32px 32px;
    box-shadow:inset 0 -6px 0 rgba(0,0,0,.12),0 6px 18px rgba(240,169,42,.35)}
  .cup .h{position:absolute;top:20px;width:22px;height:26px;border:5px solid #f0a92a;border-radius:50%}
  .cup .h.l{left:2px}.cup .h.r{right:2px}
  .cup .stem{position:absolute;left:50%;top:62px;transform:translateX(-50%);width:12px;height:16px;
    background:linear-gradient(180deg,#f0a92a,#d99416)}
  .cup .base{position:absolute;left:50%;top:78px;transform:translateX(-50%);width:50px;height:11px;
    border-radius:6px;background:linear-gradient(160deg,#ffd76a,#d99416)}
  .cup .shine{position:absolute;left:34px;top:20px;width:8px;height:22px;border-radius:6px;
    background:rgba(255,255,255,.55);transform:rotate(12deg)}
  .cln{background:rgba(10,16,34,.86);border:1px solid rgba(61,220,151,.5);border-radius:14px;
    padding:9px 14px;font-size:13.5px;font-weight:800;color:#dff7ea;text-align:center}
  @keyframes pop{0%{transform:translateY(46px) scale(.35);opacity:0}
    62%{transform:translateY(-6px) scale(1.09);opacity:1}100%{transform:translateY(0) scale(1);opacity:1}}
  @keyframes cupin{0%{transform:rotate(-12deg) scale(.5)}70%{transform:rotate(5deg) scale(1.06)}100%{transform:rotate(0) scale(1)}}
  @keyframes fadeup{to{opacity:0;transform:translateY(-28px) scale(.97)}}
  .allow{font-size:11px;color:var(--muted);margin:0 0 10px;text-align:center}
  /* ---------- قسم الأدعية ---------- */
  .seg{display:flex;gap:6px;background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:14px;
    padding:4px;margin-bottom:10px}
  .sg{flex:1;background:transparent;border:0;color:var(--muted);font-family:inherit;font-weight:800;font-size:13px;
    padding:9px 6px;border-radius:11px;cursor:pointer}
  .sg.on{background:rgba(106,92,255,.22);color:var(--ink)}
  .drow{display:flex;align-items:center;gap:8px;width:100%;text-align:right;background:rgba(255,255,255,.035);
    border:1px solid var(--line);border-radius:14px;padding:12px 13px;margin-bottom:7px;color:var(--ink);
    font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
  .drow span{flex:1}
  .drow em{font-style:normal;color:var(--muted);font-size:11px;font-weight:700}
  .dcard{background:rgba(255,255,255,.035);border:1px solid var(--line);border-radius:16px;padding:13px;
    margin-bottom:9px;cursor:default}
  .dcard.tap{cursor:pointer}
  .dcard.done{border-color:rgba(61,220,151,.5);background:rgba(61,220,151,.08)}
  .dtext{margin:0;font-size:14.5px;line-height:2;color:#e6ebff;white-space:pre-line}
  .dcount2{margin-top:9px;display:inline-flex;align-items:baseline;gap:5px;background:rgba(255,255,255,.05);
    border:1px solid var(--line);border-radius:11px;padding:6px 11px;font-size:12.5px;font-weight:800;
    color:var(--gold);font-family:inherit;direction:ltr}
  .dcard.done .dcount2{color:var(--green);border-color:rgba(61,220,151,.45)}
  /* ---------- مهام اليوم ---------- */
  .task{display:flex;align-items:center;gap:10px;width:100%;background:rgba(255,255,255,.035);
    border:1px solid var(--line);border-radius:15px;padding:11px 12px;margin-bottom:7px;color:var(--ink);
    font-family:inherit;text-align:right;cursor:pointer}
  .task .tstate{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;flex:none;
    font-size:12px;font-weight:800;border:1px solid var(--line);color:var(--muted)}
  .task.done .tstate{background:rgba(61,220,151,.18);border-color:rgba(61,220,151,.55);color:var(--green)}
  .task.open .tstate{border-color:rgba(255,199,74,.6);color:var(--gold)}
  .task .tmain{flex:1;min-width:0}
  .task .tt{display:block;font-size:13.5px;font-weight:800}
  .task .ts{display:block;font-size:10.5px;color:var(--muted);margin-top:2px}
  .task .tprog{font-size:11px;font-weight:800;color:var(--gold);direction:ltr}
  .task.done .tprog{color:var(--green)}
  .kbar{height:7px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin:9px 0}
  .kbar>i{display:block;height:100%;width:100%;transform-origin:right center;border-radius:99px;
    background:linear-gradient(90deg,var(--violet),var(--green))}
  .kmeta{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:10px}
  /* ---------- ورقة الفتح ---------- */
  .sheet{position:fixed;inset:0;z-index:70;background:rgba(6,9,18,.92);display:grid;place-items:center;padding:22px}
  .sheet .in{width:100%;max-width:420px;background:linear-gradient(180deg,#1c2450,#141a35);border:1px solid var(--line);
    border-radius:22px;padding:20px;animation:pop .4s cubic-bezier(.2,1.6,.45,1) both}
  .sheet .kind{font-size:10.5px;font-weight:800;color:var(--gold);margin-bottom:10px}
  .sheet .txt{font-size:16px;line-height:2;color:#e9eeff;margin:0 0 12px;white-space:pre-line}
  .sheet .src{font-size:10.5px;color:var(--muted);line-height:1.8;margin:0 0 14px}
  .gear{position:fixed;top:8px;left:10px;z-index:40;background:rgba(255,255,255,.06);border:1px solid var(--line);
    color:var(--muted);width:30px;height:30px;border-radius:50%;font-size:14px;cursor:pointer;font-family:inherit}
  .dch{font-size:15px;line-height:1.95;margin:0 0 10px;color:#e6ebff;white-space:pre-line}
  .muted{color:var(--muted);font-size:13px;text-align:center;padding:18px 0}
  .srow{display:flex;justify-content:space-between;align-items:center;padding:14px 6px;border-bottom:1px solid var(--line);cursor:pointer;text-decoration:none;color:inherit}
  .srow:last-child{border-bottom:0}
  .snum{width:34px;height:34px;border-radius:12px;background:rgba(255,255,255,.06);display:grid;place-items:center;
    font-weight:800;color:var(--muted);flex:none;font-size:13px}
  .sname{flex:1;font-weight:700;padding-inline:12px;font-size:16px}
  .sayah{color:var(--muted);font-size:13px;flex:none;display:flex;align-items:center;gap:6px}
  .spin{width:26px;height:26px;border-radius:50%;border:3px solid rgba(255,255,255,.15);border-top-color:var(--violet);
    margin:30px auto;animation:sp .8s linear infinite}
  @keyframes sp{to{transform:rotate(360deg)}}

  /* ---------- شريط المواقيت: سطر واحد رفيع فوق ---------- */
  .pbar{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.035);border:1px solid var(--line);
    border-radius:14px;padding:7px 11px;margin-bottom:6px}
  .pbnext{font-size:12px;font-weight:800;white-space:nowrap}
  .pbnext em{font-style:normal;color:var(--gold);font-weight:800;margin-inline-start:4px}
  .pbcd{margin-inline-start:auto;font-size:12px;font-weight:800;color:var(--green);
    font-variant-numeric:tabular-nums;white-space:nowrap}
  .pbmeta{font-size:9.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46%}
  .pbtimes{display:flex;justify-content:space-between;gap:4px;font-size:9px;color:var(--muted);
    padding:0 3px;margin-bottom:8px;font-variant-numeric:tabular-nums}
  .pbtimes .now{color:var(--ink);font-weight:800}
  .pbsrc{font-size:8.5px;color:#6b769f;text-align:center;margin:-5px 0 8px;white-space:nowrap;
    overflow:hidden;text-overflow:ellipsis}

  .stats{display:flex;gap:6px;margin-bottom:10px}
  .stat{flex:1;background:rgba(255,255,255,.035);border:1px solid var(--line);border-radius:14px;
    padding:8px 6px;text-align:center;line-height:1.2}
  .stat b{display:block;font-size:15px;font-weight:800}
  .stat small{color:var(--muted);font-weight:600;font-size:10.5px}

  /* ---------- خانات الأذكار: دواير ---------- */
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;justify-items:center}
  .cell{width:100%;aspect-ratio:1;border-radius:50%;cursor:pointer;position:relative;
    background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.07),rgba(255,255,255,.03));
    border:1px solid var(--line);display:grid;place-items:center;padding:12px;
    transition:transform .12s ease,background .2s ease,border-color .2s ease}
  .cell:active{transform:scale(.96)}
  .cell.done{background:radial-gradient(circle at 50% 30%,rgba(61,220,151,.20),rgba(61,220,151,.07));
    border-color:rgba(61,220,151,.55)}
  .cin{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
    text-align:center;width:100%;overflow:hidden}
  .clabel{font-size:9.5px;line-height:1.35;font-weight:700;color:#c9d2ee;display:-webkit-box;
    -webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:100%}
  .cnum{display:flex;align-items:baseline;gap:1px;direction:ltr;font-variant-numeric:tabular-nums;line-height:1}
  .cnum b{font-size:21px;font-weight:800;color:var(--gold)}
  .cnum i{font-style:normal;font-size:11px;color:var(--muted);font-weight:700}
  .cell.done .cnum b{color:var(--green)}
  .cell.done .cnum i{color:rgba(61,220,151,.8)}
  .cdone{display:none;font-size:9px;font-weight:800;color:var(--green);letter-spacing:.2px}
  .cell.done .cdone{display:block}
  .dial.done{border-color:rgba(61,220,151,.55);box-shadow:0 0 0 10px rgba(61,220,151,.10),inset 0 0 40px rgba(0,0,0,.5)}
  .dial.done b{color:var(--green)}
  .doneline{margin:0 0 6px;text-align:center;font-size:13px;font-weight:800;color:var(--green)}
</style>
</head>
<body>
<button class="gear" id="gear" type="button" aria-label="الإعدادات">\u2699</button>
<div class="wrap">
  <section class="pbar">
    <span class="pbnext"><span id="pnext">—</span><em id="pnextt">—</em></span>
    <span class="pbcd" id="pcd">--:--:--</span>
    <span class="pbmeta"><span id="pcity">القاهرة</span> · <span id="phijri">—</span></span>
  </section>
  <div class="pbtimes" id="pstrip"><span>الفجر —</span><span>الظهر —</span><span>العصر —</span><span>المغرب —</span><span>العشاء —</span></div>
  <div class="pbsrc" id="psrc">المواقيت: AlAdhan</div>

  <div class="stats">
    <div class="stat"><b id="points">0</b><small>نقطة</small></div>
    <div class="stat"><b id="rankTitle">مبتدئ</b><small>رتبتك</small></div>
    <div class="stat"><b id="rankPos">—</b><small>المركز</small></div>
    <div class="stat"><b id="streak">0</b><small>أيام متتالية</small></div>
  </div>
  <div class="bar"><i id="prog"></i></div>
  <div id="view"><div class="spin"></div></div>
</div>

<div class="tabs">
  <button class="tab on" id="tab-play" type="button"><i>🎯</i><span>العب</span></button>
  <button class="tab" id="tab-adhkar" type="button"><i>📿</i><span>الأذكار</span></button>
  <button class="tab" id="tab-quran" type="button"><i>📖</i><span>القرآن</span></button>
  <button class="tab" id="tab-top" type="button"><i>🏆</i><span>المتصدرين</span></button>
</div>

<script>
(function(){
  var initData = "";
  try {
    var raw = location.hash.replace(/^#/, "");
    var i = raw.indexOf("tgWebAppData=");
    if (i >= 0) {
      var v = raw.slice(i + "tgWebAppData=".length);
      var cut = v.search(/&tgWebApp(Version|Platform|ThemeParams|BotId|ChatType|ChatInstance|StartParam|SettingsButton)/);
      if (cut > 0) v = v.slice(0, cut);
      try { v = decodeURIComponent(v); } catch (e) {}
      initData = v;
    } else {
      initData = new URLSearchParams(location.search).get("tgWebAppData") || "";
    }
  } catch (e) {}
  /* ---------- وحدة تليجرام ----------
     كل حاجة بتتعلق بتليجرام (بيانات الدخول + الهابتيك + فتح اللينكات + الموقع) هنا بس.
     لو التطبيق بقى app حقيقي، بنستبدل البلوك ده بواحد بياخد البيانات من مكان تاني. */
  var TG = (function(){
    var w = null;
    try { w = (window.Telegram && window.Telegram.WebApp) ? window.Telegram.WebApp : null; } catch (e) { w = null; }
    return {
      initData: initData,
      ready: function(){ try { if (w) { w.ready(); w.expand(); } } catch (e) {} },
      haptic: function(kind){
        try {
          if (!w || !w.HapticFeedback) return;
          if (kind === "success") w.HapticFeedback.notificationOccurred("success");
          else if (kind === "done") w.HapticFeedback.impactOccurred("medium");
          else w.HapticFeedback.impactOccurred("light");
        } catch (e) {}
      },
      openLink: function(url){
        try { if (w && w.openLink) { w.openLink(url); return true; } } catch (e) {}
        return false;
      },
      location: function(onLat, onFail){
        try {
          var lm = w && w.LocationManager;
          if (!lm || typeof lm.init !== "function") return false;
          lm.init(function(){
            try {
              if (lm.isLocationAvailable === false) { onFail(); return; }
              lm.getLocation(function(d){
                if (d && typeof d.latitude === "number") onLat(d.latitude, d.longitude);
                else onFail();
              });
            } catch (e) { onFail(); }
          });
          return true;
        } catch (e) { return false; }
      }
    };
  })();
  TG.ready();

  var view = document.getElementById("view");
  var elPoints = document.getElementById("points");
  var elRankT = document.getElementById("rankTitle");
  var elRankP = document.getElementById("rankPos");
  var elStreak = document.getElementById("streak");
  var elProg = document.getElementById("prog");

  var ROUND_SIZE = 5;
  window.__SURAHS__ = ${JSON.stringify(SURAH_NAMES)};
  var state = {
    q: null, answered: false, screen: "welcome",
    round: { level: 0, index: 0, score: 0, correct: 0, startRank: null },
    tasbih: { counts: {}, targets: {} }, day: { points: 0, left: 20, cap: 20 }, sec: "adhkar", duas: null, duaCh: null, tasks: null, khatma: null, adhkar: null, adhSource: "", adhTab: null, current: null, cellIndex: {},
    topTimer: null, lastOrder: []
  };

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]; }); }
  function buzz(ms, kind){
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch(e){}
    TG.haptic(kind || "tap");
  }
  function api(path, body){
    return fetch(path, { method:"POST", headers:{"content-type":"application/json"},
      body: JSON.stringify(Object.assign({ initData: TG.initData }, body || {})) }).then(function(r){ return r.json(); });
  }
  function paint(d){
    if (d.points != null) elPoints.textContent = d.points;
    if (d.rankTitle) elRankT.textContent = d.rankTitle;
    if (d.rank != null) elRankP.textContent = "#" + d.rank;
    if (d.streak != null) elStreak.textContent = d.streak;
  }
  // احتفال لما الذكر يوصل هدفه: كأس بيطلع في النص، بوب، هابتيك، وبعدها يختفي
  function celebrate(award, total){
    var el = document.createElement("div");
    el.className = "celebrate";
    var line = award > 0 ? ("+" + award + " نقطة · مجموعك " + total)
                         : "الحد اليومي خلص — الذكر اتحسب";
    el.innerHTML = '<div class="wrapc"><div class="cup">' +
        '<span class="h l"></span><span class="h r"></span>' +
        '<span class="bowl"></span><span class="shine"></span><span class="stem"></span><span class="base"></span>' +
      '</div><div class="cln">' + esc(line) + '</div></div>';
    document.body.appendChild(el);
    TG.haptic("success");
    buzz(60, "done");
    setTimeout(function(){ if (el.parentNode) el.parentNode.removeChild(el); }, 2400);
  }
  function paintAllowance(){
    var a = document.querySelector(".allow");
    if (!a) return;
    a.textContent = "نقط الأذكار النهارده: " + state.day.points + " من " + state.day.cap;
  }
  function afterCount(d){
    if (!d || !d.ok) return;
    state.tasbih = { counts: d.counts || {}, targets: d.targets || {} };
    if (d.day) state.day = d.day;
    if (d.points != null) paint({ points: d.points, rankTitle: d.rankTitle });
    paintAllowance();
  }

  function stopPolling(){ if (state.topTimer) { clearInterval(state.topTimer); state.topTimer = null; } }
  function startTopPoll(){
    stopPolling();
    state.topTimer = setInterval(function(){ refreshTop(true); }, 8000);
  }
  function setTab(id){
    ["play","adhkar","quran","top"].forEach(function(k){ document.getElementById("tab-"+k).classList.toggle("on", k===id); });
    if (id !== "top") stopPolling();
  }
  function setProgress(p){ elProg.style.transform = "scaleX(" + (Math.max(0, Math.min(100, p)) / 100) + ")"; }

  /* ---------- ١) الترحيب ---------- */
  function screenWelcome(){
    stopPolling(); setTab("play"); state.screen = "welcome"; setProgress(0);
    view.innerHTML =
      '<div class="card">' +
        '<h2 class="big">جاهز للعب يا بطل؟ 🎯</h2>' +
        '<p class="sub">خمس أسئلة في الجولة. كل إجابة صح بنقط، والنقط بتجمع لك رتبة ومكان في المتصدرين.<br>الأسئلة من القرآن والسيرة، وكل سؤال بيظهر مصدره بعد الإجابة.</p>' +
        '<button class="btn" id="start" type="button">يلا نبدأ</button>' +
        '<button class="btn ghost" id="toTop" type="button">شوف المتصدرين</button>' +
      '</div>';
    document.getElementById("start").addEventListener("click", screenPick);
    document.getElementById("toTop").addEventListener("click", loadTop);
  }

  /* ---------- مهام اليوم: أذكار بعد كل صلاة + ورد الختمة ---------- */
  function stateLabel(t){
    if (t.state === "done") return "خلصت ✓";
    if (t.state === "open") return "جاهزة دلوقتي";
    return t.at ? "بعد " + fmtClock(t.at) : "لسه";
  }
  function loadHome(){
    setTab("play"); state.screen = "home"; stopPolling(); setProgress(0);
    if (!state.tasks) view.innerHTML = '<div class="spin"></div>';
    api("/api/tasks", {}).then(function(d){
      if (!d || !d.ok) { view.innerHTML = '<div class="card"><p class="q">مش قادر أجيب مهام النهارده.</p></div>'; return; }
      state.tasks = d.tasks || [];
      state.khatma = d.khatma || { active: false };
      state.khatmaPoints = d.khatmaPoints || 3;
      if (d.points != null) paint({ points: d.points, rankTitle: d.rankTitle });
      drawHome();
    }).catch(function(){ view.innerHTML = '<div class="card"><p class="q">مش قادر أجيب مهام النهارده.</p></div>'; });
  }

  function drawHome(){
    var tasks = state.tasks || [];
    var doneCount = tasks.filter(function(t){ return t.state === "done"; }).length;
    var html = '<div class="card">' +
      '<div class="qtag">مهام النهارده</div>' +
      '<p class="sub" style="margin:0 0 12px;font-size:12.5px;color:#b9c2e0">أذكار بعد كل صلاة + ورد القرآن. ' +
      doneCount + ' من ' + tasks.length + ' خلصوا.</p>';
    html += tasks.map(function(t){
      var ico = t.state === "done" ? "\u2713" : (t.state === "open" ? "!" : "\u2022");
      return '<button class="task ' + esc(t.state) + '" type="button" data-p="' + esc(t.id) + '">' +
        '<span class="tstate">' + ico + '</span>' +
        '<span class="tmain"><span class="tt">أذكار بعد ' + esc(t.name) + '</span>' +
        '<span class="ts">' + stateLabel(t) + '</span></span>' +
        '<span class="tprog">' + t.done + "/" + t.total + '</span>' +
      '</button>';
    }).join("");
    html += khatmaHtml();
    html += '</div>' +
      '<button class="btn" id="startQuiz" type="button" style="width:100%;margin-bottom:10px">\uD83C\uDFAF ابدأ المسابقة</button>' +
      '<button class="btn ghost" id="toTop2" type="button" style="width:100%">شوف المتصدرين</button>';
    view.innerHTML = html;
    Array.prototype.forEach.call(view.querySelectorAll(".task"), function(b){
      b.addEventListener("click", function(){ openPrayerSet(b.dataset.p); });
    });
    bindKhatma();
    document.getElementById("startQuiz").addEventListener("click", screenWelcome);
    document.getElementById("toTop2").addEventListener("click", loadTop);
  }

  function khatmaHtml(){
    var k = state.khatma || { active: false };
    if (!k.active) {
      return '<div style="border-top:1px solid var(--line);margin:10px 0 12px"></div>' +
        '<div class="tt" style="font-size:13.5px;font-weight:800;margin-bottom:4px">\uD83D\uDCD6 ختمة القرآن</div>' +
        '<p class="ts" style="font-size:11px;color:var(--muted);margin:0 0 10px">604 صفحة. اختار خطة وابدأ.</p>' +
        '<div class="chips" style="justify-content:flex-start;flex-wrap:wrap">' +
          '<button class="tchip" type="button" data-plan="30">30 يوم</button>' +
          '<button class="tchip" type="button" data-plan="60">60 يوم</button>' +
          '<button class="tchip" type="button" data-plan="custom">مخصص</button>' +
        '</div>';
    }
    var pct = k.percent || 0;
    var behind = k.behind ? "متأخر " + k.behind + " صفحة" : (k.ahead ? "متقدم " + k.ahead + " صفحة" : "ماشي في الخطة");
    return '<div style="border-top:1px solid var(--line);margin:10px 0 12px"></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline">' +
        '<span class="tt" style="font-size:13.5px;font-weight:800">\uD83D\uDCD6 ورد القرآن</span>' +
        '<span class="tprog" style="font-size:11px">' + pct + '%</span>' +
      '</div>' +
      '<div class="kbar"><i style="transform:scaleX(' + (pct / 100) + ')"></i></div>' +
      '<div class="kmeta"><span>صفحة ' + k.from + "\u2013" + k.to + ' (جزء ' + k.juzFrom + (k.juzTo !== k.juzFrom ? "\u2013" + k.juzTo : "") + ')</span>' +
        '<span>' + k.daysLeft + ' يوم فاضل</span></div>' +
      '<div class="kmeta"><span>' + behind + '</span><span>النهارده ' + k.pagesToday + ' صفحة</span></div>' +
      '<button class="btn' + (k.doneToday ? " ghost" : "") + '" type="button" id="kdone" style="width:100%"' +
        (k.doneToday ? " disabled" : "") + '>' + (k.doneToday ? "خلصت ورد النهارده \u2713" : "خلصت ورد النهارده") + '</button>';
  }

  function bindKhatma(){
    Array.prototype.forEach.call(view.querySelectorAll("[data-plan]"), function(b){
      b.addEventListener("click", function(){
        var plan = b.dataset.plan;
        if (plan === "custom") {
          var v = window.prompt("تحب تخلص القرآن في كام يوم؟", "45");
          var n = Number(v);
          if (!n || n < 1) return;
          startKhatma(n);
          return;
        }
        startKhatma(Number(plan));
      });
    });
    var kd = document.getElementById("kdone");
    if (kd) kd.addEventListener("click", function(){
      api("/api/khatma", { action: "done" }).then(function(d){
        if (!d || !d.ok) return;
        state.khatma = d.khatma || state.khatma;
        if (d.points != null) paint({ points: d.points });
        if (d.award && d.award.awarded > 0) celebrate(d.award.awarded, d.points);
        drawHome();
      }).catch(function(){});
    });
  }

  function startKhatma(days){
    api("/api/khatma", { action: "start", days: days }).then(function(d){
      if (!d || !d.ok) return;
      state.khatma = d.khatma;
      drawHome();
    }).catch(function(){});
  }

  function openPrayerSet(prayerId){
    if (!state.adhkar) {
      api("/api/adhkar", {}).then(function(d){
        state.adhkar = d.chapters || [];
        state.adhSource = d.source || "";
        openPrayerSet(prayerId);
      }).catch(function(){});
      return;
    }
    var ch = null;
    state.adhkar.forEach(function(x){ if (x.id === "after_prayer") ch = x; });
    if (!ch) return;
    var task = null;
    (state.tasks || []).forEach(function(t){ if (t.id === prayerId) task = t; });
    state.screen = "set";
    var cells = ch.cells.map(function(c){
      return { key: "ap:" + prayerId + ":" + c.key, label: c.label, text: c.text, count: c.count, ref: c.ref, fixed: true };
    });
    state.cellIndex = {};
    cells.forEach(function(c){ state.cellIndex[c.key] = c; });
    var done = task ? task.done : 0;
    var total = task ? task.total : cells.length;
    var html = '<div class="card">' +
      '<button class="btn ghost" id="backHome" type="button" style="margin:0 0 12px">\u2190 مهام النهارده</button>' +
      '<div class="qtag">أذكار بعد ' + esc(task ? task.name : "") + '</div>' +
      '<p class="sub" style="margin:0 0 6px;font-size:12.5px;color:#b9c2e0">' + done + ' من ' + total + ' خلصوا. المهمة بتتحسب لما كل الأجزاء تخلص.</p>' +
      '<div class="grid">' + cells.map(cellHtml).join("") + '</div>' +
    '</div><div class="muted">المصدر: ' + esc(state.adhSource || "حصن المسلم") + '</div>';
    view.innerHTML = html;
    document.getElementById("backHome").addEventListener("click", loadHome);
    Array.prototype.forEach.call(view.querySelectorAll(".cell"), function(cell){
      cell.addEventListener("click", function(){
        state.current = { cell: state.cellIndex[cell.dataset.k], chapter: "أذكار بعد " + (task ? task.name : ""), from: "set" };
        buzz(10);
        renderDhikr(state.current);
      });
    });
  }

  /* ---------- ٢) اختيار الصعوبة ---------- */
  function screenPick(){
    state.screen = "pick"; setProgress(0);
    view.innerHTML =
      '<div class="card">' +
        '<h2 class="big" style="font-size:21px">اختار مستوى الجولة</h2>' +
        '<p class="sub">الصعب بنقط أكتر، والسؤال أطول وأدق.</p>' +
        '<button class="pick" id="easy" type="button"><span>سهل<small>أسئلة قصيرة ومعروفة</small></span><em>١ نقطة</em></button>' +
        '<button class="pick" id="hard" type="button"><span>صعب<small>آيات وأرقام وتفاصيل</small></span><em>٣ نقط</em></button>' +
      '</div>';
    document.getElementById("easy").addEventListener("click", function(){ startRound(1); });
    document.getElementById("hard").addEventListener("click", function(){ startRound(3); });
  }

  /* ---------- ٣) الجولة ---------- */
  function startRound(level){
    state.round = { level: level, index: 0, score: 0, correct: 0, startRank: null };
    nextQuestion();
  }

  function nextQuestion(){
    state.screen = "round"; buzz(8);
    view.innerHTML = '<div class="spin"></div>';
    api("/api/question", { level: state.round.level }).then(function(d){
      paint(d);
      if (!d.ok || !d.question) {
        view.innerHTML = '<div class="card"><p class="q">' + esc(d.error || d.message || "مفيش أسئلة دلوقتي") + '</p>' +
          '<button class="btn ghost" id="back" type="button">رجوع</button></div>';
        var b = document.getElementById("back"); if (b) b.addEventListener("click", screenWelcome);
        return;
      }
      if (state.round.index === 0) state.round.startRank = d.rank;
      state.q = d.question; state.answered = false;
      renderQuestion(d);
    }).catch(function(){
      view.innerHTML = '<div class="card"><p class="q">مش قادر أجيب سؤال. جرّب تاني.</p></div>';
    });
  }

  function renderQuestion(d){
    var q = d.question;
    var n = state.round.index + 1;
    setProgress((state.round.index / ROUND_SIZE) * 100);
    var tag = d.isDaily ? "سؤال اليوم" : (state.round.level === 3 ? "صعب" : "سهل");
    var html = '<div class="card">' +
      '<div class="prog"><span>سؤال <b>' + n + '</b> من ' + ROUND_SIZE + '</span><span>نقطك في الجولة: <b>' + state.round.score + '</b></span></div>' +
      '<div class="qtag">' + esc(tag) + '</div>' +
      '<p class="q">' + esc(q.q) + '</p><div id="opts">';
    q.options.forEach(function(opt, i){ html += '<button class="opt" type="button" data-i="' + i + '">' + esc(opt) + '</button>'; });
    html += '</div><div id="fb" class="fb"></div></div>';
    view.innerHTML = html;
    Array.prototype.forEach.call(view.querySelectorAll(".opt"), function(b){
      b.addEventListener("click", function(){ answer(Number(b.dataset.i)); });
    });
  }

  function answer(i){
    if (state.answered || !state.q) return;
    state.answered = true; buzz(15);
    var btns = view.querySelectorAll(".opt");
    Array.prototype.forEach.call(btns, function(b){ b.disabled = true; });
    api("/api/answer", { qid: state.q.id, choice: i }).then(function(d){
      var fb = document.getElementById("fb");
      if (!d.ok) { fb.innerHTML = '<span class="src">' + esc(d.error || "حصلت مشكلة") + '</span>'; return; }
      if (d.correct) btns[i].classList.add("right"); else btns[i].classList.add("wrong");
      Array.prototype.forEach.call(btns, function(b, idx){ if (idx === d.answer) b.classList.add("right"); });
      paint(d);
      state.round.index += 1;
      if (d.correct) { state.round.score += d.gain; state.round.correct += 1; buzz(30); }
      var out = '<b>' + (d.correct ? "✅ صح" : "❌ لأ") + '</b>';
      out += d.correct ? ' <span class="gain">+' + d.gain + '</span>' : ' — الإجابة الصح: ' + esc(d.answerText);
      if (d.source) out += '<span class="src">📖 ' + esc(d.source) + '</span>';
      fb.innerHTML = out;
      var next = document.createElement("button");
      next.className = "btn"; next.type = "button";
      next.textContent = state.round.index >= ROUND_SIZE ? "شوف النتيجة ←" : "السؤال اللي بعده ←";
      next.addEventListener("click", function(){
        if (state.round.index >= ROUND_SIZE) screenResult(d); else nextQuestion();
      });
      fb.appendChild(next);
    }).catch(function(){ document.getElementById("fb").innerHTML = '<span class="src">مش قادر أوصل للسيرفر</span>'; });
  }

  /* ---------- ٤) النتيجة ---------- */
  function screenResult(last){
    state.screen = "result"; setProgress(100);
    var start = state.round.startRank, now = last && last.rank;
    var move = "";
    if (start != null && now != null) {
      if (now < start) move = '<p class="move up">⬆️ طلعت من المركز ' + start + ' للمركز ' + now + '</p>';
      else if (now > start) move = '<p class="move down">⬇️ نزلت من المركز ' + start + ' للمركز ' + now + '</p>';
      else move = '<p class="move same">لسه في المركز ' + now + '</p>';
    }
    var nextRank = last && last.nextRank;
    view.innerHTML =
      '<div class="card">' +
        '<p class="sub" style="margin:0">خلصت الجولة</p>' +
        '<div class="score">' + state.round.score + '</div>' +
        '<p class="sub">نقطة في الجولة · ' + state.round.correct + ' من ' + ROUND_SIZE + ' صح</p>' +
        move +
        (nextRank ? '<p class="sub" style="margin-top:12px">باقي ' + nextRank.remaining + ' نقطة وتوصل رتبة «' + esc(nextRank.title) + '»</p>' : '') +
        '<button class="btn" id="again" type="button">جولة تانية</button>' +
        '<button class="btn ghost" id="toTop2" type="button">شوف المتصدرين</button>' +
      '</div>';
    document.getElementById("again").addEventListener("click", screenPick);
    document.getElementById("toTop2").addEventListener("click", loadTop);
  }

  /* ---------- ٥) المتصدرين (بيتحدث لوحده) ---------- */
  function rowHTML(r, i){
    var cls = i === 0 ? "g" : i === 1 ? "s" : i === 2 ? "b" : "";
    return '<div class="row' + (r.me ? " me" : "") + '" data-k="' + esc(r.k || r.name) + '">' +
      '<div class="rank ' + cls + '">' + (i + 1) + '</div>' +
      '<div class="who"><b>' + esc(r.name || "لاعب") + (r.me ? " (إنت)" : "") + '</b><small>' + esc(r.rankTitle || "") + '</small></div>' +
      '<div class="pts">' + r.points + '</div></div>';
  }

  function drawTop(d, animate){
    var prev = state.lastOrder;
    var rows = d.rows || [];
    var order = rows.map(function(r){ return String(r.k || r.name); });
    var moved = order.some(function(k, i){ return prev[i] !== k; });
    var before = {};
    var oldBoard = document.getElementById("board");
    if (oldBoard && animate) {
      Array.prototype.forEach.call(oldBoard.querySelectorAll(".row"), function(n){
        before[n.dataset.k] = n.getBoundingClientRect().top;
      });
    }
    view.innerHTML =
      '<div class="card"><div class="live"><span class="dot"></span> بيتحدث لوحده · الترتيب الأسبوعي</div>' +
      '<div class="board" id="board">' + (rows.length ? rows.map(rowHTML).join("") : '<p class="muted">مفيش حد لسه. العب وكون الأول 🎯</p>') + '</div>' +
      (d.rank ? '<p class="sub" style="margin-top:14px">مكانك الحالي: المركز ' + d.rank + ' · ' + esc(d.rankTitle || "") + '</p>' : '') +
      '</div>';
    state.lastOrder = order;
    if (animate) {
      Array.prototype.forEach.call(view.querySelectorAll(".row"), function(n){
        var oldTop = before[n.dataset.k];
        if (oldTop == null) return;
        var dy = oldTop - n.getBoundingClientRect().top;
        if (Math.abs(dy) < 2) return;
        n.style.transition = "none";
        n.style.transform = "translateY(" + dy + "px)";
        n.classList.add("moved");
        requestAnimationFrame(function(){
          requestAnimationFrame(function(){
            n.style.transition = "transform .55s cubic-bezier(.2,.8,.2,1)";
            n.style.transform = "";
          });
        });
      });
    }
  }

  function refreshTop(animate){
    if (state.screen !== "top") return;
    if (document.hidden) return;
    api("/api/top", {}).then(function(d){
      if (state.screen !== "top") return;
      paint(d);
      drawTop(d, animate);
    }).catch(function(){});
  }

  function loadTop(){
    setTab("top"); state.screen = "top";
    view.innerHTML = '<div class="spin"></div>';
    api("/api/top", {}).then(function(d){
      paint(d); drawTop(d, false);
      startTopPoll();
    }).catch(function(){ view.innerHTML = '<div class="card"><p class="q">مش قادر أجيب المتصدرين.</p></div>'; });
  }

  /* ---------- ٥.٥) القرآن: الشاشات والتنقّل بس ---------- */
  // النص لسه مش مربوط. مفيش أي طلب شبكة هنا ومفيش آية مكتوبة في الكود.
  var SURAHS = window.__SURAHS__ || [];

  function loadQuran(){
    setTab("quran"); state.screen = "quran"; stopPolling(); setProgress(0);
    var html = '<div class="card"><div class="qtag">المصحف</div>' +
      '<p class="q" style="font-size:17px;margin-bottom:6px">اختار سورة</p>' +
      '<p class="sub" style="margin:0 0 12px;font-size:12px">القراءة بتفتح على موقع ' + esc(QURAN_SOURCE_NAME) + ' (' + esc(QURAN_SOURCE_HOST) + ')</p>';
    SURAHS.forEach(function(s){
      html += '<a class="srow" href="' + surahUrl(s.n) + '" target="_blank" rel="noopener" data-n="' + s.n + '">' +
              '<div class="snum">' + s.n + '</div>' +
              '<div class="sname">' + esc(s.name) + '</div><div class="sayah">' + s.ayahs + ' آية</div></a>';
    });
    html += '</div>';
    view.innerHTML = html;
    Array.prototype.forEach.call(view.querySelectorAll(".srow"), function(row){
      row.addEventListener("click", function(ev){
        if (ev && ev.preventDefault) ev.preventDefault();
        openSurah(Number(row.dataset.n));
      });
    });
  }

  // وضع القراءة: "link" = بنفتح صفحة السورة على الموقع المصدر.
  // لو اتقرر نستخدم API بعدين، بيتغيّر لـ "api" وبيتضاف رندر للنص هنا بس، من غير إعادة كتابة القسم.
  var QURAN_MODE = "link";
  var QURAN_SOURCE_NAME = "سورة قرآن";
  var QURAN_SOURCE_HOST = "surahquran.com";
  function surahUrl(n){ return "https://" + QURAN_SOURCE_HOST + "/" + n + ".html"; }

  function openSurah(n){
    if (QURAN_MODE === "link") {
      var url = surahUrl(n);
      try {
        if (TG.openLink(url)) return;
      } catch (e) {}
      window.open(url, "_blank", "noopener");
      return;
    }
    // مسار الـ API (لسه مش مربوط): بيتحط هنا بدل السطر اللي فوق.
  }

  /* ---------- ٦) الأذكار: خانات صغيرة، كل خانة عدّاد لوحدها ---------- */
  var FREE_DHIKR = {
    key: "free",
    label: "تسبيح حر: سبحان الله · الحمد لله · الله أكبر · لا إله إلا الله",
    text: "سبحان الله — الحمد لله — الله أكبر — لا إله إلا الله",
    count: 33,
    ref: "",
  };

  function adhChapters(){
    var list = (state.adhkar || []).slice();
    list.push({ id: "free", title: "تسبيح حر", cells: [FREE_DHIKR] });
    return list;
  }

  function adhTab(){
    if (!state.adhTab) state.adhTab = (state.adhkar && state.adhkar.length) ? state.adhkar[0].id : "free";
    return state.adhTab;
  }

  function savedCount(key){ return state.tasbih.counts[key] || 0; }
  // الهدف: أذكار الكتاب هدفها عددها اللي في المصدر ومش بيتغيّر، والتسبيح الحر بس
  // هو اللي المستخدم بيختار هدفه من الشرائح.
  function targetOf(cell){
    if (cell.key === "free") {
      var t = Number(state.tasbih.targets.free);
      return t || cell.count || 33;
    }
    return cell.count || 1;
  }

  function cellHtml(c){
    var n = savedCount(c.key);
    var t = targetOf(c);
    return '<div class="cell' + (n >= t ? " done" : "") + '" data-k="' + esc(c.key) + '">' +
             '<span class="cin">' +
               '<span class="clabel">' + esc(c.label) + '</span>' +
               '<span class="cnum"><b>' + n + '</b><i>/' + t + '</i></span>' +
               '<span class="cdone">تم ✓</span>' +
             '</span>' +
           '</div>';
  }

  function segHtml(){
    return '<div class="seg">' +
      '<button class="sg' + (state.sec !== "duas" ? " on" : "") + '" type="button" data-sec="adhkar">الأذكار</button>' +
      '<button class="sg' + (state.sec === "duas" ? " on" : "") + '" type="button" data-sec="duas">الأدعية</button>' +
    '</div>';
  }
  function bindSeg(){
    Array.prototype.forEach.call(view.querySelectorAll(".sg"), function(b){
      b.addEventListener("click", function(){
        state.sec = b.dataset.sec;
        state.current = null; state.duaCh = null;
        if (state.sec === "duas") renderDuas(); else renderAdhkar();
      });
    });
  }

  /* ---------- الأدعية: قائمة الأبواب ثم نصوص الباب ---------- */
  function renderDuas(){
    setTab("adhkar"); state.screen = "duas"; stopPolling(); setProgress(0);
    state.sec = "duas";
    if (!state.duas) {
      view.innerHTML = segHtml() + '<div class="spin"></div>';
      bindSeg();
      api("/api/duas", {}).then(function(d){
        state.duas = (d && d.chapters) || [];
        state.duaSource = (d && d.source) || "";
        renderDuas();
      }).catch(function(){ state.duas = []; renderDuas(); });
      return;
    }
    var html = segHtml() +
      '<div class="card"><div class="qtag">أبواب الأدعية</div>' +
      '<p class="sub" style="margin:0 0 12px;font-size:12.5px;color:#b9c2e0">اختار الباب، وتقدر تقرا نص الدعاء كامل.</p>';
    html += state.duas.map(function(ch){
      return '<button class="drow" type="button" data-ch="' + esc(ch.id) + '"><span>' + esc(ch.title) +
             '</span><em>' + ch.count + '</em></button>';
    }).join("");
    html += '</div><div class="muted">المصدر: ' + esc(state.duaSource || "حصن المسلم") + ' — نص بس، مفيش صوت.</div>';
    view.innerHTML = html;
    bindSeg();
    Array.prototype.forEach.call(view.querySelectorAll(".drow"), function(b){
      b.addEventListener("click", function(){ renderDuaChapter(b.dataset.ch); });
    });
  }

  function renderDuaChapter(id){
    state.screen = "dua";
    view.innerHTML = '<div class="spin"></div>';
    api("/api/dua", { ch: id }).then(function(d){
      if (!d || !d.ok || !d.chapter) {
        view.innerHTML = '<div class="card"><p class="q">' + esc((d && d.error) || "مش قادر أجيب الباب") + '</p></div>';
        return;
      }
      state.duaCh = d.chapter;
      state.duaChSource = d.source || state.duaSource || "";
      var ch = d.chapter;
      var html = '<div class="card">' +
        '<button class="btn ghost" id="back2" type="button" style="margin:0 0 12px">→ كل الأبواب</button>' +
        '<div class="qtag">' + esc(ch.title) + '</div>';
      html += ch.entries.map(function(e){
        var counted = e.count > 1;
        var n = savedCount(e.key);
        var cls = "dcard" + (counted ? " tap" : "") + (counted && n >= e.count ? " done" : "");
        return '<div class="' + cls + '" data-k="' + esc(e.key) + '">' +
                 '<p class="dtext">' + esc(e.text) + '</p>' +
                 (counted ? '<span class="dcount2">' + n + " / " + e.count + (n >= e.count ? " ✓" : "") + '</span>' : "") +
                 (e.note ? '<details class="refbox"><summary>التخريج من الكتاب</summary><p>' + esc(e.note) + '</p></details>' : "") +
               '</div>';
      }).join("");
      html += '</div><div class="muted">المصدر: ' + esc(state.duaChSource || "حصن المسلم") + '</div>';
      view.innerHTML = html;
      document.getElementById("back2").addEventListener("click", function(){ renderDuas(); });
      Array.prototype.forEach.call(view.querySelectorAll(".dcard.tap"), function(card){
        card.addEventListener("click", function(ev){
          if (ev.target && ev.target.closest && ev.target.closest("details")) return;
          var key = card.dataset.k;
          var e = null;
          ch.entries.forEach(function(x){ if (x.key === key) e = x; });
          if (!e) return;
          state.current = { cell: { key: e.key, text: e.text, count: e.count, ref: e.note, fixed: true }, chapter: ch.title };
          renderDhikr(state.current);
        });
      });
    }).catch(function(){ view.innerHTML = '<div class="card"><p class="q">مش قادر أجيب الباب.</p></div>'; });
  }

  function renderAdhkar(){
    setTab("adhkar"); state.screen = "adhkar"; stopPolling(); setProgress(0);
    state.sec = "adhkar";
    if (!state.adhkar) {
      view.innerHTML = '<div class="spin"></div>';
      api("/api/adhkar", {}).then(function(d){
        state.adhkar = d.chapters || [];
        state.adhSource = d.source || "";
        return api("/api/tasbih", { action: "state" });
      }).then(function(t){
        if (t && t.ok) { state.tasbih = { counts: t.counts || {}, targets: t.targets || {} }; if (t.day) state.day = t.day; }
        renderAdhkar();
      }).catch(function(){ state.adhkar = []; renderAdhkar(); });
      return;
    }
    if (state.current) return renderDhikr(state.current);

    var chapters = adhChapters();
    var tab = adhTab();
    var current = null;
    for (var i = 0; i < chapters.length; i++) if (chapters[i].id === tab) current = chapters[i];

    state.cellIndex = {};
    var cells = (current && current.cells) ? current.cells : [];
    cells.forEach(function(c){ state.cellIndex[c.key] = c; });

    var html = segHtml() + '<div class="chips" style="flex-wrap:wrap;justify-content:flex-start;margin-bottom:12px">' +
      chapters.map(function(ch){
        return '<button class="tchip' + (ch.id === tab ? " on" : "") + '" type="button" data-ch="' + ch.id + '">' +
               esc(ch.tab || ch.title) + '</button>';
      }).join("") + '</div>';

    html += '<div class="card">' +
              '<div class="qtag">' + esc(current ? current.title : "الأذكار") + '</div>' +
              '<p class="sub" style="margin:0 0 8px;font-size:12.5px;color:#b9c2e0">دوس على الخانة تعدّ، و«النص» يفتحلك الذكر كامل.</p>' +
              '<div class="allow">نقط الأذكار النهارده: ' + state.day.points + ' من ' + state.day.cap + '</div>' +
              '<div class="grid">' + cells.map(cellHtml).join("") + '</div>' +
            '</div>';
    html += '<div class="muted">المصدر: ' + esc(state.adhSource || "حصن المسلم") + ' — نص بس، مفيش صوت.</div>';
    view.innerHTML = html;
    bindSeg();

    Array.prototype.forEach.call(view.querySelectorAll(".tchip"), function(b){
      b.addEventListener("click", function(){ state.adhTab = b.dataset.ch; state.current = null; renderAdhkar(); });
    });
    // الدايرة كلها بتتفتح: النص الكامل + العدّاد
    Array.prototype.forEach.call(view.querySelectorAll(".cell"), function(cell){
      cell.addEventListener("click", function(){
        var key = cell.dataset.k;
        state.current = { cell: state.cellIndex[key], chapter: current ? current.title : "" };
        buzz(10);
        renderDhikr(state.current);
      });
    });
  }

  // شرائح الهدف: 33 / 99 / 100 / 1000، ومعاهم عدد الذكر نفسه لو مش منهم.
  function targetChoices(cell){
    var out = [];
    var own = cell && cell.count ? Number(cell.count) : 0;
    if (own) out.push(own);
    [33, 99, 100, 1000].forEach(function(n){ if (out.indexOf(n) < 0) out.push(n); });
    return out;
  }

  function renderDhikr(cur){
    var e = cur.cell;
    var count = savedCount(e.key);
    var target = targetOf(e);
    view.innerHTML =
      '<div class="card">' +
        '<button class="btn ghost" id="back" type="button" style="margin:0 0 12px">→ رجوع للأذكار</button>' +
        '<div class="qtag">' + esc(cur.chapter || "الأذكار") + '</div>' +
        '<p class="dch" style="font-size:16px;line-height:2">' + esc(e.text) + '</p>' +
        '<div class="dial' + (count >= target ? " done" : "") + '" id="dial"><div><b id="tcount">' + count + '</b><span>من ' + target + '</span></div></div>' +
        (count >= target ? '<p class="doneline">خلصت الذكر ✓ — «تصفير العدّاد» لو عايز تعيد</p>' : "") +
        (e.fixed ? "" : '<div class="chips">' + targetChoices(e).map(function(n){
          return '<button class="tchip' + (n===target?" on":"") + '" type="button" data-target="' + n + '">' + n + '</button>';
        }).join("") + '</div>') +
        '<button class="ghost2" id="reset" type="button">تصفير العدّاد</button>' +
        (e.ref ? '<details class="refbox"><summary>التخريج من الكتاب</summary><p>' + esc(e.ref) + '</p></details>' : "") +
        '<p class="muted" style="padding-top:8px">العدّاد محفوظ لصاحب البوت، وكل خانة ليها عدّادها.</p>' +
      '</div>';
    document.getElementById("back").addEventListener("click", function(){
      var from = cur.from;
      state.current = null;
      if (from === "set") { loadHome(); return; }
      if (state.duaCh && state.screen === "dua") { renderDuaChapter(state.duaCh.id); return; }
      if (state.sec === "duas") { renderDuas(); return; }
      renderAdhkar();
    });
    document.getElementById("dial").addEventListener("click", function(){
      var before = savedCount(e.key);
      if (before >= target) { buzz(30); return; }
      state.tasbih.counts[e.key] = Math.min(target, before + 1);
      buzz((before + 1) % 10 === 0 ? 40 : 12);
      document.getElementById("tcount").textContent = state.tasbih.counts[e.key];
      if (before + 1 >= target) { renderDhikr(cur); }
      api("/api/tasbih", { action: "inc", key: e.key }).then(function(d){
        afterCount(d);
        if (d && d.ok && d.award && d.award.awarded > 0) celebrate(d.award.awarded, d.points);
        else if (d && d.ok && d.award && d.award.repeat === false && d.award.awarded === 0) celebrate(0, d.points);
      }).catch(function(){});
    });
    Array.prototype.forEach.call(view.querySelectorAll(".tchip"), function(b){
      b.addEventListener("click", function(){
        var t = Number(b.dataset.target);
        state.tasbih.targets[e.key] = t;
        api("/api/tasbih", { action: "state", key: e.key, target: t }).then(function(d){
          if (d.ok) state.tasbih = { counts: d.counts || {}, targets: d.targets || {} };
          renderDhikr(cur);
        }).catch(function(){ renderDhikr(cur); });
      });
    });
    document.getElementById("reset").addEventListener("click", function(){
      state.tasbih.counts[e.key] = 0; buzz(25);
      api("/api/tasbih", { action: "reset", key: e.key }).then(function(d){
        if (d.ok) state.tasbih = { counts: d.counts || {}, targets: d.targets || {} };
        renderDhikr(cur);
      }).catch(function(){ renderDhikr(cur); });
    });
  }

  /* ---------- ٠) مواقيت الصلاة + التاريخ الهجري ---------- */
  var PRAYERS = [
    { k: "fajr", n: "الفجر" },
    { k: "dhuhr", n: "الظهر" },
    { k: "asr", n: "العصر" },
    { k: "maghrib", n: "المغرب" },
    { k: "isha", n: "العشاء" }
  ];
  var pray = { times: null, timer: null, lastNext: null };

  // مواقيت اليوم محفوظة في الجهاز، فبتظهر فوراً عند الفتح وقبل أي طلب شبكة
  var PRAY_CACHE = "pray:v1";
  function cairoToday(){
    try { return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }); } catch (e) { return ""; }
  }
  function readPrayCache(){
    try {
      var j = JSON.parse(localStorage.getItem(PRAY_CACHE) || "null");
      if (j && j.day === cairoToday() && j.data && j.data.times) return j.data;
    } catch (e) {}
    return null;
  }
  function writePrayCache(d){
    try { localStorage.setItem(PRAY_CACHE, JSON.stringify({ day: cairoToday(), data: d })); } catch (e) {}
  }
  function applyPrayer(d){
    pray.times = d.times;
    var city = document.getElementById("pcity");
    if (city) city.textContent = d.city || "القاهرة";
    var hij = document.getElementById("phijri");
    if (hij) hij.textContent = d.hijri || "";
    var src = document.getElementById("psrc");
    if (src) src.textContent = "المواقيت: " + d.source + " · طريقة الحساب: " + d.methodName;
    pray.lastNext = null;   // بيانات جديدة → نعيد رسم شريط الصلوات
    tick();
    if (!pray.timer) pray.timer = setInterval(tick, 1000);
  }

  function two(n){ return (n < 10 ? "0" : "") + n; }
  function minsOf(hhmm){ var p = String(hhmm || "").split(":"); return Number(p[0]) * 60 + Number(p[1]); }
  function fmtClock(hhmm){
    var m = minsOf(hhmm); if (!isFinite(m)) return "—";
    var h24 = Math.floor(m / 60), mi = m % 60;
    var h12 = h24 % 12; if (h12 === 0) h12 = 12;
    return h12 + ":" + two(mi) + (h24 < 12 ? " ص" : " م");
  }

  function paintStrip(nextKey){
    var host = document.getElementById("pstrip");
    if (!host || !pray.times) return;
    if (pray.lastNext === nextKey && host.children.length === PRAYERS.length) return;
    pray.lastNext = nextKey;
    var html = "";
    for (var i = 0; i < PRAYERS.length; i++) {
      var pr = PRAYERS[i];
      var t = pray.times[pr.k];
      html += '<span class="' + (pr.k === nextKey ? "now" : "") + '">' + pr.n + " " + esc(fmtClock(t)) + '</span>';
    }
    host.innerHTML = html;
  }

  function tick(){
    if (!pray.times) return;
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var nowSec = nowMin * 60 + now.getSeconds();
    var next = null, nextMin = null, tomorrow = false;
    for (var i = 0; i < PRAYERS.length; i++) {
      var m = minsOf(pray.times[PRAYERS[i].k]);
      if (isFinite(m) && m > nowMin) { next = PRAYERS[i]; nextMin = m; break; }
    }
    if (!next) { next = PRAYERS[0]; nextMin = minsOf(pray.times.fajr) + 24 * 60; tomorrow = true; }
    var left = nextMin * 60 - nowSec;
    if (left < 0) left = 0;
    var hh = Math.floor(left / 3600), mm = Math.floor((left % 3600) / 60), ss = left % 60;
    var cd = document.getElementById("pcd");
    if (cd) cd.textContent = two(hh) + ":" + two(mm) + ":" + two(ss);
    var el = document.getElementById("pnext");
    if (el) el.textContent = next.n + (tomorrow ? " (بكرة)" : "");
    var et = document.getElementById("pnextt");
    if (et) et.textContent = fmtClock(pray.times[next.k]);
    paintStrip(next.k);
  }

  function loadPrayer(){
    var settled = false;
    function go(lat, lon){
      api("/api/prayer", { lat: lat, lon: lon }).then(function(d){
        if (!d || !d.ok || !d.times) {
          var s = document.getElementById("psrc");
          if (s) s.textContent = (d && d.error) || "المواقيت مش متاحة دلوقتي";
          return;
        }
        applyPrayer(d);
        writePrayCache(d);
      }).catch(function(){
        var s = document.getElementById("psrc");
        if (s) s.textContent = "المواقيت مش متاحة دلوقتي";
      });
    }
    function cairo(){ if (settled) return; settled = true; go(30.0444, 31.2357); }
    function byBrowser(){
      if (settled) return;
      try {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            function(p){ if (settled) return; settled = true; go(p.coords.latitude, p.coords.longitude); },
            cairo,
            { timeout: 7000, maximumAge: 10 * 60 * 1000, enableHighAccuracy: false }
          );
          setTimeout(function(){ if (!settled) cairo(); }, 9000);
          return;
        }
      } catch (e) {}
      cairo();
    }
    // الأول: إذن الموقع بتاع تليجرام نفسه، وبعده إذن المتصفح، وبعدهم القاهرة.
    var tookOver = TG.location(
      function(lat, lon){ if (!settled) { settled = true; go(lat, lon); } },
      function(){ byBrowser(); }
    );
    if (tookOver) { setTimeout(function(){ if (!settled) byBrowser(); }, 8000); return; }
    byBrowser();
  }

  document.getElementById("gear").addEventListener("click", openSettings);
  document.getElementById("tab-play").addEventListener("click", loadHome);
  document.getElementById("tab-adhkar").addEventListener("click", function () {
    state.current = null;   // من التاب تحت: نبدأ من القائمة دايمًا
    renderAdhkar();
  });
  document.getElementById("tab-quran").addEventListener("click", loadQuran);
  document.getElementById("tab-top").addEventListener("click", loadTop);
  document.addEventListener("visibilitychange", function(){
    if (document.hidden) {
      stopPolling();
      if (pray.timer) { clearInterval(pray.timer); pray.timer = null; }
      return;
    }
    if (state.screen === "top") { refreshTop(false); startTopPoll(); }
    if (pray.times && !pray.timer) { tick(); pray.timer = setInterval(tick, 1000); }
  });

  /* ---------- ورقة الفتح: ذكر قصير كل مرة يفتح ---------- */
  function showSheet(item){
    var el = document.createElement("div");
    el.className = "sheet";
    el.innerHTML = '<div class="in">' +
      '<div class="kind">' + esc(item.kind || "ذكر") + '</div>' +
      '<p class="txt">' + esc(item.text) + '</p>' +
      (item.note ? '<p class="src">' + esc(item.note) + '</p>' : '<p class="src">' + esc(item.from || "") + '</p>') +
      '<button class="btn" type="button" id="sheetOk" style="width:100%">تمام</button>' +
      '<p class="src" style="margin:10px 0 0;text-align:center">تقدر تقفلها من ⚙ في أول الشاشة</p>' +
    '</div>';
    document.body.appendChild(el);
    document.getElementById("sheetOk").addEventListener("click", function(){
      if (el.parentNode) el.parentNode.removeChild(el);
    });
  }
  function maybeShowSheet(){
    api("/api/open", {}).then(function(d){
      if (d && d.ok && d.enabled && d.item) showSheet(d.item);
    }).catch(function(){});
  }

  /* ---------- الإعدادات ---------- */
  function openSettings(){
    api("/api/settings", {}).then(function(d){
      var on = !d || !d.settings || d.settings.openCard !== false;
      view.innerHTML = '<div class="card">' +
        '<button class="btn ghost" id="backHome2" type="button" style="margin:0 0 12px">\u2190 رجوع</button>' +
        '<div class="qtag">الإعدادات</div>' +
        '<label class="task" style="cursor:pointer">' +
          '<span class="tmain"><span class="tt">ورقة عند فتح التطبيق</span>' +
          '<span class="ts">ذكر أو دعاء قصير كل مرة تفتح</span></span>' +
          '<input type="checkbox" id="optSheet"' + (on ? " checked" : "") + ' style="width:20px;height:20px">' +
        '</label>' +
      '</div>';
      document.getElementById("backHome2").addEventListener("click", loadHome);
      document.getElementById("optSheet").addEventListener("change", function(e){
        api("/api/settings", { action: "set", openCard: e.target.checked }).catch(function(){});
      });
    }).catch(function(){});
  }

  var cachedPray = readPrayCache();
  if (cachedPray) applyPrayer(cachedPray);
  loadPrayer();
  api("/api/tasbih", { action: "state" }).then(function(d){ if (d.ok) state.tasbih = { counts: d.counts || {}, targets: d.targets || {} }; }).catch(function(){});
  api("/api/top", {}).then(paint).catch(function(){});
  loadHome();
  maybeShowSheet();
})();
</script>
</body>
</html>`;
}
