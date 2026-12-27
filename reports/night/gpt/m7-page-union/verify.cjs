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
  if(staticBits&&policy==="pages")for(let w=0;w<staticBits.length;w++)if(staticBits[w])dirty[w>>>8]=1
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
const body=src.slice(src.indexOf('  const kill ='),src.indexOf('  Bd.hid = []'))
for(const shape of ["near","apart","burst"]){let expected;for(const mode of (process.argv.includes("--reverse")?["union","full","old"]:["old","full","union"])){
  for(const a of S)a.fill(0)
  ST.fill(0)
  for(const i of all){ST[i]=1;D[i*4]=1;B[i*4+3]=[0,1,.5][i%3]}
  const Bd={stand:all.length,at:{iD:{array:D}}}
  const pool=Function('ST','Bd','MAXP','unqueueCrack','let fn=0;const FR=new Int32Array(MAXP);'+body+';return {kill,pop:()=>FR[--fn],size:()=>fn}')(ST,Bd,N,()=>{})
 const a=model(8192,8,4096,'slack',mode==='full'?'full':'pages')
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
 if(mode==='old'){assert.equal(a.stats.bad>0,shape!=='near');continue}
 assert.equal(a.stats.bad,0)
 if(expected===undefined)expected=bytes
 else assert.equal(bytes,expected)
}}
/*
M7/M4 Astra 供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。接本人 eb9785c。基线根目录运行
node reports/night/gpt/m7-page-union/verify.cjs game/bldg.js game/city.js game/fall.js
追加 --reverse 反序。原型56000槽，四分之一空。每步 kill 300，奇步留50到下一步，piece 跨类回填，rooms 3300候选及2800动态写入。三处提取主线函数或片段，合成输入与分配，裂纹队列替身。每8步全部可见。near 同页，apart 分页，burst 每四步散写。每组40步，首8步不计时。列为场景 策略 可见页首个属性失配累计次数 模拟上传总字节 step中位 P95微秒，前行原始样本。含页合并，不含登记、原写入、提交、核验或GPU。
old 组合原型只按出生和删除选页，动态块标记无法触发未选页的复制。仅同页测试会漏掉问题。union 将每32个256槽块对应的8192槽页并入，覆盖超过4页回退全扫。正反两轮与全扫的顺序、属性和模拟上传总量相符，中位较低但尾延时不稳定。主线未采用原型，无游戏补丁。下一步区分纯动态页与结构变化页以免重建排名。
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
898,2948,870,1511,1445,1161,694,850,1044,813,722,768,897,768,751,885,984,868,1289,1223,739,1132,669,804,625,782,836,1112,1379,3575,895,1184
near old 0 39842708 885 2948
1862,1584,1445,1319,1811,1530,1352,1524,1760,2218,2269,1553,1121,1320,1629,1810,1993,1379,1099,1193,1224,1854,1857,1224,1083,1193,1141,1349,1621,1389,1528,1415
near full 0 39842708 1445 2218
902,1482,1614,1336,948,1329,1037,1102,1085,1738,929,1591,996,1290,814,1159,978,1074,804,1132,1159,1022,1013,967,831,1288,1010,1562,1648,1766,823,1707
near union 0 39842708 1085 1738
1425,1496,1122,1113,752,1100,733,2838,803,1033,911,884,912,1226,1019,888,815,873,1530,1729,1035,899,1128,881,810,901,774,860,956,887,796,1262
apart old 153 39842708 911 1729
1319,1468,3358,1411,1421,1862,2232,1897,1350,1604,1343,1772,1435,1401,1852,1487,1487,1841,1468,2772,2104,1436,1726,1740,1710,1442,2274,1389,2185,1355,1236,1513
apart full 0 39854012 1487 2772
1699,1353,1210,1098,1406,1285,1600,2277,1111,1077,1021,2704,3050,1572,2630,1328,1405,1339,1021,1068,938,1097,967,1301,973,1482,1138,1037,1243,1393,1254,1552
apart union 0 39854012 1285 2704
1000,897,812,1213,1413,918,2651,1352,918,1030,1260,1061,1011,1052,802,1200,943,1431,878,1439,1156,1204,1116,1505,1002,932,793,1429,1133,1715,959,1398
burst old 123 39846380 1061 1715
1238,1269,1552,2540,1562,1491,2212,2439,1563,3796,1626,2585,1231,4025,2176,4028,1722,1621,2069,2498,2520,3591,1847,2485,1472,1435,1308,3397,1657,1458,1368,4476
burst full 0 39891560 1722 4028
4623,8250,2800,2259,1127,1738,3768,2416,1374,1675,1290,4807,991,1378,1085,2499,1141,1063,951,4654,1311,1394,1414,3938,1185,1465,1538,2670,1151,1069,968,2596
burst union 0 39891560 1414 4807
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
1501,2552,1328,793,1013,963,830,895,766,801,646,806,2899,846,681,792,909,850,660,1280,732,801,718,799,3062,1118,662,1342,763,1041,797,1005
near union 0 39842708 830 2899
1267,3334,1137,1204,1206,1268,1349,1739,1081,1175,1279,1740,1052,1857,1357,1674,1228,1180,1098,1296,1312,2134,1544,1263,1090,1172,1087,1217,1192,1352,1071,1266
near full 0 39842708 1263 2134
947,1107,1075,1227,1376,1541,948,1038,856,1095,811,1407,959,1032,1289,1230,981,1056,718,1300,1071,1090,905,1145,1045,1018,1341,4262,1814,1055,1061,965
near old 0 39842708 1061 1814
1375,1615,1153,2993,3865,2204,1762,1858,2429,1930,2588,2072,3476,1726,1053,1503,1382,1166,1125,1243,1957,2067,1056,1216,975,1095,1189,1928,1016,1145,1329,1206
apart union 0 39854012 1382 3476
2082,1241,1207,1483,2519,1347,1721,1252,2061,1366,1760,2152,2381,1490,1390,1689,1167,1643,1499,1534,1343,1362,1242,1518,1433,1639,1181,1358,1232,1420,1371,1179
apart full 0 39854012 1420 2381
1071,856,861,1258,820,1106,1471,2144,1715,1544,1449,2219,1569,3198,2049,1038,1111,1444,986,979,1093,984,1481,1339,745,1266,1322,874,785,874,887,1010
apart old 153 39842708 1106 2219
1618,1268,950,2284,1232,1496,1464,3129,1016,1522,1294,2604,973,1214,1060,2493,1033,1234,1112,2134,1403,1486,1273,3161,1109,1174,995,2624,1023,1095,1324,2561
burst union 0 39891560 1273 3129
1332,1509,1696,2282,1735,1598,1874,2337,1227,1403,1323,2042,1214,1361,1360,2389,1848,2260,1334,2322,1325,1369,1268,2190,1177,1403,1801,2785,2393,1449,1429,2372
burst full 0 39891560 1509 2393
826,836,935,1069,1069,805,736,1084,1091,1016,1205,1835,903,801,762,1179,705,820,1055,1353,842,994,813,1368,1702,830,961,1044,786,798,767,1340
burst old 123 39846380 935 1702
*/
