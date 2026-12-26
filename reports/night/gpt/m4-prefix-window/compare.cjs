/* M4 auxiliary. Node 24.24.0, main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d.
Run node reports/night/gpt/m4-prefix-window/compare.cjs from repo root.
Original = actual iP/iQ prefix scheduling only; synthetic writes. Window fixture additionally
runs bldg.js fresh/tF/fin logic with 28000 standing slots, no falls or concurrent changes.
Each step changes one window damage and time. Split is only an isolated lower bound.
Never clear pending structural changes. prime adds a second full refresh before measuring:
r159 initial bufferData leaves an old range that first partial update also uploads.
First unprimed split assertion expected 480 but measured 448480; retained as regression.
No GPU, browser, gameplay, frame timing, binding or visual validation. No runtime patch.
*/
const fs=require('fs'),assert=require('assert/strict'),T=require(process.cwd()+'/game/three.min.js'),s=fs.readFileSync('game/three.min.js','utf8')
const make=Function('return '+s.slice(s.indexOf('function _r(t,e){const n=e.isWebGL2'),s.indexOf('class vr extends',s.indexOf('bufferSubData'))))()
const n=28000
// Run from repo root. Node 24.24.0. No GPU; r159 upload adapter with a CPU mirror.
assert.equal(T.REVISION,'159')
// Separate P,Q,T versus PQ+T versus PQT. CPU mirrors, r159 adapter, no GPU.
const b=fs.readFileSync('game/bldg.js','utf8')
const code=b.match(/for \(const k of \['iP', 'iQ'\]\) \{[^}]+\}/g)
assert.equal(code.length,1)
const prefix=Function('Bd','used',code[0])
function trial(web2,layout,kind,mode){
 const mirror=new Map(),src=new Uint32Array(n*9)
 let bound,calls=0,bytes=0,seed=37,checks=0
 const api=make({createBuffer:()=>({}),bindBuffer(t,b){bound=b},
 bufferData(t,s){mirror.set(bound,new Uint32Array(s.buffer.slice(0)))},
 bufferSubData(t,o,s,i=0,m=s.length){calls++;bytes+=4*m;mirror.get(bound).set(new Uint32Array(s.buffer,s.byteOffset+i*4,m),o/4)}},{isWebGL2:web2})
 let offset=0
 const groups=layout.map(k=>{
 const a=mode==="original"?new T.InstancedBufferAttribute(new Float32Array(n*k),k):new T.InstancedInterleavedBuffer(new Float32Array(n*k),k)
 const attrs=[]
 if(mode==="original")attrs.push(a);else for(let i=0;i<k;i+=4)attrs.push(new T.InterleavedBufferAttribute(a,Math.min(4,k-i),i))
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
 if(kind==='damage')write(p,3,4)
 else if(kind==='spin')write(p,4,8)
 else if(kind==='mixed'&&j%2)write(p,0,4)
 else write(p,0,8)
 }
 if(f%4!==3)continue
 if(mode==='original')prefix({at:{iP:groups[0].a,iQ:groups[1].a}},n)
 for(const {a,k,start,attrs,dirty,view} of groups){
 let lo=-1,last=-1
 for(const p of [...dirty].sort((x,y)=>x-y)){
 for(let v=0;v<k;v++)view[p*k+v]=src[p*9+start+v]
 if(mode!=="partial")continue; if(lo<0||p!==last+1){if(lo>=0)a.addUpdateRange(lo*k,(last-lo+1)*k);lo=p}
 last=p
 }
 if(lo>=0){a.addUpdateRange(lo*k,(last-lo+1)*k);a.needsUpdate=true}
 if(mode==="pairedPrefix"&&start===0){a._updateRange.offset=0;a._updateRange.count=8*n;a.needsUpdate=true}
 for(const x of attrs)api.update(x,1)
 const image=mirror.get(api.get(attrs[0]).buffer)
 for(let i=0;i<n;i++)for(let j=0;j<k;j++)if(image[i*k+j]!==src[i*9+start+j])throw Error('stale or misrouted word')
 dirty.clear()
 }
 checks++
 }
 return {checks,calls,bytes}
}

for(const kind of ['motion','mixed','damage','spin']){
 for(const [mode,layout] of [['original',[4,4,1]],['pairedPrefix',[8,1]],['partial',[4,4,1]],['partial',[8,1]]]){
 const result=trial(true,layout,kind,mode)
 assert.deepEqual(result,trial(false,layout,kind,mode))
 if(mode==='original'||mode==='pairedPrefix'){
 assert.equal(result.calls,(mode==='original'?2:1)*60)
 assert.equal(result.bytes,n*32*60)
 }
 console.log(JSON.stringify({kind,mode,layout,...result}))
 }}
