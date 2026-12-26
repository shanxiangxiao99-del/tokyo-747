// M8 follow-up, 24.42. Run node verify.cjs from repository root.
// Synthetic rejection only. No changes to game code.
const fs=require('node:fs'),assert=require('node:assert/strict')
const read=p=>fs.readFileSync('game/'+p+'.js','utf8')
const b=read('bldg'),s=b.indexOf('Bd.strike ='),end=b.indexOf('    const B = w.B,',s)
assert(s>0&&end>s)
const body=b.slice(s,end)
function probe(h,p,mode){
 const City={px:{},hit:()=>h},Bd={where:()=>null,fine:0,smash:()=>null}
 // Reuse the existing solid-contact computation only on explicit quota denial.
 const code=mode==='denied'?body.replace('if (!h.b[7]', 'if (denied || !h.b[7]'):body
 Function('Bd','City','denied',code+'throw Error("unexpected");};')(Bd,City,true)
 const R={n:{set(...xyz){R.xyz=xyz}}}
 const hit=Bd.strike(p,{},R)
 assert.equal(Bd.fine,0)
 return [hit,R.xyz,R.pen]
}
let cases=0
for(let i=0;i<64;i++)for(const [u,v,y] of [[0,0,19],[4,0,10],[-4,0,10],[0,5,10],[0,-5,10],[4,5,10]]){
 const h={b:[0,0,10,12,20,0,0,{},0],u,v,c:Math.cos(i),s:Math.sin(i)},p={x:h.c*u-h.s*v,y,z:h.s*u+h.c*v}
 assert.equal(probe(h,p,'null')[0],false)
 const result=probe(h,p,'denied')
 assert.equal(result[0],true)
 assert.equal(result[2],1)
 assert(Math.abs(Math.hypot(...result[1])-1)<1e-12)
 h.b[7]=null
 assert.deepEqual(result,probe(h,p,'solid'))
 cases++
}
const roof=read('roof'),start=roof.indexOf('Rf.drop ='),stop=roof.indexOf('Rf.reset =',start)
assert(start>0&&stop>start)
let calls=0,draws=0
const Rf={on:true},Sh={add(){calls++}}
Function('Rf','Sh','memo','key','Math','let dirty=0;'+roof.slice(start,stop))(Rf,Sh,new Map([[1,Array.from({length:60},()=>({x:1,y:2,z:0,k:1}))]]),()=>1,{hypot:Math.hypot,random(){draws++;return .5}})
Rf.drop({},0,{x:0,z:0})
assert.equal(calls,47);assert.equal(draws,188)
console.log({cases,missesWithNull:cases,matchedSolid:cases,calls,draws})
/*
Node 24.24.0, main 799a31e. Actual output:
{ cases: 384, missesWithNull: 384, matchedSolid: 384, calls: 47, draws: 188 }
只模拟整组容量不足时 smash 返回 null 且 where 未命中。原版 strike 漏掉当前接触。
建议显式区分容量拒绝，沿用已有静态碰撞计算。勿把其他空返回一律当成实墙。
Rf.drop 60 项夹具截到 47 次 Sh.add，调用前累计 188 次随机抽取。预检不能调用它。
只读 shards.js 的 Sh.add 未见直接调用 Bd.slot。Sh.add 用计数替身，未验证间接路径。
未集成整组预检，未测真实地图、连续接触、飞行手感、画面或 FPS。
*/
