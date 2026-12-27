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
const hooked=candidate.replace('    const savedFn','    if(count>limit)return;\n    const savedFn').replace('fn = savedFn;', 'limit=got; fn = savedFn;')
const unhook=cut('  const unqueueCrack','  let head =').replace('crkQueued[n] = 0;', 'crkQueued[n] = 0; if(ST[n]===3)limit++;')
const settle=cut('    ST[n] = 3;\n    RQ[rb2]', '    const o = n * 3,\n      F = Bd.where')
assert(settle.length<200&&settle.includes('rb2 ='))
function build(fix){return Function('count','free','reuse','stale','pad','reads','action',`
const MAXP=56000,arr=()=>new Float32Array(128),ST=arr(),TY=arr(),AGE=arr(),RT=arr(),MS=arr(),H=arr(),Q=arr(),X=arr(),V=arr(),W=arr(),OWN=[],crkQueued=arr(),act=[0],crkPrev=new Int32Array(64).fill(-1),crkNext=new Int32Array(64).fill(-1),rn=()=>0,Math=Object.create(globalThis.Math),q2={set(){}},v9={set(x,y,z){Object.assign(this,{x,y,z});return this},applyQuaternion(){return this},length(){return Math.hypot(this.x,this.y,this.z)}}
Math.random=()=>.5
let used=32,limit=8,crkFirst=-1,crkLast=-1
const Bd={act:100,tm:{array:arr()},at:{},fresh:0}
for(const k of 'ABCDPQ')Bd.at['i'+k]={array:arr()}
` +(unhook+pre.replace('ST[n] = 0;', 'if(ST[n])limit++;ST[n] = 0;').replace('fn = 0;\n    for','limit=8; fn = 0;\n    for')+'function rest(n){'+settle+'limit++;}'+(fix?hooked:candidate)).replace(/= (FR|RQ)\[([^\]]+)\];/g,'= (reads.n++, $1[$2]);')+`
ST.fill(1);ST[0]=2;MS[0]=800;H[0]=1;H[1]=count>=4?1:.5;H[2]=count===8?1:.5;Q[3]=1
for(let i=1;i<=free;i++)ST[i]=0
fn=16;for(let i=0;i<16;i++)FR[i]=15-i;if(!stale){fn=free;for(let i=0;i<free;i++)FR[i]=free-i}
ra=RQ.length-2;rb2=ra
function queue(i){RQ[rb2]=i;rb2=(rb2+1)%RQ.length}
for(let j=0;j<pad;j++)queue(15);queue(15);ST[14]=3;crkQueued[14]=1;queue(14)
for(let j=0;j<reuse;j++){ST[9+j]=3;queue(9+j);queue(9+j)}
for(let j=0;j<16;j++){const c=16+j;act.push(c);ST[c]=2;crkQueued[c]=1;H[3*c]=H[3*c+1]=H[3*c+2]=1;unqueueCrack(c);Bd.split(c)}
reads.before=reads.n
if(action==='kill')kill(13)
if(action==='unlock')unqueueCrack(14)
if(action==='settle')rest(13)
if(action==='smaller')H[2]=.5
if(action==='refill'){refill();for(let i=9;i<=13;i++)ST[i]=0}
if(action==='miss')ST[13]=0,FR[fn++]=13
Bd.split(0)
return {act,mass:act.reduce((a,i)=>a+MS[i],0),fresh:Bd.fresh,fn,ra,used,ST,X,V,Q,H,W,TY,AGE,RT,MS,at:Bd.at,tm:Bd.tm}
`)}

console.log(process.version)
for(const pad of [0,4096,200000])for(const action of ['none','kill','unlock','settle','smaller','refill','miss']){
 const x={n:0},y={n:0},args=[8,3,4,false,pad]
 const a=build(false)(...args,x,action),b=build(true)(...args,y,action)
 assert.equal(x.before,16*y.before)
 if(action==='miss')assert.notDeepEqual(a.act,b.act)
 else assert.deepEqual(a,b)
 assert.equal(a.act.length-16,action==='none'?1:action==='smaller'?4:8)
 console.log(pad,action,x.before,y.before,x.n,y.n,a.act.length,b.act.length)
}
/*
M7 连续预约失败，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接自有 1d2f8ee。
基线根目录 node reports/night/gpt/m7-retry/verify.cjs game/bldg.js
独立包替换脚本路径。下方原始输出依次为过期前缀、恢复动作、前16次读取数（单遍预约/加上限）、含第17次读取数（同顺序）、两方案活跃数。
16个不同活动母块依次解锁申请8槽，仅3空闲与4可回收。预约失败记录可用数上限，释放、解锁静止件、入回收队列放宽上限，重填重置。三档前缀共18组正常返回字段一致，含改小请求。3个故意漏报释放的反例均错过分裂。前16次队列读减93.75%，不是帧时间。首次重填夹具忘记回收队列已清，修为8个空槽。扩展母块时原64元素向量越界，改128后通过。
仅缩小状态与提取函数，队列按56000容量，模拟独立解锁与落定入队片段，未执行完整调度或1.2毫秒预算，真实帧可能只处理一个任务。未审完外部写入和回收状态转换，不交游戏补丁。后续审计上限失效入口和静止母件再入队情形。无实机数据。
v24.24.0
0 none 208 13 221 13 17 17
0 kill 208 13 221 26 24 24
0 unlock 208 13 220 25 24 24
0 settle 208 13 222 27 24 24
0 smaller 208 13 214 19 20 20
0 refill 208 13 222 27 24 24
0 miss 208 13 221 13 24 17
4096 none 65744 4109 69853 4109 17 17
4096 kill 65744 4109 69853 8218 24 24
4096 unlock 65744 4109 69852 8217 24 24
4096 settle 65744 4109 69854 8219 24 24
4096 smaller 65744 4109 69846 8211 20 20
4096 refill 65744 4109 65758 4123 24 24
4096 miss 65744 4109 69853 4109 24 17
200000 none 3200208 200013 3400221 200013 17 17
200000 kill 3200208 200013 3400221 400026 24 24
200000 unlock 3200208 200013 3400220 400025 24 24
200000 settle 3200208 200013 3400222 400027 24 24
200000 smaller 3200208 200013 3400214 400019 20 20
200000 refill 3200208 200013 3200222 200027 24 24
200000 miss 3200208 200013 3400221 200013 24 17
*/
