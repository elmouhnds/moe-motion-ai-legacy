import re,json,base64,os
os.chdir(os.path.dirname(os.path.abspath(__file__)));R='../../extension/assets/fonts/'
b=lambda f:base64.b64encode(open(R+f,'rb').read()).decode()
rd=lambda f:open(f,encoding='utf8').read()
s=rd('../quick-settings/page.html')
def X(a,c):
    global s; assert s.count(a)>=1,a[:80]; s=s.replace(a,c,1)
s=re.sub(r"<title>.*?</title>","<title>هوية صور MOE Quick</title>",s,count=1)
s=re.sub(r'(<meta name="claude:search" content=")[^"]*',r'\1One visual style for the small moving pictures on the MOE Quick command wheel: a live before and after of the wheel, a searchable gallery of 400 pictures that switches between the old and the new style, and approve, edit or reject for each of three proposals.',s,count=1)
s=re.sub(r"<div><h1>.*?</p></div>","<div><h1>صور العجلة بأسلوب Google Material</h1>\n    <p>مبني على Material 3 Expressive، أحدث إصدار لقيته من Google. كل عيلة أدوات ليها شكل ولون ثابت: الشكل بيبدأ دايرة وبيتحول لشكل العيلة مع التأثير. مفيش حاجة هتتبني غير اللي توافق عليه.</p></div>",s,count=1,flags=re.S)
fx=[['fx','إفكتات'],['commands','أوامر'],['colour','ألوان'],['presets','بريستس الأفتر']]
P=[
dict(id='style',t='الصور بأسلوب Material',now='كل صورة من عالم مختلف، ومحشورة في شاشة صغيرة في النص.',after='الصورة بتملى قلب العجلة جوه شكل من أشكال Material: الإفكتات كوكي بنفسجي، إفكتات الألوان وردة وردي، الأوامر مربع ناعم أزرق، البريستس برسيم أصفر. ألوان مسطحة من غير تدريج، وحركة زنبرك ناعمة.',tr='بدّل العيلة فوق العجلة، وشوف الشكل بيتحول إزاي.',warn='الصور رسم لفكرة الأداة، مش رندر من After Effects. اسم الأداة بيتكتب على الخانة بس. ده بيظهر في ستايل Live screen.',subs=fx),
 dict(id='wheel',t='العجلة نفسها بأسلوب Material',now='خانات رمادي، والخانة المضيّة بنفسجي مهما كانت الأداة.',after='أركان أنعم، وكل أيقونة في مربع بلون عيلتها، والخانة اللي بتشاور عليها بتاخد لون العيلة نفسه. فلون الخانة ولون الصورة واحد.',tr='عجلة فيها من كل العيلات مع بعض.',warn='الاقتراح ده منفصل: تقدر توافق على الصور وتسيب شكل العجلة زي ما هو.',subs=[['mix','كل العيلات'],['fx','إفكتات'],['commands','أوامر']]),
 dict(id='out',t='شكل للبريستس الخارجية وشكل للأدوات الخارجية',now='أي بريست أو أداة من بره بياخدوا رسمة عامة واحدة.',after='البريست الخارجي: شمس برتقالي، والبطل بيمشي على مسار مرسوم من اسم البريست، فكل بريست ليه مسار ثابت. الأداة الخارجية: جوهرة خضرا، ومربع عليه أول حرفين من اسمها بينط في مكانه.',tr='في العجلة دي أربع بريستس وأربع أدوات. الأسماء أمثلة.',warn='المسار علامة مميزة للبريست، مش حركته الحقيقية. والسكريبتات والبانلز من بره ليها الشكل جاهز بس، وQuick لسه مش بيشغلها.',subs=[['out','من بره']]),
 dict(id='more',t='تكملة المكتبة',now='164 إفكت و67 أمر ليهم رسمة. أي إفكت تاني بياخد رسمة نوعه.',after='274 إفكت و99 أمر و16 نوع بريست، كلهم بنفس الأسلوب. من الإفكتات الجديدة 63 برسمة ليهم و47 برسمة أقرب إفكت. وأي إفكت أو بريست بره القايمة بياخد شكل «من بره».',tr='في المكتبة تحت، الجديد مكتوب عليه «جديد».',warn='أسماء الزيادة دي من معرفتي بالبرنامج، ولازم تتراجع على After Effects عندك قبل البناء. الأيقونة الصغيرة للأوامر الجديدة لسه عامة هنا، وكل أمر هياخد أيقونته وقت البناء.',subs=[['more','أوامر جديدة']]),
]
i=s.index("  var G = {"); j=s.index("  var PLAN = ")
for p in P: p['g']='lib'
s=s[:i]+"  var G = { lib: 'الاقتراحات' };\n  var P = "+json.dumps(P,ensure_ascii=False)+";\n"+s[j:]
X("var LS = 'moe-proposals'","var LS = 'moe-quick-identity-3'")
W=json.loads(os.popen("node -e \"console.log(JSON.stringify(require('./wheels.js').WHEELS))\"").read())
X("  /* ---------- the live panel ---------- */","  var WH = "+json.dumps(W,ensure_ascii=False)+", MINE = null, put = 0;\n  function wheel() { return MINE || WH[sub[cur.id]]; }\n  function flags() { var a = view[cur.id] === 'after'; return { style: a || cur.id === 'wheel', out: true, wheel: a && cur.id === 'wheel' }; }\n  /* ---------- the live panel ---------- */")
X("JSON.stringify({ plug: p.plug, scene: p.scene }));","JSON.stringify({ plug: 'win', scene: 'layers', theme: 'black', q: flags(), mine: wheel(), layer: 1, beside: [] }));")
i=s.index("    var k = p.plug + '|' + p.scene;"); j=s.index("  }\n  window.addEventListener('message'",i)
s=s[:i]+"""    var k = p.id + '|' + view[p.id] + '|x';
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
    var t = e.detail, w = wheel().slice(), dup = w.indexOf(t.ref); 
    var i = dup >= 0 ? dup : put++ % 8; w[i] = t.ref; MINE = w; $('ps').textContent = t.n + ' في الخانة ' + (i + 1);
    var id = t.g || cur.id; if (id !== cur.id || view[cur.id] !== 'after') { cur = P.filter(function (p) { return p.id === id; })[0]; view[id] = 'after'; drawIdx(); drawProp(); }
    drawSw(); var k = cur.id + '|after|x';
    if (k !== key) { key = k; open(cur); } else if (ready) frame.contentWindow.postMessage({ moeDo: 'put', mine: MINE, at: i }, '*');
    var r = $('stage').getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.5) $('stage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  fixSub()""")
