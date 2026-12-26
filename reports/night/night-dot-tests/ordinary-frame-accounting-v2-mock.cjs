// Generic Three.js-style render submission accounting. Integration is explicit:
// an existing frame's owner calls begin/phase/finish; never invokes a renderer.
(function(root){
"use strict";
const activeRenderers=new WeakSet();
function createFrameAudit(renderer,{timeoutMs=2000,expectedResets=0,clock=()=>performance.now()}={}){
  if(!renderer?.info?.render || typeof renderer.info.reset!=="function" || typeof renderer.renderBufferDirect!=="function") throw Error("unsupported renderer");
  if(!Number.isFinite(timeoutMs)||timeoutMs<1||!Number.isInteger(expectedResets)||expectedResets<0) throw Error("invalid audit options");
  const info=renderer.info;
  let origDraw,origReset;
  const snap=()=>({triangles:info.render.triangles,calls:info.render.calls});
  const zero=()=>({triangles:0,calls:0});
  const add=(a,b)=>{a.triangles+=b.triangles;a.calls+=b.calls;};
  const validCount=n=>Number.isSafeInteger(n)&&n>=0;
  const meta=x=>x?{id:x.id??null,name:x.name??"",type:x.type??""}:null;
  let status="idle", start, segment, stage="unclassified", depth=0, resets=0, timer, result;
  const rows=[], errors=[], raw=zero(), detail=zero(), boundaries=[];
  function difference(a,b,where){
    const d={triangles:b.triangles-a.triangles,calls:b.calls-a.calls};
    if(!validCount(a.triangles)||!validCount(a.calls)||!validCount(b.triangles)||!validCount(b.calls)||!validCount(d.triangles)||!validCount(d.calls)){
      errors.push("invalid counter delta: "+where);return null;
    }
    return d;
  }
  function flush(label){
    const end=snap(), delta=difference(segment,end,label);
    if(delta)add(raw,delta);
    boundaries.push({kind:label,from:segment,to:end,delta});
  }
  function wrapDraw(...args){
    const before=snap(), priorResets=resets, nested=depth>0;
    if(nested)errors.push("nested draw wrapper");
    depth++;
    try{return Reflect.apply(origDraw,this,args)}
    catch(e){errors.push("renderBufferDirect threw");throw e}
    finally{
      depth--;
      const after=snap(), delta=priorResets===resets?difference(before,after,"draw"):null;
      if(priorResets!==resets)errors.push("reset during draw");
      if(delta&&!nested){
        add(detail,delta);
        rows.push({stage,scene:meta(args[1]),geometry:meta(args[2]),material:meta(args[3]),object:meta(args[4]),group:args[5]?{start:args[5].start,count:args[5].count,materialIndex:args[5].materialIndex}:null,delta});
      }
    }
  }
  function wrapReset(...args){
    if(depth)errors.push("reset nested in draw");
    flush("before-reset");resets++;
    try{return Reflect.apply(origReset,this,args)}
    catch(e){errors.push("info.reset threw");throw e}
    finally{segment=snap();}
  }
  function begin(){
    if(status!=="idle")throw Error("audit already started");
    if(activeRenderers.has(renderer))throw Error("renderer already being sampled");
    origDraw=renderer.renderBufferDirect;origReset=info.reset;
    start=clock();segment=snap();status="sampling";activeRenderers.add(renderer);
    try{renderer.renderBufferDirect=wrapDraw;info.reset=wrapReset;
      if(renderer.renderBufferDirect!==wrapDraw||info.reset!==wrapReset)throw Error("unable to attach");
      timer=setTimeout(()=>finish("timeout"),timeoutMs);
    }catch(e){errors.push("attach failed");finish("attach-error");throw e;}
  }
  function phase(label,fn){
    if(status!=="sampling")throw Error("audit not sampling");
    if(typeof label!=="string"||!label||typeof fn!=="function")throw Error("invalid phase");
    let previous=stage;stage=label;
    try{const r=fn();if(r&&typeof r.then==="function"){errors.push("async phase unsupported");finish("async-phase");}return r}
    catch(e){errors.push("phase threw: "+label);finish("phase-error");throw e}
    finally{stage=previous;}
  }
  function finish(reason="complete"){
    if(status==="done")return result;
    if(status!=="sampling")throw Error("audit not sampling");
    clearTimeout(timer);
    try{
      flush("end");
      if(resets!==expectedResets)errors.push("unexpected reset count "+resets+" expected "+expectedResets);
      if(reason!=="complete")errors.push(reason);
      if(depth)errors.push("finish during draw");
    }finally{
      if(renderer.renderBufferDirect===wrapDraw)renderer.renderBufferDirect=origDraw;else errors.push("draw hook ownership changed");
      if(info.reset===wrapReset)info.reset=origReset;else errors.push("reset hook ownership changed");
      if(renderer.renderBufferDirect!==origDraw||info.reset!==origReset)errors.push("original functions not restored");
      status="done";activeRenderers.delete(renderer);
    }
    const unknown={triangles:raw.triangles-detail.triangles,calls:raw.calls-detail.calls};
    const unclassified=rows.filter(x=>x.stage==="unclassified").reduce((a,x)=>(add(a,x.delta),a),zero());
    if(unknown.triangles!==0||unknown.calls!==0)errors.push("unreconciled submissions");
    return result={valid:errors.length===0,reason,resets,expectedResets,raw:{...raw},detail:{...detail},unknown,unclassified,rows:rows.slice(),boundaries:boundaries.slice(),errors:errors.slice(),elapsedMs:clock()-start,restored:renderer.renderBufferDirect===origDraw&&info.reset===origReset};
  }
  return {begin,phase,finish,getResult:()=>result};
}
if(typeof module!=="undefined"&&module.exports)module.exports={createFrameAudit};
else root.createFrameAudit=createFrameAudit;
})(typeof globalThis!=="undefined"?globalThis:this);


