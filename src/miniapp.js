// صفحة المسابقة كتطبيق مصغّر (Telegram Mini App).
// HTML + CSS + JS بس. مفيش أي صورة أو خط أو سكربت من مكان تالت:
// بيانات تليجرام بتتقرأ من الـ hash في الرابط، مش من SDK خارجي.

export function renderMiniApp() {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>مسابقة</title>
<style>
  :root{
    --bg:#0b1020; --bg2:#141a33; --card:#1b2244; --card2:#232b52;
    --ink:#f2f5ff; --muted:#9aa5cc; --gold:#ffc857; --green:#3ddc97; --red:#ff6b6b;
    --line:rgba(255,255,255,.08);
  }
  *{box-sizing:border-box; -webkit-tap-highlight-color:transparent}
  html,body{margin:0;padding:0;background:radial-gradient(120% 80% at 50% 0%,#1a2450 0%,var(--bg) 55%,#070a15 100%);color:var(--ink);
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif;min-height:100%}
  body{padding:14px 14px 96px;overflow-x:hidden}
  .wrap{max-width:520px;margin:0 auto}

  .top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
  .chip{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:16px;
    padding:10px 14px;display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px}
  .chip small{color:var(--muted);font-weight:600;font-size:11px}
  .flame{filter:drop-shadow(0 0 6px rgba(255,120,60,.5))}

  .bar{height:10px;border-radius:99px;background:rgba(255,255,255,.07);overflow:hidden;margin:6px 0 16px}
  .bar > i{display:block;height:100%;width:0;border-radius:99px;
    background:linear-gradient(90deg,#6a5cff,#3ddc97);transition:width .5s cubic-bezier(.2,.8,.2,1)}

  .card{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:22px;
    padding:18px;box-shadow:0 18px 40px -20px rgba(0,0,0,.9);animation:in .28s ease both}
  @keyframes in{from{opacity:0;transform:translateY(10px) scale(.99)}to{opacity:1;transform:none}}
  .qtag{display:inline-block;font-size:12px;color:var(--gold);border:1px solid rgba(255,200,87,.35);
    border-radius:99px;padding:4px 10px;margin-bottom:12px}
  .q{font-size:19px;line-height:1.65;font-weight:700;margin:0 0 16px}

  .opt{width:100%;text-align:right;background:rgba(255,255,255,.04);color:var(--ink);border:1px solid var(--line);
    border-radius:16px;padding:14px 16px;font-size:16px;font-family:inherit;margin-bottom:10px;cursor:pointer;
    transition:transform .12s ease,background .2s,border-color .2s;display:flex;justify-content:space-between;align-items:center;gap:10px}
  .opt:active{transform:scale(.985)}
  .opt[disabled]{opacity:.75}
  .opt.right{background:rgba(61,220,151,.14);border-color:rgba(61,220,151,.6);animation:pop .3s ease}
  .opt.wrong{background:rgba(255,107,107,.12);border-color:rgba(255,107,107,.55);animation:shake .3s ease}
  @keyframes pop{50%{transform:scale(1.02)}}
  @keyframes shake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}

  .fb{margin-top:6px;font-size:15px;line-height:1.7}
  .fb b{font-size:17px}
  .src{display:block;color:var(--muted);font-size:13px;margin-top:8px}
  .gain{color:var(--green);font-weight:800}

  .next{width:100%;margin-top:14px;background:linear-gradient(90deg,#6a5cff,#8b5cf6);color:#fff;border:0;
    border-radius:16px;padding:15px;font-size:16px;font-weight:800;font-family:inherit;cursor:pointer}
  .next:active{transform:scale(.99)}

  .tabs{position:fixed;inset:auto 0 0 0;display:flex;gap:6px;padding:10px 14px calc(10px + env(safe-area-inset-bottom));
    background:linear-gradient(180deg,rgba(11,16,32,.2),rgba(11,16,32,.96));backdrop-filter:blur(10px)}
  .tab{flex:1;background:rgba(255,255,255,.05);border:1px solid var(--line);color:var(--muted);border-radius:16px;
    padding:13px;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}
  .tab.on{background:linear-gradient(180deg,var(--card2),var(--card));color:var(--ink);border-color:rgba(255,255,255,.18)}

  .row{display:flex;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid var(--line)}
  .row:last-child{border-bottom:0}
  .rank{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font-weight:800;font-size:14px;
    background:rgba(255,255,255,.06);color:var(--muted)}
  .rank.g{background:linear-gradient(180deg,#ffd76a,#f0a500);color:#2a1c00}
  .rank.s{background:linear-gradient(180deg,#dfe6f5,#a9b4cc);color:#1a1f2e}
  .rank.b{background:linear-gradient(180deg,#e0a878,#b5764a);color:#2a1608}
  .who{flex:1;font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pts{color:var(--gold);font-weight:800;font-size:15px}
  .me{background:rgba(106,92,255,.12);border-radius:14px;padding-inline:8px}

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
    <div class="chip"><span class="flame">🔥</span> <span id="streak">0</span> <small>متتالية</small></div>
  </div>
  <div class="bar"><i id="prog"></i></div>

  <div id="view"><div class="spin"></div></div>
</div>

<div class="tabs">
  <button class="tab on" id="tab-play" type="button">🎯 العب</button>
  <button class="tab" id="tab-top" type="button">🏆 المتصدرين</button>
</div>

<script>
(function(){
  var initData = "";
  try {
    var h = new URLSearchParams(location.hash.replace(/^#/, ""));
    initData = h.get("tgWebAppData") || "";
    if (!initData) initData = new URLSearchParams(location.search).get("tgWebAppData") || "";
  } catch (e) {}
  try { if (window.Telegram && Telegram.WebApp) { Telegram.WebApp.ready(); Telegram.WebApp.expand(); } } catch (e) {}

  var view = document.getElementById("view");
  var elPoints = document.getElementById("points");
  var elStreak = document.getElementById("streak");
  var elProg = document.getElementById("prog");
  var state = { q: null, answered: false, level: 0 };

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]; }); }

  function api(path, body){
    return fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ initData: initData }, body || {}))
    }).then(function(r){ return r.json(); });
  }

  function paint(points, streak){
    elPoints.textContent = points;
    elStreak.textContent = streak;
    elProg.style.width = Math.min(100, (streak % 10) * 10) + "%";
  }

  function renderQuestion(d){
    state.q = d.question; state.answered = false;
    paint(d.points, d.streak);
    if (!d.question) { view.innerHTML = '<div class="card"><p class="q">' + esc(d.message || "مفيش أسئلة دلوقتي") + '</p></div>'; return; }
    var q = d.question;
    var tag = d.isDaily ? "سؤال اليوم" : ["سهل","متوسط","صعب"][q.level - 1];
    var html = '<div class="card"><div class="qtag">' + esc(tag) + '</div><p class="q">' + esc(q.q) + '</p><div id="opts">';
    q.options.forEach(function(opt, i){
      html += '<button class="opt" type="button" data-i="' + i + '"><span>' + esc(opt) + '</span><span></span></button>';
    });
    html += '</div><div id="fb" class="fb"></div></div>';
    view.innerHTML = html;
    Array.prototype.forEach.call(view.querySelectorAll(".opt"), function(b){
      b.addEventListener("click", function(){ answer(Number(b.dataset.i)); });
    });
  }

  function answer(i){
    if (state.answered || !state.q) return;
    state.answered = true;
    var btns = view.querySelectorAll(".opt");
    Array.prototype.forEach.call(btns, function(b){ b.disabled = true; });
    api("/api/answer", { qid: state.q.id, choice: i }).then(function(d){
      if (!d.ok) {
        document.getElementById("fb").innerHTML = '<span class="src">' + esc(d.error || "حصلت مشكلة") + '</span>';
        return;
      }
      var chosen = btns[i];
      if (d.correct) chosen.classList.add("right"); else chosen.classList.add("wrong");
      Array.prototype.forEach.call(btns, function(b, idx){
        if (idx === d.answer) b.classList.add("right");
      });
      paint(d.points, d.streak);
      var fb = '<b>' + (d.correct ? '✅ صح' : '❌ لأ') + '</b>';
      if (d.correct) fb += ' <span class="gain">+' + d.gain + '</span>';
      else fb += ' — الإجابة الصح: ' + esc(d.answerText);
      if (d.source) fb += '<span class="src">📖 ' + esc(d.source) + '</span>';
      document.getElementById("fb").innerHTML = fb;
      var next = document.createElement("button");
      next.className = "next"; next.type = "button"; next.textContent = "السؤال اللي بعده ←";
      next.addEventListener("click", function(){ loadQuestion(); });
      document.getElementById("fb").appendChild(next);
    }).catch(function(){
      document.getElementById("fb").innerHTML = '<span class="src">مش قادر أوصل للسيرفر</span>';
    });
  }

  function loadQuestion(){
    view.innerHTML = '<div class="spin"></div>';
    api("/api/question", {}).then(renderQuestion).catch(function(){
      view.innerHTML = '<div class="card"><p class="q">مش قادر أجيب سؤال. جرّب تاني.</p></div>';
    });
  }

  function loadTop(){
    view.innerHTML = '<div class="spin"></div>';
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
      html += '</div>';
      view.innerHTML = html;
    });
  }

  document.getElementById("tab-play").addEventListener("click", function(){
    document.getElementById("tab-play").classList.add("on");
    document.getElementById("tab-top").classList.remove("on");
    loadQuestion();
  });
  document.getElementById("tab-top").addEventListener("click", function(){
    document.getElementById("tab-top").classList.add("on");
    document.getElementById("tab-play").classList.remove("on");
    loadTop();
  });

  loadQuestion();
})();
</script>
</body>
</html>`;
}
