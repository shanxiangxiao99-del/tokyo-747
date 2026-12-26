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
for(const origin of [0,8309,16000])for(let angle=0;angle<24;angle++){
 const c=Math.cos(angle*Math.PI/24),s=Math.sin(angle*Math.PI/24)
 const B={x:origin,z:-origin*.625,y0:4,h:12,ys:[0,5,12],nx:5,ny:2,nz:5,w:40,d:30,c,s,r:{},k:7,left:50,cs:new Uint8Array(50).fill(1)}
 reset();enter(B)
 const world=([x,z])=>[B.x+c*(x-2.5)*8-s*(z-2.5)*6,B.z+s*(x-2.5)*8+c*(z-2.5)*6]
 const local=([x,z])=>[2.5+((x-B.x)*c+(z-B.z)*s)/8,2.5+((z-B.z)*c-(x-B.x)*s)/6]
 for(const eps of [0n,1n,-1n,16n,-16n,1024n,-1024n,D/1000n,-D/1000n])
 for(const type of ['edge','corner','shallow'])for(const reverse of [0,1]){
  if(type==='shallow'&&eps===0n)continue
  let A=[D/2n,type==='corner'?D/2n+eps:2n*D+eps]
  let Z=[9n*D/2n,type==='corner'?9n*D/2n+eps:2n*D+(type==='edge'?eps:-eps)]
  if(reverse)[A,Z]=[Z,A]
  const expected=[]
  for(let k=0;k<25;k++)if(crosses(A,Z,k%5,Math.floor(k/5)))expected.push(k)
  const [a,b]=[A,Z].map(p=>local(world(p.map(x=>Number(x)/Number(D)))))
  const cuts=[0,1]
  for(let j=0;j<2;j++)for(let k=1;k<5;k++){
   const t=(k-a[j])/(b[j]-a[j])
   if(t>0&&t<1)cuts.push(t)
  }
  cuts.sort((x,y)=>x-y)
  const got=new Set(),guard=new Set()
  for(let i=1;i<cuts.length;i++){
   if(cuts[i]===cuts[i-1])continue
   const t=(cuts[i]+cuts[i-1])/2,p=a.map((x,j)=>x+t*(b[j]-x))
   const [x,z]=world(p)
   got.add(Bd.where(x,15.99,z).c-25)
   for(const u of [-1e-10,1e-10])for(const v of [-1e-10,1e-10])
    guard.add(Math.floor(p[0]+u)+5*Math.floor(p[1]+v))
  }
  // Probe both sides of every crossing too, including collapsed intervals.
  for(const t of cuts.slice(1,-1)){
   const p=a.map((x,j)=>x+t*(b[j]-x))
   for(const u of [-1e-10,1e-10])for(const v of [-1e-10,1e-10])
    guard.add(Math.floor(p[0]+u)+5*Math.floor(p[1]+v))
  }
  for(const k of guard){const [x,z]=world([k%5+.5,Math.floor(k/5)+.5]);assert.equal(Bd.where(x,15.99,z).c,k+25)}
  const key=type+(eps===0n?'Exact':eps>D/2000n||eps< -D/2000n?'Control':'Near')
  const r=stats[key]??={paths:0,miss:0,guardMiss:0,extra:0}
  r.paths++;if(expected.some(k=>!got.has(k)))r.miss++
  if(expected.some(k=>!guard.has(k)))r.guardMiss++
  if([...guard].some(k=>!expected.includes(k)))r.extra++
 }
}
console.log(JSON.stringify(stats,null,2))
for(const r of Object.values(stats))assert.equal(r.guardMiss,0)
/*
24.42 799a31e | node reports/night/gpt/m8-edge/verify.cjs game/bldg.js
Node 24.24.0。24角、3原点、正反向，去除零斜率重复类型。按局部半开格约定，
用整数比精确裁剪原路径，与世界坐标往返后的实际 Bd.where 取样比较。
miss 是至少漏一格的路径数。极小偏移可在世界坐标中丢失，无法从量化结果唯一恢复原格。
guardMiss 是扩大边界采样后仍漏格的路径数，extra 是多查邻格的路径数。
3744 条中 996 条漏格，扩大后 0 漏格、2880 条多查。对照偏移 0.001 格的 864 条无漏无多查。
仅适合发现复用旧接触的风险。多查可能拒绝有效支撑，不应直接吸附邻格。
容差是实验参数。未测真实发生率、重叠楼、帧耗、连续碰撞、显卡。
{
  "edgeExact": {
    "paths": 144,
    "miss": 124,
    "guardMiss": 0,
    "extra": 144
  },
  "cornerExact": {
    "paths": 144,
    "miss": 0,
    "guardMiss": 0,
    "extra": 144
  },
  "edgeNear": {
    "paths": 864,
    "miss": 176,
    "guardMiss": 0,
    "extra": 864
  },
  "cornerNear": {
    "paths": 864,
    "miss": 348,
    "guardMiss": 0,
    "extra": 864
  },
  "shallowNear": {
    "paths": 864,
    "miss": 348,
    "guardMiss": 0,
    "extra": 864
  },
  "edgeControl": {
    "paths": 288,
    "miss": 0,
    "guardMiss": 0,
    "extra": 0
  },
  "cornerControl": {
    "paths": 288,
    "miss": 0,
    "guardMiss": 0,
    "extra": 0
  },
  "shallowControl": {
    "paths": 288,
    "miss": 0,
    "guardMiss": 0,
    "extra": 0
  }
}
*/
