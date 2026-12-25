const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js')),V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function load(dir){const s=fs.readFileSync(path.join(dir,'game/city.js'),'utf8');return new Function('THREE','V3',s.slice(s.indexOf('  class Solid {'),s.indexOf('  City.Solid = Solid;'))+'return Solid;')(THREE,V3);}
const Old=load(BASE),New=load(DOT),a=new Old(),b=new New();
let seed=555;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
for(let i=0;i<20000;i++){const x=V3(rnd()*10,rnd()*10,rnd()*10),y=V3(rnd()*10,rnd()*10,rnd()*10),t=rnd()+.02,t2=i%2?rnd()+.03:undefined;for(const g of [a,b]){g.grp(i%8);g.beam(x,y,t,'#abc',t2);}}
assert.deepStrictEqual(a.c,b.c);assert.deepStrictEqual(a.g,b.g);
for(let i=0;i<a.m.length;i++)assert.deepStrictEqual(a.m[i].elements,b.m[i].elements);
const x=new Old(),y=new New();for(const p of [x,y]){p.grp('test');p.beam(V3(1,2,3),V3(1,2,3),.1,'#abc');p.grp('valid');p.beam(V3(),V3(0,1,0),.2,'#abc');p.grp('test2');p.beam(V3(),V3(),.1,'#abc');}
const invalidOld=x.m.flatMap(m=>m.elements).filter(v=>!Number.isFinite(v)).length,invalidNew=y.m.flatMap(m=>m.elements).filter(v=>!Number.isFinite(v)).length;
assert.equal(x.m.length,3);assert.equal(y.m.length,1);assert.ok(invalidOld>0);assert.equal(invalidNew,0);assert.deepStrictEqual(x.m[1].elements,y.m[0].elements);assert.deepStrictEqual(y.g,['valid']);assert.equal(y.m.length,y.c.length);assert.equal(y.m.length,y.g.length);
console.log(JSON.stringify({validBeamMatrices:a.m.length,validMatricesIdentical:true,zeroLengthInputs:2,oldInstances:x.m.length,newInstances:y.m.length,invalidOld,invalidNew,groupAlignment:true,pass:true}));
