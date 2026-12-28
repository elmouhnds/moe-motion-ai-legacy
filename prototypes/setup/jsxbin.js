const fs=require('fs');const out=[];const say=(...a)=>{out.push(a.join(' '));fs.writeFileSync('jb/log.txt',out.join('\n'))};
try{const e=require('./esd/esdcorelibinterface.node');
say('init',JSON.stringify(e.esdInitialize('jsxbin',process.pid)));
const jobs=JSON.parse(fs.readFileSync('jb/jobs.json','utf8'));
for(const [a,b] of jobs){const s=fs.readFileSync(a,'utf8').replace(/^\uFEFF/,'');const r=e.esdCompileToJSXBin(s,a,'.');const d=r.data||r.output||'';say(a,r.status,s.length,d.length);if(r.status===0)fs.writeFileSync(b,d);else say(JSON.stringify(e.esdGetLastError()))}
}catch(x){say('ERR',x.stack)}
process.exit(0)
