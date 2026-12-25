const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base',DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
function load(dir){
 const s=fs.readFileSync(path.join(dir,'game/city.js'),'utf8'),a=s.indexOf('  const inst ='),b=s.indexOf('  City.build =',a);
 const splitBeg=s.indexOf('      for (let i = 0; i < a.length; i += 9) sp',b)>=0?s.indexOf('      for (let i = 0; i < a.length; i += 9) sp',b):s.indexOf('      for (let i = 0; i < a.length; i += 9)\n        sp',b);
 const splitEnd=s.indexOf('      City.grid[k]',splitBeg);
 const f=new Function('THREE',s.slice(a,b)+'\nconst split = a=>{const sp=[[],[]];'+s.slice(splitBeg,splitEnd)+'return sp}; return {inst,split};')(THREE);
 f.indexed=s.includes('const inst = (base, a, offsets)');return f;
}
const old=load(BASE),neo=load(DOT);const base={p:new THREE.Float32BufferAttribute([0,0,0],3),n:new THREE.Float32BufferAttribute([0,1,0],3),k:new THREE.Float32BufferAttribute([1,2],2),i:new THREE.Uint16BufferAttribute([0,0,0],1)};
let seed=747;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const bins=Array.from({length:150},(_,i)=>Array.from({length:600+i%19},(_,k)=>[rnd()*50000-25000,rnd()*50000-25000,rnd()*300+1,rnd()*200+1,k%5?rnd()*400+1:40,rnd()*6,rnd(),k%3?2:0,4]).flat());
let total=0;for(const bin of bins){
 const x=old.split(bin),y=neo.split(bin);const values=(f,groups)=>f.indexed?groups.map(ids=>ids.flatMap(k=>bin.slice(k,k+9))):groups;assert.deepStrictEqual(values(old,x),values(neo,y));
 for(let i=0;i<2;i++){const a=old.indexed?old.inst(base,bin,x[i]):old.inst(base,x[i]),b=neo.indexed?neo.inst(base,bin,y[i]):neo.inst(base,y[i]);for(const k of ['A','B','Y'])assert.ok(Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));assert.equal(a.mx,b.mx);assert.equal(a.g.instanceCount,b.g.instanceCount);total+=a.n;a.g.dispose();b.g.dispose();}
}
function run(f){const start=performance.now();for(const b of bins)for(const p of f.split(b)){const r=f.indexed?f.inst(base,b,p):f.inst(base,p);r.g.dispose();}return performance.now()-start;}
let oldMs=[],newMs=[];for(let i=0;i<6;i++){const first=i%2?run(neo):run(old),second=i%2?run(old):run(neo);oldMs.push(i%2?second:first);newMs.push(i%2?first:second);}
console.log(JSON.stringify({instances:total,bins:bins.length,oldMs,newMs,bytewiseEqual:true,pass:true}));
