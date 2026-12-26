// M8 | node verify.cjs game/bldg.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
function section(a,b){let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
const {Bd,enter,reset}=Function('const Bd={},GY=4;'+section('  const PC2 =','  Bd.pile =')+
 section('  const layer =','\n  };')+'\n  };\n'+section('  const at =','  /* height of one structure')+
 'return {Bd,enter,reset(){HG.fill(undefined);gOn=false}}')()
// 24.42. Synthetic 5x5 roof. Positive-length intersections only.
// Independent reference: clip the segment against each open cell.
function clip(x,z,dx,dz,u,v){
 let lo=0,hi=1
 for(const [p,d,k] of [[x,dx,u],[z,dz,v]]){
  if(!d){if(p<=k||p>=k+1)return false;continue}
  const a=(k-p)/d,b=(k+1-p)/d
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
 }
 return hi>lo
}
let paths=0,holes=0,miss3=0,corner=0
for(let i=0;i<12;i++){
 const c=Math.cos(i*Math.PI/12),s=Math.sin(i*Math.PI/12)
 const B={x:100,z:-40,y0:4,h:12,ys:[0,5,12],nx:5,ny:2,nz:5,w:40,d:30,c,s,r:{},k:7,left:50,cs:new Uint8Array(50).fill(1)}
 reset();enter(B)
 for(let a=0;a<25;a++)for(let b=0;b<25;b++){
  if(a===b)continue
  const x=a%5+.5,z=Math.floor(a/5)+.5,dx=b%5-a%5,dz=Math.floor(b/5)-Math.floor(a/5)
  function query(t){
   const u=(x+t*dx-2.5)*8,v=(z+t*dz-2.5)*6
   const h=Bd.where(100+c*u-s*v,15.99,-40+s*u+c*v)
   return h?.B===B&&B.cs[h.c]===1?h.c-25:-1
  }
  const cuts=[0,1]
  for(const [p,d] of [[x,dx],[z,dz]])if(d)for(let k=1;k<5;k++){
   const t=(k-p)/d
   if(t>0&&t<1)cuts.push(t)
  }
  cuts.sort((a,b)=>a-b)
  const samples=[]
  for(let j=1;j<cuts.length;j++){
   if(cuts[j]===cuts[j-1]){corner++;continue}
   samples.push((cuts[j]+cuts[j-1])/2)
  }
  const expected=[]
  for(let k=0;k<25;k++)if(clip(x,z,dx,dz,k%5,Math.floor(k/5)))expected.push(k)
  assert.deepEqual(samples.map(query).sort((a,b)=>a-b),expected)
  for(const k of expected){
   B.cs[k+25]=0
   if([0,.5,1].every(t=>query(t)>=0))miss3++
   assert(samples.some(t=>query(t)<0))
   B.cs[k+25]=1;holes++
  }
  paths++
 }
}
console.log({paths,holes,miss3,corner})

/*
main 799a31e, Node 24.24.0. node reports/night/gpt/m8-grid/verify.cjs game/bldg.js
{ paths: 7200, holes: 28032, miss3: 8640, corner: 3168 }
12个角度，5×5楼顶所有不同格中心有向连线。逐个移除穿过的顶格。
三点采样漏8640次，按网格交点分段后逐段内点查询无漏判。corner 是重合切点次数。
仅计穿过正长度的格子，不计只触角；不覆盖贴边、近角浮点误差、任意端点、实际物理和帧耗。
这是候选接触复用规则的对照，未证明正式游戏有同样问题。测试用数组排序不建议放入热路径。
*/
