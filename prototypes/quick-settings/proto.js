/* prototype only: what the six ideas need around pie.js. The comp is a sample drawn here; nothing is written to After Effects. */
window.QZ=(function(){
 var Z=window.__Q||{},app,V=document.getElementById('vw'),T=document.getElementById('tl');
 var AMT={'Gaussian Blur':['Blurriness',20,0,300,'',1],'Fast Box Blur':['Blur Radius',20,0,300,'',1],'Directional Blur':['Blur Length',30,0,300,'',1],'Glow':['Glow Radius',10,0,300,'',1],'Drop Shadow':['Distance',5,0,200,'',1],'Mosaic':['Blocks',10,2,200,'',1],
  'Scale':['Scale',100,0,400,'%',2],'Opacity':['Opacity',100,0,100,'%',1],'Rotation':['Rotation',0,-360,360,'\u00b0',1],'Easy Ease':['Influence',33,1,100,'%',1]};
 var TR=[['Scale','scale','maximize','\u062d\u062c\u0645'],['Opacity','opacity','eye','\u0634\u0641\u0627\u0641\u064a\u0647'],['Rotation','rotate rotation','rotate','\u062f\u0648\u0631\u0627\u0646']];
 var IT=[['Title','LAUNCH DAY','#7a4f9c'],['Card 1','','#b0743a'],['Card 2','','#3f7f8c'],['Card 3','','#8c3f4c']],st={},hist=[],SEQ={};
 IT.forEach(function(x){st[x[0]]={}});
 var sel=[1];
 function draw(){
  V.textContent='';T.textContent='';
  IT.forEach(function(x,i){var s=st[x[0]],e=document.createElement('div');e.className='vi v'+i+(sel.indexOf(i)>=0?' s':'')+(s.ease!==undefined?' mv':'');e.textContent=x[1];e.dataset.i=i;
   var f=[];if(s['Gaussian Blur'])f.push('blur('+Math.min(24,s['Gaussian Blur']/6)+'px)');if(s.Glow)f.push('drop-shadow(0 0 '+Math.min(26,4+s.Glow/3)+'px #ffd9a8)');if(s['Drop Shadow'])f.push('drop-shadow(0 '+Math.min(20,s['Drop Shadow']/2)+'px 5px #0009)');
   e.style.filter=f.join(' ');if(s.Opacity!==undefined)e.style.opacity=s.Opacity/100;if(s.Fill){e.style.setProperty('--f',s.Fill);}
   var t='';if(s.Rotation)t+=' rotate('+s.Rotation+'deg)';if(s.Scale!==undefined)t+=' scale('+Math.min(2,s.Scale/100)+')';if(s.ease===undefined)e.style.transform=t;
   if(s.ease!==undefined){var k=s.ease/100;e.style.animationTimingFunction='cubic-bezier('+k+',0,'+(1-k)+',1)';}
   V.appendChild(e);
   var r=document.createElement('div');r.className='r'+(sel.indexOf(i)>=0?' s':'');var n=document.createElement('span');n.textContent=(i+1)+'  '+x[0];var fx=Object.keys(s).map(function(k){return k==='ease'?'Easy Ease '+s[k]+'%':k==='Fill'?'Fill '+s[k]:AMT[k]?k+' '+s[k]+AMT[k][4]:k});var m=document.createElement('em');m.textContent=fx.join('  \u00b7  ');var b=document.createElement('b');b.style.background=x[2];b.style.marginLeft=(i*5)+'%';b.style.marginRight=(i*7%16)+'%';if(i){b.innerHTML='<i></i><i></i>'}b.appendChild(m);r.dataset.i=i;r.appendChild(n);r.appendChild(b);T.appendChild(r);});}
 function select(l){sel=l;var c=window.app.project.activeItem;for(var q=1;q<=c.numLayers;q++)c.layer(q).selected=l.indexOf(q-1)>=0;draw();return app.refreshContext(true)}
 function put(name,v){sel.forEach(function(i){var s=st[IT[i][0]];if(name==='Easy Ease')s.ease=v===undefined?33:v;else if(AMT[name]||name==='Fill')s[name]=v===undefined?(name==='Fill'?'#ff0000':name==='Gaussian Blur'?0:AMT[name][1]):v;});draw();}
 function did(name,v){put(name,v);hist.push({name:name,v:v});if(hist.length>1){var a=hist[hist.length-2].name;SEQ[a]=SEQ[a]||{};SEQ[a][name]=SEQ[a][name]||{n:0};SEQ[a][name].n++;SEQ[a][name].v=v;}}
 function label(name,v){return name+(v===undefined?'':' '+v+((AMT[name]||[])[4]||''))}
 function on(){return 'on '+(sel.length===1?IT[sel[0]][0]:sel.length+' layers')}
 function run(name,v,o){o=o||{};app.quickPicked={name:o.title||label(name,v),on:o.on||on(),undo:true};setTimeout(function(){did(name,v);app.toast('ok',2500,'ok')},o.wait||70)}
 function digits(s){return s.replace(/[\u0660-\u0669]/g,function(d){return d.charCodeAt(0)-0x660}).replace(/\u066a/g,'%')}
 /* "blur 40", "opacity 50%", "fill #ff5a3c": the words find the thing, the number sets its main value */
 function numbers(q,find){q=digits(q.trim());var c=/^(.*\S)\s+#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(q);
  if(c)return find(c[1]).filter(function(x){return x.name==='Fill'}).map(function(x){return item(x,'#'+c[2],'Color')});
  var m=/^(.*?[^\s\d.\-+])\s*([+-]?\d+(?:\.\d+)?)\s*(%|px|\u00b0)?$/.exec(q);if(!m)return null;
  var w=m[1].toLowerCase().trim(),n=Number(m[2]),out=TR.filter(function(t){return t[1].split(' ').some(function(k){return k.indexOf(w)===0})||t[3]===w.replace(/\u0629$/,'\u0647')}).map(function(t){return item({name:t[0],kind:'ae-effect',matchName:'transform',icon:t[2],hit:[]},n)});
  return out.concat(find(m[1]).filter(function(x){return AMT[x.name]&&x.kind==='ae-effect'}).slice(0,5).map(function(x){return item(x,n)}));}
 function item(x,v,p){var A=AMT[x.name];if(A)v=Math.max(A[2],Math.min(A[3],v));return Object.assign({},x,{amount:v,label:label(x.name,v),tag:p||A[0],run:function(){run(x.name,v)}})}
 function next(){var l=hist[hist.length-1],s=l&&SEQ[l.name];if(!s)return null;var b=null;Object.keys(s).forEach(function(k){if(s[k].n>1&&(!b||s[k].n>b.n))b={name:k,v:s[k].v,n:s[k].n}});return b}
 var saved=false;
 function chain(){var h=hist.slice(-3);return h.length>1?h:null}
 function runChain(h){app.quickPicked={name:h.length+' steps',on:on(),undo:false};var i=0,t=h.map(function(x){return x.name}).join(' + ');(function step(){window.dispatchEvent(new CustomEvent('qz-step',{detail:[i,h.length,h[Math.min(i,h.length-1)].name]}));if(i===h.length){app.quickPicked={name:h.length+' steps',on:on(),undo:false,note:'Ctrl Z \u00d7'+h.length};app.toast('ok',2500,'ok');return}put(h[i].name,h[i].v);i++;setTimeout(step,260)})()}
 /* ---- one shape that changes, instead of a window that swaps pictures ---- */
 var ghost=null,lastR=null,E='cubic-bezier(.22,1,.36,1)';
 function rectOf(k,h){var x=innerWidth/2,y=innerHeight/2;return k==='disc'?[x-157,y-157,314,314,157]:k==='seed'?[x-24,y-24,48,48,24]:k==='wait'?[x-32,y-32,64,64,32]:[x-157,y-150,314,42+(h||262),14]}
 function morph(to,done,ms){if(!Z.morph)return;ms=ms||230;var from=lastR||rectOf('seed');if(ghost)ghost.remove();ghost=document.createElement('div');ghost.className='qz-g';document.body.appendChild(ghost);
  var css=function(r){return {left:r[0]+'px',top:r[1]+'px',width:r[2]+'px',height:r[3]+'px',borderRadius:r[4]+'px'}};Object.assign(ghost.style,css(to));var a=ghost.animate([css(from),css(to)],{duration:ms,easing:E}),g=ghost;lastR=to;a.onfinish=function(){if(done&&g===ghost)done()};return g}
 function fit(h){if(!ghost||ghost.classList.contains('spin'))return;var r=ghost.getBoundingClientRect();lastR=[r.left,r.top,r.width,r.height,14];morph(rectOf('search',h),function(){drop();var p=document.querySelector('.qz-mo');if(p)p.classList.remove('qz-mo')},150)}
 function drop(){if(ghost){ghost.remove();ghost=null}}
 function hideFor(el,ms){el.animate([{opacity:0},{opacity:0,offset:.2},{opacity:1}],{duration:ms})}
 if(Z.morph)new MutationObserver(function(){var d=document.querySelector('.qk-done');if(!d||d.dataset.m)return;d.dataset.m=1;var r=d.getBoundingClientRect();if(ghost)ghost.classList.remove('spin');var g=morph([r.left,r.top,r.width,r.height,r.height/2],drop,260);hideFor(d,260);d.style.zIndex=3;}).observe(document.body,{childList:true,subtree:true});
 function clear(){for(var k in st)st[k]={};hist.length=0;for(var a in SEQ)delete SEQ[a];saved=false;sel=[1];drop();draw()}
 return {clear:clear,Z:Z,AMT:AMT,init:function(a){app=a;draw()},draw:draw,select:select,sel:function(){return sel},put:put,did:did,run:run,label:label,numbers:numbers,next:next,hist:hist,SEQ:SEQ,chain:chain,runChain:runChain,IT:IT,on:on,
  save:function(){saved=true},saved:function(){return saved},morph:morph,fit:fit,rectOf:rectOf,drop:drop,hideFor:hideFor,reset:function(){lastR=null},ghost:function(){return ghost}};
}());
