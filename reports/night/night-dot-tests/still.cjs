const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base',DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
function load(dir){const s=fs.readFileSync(path.join(dir,'game/city.js'),'utf8'),a=s.indexOf('  City.still ='),b=s.indexOf('  /* house k of chunk',a);return new Function('City','THREE','V3',s.slice(a,b)+'\nreturn City.still;');}
let seed=747;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32),material=new THREE.ShaderMaterial({vertexShader:'test'}),matrices=[];
const m=new THREE.Matrix4();
for(let k=0;k<200000;k++){m.makeScale(.1+rng()*3,.1+rng()*3,.1+rng()*3);m.setPosition(rng()*2000,rng()*50,rng()*2000);matrices.push(m.clone());}
function setup(){const City={group:new THREE.Group(),pools:[],svsV:'test'},g=new THREE.BoxGeometry(1,1,1),mesh=new THREE.InstancedMesh(g,material,matrices.length);mesh.frustumCulled=false;for(let i=0;i<matrices.length;i++)mesh.setMatrixAt(i,matrices[i]);City.group.add(mesh);return {City,mesh};}
const A=setup(),B=setup(),old=load(BASE)(A.City,THREE,(...x)=>new THREE.Vector3(...x)),neo=load(DOT)(B.City,THREE,(...x)=>new THREE.Vector3(...x));
function run(f,x){x.mesh.frustumCulled=false;const t=performance.now(),n=f(),ms=performance.now()-t;return {ms,n,center:x.mesh.boundingSphere.center.toArray(),radius:x.mesh.boundingSphere.radius};}
const oldMs=[],newMs=[];for(let i=0;i<10;i++){const x=i%2?run(neo,B):run(old,A),y=i%2?run(old,A):run(neo,B);assert.deepStrictEqual([x.n,x.center,x.radius],[y.n,y.center,y.radius]);oldMs.push(i%2?y.ms:x.ms);newMs.push(i%2?x.ms:y.ms);}
console.log(JSON.stringify({instances:matrices.length,oldMs,newMs,identical:true,pass:true}));
