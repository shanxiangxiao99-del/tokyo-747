const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
function load(dir){const s=fs.readFileSync(path.join(dir,'game/city.js'),'utf8'),a=s.indexOf('  City.lod = (cam, c) => {'),b=s.indexOf('  /* buildings touching a point:',a);
const City={pools:[],farTrees:{uNr0:{value:0},uFr0:{value:0}},trees:Array.from({length:1600},(_,i)=>({cx:(i%40-20)*1024,cz:(Math.floor(i/40)-20)*1024,n:1+i%137,m:{},sh:{},g:{},g1:{}}))},G={q:{trees:0,ftree:10000,lod:1000}},seen={p:new THREE.Vector3(),q:new THREE.Quaternion(),f:60,a:1,l:1000};let gathers=0;const gather=()=>gathers++;
new Function('City','G','seen','gather','GOES','TURNS','ss',s.slice(a,b))(City,G,seen,gather,70,.12,ss);return {City,G,getGathers:()=>gathers};}
const o=load(BASE),n=load(DOT),cam=new THREE.PerspectiveCamera(60,1,1,10000),p=new THREE.Vector3();
const inputs=Array.from({length:2600},(_,i)=>({x:Math.sin(i*.03)*18000,z:Math.cos(i*.02)*18000,y:i%89*40,trees:[0,1100,2300,4000,900][i%5]}));
inputs.push({x:500+1100,y:0,z:0,trees:900},{x:500+1100+1e-6,y:0,z:0,trees:900},{x:0,z:0,y:2400,trees:1150},{x:0,z:NaN,y:500,trees:900},{x:Infinity,z:0,y:0,trees:900});
let checks=0;for(const {x,y,z,trees} of inputs){p.set(x,y,z);o.G.q.trees=n.G.q.trees=trees;o.City.lod(p,cam);n.City.lod(p,cam);for(let i=0;i<o.City.trees.length;i++){const a=o.City.trees[i],b=n.City.trees[i];assert.equal(a.m.visible,b.m.visible);assert.equal(a.sh.visible,b.sh.visible);assert.equal(a.m.geometry===a.g,b.m.geometry===b.g);assert.equal(a.g.instanceCount,b.g.instanceCount);assert.equal(a.g1.instanceCount,b.g1.instanceCount);checks++;}assert.equal(o.City.farTrees.uNr0.value,n.City.farTrees.uNr0.value);assert.equal(o.getGathers(),n.getGathers());}
function run(a){const start=performance.now();for(const {x,y,z,trees} of inputs){p.set(x,y,z);a.G.q.trees=trees;a.City.lod(p,cam);}return performance.now()-start;}
const oldMs=[],newMs=[];for(let i=0;i<5;i++){const a=i%2?run(n):run(o),b=i%2?run(o):run(n);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({cameraCases:inputs.length,treeGroups:1600,checks,allPropertiesIdentical:true,oldMs,newMs,pass:true}));
