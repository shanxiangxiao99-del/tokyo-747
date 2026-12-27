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
function model(size,parts,threshold=-1,cap=Infinity,policy){
 const Id=policy==='signed'?Int32Array:policy==='unsigned'?Uint32Array:choose(N)
 const half=true,offset=half?0:N,ties=new Uint8Array(7)
 let valid=false; const prev=policy==="mixed"?new Uint8Array(N):null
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
 function step(reset,refresh=false,blocks=null,staticBits=null){
  const t0=performance.now()
  dirty.fill(reset?1:0)
  if(prev){
   const classify=i=>D[4*i]<=0?0:(B[4*i+3]<.5?1:B[4*i+3]>.5?2:3)
   if(reset)for(let i=0;i<N;i++)prev[i]=classify(i)
   else for(const i of edit){
    const v=classify(i)
    if(prev[i]!==v)dirty[Math.floor(i/size)]=1
    prev[i]=v
   }
  }else if(policy!=='direct')for(const i of edit)dirty[Math.floor(i/size)]=1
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
  flags.fill(refresh?1:0)
  if(blocks)for(let b=0;b<blocks.length;b++)if(blocks[b])flags.fill(blocks[b],b*256,(b+1)*256)
  for(let i=0;i<dyn.length;i++)flags[dyn[i]] ||= 1
  for(let i=0;i<edit.length;i++)flags[edit[i]]=2
  if(staticBits)for(let k=0;k<staticBits.length;k++)for(let m=staticBits[k];m;m&=m-1)flags[k*32+31-Math.clz32(m&-m)]=2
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
  if(fast)for(let j=0;j<dyn.length+(policy!=='base'?edit.length:0);j++){
   const i=j<dyn.length?dyn[j]:edit[j-dyn.length],k=Math.floor(i/size)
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


const fall=fs.readFileSync(process.argv[4],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(fall)+'\0'+fall).digest('hex'),'63f6db973545741c8721730496f3f9fb6fc72168')
const ST=new Uint8Array(N),TY=new Uint8Array(N).fill(4),P=Float32Array.from({length:24},(_,i)=>i+1)
const ctx={ST,TY,P,X:new Float32Array(3*N),Q:new Float32Array(4*N),iC:new Float32Array(S[2].buffer),iD:D,iP:new Float32Array(S[4].buffer),iQ:new Float32Array(S[5].buffer),clamp:(x,l,h)=>Math.max(l,Math.min(h,x)),B:{su:2,sv:2},u0:0,w0:0,y0:0,h0:2,n0:0,n1:3,n2:6,n3:9,n4:12,n5:15,n6:18,n7:21,q0:{x:.6,y:0,z:0,w:.8},cr:.8}
const loop=fall.split('\n').slice(1613,1631).join('\n')
const write=Function('ctx','E','mark','const {'+Object.keys(ctx)+'}=ctx;'+loop.replace('const e =','mark(n);const e ='))
edit=new Int32Array(0)
const all=[]
for(let i=1;i<N;i++)if(i%4){D.fill(1,i*4,i*4+3);B[i*4+3]=[0,1,.5][i%3];ST[i]=1;all.push(i)}
const bits=new Uint8Array(Math.ceil(N/256))
const born=Function('put','n','B','u','y','v','su','sy','sv','ty','crack',src.split('\n').slice(311,324).join('\n'))
const views=S.map(a=>new Float32Array(a.buffer))
function put(k,n,...vals){views['ABCDPQ'.indexOf(k[1])].set(vals,n*4)}
const mask=new Uint32Array(N/32)
for(const count of [7,3000])for(const mode of ['dynamic','page256','bitmap','only']){
 for(const a of S)a.fill(0)
 for(const i of all){D.fill(1,i*4,i*4+3);B[i*4+3]=[0,1,.5][i%3]}
 dyn.fill(0)
 const a=model(8192,8,4096,'slack','mixed')
 a.step(true);a.present(0,reference(),true)
 const base=a.stats.bytes,times=[]
 for(let f=1;f<=32;f++){
  bits.fill(0);mask.fill(0)
  for(let j=0;j<count;j++){
   const i=count===7?[31,255,8191,8193,16383,32767,55999][j]:all[(j*13+f)%all.length]
   D[i*4]=0
   born(put,i,{x:f,z:i,w:5,d:6,h:7,a:0,sd:f,st:B[i*4+3],fh:3,c:1,s:0,y0:4,brk:0,burn:0},f,0,0,1,1,1,4,n=>views[6][n]=f)
   if(mode!=='only')bits[i>>>8]=mode==='page256'?2:1
   if((mode==='bitmap'||mode==='only'))mask[i>>>5]|=1<<(i&31)
   dyn[j%dyn.length]=i
  }
  const t=performance.now()
  a.step(true,false,bits,(mode==='bitmap'||mode==='only')?mask:null)
  if(f>8)times.push(Math.round((performance.now()-t)*1000))
  a.present(f,reference(),f%8===0)
 }
 console.log(times.join(','))
 times.sort((a,b)=>a-b)
 console.log(count,mode,a.stats.bad,a.stats.bytes-base,times[11],times[22])
 assert.equal(a.stats.bad>0,mode==='dynamic')
}
/*
M7/M4 Astra，接本人 d1e9c98。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。基线根目录运行
node reports/night/gpt/m7-reuse-bitmap/verify.cjs game/bldg.js game/city.js game/fall.js
提取 piece 312–324 行属性写入，模拟分配和裂纹。56000槽四分之一空，同帧隐藏再原位同类出生，排名不变。7件跨页含末槽及位31，3000件分散。每组32步，每8步强制全部可见。列为每步复用数、模式、累计可见页属性错误、初始化后模拟上传总字节、step中位与P95微秒（前8步不计，原始样本在前，不含出生登记、提交和校验）。
dynamic 只刷新动态属性为失败对照。page256 整块全属性。bitmap 动态整块加静态精确位图。only 出生只标7000字节位图，命中复制全部属性，保留原动态名单。后三者均零差异。稀疏 only 1904000→9500 字节，密集仅省约0.6%。已有全属性标记不得被动态名单降级。仅出生场景，独立运动仍须登记，未测同帧跨类及实机，计时有噪声。无游戏补丁。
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
618,975,1238,614,660,3162,655,623,1057,2048,1879,1634,833,678,1963,566,716,753,563,1002,906,974,3966,616
7 dynamic 63 685440 833 3162
10534,3842,1275,3769,1151,988,5674,897,1765,1872,2091,1021,1362,1292,1945,1094,920,937,1222,1279,999,870,850,1281
7 page256 0 1904000 1275 5674
2212,3318,2567,2932,901,1590,2793,1502,1887,810,2204,1871,931,3348,795,2014,1598,1065,1724,1759,882,818,2413,794
7 bitmap 0 691520 1724 3318
1254,787,812,751,943,1501,2941,2148,1297,882,782,783,753,1243,889,1239,846,2626,1029,754,1154,1912,910,885
7 only 0 9500 910 2626
3037,5207,3836,3798,8095,5986,3171,5668,3621,2693,4517,2698,5202,4357,3047,4186,3218,4455,4405,4286,4283,3917,3989,3935
3000 dynamic 181 24385536 3989 5986
5538,6047,5007,5913,10078,5880,5768,7656,4714,6864,6765,6463,5484,4880,7435,4383,5018,6022,5657,5742,6397,4908,6839,3971
3000 page256 0 67737600 5768 7656
4079,4864,4764,4526,7219,5848,4493,4850,5589,5155,7020,5240,4482,4850,4902,3500,4350,8169,5896,3000,3511,4804,5507,7270
3000 bitmap 0 67474176 4850 7270
3015,2569,5211,2533,2485,2441,1931,3344,4190,2657,3983,4781,3960,3845,3089,2078,1909,2471,4297,3780,3984,2470,1856,2181
3000 only 0 67326000 2657 4781
*/
