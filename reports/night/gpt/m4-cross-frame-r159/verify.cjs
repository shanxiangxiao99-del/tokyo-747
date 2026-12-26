const fs=require('fs'),assert=require('assert/strict'),T=require(process.cwd()+'/game/three.min.js'),s=fs.readFileSync('game/three.min.js','utf8')
const make=Function('return '+s.slice(s.indexOf('function _r(t,e){const n=e.isWebGL2'),s.indexOf('class vr extends',s.indexOf('bufferSubData'))))()
const n=28000
// Run from repo root. Node 24.24.0. No GPU; r159 upload adapter with a CPU mirror.
assert.equal(T.REVISION,'159')
function trial(web2,size,mode){
 let mirror,calls=0,bytes=0,mismatch=0,checks=0,seed=42,max=0
 const a=new T.InstancedBufferAttribute(new Float32Array(n*size),size)
 const api=make({createBuffer:()=>({}),bindBuffer(){},bufferData(t,src){mirror=src.slice()},bufferSubData(t,offset,src,i=0,len=src.length){calls++;bytes+=len*4;mirror.set(src.subarray(i,i+len),offset/4)}},{isWebGL2:web2})
 api.update(a,1)
 for(let f=0;f<240;f++){
  let r=mode==='discard'?[]:a.updateRanges.map(x=>[x.start,x.start+x.count])
  const old=a._updateRange
  if(old.count>0)r.push([old.offset,old.offset+old.count])
  for(let j=0;j<(f<2?1:1+f%64);j++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   const p=(f<2?f:f%3?seed%n:seed%100)*size
   a.array.fill(f+1,p,p+size);r.push([p,p+size])
  }
  if(f%19===8){a.array[0]=-f;old.offset=0;old.count=size;r.push([0,size])}
  old.count=-1;a.clearUpdateRanges()
  r.sort((a,b)=>a[0]-b[0])
  const merged=[]
  for(const x of r){let last=merged.at(-1);if(last&&x[0]<=last[1])last[1]=Math.max(last[1],x[1]);else merged.push(x)}
  if(mode==='cap'&&merged.length>8){
   const gaps=merged.slice(1).map((x,i)=>[x[0]-merged[i][1],i]).sort((a,b)=>b[0]-a[0])
   const keep=new Set(gaps.slice(0,7).map(x=>x[1]))
   let start=merged[0][0]
   merged.forEach((x,i)=>{if(keep.has(i)||i===merged.length-1){a.addUpdateRange(start,x[1]-start);start=merged[i+1]?.[0]}})
  }else for(const [l,h] of merged)a.addUpdateRange(l,h-l)
  a.needsUpdate=true
  if(f%4!==3)continue
  let c=calls;api.update(a,1);max=Math.max(max,calls-c);checks++
  if(!Buffer.from(mirror.buffer).equals(Buffer.from(a.array.buffer)))mismatch++
  api.update(a,1);assert.equal(a.updateRanges.length,0)
 }
 if(mode==='discard')assert(mismatch>0);else assert.equal(mismatch,0)
 if(mode==='cap')assert(max<=8)
 return {checks,mismatch,calls,bytes,max}
}
for(const mode of ['discard','union','cap'])for(const size of [1,4]){
 const result=trial(true,size,mode);assert.deepEqual(result,trial(false,size,mode));console.log(JSON.stringify({mode,size,...result}))
}
/* M4 auxiliary. 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d. Run node reports/night/gpt/m4-cross-frame-r159/verify.cjs from repository root. Synthetic only. Three skipped updates per upload. Discard is deliberately incorrect. Cap of eight retains correctness but greatly amplifies bytes. No game, timing, WebGL driver or FPS verification. Raw stdout:
{"mode":"discard","size":1,"checks":60,"mismatch":60,"calls":1672,"bytes":7408,"max":64}
{"mode":"discard","size":4,"checks":60,"mismatch":60,"calls":1672,"bytes":29632,"max":64}
{"mode":"union","size":1,"checks":60,"mismatch":0,"calls":6011,"bytes":27348,"max":209}
{"mode":"union","size":4,"checks":60,"mismatch":0,"calls":6011,"bytes":109392,"max":209}
{"mode":"cap","size":1,"checks":60,"mismatch":0,"calls":480,"bytes":4142480,"max":8}
{"mode":"cap","size":4,"checks":60,"mismatch":0,"calls":480,"bytes":16569920,"max":8}
*/