X("  </div>\n</div>\n<script type","""  </div>
  <section class="gal" id="gal" aria-labelledby="gh">
    <h2 id="gh">المكتبة كلها</h2>
    <p>بدّل بين دلوقتي والجديد. واضغط أي رسمة تتحط على العجلة فوق.</p>
    <div class="gc gba" id="gba" role="group" aria-label="دلوقتي أو الجديد"></div>
    <div class="gbar"><input id="gq" type="search" dir="auto" placeholder="دوّر: blur، ألوان، lock" aria-label="دوّر في المكتبة"><div class="gc" id="gc" role="group" aria-label="الأنواع"></div></div>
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
.lay { align-items: center; margin-top: 12px; } .lay span { color: var(--dim); font-size: 14px; margin-inline-end: 4px; } .lay button { min-height: 44px; min-width: 76px; font-size: 14.5px; }
.gs canvas.lens, .gs.lens canvas { display: none; } .gs.lens canvas.lens { display: block; width: 100%; height: 100%; } .gs.lens { aspect-ratio: 1; border-radius: 0; background: none; }
.gba { margin-bottom: 12px; } .gba button { min-height: 44px; min-width: 96px; font-size: 15px; }
.gs.none::after { content: 'مفيش رسمة'; display: grid; place-items: center; height: 100%; color: #a7a3b3; font-size: 13px; } .gs.none canvas { display: none; }
.gt { display: flex; flex-direction: column; align-items: stretch; min-width: 0; padding: 0; border: 0; background: none; color: inherit; text-align: left; line-height: 1.4; } .gt[hidden] { display: none; }
.gs { display: block; aspect-ratio: 92 / 60; border-radius: 10px; background: #0b0a0e; overflow: hidden; margin-bottom: 6px; } button.gt:hover .gs { box-shadow: 0 0 0 2px var(--ac); }
.gt b { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; } .gt small { font-size: 13px; color: var(--dim); text-align: left; }
.pie-screen { display: block; width: 100%; height: 100%; --accent: #8a5bff; --text: #f4f4f6; --pie-dim: #7d7d86; --ok: #46c08a; --warn: #f0b94a; }
@media (max-width: 1080px) { .grid { grid-template-columns: minmax(250px, 340px) minmax(0, 1fr); } }
@media (max-width: 760px) { .fr { height: 400px; } .gg { grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); } }
</style>""")
code="<script>\n"+os.popen("node -e \"process.stdout.write(require('./lib.js'))\"").read().replace("</script","<\\/script")+"\n"+rd('gallery.js')+"\n</script>"
s=s.rstrip(); assert s.endswith('</script>'); s+="\n"+code
s=s.replace('/*AR*/',b('alexandria-arabic-wght-normal.woff2')).replace('/*LA*/',b('alexandria-latin-wght-normal.woff2'))
s=s.replace('/*PANEL*/',json.dumps(rd('quick.html'),ensure_ascii=False).replace('<','\\u003c'),1)
h=s.index('<div class="wrap"')
s='<!DOCTYPE html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+s[:h]+'</head><body>'+s[h:]+'</body></html>'
open('index.html','w',encoding='utf8').write(s);print(round(len(s)/1e6,2),'MB')