(async()=>{
const assert=require('node:assert/strict'), {createFrameAudit}=module.exports;
function mock(){const info={render:{triangles:0,calls:0},reset(){this.render.triangles=0;this.render.calls=0}};const renderer={info,renderBufferDirect(camera,scene,geometry,material,object){let n=object.count??1;if(n>0){info.render.triangles+=12*n;info.render.calls++}}};return renderer}
function draw(r,id,n){r.renderBufferDirect(null,{id:1},{id:2},{id:3},{id,count:n})}
const checks=[];
for(const n of [4,0,1,2,3]){const r=mock(),a=createFrameAudit(r,{expectedResets:1});a.begin();a.phase("offscreen",()=>draw(r,1,1));r.info.reset();a.phase("main-pass-1",()=>{draw(r,2,1);draw(r,3,n)});a.phase("main-pass-2",()=>{draw(r,2,1);draw(r,3,n)});let x=a.finish();assert.equal(x.raw.triangles,36+24*n);assert.equal(x.raw.calls,n?5:3);assert.equal(x.rows.length,5);assert.equal(x.valid,true);assert.equal(x.restored,true);checks.push({n,raw:x.raw,unknown:x.unknown,restored:x.restored});}
let r=mock(),a=createFrameAudit(r);a.begin();a.phase("normal",()=>draw(r,1,1));r.info.render.triangles+=12;r.info.render.calls++;let x=a.finish();assert.equal(x.valid,false);assert.deepEqual(x.unknown,{triangles:12,calls:1});checks.push({omission:x.unknown,valid:x.valid});
r=mock();a=createFrameAudit(r);a.begin();draw(r,1,1);r.info.reset();x=a.finish();assert.equal(x.valid,false);assert.equal(x.resets,1);assert.equal(x.restored,true);checks.push({extraReset:x.resets,valid:x.valid,restored:x.restored});
r=mock();a=createFrameAudit(r);a.begin();const sentinel=new Error("fixture");try{a.phase("error",()=>{throw sentinel})}catch(e){assert.equal(e,sentinel)}x=a.getResult();assert.equal(x.valid,false);assert.equal(x.restored,true);checks.push({exception:x.reason,restored:x.restored});
r=mock();a=createFrameAudit(r,{timeoutMs:5});a.begin();await new Promise(r=>setTimeout(r,20));x=a.getResult();assert.equal(x.reason,"timeout");assert.equal(x.restored,true);assert.equal(x.valid,false);checks.push({timeout:x.reason,restored:x.restored});
r=mock();a=createFrameAudit(r);a.begin();draw(r,1,1);x=a.finish();assert.deepEqual(a.finish(),x);let b=createFrameAudit(r);b.begin();draw(r,1,1);let y=b.finish();assert.equal(y.raw.triangles,12);assert.equal(y.restored,true);checks.push({repeat:true,unclassified:y.unclassified});

r=mock();const trueOriginal=r.renderBufferDirect;a=createFrameAudit(r,{expectedResets:2});a.begin();b=createFrameAudit(r);assert.throws(()=>b.begin(),/renderer already being sampled/);
a.phase("pass-a",()=>{for(let i=0;i<12;i++)draw(r,1,1)});r.info.reset();
a.phase("pass-b",()=>{for(let i=0;i<12;i++)draw(r,1,1)});r.info.reset();
a.phase("pass-c",()=>{for(let i=0;i<12;i++)draw(r,1,1)});
x=a.finish();assert.equal(x.valid,true);assert.equal(x.raw.triangles,432);assert.equal(x.raw.calls,36);assert.equal(x.rows.length,36);assert.equal(x.boundaries.length,3);assert.equal(x.restored,true);b.begin();draw(r,2,1);y=b.finish();assert.equal(y.raw.triangles,12);assert.equal(y.restored,true);assert.equal(r.renderBufferDirect,trueOriginal);
checks.push({overlapRejected:true,rows:x.rows.length,raw:x.raw,boundaries:x.boundaries.length,nextSample:y.raw,restored:x.restored});

console.log(JSON.stringify({pass:true,checks,fixture:"synthetic",fps:false,realGpu:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
