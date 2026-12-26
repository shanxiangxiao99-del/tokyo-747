'use strict';
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const cycleCount=12,parts=4,partBytes=2*1024*1024;
if(!global.gc)throw Error('run node --expose-gc');
const settle=async()=>{for(let t=0;t<3;t++){global.gc();await new Promise(r=>setImmediate(r));}return process.memoryUsage().arrayBuffers};
function build(c){
 const handles=[];
 for(let k=0;k<parts;k++){
  const data=new Float32Array(partBytes/4);
  for(let i=0;i<data.length;i+=1024)data[i]=c+k+1;
  handles.push({data,stamp:c});
 }
 return handles;
}
async function test(retain){
 const held=[],checkpoints=[];let active=[],loadedBytes=0,validated=0;
 const baseline=await settle(),t=performance.now();
 for(let c=0;c<cycleCount;c++){
   active=build(c);
   for(let k=0;k<parts;k++){assert.equal(active[k].data[0],c+k+1);assert.equal(active[k].stamp,c);loadedBytes+=active[k].data.byteLength;validated++}
   if(retain)held.push(...active);
   active.length=0;
   checkpoints.push({cycle:c+1,retainedHandles:held.length,arrayBufferBytes:await settle()});
 }
 const beforeClear=await settle();
 held.length=0;
 const afterClear=await settle();
 return {retain,baseline,loadedBytes,validated,checkpoints,beforeClear,afterClear,deltaRetained:beforeClear-baseline,deltaAfterClear:afterClear-baseline,elapsedMs:performance.now()-t};
}
(async()=>{
 const release=await test(false),control=await test(true);
 const retainedExpected=cycleCount*parts*partBytes;
 assert.equal(control.checkpoints.at(-1).retainedHandles,cycleCount*parts);
 assert.equal(release.checkpoints.at(-1).retainedHandles,0);
 assert.ok(control.deltaRetained>=retainedExpected,'positive retention control not observed');
 assert.ok(Math.abs(release.deltaRetained)<partBytes,'released case retained unexpectedly');
 assert.ok(Math.abs(control.deltaAfterClear)<partBytes,'cleared positive control retained unexpectedly');
 console.log(JSON.stringify({pass:true,platform:process.platform,node:process.version,cycleCount,parts,partBytes,retainedExpected,release,control,realGpuExecuted:false,gameModelsTested:false,explicitGC:true}));
})().catch(e=>{console.error(e);process.exitCode=1});