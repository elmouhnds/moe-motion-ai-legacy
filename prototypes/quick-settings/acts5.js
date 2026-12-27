function tap(q,then){var e=document.querySelector(q);if(!e)return;var r=e.getBoundingClientRect(),X=innerWidth/2,Y=innerHeight/2,to=[r.left+r.width/2-X,r.top+r.height/2-Y];hand(LAST,to,520,{end:function(){LAST=to;cur.className='on dn';at(110,function(){cur.className='on';e.click();if(then)at(650,then)})}})}
var LAST=[0,40];
function bye(){at(500,function(){cur.className=''})}
var ACT={
 gear:function(){setPie({qmode:'ae'});open();LAST=[0,40];at(900,function(){if(window.__Q.on)tap('.pie-set',bye)})},
 sheet:function(){setPie({qmode:'ae'});open();LAST=[0,40];if(!window.__Q.on)return;at(500,function(){app0.quickSheet=true;HOLD=true;require('/extension/app/ui/pie.js').close();HOLD=false;var T=require('/extension/app/ui/quickSettings.js');T.open(app0,opts.sub||'look');if((opts.sub||'look')==='look')at(900,function(){tap('[data-key="qs-l-light"]',function(){tap('[data-key="qs-a-mint"]',function(){tap('[data-key="qs-back"]',bye)})})})})},
 home:function(){}
};
