/* Isolated CPU-only feasibility test. Node worker_threads is a proxy,
   not browser Web Worker, GPU, real game load, or actual IndexedDB. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks'),{Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
const fields=['format','type','wrapS','wrapT','minFilter','magFilter','generateMipmaps'];
function build(root){
 const THREE=require(path.join(root,'game/three.min.js')),s=fs.readFileSync(path.join(root,'game/base.js'),'utf8'),hash=s.slice(s.indexOf('const hashI ='),s.indexOf('const RNG =')),noise=s.slice(s.indexOf('G.noise2 ='),s.indexOf('/* uniforms every world shader'));
 return new Function('G','THREE',hash+noise+'\nreturn G.noise2;')({},THREE);
}
function compute(fn){
 const t=performance.now(),tex=fn(),ms=performance.now()-t;
 const meta={width:tex.image.width,height:tex.image.height};for(const k of fields)meta[k]=tex[k];
 const data=tex.image.data;tex.dispose();return {buffer:data.buffer,meta,computeMs:ms};
}
if(!isMainThread){
 if(workerData.kind==='compute'){
  const t=performance.now(),fn=build(workerData.root),initMs=performance.now()-t,r=compute(fn);
  parentPort.postMessage({...r,initMs},[r.buffer]);
  parentPort.postMessage({detachedAfterTransfer:r.buffer.byteLength});
 }else{
  parentPort.on('message',mode=>{
   const buf=new Uint8Array(workerData.bytes).fill(37).buffer;
   if(mode==='transfer')parentPort.postMessage(buf,[buf]);else parentPort.postMessage(buf);
   parentPort.postMessage({senderBytes:buf.byteLength});
  });
 }
}else{
 const eq=(a,b)=>{assert.deepEqual(a.meta,b.meta);assert.ok(Buffer.from(a.buffer).equals(Buffer.from(b.buffer)))};
 const main=build(DOT),ref=compute(build(BASE)),current=compute(main);eq(ref,current);
 function coldWorker(){
  let start=performance.now(),w=new Worker(__filename,{workerData:{kind:'compute',root:DOT}}),result;
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{w.terminate();reject(Error('worker timeout'))},15000);
   w.on('message',v=>{
    if(v.buffer){result={...v,wallMs:performance.now()-start};}
    else {clearTimeout(timer);assert.equal(v.detachedAfterTransfer,0);w.terminate().then(()=>resolve(result),reject);}
   });w.on('error',e=>{clearTimeout(timer);w.terminate();reject(e)});
  });
 }
 function workload(){let x=2166136261;for(let i=0;i<48000000;i++)x=Math.imul((x^i),16777619);return x;}
 function direct(overlap){const t=performance.now(),r=compute(main),a=performance.now(),work=overlap?workload():null;return {...r,work,workMs:overlap?performance.now()-a:null,wallMs:performance.now()-t};}
 async function parallel(overlap){const t=performance.now(),p=coldWorker(),a=performance.now(),work=overlap?workload():null,workMs=overlap?performance.now()-a:null,r=await p;return {...r,work,workMs,totalWallMs:performance.now()-t};}
 async function transferExperiment(bytes){
  const w=new Worker(__filename,{workerData:{kind:'echo',bytes}}),expected=Buffer.alloc(bytes,37);
  await new Promise((r,j)=>{w.once('online',r);w.once('error',j)});
  async function one(mode){const t=performance.now();return await new Promise((r,j)=>{
   let result;const timer=setTimeout(()=>{w.terminate();j(Error('copy test timeout'))},15000);
   function listener(v){if(v instanceof ArrayBuffer){assert.ok(Buffer.from(v).equals(expected));result={mode,wallMs:performance.now()-t};}
   else{w.off('message',listener);clearTimeout(timer);assert.equal(v.senderBytes,mode==='transfer'?0:bytes);r({...result,senderBytes:v.senderBytes});}}
   w.on('message',listener);w.postMessage(mode);
  });}
  try{await one('copy');await one('transfer');const rows=[];for(let i=0;i<6;i++){if(i%2){rows.push(await one('transfer'),await one('copy'))}else rows.push(await one('copy'),await one('transfer'));}return rows;}finally{await w.terminate()}
 }
 (async()=>{
  const rows=[];for(const overlap of [false,true])for(let i=0;i<5;i++){
   let a,b;if(i%2){b=await parallel(overlap);a=direct(overlap)}else{a=direct(overlap);b=await parallel(overlap)}
   eq(current,a);eq(current,b);assert.equal(a.work,b.work);
   rows.push({overlap,direct:{computeMs:a.computeMs,workMs:a.workMs,wallMs:a.wallMs},worker:{computeMs:b.computeMs,initMs:b.initMs,workMs:b.workMs,resultArrivalMs:b.wallMs,totalWallMs:b.totalWallMs}});
  }
  const transfer=await transferExperiment(current.buffer.byteLength);
  console.log(JSON.stringify({engine:'Node worker_threads',bytes:current.buffer.byteLength,words:current.buffer.byteLength/2,baselineBytewiseEqual:true,meta:current.meta,pairs:rows,bufferCopyTransfer:transfer,workerDetached:true,browserWebWorkerChecked:false,actualIndexedDBChecked:false,pass:true}));
 })().catch(e=>{console.error(e);process.exitCode=1});
}
