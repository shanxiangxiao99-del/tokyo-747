'use strict';
// CPU-only independent ordinary binary resource fixture.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {performance}=require('node:perf_hooks');
const count=24, size=1024*1024;
const blobs=Array.from({length:count},(_,i)=>new Blob([Buffer.alloc(size,(i*29+7)&255)]));
const expected=blobs.map((_,i)=>createHash('sha256').update(Buffer.alloc(size,(i*29+7)&255)).digest('hex'));
async function run(batchSize,failAt=-1){
 let published=[],peak=0,maxActive=0,active=0,held=0,read=0,failed=false;
 const t=performance.now();
 try{
  for(let start=0;start<count;start+=batchSize){
   const results=await Promise.all(Array.from({length:Math.min(batchSize,count-start)},async(_,j)=>{
     const i=start+j;
     active++;maxActive=Math.max(maxActive,active);
     try{
       const blob=i===failAt?blobs[i].slice(0,size-1):blobs[i];
       const data=await blob.arrayBuffer();read++;
       held+=data.byteLength;peak=Math.max(peak,held);
       return{i,data};
     }finally{active--}
   }));
   try{
     for(const {i,data} of results){
       if(data.byteLength!==size)throw Error('bad-length');
       published[i]=createHash('sha256').update(new Uint8Array(data)).digest('hex');
     }
   }finally{
     for(const r of results){held-=r.data.byteLength;r.data=null}
   }
  }
 }catch(e){if(e.message!=='bad-length')throw e;failed=true;published=[]}
 return {batchSize,failed,peakDecodedBytes:peak,maxActive,read,published:published.length,hashes:published,heldAfter:held,activeAfter:active,wallMs:performance.now()-t};
}
(async()=>{
 const runs=[];
 for(const cap of [24,6,1]){
   const a=await run(cap);
   assert.deepEqual(a.hashes,expected);assert.equal(a.heldAfter,0);assert.equal(a.activeAfter,0);
   assert.equal(a.peakDecodedBytes,cap*size);
   const b=await run(cap,11);
   assert.equal(b.failed,true);assert.equal(b.published,0);assert.equal(b.heldAfter,0);assert.equal(b.activeAfter,0);
   const c=await run(cap);
   assert.deepEqual(c.hashes,expected);assert.equal(c.heldAfter,0);
   delete a.hashes;delete b.hashes;delete c.hashes;runs.push({normal:a,truncated:b,retry:c});
 }
 const fingerprint=createHash('sha256').update(expected.join('')).digest('hex');
 console.log(JSON.stringify({pass:true,node:process.version,platform:process.platform,ordinaryResources:count,bytesPerResource:size,contentFingerprint:fingerprint,runs,realGpuExecuted:false,gameAssetsTested:false}));
})().catch(e=>{console.error(e);process.exitCode=1});