// Real Three.js CPU-side render-target objects; mock renderer, no WebGL/GPU.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const base='6911543675fadef390ff68943d7846e20da13eb7';
const old=cp.execFileSync('git',['-C',DOT,'show',base+':game/fx.js'],{encoding:'utf8'}),neo=fs.readFileSync(path.join(DOT,'game/fx.js'),'utf8');
function extract(s){const start=s.indexOf('  Fx.size = (w, h, dpr)'),end=s.indexOf('  /* the backdrop drawn into the scene buffer */',start);assert.ok(start>=0&&end>start);return s.slice(start,end)}
function run(source){
 const stats={created:0,disposed:0,depthCreated:0,depthDisposed:0,materialFactories:0,pipelineFactories:0},rows=[];
 const live=new Set(),depths=new Set(), disposed=new WeakSet();
 class DepthTexture extends THREE.DepthTexture{
  constructor(...args){super(...args);stats.depthCreated++;depths.add(this);
   this.addEventListener('dispose',()=>{assert.ok(depths.delete(this),'depth disposed twice by source');stats.depthDisposed++})}
 }
 const rt=(w,h,o={})=>{
  const t=new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o});
  live.add(t);stats.created++;
  t.addEventListener('dispose',()=>{assert.ok(live.delete(t),'target disposed twice by source');disposed.add(t);stats.disposed++});
  return t;
 };
 const Fx={taa:true,tW:{}},G={q:{cloud:.5,msaa:4,bl:7}},F={tA:{},tZ:{},tW:{},uRes:{value:new THREE.Vector2()}},R={setPixelRatio(n){assert.equal(n,1)},setSize(w,h,css){assert.equal(css,false);this.size=[w,h]}};
 const api=new Function('THREE','Fx','G','F','R','rt','stats',
  'let A,B,C,H0,H1,E,D,Q0,Q1,BL=[],cM,bM,wM,rM,pm,first;\n'+
  'function make(){stats.materialFactories++;return {}};const cloudM=make,ballM=make,resolveM=make,compM=make;\n'+
  'function mkP(){stats.pipelineFactories++;pm={}};function mkF(){stats.pipelineFactories++};function mkS(){stats.pipelineFactories++};\n'+
  extract(source)+'\nreturn {size:Fx.size,targets:()=>[A,B,C,H0,H1,E,D,Q0,Q1,...BL].filter(Boolean),extra:()=>D=rt(32,32),first:()=>first};')({...THREE,DepthTexture},Fx,G,F,R,rt,stats);
 for(let i=0;i<60;i++){
  // Fixed normal resize cases, including repeated identical dimensions,
  // fractional scaling, and minimum dimension path. No quality logic changed.
  const [w,h,dpr]=[[1920,1080,1],[1920,1080,1],[1280,720,1.25],[0,0,1],[2560,1440,.85]][i%5];
  Fx.taa=i%3!==0;G.q.msaa=i%3===0?0:4;G.q.cloud=i%2?.5:.75;G.q.bl=i%2?7:4;
  if(i>0&&i%4===0)api.extra();
  const prev=api.targets();api.size(w,h,dpr);
  for(const t of prev)assert.ok(disposed.has(t),'previous target not disposed');
  const targets=api.targets();assert.equal(live.size,targets.length);assert.equal(depths.size,1);
  assert.ok(targets.every(t=>live.has(t)));
  assert.equal(F.tA.value,targets[0].texture);assert.equal(F.tZ.value,targets[0].depthTexture);
  assert.equal(F.tW.value,Fx.tW);assert.deepEqual([Fx.W,Fx.H],R.size);assert.deepEqual(F.uRes.value.toArray(),R.size);assert.equal(api.first(),true);
  rows.push({i,dimensions:R.size,taa:Fx.taa,live:live.size,depths:depths.size,descriptor:targets.map(t=>[t.width,t.height,t.samples,t.texture.type,t.depthBuffer])});
 }
 assert.equal(stats.created-stats.disposed,live.size);assert.equal(stats.depthCreated-stats.depthDisposed,1);
 assert.equal(stats.materialFactories,4);assert.equal(stats.pipelineFactories,3);
 return {stats,live:live.size,depths:depths.size,rows};
}
const a=run(old),b=run(neo);assert.deepEqual(a,b);
console.log(JSON.stringify({pass:true,kind:'CPU-side real Three.js target constructors and dispose events; no renderer GL allocation or VRAM measured',resizes:b.rows.length,old:a.stats,new:b.stats,finalLive:b.live,finalDepths:b.depths,descriptorsIdentical:true,dimensionsAndCounts:b.rows.map(({descriptor,...r})=>r)}));
