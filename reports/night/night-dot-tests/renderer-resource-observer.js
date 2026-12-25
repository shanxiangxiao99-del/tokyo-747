/* Optional CPU-side resource count probe for a generic Three renderer.
   Add only to temporary development copy before main script, after Fx.
   No timer, extra rendering, GPU query, gameplay input or network upload.
   DOT_RENDER_RESOURCES.mark('menu stable'); .snapshot(); .stop();
   Renderer counts are object bookkeeping, not GPU memory bytes. */
(function(){
 'use strict';
 function install(owner,key,env,options={}){
  const original=owner[key];
  if(typeof original!=='function')throw Error('Renderer initializer unavailable');
  const capacity=Math.max(16,Math.min(1024,Math.floor(Number(options.capacity)||128)));
  const rows=[];let renderer=null,canvas=null,stopped=false,dropped=0,initializations=0;
  const numeric=v=>Number.isFinite(v)&&v>=0?v:null;
  function record(label){
   const info=renderer?.info;
   let heap=null;
   try{heap=numeric(env.performance.memory?.usedJSHeapSize)}catch{}
   const row={at:env.performance.now(),label:String(label).slice(0,80),
     initialization:initializations,geometries:numeric(info?.memory?.geometries),
     textures:numeric(info?.memory?.textures),programs:Array.isArray(info?.programs)?info.programs.length:null,
     jsHeapBytes:heap,canvasWidth:numeric(canvas?.width),canvasHeight:numeric(canvas?.height)};
   if(rows.length===capacity){rows.shift();dropped++}
   rows.push(row);
   return {...row};
  }
  const lost=()=>{if(!stopped)record('webglcontextlost')};
  const restored=()=>{if(!stopped)record('webglcontextrestored')};
  function detach(){
   canvas?.removeEventListener?.('webglcontextlost',lost);
   canvas?.removeEventListener?.('webglcontextrestored',restored);
   canvas=renderer=null;
  }
  function wrapped(...args){
   if(stopped)return Reflect.apply(original,this,args);
   let value;
   try {value=Reflect.apply(original,this,args)} catch(e){record('initializer threw');throw e}
   detach();
   renderer=args[0];canvas=renderer?.domElement??null;initializations++;
   canvas?.addEventListener?.('webglcontextlost',lost);
   canvas?.addEventListener?.('webglcontextrestored',restored);
   record('initializer returned');
   return value;
  }
  owner[key]=wrapped;
  function snapshot(){return {version:1,stopped,initializations,dropped,rows:rows.map(r=>({...r})),
    note:'Renderer counts are not VRAM or GPU timing; JS heap optional; compare equal scene/settings after settling, do not infer leak from a single difference.'}}
  function mark(label){if(stopped)return null;return record(label)}
  function stop(){
   if(!stopped){stopped=true;detach();if(owner[key]===wrapped)owner[key]=original}
   return snapshot();
  }
  return {mark,snapshot,stop};
 }
 if(typeof module==='object'&&module.exports)module.exports={install};
 else if(!globalThis.DOT_RENDER_RESOURCES&&typeof Fx!=='undefined')globalThis.DOT_RENDER_RESOURCES=install(Fx,'init',globalThis);
})();
