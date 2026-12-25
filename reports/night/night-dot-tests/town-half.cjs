const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js')),V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
const s=fs.readFileSync(path.join(DOT,'game/town.js'),'utf8');
function source(root){const x=fs.readFileSync(path.join(root,'game/town.js'),'utf8'),a=x.indexOf('  const N3 = new THREE.Matrix3()'),b=x.indexOf('  let DM =',a);return x.slice(a,b)}
const baseline=source(BASE),neo=source(DOT),before=require('node:child_process').execFileSync('git',['-C',DOT,'show','07d17adced22465365e38b7cafd373e823efa87a:game/town.js'],{encoding:'utf8'}),old=before.slice(before.indexOf('  const N3 = new THREE.Matrix3()'),before.indexOf('  let DM ='));
const C=(c)=>new THREE.Color().setStyle(c,THREE.SRGBColorSpace);
const RNG=(s)=>()=>{s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
const PI=Math.PI,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t;
const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})});
const document={createElement:()=>({getContext:()=>ctx})};
const section=s.slice(s.indexOf('  const AT ='),s.indexOf('  const put = (k, x, z',s.indexOf('  const AT =')));
const real=new Function('THREE','V3','C','RNG','PI','TAU','mix','document','Tw',section+'\natlas(); shapes(); return {SH,RC,parts,K,VA};')(THREE,V3,C,RNG,PI,TAU,mix,document,{});
const {SH,RC}=real;
const build=s=>new Function('THREE','V3','SH','RC',s+'return merge;')(THREE,V3,SH,RC),p=build(old),q=build(neo),z=build(baseline);
let state=142;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
function gen(n){return Array.from({length:n},(_,i)=>{const m=new THREE.Matrix4().compose(new THREE.Vector3(rnd()*10,rnd()*30,rnd()*10),new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(),rnd(),rnd())),new THREE.Vector3(.1+rnd()*8,.01+rnd()*6,.1+rnd()*10));return {s:['box','cyl','sph'][i%3],m,c:new THREE.Color(rnd(),rnd(),rnd()),st:i%2,f:i%7,t:i%4===0?'oil0':null,g:rnd(),br:i%3===0}})}
function verify(x,y){let n=0;for(const k of Object.keys(x.attributes)){const a=x.attributes[k],b=y.attributes[k];assert.equal(a.count,b.count);assert.equal(a.itemSize,b.itemSize);assert.equal(a.normalized,b.normalized);assert.equal(a.isFloat16BufferAttribute,b.isFloat16BufferAttribute);assert.ok(Buffer.from(a.array.buffer).equals(Buffer.from(b.array.buffer)),k);n+=a.array.byteLength}assert.deepEqual(x.boundingBox,y.boundingBox);assert.deepEqual(x.boundingSphere,y.boundingSphere);return n}
let bytes=0,vertices=0;const cases=[gen(0),gen(1),gen(200),gen(1500)];for(const L of cases)for(const lo of [0,1]){const a=p(L,lo),b=q(L,lo);bytes+=verify(a,b);verify(b,z(L,lo));vertices+=a.attributes.position.count;}
let models=0,modelVertices=0; const realModels=[];
for(const k of Object.keys(real.K))for(let v=0;v<real.VA;v++){
 const L=real.parts(k,v).L; realModels.push(L);
 for(const lo of [0,1]){const a=p(L,lo),b=q(L,lo);bytes+=verify(a,b);verify(b,z(L,lo));modelVertices+=a.attributes.position.count;models++;}
}
const run=f=>{let t=performance.now();for(const lo of [0,1])f(cases[3],lo);return performance.now()-t};run(p);run(q);const oldMs=[],newMs=[];for(let i=0;i<6;i++){const a=i%2?run(q):run(p),b=i%2?run(p):run(q);oldMs.push(i%2?b:a);newMs.push(i%2?a:b)};const realRun=f=>{let t=performance.now();for(const L of realModels)for(const lo of [0,1])f(L,lo);return performance.now()-t};realRun(p);realRun(q);const realOldMs=[],realNewMs=[];for(let i=0;i<5;i++){const a=i%2?realRun(q):realRun(p),b=i%2?realRun(p):realRun(q);realOldMs.push(i%2?b:a);realNewMs.push(i%2?a:b)}
console.log(JSON.stringify({bytes,vertices,models,modelVertices,bytewiseEqual:true,boundsEqual:true,oldMs,newMs,realOldMs,realNewMs,pass:true}));
