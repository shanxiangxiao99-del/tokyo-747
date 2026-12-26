/* Opt-in generic WebGL submission/fence observation. Install on a temporary
   renderer after creation, before warm-up. No extra draw, sync, flush or query.
   Elapsed fence observation includes scheduling and queued work: NOT GPU time.
   Use separate runs from other instrumentation; do not enable in production. */
(function(){
'use strict';
function observe(renderer,env,options={}){
 const gl=renderer.getContext(),now=()=>env.performance.now();
 const cap=Math.max(16,Math.min(2048,Math.floor(Number(options.capacity)||256)));
 const rows=[],pending=new Map(),restore=[],missing=[];
 let dropped=0,pendingDropped=0,next=0,stopped=false;
 function add(row){if(rows.length===cap){rows.shift();dropped++}rows.push(row)}
 function patch(owner,key,fn){
  const original=owner?.[key];if(typeof original!=='function'){missing.push(key);return}
  const own=Object.getOwnPropertyDescriptor(owner,key);
  function wrapped(...args){return stopped?Reflect.apply(original,this,args):fn(original,this,args)}
  try{owner[key]=wrapped;if(owner[key]!==wrapped)throw Error('not writable');restore.push([owner,key,own,wrapped])}
  catch{missing.push(key)}
 }
 for(const key of ['compile','render'])patch(renderer,key,(original,self,args)=>{
  const start=now();let status='returned';
  try{return Reflect.apply(original,self,args)}catch(e){status='thrown';throw e}
  finally{add({kind:key,start,end:now(),status})}
 });
 patch(gl,'fenceSync',(original,self,args)=>{
  const start=now();let f;
  try{f=Reflect.apply(original,self,args)}catch(e){add({kind:'fence-create',start,end:now(),status:'thrown'});throw e}
  const at=now();
  if(f!=null){
   if(pending.size===cap){pending.delete(pending.keys().next().value);pendingDropped++}
   pending.set(f,{id:++next,createdAt:at,polls:0});
  }else add({kind:'fence-create',start,end:at,status:'null'});
  return f;
 });
 patch(gl,'getSyncParameter',(original,self,args)=>{
  const val=Reflect.apply(original,self,args),f=args[0],entry=pending.get(f);
  if(entry&&args[1]===gl.SYNC_STATUS){
   entry.polls++;
   if(val===gl.SIGNALED){
    const at=now();
    add({kind:'fence',...entry,observedAt:at,elapsedMs:at-entry.createdAt,status:'signaled-observed'});
    pending.delete(f);
   }
  }
  return val;
 });
 patch(gl,'deleteSync',(original,self,args)=>{
  const value=Reflect.apply(original,self,args),entry=pending.get(args[0]);
  if(entry){const at=now();add({kind:'fence',...entry,observedAt:at,elapsedMs:at-entry.createdAt,status:'deleted-before-observed-signal'});pending.delete(args[0])}
  return value;
 });
 const lost=()=>{const at=now();for(const entry of pending.values())add({kind:'fence',...entry,observedAt:at,elapsedMs:at-entry.createdAt,status:'contextlost'});pending.clear()};
 renderer.domElement?.addEventListener?.('webglcontextlost',lost);
 function snapshot(){return {version:1,stopped,missing:missing.slice(),dropped,pendingDropped,pending:[...pending.values()].map(e=>({...e})),rows:rows.map(r=>({...r})),
  note:'No extra GPU operation; render/compile durations are wall time inside JS call. Fence elapsed includes queue, existing workload and observation scheduling, not GPU execution time. No causation or FPS inferred.'}}
 function stop(){
  if(!stopped){
   stopped=true;
   renderer.domElement?.removeEventListener?.('webglcontextlost',lost);
   for(const [owner,key,own,wrapper] of restore.reverse())if(owner[key]===wrapper){if(own)Object.defineProperty(owner,key,own);else delete owner[key]}
   const at=now();for(const entry of pending.values())add({kind:'fence',...entry,observedAt:at,elapsedMs:at-entry.createdAt,status:'observation-stopped'});
   pending.clear();
  }
  return snapshot();
 }
 return {snapshot,stop};
}
// Optional initializer wrapper for a temporary page; no observation until
// a renderer is actually returned by the original synchronous initializer.
function install(owner,key,env,options){
 const original=owner[key];if(typeof original!=='function')throw Error('initializer unavailable');
 let current=null,stopped=false,setupError=null;
 function wrapped(...args){
  const value=Reflect.apply(original,this,args);
  if(!stopped){
   try{current?.stop();current=null;current=observe(args[0],env,options);setupError=null}
   catch{setupError='observer setup unavailable'}
  }
  return value;
 }
 owner[key]=wrapped;
 return {snapshot:()=>({setupError,trace:current?.snapshot()??null}),stop(){
  if(!stopped){stopped=true;if(owner[key]===wrapped)owner[key]=original;current?.stop()}
  return {setupError,trace:current?.snapshot()??null};
 }};
}
if(typeof module==='object'&&module.exports)module.exports={observe,install};
else {
 globalThis.observeGpuWait=observe;
 if(typeof Fx!=='undefined'&&!globalThis.DOT_GPU_WAIT)globalThis.DOT_GPU_WAIT=install(Fx,'init',globalThis);
}
})();
