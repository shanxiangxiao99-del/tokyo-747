'use strict';
// Independent ordinary 3D mesh fixture; no game assets, flight, physics, or GPU.
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
function audit(mesh){
  const issues=[];
  const p=mesh.position;
  if(!(p instanceof Float32Array)||!p.length||p.length%3){return ['position-shape'];}
  const vertices=p.length/3;
  const attrs=[['position',p,3],['normal',mesh.normal,3],['uv',mesh.uv,2]];
  for(const [name,a,stride] of attrs){
    if(a===undefined)continue;
    if(!(a instanceof Float32Array)||a.length!==vertices*stride){issues.push(name+'-length');continue}
    for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i])){issues.push(name+'-nonfinite');break}
  }
  if(mesh.index!==undefined){
    const a=mesh.index;
    if(!(a instanceof Uint16Array||a instanceof Uint32Array)||a.length%3)issues.push('index-shape');
    else for(let i=0;i<a.length;i++)if(a[i]>=vertices){issues.push('index-range');break}
  }else if(vertices%3)issues.push('triangle-count');
  return issues;
}
function make(n,seed){
  const position=new Float32Array(n*3),normal=new Float32Array(n*3),uv=new Float32Array(n*2);
  for(let i=0;i<n;i++){
    const x=((i+seed)%127)/127,y=((i*7+seed)%97)/97;
    position[3*i]=x;position[3*i+1]=y;position[3*i+2]=(i%17)/17;
    normal[3*i+2]=1;uv[2*i]=x;uv[2*i+1]=y;
  }
  const Index=n>65536?Uint32Array:Uint16Array,index=new Index(3*Math.floor(n/3));
  for(let i=0;i<index.length;i++)index[i]=i;
  return {position,normal,uv,index};
}
const checks=[];function check(label,fn){fn();checks.push(label);}
check('ordinary-indexed',()=>assert.deepEqual(audit(make(120,1)),[]));
check('large-32bit-indices',()=>assert.deepEqual(audit(make(70002,2)),[]));
check('empty-position',()=>assert.deepEqual(audit({position:new Float32Array(0)}),['position-shape']));
check('position-stride',()=>assert.deepEqual(audit({position:new Float32Array(5)}),['position-shape']));
check('nan-position',()=>{let m=make(6,1);m.position[3]=NaN;assert.deepEqual(audit(m),['position-nonfinite'])});
check('infinite-position',()=>{let m=make(6,1);m.position[5]=Infinity;assert.deepEqual(audit(m),['position-nonfinite'])});
check('normal-short',()=>{let m=make(6,1);m.normal=m.normal.subarray(0,15);assert.deepEqual(audit(m),['normal-length'])});
check('normal-infinite',()=>{let m=make(6,1);m.normal[0]=-Infinity;assert.deepEqual(audit(m),['normal-nonfinite'])});
check('uv-short',()=>{let m=make(6,1);m.uv=m.uv.subarray(0,10);assert.deepEqual(audit(m),['uv-length'])});
check('uv-nan',()=>{let m=make(6,1);m.uv[3]=NaN;assert.deepEqual(audit(m),['uv-nonfinite'])});
check('index-out-of-bounds',()=>{let m=make(6,1);m.index[2]=6;assert.deepEqual(audit(m),['index-range'])});
check('index-incomplete-triangle',()=>{let m=make(6,1);m.index=m.index.subarray(0,5);assert.deepEqual(audit(m),['index-shape'])});
check('nonindexed-triangle-alignment',()=>{let m=make(5,1);delete m.index;assert.deepEqual(audit(m),['triangle-count'])});
check('nonindexed-optional-attributes',()=>{let m=make(6,1);delete m.index;delete m.normal;delete m.uv;assert.deepEqual(audit(m),[])});
let objects=0,vertices=0,defects=0,misses=0,cleanFalsePositives=0,bytes=0;
const t=performance.now();
for(let i=0;i<120;i++){
  const n=3*(1000+(i%15)*733);
  const m=make(n,i);objects++;vertices+=n;bytes+=m.position.byteLength+m.normal.byteLength+m.uv.byteLength+m.index.byteLength;
  if(audit(m).length)cleanFalsePositives++;
  const expected=['position-nonfinite','normal-length','uv-nonfinite','index-range'][i%4];
  switch(i%4){case 0:m.position[m.position.length-1]=NaN;break;case 1:m.normal=m.normal.subarray(0,m.normal.length-3);break;case 2:m.uv[m.uv.length-1]=Infinity;break;case 3:m.index[m.index.length-1]=n;break}
  defects++;
  if(!audit(m).includes(expected))misses++;
}
assert.equal(misses,0);assert.equal(cleanFalsePositives,0);
console.log(JSON.stringify({pass:true,node:process.version,platform:process.platform,checks,ordinaryMeshes:objects,vertices,bytes,defects,misses,cleanFalsePositives,elapsedMs:performance.now()-t,realGpuExecuted:false,gameModelsTested:false}));