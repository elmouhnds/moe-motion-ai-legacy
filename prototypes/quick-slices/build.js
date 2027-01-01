const fs=require('fs');const [,,dir,out]=process.argv;const {TMP}=require(dir+'/tools/win-check/page-ae');let t=fs.readFileSync(TMP+'/quick.html','utf8');
const a='new URLSearchParams(location.hash.slice(1))';if(t.split(a).length!==2)throw Error('hash');t=t.replace(a,()=>`new URLSearchParams('v=1')`);
const end=t.lastIndexOf('</body>');t=t.slice(0,end)+`<style>html.quick,body.quick,.app-quick{background:transparent!important;color-scheme:dark}</style><script>
(function(){var was=null,base=null,sel='layer';
function L(n,type,o){return Object.assign({id:n,index:n,name:'Layer '+n,type:type,parentIndex:null,parentId:null,matteId:null,startTime:0,inPoint:0,outPoint:8,stretch:100,locked:false,enabled:true,threeD:false,selectionOrder:n-1,width:400,height:200,effects:[],text:null},o||{})}
var S={none:[],layer:[L(1,'solid')],layers:[L(1,'solid'),L(2,'solid')],text:[L(1,'text',{text:'MOE'})],shapes:[L(1,'shape')],audio:[L(1,'av',{sound:true})],keys:[L(1,'solid')]};
function ctx(c){var o=JSON.parse(JSON.stringify(c));o.layers=S[sel];o.properties=sel==='keys'?[{name:'Position',matchName:'ADBE Position',layerId:1,selectedKeys:[1,2],numKeys:2}]:[];return o}
var k=setInterval(function(){var MOE=window.$&&(window.MOEPQ||$.global.MOE);if(!window.__app||!MOE||!MOE.ops||!MOE.ops['context.get'])return;
if(was===null){was=false;var op=MOE.ops['context.get'],r=op.run;op.run=function(a){return ctx(r.call(op,a))};var st=__app.state,set=st.set;st.set=function(x){return set.call(st,function(o){var n=typeof x==='function'?x(o):x;return n&&n.ctx?Object.assign({},n,{ctx:ctx(n.ctx)}):n})};parent.postMessage({ready:1},'*')}
var o=!!document.querySelector('.pie-ov:not(.gone) .pie-disc,.qs,.pro-pick');if(o!==was){was=o;parent.postMessage({open:o},'*')}},120);
addEventListener('message',function(e){var d=e.data||{};if(!window.__app||!d.sel)return;sel=d.sel;var c=__app.state.get().ctx;if(c)__app.state.set({ctx:ctx(c),toast:null});
if(d.set){__app.showQuick({still:true});__req('/app/ui/quickSettings.js').open(__app,'slices')}else{var Q=__req('/app/ui/quickSettings.js');if(Q.isOpen())Q.drop(__app);__app.showQuick({still:true})}})})();
</script></body></html>`;fs.writeFileSync(out,t);console.log(t.length);
