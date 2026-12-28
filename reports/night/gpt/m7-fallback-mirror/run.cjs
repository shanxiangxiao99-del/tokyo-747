const gate=true
// M4 + M7 | node verify.cjs game/bldg.js game/city.js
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
for(const mode of ['miss','full','blocks']){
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

 const shadow=array(),dirty=new Uint8Array(Math.ceil(N/256)),cost=[];let bytes=0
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
   for(let i=0;i<400;i++)api.kill(9000+i)
  }else if(f%8===6){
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
  const mark=performance.now()
  for(let i=0;i<N;i++)if(flags[i])dirty[i>>>8]=1
  const us=(performance.now()-mark)*1000
  m.step({counts:true,l:good[0],r:good[1],first:good[2],central:true})
  times.push(Math.round((performance.now()-t)*1000))
  const cnt=reference()
  assert.deepEqual(cnt,good.slice(0,2))
  counts.push(cnt[0]+cnt[1])

  m.verify(cnt)
  if(cnt[0]+cnt[1]>cap){
   const start=performance.now()
   if(mode==='full')dirty.fill(1)
   for(let p=0;p<dirty.length;){
    if(!dirty[p]){p++;continue}
    const a=p*256
    while(dirty[p])p++
    const z=Math.min(N,p*256)
    for(let k=0;k<7;k++){
     const w=widths[k]
     shadow[k].set(S[k].subarray(a*w,z*w),a*w)
    }
    bytes+=(z-a)*100
   }
   dirty.fill(0)
   cost.push([f,Math.round(us),Math.round((performance.now()-start)*1000),bytes])
   function check(){
    const d=new Float32Array(shadow[3].buffer),b=new Float32Array(shadow[1].buffer)
    for(let t=0;t<2;t++){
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
   if(mode==='miss'){assert.throws(check);console.log('miss caught',f);break}
   check()
  }
 }
 if(mode!=='miss'){assert.equal(cost.length,6);console.log(mode,JSON.stringify(cost),counts.join(','))}
}
/*
M7/M4 Astra，main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接本人 9863883。
node reports/night/gpt/m7-fallback-mirror/run.cjs game/bldg.js game/city.js
再加 --scatter 重跑。下方依次为集中和分散。数组为帧号、标记扫描微秒、回退复制微秒、累计复制字节，随后为每帧双类计数之和。
56000 槽，中间杀400补350，合成边界值双归类达到63300，超过63000预算。仅记当帧脏块两次均在第4帧失败。累计256槽脏块及全量对照各48帧通过，含6次回退，逐类稳定顺序和七属性按位核对。集中复制量降70%，分散仅降约12.5%。首次仍需全量。额外镜像560万字节。全量组同样记录扫描，实际全量可省扫描。
仅Node模拟CPU镜像，提取真实分配释放片段，动态写入合成。未覆盖所有写入口，漏登记会失效。计时含预热波动，不含GPU上传和整帧。无游戏补丁，下一步测原始数组直接绑定避免镜像。
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
miss caught 4
full [[4,190,4473,5600000],[12,815,2688,11200000],[20,897,1272,16800000],[28,157,830,22400000],[36,59,644,28000000],[44,2488,1491,33600000]] 63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400
blocks [[4,1865,3032,5600000],[12,170,2471,6496000],[20,290,108,7392000],[28,297,122,8288000],[36,59,108,9184000],[44,59,130,10080000]] 63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
miss caught 4
full [[4,1529,7963,5600000],[12,182,758,11200000],[20,163,646,16800000],[28,59,896,22400000],[36,59,856,28000000],[44,59,2672,33600000]] 63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400
blocks [[4,838,2323,5600000],[12,165,591,10361600],[20,1246,2611,15123200],[28,59,852,19884800],[36,59,580,24646400],[44,59,525,29408000]] 63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400,63000,63000,63000,62600,63300,62600,63000,62400
*/
