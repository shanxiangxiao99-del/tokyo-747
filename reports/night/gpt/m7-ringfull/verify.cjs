const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const s=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const anchor='    if (count < 2) return;\n'
assert.equal(s.split(anchor).length,2)
const pre=cut('  const put =','  const roomLeft')+cut('  const kill =','  Bd.hid')
const split=cut('  Bd.split =','  /* ---------- helpers on cells')
const reserve=`    const savedFn = fn, savedRa = ra;
    let got = 0;
    while (got < count) {
      const i = slot();
      if (i < 0) {
        fn = savedFn;
        ra = savedRa;
        return;
      }
      let j = 0;
      while (j < got && splitIds[j] !== i) j++;
      if (j === got) splitIds[got++] = i;
    }
    let child = 0;
`
const candidate='  const splitIds = new Int32Array(8);\n'+split.replace(anchor,anchor+reserve).replace('const m = slot();\n          if (m < 0 || m === n) return;', 'const m = splitIds[child++];')
assert(candidate.includes('splitIds[child++]'))
const push='    rb2 = (rb2 + 1) % RQ.length;'
const fix=push+`
    if (rb2 === ra) {
      // Full ring: keep the first entry for each resting slot, including locked slots.
      const seen = new Uint8Array(MAXP);
      for (let j = 0; j < RQ.length; j++) {
        const i = RQ[(ra + j) % RQ.length];
        if (ST[i] !== 3 || seen[i]) continue;
        seen[i] = 1;
        RQ[rb2] = i;
        rb2 = (rb2 + 1) % RQ.length;
      }
    }`
assert.equal(s.split(push).length,2)
if(process.argv[3])fs.writeFileSync(process.argv[3],s.replace(push,fix),{flag:'wx'})
const rest=cut('  const settle =','  const gx = V3()')
const job=cut('        const c = crkFirst;\n        unqueueCrack(c);','\n      }\n    }\n    trim();')
assert(job.includes('settle(c)'))
function run(safe,mode,size,start,gap,unlock=false){
 const code=cut('  const unqueueCrack','  let head =')+pre+(mode==='reserve'?candidate:split)+rest.replace(push,safe?fix:push)
 return Function('MAXP','start','gap','unit','unlock',`
const arr=()=>new Float32Array(128),ST=new Uint8Array(MAXP),TY=arr(),AGE=arr(),RT=arr(),MS=arr(),H=arr(),Q=arr(),X=arr(),V=arr(),W=arr(),OWN=[],crkQueued=new Uint8Array(MAXP),act=[],crkPrev=new Int32Array(64).fill(-1),crkNext=new Int32Array(64).fill(-1),rn=()=>0,q2={set(){}},v9={set(x,y,z){Object.assign(this,{x,y,z});return this},applyQuaternion(){return this},length(){return Math.hypot(this.x,this.y,this.z)}}
let used=16,crkFirst=0,crkLast=0,heaps=0
const heap=()=>heaps++,Bd={act:100,tm:{array:arr()},at:{},fresh:0,where:()=>null,pile:()=>0}
for(const k of 'ABCDPQ')Bd.at['i'+k]={array:arr()}
`+code+`
fn=0;ra=start;rb2=(ra+RQ.length-gap)%RQ.length
ST.fill(1);ST[0]=3;crkQueued[0]=1;TY[0]=1;MS[0]=800
H.fill(unit);Q[3]=1
ST[2]=ST[3]=ST[4]=3;crkQueued[4]=1
for(let j=0;j<RQ.length-gap;j++)RQ[(ra+j)%RQ.length]=[2,4,2,3,1][j%5]
for(let jobs=0;jobs<1;jobs++){
`+job+`
}
if(unlock)unqueueCrack(4);const order=[]
for(let n=slot();n>=0;n=slot()){order.push(n);ST[n]=2}
return {order,heaps,kids:act.length}
`)(size,start,gap,mode==='reserve'?1:.5,unlock)
}
console.log(process.version)
let total=0
for(const size of [16,6000,15000,56000])for(const start of [0,1,4*size-3])for(const gap of [1,2,5]){
 const a=run(false,'reserve',size,start,gap),b=run(true,'reserve',size,start,gap)
 assert.deepEqual(b,{order:[2,3,0],kids:0,heaps:1})
 assert.deepEqual(a.order,gap===1?[]:b.order)
 if(start===0&&gap===1)console.log(size,a,b)
 const c=run(false,'main',size,start,gap,true),d=run(true,'main',size,start,gap,true)
 assert.deepEqual(d.order,[2,4,3,0]);assert.deepEqual(c.order,gap===1?[]:d.order)
 total+=2
}
console.log({total})
/*
M7 回收环满时误判为空，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，承接自有 7872996 和 1d2f8ee。
基线根目录 node reports/night/gpt/m7-ringfull/verify.cjs game/bldg.js
独立包替换脚本路径，可追加新的临时文件路径输出候选。仅修改隔离副本。候选仅含环满处理，不包含预约。node --check、git apply --check 通过。
settle 写入后 rb2 与 ra 重合，slot 的循环直接退出。采用原始单次任务体、settle、slot、解锁与分裂，单位姿态和地形等替身，堆积仅计次数。两条路径各36组，四档容量、三种读指针起点、剩余1/2/5位置。其一主线单块不够拆，静止后再解锁4号；其二预约版八块不足，4号保持锁定。各12个满环用例旧返回空，候选按首次出现顺序返回2,4,3,0或2,3,0。其余48组可分配顺序一致。输出示例为预约组。
候选在满环时原地保序去重，保留静止锁定件，丢弃当时非静止记录。未证明旧记录日后重新静止的长期顺序。合成填充触发，主线实际频率未知。极致最坏一次扫224000项并分配56000字节，可能产生尖峰，暂不建议集成。下一步比较无整环扫描方案及长期复用。无实机数据。
v24.24.0
16 { order: [], heaps: 1, kids: 0 } { order: [ 2, 3, 0 ], heaps: 1, kids: 0 }
6000 { order: [], heaps: 1, kids: 0 } { order: [ 2, 3, 0 ], heaps: 1, kids: 0 }
15000 { order: [], heaps: 1, kids: 0 } { order: [ 2, 3, 0 ], heaps: 1, kids: 0 }
56000 { order: [], heaps: 1, kids: 0 } { order: [ 2, 3, 0 ], heaps: 1, kids: 0 }
{ total: 72 }
*/
