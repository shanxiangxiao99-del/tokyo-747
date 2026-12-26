// M8 | node verify.cjs game/bldg.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
function section(a,b){let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
const {Bd,enter,reset}=Function('const Bd={},GY=4;'+section('  const PC2 =','  Bd.pile =')+
 section('  const layer =','\n  };')+'\n  };\n'+section('  const at =','  /* height of one structure')+
 'return {Bd,enter,reset(){HG.fill(undefined);gOn=false}}')()
// Exact reference in local grid units. Half-open cells, corner-only contacts ignored.
const D=2n**46n
function crosses(A,B,i,j){
 let l=0n,h=1n,ld=1n,hd=1n
 for(const k of [0,1]){
  let p=A[k],v=B[k]-p,a=BigInt(k?j:i)*D-p,b=a+D
  if(!v){if(a>0n||b<=0n)return false;continue}
  if(v<0n){v=-v;[a,b]=[-b,-a]}
  if(a*ld>l*v){l=a;ld=v}
  if(b*hd<h*v){h=b;hd=v}
 }
 return l*hd<h*ld
}
const stats={}
let seed=747
const random=()=>BigInt((seed=(Math.imul(seed,1664525)+1013904223)>>>0))*5n*(D>>32n)
// null: discard cached contact. Zero: known hole. Positive: bitmask, 5x5 test only.
function walk(a,b,B){
 const tol=1e-10
 for(const p of [a,b])for(const v of p)
  if(v<0||v>=5||Math.abs(v-Math.round(v))<=tol)return null
 let i=Math.floor(a[0]),j=Math.floor(a[1]),mask=0
 const u=Math.floor(b[0]),v=Math.floor(b[1]),sx=Math.sign(u-i),sy=Math.sign(v-j)
 const dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1])
 for(;;){
  const k=j*5+i
  if(B.cs[k+25]!==1||B.F?.mv[k+25])return 0
  mask|=1<<k
  if(i===u&&j===v)return mask
  if(i===u){j+=sy;continue}
  if(j===v){i+=sx;continue}
  const x=Math.abs(i+(sx>0?1:0)-a[0]),y=Math.abs(j+(sy>0?1:0)-a[1])
  const det=x*dy-y*dx
  if(Math.abs(det)<=tol*(dx+dy+x+y))return null
  if(det<0)i+=sx
  else j+=sy
 }
}
for(const origin of [0,8309,16000])for(let angle=0;angle<24;angle++){
 const c=Math.cos(angle*Math.PI/24),s=Math.sin(angle*Math.PI/24)
 const B={x:origin,z:-origin*.625,y0:4,h:12,ys:[0,5,12],nx:5,ny:2,nz:5,w:40,d:30,c,s,r:{},k:7,left:50,cs:new Uint8Array(50).fill(1)}
 B.F={mv:new Uint8Array(50)}
 reset();enter(B)
 const world=([x,z])=>[B.x+c*(x-2.5)*8-s*(z-2.5)*6,B.z+s*(x-2.5)*8+c*(z-2.5)*6]
 const local=([x,z])=>[2.5+((x-B.x)*c+(z-B.z)*s)/8,2.5+((z-B.z)*c-(x-B.x)*s)/6]
 function test(A,Z,key){
  const expected=[]
  for(let k=0;k<25;k++)if(crosses(A,Z,k%5,Math.floor(k/5)))expected.push(k)
  const [a,b]=[A,Z].map(p=>local(world(p.map(x=>Number(x)/Number(D)))))
  const r=stats[key]??={paths:0,recheck:0,exact:0,holes:0}
  r.paths++
  const mask=walk(a,b,B)
  if(mask===null){r.recheck++;return}
  assert.equal(mask,expected.reduce((m,k)=>m|(1<<k),0))
  r.exact++
  for(const k of expected){
   const [wx,wz]=world([k%5+.5,Math.floor(k/5)+.5])
   assert.equal(Bd.where(wx,15.99,wz).c,k+25)
   B.F.mv[k+25]=1
   assert.equal(walk(a,b,B),0);assert.equal(Bd.where(wx,15.99,wz),null)
   B.F.mv[k+25]=0
   B.cs[k+25]=0
   assert.equal(Bd.where(wx,15.99,wz),null)
   assert.equal(walk(a,b,B),0)
   B.cs[k+25]=1;r.holes++
  }
 }
 for(let k=0;k<256;k++)test([random(),random()],[random(),random()],'random')
 for(const eps of [0n,1n,-1n,16n,-16n,1024n,-1024n,D/1000n,-D/1000n])
 for(const type of ['edge','corner','shallow'])for(const reverse of [0,1]){
  if(type==='shallow'&&eps===0n)continue
  let A=[D/2n,type==='corner'?D/2n+eps:2n*D+eps]
  let Z=[9n*D/2n,type==='corner'?9n*D/2n+eps:2n*D+(type==='edge'?eps:-eps)]
  if(reverse)[A,Z]=[Z,A]
  test(A,Z,eps>D/2000n||eps< -D/2000n?'control':'boundary')
 }
}
console.log(stats)
assert.equal(stats.control.recheck,0)
assert.equal(stats.boundary.exact,0)
assert(stats.random.exact>18000)
/*
M8 | 799a31e 24.42 Node 24.24.0
node reports/night/gpt/m8-gate/verify.cjs game/bldg.js
仅限单栋 5x5 合成楼顶、固定层、局部坐标。逐格比较下一网格边界，靠近边或角返回 null 放弃复用。
用原始定点路径逐格裁剪核验集合。每个命中格模拟一次缺失和一次移动，用原 Bd.where 在格中心交叉检查。
recheck 为需要重查数量，未接入真实重查。不能把 null 当成无碰撞。
未测重叠楼、动态换代、实机误差范围、性能或画面，不能推断实际回退比例。位掩码仅测试用。
{
  random: { paths: 18432, recheck: 0, exact: 18432, holes: 77685 },
  boundary: { paths: 2880, recheck: 2880, exact: 0, holes: 0 },
  control: { paths: 864, recheck: 0, exact: 864, holes: 5760 }
}
*/
