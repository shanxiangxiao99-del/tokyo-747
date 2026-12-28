// M4 + M7 | node verify.cjs game/bldg.js game/city.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
const lines=(a,b)=>src.split('\n').slice(a-1,b).join('\n')
for(const N of [6000,15000,56000]){
 const cap=N*9/8
 const ST=new Uint8Array(N),crkQueued=new Uint8Array(N),vec=()=>new Float32Array(N*4)
 const Bd={at:Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map(k=>[k,{array:vec()}])),tm:{array:vec()}}
 const ctx={MAXP:N,Bd,ST,crkQueued,G:{t:7},OWN:Array(N),unqueueCrack:n=>crkQueued[n]=0}
 for(const k of ['X','H','Q','V','W','TY','AGE','RT','MS'])ctx[k]=vec()
 const D=Bd.at.iD.array,B=Bd.at.iB.array
 const good=[0,0,0],naive=[0,0,0]
 function adjust(n,s,arr){
  if(!(D[n*4]>0))return
  const w=B[4*n+3]
  if(!(w<.5))arr[0]+=s
  if(!(w>.5)){arr[1]+=s;if(n<N/2)arr[2]+=s}
 }
 function remove(n){adjust(n,-1,good);adjust(n,-1,naive)}
 function add(n){adjust(n,1,good);adjust(n,1,naive)}
 const code=lines(243,350).replace('used = Math.max','adjust(n,-1,good);used = Math.max').replace('ST[n] = st;','add(n);ST[n] = st;').replace('unqueueCrack(n);','remove(n);unqueueCrack(n);')
 const api=Function('ctx','adjust','good','remove','add','const {'+Object.keys(ctx)+'}=ctx;let used=0,head=0;'+code+';return {piece,kill,settle(n){'+lines(2423,2425)+'},reset(){'+lines(3065,3072)+'}}')(ctx,adjust,good,remove,add)
 const b={x:1,z:0,c:1,s:0,w:2,d:3,h:4,sd:1,a:0,y0:0,fh:3,burn:0,brk:0}
 function birth(st){b.st=st;return api.piece(b,1,0,0,0,1,1,1,1,2,0)}
 function check(label){
  const ref=[0,0,0]
  for(let i=0;i<N;i++)if(D[i*4]>0){
   const w=B[4*i+3]
   ref[0]+=Number(w>=.5);ref[1]+=Number(w<=.5);ref[2]+=Number(i<N/2&&w<=.5)
  }
  assert.deepEqual(good,ref)
  console.log(N,label,ref.join(','),naive.join(','),ref[0]+ref[1]>cap,naive[0]+naive[1]>cap)
 }
 for(let i=0;i<N;i++)assert.equal(birth(i<N/8?.5+2**-27:i%2),i)
 assert.equal(birth(0),-1);check('full')
 for(let i=0;i<N;i++)api.settle(i)
 crkQueued[0]=1;assert.equal(birth(0),1);check('reclaim')
 assert.equal(good[0]+good[1],cap-1);assert(naive[0]+naive[1]>cap)
 for(let i=2;i<2+N/4;i++)assert.equal(birth(.5),i)
 check('replace')
 api.kill(3);api.kill(3);assert.equal(birth(1),3);check('free')
 api.reset();good.fill(0);check('reset')
 // Removing an old type after reset must test visibility, since iB survived.
 for(let i=0;i<N;i++)assert.equal(birth(0),i)
 check('refill')
 let seed=747,failed=0
 const rand=()=>seed=(Math.imul(1664525,seed)+1013904223)>>>0
 for(let j=1;j<=100000;j++){
  const i=rand()%N,k=rand()>>>28
  if(k<3)api.kill(i)
  else if(k<9){if(ST[i])api.settle(i)}
  else if(birth([0,.5,1,.5-2**-27][rand()>>>30])<0)failed++
  if(j%5000===0)check(j)
 }
 console.log('rejected',N,failed)
}
/*
M7/M4 Astra，main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。接本人 2aecb37，补测实际生命周期对增量计数的影响。
node reports/night/gpt/m7-lifecycle/run.cjs game/bldg.js
提取 put、crack、slot、piece、kill、落定入队及重置片段，数组、取消裂纹和建筑参数为替身。首次提取多取2426行导致语法错误，改为2423–2425。raw 为定点测试，final 追加固定种子各10万混合操作，每5000次对照全扫。输出为容量、步骤、全扫三计数（左、右、前半右）、朴素计数、两者是否超出原型容量9/8。正确增量值逐检查点断言等于全扫。朴素方案只记成功出生和kill，故意不扣覆盖及不清重置，重置后偏差累计。
56000池满，跳过排队的0号后直接复用1号，实际62999，朴素63001，错误触发63000上限。建议成功slot后、put前先按旧iD.x和iB.w扣旧贡献，写后按Float32实值加回；kill清宽前扣，重置同步清零，失败不动。三档共78个检查点通过。混合阶段无分配失败，定点另测满池拒绝。仅原型风险，非主线缺陷。未跑整局、GPU及真实输入分布，无游戏补丁。
6000 full 3375,3375,1875 3375,3375,1875 false false
6000 reclaim 3374,3375,1875 3375,3376,1876 false true
6000 replace 3750,3751,2251 4875,4876,3376 true true
6000 free 3750,3750,2250 4875,4875,3375 true true
6000 reset 0,0,0 4875,4875,3375 false true
6000 refill 0,6000,3000 4875,10875,6375 false true
15000 full 8438,8437,4687 8438,8437,4687 false false
15000 reclaim 8437,8437,4687 8438,8438,4688 false true
15000 replace 9375,9376,5626 12188,12188,8438 true true
15000 free 9375,9375,5625 12188,12187,8437 true true
15000 reset 0,0,0 12188,12187,8437 false true
15000 refill 0,15000,7500 12188,27187,15937 false true
56000 full 31500,31500,17500 31500,31500,17500 false false
56000 reclaim 31499,31500,17500 31500,31501,17501 false true
56000 replace 35000,35001,21001 45500,45501,31501 true true
56000 free 35000,35000,21000 45500,45500,31500 true true
56000 reset 0,0,0 45500,45500,31500 false true
56000 refill 0,56000,28000 45500,101500,59500 false true
6000 full 3375,3375,1875 3375,3375,1875 false false
6000 reclaim 3374,3375,1875 3375,3376,1876 false true
6000 replace 3750,3751,2251 4875,4876,3376 true true
6000 free 3750,3750,2250 4875,4875,3375 true true
6000 reset 0,0,0 4875,4875,3375 false true
6000 refill 0,6000,3000 4875,10875,6375 false true
6000 5000 1467,5517,2750 6464,11706,6777 true true
6000 10000 2417,5224,2603 7732,12558,7202 true true
6000 15000 3155,4929,2476 8935,13352,7613 true true
6000 20000 3629,4772,2397 10078,14257,8052 true true
6000 25000 3947,4670,2332 11132,15165,8503 true true
6000 30000 4172,4608,2300 12203,16120,9016 true true
6000 35000 4278,4562,2284 13218,17078,9493 true true
6000 40000 4327,4537,2263 14106,17967,9921 true true
6000 45000 4423,4514,2273 15080,18884,10417 true true
6000 50000 4422,4526,2264 15978,19828,10892 true true
6000 55000 4482,4545,2244 16923,20788,11326 true true
6000 60000 4489,4568,2266 17821,21727,11818 true true
6000 65000 4523,4475,2224 18713,22549,12222 true true
6000 70000 4529,4465,2227 19608,23465,12669 true true
6000 75000 4574,4439,2192 20589,24372,13107 true true
6000 80000 4549,4494,2250 21525,25371,13613 true true
6000 85000 4526,4479,2233 22452,26328,14120 true true
6000 90000 4496,4516,2250 23355,27256,14567 true true
6000 95000 4517,4538,2259 24282,28202,15044 true true
6000 100000 4481,4503,2260 25143,29031,15474 true true
rejected 6000 0
15000 full 8438,8437,4687 8438,8437,4687 false false
15000 reclaim 8437,8437,4687 8438,8438,4688 false true
15000 replace 9375,9376,5626 12188,12188,8438 true true
15000 free 9375,9375,5625 12188,12187,8437 true true
15000 reset 0,0,0 12188,12187,8437 false true
15000 refill 0,15000,7500 12188,27187,15937 false true
15000 5000 1629,14458,7220 13869,27983,16355 false true
15000 10000 2923,14035,7005 15325,28775,16752 true true
15000 15000 4121,13602,6798 16765,29497,17117 true true
15000 20000 5190,13256,6620 18135,30338,17512 true true
15000 25000 6062,12956,6483 19409,31167,17931 true true
15000 30000 6904,12694,6342 20732,32045,18369 true true
15000 35000 7572,12481,6262 21956,32949,18838 true true
15000 40000 8111,12306,6179 23034,33761,19248 true true
15000 45000 8625,12117,6069 24167,34622,19678 true true
15000 50000 9027,11948,5984 25232,35486,20140 true true
15000 55000 9382,11876,5943 26288,36415,20607 true true
15000 60000 9690,11798,5909 27317,37314,21042 true true
15000 65000 9947,11712,5861 28312,38152,21470 true true
15000 70000 10158,11600,5786 29276,39012,21880 true true
15000 75000 10351,11501,5745 30300,39914,22344 true true
15000 80000 10508,11475,5732 31296,40866,22836 true true
15000 85000 10644,11416,5710 32312,41779,23310 true true
15000 90000 10730,11418,5710 33253,42692,23778 true true
15000 95000 10838,11379,5681 34232,43588,24228 true true
15000 100000 10901,11350,5670 35122,44444,24669 true true
rejected 15000 0
56000 full 31500,31500,17500 31500,31500,17500 false false
56000 reclaim 31499,31500,17500 31500,31501,17501 false true
56000 replace 35000,35001,21001 45500,45501,31501 true true
56000 free 35000,35000,21000 45500,45500,31500 true true
56000 reset 0,0,0 45500,45500,31500 false true
56000 refill 0,56000,28000 45500,101500,59500 false true
56000 5000 1684,55448,27696 47200,102297,59875 false true
56000 10000 3187,54973,27463 48749,103068,60241 false true
56000 15000 4716,54443,27214 50340,103750,60600 false true
56000 20000 6194,53965,26976 51912,104523,60964 false true
56000 25000 7593,53492,26734 53424,105277,61370 false true
56000 30000 8998,53041,26521 54972,106082,61753 false true
56000 35000 10373,52579,26265 56493,106883,62120 false true
56000 40000 11598,52170,26065 57902,107585,62489 true true
56000 45000 12850,51731,25844 59341,108327,62857 true true
56000 50000 14038,51302,25628 60774,109066,63218 true true
56000 55000 15172,50950,25478 62158,109871,63635 true true
56000 60000 16267,50625,25315 63534,110655,64007 true true
56000 65000 17290,50268,25139 64839,111383,64369 true true
56000 70000 18321,49924,24960 66162,112153,64723 true true
56000 75000 19332,49592,24816 67496,112948,65166 true true
56000 80000 20308,49289,24669 68830,113792,65605 true true
56000 85000 21233,48969,24508 70142,114613,65990 true true
56000 90000 22099,48676,24380 71426,115410,66409 true true
56000 95000 23001,48383,24243 72711,116221,66807 true true
56000 100000 23788,48097,24106 73907,116964,67183 true true
rejected 56000 0
*/
