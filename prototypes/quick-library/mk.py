import re,json,base64,os
os.chdir(os.path.dirname(os.path.abspath(__file__)));R='../../extension/assets/fonts/'
b=lambda f:base64.b64encode(open(R+f,'rb').read()).decode()
rd=lambda f:open(f,encoding='utf8').read()
s=rd('../quick-settings/page.html')
def X(a,c):
    global s; assert s.count(a)>=1,a[:80]; s=s.replace(a,c,1)
s=re.sub(r"<title>.*?</title>","<title>مكتبة صور MOE Quick</title>",s,count=1)
s=re.sub(r'(<meta name="claude:search" content=")[^"]*',r'\1A library of small moving pictures for After Effects commands, effects and presets on the MOE Quick command wheel: a live before and after of the wheel, a searchable gallery to fill it from, and approve, edit or reject for each of three proposals.',s,count=1)
s=re.sub(r"<div><h1>.*?</p></div>","<div><h1>صورة بتتحرك لكل حاجة على العجلة</h1>\n    <p>دي عجلة Quick بكودها، فوق After Effects تجريبي. المكتبة دي لسه مش في البلجن، ومش هيتبني غير اللي توافق عليه.</p></div>",s,count=1,flags=re.S)
fx=[['fx','إفكتات'],['colour','ألوان'],['commands','أوامر'],['presets','بريسيتات']]
P=[
 dict(id='pics',t='صورة متحركة لكل اختيار',now='29 أمر بس ليهم صورة، وهم أوامر العجلة الجاهزة. لو حطّيت أي إفكت أو بريسيت أو أمر تاني، بيظهر اسمه من غير صورة.',after='كل أمر في القايمة ليه صورته، و164 إفكت كل واحد بحركته، و16 صورة لأنواع البريسيتات.',tr='بدّل بين الأربع عجلات، وعدّي بالماوس على الخانات. ومن المكتبة تحت، اضغط أي صورة تتحط على العجلة.',warn='الصور رسم للفكرة على صورة وكارت من عندنا، مش رندر من After Effects ومش الليرات بتاعتك. وبتظهر في شكل Live screen بس، لأن الأشكال الأربعة التانية مفيهاش شاشة. وأي إفكت من شركة تانية بياخد صورة عامة.',subs=fx),
 dict(id='icons',t='أيقونة واسم لكل خانة',now='كل الإفكتات بنفس العصاية، وكل الأوامر المضافة بنفس الشرطات، والأسماء الطويلة بتتقطع.',after='كل واحد بأيقونة تدل عليه، واسم قصير كامل، والاختصار بتاعه لو ليه اختصار.',tr='قارن «قبل» و«بعد» في الأوامر، وبص على الأسماء.',warn='الاختصارات هي الافتراضية من Adobe على ويندوز. لو العميل مغيّرها عنده، هيشوف الافتراضي.',subs=[['commands','أوامر'],['fx','إفكتات'],['colour','ألوان'],['presets','بريسيتات']]),
 dict(id='more',t='15 أمر جديد للاختيار',now='أوامر يومية زي Flip وNew Mask وPaste مش موجودة في بحث Quick، فمحدش يقدر يحطها على العجلة.',after='15 أمر زيادة، كل واحد بصورته وأيقونته واختصاره.',tr='هتلاقيهم كلهم تحت في «أوامر جديدة».',warn='أسماء الأوامر دي لسه ما اتجرّبتش في After Effects عندك. وQuick بيعرض الأمر بس لو After Effects عرف اسمه.'),
]
i=s.index("  var G = {"); j=s.index("  var PLAN = ")
for p in P: p['g']='lib'
s=s[:i]+"  var G = { lib: 'الاقتراحات' };\n  var P = "+json.dumps(P,ensure_ascii=False)+";\n"+s[j:]
X("var LS = 'moe-proposals'","var LS = 'moe-quick-library'")
W=json.loads(os.popen("node -e \"console.log(JSON.stringify(require('./wheels.js').WHEELS))\"").read())
X("  /* ---------- the live panel ---------- */","  var WH = "+json.dumps(W,ensure_ascii=False)+", MINE = null, put = 0;\n  function wheel() { return MINE || (cur.id === 'more' ? (view.more === 'before' ? [] : WH.more) : WH[sub[cur.id]]); }\n  function flags() { var a = view[cur.id] === 'after'; return cur.id === 'pics' ? { pics: a, icons: a } : cur.id === 'icons' ? { pics: 1, icons: a } : { pics: 1, icons: 1, more: a }; }\n  /* ---------- the live panel ---------- */")
X("JSON.stringify({ plug: p.plug, scene: p.scene }));","JSON.stringify({ plug: 'win', scene: 'layers', theme: 'black', q: flags(), mine: wheel(), beside: [] }));")
i=s.index("    var k = p.plug + '|' + p.scene;"); j=s.index("  }\n  window.addEventListener('message'",i)
s=s[:i]+"""    var k = p.id + '|' + view[p.id] + (p.id === 'more' && view.more === 'before' ? '' : '|x');
    if (k !== key) { key = k; open(p); return; }
    if (ready) frame.contentWindow.postMessage({ moeDo: 'again', mine: wheel() }, '*');
"""+s[j:]
X("if (d.t === 'ready') { ready = true; clearTimeout(timer); show(true); }","if (d.t === 'ready') { ready = true; clearTimeout(timer); load(''); }")
# a sample wheel picked by hand ends the one made from the library
X("on: function () { sub[p.id] = x[0]; drawSw(); show(true); }","on: function () { MINE = null; sub[p.id] = x[0]; drawSw(); show(true); }")
X("String(sub[p.id] === x[0]), text: x[1]","String(!MINE && sub[p.id] === x[0]), text: x[1]")
X("    cur = p; last = ['', false];","    MINE = null; $('ps').textContent = ''; cur = p; last = ['', false];")
s=re.sub(r'      <div class="wid" id="wid".*?</div>\n','      <div class="wid" id="wid" hidden></div>\n      <div class="keys" id="keys"><button id="re">شغّلها تاني</button><span id="ps" role="status"></span></div>\n',s,count=1,flags=re.S)
X("  width(420); fixSub()","""  $('re').addEventListener('click', function () { show(true); });
  window.addEventListener('put', function (e) {
    var t = e.detail, w = wheel().slice(), dup = w.indexOf(t.ref); if (!w.length) w = WH.more.slice();
    var i = dup >= 0 ? dup : put++ % 8; w[i] = t.ref; MINE = w; $('ps').textContent = t.n + ' في الخانة ' + (i + 1);
    var id = t.g === 'more' ? 'more' : cur.id; if (id !== cur.id || view[cur.id] !== 'after') { cur = P.filter(function (p) { return p.id === id; })[0]; view[id] = 'after'; drawIdx(); drawProp(); }
    drawSw(); var k = cur.id + '|after|x';
    if (k !== key) { key = k; open(cur); } else if (ready) frame.contentWindow.postMessage({ moeDo: 'put', mine: MINE, at: i }, '*');
    var r = $('stage').getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.5) $('stage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  fixSub()""")
