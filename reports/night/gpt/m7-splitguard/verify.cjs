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
if(process.argv[3])fs.writeFileSync(process.argv[3],s.replace(anchor,anchor+patch),{flag:'wx'})
const pre=cut('  const put =','  const roomLeft')+cut('  const kill =','  Bd.hid')
const split=cut('  Bd.split =','  /* ---------- helpers on cells')
function build(fix){return Function('count','free','reuse','stale',`
const MAXP=16,arr=()=>new Float32Array(64),ST=arr(),TY=arr(),AGE=arr(),RT=arr(),MS=arr(),H=arr(),Q=arr(),X=arr(),V=arr(),W=arr(),OWN=[],crkQueued=arr(),act=[0],unqueueCrack=()=>{},rn=()=>0,Math=Object.create(globalThis.Math),q2={set(){}},v9={set(x,y,z){Object.assign(this,{x,y,z});return this},applyQuaternion(){return this},length(){return Math.hypot(this.x,this.y,this.z)}}
Math.random=()=>.5
let used=16
const Bd={act:100,tm:{array:arr()},at:{},fresh:0}
for(const k of 'ABCDPQ')Bd.at['i'+k]={array:arr()}
`+pre+(fix?split.replace(anchor,anchor+patch):split)+`
ST.fill(1);ST[0]=2;MS[0]=800;H[0]=1;H[1]=count>=4?1:.5;H[2]=count===8?1:.5;Q[3]=1
for(let i=1;i<=free;i++)ST[i]=0
if(!stale){fn=free;for(let i=0;i<free;i++)FR[i]=free-i}
ra=62;rb2=62
function queue(i){RQ[rb2]=i;rb2=(rb2+1)%RQ.length}
queue(15);ST[14]=3;crkQueued[14]=1;queue(14)
for(let j=0;j<reuse;j++){ST[9+j]=3;queue(9+j);queue(9+j)}
Bd.split(0)
return {act,mass:act.reduce((a,i)=>a+MS[i],0),fresh:Bd.fresh,fn,ra,used,ST,X,V,Q,H,at:Bd.at,tm:Bd.tm}
`)}
const old=build(false),next=build(true)
let partial=0,same=0,blocked=0
console.log(process.version)
for(const stale of [false,true])for(const count of [2,4,8])for(let free=0;free<=count;free++)for(let reuse=0;reuse<=4;reuse++){
 const a=old(count,free,reuse,stale),b=next(count,free,reuse,stale)
 if(free+reuse>=count){assert.deepEqual(a,b);same++}
 else{
  blocked++;assert.deepEqual(b.act,[0]);assert.equal(b.fn,stale?16:free);assert.equal(b.ra,62)
  if(a.mass>800){partial++;assert.equal(a.fresh,0);assert.equal(a.mass,800+800*(free+reuse)/count)}
  if(count===8&&free===3&&reuse===4)console.log(stale,a.act,a.mass,a.fresh,b.act,b.mass)
 }
 assert.equal(b.mass,800)
}
console.log({partial,same,blocked})
/*
M7/M4 碎件池不足导致部分分裂，供 Claude 审阅
main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接 m4-mixrank。核查静态写入发现 Bd.split 绕过 piece 直接 put，多次 slot 之间立即提交子件，失败提前退出，未 kill 母件也未置 fresh。其他路径可能已置 fresh，不能断言必然漏画。
基线根目录 node reports/night/gpt/m7-splitguard/verify.cjs game/bldg.js
独立包使用解压脚本路径。可追加不存在的临时输出路径生成候选副本。补丁内嵌 patch 字符串，包内另附 split.patch。仅在隔离副本执行。候选 node --check 通过，git apply --check 首次目录参数 ../roof 被拒，切到副本根目录后通过。
原函数 put/crack/slot/kill/split，16槽缩小模型，单位姿态、固定随机与队列清理替身。2/4/8子件，普通及人为含失效编号的自由栈，回收队列环绕、重复、过期及锁定。初版只在 fn<count 才检查，失效栈测试 fn 实际0预期16，已撤回。最终按实际状态去重预检。
170例中84例足量返回的测试字段一致，86例不足均保持母件和队列游标，旧版80例部分生成。代表例母件800，3空槽+4可回收，旧活跃质量1500，新800。此为构造输入，不能推断发生率。原表征对象未比较所有物理字段。预检新增临时数组，池耗尽可能重复扫长队列，保留母件影响后续随机序列与破坏，未测实机。下一步对照单遍预约并评估队列清理成本。未修改游戏。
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
*/
