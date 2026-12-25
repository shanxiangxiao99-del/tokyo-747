const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{performance}=require('perf_hooks');
const DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const {execFileSync}=require('node:child_process');
function source(s){const a=s.indexOf('  const inst ='),b=s.indexOf('  City.build =',a),c=s.indexOf('      for (let i = 0; i < a.length; i += 9)',b),d=s.indexOf('      City.grid[k]',c);assert.ok(a>=0&&b>a&&c>=b&&d>c);return [s.slice(a,b),s.slice(c,d)];}
const [old,oldSplit]=source(execFileSync('git',['-C',DOT,'show','17dad23a60bd7498105889dacb89bf0171f6d5d3:game/city.js'],{encoding:'utf8'})),[neo,neoSplit]=source(fs.readFileSync(path.join(DOT,'game/city.js'),'utf8'));
assert.notEqual(old,neo);
const fn=(src,split,indexed)=>new Function('THREE',src+'\nconst split = a=>{const sp=[[],[]];'+split+'return sp};return {inst,split};')(THREE);
const p=fn(old,oldSplit),q=fn(neo,neoSplit),base={p:new THREE.Float32BufferAttribute([0,0,0],3),n:new THREE.Float32BufferAttribute([0,1,0],3),k:new THREE.Float32BufferAttribute([1,2],2),i:new THREE.Uint16BufferAttribute([0,0,0],1)};
let state=814;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
const bins=Array.from({length:300},(_,i)=>Array.from({length:600+i%19},(_,k)=>[rnd()*50000-25000,rnd()*50000-25000,rnd()*300+1,rnd()*200+1,k%5?rnd()*400+1:40,rnd()*6,rnd(),k%3?2:0,4]).flat());
bins.push([],[-0,0,0,0,0,0,0,0,0],[1,2,3,4,NaN,6,7,8,9,2,4,6,8,0,1,3,4,2]);
let total=0;for(const bin of bins){const x=p.split(bin),y=q.split(bin);for(let i=0;i<2;i++){const a=p.inst(base,bin,x[i]),b=q.inst(base,bin,y[i]);for(const k of ['A','B','Y'])assert.ok(Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));assert.ok(Object.is(a.mx,b.mx));assert.equal(a.g.instanceCount,b.g.instanceCount);total+=a.n;a.g.dispose();b.g.dispose();}const a=p.inst(base,bin),b=q.inst(base,bin);for(const k of ['A','B','Y'])assert.ok(Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));assert.ok(Object.is(a.mx,b.mx));a.g.dispose();b.g.dispose();}
function run(f,indexed){const t=performance.now();for(const b of bins)for(const r of f.split(b)){const g=indexed?f.inst(base,b,r):f.inst(base,r);g.g.dispose();}return performance.now()-t;}
run(p,true);run(q,true);let oldMs=[],newMs=[];for(let i=0;i<8;i++){let a=i%2?run(q,true):run(p,true),b=i%2?run(p,true):run(q,true);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({instances:total,bins:bins.length,bytewiseEqual:true,oldMs,newMs,pass:true}));;
