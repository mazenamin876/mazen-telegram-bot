// صفحة التطبيق المصغّر: مسابقة + أذكار + عدّاد تسبيح + متصدرين.
// HTML + CSS + JS بس. مفيش أي صورة أو خط أو سكربت من مكان تالت:
// بيانات تليجرام بتتقرأ من الـ hash في الرابط، مش من SDK خارجي.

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
    --gold:#ffc857; --green:#3ddc97; --red:#ff6b6b; --line:rgba(255,255,255,.08);
  }
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  html,body{margin:0;padding:0;color:var(--ink);min-height:100%;
    background:radial-gradient(120% 80% at 50% 0%,#1a2450 0%,var(--bg) 55%,#070a15 100%);
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif}
  body{padding:14px 14px 96px}
  .wrap{max-width:520px;margin:0 auto}
  .top{display:flex;gap:10px;margin-bottom:12px}
  .chip{flex:1;background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);
    border-radius:16px;padding:10px 12px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:700}
  .chip small{color:var(--muted);font-weight:600;font-size:11px}
  .bar{height:10px;border-radius:99px;background:rgba(255,255,255,.07);overflow:hidden;margin:0 0 16px}
  .bar>i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#6a5cff,#3ddc97);
    transition:width .45s cubic-bezier(.2,.8,.2,1)}

  .card{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:22px;
    padding:18px;box-shadow:0 18px 40px -20px rgba(0,0,0,.9);animation:in .28s ease both;margin-bottom:14px}
  @keyframes in{from{opacity:0;transform:translateY(10px) scale(.99)}to{opacity:1;transform:none}}
  .qtag{display:inline-block;font-size:12px;color:var(--gold);border:1px solid rgba(255,200,87,.35);
    border-radius:99px;padding:4px 10px;margin-bottom:12px}
  .q{font-size:19px;line-height:1.7;font-weight:700;margin:0 0 16px;white-space:pre-line}
  .opt{width:100%;text-align:right;background:rgba(255,255,255,.04);color:var(--ink);border:1px solid var(--line);
    border-radius:16px;padding:14px 16px;font-size:16px;font-family:inherit;margin-bottom:10px;cursor:pointer;
    transition:transform .12s,background .2s,border-color .2s}
  .opt:active{transform:scale(.985)}
  .opt.right{background:rgba(61,220,151,.14);border-color:rgba(61,220,151,.6);animation:pop .3s}
  .opt.wrong{background:rgba(255,107,107,.12);border-color:rgba(255,107,107,.55);animation:shake .3s}
  @keyframes pop{50%{transform:scale(1.02)}}
  @keyframes shake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
  .fb{font-size:15px;line-height:1.8;margin-top:6px}
  .src{display:block;color:var(--muted);font-size:13px;margin-top:8px}
  .gain{color:var(--green);font-weight:800}
  .next{width:100%;margin-top:14px;background:linear-gradient(90deg,#6a5cff,#8b5cf6);color:#fff;border:0;
    border-radius:16px;padding:15px;font-size:16px;font-weight:800;font-family:inherit;cursor:pointer}

  .tabs{position:fixed;inset:auto 0 0 0;max-width:520px;margin-inline:auto;display:flex;gap:6px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));
    background:linear-gradient(180deg,rgba(11,16,32,.2),rgba(11,16,32,.96));backdrop-filter:blur(10px)}
  .tab{flex:1;background:rgba(255,255,255,.05);border:1px solid var(--line);color:var(--muted);border-radius:16px;
    padding:12px 6px;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer}
  .tab.on{background:linear-gradient(180deg,var(--card2),var(--card));color:var(--ink);border-color:rgba(255,255,255,.18)}

  .row{display:flex;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid var(--line)}
  .row:last-child{border-bottom:0}
  .rank{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font-weight:800;font-size:14px;
    background:rgba(255,255,255,.06);color:var(--muted)}
  .rank.g{background:linear-gradient(180deg,#ffd76a,#f0a500);color:#2a1c00}
  .rank.s{background:linear-gradient(180deg,#dfe6f5,#a9b4cc);color:#1a1f2e}
  .rank.b{background:linear-gradient(180deg,#e0a878,#b5764a);color:#2a1608}
  .who{flex:1;font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pts{color:var(--gold);font-weight:800}
  .me{background:rgba(106,92,255,.12);border-radius:14px;padding-inline:8px}

  /* عدّاد التسبيح */
  .dial{width:210px;height:210px;margin:8px auto 14px;border-radius:50%;display:grid;place-items:center;
    background:radial-gradient(circle at 50% 35%,#2b3566,#151a33 70%);border:2px solid rgba(255,255,255,.1);
    box-shadow:0 0 0 10px rgba(106,92,255,.07),inset 0 0 40px rgba(0,0,0,.5);cursor:pointer;
    transition:transform .08s,box-shadow .2s;user-select:none}
  .dial:active{transform:scale(.97);box-shadow:0 0 0 14px rgba(61,220,151,.12),inset 0 0 40px rgba(0,0,0,.5)}
  .dial b{font-size:52px;line-height:1;font-weight:800;letter-spacing:-1px}
  .dial span{display:block;color:var(--muted);font-size:13px;margin-top:8px}
  .chips{display:flex;gap:8px;justify-content:center;margin:6px 0 4px}
  .tchip{background:rgba(255,255,255,.05);border:1px solid var(--line);color:var(--muted);border-radius:12px;
    padding:9px 14px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer}
  .tchip.on{background:rgba(61,220,151,.14);border-color:rgba(61,220,151,.5);color:var(--ink)}
  .ghost{width:100%;margin-top:12px;background:transparent;border:1px solid var(--line);color:var(--muted);
    border-radius:14px;padding:13px;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}

  .dch{font-size:15px;line-height:1.95;margin:0 0 10px;color:#e6ebff;white-space:pre-line}
  .dmeta{display:flex;align-items:center;gap:10px;margin-top:6px}
  .dcount{background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:12px;padding:8px 14px;
    font-family:inherit;color:var(--ink);font-weight:700;font-size:14px;cursor:pointer}
  .dcount.done{background:rgba(61,220,151,.16);border-color:rgba(61,220,151,.5)}
  .dt{color:var(--muted);font-size:12px}
  .chead{display:flex;justify-content:space-between;align-items:center;cursor:pointer}
  .chead h3{margin:0;font-size:16px}
  .chead em{color:var(--muted);font-size:12px;font-style:normal}
  .entry{padding:14px 0;border-bottom:1px solid var(--line)}
  .entry:last-child{border-bottom:0}
  .muted{color:var(--muted);font-size:14px;text-align:center;padding:22px 0}
  .spin{width:26px;height:26px;border-radius:50%;border:3px solid rgba(255,255,255,.15);border-top-color:#8b5cf6;
    margin:30px auto;animation:sp .8s linear infinite}
  @keyframes sp{to{transform:rotate(360deg)}}
</style>
</head>
<body>
<div class="wrap">
  <div class="top">
    <div class="chip">🏆 <span id="points">0</span> <small>نقطة</small></div>
    <div class="chip">🔥 <span id="streak">0</span> <small>متتالية</small></div>
  </div>
  <div class="bar"><i id="prog"></i></div>
  <div id="view"><div class="spin"></div></div>
</div>

<div class="tabs">
  <button class="tab on" id="tab-play" type="button">🎯 العب</button>
  <button class="tab" id="tab-adhkar" type="button">📿 الأذكار</button>
  <button class="tab" id="tab-top" type="button">🏆 المتصدرين</button>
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
  try { if (window.Telegram && Telegram.WebApp) { Telegram.WebApp.ready(); Telegram.WebApp.expand(); } } catch (e) {}

  var view = document.getElementById("view");
  var elPoints = document.getElementById("points");
  var elStreak = document.getElementById("streak");
  var elProg = document.getElementById("prog");
  var state = { q: null, answered: false, tasbih: { count: 0, target: 33 }, adhkar: null, open: {} };

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]; }); }
  function buzz(ms){
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch(e){}
    try { if (window.Telegram && Telegram.WebApp && Telegram.WebApp.HapticFeedback) Telegram.WebApp.HapticFeedback.impactOccurred("light"); } catch(e){}
  }
  function api(path, body){
    return fetch(path, { method:"POST", headers:{"content-type":"application/json"},
      body: JSON.stringify(Object.assign({ initData: initData }, body || {})) }).then(function(r){ return r.json(); });
  }
  function paint(points, streak){
    elPoints.textContent = points == null ? 0 : points;
    elStreak.textContent = streak == null ? 0 : streak;
    elProg.style.width = Math.min(100, ((streak || 0) % 10) * 10) + "%";
  }
  function setTab(id){
    ["play","adhkar","top"].forEach(function(k){ document.getElementById("tab-"+k).classList.toggle("on", k===id); });
  }

  /* ---------- المسابقة ---------- */
  function renderQuestion(d){
    state.q = d.question; state.answered = false;
    paint(d.points, d.streak);
    if (!d.question) { view.innerHTML = '<div class="card"><p class="q">' + esc(d.error || d.message || "مفيش أسئلة دلوقتي") + '</p></div>'; return; }
    var q = d.question;
    var tag = d.isDaily ? "سؤال اليوم" : ["سهل","متوسط","صعب"][q.level - 1];
    var html = '<div class="card"><div class="qtag">' + esc(tag) + '</div><p class="q">' + esc(q.q) + '</p><div id="opts">';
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
      paint(d.points, d.streak);
      var out = '<b>' + (d.correct ? "✅ صح" : "❌ لأ") + '</b>';
      out += d.correct ? ' <span class="gain">+' + d.gain + '</span>' : ' — الإجابة الصح: ' + esc(d.answerText);
      if (d.source) out += '<span class="src">📖 ' + esc(d.source) + '</span>';
      fb.innerHTML = out;
      var next = document.createElement("button");
      next.className = "next"; next.type = "button"; next.textContent = "السؤال اللي بعده ←";
      next.addEventListener("click", loadQuestion);
      fb.appendChild(next);
    }).catch(function(){ document.getElementById("fb").innerHTML = '<span class="src">مش قادر أوصل للسيرفر</span>'; });
  }
  function loadQuestion(){
    setTab("play"); view.innerHTML = '<div class="spin"></div>';
    api("/api/question", {}).then(renderQuestion).catch(function(){
      view.innerHTML = '<div class="card"><p class="q">مش قادر أجيب سؤال. جرّب تاني.</p></div>';
    });
  }

  /* ---------- الأذكار والتسبيح ---------- */
  function renderAdhkar(){
    setTab("adhkar");
    var t = state.tasbih;
    var html = '<div class="card">' +
      '<div class="dial" id="dial"><div><b id="tcount">' + t.count + '</b><span>من ' + t.target + '</span></div></div>' +
      '<div class="chips">' + [33,99,100,1000].map(function(n){
        return '<button class="tchip' + (n===t.target?" on":"") + '" type="button" data-target="' + n + '">' + n + '</button>';
      }).join("") + '</div>' +
      '<button class="ghost" id="reset" type="button">تصفير العدّاد</button></div>';

    if (!state.adhkar) {
      html += '<div class="spin"></div>';
      view.innerHTML = html;
      bindDial();
      api("/api/adhkar", {}).then(function(d){
        state.adhkar = d.chapters || [];
        renderAdhkar();
      }).catch(function(){ state.adhkar = []; renderAdhkar(); });
      return;
    }

    state.adhkar.forEach(function(ch){
      var open = !!state.open[ch.id];
      html += '<div class="card"><div class="chead" data-ch="' + ch.id + '"><h3>' + esc(ch.title) + '</h3>' +
              '<em>' + ch.entries.length + ' ذكر ' + (open ? "▲" : "▼") + '</em></div>';
      if (open) {
        ch.entries.forEach(function(e, idx){
          var key = ch.id + ":" + idx;
          var c = state.open[key] || 0;
          html += '<div class="entry"><p class="dch">' + esc(e.text) + '</p><div class="dmeta">' +
                  '<button class="dcount' + (c >= e.count ? " done" : "") + '" type="button" data-dh="' + key + '" data-need="' + e.count + '">' +
                  (c >= e.count ? "تم ✓ " : "") + c + '/' + e.count + '</button>' +
                  '<span class="dt">دوس على العدد لما تقول الذكر</span></div></div>';
        });
      }
      html += '</div>';
    });
    html += '<div class="muted">المصدر: ' + esc("حصن المسلم") + ' — نص بس، مفيش صوت.</div>';
    view.innerHTML = html;
    bindDial();
    Array.prototype.forEach.call(view.querySelectorAll(".chead"), function(h){
      h.addEventListener("click", function(){ var id = h.dataset.ch; state.open[id] = !state.open[id]; renderAdhkar(); });
    });
    Array.prototype.forEach.call(view.querySelectorAll(".dcount"), function(b){
      b.addEventListener("click", function(){
        var k = b.dataset.dh, need = Number(b.dataset.need);
        state.open[k] = Math.min(need, (state.open[k] || 0) + 1);
        buzz(state.open[k] >= need ? 30 : 10);
        renderAdhkar();
      });
    });
  }
  function bindDial(){
    var dial = document.getElementById("dial");
    if (dial) dial.addEventListener("click", function(){
      buzz(12);
      state.tasbih.count += 1;
      var el = document.getElementById("tcount");
      if (el) el.textContent = state.tasbih.count;
      if (state.tasbih.count % 10 === 0) buzz(40);
      api("/api/tasbih", { action: "inc", target: state.tasbih.target }).then(function(d){
        if (d.ok) { state.tasbih.count = d.count; state.tasbih.target = d.target;
          var e2 = document.getElementById("tcount"); if (e2) e2.textContent = d.count; }
      }).catch(function(){});
    });
    Array.prototype.forEach.call(view.querySelectorAll(".tchip"), function(b){
      b.addEventListener("click", function(){
        state.tasbih.target = Number(b.dataset.target); buzz(8);
        api("/api/tasbih", { action: "state", target: state.tasbih.target }).then(function(d){
          if (d.ok) { state.tasbih.target = d.target; renderAdhkar(); }
        }).catch(function(){ renderAdhkar(); });
      });
    });
    var r = document.getElementById("reset");
    if (r) r.addEventListener("click", function(){
      state.tasbih.count = 0; buzz(25);
      api("/api/tasbih", { action: "reset" }).then(function(d){ if (d.ok) state.tasbih.count = d.count; renderAdhkar(); })
        .catch(function(){ renderAdhkar(); });
    });
  }

  /* ---------- المتصدرين ---------- */
  function loadTop(){
    setTab("top"); view.innerHTML = '<div class="spin"></div>';
    api("/api/top", {}).then(function(d){
      paint(d.points, d.streak);
      if (!d.ok) { view.innerHTML = '<div class="card"><p class="q">' + esc(d.error || "حصلت مشكلة") + '</p></div>'; return; }
      if (!d.rows || !d.rows.length) { view.innerHTML = '<div class="card"><p class="q">مفيش حد على المتصدرين لسه. العب وكون الأول 🎯</p></div>'; return; }
      var html = '<div class="card">';
      d.rows.forEach(function(r, i){
        var cls = i === 0 ? "g" : i === 1 ? "s" : i === 2 ? "b" : "";
        html += '<div class="row' + (r.me ? " me" : "") + '"><div class="rank ' + cls + '">' + (i + 1) + '</div>' +
                '<div class="who">' + esc(r.name || "مستخدم") + '</div><div class="pts">' + r.points + '</div></div>';
      });
      view.innerHTML = html + '</div>';
    }).catch(function(){ view.innerHTML = '<div class="card"><p class="q">مش قادر أجيب المتصدرين.</p></div>'; });
  }

  document.getElementById("tab-play").addEventListener("click", loadQuestion);
  document.getElementById("tab-adhkar").addEventListener("click", renderAdhkar);
  document.getElementById("tab-top").addEventListener("click", loadTop);

  api("/api/tasbih", { action: "state" }).then(function(d){ if (d.ok) state.tasbih = { count: d.count, target: d.target }; }).catch(function(){});
  loadQuestion();
})();
</script>
</body>
</html>`;
}
