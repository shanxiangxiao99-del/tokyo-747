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
const dyn=new Int32Array(2800),edit=new Int32Array(64)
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
function model(size,parts,threshold=-1,cap=Infinity,policy){
 const Id=policy==='signed'?Int32Array:policy==='unsigned'?Uint32Array:choose(N)
 const half=true,offset=half?0:N,ties=new Uint8Array(7)
 let valid=false
 const L=[],np=Math.ceil(N/size),dirty=new Uint8Array(np)
 const rank=policy!=='full'?new Uint16Array(half?N:2*N):null
 const timings=[[],[],[],[]], queue=new Uint32Array(4*110)
 for(let t=0;t<2;t++)for(let lo=0;lo<N;lo+=size){
  const hi=Math.min(N,lo+size),A=widths.map(w=>new Uint32Array((hi-lo)*w))
  L.push({ranges:new Uint16Array(4*Math.max(1,parts)),t,lo,hi,A,shadow:A.map(a=>new Uint32Array(a.length)),id:new Id(hi-lo),n:0})
 }
 let copies=0,motion=0,draw=0,spanBytes=0,tight=0
 function put(p,i,j){
  const a=4*i,b=4*j
  const full=j>=p.old||p.id[j]!==i||flags[i]===2
  if(!full&&!flags[i])return
  mark(p,j,full)
  if(full){p.id[j]=i;if(!p.staticHi)p.staticLo=j;p.staticHi=j+1;copies++}else motion++
  if(!p.dynamicHi)p.dynamicLo=j
  p.dynamicHi=j+1
  for(let k=full?0:4;k<6;k++){
   const x=S[k],y=p.A[k]
   y[b]=x[a];y[b+1]=x[a+1];y[b+2]=x[a+2];y[b+3]=x[a+3]
  }
  p.A[6][j]=S[6][i]
 }
 function step(reset){
  const t0=performance.now()
  dirty.fill(reset?1:0)
  for(let j=0;j<edit.length;j++)dirty[Math.floor(edit[j]/size)]=1
  if(policy==='rescan')for(let k=0;k<np;k++)if(ties[k])dirty[k]=1
  let coverage=0
  for(let i=0;i<np;i++)coverage+=dirty[i]
  const fast=policy==='always'||(policy!=='full'&&coverage<=4)
  if(fast&&!valid){
   if(policy!=='stale'){
    for(let k=0;k<np;k++)if(!dirty[k]){
     const a=L[k],b=L[k+np]
     for(let j=0;j<a.n;j++)rank[a.id[j]]=j
     for(let j=0;j<b.n;j++)rank[offset+b.id[j]]=j
    }
   }else if(policy!=='stale')dirty.fill(1)
  }
  if(fast)stats.fastFrames++
  valid=fast
  flags.fill(0)
  for(let i=0;i<dyn.length;i++)flags[dyn[i]]=1
  for(let i=0;i<edit.length;i++)flags[edit[i]]=2
  const t1=performance.now()
  copies=motion=draw=spanBytes=0,tight=0
  for(const p of L){p.old=p.n;p.staticHi=p.dynamicHi=0}
  for(let k=0;k<L.length/2;k++){
   const a=L[k],b=L[k+L.length/2]
   if(fast&&!dirty[k])continue
   ties[k]=0; a.n=b.n=0
   for(let i=a.lo;i<a.hi;i++){
    if(D[i*4]<=0)continue
    const v=B[i*4+3]
    if(policy==='rescan'&&!(v<.5||v>.5))ties[k]=1
    if(!(v<.5)){if(fast)rank[i]=a.n;put(a,i,a.n++)}
    if(!(v>.5)){if(fast)rank[offset+i]=b.n;put(b,i,b.n++)}
   }
  }
  if(fast)for(let j=0;j<dyn.length;j++){
   const i=dyn[j],k=Math.floor(i/size)
   if(dirty[k]||!flags[i]||D[i*4]<=0)continue
   const v=B[i*4+3]
   if(!(v<.5)){
    let r=rank[i]
    if(!(v>.5)){
     const p=L[k]
     let lo=0,hi=p.n
     while(lo<hi){const mid=(lo+hi)>>>1;if(p.id[mid]<i)lo=mid+1;else hi=mid}
     if(lo===p.n||p.id[lo]!==i)throw Error('missing')
     r=lo;stats.searches++
    }
    put(L[k],i,r)
   }
   if(!(v>.5))put(L[k+np],i,rank[offset+i])
   flags[i]=0
  }
  const t2=performance.now()
  stats.full+=copies;stats.dynamic+=motion;timings[0].push(t1-t0);timings[1].push(t2-t1)
 }
 // Two groups per page. Zero hi means clean. Negative control forgets skipped updates.
 const regions=Math.max(1,parts),stride=size/regions
 function mark(p,j,full){
  const R=p.ranges,base=Math.floor(j/stride)*4
  for(let a=base+(full?0:2);a<base+4;a+=2){
   if(!R[a+1]||R[a]>j)R[a]=j
   if(R[a+1]<=j)R[a+1]=j+1
  }
 }
 const stats={full:0,dynamic:0,policy,searches:0,fastFrames:0,parts,threshold,cap:String(cap),checks:0,bad:0,skipped:0,bytes:0,calls:0,peakCalls:0}
 function present(f,cnt,force){
  const t2=performance.now();let calls=0,extra=0
  let budget=cap
  if(cap==='slack'){
   budget=110
   for(let h=0;h<L.length;h++){
    const p=L[h]
    if(!p.n||(!force&&(f+h)%(2+h%4)!==0))continue
    for(let g=0;g<4;g+=2)for(let a=g;a<p.ranges.length;a+=4)
     if(p.ranges[a+1]&&p.ranges[a]<p.n){budget-=g?3:4;break}
   }
  }
  for(let h=0;h<L.length;h++){
   const p=L[h],R=p.ranges
   if(!p.n){R.fill(0);continue} // future growth always rewrites each new rank
   if(!force&&(f+h)%(2+h%4)!==0){
    if(parts===0)R.fill(0)
    stats.skipped++;continue
   }
   stats.checks++
   // Keep at most one gap per group. Threshold is omitted bytes per added call.
   if(threshold>=0)for(let group=0;group<4;group+=2){
    let first=-1,last=0,best=0,left=0,right=0
    for(let a=group;a<R.length;a+=4){
     const lo=R[a],hi=Math.min(R[a+1],p.n)
     R[a+1]=0
     if(hi<=lo)continue
     if(first<0)first=lo
     else if(lo-last>best){best=lo-last;left=last;right=lo}
     last=hi
    }
    if(first<0)continue
    R[group]=first;R[group+1]=last
    const cost=group?3:4
    if(best*(group?12:16)>threshold&&extra+cost<=budget){
     R[group+1]=left;R[group+4]=right;R[group+5]=last
     extra+=cost
    }
   }
   for(let a=0;a<R.length;a+=2){
    const lo=R[a],hi=Math.min(p.n,R[a+1])
    if(hi<=lo)continue
    for(let k=(a%4?4:0);k<(a%4?7:4);k++){
     const w=widths[k]
     const q=calls*4;queue[q]=h;queue[q+1]=k;queue[q+2]=lo*w;queue[q+3]=hi*w
     calls++;stats.bytes+=(hi-lo)*w*4
    }
   }
   R.fill(0)
  }
  const dt=performance.now()-t2
  timings[2].push(dt);timings[3].push(timings[0].at(-1)+timings[1].at(-1)+dt)
  assert(calls<=110)
  for(let q=0;q<calls*4;q+=4){
   const p=L[queue[q]],k=queue[q+1],lo=queue[q+2],hi=queue[q+3]
   p.shadow[k].set(p.A[k].subarray(lo,hi),lo)
  }
  const cursor=[0,0]
  for(let h=0;h<L.length;h++){
   const p=L[h],t=p.t,c=cursor[t];cursor[t]+=p.n
   for(let j=0;j<p.n;j++)if(p.id[j]!==ids[t][c+j])throw Error('order')
   if(!force&&(f+h)%(2+h%4)!==0)continue
   for(let k=0;k<7;k++){
    const w=4*widths[k]
    if(Buffer.compare(Buffer.from(p.shadow[k].buffer,0,p.n*w),Buffer.from(ref[t][k].buffer,c*w,p.n*w))){
     stats.bad++;break
    }
   }
  }
  assert.deepEqual(cursor,cnt)
  stats.calls+=calls;stats.peakCalls=Math.max(stats.peakCalls,calls)
 }
 return {step,present,stats,timings}
}
function choose(n){return n<=65536?Uint16Array:Uint32Array}
assert.equal(Uint16Array.of(65536)[0],0)
for(const n of [6000,15000,56000,65536,65537]){
 const T=choose(n),a=new T(n)
 for(let i=0;i<n;i++)a[i]=i
 for(let i=0;i<n;i++)assert.equal(a[i],i)
 console.log(n,T.name,a[n-1],2*a.byteLength+2*n)
}
for(const mode of ['cluster','stripe','scatter']){
 seed=747
 const models=[1,8,32].map(p=>model(8192,p,4096,'slack','narrow'))
 const phase=[]
 for(const a of S)for(let j=0;j<a.length;j++)a[j]=rand()*4294967296
 for(let f=0;f<72;f++){
  if(f===0||f===41)for(let i=0;i<N;i++){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  if(f===40)D.fill(0)
  if(f===60)for(let i=8192;i<16384;i++)D[4*i]=0
  if(f===62)for(let i=8192;i<16384;i++){D[4*i]=1;B[4*i+3]=1}
  if([0,41,62].includes(f)&&false)for(let i=0;i<N;i++){
   if(mode==='all'||(mode==='oneEach'?i%8192===999:i<8192)){D[4*i]=1;B[4*i+3]=.5}
  }
  const wide=mode==='flip'?f%2===0:f%10<4
  phase.push(wide?'wide':(mode==='flip'||f%10===4)?'return':'local')
  const m=2800
  for(let j=0;j<m;j++){
   const i=dyn[j]=(f*401+(mode==='cluster'?j:mode==='stripe'?j*20:j*7919))%N
   S[4][i*4+3]++;S[5][i*4+1]++;S[6][i]++
  }
  dyn.fill(dyn[0],m)
  for(let j=0;j<64;j++){
   const i=edit[j]=wide?Math.floor(rand()*N):8192*(f%6+1)-32+j
   S[0][4*i]++
   if((wide||f%7===0)&&B[4*i+3]!==.5){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  }
  const cnt=reference()
  for(let j=0;j<3;j++){
   const m=models[(j+f)%3]
   m.step([0,40,41,60,62].includes(f));m.present(f,cnt,f===0||f===71)
  }
 }
 for(const {stats,timings} of models){
  for(const key of ['checks','full','dynamic'])assert.equal(stats[key],models[0].stats[key])
  assert.equal(stats.bad,0);assert(stats.peakCalls<=110)
  for(const category of ['all','local']){
   const a=timings[3].filter((v,i)=>i>=20&&(category==='all'||phase[i]===category)).sort((a,b)=>a-b)
   if(a.length)stats[category]=[a.length,...[.5,.95,1].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(4))]
  }
  console.log(mode,JSON.stringify(stats))
 }
}/*
M4/M7 更新位置与分页粒度，供 Claude 审阅
main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，自有 m4-ids f9ef4f8 延伸。基线根目录执行两次
node reports/night/gpt/m4-locality/verify.cjs game/bldg.js game/city.js
独立包使用解压后的脚本路径。两轮原始 stdout 在脚本末尾。
56000 槽初始约25%空洞，双类稳定压实，8192槽一页。每帧2800个不同动态槽，起点每帧加401，三种步长1、20、7919取模。每帧另64次结构编辑，三组共用相同随机序列，包含重置和整页换类。比较每页1/8/32区，预算110条，72帧累计含预热。每次呈现核对七属性，逐帧核对槽序，零失败。full/dynamic 为整件和仅动态复制次数。all/local 为预热20帧后全样本及局部样本数量、中位、p95、最大毫秒，仅CPU压实和生成命令，不含镜像执行。
集中时8到32区仅再少1117280字节，多127条命令。分散时少727040字节，多76条。三组内复制次数分别不随分区改变。32区对8区的分散p95两次都更高，其他结果有波动。保留8区作对照，不升级默认粒度。以上是合成命令流，未获真实活跃槽轨迹，未测驱动、画面、GPU。无游戏补丁。后续拆分结构重排与纯动态帧。
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
6000 Uint16Array 5999 36000
15000 Uint16Array 14999 90000
56000 Uint16Array 55999 336000
65536 Uint16Array 65535 393216
65537 Uint32Array 65536 655370
cluster {"full":843517,"dynamic":106844,"policy":"narrow","searches":0,"fastFrames":42,"parts":1,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":72407364,"calls":2201,"peakCalls":98,"all":[52,0.567,3.0993,3.7339],"local":[25,0.4887,0.8228,0.9002]}
cluster {"full":843517,"dynamic":106844,"policy":"narrow","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":62785004,"calls":2600,"peakCalls":109,"all":[52,0.6541,3.1302,3.5215],"local":[25,0.5383,1.1085,1.571]}
cluster {"full":843517,"dynamic":106844,"policy":"narrow","searches":0,"fastFrames":42,"parts":32,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":61667724,"calls":2727,"peakCalls":109,"all":[52,0.5808,3.2968,3.6929],"local":[25,0.4723,0.7334,0.8634]}
stripe {"full":843517,"dynamic":107128,"policy":"narrow","searches":0,"fastFrames":42,"parts":1,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":83781096,"calls":2312,"peakCalls":98,"all":[52,0.7077,2.9977,3.3418],"local":[25,0.5421,0.959,1.1759]}
stripe {"full":843517,"dynamic":107128,"policy":"narrow","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":77458536,"calls":2556,"peakCalls":110,"all":[52,0.8214,3.1958,3.3987],"local":[25,0.5731,0.9689,1.0583]}
stripe {"full":843517,"dynamic":107128,"policy":"narrow","searches":0,"fastFrames":42,"parts":32,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":76731496,"calls":2632,"peakCalls":110,"all":[52,0.788,3.0859,3.2917],"local":[25,0.5777,0.9615,1.0761]}
scatter {"full":843517,"dynamic":107287,"policy":"narrow","searches":0,"fastFrames":42,"parts":1,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":83781348,"calls":2309,"peakCalls":98,"all":[52,0.7894,3.2741,3.5694],"local":[25,0.6575,1.0801,1.2753]}
scatter {"full":843517,"dynamic":107287,"policy":"narrow","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":77458788,"calls":2553,"peakCalls":110,"all":[52,0.8895,3.27,3.6578],"local":[25,0.657,1.1446,1.1628]}
scatter {"full":843517,"dynamic":107287,"policy":"narrow","searches":0,"fastFrames":42,"parts":32,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":76731748,"calls":2629,"peakCalls":110,"all":[52,0.8373,3.6452,3.8472],"local":[25,0.6735,0.9212,0.9522]}
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
6000 Uint16Array 5999 36000
15000 Uint16Array 14999 90000
56000 Uint16Array 55999 336000
65536 Uint16Array 65535 393216
65537 Uint32Array 65536 655370
cluster {"full":843517,"dynamic":106844,"policy":"narrow","searches":0,"fastFrames":42,"parts":1,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":72407364,"calls":2201,"peakCalls":98,"all":[52,0.919,3.9395,4.0741],"local":[25,0.4822,1.3576,1.6223]}
cluster {"full":843517,"dynamic":106844,"policy":"narrow","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":62785004,"calls":2600,"peakCalls":109,"all":[52,0.813,3.9598,4.451],"local":[25,0.514,1.0668,1.3676]}
cluster {"full":843517,"dynamic":106844,"policy":"narrow","searches":0,"fastFrames":42,"parts":32,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":61667724,"calls":2727,"peakCalls":109,"all":[52,0.7955,4.0663,4.9667],"local":[25,0.5258,1.0575,1.3409]}
stripe {"full":843517,"dynamic":107128,"policy":"narrow","searches":0,"fastFrames":42,"parts":1,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":83781096,"calls":2312,"peakCalls":98,"all":[52,1.0563,4.131,5.09],"local":[25,0.7471,1.3332,2.4207]}
stripe {"full":843517,"dynamic":107128,"policy":"narrow","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":77458536,"calls":2556,"peakCalls":110,"all":[52,0.9545,3.5778,9.2405],"local":[25,0.6093,1.158,1.8336]}
stripe {"full":843517,"dynamic":107128,"policy":"narrow","searches":0,"fastFrames":42,"parts":32,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":76731496,"calls":2632,"peakCalls":110,"all":[52,0.8793,3.9024,4.347],"local":[25,0.6243,1.2077,1.7023]}
scatter {"full":843517,"dynamic":107287,"policy":"narrow","searches":0,"fastFrames":42,"parts":1,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":83781348,"calls":2309,"peakCalls":98,"all":[52,1.2323,5.6554,12.1007],"local":[25,1.0043,2.7924,2.9342]}
scatter {"full":843517,"dynamic":107287,"policy":"narrow","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":77458788,"calls":2553,"peakCalls":110,"all":[52,1.4401,4.2471,7.9717],"local":[25,0.9689,2.6429,4.2385]}
scatter {"full":843517,"dynamic":107287,"policy":"narrow","searches":0,"fastFrames":42,"parts":32,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":76731748,"calls":2629,"peakCalls":110,"all":[52,0.9679,5.9963,6.3354],"local":[25,0.8427,2.1942,3.2148]}
*/
