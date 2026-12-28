'use strict';
// prototype: one plugin's staged extension -> a locked copy
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const esbuild=require('esbuild'),Ob=require('javascript-obfuscator');
const [,,SRC,OUT,LEVEL='string']=process.argv; const t0=Date.now();
fs.rmSync(OUT,{recursive:true,force:true}); fs.cpSync(SRC,OUT,{recursive:true}); fs.rmSync(OUT+'/trial.json',{force:true});
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
// 1 panel code: one file
const r=esbuild.buildSync({entryPoints:[SRC+'/app/main.js'],bundle:true,platform:'node',format:'cjs',target:['chrome99','node17'],minify:true,legalComments:'none',write:false,charset:'utf8',metafile:true});
let code=r.outputFiles[0].text; const inputs=Object.keys(r.metafile.inputs).length; const min=code.length;
if(LEVEL!=='min') code=Ob.obfuscate(code,{target:'node',compact:true,simplify:true,identifierNamesGenerator:'mangled',renameGlobals:false,selfDefending:false,stringArray:true,stringArrayThreshold:1,stringArrayEncoding:['base64'],stringArrayRotate:true,stringArrayShuffle:true,stringArrayWrappersCount:1,stringArrayCallsTransform:false,splitStrings:false,numbersToExpressions:false,controlFlowFlattening:false,deadCodeInjection:false,seed:7}).getObfuscatedCode();
for(const f of walk(OUT)) if(/\.js$/.test(f)&&!/lib\/CSInterface\.js$/.test(f)) fs.rmSync(f);
for(const f of walk(OUT)) if(/\.json$/.test(f)) fs.rmSync(f);
fs.mkdirSync(OUT+'/app',{recursive:true}); fs.writeFileSync(OUT+'/app/main.js',code);
// 2 host: one file
let idx=fs.readFileSync(SRC+'/host/index.jsx','utf8'); const m=idx.match(/var files = \[([\s\S]*?)\];/); const files=[...m[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);
const s=idx.indexOf('for (var i = 0; i < files.length'), e=idx.indexOf('G.'+'MOE',s+900); // loop end
let depth=0,j=idx.indexOf('{',s); for(let k=j;;k++){if(idx[k]==='{')depth++;if(idx[k]==='}'&&--depth===0){j=k+1;break;}}
const pre=files.map(f=>`try {\n${fs.readFileSync(SRC+'/host/'+f,'utf8')}\n} catch (eFile) { throw new Error('host/${f}: ' + (eFile.message || eFile)); }`).join('\n');
idx=idx.slice(0,idx.indexOf('var files = ['))+pre+idx.slice(j);
fs.rmSync(OUT+'/host',{recursive:true}); fs.mkdirSync(OUT+'/host'); fs.writeFileSync(OUT+'/host/index.jsx',idx);
// 3 css
for(const f of walk(OUT)) if(/\.css$/.test(f)) fs.writeFileSync(f,esbuild.transformSync(fs.readFileSync(f,'utf8'),{loader:'css',minify:true,target:'chrome99',legalComments:'none'}).code);
for(const d of ['app','core','features','app/ui']) { const p=OUT+'/'+d; if(fs.existsSync(p)) for(const x of walk(p)); }
const prune=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})) if(e.isDirectory()) prune(path.join(d,e.name)); if(!fs.readdirSync(d).length) fs.rmdirSync(d);}; prune(OUT);
const count=(d,x)=>walk(d).filter(f=>x.test(f)).length;
console.log(JSON.stringify({ms:Date.now()-t0,inputs,min,locked:code.length,jsBefore:count(SRC,/\.js$/),jsAfter:count(OUT,/\.js$/),jsxBefore:count(SRC,/\.jsx$/),jsxAfter:count(OUT,/\.jsx$/),hostChars:idx.length}));
