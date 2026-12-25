const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks'),crypto=require('node:crypto');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const read=(dir,f)=>fs.readFileSync(path.join(dir,'game',f),'utf8'),base=read(BASE,'base.js'),RNG=new Function(base.slice(base.indexOf('const RNG ='),base.indexOf('/* ---------- sky:'))+'return RNG;')(),COL=c=>new THREE.Color().setStyle(c,THREE.SRGBColorSpace),V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
function mesh(dir){const wreck=read(dir,'wreck.js');return new Function('THREE',wreck.slice(wreck.indexOf('  const geoOf ='),wreck.indexOf('  const barrel ='))+wreck.slice(wreck.indexOf('  class Mesh2 {'),wreck.indexOf('  Wr.Mesh2 ='))+'return {Mesh2};')(THREE);}
function kits(dir){const Wr=mesh(dir),G={level:2,scene:new THREE.Scene(),mat:()=>new THREE.MeshBasicMaterial()},City={shaders:{}},Cars={},results=[];
const Sh={reg:(key,g)=>{const hash=crypto.createHash('sha256');let bad=0,vertices=g.attributes.position.count;for(const [k,v] of Object.entries(g.attributes)){hash.update(k);hash.update(Buffer.from(v.array.buffer,v.array.byteOffset,v.array.byteLength));for(const x of v.array)if(!Number.isFinite(x))bad++;}if(g.index)hash.update(Buffer.from(g.index.array.buffer));g.computeBoundingSphere();results.push({key,vertices,bad,radius:g.boundingSphere.radius,sha:hash.digest('hex')});}};
const roof=read(dir,'roof.js'),rf=new Function('THREE','G','City','Wr','COL','V3','clamp','mix','TAU','RNG','Sh','Cars',roof.slice(0,roof.indexOf('  Rf.S = [];'))+'}\nreturn Rf;')(THREE,G,City,Wr,COL,V3,clamp,mix,TAU,RNG,Sh,Cars);rf.init();
const office=read(dir,'office.js'),of=new Function('THREE','G','City','Wr','COL','V3','clamp','mix','TAU','RNG','Sh',office.slice(0,office.indexOf('  /* what stands in one bay'))+'}\nreturn Of;')(THREE,G,City,Wr,COL,V3,clamp,mix,TAU,RNG,Sh);of.init();return results;}
const a=kits(BASE),b=kits(DOT);assert.deepStrictEqual(a,b);assert.ok(a.every(x=>!x.bad&&Number.isFinite(x.radius)));

const Old=mesh(BASE).Mesh2,New=mesh(DOT).Mesh2,r=RNG(22),col=COL('#7faabb'),boxes=Array.from({length:4000},(_,i)=>[r()*50-25,r()*50-25,r()*50-25,r()*8,r()*8,r()*8,col,i%3?r()*5-2.5:undefined]);boxes.push([0,0,0,0,0,0,col,0]);
function make(M){const m=new M();for(const x of boxes)m.box(...x);return m;}
const x=make(Old),y=make(New);for(const k of ['p','c','I'])assert.deepStrictEqual(x[k],y[k]);
function flat(m){if(m.flatGeo)return m.flatGeo();const g=m.geo().toNonIndexed();g.computeVertexNormals();return g;}
const p=flat(x),q=flat(y);assert.deepStrictEqual(Object.keys(p.attributes),Object.keys(q.attributes));for(const [k,v] of Object.entries(p.attributes))assert.ok(Buffer.from(v.array.buffer).equals(Buffer.from(q.attributes[k].array.buffer)));
function run(m){const start=performance.now(),g=flat(m),ms=performance.now()-start;g.dispose();return ms;}
const oldMs=[],newMs=[];for(let i=0;i<6;i++){const a=i%2?run(y):run(x),b=i%2?run(x):run(y);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({kits:a.length,kitVertices:a.reduce((n,x)=>n+x.vertices,0),invalidKits:a.filter(x=>x.bad).length,kitGeometryAndBoundsEqual:true,boxes:boxes.length,flatVertices:p.attributes.position.count,attributesBytewiseEqual:true,oldMs,newMs,pass:true}));
