const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
const before=cp.execFileSync('git',['-C',DOT,'show','b9e0aaeaa48e2f8304c7f12fd485bac99d3fae9c:game/surfaces.js'],{encoding:'utf8'});
const after=fs.readFileSync(path.join(DOT,'game/surfaces.js'),'utf8'),base=fs.readFileSync(path.join(BASE,'game/surfaces.js'),'utf8');
function source(s,kind){return kind==='packed'?s.slice(s.indexOf('  const texture ='),s.indexOf('  const metal =')):s.slice(s.indexOf('  const mats = async'),s.indexOf('  Surfaces.mat ='));}
function fixture(){
 const pending=[],stats={created:0,draws:0,reads:0,backingBytes:0,released:0,disposed:0};
 const G={level:2,u:{tMat:{value:{dispose(){stats.disposed++}}}}};
 class Image{constructor(){this.naturalWidth=this.naturalHeight=1024;}decode(){return new Promise((resolve,reject)=>pending.push({image:this,resolve,reject}));}}
 const document={createElement(){stats.created++;let w=0,h=0,bytes=0;const resize=()=>{const n=w*h*4;if(bytes&&!n)stats.released++;stats.backingBytes+=n-bytes;bytes=n;};return {set width(v){w=v;resize()},set height(v){h=v;resize()},get width(){return w},get height(){return h},getContext:()=>({drawImage(){assert.equal(bytes,4194304);stats.draws++},getImageData(){assert.equal(bytes,4194304);stats.reads++;return {data:new Uint8ClampedArray(bytes)}}})};}};
 const THREE={DataTexture:class{constructor(data,n,m){this.image={data,width:n,height:m}}},DataArrayTexture:class{constructor(data,n,m,l){this.image={data,width:n,height:m,depth:l}}}};
 return {G,Image,document,THREE,pending,stats};
}
async function run(src,kind,fail){
 const f=fixture(),fn=new Function('size','ms','MATS','G','THREE','Image','document',source(src,kind)+'\nreturn '+kind+';')(1024,1024,8,f.G,f.THREE,f.Image,f.document);
 let error=null,success=false;
 const promise=(kind==='packed'?fn('asphalt_02',false):fn()).then(()=>{success=true},e=>{error=e.message});
 const n=kind==='packed'?3:16;assert.equal(f.pending.length,n);
 // Deterministic delivery: earlier images have completed when layer fails,
 // while the remaining decodes finish only after the failure was returned.
 for(let i=0;i<fail;i++){f.pending[i].resolve();await Promise.resolve();}
 f.pending[fail].reject(Error('decode failure'));await promise;
 assert.equal(error,'decode failure');assert.equal(success,false);
 const atFailure={...f.stats};
 for(let i=fail+1;i<n;i++){f.pending[i].resolve();await Promise.resolve();}
 await Promise.resolve();
 return {atFailure,after:{...f.stats},error};
}
(async()=>{const results=[];for(const kind of ['packed','mats'])for(const fail of (kind==='packed'?[0,1,2]:[0,7,15])){
 const a=await run(before,kind,fail),b=await run(after,kind,fail),c=await run(base,kind,fail);
 assert.equal(a.error,b.error);assert.equal(c.error,b.error);assert.equal(b.after.disposed,0);
 assert.equal(b.atFailure.backingBytes,0);assert.equal(b.after.backingBytes,0);
 assert.equal(b.after.draws,b.atFailure.draws);assert.equal(b.after.reads,b.atFailure.reads);assert.equal(b.after.created,b.atFailure.created);
 assert.equal(b.after.draws,fail);assert.equal(a.after.draws,(kind==='packed'?3:16)-1);
 results.push({kind,fail,old:a,new:b});
}
console.log(JSON.stringify({results,fallbackErrorPreserved:true,noLateCanvasWork:true,pass:true}));})().catch(e=>{console.error(e);process.exitCode=1});
