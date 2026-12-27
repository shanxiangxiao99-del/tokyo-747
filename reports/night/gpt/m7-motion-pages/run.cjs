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
 function step(reset,refresh=false,blocks=null,staticBits=null,removed=0){
  const t0=performance.now()
  dirty.fill(reset?1:0)
  for(let k=0;k<np;k++)if(removed&(1<<k))dirty[k]=1
  if(staticBits&&(policy==="pages"||policy==="motion"||policy==="bounds"))for(let w=0;w<staticBits.length;w++)if(staticBits[w])dirty[w>>>8]=1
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
  if(fast&&(policy==='motion'||policy==='bounds')&&blocks){
   for(let k=0;k<np;k++){
    if(dirty[k])continue
    let hit=false,lo=N,hi=0
    for(let b=k*32;b<Math.min(blocks.length,k*32+32);b++)if(blocks[b]){hit=true;if(policy==='motion')break;lo=Math.min(lo,b*256);hi=b*256+256}
    if(!hit)continue
    // Both lists already have the right order. Include independent motion on the same page.
    for(let h=k;h<L.length;h+=np){
     const p=L[h]
     if(policy==='bounds'){
      let l=0,r=p.n
      while(l<r){const m=(l+r)>>>1;if(p.id[m]<lo)l=m+1;else r=m}
      for(let j=l;j<p.n&&p.id[j]<hi;j++)if(blocks[p.id[j]>>>8])put(p,p.id[j],j)
     }else for(let j=0;j<p.n;j++)if(flags[p.id[j]])put(p,p.id[j],j)
    }
    if(policy==='motion')dirty[k]=1
   }
  }
  if(fast)for(let j=0;j<dyn.length+(policy!=='base'?edit.length:0);j++){
   const i=j<dyn.length?dyn[j]:edit[j-dyn.length],k=Math.floor(i/size)
   if((policy==='bounds'&&blocks&&blocks[i>>>8])||dirty[k]||!flags[i]||D[i*4]<=0)continue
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
const body=src.slice(src.indexOf('  const kill ='),src.indexOf('  Bd.hid = []'))
for(const shape of ["near","apart","burst"]){let expected;for(const mode of (process.argv.includes("--reverse")?["union","full",(process.argv.includes("--motion")?"motion":"bounds")]:[(process.argv.includes("--motion")?"motion":"bounds"),"full","union"])){
  for(const a of S)a.fill(0)
  ST.fill(0)
  for(const i of all){ST[i]=1;D[i*4]=1;B[i*4+3]=[0,1,.5][i%3]}
  const Bd={stand:all.length,at:{iD:{array:D}}}
  const pool=Function('ST','Bd','MAXP','unqueueCrack','let fn=0;const FR=new Int32Array(MAXP);'+body+';return {kill,pop:()=>FR[--fn],size:()=>fn}')(ST,Bd,N,()=>{})
 const a=model(8192,8,4096,'slack',mode==='union'?'pages':mode)
 dyn.fill(0);a.step(true);a.present(0,reference(),true)
 const base=a.stats.bytes,times=[]
 for(let f=1;f<=40;f++){
  bits.fill(0);mask.fill(0)
  let removed=0
  const offset=(f%6)*6144
  for(let j=0;j<300;j++){
   const i=all[offset+j]
   pool.kill(i);removed|=1<<(i>>>13)
  }
  while(pool.size()>(f%2?50:0)){
   const i=pool.pop()
   ST[i]=1;Bd.stand++
   born(put,i,{x:f,z:i,w:5,d:6,h:7,a:0,sd:f,st:[0,1,.5][(i+f)%3],fh:3,c:1,s:0,y0:4,brk:0,burn:0},f,0,0,1,1,1,4,n=>views[6][n]=f)
   mask[i>>>5]|=1<<(i&31)
  }
  assert.equal(Bd.stand+pool.size(),all.length)
  const spread=shape==='burst'&&f%4===0
  const start=shape==='near'?offset:(f+3)%6*6144
  const E={e:Array.from({length:3300},(_,j)=>all[spread?(j*11+f)%all.length:start+j])}
  P[0]=f
  write(ctx,E,i=>bits[i>>>8]=1)
  for(let j=0;j<dyn.length;j++){const i=dyn[j]=all[(j*13+f)%all.length];views[4][i*4+1]=f}
  const t=performance.now()
  if(mode==='union')for(let b=0;b<bits.length;b++)if(bits[b])removed|=1<<(b>>>5)
  a.step(false,false,bits,mask,removed)
  if(f>8)times.push(Math.round((performance.now()-t)*1000))
  a.present(f,reference(),f%8===0)
 }
 const bytes=a.stats.bytes-base
 console.log(times.join(','))
 times.sort((a,b)=>a-b)
 console.log(shape,mode,a.stats.bad,bytes,times[15],times[30])
 assert.equal(a.stats.bad,0)
 if(expected===undefined)expected=bytes
 else assert.equal(bytes,expected)
}}
/*
M7/M4 Astra 供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接本人 fb269eb。根目录运行
node reports/night/gpt/m7-motion-pages/run.cjs game/bldg.js game/city.js game/fall.js
默认 bounds，追加 --motion 选整页，--reverse 倒序。normal/reverse 是首版 motion，b 前缀为加入 bounds 后，check 为合并开关后复测。
每步300删除、交替留50及跨类回填、3300个rooms候选、2800独立动态写入，真实函数片段配合成输入。near 同页，apart 分页，burst 每四步散写。每组40步，前8步不计时。原始微秒序列下一行为场景、方案、可见页属性错误、模拟上传总字节、step中位与P95微秒。不含登记、呈现、校验。无实机或GPU。
full 全扫，union 上轮合并重排。motion 纯动态页直接遍历两个有序列表，bounds 二分定位起点仅遍历动态块所在区间。四轮均顺序属性一致、上传量相同，apart 中位 motion 对 union 2100/1519、1571/1505，bounds 2135/1427、2127/2002。无稳定收益，两案仅留对照，不推荐替换 union。样本短且有顺序噪声，无游戏补丁。
normal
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
3349,1269,1135,2800,3245,1279,1817,904,814,3410,804,3034,2067,1837,1697,1046,1895,1459,1242,1555,797,2153,701,1495,1055,870,1466,1155,975,1059,1025,900
near motion 0 39842708 1269 3349
2773,2666,2799,1813,2705,6508,3144,2872,1487,4112,1592,3063,1466,1559,1398,1462,2224,2415,2373,3063,3761,1777,1274,3562,1482,1997,3664,2440,2529,3326,2170,1557
near full 0 39842708 2415 4112
1209,1200,2641,2721,3403,7434,4411,2025,4356,4823,1593,5535,2010,1114,1784,1045,846,1191,929,2418,1920,1026,1361,2717,1271,1709,906,1191,898,1134,2052,1143
near union 0 39842708 1593 5535
2191,2473,2522,2100,1963,4186,1150,1265,4844,4089,3726,4036,3550,2638,3484,1946,3299,2829,4767,1116,1224,1202,2034,1988,1079,2913,1369,1254,1020,1712,2249,1924
apart motion 0 39854012 2100 4767
4024,3260,6013,2074,3340,2583,2779,2886,1464,3820,2576,3458,2606,1514,2383,1376,1437,3104,2096,1577,2237,1338,1864,1667,3516,1392,3816,1502,3208,1910,2893,1678
apart full 0 39854012 2383 4024
1039,2438,1674,2494,1797,2411,1519,1610,1824,1415,1320,3276,1745,2693,1932,1359,1189,2649,1089,2042,1428,2838,1326,1423,1153,1334,1027,2382,1216,2931,1044,1309
apart union 0 39854012 1519 2931
1790,1672,2243,3424,1099,1082,4123,6248,4834,1367,2068,7438,3497,1260,1086,5516,1290,2836,1118,4178,1906,1095,1188,2968,1018,1478,969,3808,1004,1831,1784,2523
burst motion 0 39891560 1790 6248
2542,1506,1454,3915,2720,2001,2034,2166,1896,2379,1796,7053,1968,1722,1344,2320,1727,2787,1877,4845,1541,2080,2190,2631,1652,23365,4122,5069,2522,1632,3244,2666
burst full 0 39891560 2166 7053
1765,1797,1630,5205,1397,1877,1280,2870,1356,3862,1023,2301,1047,1199,1188,5378,2215,1416,1202,2733,2285,1376,1690,7504,3255,1151,1355,2810,2135,2447,2154,5302
burst union 0 39891560 1797 5378
reverse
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
1460,1163,4419,1224,4448,4519,807,4946,818,4992,2524,1094,817,855,814,2039,851,1018,699,2106,742,917,1820,918,919,3826,2975,1018,4904,1015,1618,888
near union 0 39842708 1094 4946
6154,5153,1960,2451,2803,2314,5876,6511,4530,1737,1478,4004,3859,3616,2341,1838,2915,1796,2570,3071,2092,1667,1335,3341,2234,4539,2488,3186,5291,3425,2696,3274
near full 0 39842708 2803 6154
3121,1302,1043,1409,1090,1271,1346,17856,3846,10028,4232,4006,1023,2155,1059,2484,1567,1161,917,1587,4056,1096,1875,1118,949,1981,1536,1069,852,3149,1792,1884
near motion 0 39842708 1536 10028
4184,3581,5254,1467,2014,3171,1261,1505,4318,1369,2311,2955,1986,1239,3077,1216,2653,1205,3145,3182,1058,3222,1071,1362,1102,3192,1189,1185,1155,2171,1029,1211
apart union 0 39854012 1505 4318
1351,3887,3523,1452,3274,1425,2931,1439,1352,1643,3550,2495,1374,1405,3966,2472,1447,3447,1562,4332,3134,4680,1371,5455,1655,1441,1413,1711,1376,2356,1303,2253
apart full 0 39854012 1655 4680
1255,1347,1444,6610,4074,4359,1092,1152,2795,4187,1007,3241,2029,1123,5806,1129,4043,2577,1020,3265,1571,5113,5532,4193,1002,2870,3344,1129,1112,1109,1022,1227
apart motion 0 39854012 1571 5806
3798,1155,1034,5104,3517,1195,1239,5206,2090,3488,1030,4714,5182,1906,3548,8926,1201,1318,2099,4843,5284,3631,1552,3322,1147,1356,2567,6273,3877,1511,3157,7340
burst union 0 39891560 3157 7340
1432,5436,1337,2273,1675,1445,1305,2178,1384,1286,1313,2123,3388,2322,1332,5126,1371,2819,1813,2677,1463,2269,2539,4063,3193,4476,1444,3971,1363,2777,3629,6150
burst full 0 39891560 2178 5436
3765,1366,1413,4708,1133,1533,4224,4325,1375,2185,1117,3947,1199,2304,2154,5179,1104,5409,1064,7398,1020,2097,4615,4258,4063,8314,977,4212,1066,1201,4108,2988
burst motion 0 39891560 2185 7398
bnormal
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
3532,2774,1169,1107,1246,1044,5101,1273,1082,950,774,2279,811,4857,777,942,3891,1327,773,948,1751,1012,743,884,725,873,1717,1296,819,5350,771,887
near bounds 0 39842708 1044 5101
4349,4653,1644,5326,1790,2654,7265,3082,1371,4394,4380,3660,3060,5546,4532,1825,4605,2275,2321,2813,1511,1696,1685,1752,1585,2409,1523,1768,1982,2527,1960,3399
near full 0 39842708 2409 5546
931,1836,1194,1318,2837,1674,1079,3541,1970,2564,3169,4553,914,1720,1013,1276,1969,3154,2441,1103,993,1154,943,1165,3835,1802,2365,2043,932,2600,1122,1361
near union 0 39842708 1674 3835
2032,83261,1481,2524,2145,3377,3065,3229,5162,3383,2077,1935,1241,3758,1720,3098,3987,3946,996,1443,1106,2313,2500,2453,1852,1083,2135,1201,2536,1081,2056,1503
apart bounds 0 39854012 2135 5162
2456,2531,3968,4264,3157,3294,2100,5104,3366,2195,3613,2515,2426,2363,1582,1991,2485,2847,3528,2750,4632,2418,1775,3170,1328,3203,2130,3325,2251,1547,1753,1942
apart full 0 39854012 2485 4632
2547,2110,1760,2691,2673,2126,1017,1092,4891,1256,1152,1129,1286,3021,994,1671,1179,2853,1609,1393,1297,2351,1187,2839,3642,1669,1406,1220,2750,1427,988,1089
apart union 0 39854012 1427 3642
1035,2901,1623,4577,2535,2803,989,2780,1192,1181,1023,4057,2227,2399,2646,3530,1657,1112,3234,2451,2546,1685,4827,3621,2415,2414,1307,11956,2180,2745,2723,6595
burst bounds 0 39891560 2451 6595
1493,1500,1590,3592,3384,1494,1753,3088,1504,1408,1555,3513,2470,1884,2108,2346,6246,1803,1508,2964,2185,2791,1844,2512,3071,1600,1488,4022,3136,3503,1372,4553
burst full 0 39891560 2108 4553
2595,1242,1031,2417,1826,1403,983,2933,1885,2097,2267,5728,1158,1167,1333,3494,1679,1635,1005,4058,2623,4091,1377,3269,1663,1061,2406,3366,1133,1228,1246,3240
burst union 0 39891560 1679 4091
breverse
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
2077,3626,5417,1809,3161,3014,827,2798,1635,2203,859,968,1363,910,2002,890,2162,1816,822,1005,765,1015,1428,991,759,994,1864,2201,707,918,1035,926
near union 0 39842708 1035 3626
4858,4427,1631,2263,2434,2327,2559,2581,1801,1646,1504,3097,2578,2588,2618,3612,2789,1461,2866,2841,2418,2584,3044,1762,1241,1298,1288,1669,1545,1884,1569,1922
near full 0 39842708 2327 4427
2220,1500,2667,6646,2833,3619,1307,1800,3701,3706,2095,1429,876,2084,1485,5106,896,1063,1370,2238,907,3091,902,1461,2142,1260,1458,1315,1228,1112,801,1779
near bounds 0 39842708 1485 5106
2892,2002,1238,2027,1544,1586,2489,3437,2103,1936,1027,1233,2054,3153,3942,2208,1792,1738,1015,4093,1783,1214,5598,5821,5928,2194,3173,1137,1000,2397,1827,1176
apart union 0 39854012 2002 5821
2388,1573,5084,2237,1839,4071,2175,2394,3417,1666,1524,1663,2872,3464,3716,4152,2444,2011,1825,3984,2690,1373,2431,1392,1320,3676,2592,1696,2021,2171,1468,2480
apart full 0 39854012 2237 4152
1154,3561,2645,1544,3307,1702,3557,1774,2431,2127,3587,3317,1163,2416,1176,1558,1059,1271,4054,2356,2217,3025,2173,1225,2881,1039,3166,1061,1252,3302,1482,1392
apart bounds 0 39854012 2127 3587
2654,2576,2771,4504,1815,2986,5583,5428,2360,2195,3059,5601,2827,2222,2988,4254,2264,2536,1453,3840,3500,2454,1178,4301,2268,3609,1286,3835,2150,2477,1935,5559
burst union 0 39891560 2654 5583
3220,2650,1620,3552,2096,1598,3129,3148,2529,1521,1784,4010,1658,2092,3555,3132,12873,1375,1485,2518,3052,1671,1802,4065,2407,1606,2897,2832,1297,1976,2017,3776
burst full 0 39891560 2407 4065
1030,1695,996,3415,1387,1321,1034,3430,1511,1269,944,3526,2013,2472,2500,4784,1516,2288,1957,2710,1098,1096,1277,2966,1270,3106,1610,2780,1239,1151,2154,2183
burst bounds 0 39891560 1610 3526
check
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
898,3361,886,2193,3370,1034,2463,1725,4210,4551,2319,1532,978,2449,1322,1545,10382,4756,4736,1905,3383,985,1162,2263,2260,1350,6721,3747,4102,1607,1477,1388
near motion 0 39842708 2193 6721
10990,14678,13761,29902,14121,5697,26667,6458,2482,4903,2959,13987,2811,6189,1956,7530,3985,9090,3767,2173,3488,2829,2630,2981,1634,1983,7119,4090,2428,8045,28816,11781
near full 0 39842708 4903 28816
1254,3893,3306,12746,1263,3548,4842,4505,4118,10135,3247,3926,1441,1994,3135,11547,1875,3313,1025,6576,3887,5496,1023,4291,3043,2890,8834,6947,2844,2883,2109,9862
near union 0 39842708 3313 11547
1421,5353,1921,2948,2990,6712,5545,8306,1176,6646,4178,19131,5521,2160,3188,8129,6382,1832,6088,5185,3329,6380,2896,4397,3892,2258,5701,2575,1123,1486,1163,1873
apart motion 0 39854012 3329 8306
4026,7732,2069,5638,14082,6180,8503,5858,5007,3003,2982,2947,4359,4656,6489,4163,1878,4858,4795,1948,5727,8810,8248,1830,5701,1695,3175,2474,5066,5178,4990,1464
apart full 0 39854012 4795 8810
1484,2955,1740,1188,2729,1580,9713,3573,3108,2760,2673,3238,2016,3504,1214,2585,1065,2342,1134,3612,1224,1663,4400,1343,3463,2124,3638,3942,1569,1713,2688,3998
apart union 0 39854012 2585 4400
1095,2739,4476,3525,6492,4208,3576,9849,1949,2219,1792,6798,2193,2757,1577,7032,1287,7831,5245,3500,1047,3297,3031,4179,1126,1828,4512,3286,1047,1349,4718,2517
burst motion 0 39891560 3031 7831
1406,4818,1932,4787,2379,1554,1672,5965,3063,3204,2477,2948,2062,5212,6667,7273,1376,2057,3255,6267,4093,3174,2061,2833,2688,3943,3316,5835,4347,2135,4541,3127
burst full 0 39891560 3127 6667
1340,1274,2502,6774,3913,2453,1273,3344,1042,3307,1371,3935,2070,2972,1342,2326,1275,3174,1521,6538,1282,1561,3109,2421,3208,1348,2119,4200,1303,3528,1313,3832
burst union 0 39891560 2326 6538
*/
