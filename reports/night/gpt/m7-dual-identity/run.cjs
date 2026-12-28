const both=process.argv.includes('--both')
const gate=true
// M4 + M7 | node run.cjs game/bldg.js game/city.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)
let seed=747
function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
const city=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(city)+'\0'+city).digest('hex'),'da96b5f899fbc69eb3ccefbbe0cc82bf33b99872')
assert(city.includes('a[i + 7] < 0.5')&&src.includes('st: r.B[o + 3]'))
const pack=Function('a',city.slice(city.indexOf('    const n = a.length / 9,',city.indexOf('  const inst =')),city.indexOf('    const g = new THREE.InstancedBufferGeometry();',city.indexOf('  const inst =')))+'return B[3]')
for(const s of [.5-2**-25,.5-2**-27,.5,.5+2**-26,.5+2**-24]){
 const w=pack([0,0,1,1,1,0,0,s,0]);console.log(s,w,Number(!(w<.5))+Number(!(w>.5)))
 assert.equal(w,Math.fround(s))
}
const N=56000, sizes=[56000,8192,4096,2048], widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)
const dyn=new Int32Array(2800);let edit
const flags=new Uint8Array(N)
const ref=[array(),array()],ids=[new Int32Array(N),new Int32Array(N)]
function reference(){
 const cnt=[0,0]
 for(let t=0;t<2;t++)for(let i=0;i<N;i++){
  if(D[4*i]<=0||(t?B[4*i+3]>.5:B[4*i+3]<.5))continue
  const j=cnt[t]++;ids[t][j]=i
  for(let k=0;k<7;k++){
   const w=widths[k]
   for(let r=0;r<w;r++)ref[t][k][j*w+r]=S[k][i*w+r]
  }
 }
 return cnt
}
function ends(cap,anchor,unsafe=false){
 const A=widths.map(w=>new Uint32Array(cap*w)),id=new Uint16Array(cap)
 let previous=-1,end=0,moves=0,left=0,right=cap,bytes=0,skip=false
 function step(meta){
  let l=0,r=cap,first=0,central=false
  if(meta?.counts){l=meta.l;r-=meta.r;first=meta.first}else for(let i=0;i<N;i++)if(D[i*4]>0){
   const v=B[i*4+3]
   if(!(v<.5))l++
   if(!(v>.5)){r--;if(anchor===2&&i<N/2)first++}
  }
  if(meta)central=meta.central;else if(anchor===2&&gate)for(let i=N/4;i<3*N/4;i++)if(flags[i]===2){central=true;break}
  skip=l>r
  if(skip){left=0;right=cap;end=0;previous=-1;return}
  const want=anchor===2&&!central&&previous>=0?right+(previous-first):right
  const start=!anchor?r:want>=l&&want<=r?want:(l+r)>>>1
  previous=first
  if(start!==right)moves++
  let a=0,b=start
  function push(i,j,valid){
   const full=!valid||id[j]!==i||flags[i]===2
   if(!full&&!flags[i])return
   id[j]=i
   for(let k=full?0:4;k<6;k++){
    const x=i*4,y=j*4,u=S[k],v=A[k]
    v[y]=u[x];v[y+1]=u[x+1];v[y+2]=u[x+2];v[y+3]=u[x+3]
   }
   A[6][j]=S[6][i];bytes+=full?100:36
  }
  for(let i=0;i<N;i++)if(D[i*4]>0){
   const v=B[i*4+3]
   if(!(v<.5)){push(i,a,a<left);a++}
   if(!(v>.5)){push(i,b,b>=right&&(unsafe||b<end));b++}
  }
  assert.equal(a,l);assert.equal(b,start+cap-r);left=l;right=start;end=b
 }
 function verify(cnt){
  if(skip){assert(cnt[0]+cnt[1]>cap);return 2*N}
  assert.deepEqual([left,end-right],cnt)
  for(let t=0;t<2;t++){
   const j=t?right:0
   for(let c=0;c<cnt[t];c++)if(id[j+c]!==ids[t][c])throw Error('order')
   for(let k=0;k<7;k++){
    const w=widths[k]*4
    if(Buffer.compare(Buffer.from(A[k].buffer,j*w,cnt[t]*w),Buffer.from(ref[t][k].buffer,0,cnt[t]*w)))throw Error('stale')
   }
  }
  return left+end-right
 }
 return {invalidate(){left=0;right=cap;end=0;previous=-1},step,verify,bytes:()=>bytes,moves:()=>moves}
}
const lines=(a,b)=>src.split('\n').slice(a-1,b).join('\n')
for(const mode of ['bad','split','shared']){

 const cap=N*9/8
 const ST=new Uint8Array(N),crkQueued=new Uint8Array(N),vec=()=>new Float32Array(N*4)
 const Bd={at:Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map(k=>[k,{array:vec()}])),tm:{array:vec()}}
 const ctx={MAXP:N,Bd,ST,crkQueued,G:{t:7},OWN:Array(N),unqueueCrack:n=>crkQueued[n]=0}
 for(const k of ['X','H','Q','V','W','TY','AGE','RT','MS'])ctx[k]=vec()
 Object.values(Bd.at).forEach((a,k)=>a.array=new Float32Array(S[k].buffer))
 Bd.tm.array=new Float32Array(S[6].buffer)
 S.forEach(a=>a.fill(0));flags.fill(0)
 const good=[0,0,0],naive=[0,0,0]
 function adjust(n,s,arr){
  if(!(D[n*4]>0))return
  const w=B[4*n+3]
  if(!(w<.5))arr[0]+=s
  if(!(w>.5)){arr[1]+=s;if(n<N/2)arr[2]+=s}
 }
 function remove(n){dirty[n>>>8]=1;adjust(n,-1,good);adjust(n,-1,naive)}
 function add(n){flags[n]=2;adjust(n,1,good);adjust(n,1,naive)}
 const code=lines(243,350).replace('used = Math.max','adjust(n,-1,good);used = Math.max').replace('ST[n] = st;','add(n);ST[n] = st;').replace('unqueueCrack(n);','remove(n);unqueueCrack(n);')
 const api=Function('ctx','adjust','good','remove','add','const {'+Object.keys(ctx)+'}=ctx;let used=0,head=0;'+code+';return {piece,kill,settle(n){'+lines(2423,2425)+'},reset(){'+lines(3065,3072)+'}}')(ctx,adjust,good,remove,add)
 const b={x:1,z:0,c:1,s:0,w:2,d:3,h:4,sd:1,a:0,y0:0,fh:3,burn:0,brk:0}
 function birth(st){b.st=st;return api.piece(b,1,0,0,0,1,1,1,1,2,0)}

 const attrs=[...Object.values(Bd.at),Bd.tm]
 Bd.m=[{geometry:{}},{geometry:{}}]
 const versions=[0,1].map(()=>new Int32Array(7).fill(-1))
 const devices=[array(),mode==='shared'?null:array()]
 const bind=Function('g','Bd',lines(209,210))
 const meshes=[0,1].map(()=>{const a=[];bind({setAttribute:(k,v)=>a.push(v)},Bd);return a})
 assert.deepEqual(meshes.map(m=>m.length),[7,7])
 attrs.forEach((a,i)=>assert(a===meshes[0][i]&&a===meshes[1][i]))
 for(const a of attrs)Object.defineProperties(a,{version:{value:0,writable:true},_updateRange:{value:{}},needsUpdate:{set(v){if(v)this.version++}}})
 const notify=Function('Bd','used',lines(2754,2754)+lines(2885,2901)+lines(2920,2925))
 const dirty=new Uint8Array(Math.ceil(N/256)),cost=[];let bytes=0
 const m=ends(cap,2),times=[],counts=[]
 for(let f=0;f<48;f++){
  flags.fill(0);b.x=ctx.G.t=f+1
  const t=performance.now()
  if(mode==='miss')dirty.fill(0)
  if(f>=2&&f%8<2){
   if(f%8===0)for(let i=0;i<300;i++)birth(.5)
  }else if(f<2){
   dirty.fill(1)
   api.reset();good.fill(0)
   if(mode==='invalidate')m.invalidate()
   for(let i=0;i<N;i++)assert.equal(birth(i<N/8?.5+2**-27:i%2),i)
   if(mode==='invalidate'||mode==='lost')flags.fill(0)
  }else if(f%8===2){
   for(let i=0;i<300;i++)api.settle(i)
   for(let i=0;i<300;i++)assert.equal(birth(.5),i)
  }else if(f%8===3){
   for(let i=0;i<400;i++)api.kill(9000+i)
  }else if(f%8===4){
   for(let i=0;i<350;i++)birth(.5)
  }else if(f%8===5){
  }else if(f%8===6){
   for(let i=0;i<400;i++)api.kill(9000+i)
   for(let i=0;i<400;i++)birth(i%2)
  }else{
   for(let i=0;i<300;i++)api.kill(300+i)
  }
  for(let j=0;j<2800;j++){
   const i=j*(process.argv.includes('--scatter')?17:3)
   Bd.at.iP.array[i*4+1]=f+2
   if(mode==='downgrade')flags[i]=1
   else flags[i]||=1
  }
  if(f%8===2){Bd.tm.array[8000]=100+f;flags[8000]=2;Bd.tF=1}
  const before=attrs.map(a=>a.version)
  notify(Bd,N)
  m.step({counts:true,l:good[0],r:good[1],first:good[2],central:true})
  times.push(Math.round((performance.now()-t)*1000))
  const cnt=reference()
  assert.deepEqual(cnt,good.slice(0,2))
  counts.push(cnt[0]+cnt[1])

  m.verify(cnt)
  if(cnt[0]+cnt[1]>cap){
   const order=f%8===4?[0]:[1,0]
   if(process.argv.includes('--flip'))order.reverse()
   for(const t of order){
   const seen=versions[mode==='split'?t:0],shadow=devices[mode==='shared'?0:t]
   const start=performance.now()
   let mask=''
   for(let k=0;k<7;k++){
    const a=meshes[t][k]
    assert.equal(a.array.buffer,S[k].buffer)
    if(mode==='force'||seen[k]<0||a.version!==(mode==='miss'?before[k]:seen[k])){
     assert.equal(a._updateRange.count,N*widths[k])
     shadow[k].set(S[k]);seen[k]=a.version
     bytes+=S[k].byteLength;mask+=k
    }
   }
   cost.push([f,t,mask,Math.round((performance.now()-start)*1000),bytes])
   function check(){
    const d=new Float32Array(shadow[3].buffer),b=new Float32Array(shadow[1].buffer)
    {
     let c=0
     for(let i=0;i<N;i++){
      if(d[4*i]<=0||(t?b[4*i+3]>.5:b[4*i+3]<.5))continue
      assert.equal(ids[t][c],i)
      for(let k=0;k<7;k++){
       const w=widths[k]
       for(let j=0;j<w;j++)if(shadow[k][i*w+j]!==ref[t][k][c*w+j])throw Error('stale')
      }
      c++
     }
     assert.equal(c,cnt[t])
    }
   }
   if(mode==='bad'&&t===1&&f===5){assert.throws(check);console.log('caught stale second buffer',f,t,mask);break}
   check()
   }
   if(mode==='bad'&&f===5)break
  }
 }
 if(mode!=='bad'){assert.equal(cost.length,18);console.log(mode,JSON.stringify(cost),counts.join(','))}
}
/*
M7 Astra 辅 M4 | main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d | 接本人 7109234
node reports/night/gpt/m7-dual-identity/run.cjs game/bldg.js game/city.js
第二次追加 --flip --scatter。输出为帧、网格、更新属性编号、模拟复制微秒、累积字节，后附每帧计数。
提取原绑定209–210行，确认两网格七属性对象相同。超容第一帧只画0，次帧画两者并交换顺序复测。各48帧18次模拟绘制，按类检查顺序和七属性。独立设备缓冲误用同一版本记录在帧5两次失败。各自记录通过，77952000字节。共享缓冲共享版本通过，44352000字节。原版已有共享，故此差额只表示拆分风险，不能算主线收益。建议保留属性身份，若重建缓冲须单独失效。合成负载，模拟设备缓存，未测真实WebGL及整帧。无补丁。
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
caught stale second buffer 5 1 45
split [[4,0,"0123456",3604,5600000],[5,1,"0123456",4076,11200000],[5,0,"45",210,12992000],[12,0,"0123456",1007,18592000],[13,1,"0123456",707,24192000],[13,0,"45",277,25984000],[20,0,"0123456",1261,31584000],[21,1,"0123456",612,37184000],[21,0,"45",172,38976000],[28,0,"0123456",653,44576000],[29,1,"0123456",790,50176000],[29,0,"45",170,51968000],[36,0,"0123456",746,57568000],[37,1,"0123456",648,63168000],[37,0,"45",298,64960000],[44,0,"0123456",878,70560000],[45,1,"0123456",802,76160000],[45,0,"45",210,77952000]] 63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400
shared [[4,0,"0123456",3139,5600000],[5,1,"45",165,7392000],[5,0,"",4,7392000],[12,0,"0123456",790,12992000],[13,1,"45",741,14784000],[13,0,"",3,14784000],[20,0,"0123456",892,20384000],[21,1,"45",159,22176000],[21,0,"",4,22176000],[28,0,"0123456",1229,27776000],[29,1,"45",180,29568000],[29,0,"",4,29568000],[36,0,"0123456",611,35168000],[37,1,"45",359,36960000],[37,0,"",5,36960000],[44,0,"0123456",806,42560000],[45,1,"45",208,44352000],[45,0,"",4,44352000]] 63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
caught stale second buffer 5 1 
split [[4,0,"0123456",2640,5600000],[5,0,"45",136,7392000],[5,1,"0123456",4014,12992000],[12,0,"0123456",629,18592000],[13,0,"45",207,20384000],[13,1,"0123456",945,25984000],[20,0,"0123456",989,31584000],[21,0,"45",200,33376000],[21,1,"0123456",677,38976000],[28,0,"0123456",1019,44576000],[29,0,"45",219,46368000],[29,1,"0123456",735,51968000],[36,0,"0123456",897,57568000],[37,0,"45",438,59360000],[37,1,"0123456",779,64960000],[44,0,"0123456",981,70560000],[45,0,"45",182,72352000],[45,1,"0123456",1058,77952000]] 63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400
shared [[4,0,"0123456",2520,5600000],[5,0,"45",187,7392000],[5,1,"",4,7392000],[12,0,"0123456",692,12992000],[13,0,"45",166,14784000],[13,1,"",4,14784000],[20,0,"0123456",878,20384000],[21,0,"45",172,22176000],[21,1,"",3,22176000],[28,0,"0123456",1733,27776000],[29,0,"45",176,29568000],[29,1,"",4,29568000],[36,0,"0123456",883,35168000],[37,0,"45",507,36960000],[37,1,"",5,36960000],[44,0,"0123456",615,42560000],[45,0,"45",172,44352000],[45,1,"",4,44352000]] 63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400,63000,63000,63000,62600,63300,63300,63000,62400
*/