X("  </div>\n</div>\n<script type","""  </div>
  <section class="gal" id="gal" aria-labelledby="gh">
    <h2 id="gh">المكتبة كلها</h2>
    <p>اضغط أي صورة تتحط على العجلة فوق.</p>
    <div class="gbar"><input id="gq" type="search" dir="auto" placeholder="دوّر: blur، ألوان، mask…" aria-label="دوّر في المكتبة"><div class="gc" id="gc" role="group" aria-label="الأنواع"></div></div>
    <div class="gg" id="gg"></div><p id="gn" hidden>مفيش حاجة بالاسم ده.</p>
  </section>
</div>
<script type""")
X("</style>",""".grid { grid-template-columns: 200px minmax(280px, 380px) minmax(0, 1fr); gap: 24px; }
.next { white-space: nowrap; }
.wid { display: none !important; }
.fr { height: 540px; min-height: 0; }
.keys { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin-top: 10px; color: var(--dim); font-size: 14px; }
.keys button { min-height: 44px; padding: 0 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel); color: var(--text); font-weight: 600; }
.gal { margin-top: 44px; } .gal h2 { margin: 0; font-size: 22px; line-height: 1.5; } .gal > p { margin: 0 0 14px; color: var(--dim); }
.gbar { display: grid; gap: 10px; margin-bottom: 16px; }
.gbar input { width: 100%; max-width: 380px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel); color: var(--text); font: inherit; font-size: 16px; }
.gc { display: flex; flex-wrap: wrap; gap: 6px; } .gc button { min-height: 36px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; background: none; font-size: 13.5px; } .gc button[aria-pressed="true"] { border-color: var(--ac); background: var(--ac-soft); font-weight: 600; }
.gg { display: grid; grid-template-columns: repeat(auto-fill, minmax(142px, 1fr)); gap: 16px 12px; }
.gt { display: flex; flex-direction: column; align-items: stretch; min-width: 0; padding: 0; border: 0; background: none; color: inherit; text-align: left; line-height: 1.4; } .gt[hidden] { display: none; }
.gs { display: block; aspect-ratio: 92 / 60; border-radius: 10px; background: #17161c; overflow: hidden; margin-bottom: 6px; } button.gt:hover .gs { box-shadow: 0 0 0 2px var(--ac); }
.gt b { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; } .gt small { font-size: 13px; color: var(--dim); text-align: left; }
.pie-screen { display: block; width: 100%; height: 100%; --accent: #8a5bff; --text: #f4f4f6; --pie-dim: #7d7d86; --ok: #46c08a; --warn: #f0b94a; }
@media (max-width: 1080px) { .grid { grid-template-columns: minmax(250px, 340px) minmax(0, 1fr); } }
@media (max-width: 760px) { .fr { height: 400px; } .gg { grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); } }
</style>""")
ql=rd('../../extension/app/ui/quickLooks.js'); a=ql.index("/* ---------- the live screen"); z=ql.index("function screenLook"); ql=ql[a:z]
ql=ql.replace("return { el: cv,","return { at: (f, t) => { run = f; g = g || pen(); if (g) frame(t); }, el: cv,")
base=json.loads(os.popen("node -e \"console.log(JSON.stringify(require('../../extension/app/ui/quickPie.js').COMMANDS))\"").read())
code="<script>\n(function () {\nvar module = { exports: {} };\n(function (module) {\n"+rd('pictures.js')+"\n}(module));\nvar LIB = module.exports; LIB.BASE = "+json.dumps(base,ensure_ascii=False)+";\nconst motor = () => ({ go() {}, stop() {} });\n"+ql+"\n"+rd('gallery.js')+"\n}());\n</script>"
s=s.rstrip(); assert s.endswith('</script>'); s+="\n"+code
s=s.replace('/*AR*/',b('alexandria-arabic-wght-normal.woff2')).replace('/*LA*/',b('alexandria-latin-wght-normal.woff2'))
s=s.replace('/*PANEL*/',json.dumps(rd('quick.html'),ensure_ascii=False).replace('<','\\u003c'),1)
h=s.index('<div class="wrap"')
s='<!DOCTYPE html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+s[:h]+'</head><body>'+s[h:]+'</body></html>'
open('index.html','w',encoding='utf8').write(s);print(round(len(s)/1e6,2),'MB')
