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
function stage(shared){
 const lists=Array.from({length:shared?1:2},()=>({A:array(),id:new Uint16Array(N),n:0}))
 let bytes=0
 function step(){
  for(const p of lists){
   const old=p.n
   let n=0
   for(let i=0;i<N;i++){
    if(D[4*i]<=0||(!shared&&(p===lists[0]?B[4*i+3]<.5:B[4*i+3]>.5)))continue
    const j=n++,full=j>=old||p.id[j]!==i||flags[i]===2
    if(!full&&!flags[i])continue
    p.id[j]=i
    for(let k=full?0:4;k<6;k++){
     const a=S[k],b=p.A[k],x=i*4,y=j*4
     b[y]=a[x];b[y+1]=a[x+1];b[y+2]=a[x+2];b[y+3]=a[x+3]
    }
    p.A[6][j]=S[6][i];bytes+=full?100:36
   }
   p.n=n
  }
 }
 function verify(cnt){
  for(let t=0;t<2;t++){
   const p=lists[shared?0:t],v=new Float32Array(p.A[1].buffer)
   let c=0
   for(let j=0;j<p.n;j++){
    if(shared&&(t?v[j*4+3]>.5:v[j*4+3]<.5))continue
    if(p.id[j]!==ids[t][c])throw Error('order')
    for(let k=0;k<7;k++){
     const w=widths[k]
     for(let r=0;r<w;r++)if(p.A[k][j*w+r]!==ref[t][k][c*w+r])throw Error('attribute')
    }
    c++
   }
   assert.equal(c,cnt[t])
  }
  return shared?2*lists[0].n:cnt[0]+cnt[1]
 }
 return {step,verify,bytes:()=>bytes}
}
function ends(cap,unsafe=false){
 const A=widths.map(w=>new Uint32Array(cap*w)),id=new Uint16Array(cap)
 let left=0,right=cap,bytes=0,skip=false
 function step(){
  let l=0,r=cap
  for(let i=0;i<N;i++)if(D[i*4]>0){
   const v=B[i*4+3]
   if(!(v<.5))l++
   if(!(v>.5))r--
  }
  skip=l>r
  if(skip){if(!unsafe){left=0;right=cap}return}
  let a=0,b=r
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
   if(!(v>.5)){push(i,b,b>=right);b++}
  }
  left=l;right=r
 }
 function verify(cnt){
  if(skip){assert(cnt[0]+cnt[1]>cap);return 2*N}
  assert.deepEqual([left,cap-right],cnt)
  for(let t=0;t<2;t++){
   const j=t?right:0
   for(let c=0;c<cnt[t];c++)if(id[j+c]!==ids[t][c])throw Error('order')
   for(let k=0;k<7;k++){
    const w=widths[k]*4
    if(Buffer.compare(Buffer.from(A[k].buffer,j*w,cnt[t]*w),Buffer.from(ref[t][k].buffer,0,cnt[t]*w)))throw Error('stale')
   }
  }
  return left+cap-right
 }
 return {step,verify,bytes:()=>bytes}
}
for(const unsafe of [true,false]){
 const m=ends(N,unsafe);D.fill(1);B.fill(1);flags.fill(0)
 m.step();m.verify(reference())
 B[3]=.5;S[4][0]++;m.step();assert.equal(m.verify(reference()),2*N)
 B[3]=1;m.step()
 if(unsafe)assert.throws(()=>m.verify(reference()),/stale/)
 else m.verify(reference())
 console.log('overflow invalidation',unsafe?'stale caught':'pass')
}
for(const ties of [0,10,35,50,100]){
 const models=[stage(false),ends(N),ends(63000)],results=models.map(()=>({draw:0,fallback:0,us:[]}))
 for(let i=0;i<N;i++){S[0][i*4]=i;D[i*4]=i%4?1:0;B[i*4+3]=Math.floor(i/4)%100<ties?.5:i%3?1:0}
 for(let f=0;f<30;f++){
  flags.fill(0)
  for(let j=0;j<2800;j++){const i=(17*j+f*31)%N;flags[i]=1;S[4][4*i]=f}
  for(let j=0;j<300;j++){const i=process.argv.includes("--tail")?N-1-(f*163+j)%N:(f*163+j)%N;flags[i]=2;D[i*4]=D[i*4]?0:1;B[i*4+3]=(j+f)%100<ties?.5:(j+f)%2;S[2][4*i]=f+1}
  const cnt=reference()
  for(let j=0;j<3;j++){
   const k=(j+f)%3,m=models[k],q=results[k],t=performance.now()
   m.step()
   if(f>=6)q.us.push(Math.round((performance.now()-t)*1000))
   q.draw+=m.verify(cnt)
   if(k&&cnt[0]+cnt[1]>(k===1?N:63000))q.fallback++
  }
 }
 results.forEach((q,k)=>{console.log(q.us.join(','));console.log(ties,k,q.draw,q.fallback,models[k].bytes(),q.us.sort((a,b)=>a-b)[11])})
}
/*
M7/M4 Astra，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接本人 9f16795。
node reports/night/gpt/m7-two-ends/verify.cjs game/bldg.js game/city.js
raw 从头翻转，随后增加 --tail 从尾翻转。双网格各自保持升序，预数两类，左类从0起，右类从容量减右类数起。0 双独立56000，1 共56000，2 共63000。相对双份原型额外缓冲分别省5712000及4998000字节（每槽100属性+2索引），不含源数组。每组30步，56000槽初始四分之一空，2800动态写和300占用翻转，轮换顺序。表列为目标双类百分比、模式、累计模拟提交实例、溢出帧、CPU复制字节、后24步中位微秒，前行原样本。只计压实，溢出仅预数，假定原双网格提交2N，未执行GPU回退，不能比较溢出时耗。未溢出逐项核对顺序及七属性。
单独边界试验证明超容帧跳过复制后须作废两端缓存，否则恢复时漏掉上帧动态写。无双类时头部翻转少复制19.3%，尾部翻转反增至4.09倍。尾部变动会平移整段右类。35%压力下56000全溢出，63000无溢出，100%均溢出。未测真实分布、WebGL动态偏移或帧率。暂不推荐集成，无游戏补丁。后续测右类保留余量固定起点。
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
overflow invalidation stale caught
overflow invalidation pass
1580,1229,1589,1505,1352,1617,1625,1125,1649,1198,1736,1165,1526,1164,1900,1873,1323,1574,1602,1248,1900,1234,1451,1264
0 0 1249888 0 103509048 1505
1426,1736,1284,1332,1685,1294,1264,1302,1318,1427,1468,1273,1373,1254,1454,1328,2066,1289,1267,1230,1558,1302,1303,1278
0 1 1249888 0 83569088 1303
1959,1369,1711,1585,1574,1433,1557,1555,2433,1542,1384,1779,1386,1413,1835,1392,1582,1661,1453,1413,1679,1298,1488,1454
0 2 1249888 0 83569088 1542
2365,2487,2305,2353,2278,2505,2278,2779,2999,2396,2319,2297,2236,2713,3535,2393,2395,2188,2182,2407,2219,2131,2135,2220
10 0 1373994 0 132519068 2319
1583,1338,1599,1398,1338,1886,1807,1381,1376,1405,1347,1771,1657,1308,1575,1415,1388,1436,1917,1543,1536,1556,1356,1700
10 1 1373994 0 89054184 1436
1338,1366,1377,1384,1369,1536,1408,1318,1806,1587,1305,1403,1359,1367,3446,1352,1365,1351,1554,1550,1523,1309,1305,1680
10 2 1373994 0 89054184 1369
3367,1972,2677,3111,2947,2658,3460,2657,2760,2682,2884,2796,2710,2648,2602,3400,2793,1758,3317,2802,2830,2782,2573,2975
35 0 1689115 0 158163340 2782
173,344,207,171,179,187,187,245,187,185,169,465,224,220,169,170,168,427,204,215,204,185,170,172
35 1 3360000 30 0 187
1716,1541,1490,1700,1723,1523,1827,1568,1788,2000,1536,1653,1749,1658,1587,1531,1522,1533,1744,1758,1514,1740,1761,1723
35 2 1689115 0 100926060 1658
2969,3289,4003,3497,2991,3115,3363,3044,4124,2875,3275,2941,1756,3101,2913,3032,3316,3595,3041,4792,2901,3036,3358,3321
50 0 1878324 0 177445640 3101
204,173,175,247,174,175,192,212,219,172,172,190,174,271,185,187,172,188,229,172,226,191,173,174
50 1 3360000 30 0 185
1848,1773,2019,1840,1791,1831,2686,1972,1884,1648,1723,1943,779,2151,2452,1907,1630,1622,1598,1923,1596,1865,1771,2281
50 2 1878324 0 105139240 1840
4082,5459,4373,5158,4027,4138,4436,3745,3777,3720,3832,4189,5444,3824,3637,3572,3576,3596,4268,3724,3948,3852,3890,3670
100 0 2499776 0 241026088 3852
192,217,208,179,178,217,178,177,331,179,288,274,196,177,191,178,177,223,222,177,178,221,178,192
100 1 3360000 30 0 191
182,177,256,177,239,214,177,177,178,232,177,177,183,176,448,201,176,177,223,218,205,183,204,251
100 2 3360000 30 0 183
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
overflow invalidation stale caught
overflow invalidation pass
709,617,403,553,441,463,418,467,524,511,521,478,423,435,717,690,660,524,473,542,457,459,693,695
0 0 1249800 0 11343900 511
1388,1254,1037,968,926,929,1159,1043,1310,998,1188,1209,895,1209,919,1125,1032,999,973,945,1288,1524,1154,1162
0 1 1249800 0 46442272 1043
1548,1496,1386,1045,975,1017,1003,1463,1192,1085,1239,997,950,909,1544,1020,1115,1183,1149,1051,1013,1231,937,1562
0 2 1249800 0 46442272 1085
767,966,851,834,1001,917,752,1205,775,855,859,774,868,1231,865,880,806,1014,885,902,947,1155,999,825
10 0 1374570 0 12418540 868
1319,1171,1070,1355,1595,1113,1633,1212,1576,1419,1222,1340,1393,1035,1845,2034,1619,1079,1104,1318,1288,1135,1642,1114
10 1 1374570 0 54975744 1318
1137,1753,1262,1237,1603,1198,1057,1240,1284,1065,1177,1027,1116,1153,1064,1754,1356,1031,1134,1159,1906,1117,1355,1127
10 2 1374570 0 54975744 1159
864,937,1067,845,816,868,927,923,817,1056,795,823,1835,892,938,1385,890,923,1666,1201,1022,1348,924,927
35 0 1691316 0 15504340 924
394,189,173,254,234,189,382,202,189,171,171,171,187,450,234,207,251,283,171,171,241,172,171,172
35 1 3360000 30 0 189
2196,2024,3492,2349,1439,1404,1747,1643,1430,778,1509,1417,1616,1613,1691,1634,1308,1716,2154,1522,1307,1547,1414,2616
35 2 1691316 0 74441812 1613
979,10017,1015,789,1007,919,1077,827,843,1105,1078,1142,933,1180,1076,1071,997,1138,1374,972,1060,1034,1222,1389
50 0 1880432 0 17252800 1060
175,202,175,191,298,175,190,174,242,220,237,174,176,227,176,551,271,174,194,175,320,232,173,174
50 1 3360000 30 0 190
1581,1638,1671,1539,2152,1660,1424,1567,1546,2461,1818,1429,1755,1796,2075,1932,1575,1655,6852,1582,2201,1775,1770,1524
50 2 1880432 0 89316064 1660
941,1082,944,1221,1431,1005,1326,973,1278,1089,1327,1700,1064,1026,1034,1510,1303,1011,1054,1217,1221,1211,1229,1083
100 0 2499600 0 22687800 1089
300,224,179,180,179,247,200,179,204,486,178,186,192,177,178,178,177,248,600,228,261,194,177,192
100 1 3360000 30 0 192
178,177,237,344,261,180,226,177,280,298,238,179,181,177,178,177,176,178,177,177,246,381,176,322
100 2 3360000 30 0 179
*/
