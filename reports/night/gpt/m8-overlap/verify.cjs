// M8 | node verify.cjs game/bldg.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
function section(a,b){let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
const {Bd,enter,prior,reset}=Function("check",'const Bd={},GY=4;'+section('  const PC2 =','  Bd.pile =')+
 section('  const layer =','\n  };')+'\n  };\n'+section('  const at =','  /* height of one structure')+
 'function prior(B,x,z,X,Z,y){return check(B,x,z,X,Z,y,HG,HC,HN,gx0,gz0)}return {Bd,enter,prior,reset(){HG.fill(undefined);gOn=false}}')(check)
// True means discard cached support. Assumes B is continuously solid, tested separately.
function check(B,x,z,X,Z,y,grid,S,N,gx,gz){
 const i0=Math.floor((Math.min(x,X)-gx)/S),i1=Math.floor((Math.max(x,X)-gx)/S)
 const j0=Math.floor((Math.min(z,Z)-gz)/S),j1=Math.floor((Math.max(z,Z)-gz)/S)
 if(!(i0>=0&&j0>=0&&i1<N&&j1<N&&(i1-i0+1)*(j1-j0+1)<=16))return true
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
  const L=grid[j*N+i]
  if(!L)return true
  let k=0
  for(;k<L.length;k++){
   const T=L[k]
   if(T===B)break
   if(!T.left||y<T.y0||y>=T.y0+T.h)continue
   if(single&&T.nx*T.ny*T.nz===1&&(!T.cs[0]||T.F?.mv[0]))continue
   const a=(x+X)/2-T.x,b=(z+Z)/2-T.z,dx=(X-x)/2,dz=(Z-z)/2
   const u=T.c*a+T.s*b,v=T.c*b-T.s*a,p=T.c*dx+T.s*dz,q=T.c*dz-T.s*dx
   const w=T.w/2+1e-7,d=T.d/2+1e-7
   if(Math.abs(u)>w+Math.abs(p)||Math.abs(v)>d+Math.abs(q))continue
   if(Math.abs(u*q-v*p)>w*Math.abs(q)+d*Math.abs(p))continue
   return true
  }
  if(k===L.length)return true
 }
 return false
}
let single=false; for(single of [false,true]){console.log({single});const stats={}
function box(x,z,w,d,a,n=1){
 return {x,z,w,d,c:Math.cos(a),s:Math.sin(a),y0:4,h:12,ys:[0,12],nx:n,ny:1,nz:1,left:n,cs:new Uint8Array(n).fill(1),F:{mv:new Uint8Array(n)}}
}
for(let i=0;i<24;i++)for(const dir of [-1,1])for(const s of [-14,-10,-6,-2,2,6,10,14])for(const mode of ['prior','later','lower','missing','moving','open','offset','none']){
 const a=i*Math.PI/12,B=box(8309.3,-5157,40,12,a,5)
 const pt=(u,v=0)=>[B.x+B.c*u-B.s*v,B.z+B.s*u+B.c*v]
 const T=box(...pt(s,mode==='offset'?4:0),2,2,a+0.37)
 if(mode==='moving')T.F.mv[0]=1
 if(mode==='missing')T.cs[0]=0
 if(mode==='open')T.cs[0]=2
 if(mode==='lower')T.h=T.ys[1]=10
 reset()
 if(mode!=='later'&&mode!=='none')enter(T)
 enter(B)
 if(mode==='later')enter(T)
 const first=u=>{const [x,z]=pt(u);return Bd.where(x,15.99,z)?.B}
 const want=first(s)===T
 assert.equal(want,mode==='prior'||mode==='open')
 const sampled=[-19,-16,-8,0,8,16,19].some(u=>first(u)!==B)
 const recheck=prior(B,...pt(-19*dir),...pt(19*dir),15.99)
 const row=stats[mode]??=[0,0,0,0,0]
 ;[true,want,want&&!sampled,want&&!recheck,!want&&recheck].forEach((b,j)=>row[j]+=Number(b))
 assert(!want||recheck)
}
console.log('mode cases priorityChange missedByCenters missedByGuard extraRechecks')
for(const [m,row] of Object.entries(stats))console.log(m,...row)
}
/*
# M8 整组转换 · 两栋楼重叠时的旧接触
2026-12-26 洛杉矶，main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。来源 team/QUEUE.md M8，续 m8-gate、m8-support。供 Claude 评审。
Node 24.24.0，在基线根目录运行 node verify.cjs game/bldg.js。GitHub 的脚本路径为 reports/night/gpt/m8-overlap/verify.cjs。原函数提取前核对 blob。
合成五格平顶，24 个角度、两个方向、8 个避开格中心的位置、8 种遮挡状态。第二栋小楼斜置，中心在路径上的情形直接用原 Bd.where 复查该点，以首命中建筑变化为判据。故意构造漏检，比例不能外推。开放格也可改变查询优先级，不能据此推断有楼板。
撤回只查端点和沿途原楼格中心的思路，768 次首命中变化全部漏检。仅在原楼连续有完整支撑时，追加检查路径包围盒涉及的 24 米格，在原楼之前的候选用线段与旋转盒分离轴判别。超过 16 格或登记不完整放弃复用。保守版无漏，额外重查 768 次。只对单格楼排除缺失和移动格后，本组额外重查为零。true 意为作废记录并走正常查询，不能当作直接碰撞。
测试候选没有接入游戏。固定高度、静态快照、单格遮挡，未测多层混合损毁、真实重查开销、动态重建和实机。16 格及容差为试验值。下一步验证多格遮挡的保守回退及遍历成本。Kevin 决定是否采用。
{ single: false }
mode cases priorityChange missedByCenters missedByGuard extraRechecks
prior 384 384 384 0 0
later 384 0 0 0 0
lower 384 0 0 0 0
missing 384 0 0 0 384
moving 384 0 0 0 384
open 384 384 384 0 0
offset 384 0 0 0 0
none 384 0 0 0 0
{ single: true }
mode cases priorityChange missedByCenters missedByGuard extraRechecks
prior 384 384 384 0 0
later 384 0 0 0 0
lower 384 0 0 0 0
missing 384 0 0 0 0
moving 384 0 0 0 0
open 384 384 384 0 0
offset 384 0 0 0 0
none 384 0 0 0 0
*/
