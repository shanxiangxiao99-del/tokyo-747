/* M4 auxiliary | main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d | Node 24.24.0
Run node reports/night/gpt/m4-upload-layout/verify.cjs from repo root.
Mock calls, not GPU time. No game modification. Compare against precise partial ranges,
not current full-prefix game uploads. Infeasible 8-call target counted by miss8.
Mixed layout trace: one timestamp and 31 paired transform writes per step.
[8,1] pairs iP and iQ; iT independent. Pairing is only byte-neutral for co-dirty slots.
No real traces, adapter binding/driver cost, visual or FPS verification. Reference only.
*/
const fs=require('fs'),assert=require('assert/strict'),T=require(process.cwd()+'/game/three.min.js'),s=fs.readFileSync('game/three.min.js','utf8')
const make=Function('return '+s.slice(s.indexOf('function _r(t,e){const n=e.isWebGL2'),s.indexOf('class vr extends',s.indexOf('bufferSubData'))))()
const n=28000
// Run from repo root. Node 24.24.0. No GPU; r159 upload adapter with a CPU mirror.
assert.equal(T.REVISION,'159')
// Reference planner only. Each removed boundary costs the full gap and saves one call.
// Keep precise dirty intervals until just before consuming the buffer. A call target
// is soft: report infeasible rather than drop writes or exceed the byte ceiling.
function plan(rows,extra,target=1){
 const gaps=rows.slice(1).map(([start],i)=>[start-rows[i][1],i]).sort((a,b)=>a[0]-b[0])
 const join=new Uint8Array(rows.length)
 let calls=rows.length
 for(const [cost,i] of gaps){
   if(calls<=target||cost>extra)break
   extra-=cost;join[i]=1;calls--
 }
 const out=[]
 for(let i=0;i<rows.length;i++){
   const start=rows[i][0]
   while(join[i])i++
   out.push([start,rows[i][1]])
 }
 return out
}
const len=r=>r.reduce((s,[a,b])=>s+b-a,0)
// Independent exhaustive oracle over every partition of each nonempty dirty mask.
let proofs=0
for(let mask=1;mask<4096;mask++){
 const rows=[]
 for(let i=0;i<12;i++)if(mask>>i&1){
  if(rows.at(-1)?.[1]===i)rows.at(-1)[1]++
  else rows.push([i,i+1])
 }
 const best=Array(rows.length+1).fill(Infinity)
 for(let cuts=0;cuts<2**(rows.length-1);cuts++){
   let cost=0,calls=0,start=rows[0][0]
   for(let i=0;i<rows.length;i++)if(i===rows.length-1||cuts>>i&1){
    cost+=rows[i][1]-start;calls++;start=rows[i+1]?.[0]
   }
   best[calls]=Math.min(cost,best[calls])
 }
 for(let b=0;b<=12;b++){
   const test=plan(rows,b)
   assert.equal(test.length,best.findIndex(v=>v<=len(rows)+b))
   assert.equal(len(test),best[test.length])
   proofs++
 }
}
console.log({proofs})
function trial(web2,size,ratio,pattern){
 let mirror,calls=0,bytes=0,checks=0,seed=42,max=0,miss8=0,exact=0
 const a=new T.InstancedBufferAttribute(new Float32Array(n*size),size)
 const api=make({createBuffer:()=>({}),bindBuffer(){},bufferData(t,src){mirror=src.slice()},bufferSubData(t,offset,src,i=0,len=src.length){calls++;bytes+=len*4;mirror.set(src.subarray(i,i+len),offset/4)}},{isWebGL2:web2})
 api.update(a,1)
 let r=[]
 for(let f=0;f<240;f++){
  for(let j=0;j<(f<2?1:1+f%64);j++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   const p=(f<2?f:pattern==='mixed'?(f%3?seed%n:seed%100):pattern==='cluster'?seed%160:seed%n)*size
   a.array.fill(f+1,p,p+size);r.push([p,p+size])
  }
  if(f%19===8){a.array[0]=-f;r.push([0,size])}
  if(f%4!==3)continue
  r.sort((a,b)=>a[0]-b[0])
  const merged=[]
  for(const x of r){let last=merged.at(-1);if(last&&x[0]<=last[1])last[1]=Math.max(last[1],x[1]);else merged.push(x)}
  const base=len(merged),budget=Math.floor(base*ratio)
  const result=plan(merged,budget)
  exact+=4*base
  if(result.length>8)miss8++
  for(const [l,h] of result)a.addUpdateRange(l,h-l)
  a.needsUpdate=true
  const c=calls,b=bytes;api.update(a,1);max=Math.max(max,calls-c);checks++
  assert.equal(calls-c,result.length)
  assert.equal(bytes-b,4*len(result))
  assert(bytes-b<=4*(base+budget))
  assert(Buffer.from(mirror.buffer).equals(Buffer.from(a.array.buffer)))
  const after=calls;api.update(a,1);assert.equal(calls,after)
  assert.equal(a.updateRanges.length,0);r=[]
 }
 return {checks,calls,bytes,max,miss8,exact}
}
for(const pattern of ['mixed','cluster','random'])for(const ratio of [0,.25,1])for(const size of [1,4]){
 const result=trial(true,size,ratio,pattern)
 assert.deepEqual(result,trial(false,size,ratio,pattern))
 console.log(JSON.stringify({pattern,ratio,size,...result}))
}
{
// Separate P,Q,T versus PQ+T versus PQT. CPU mirrors, r159 adapter, no GPU.
function trial(web2,layout,kind){
 const mirror=new Map(),src=new Uint32Array(n*9)
 let bound,calls=0,bytes=0,seed=37,checks=0
 const api=make({createBuffer:()=>({}),bindBuffer(t,b){bound=b},
 bufferData(t,s){mirror.set(bound,new Uint32Array(s.buffer.slice(0)))},
 bufferSubData(t,o,s,i=0,m=s.length){calls++;bytes+=4*m;mirror.get(bound).set(new Uint32Array(s.buffer,s.byteOffset+i*4,m),o/4)}},{isWebGL2:web2})
 let offset=0
 const groups=layout.map(k=>{
 const a=new T.InstancedInterleavedBuffer(new Float32Array(n*k),k)
 const attrs=[]
 for(let i=0;i<k;i+=4)attrs.push(new T.InterleavedBufferAttribute(a,Math.min(4,k-i),i))
 for(const x of attrs)api.update(x,1)
 const start=offset;offset+=k
 return {a,k,start,attrs,dirty:new Set(),view:new Uint32Array(a.array.buffer)}
 })
 function write(p,l,h){
 for(let j=l;j<h;j++)src[p*9+j]=(Math.imul(seed+j,0x9e3779b1)^p)>>>0
 for(const {k,start,dirty} of groups)if(l<start+k&&h>start)dirty.add(p)
 }
 for(let f=0;f<240;f++){
 for(let j=0;j<32;j++){
 seed=(Math.imul(1664525,seed)+1013904223)>>>0
 const p=seed%n
 if(kind==='time'||(kind==='mixed'&&j===0))write(p,8,9)
 else write(p,0,kind==='all'?9:8)
 }
 if(f%4!==3)continue
 for(const {a,k,start,attrs,dirty,view} of groups){
 let lo=-1,last=-1
 for(const p of [...dirty].sort((x,y)=>x-y)){
 for(let v=0;v<k;v++)view[p*k+v]=src[p*9+start+v]
 if(lo<0||p!==last+1){if(lo>=0)a.addUpdateRange(lo*k,(last-lo+1)*k);lo=p}
 last=p
 }
 if(lo>=0){a.addUpdateRange(lo*k,(last-lo+1)*k);a.needsUpdate=true}
 for(const x of attrs)api.update(x,1)
 const image=mirror.get(api.get(attrs[0]).buffer)
 for(let i=0;i<n;i++)for(let j=0;j<k;j++)if(image[i*k+j]!==src[i*9+start+j])throw Error('stale or misrouted word')
 dirty.clear()
 }
 checks++
 }
 return {checks,calls,bytes}
}
for(const kind of ['all','motion','mixed','time'])for(const layout of [[4,4,1],[8,1],[9]]){
 const result=trial(true,layout,kind);assert.deepEqual(result,trial(false,layout,kind))
 console.log(JSON.stringify({kind,layout,...result}))
}
}
/* raw stdout
{ proofs: 53235 }
{"pattern":"mixed","ratio":0,"size":1,"checks":60,"calls":6011,"bytes":27348,"max":209,"miss8":59,"exact":27348}
{"pattern":"mixed","ratio":0,"size":4,"checks":60,"calls":6011,"bytes":109392,"max":209,"miss8":59,"exact":109392}
{"pattern":"mixed","ratio":0.25,"size":1,"checks":60,"calls":5171,"bytes":33644,"max":181,"miss8":59,"exact":27348}
{"pattern":"mixed","ratio":0.25,"size":4,"checks":60,"calls":5171,"bytes":134576,"max":181,"miss8":59,"exact":109392}
{"pattern":"mixed","ratio":1,"size":1,"checks":60,"calls":4654,"bytes":52804,"max":166,"miss8":58,"exact":27348}
{"pattern":"mixed","ratio":1,"size":4,"checks":60,"calls":4654,"bytes":211216,"max":166,"miss8":58,"exact":109392}
{"pattern":"cluster","ratio":0,"size":1,"checks":60,"calls":1889,"bytes":20332,"max":43,"miss8":58,"exact":20332}
{"pattern":"cluster","ratio":0,"size":4,"checks":60,"calls":1889,"bytes":81328,"max":43,"miss8":58,"exact":81328}
{"pattern":"cluster","ratio":0.25,"size":1,"checks":60,"calls":793,"bytes":25092,"max":26,"miss8":41,"exact":20332}
{"pattern":"cluster","ratio":0.25,"size":4,"checks":60,"calls":793,"bytes":100368,"max":26,"miss8":41,"exact":81328}
{"pattern":"cluster","ratio":1,"size":1,"checks":60,"calls":217,"bytes":31352,"max":13,"miss8":9,"exact":20332}
{"pattern":"cluster","ratio":1,"size":4,"checks":60,"calls":217,"bytes":125408,"max":13,"miss8":9,"exact":81328}
{"pattern":"random","ratio":0,"size":1,"checks":60,"calls":7367,"bytes":29632,"max":248,"miss8":59,"exact":29632}
{"pattern":"random","ratio":0,"size":4,"checks":60,"calls":7367,"bytes":118528,"max":248,"miss8":59,"exact":118528}
{"pattern":"random","ratio":0.25,"size":1,"checks":60,"calls":7028,"bytes":35816,"max":233,"miss8":59,"exact":29632}
{"pattern":"random","ratio":0.25,"size":4,"checks":60,"calls":7028,"bytes":143264,"max":233,"miss8":59,"exact":118528}
{"pattern":"random","ratio":1,"size":1,"checks":60,"calls":6652,"bytes":56708,"max":214,"miss8":59,"exact":29632}
{"pattern":"random","ratio":1,"size":4,"checks":60,"calls":6652,"bytes":226832,"max":214,"miss8":59,"exact":118528}
{"kind":"all","layout":[4,4,1],"checks":60,"calls":22884,"bytes":275940}
{"kind":"all","layout":[8,1],"checks":60,"calls":15256,"bytes":275940}
{"kind":"all","layout":[9],"checks":60,"calls":7628,"bytes":275940}
{"kind":"motion","layout":[4,4,1],"checks":60,"calls":15256,"bytes":245280}
{"kind":"motion","layout":[8,1],"checks":60,"calls":7628,"bytes":245280}
{"kind":"motion","layout":[9],"checks":60,"calls":7628,"bytes":275940}
{"kind":"mixed","layout":[4,4,1],"checks":60,"calls":15020,"bytes":238560}
{"kind":"mixed","layout":[8,1],"checks":60,"calls":7630,"bytes":238560}
{"kind":"mixed","layout":[9],"checks":60,"calls":7628,"bytes":275940}
{"kind":"time","layout":[4,4,1],"checks":60,"calls":7628,"bytes":30660}
{"kind":"time","layout":[8,1],"checks":60,"calls":7628,"bytes":30660}
{"kind":"time","layout":[9],"checks":60,"calls":7628,"bytes":275940}
*/
