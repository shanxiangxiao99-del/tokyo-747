const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const s=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const patch=`    // Check availability without consuming slots or publishing partial children.
    {
      const seen = [];
      for (let j = fn - 1; j >= 0 && seen.length < count; j--) {
        const i = FR[j];
        if (ST[i] === 0 && !seen.includes(i)) seen.push(i);
      }
      for (let j = ra; j !== rb2 && seen.length < count; j = (j + 1) % RQ.length) {
        const i = RQ[j];
        if (ST[i] === 3 && !crkQueued[i] && !seen.includes(i)) seen.push(i);
      }
      if (seen.length < count) return;
    }
`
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
if(process.argv[3])fs.writeFileSync(process.argv[3],s.replace(split,candidate),{flag:'wx'})
function build(fix){return Function('count','free','reuse','stale','pad','reads',`
const MAXP=56000,arr=()=>new Float32Array(64),ST=arr(),TY=arr(),AGE=arr(),RT=arr(),MS=arr(),H=arr(),Q=arr(),X=arr(),V=arr(),W=arr(),OWN=[],crkQueued=arr(),act=[0],unqueueCrack=()=>{},rn=()=>0,Math=Object.create(globalThis.Math),q2={set(){}},v9={set(x,y,z){Object.assign(this,{x,y,z});return this},applyQuaternion(){return this},length(){return Math.hypot(this.x,this.y,this.z)}}
Math.random=()=>.5
let used=16
const Bd={act:100,tm:{array:arr()},at:{},fresh:0}
for(const k of 'ABCDPQ')Bd.at['i'+k]={array:arr()}
` +(pre+(fix===2?candidate:fix?split.replace(anchor,anchor+patch):split)).replace(/= (FR|RQ)\[([^\]]+)\];/g,'= (reads.n++, $1[$2]);')+`
ST.fill(1);ST[0]=2;MS[0]=800;H[0]=1;H[1]=count>=4?1:.5;H[2]=count===8?1:.5;Q[3]=1
for(let i=1;i<=free;i++)ST[i]=0
fn=16;for(let i=0;i<16;i++)FR[i]=15-i;if(!stale){fn=free;for(let i=0;i<free;i++)FR[i]=free-i}
ra=RQ.length-2;rb2=ra
function queue(i){RQ[rb2]=i;rb2=(rb2+1)%RQ.length}
for(let j=0;j<pad;j++)queue(15);queue(15);ST[14]=3;crkQueued[14]=1;queue(14)
for(let j=0;j<reuse;j++){ST[9+j]=3;queue(9+j);queue(9+j)}
Bd.split(0)
return {act,mass:act.reduce((a,i)=>a+MS[i],0),fresh:Bd.fresh,fn,ra,used,ST,X,V,Q,H,W,TY,AGE,RT,MS,at:Bd.at,tm:Bd.tm}
`)}
const old=build(false),next=build(2),guard=build(1)
let partial=0,same=0,blocked=0
console.log(process.version)
for(const stale of [false,true])for(const count of [2,4,8])for(let free=0;free<=count;free++)for(let reuse=0;reuse<=4;reuse++){
 const args=[count,free,reuse,stale,0],a=old(...args,{n:0}),b=next(...args,{n:0})
 assert.deepEqual(b,guard(...args,{n:0}))
 if(free+reuse>=count){assert.deepEqual(a,b);same++}
 else{
  blocked++;assert.deepEqual(b.act,[0]);assert.equal(b.fn,stale?16:free);assert.equal(b.ra,223998)
  if(a.mass>800){partial++;assert.equal(a.fresh,0);assert.equal(a.mass,800+800*(free+reuse)/count)}
  if(count===8&&free===3&&reuse===4)console.log(stale,a.act,a.mass,a.fresh,b.act,b.mass)
 }
 assert.equal(b.mass,800)
}
console.log({partial,same,blocked})
for(const pad of [0,4096,200000])for(const free of [3,4]){
 const x={n:0},y={n:0},args=[8,free,4,false,pad]
 assert.deepEqual(guard(...args,x),next(...args,y))
 assert.equal(x.n,y.n*(free===4?2:1))
 console.log({pad,free,guard:x.n,reserve:y.n})
}
/*
M7 单遍预约，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。替代自有 3a4ee51 预检，勿叠加。
基线根目录 node reports/night/gpt/m7-reserve/verify.cjs game/bldg.js
包内替换脚本路径。可追加不存在的临时输出文件名生成候选。脚本内含变换，包附 split.patch。node --check 及 git apply --check 通过。
提取原 slot、split、kill 等，固定随机、单位姿态和清理替身。复用32字节编号表，先通过 slot 预约并去重，不足恢复 fn/ra。依赖 slot 仅改变两游标、同步无重入且最多8子块。初测扩大队列后未重建自由栈低16项，错误引用模型外编号导致断言失败，修正夹具后重跑。
170组返回字段与上轮保护一致，84组足量也同原版，86组不足全部回退。六组压力对照用56000槽容量的队列，模拟前16槽状态和过期记录，环绕、重复及锁定。guard/reserve 为读取 FR 与 RQ 元素总次数。成功路径避免重复扫描，失败路径读取量不变，连续失败仍可能重复扫长队列。未测时间、实际队列分布或GPU。下一步量化连续失败的重复访问。原始输出如下。
v24.24.0
false [
  0,  1,  2,  3,
  9, 10, 11, 12
] 1500 0 [ 0 ] 800
true [
  0,  1,  2,  3,
  9, 10, 11, 12
] 1500 0 [ 0 ] 800
{ partial: 80, same: 84, blocked: 86 }
{ pad: 0, free: 3, guard: 13, reserve: 13 }
{ pad: 0, free: 4, guard: 26, reserve: 13 }
{ pad: 4096, free: 3, guard: 4109, reserve: 4109 }
{ pad: 4096, free: 4, guard: 8218, reserve: 4109 }
{ pad: 200000, free: 3, guard: 200013, reserve: 200013 }
{ pad: 200000, free: 4, guard: 400026, reserve: 200013 }
*/
