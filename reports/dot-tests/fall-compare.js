const BASE = process.env.TOKYO_BASE || '/tmp/tokyo-base', DOT = process.env.TOKYO_DOT || process.cwd();
const fs=require('node:fs'), assert=require('node:assert/strict');
function load(file){
 const s=fs.readFileSync(file,'utf8');
 let code=s.slice(s.indexOf('  const REL'),s.indexOf('  const p0'))+
 s.slice(s.indexOf('  const make'),s.indexOf('  Fw.touch'))+
 s.slice(s.indexOf('  /* ---------- motion ---------- */'),s.indexOf('  /* the foot of an upper tier'));
 return new Function('Fw','mCell','hs',code+'\nreturn {make, weigh, refresh, solve};')({L:[]},()=>8,(a,b)=>{let v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)});
}
const A=load(BASE + '/game/fall.js'), B=load(DOT + '/game/fall.js');
let seed=747, random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
let calls=0, broken=0, bent=0, checks=0, first=0, cases=0;
function equal(key,a,b){
 const x=Buffer.from(a.buffer,a.byteOffset,a.byteLength),y=Buffer.from(b.buffer,b.byteOffset,b.byteLength);
 if(!x.equals(y)) {let i=0; while(Object.is(a[i],b[i]))i++; throw Error(JSON.stringify({key,index:i,old:a[i],new:b[i],calls,cases}));}
 checks++;
}
function build(nx,nz,ny){
 const su=2.5,sv=2.8,n=nx*nz*ny,h={nx,nz,ny,su,sv,ys:Array.from({length:ny+1},(_,i)=>i*3.1),w:nx*su,d:nz*sv,x:20,z:-50,y0:4,c:1,s:0,id:new Int32Array(n),cs:new Uint8Array(n).fill(1),sd:17,grp:[],st:3.1};h.grp=[h];return h;
}
for(let c=0;c<12;c++){
 cases++;
 const nx=2+c%3,nz=2+c%2,ny=4+c%4;
 const x=A.make(build(nx,nz,ny)),y=B.make(build(nx,nz,ny));
 equal('initial P',x.P,y.P);
 let prev=new Float32Array(x.L0);
 for(let i=0;i<1000;i++){
  if(i%200===0){
   const j=i/200%3; x.j0=y.j0=j;
   for(let k=0;k<x.B.cs.length;k++)if(random()<.015)x.B.cs[k]=y.B.cs[k]=0;
   A.refresh(x);B.refresh(y);
  }
  x.nb=y.nb=0;
  if(i%5===0){
   for(let k=0;k<5;k++){
    const p=(x.M+Math.floor(random()*(x.n-x.M)))*3+Math.floor(random()*3);
    const delta=(random()-.5)*.255;
    x.P[p]+=delta;y.P[p]+=delta;
   }
  }
  const f=i%2===0;
  first+=f;
  const r=A.solve(x,f),s=B.solve(y,f);calls++;
  assert.equal(r,s);broken+=r;
  for(let k=0;k<x.L0.length;k++)if(x.L0[k]!==prev[k])bent++;
  prev.set(x.L0);
  for(const field of ['P','ON','L0','w'])equal(field,x[field],y[field]);
  assert.equal(x.nb,y.nb);assert.equal(x.bp,y.bp);
 }
}
assert.ok(bent>0&&broken>0);
console.log(JSON.stringify({cases,calls,first,broken,bent,bytewiseArrayChecks:checks,pass:true}));
