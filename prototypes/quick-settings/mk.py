import re,json,base64
import os;os.chdir(os.path.dirname(os.path.abspath(__file__)));R='../../extension/assets/fonts/'
b=lambda f:base64.b64encode(open(R+f,'rb').read()).decode()
s=open('page.html',encoding='utf8').read()
def X(a,c):
    global s; assert s.count(a)>=1,a[:80]; s=s.replace(a,c,1)
T='إعدادات MOE Quick'
s=re.sub(r"<title>.*?</title>",f"<title>{T}</title>",s,1)
s=re.sub(r'(<meta name="claude:search" content=")[^"]*',r'\1Live before and after previews of the new settings of MOE Quick, a command wheel for After Effects, with approve, edit or reject for each.',s,1)
s=re.sub(r"<div><h1>.*?</p></div>","<div><h1>إعدادات MOE Quick: جرّب وقرّر</h1>\n    <p>ده Quick 1.27.2 بكوده، شغّال فوق After Effects تجريبي جوّه الصفحة. جرّبه بإيدك وقارن قبل وبعد. الإعدادات الجديدة لسه مش في البلجن، ومش هيتبني غير اللي توافق عليه.</p></div>",s,1,flags=re.S)
P=[
 dict(id='gear',g='win',t='زر الإعدادات على العجلة',now='عشان تغيّر أي حاجة لازم تروح لصفحة MOE Quick Home في مكان تاني من After Effects.',after='زر ⚙ قصاد زر الإغلاق. ضغطة واحدة والإعدادات قدامك في نفس المكان.',tr='اتفرّج على الضغطة، وبعدها اضغطه بإيدك.'),
 dict(id='sheet',g='win',t='الإعدادات مكان العجلة',now='صفحة إعدادات عامة شبه باقي بلجنز MOE: ملفات وDiagnostics وتسطيب من ملف. وشكل العجلة واختصارها في صفحة تانية.',after='كل إعدادات Quick في كارت واحد بأربع صفحات: الشكل، الاختصار، الخانات، وعن البرنامج. أي تغيير بيبان على العجلة على طول. وفيه رقم جديد: شفافية العجلة.',tr='بدّل بين الصفحات من فوق، أو من جوه الكارت نفسه. السهم بيرجّعك للعجلة.',warn='Diagnostics والتسطيب من ملف هيختفوا من قدام الناس، بس هيفضلوا موجودين لو احتجناهم في الدعم.',subs=[['look','الشكل'],['open','الاختصار'],['slices','الخانات'],['about','عن البرنامج']]),
 dict(id='home',g='own',t='Quick لوحده، من غير باقي البلجنز',now='الصفحة فيها أسماء Animate وMoGraph وDesign وLook، وخيارات «فوق بلجن MOE». ولو غيّرت لون Quick، لون باقي البلجنز بيتغيّر معاه.',after='مفيش أي ذكر لبلجن تاني. والألوان والحركة بتاعة Quick لوحده، ومش بتأثر على غيره.',tr='قارن «قبل» و«بعد» في الصفحة وفي الإعدادات.',warn='لو على نفس الجهاز بلجن MOE تاني، أدواته لسه هتظهر في بحث العجلة زي ما وافقت قبل كده. عايزني أفصلها كمان؟ اكتبها في الملاحظة.',subs=[['','الصفحة'],['settings','الإعدادات']]),
]
i=s.index("  var G = {"); j=s.index("  var PLAN = ")
s=s[:i]+"  var G = { win: 'فوق After Effects', own: 'الاستقلال' };\n  var P = "+json.dumps(P,ensure_ascii=False)+";\n"+s[j:]
X("var LS = 'moe-proposals'","var LS = 'moe-quick-settings-proposals'")
X("JSON.stringify({ plug: p.plug, scene: p.scene }));","(function () { var bf = view[p.id] === 'before', st = p.id === 'sheet' && bf || p.id === 'home' && sub.home; return JSON.stringify({ plug: p.id === 'home' || st ? 'home' : 'win', go: st ? 'settings' : '', id: p.id, sub: sub[p.id], v: view[p.id], theme: 'black', beside: [] }); })());")
i=s.index("    var k = p.plug + '|' + p.scene;"); j=s.index("  }\n  window.addEventListener('message'",i)
s=s[:i]+"""    var k = p.id + '|' + view[p.id] + (p.id === 'home' ? '|' + sub.home : '');
    if (k !== key) { key = k; open(p); return; }
    if (ready && p.id !== 'home' && !(p.id === 'sheet' && view.sheet === 'before')) frame.contentWindow.postMessage({ moeDo: 'again', sub: sub[p.id] }, '*');
"""+s[j:]
X("if (d.t === 'ready') { ready = true; clearTimeout(timer); show(true); }","if (d.t === 'ready') { ready = true; clearTimeout(timer); load(''); }")
X("    var s = $('sub'); s.textContent = '';","    $('sc').hidden = true; $('keys').hidden = p.id === 'home' || (p.id === 'sheet' && view.sheet === 'before');\n    var s = $('sub'); s.textContent = '';")
s=re.sub(r'      <div class="wid" id="wid".*?</div>\n','      <div class="wid" id="wid" hidden></div>\n      <div class="keys" id="keys"><button id="re">شغّلها تاني</button><button id="sc">الاختصار <kbd dir="ltr">Ctrl Shift Space</kbd></button></div>\n',s,1,flags=re.S)
X("  width(420); fixSub()","  $('re').addEventListener('click', function () { show(true); });\n  $('sc').addEventListener('click', function () { if (ready) frame.contentWindow.postMessage({ moeDo: 'shortcut' }, '*'); });\n  fixSub()")
X("</style>",""".grid { grid-template-columns: 210px minmax(280px, 360px) minmax(0, 1fr); gap: 24px; }
.wid { display: none !important; }
.fr { height: 620px; min-height: 0; }
.keys { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-top: 10px; color: var(--dim); font-size: 13.5px; }
.keys button { min-height: 40px; padding: 0 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel); color: var(--text); font-size: 14px; font-weight: 600; }
.keys[hidden], .keys button[hidden] { display: none; }
.keys kbd { margin-inline-start: 6px; font: 500 12px/1 "Alex", sans-serif; color: var(--dim); }
@media (max-width: 1080px) { .grid { grid-template-columns: minmax(250px, 320px) minmax(0, 1fr); } }
@media (max-width: 760px) { .fr { height: 460px; } }
</style>""")
s=s.replace('/*AR*/',b('alexandria-arabic-wght-normal.woff2')).replace('/*LA*/',b('alexandria-latin-wght-normal.woff2'))
s=s.replace('/*PANEL*/',json.dumps(open('quick.html',encoding='utf8').read(),ensure_ascii=False).replace('<','\\u003c'),1)
h=s.index('<div class="wrap"')
s='<!DOCTYPE html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+s[:h]+'</head><body>'+s[h:]+'</body></html>'
open('index.html','w',encoding='utf8').write(s);print(len(s)/1e6)