// Isolate a window-only refresh, no structural changes. Not a gameplay trace.
const section=b.slice(b.indexOf('    if (Bd.fresh) {'),b.indexOf('    Bd.ht = (Bd.ht'))
assert(section.includes('let up2'))
const refresh=Function('Bd','used','ST','act','NOW',section)
function windows(is2,split,prime){
 const NOW=['iA','iB','iC','iD'],Bd={at:{},tm:new T.InstancedBufferAttribute(new Float32Array(n),1),m:[{geometry:{}},{geometry:{}}],L:[]}
 for(const key of [...NOW,'iP','iQ'])Bd.at[key]=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 const attrs=[...Object.values(Bd.at),Bd.tm],st=new Uint8Array(n).fill(1)
 let buf,calls=0,bytes=0
 const api=make({createBuffer:()=>({}),bindBuffer(t,x){buf=x},bufferData(t,s){buf.data=s.slice()},bufferSubData(t,o,s,i=0,m=s.length){buf.data.set(s.subarray(i,i+m),o/4);calls++;bytes+=4*m}},{isWebGL2:is2})
 function draw(){for(const a of attrs){api.update(a,1);assert.deepEqual(api.get(a).buffer.data,a.array)}}
 Bd.fresh=1;refresh(Bd,n,st,[],NOW);draw()
 if(prime){Bd.fresh=1;refresh(Bd,n,st,[],NOW);draw()} calls=bytes=0
 for(let i=0;i<60;i++){
 const j=i*461
 Bd.at.iP.array[j*4+3]=0.75;Bd.tm.array[j]=i+1;Bd.tF=1
 if(split){Bd.at.iP.addUpdateRange(j*4+3,1);Bd.at.iP.needsUpdate=true;Bd.tF=0;Bd.tm.addUpdateRange(j,1);Bd.tm.needsUpdate=true}
 else Bd.fresh=1
 refresh(Bd,n,st,[],NOW)
 draw()
 }
 assert.equal(bytes,60*(split?8:n*100)+(split&&!prime?n*16:0))
 return {calls,bytes}
}
for(const prime of [false,true])for(const split of [false,true]){
 const result=windows(true,split,prime);assert.deepEqual(result,windows(false,split,prime))
 console.log(JSON.stringify({windowOnly:true,prime,split,...result}))
}
/* raw stdout
{"kind":"motion","mode":"original","layout":[4,4,1],"checks":60,"calls":120,"bytes":53760000}
{"kind":"motion","mode":"pairedPrefix","layout":[8,1],"checks":60,"calls":60,"bytes":53760000}
{"kind":"motion","mode":"partial","layout":[4,4,1],"checks":60,"calls":15256,"bytes":245280}
{"kind":"motion","mode":"partial","layout":[8,1],"checks":60,"calls":7628,"bytes":245280}
{"kind":"mixed","mode":"original","layout":[4,4,1],"checks":60,"calls":120,"bytes":53760000}
{"kind":"mixed","mode":"pairedPrefix","layout":[8,1],"checks":60,"calls":60,"bytes":53760000}
{"kind":"mixed","mode":"partial","layout":[4,4,1],"checks":60,"calls":11462,"bytes":183984}
{"kind":"mixed","mode":"partial","layout":[8,1],"checks":60,"calls":7628,"bytes":245280}
{"kind":"damage","mode":"original","layout":[4,4,1],"checks":60,"calls":120,"bytes":53760000}
{"kind":"damage","mode":"pairedPrefix","layout":[8,1],"checks":60,"calls":60,"bytes":53760000}
{"kind":"damage","mode":"partial","layout":[4,4,1],"checks":60,"calls":7628,"bytes":122640}
{"kind":"damage","mode":"partial","layout":[8,1],"checks":60,"calls":7628,"bytes":245280}
{"kind":"spin","mode":"original","layout":[4,4,1],"checks":60,"calls":120,"bytes":53760000}
{"kind":"spin","mode":"pairedPrefix","layout":[8,1],"checks":60,"calls":60,"bytes":53760000}
{"kind":"spin","mode":"partial","layout":[4,4,1],"checks":60,"calls":7628,"bytes":122640}
{"kind":"spin","mode":"partial","layout":[8,1],"checks":60,"calls":7628,"bytes":245280}
{"windowOnly":true,"prime":false,"split":false,"calls":420,"bytes":168000000}
{"windowOnly":true,"prime":false,"split":true,"calls":121,"bytes":448480}
{"windowOnly":true,"prime":true,"split":false,"calls":420,"bytes":168000000}
{"windowOnly":true,"prime":true,"split":true,"calls":120,"bytes":480}
*/
