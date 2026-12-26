/* Optional early startup network timing probe, temporary diagnostic only.
   Install in the document head before app dependencies. It observes existing
   browser timing entries without initiating any requests. Same-origin path only;
   query strings, URLs outside the app origin, and response bodies aren't stored. */
(function(){
'use strict';
function install(env,limit=1024){
 const perf=env.performance,rows=[];
 let dropped=0,foreign=0,stopped=false,observer=null,supported=false,nativeDropped=null,stoppedAt=null;
 const phase=(x,a,b)=>Number.isFinite(x[a])&&Number.isFinite(x[b])&&x[b]>=x[a]&&x[a]>0?x[b]-x[a]:null;
 const number=x=>Number.isFinite(x)?x:null;
 function record(e){
  if(stopped)return;
  if(e.entryType!=='resource')return;
  let url;
  try{url=new URL(e.name,env.location.href)}catch{return}
  if(url.origin!==env.location.origin){foreign++;return}
  if(rows.length>=limit){dropped++;return}
  rows.push({path:url.pathname,initiator:e.initiatorType,
   start:number(e.startTime),end:number(e.responseEnd),
   fetchStart:number(e.fetchStart),requestStart:number(e.requestStart),
   responseStart:number(e.responseStart),
   dnsMs:phase(e,'domainLookupStart','domainLookupEnd'),connectMs:phase(e,'connectStart','connectEnd'),
   waitFirstByteMs:phase(e,'requestStart','responseStart'),downloadMs:phase(e,'responseStart','responseEnd'),
   transferBytes:number(e.transferSize),encodedBytes:number(e.encodedBodySize),decodedBytes:number(e.decodedBodySize)});
 }
 // Resource entries are delivered as they complete; buffered mode avoids missing early arrivals.
 try{
  if(env.PerformanceObserver?.supportedEntryTypes?.includes('resource')){
   observer=new env.PerformanceObserver((list,_observer,options)=>{
    const n=options?.droppedEntriesCount;
    if(Number.isFinite(n)&&n>=0)nativeDropped=n; // Native count is a reported total, not a per-callback delta.
    list.getEntries().forEach(record);
   });
   observer.observe({type:'resource',buffered:true});supported=true;
  }
 }catch{observer=null}
 function capture(){
  if(observer)observer.takeRecords().forEach(record);
  // Navigation timing evolves until load finishes; read it at snapshot, not at install.
  let navigation=[];try{navigation=perf.getEntriesByType('navigation').map(e=>({
   start:number(e.startTime),responseEnd:number(e.responseEnd),domInteractive:number(e.domInteractive),
   domContentLoadedEventEnd:number(e.domContentLoadedEventEnd),loadEventEnd:number(e.loadEventEnd)}))}catch{}
  if(!supported&&!stopped)try{rows.length=0;dropped=0;foreign=0;perf.getEntriesByType('resource').forEach(record)}catch{}
  return {timeOrigin:number(perf?.timeOrigin),capturedAt:stopped?stoppedAt:typeof perf?.now==='function'?number(perf.now()):null,supported,stopped,dropped,nativeDropped,foreign,resources:rows.map(x=>({...x})),navigation,
   note:'Resource intervals overlap. Zero transfer alone is not proof of cache hit; absent phases may be hidden or inapplicable. Resource rows alone cannot establish the app critical path.'};
 }
 function stop(){if(!stopped){capture();observer?.disconnect();stoppedAt=typeof perf?.now==='function'?number(perf.now()):null;stopped=true}return capture()}
 return {snapshot:capture,stop};
}
if(typeof module==='object'&&module.exports)module.exports={install};
else if(!globalThis.DOT_STARTUP_NETWORK)globalThis.DOT_STARTUP_NETWORK=install(globalThis);
})();
