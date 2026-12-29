// Node 24. Local dedicated Chrome only. No game input or heap snapshots.
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
const tabs=(await (await fetch('http://127.0.0.1:9222/json/list')).json()).filter(t=>t.type==='page' && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/game\/index\.html/.test(t.url));
if(tabs.length!==1) throw Error('Need one local game tab');
const ws=new WebSocket(tabs[0].webSocketDebuggerUrl),pending=new Map(),trace=[];
let id=0,done,lost=false;
const complete=new Promise(r=>done=r);
ws.onmessage=e=>{
 const p=JSON.parse(e.data);
 if(p.method==='Tracing.dataCollected') for(const v of p.params.value){
   if(['MinorGC','MajorGC','thread_name','zeroStart','zeroEnd'].includes(v.name))trace.push(v);
 }
 if(p.method==='Tracing.tracingComplete'){lost=!!p.params.dataLossOccurred;done();}
 if(p.id){const [ok,no]=pending.get(p.id); pending.delete(p.id);p.error?no(Error(p.error.message)):ok(p.result);}
};
const call=(method,params={})=>new Promise((ok,no)=>{pending.set(++id,[ok,no]);ws.send(JSON.stringify({id,method,params}));});
const mark=async name=>{
 const r=await call('Runtime.evaluate',{expression:"document.hidden || !document.hasFocus() ? false : (performance.mark('"+name+"'),true)",returnByValue:true});
 if(!r.result.value) throw Error('Keep game focused');
};
await once(ws,'open');
try {
 console.error('Focus game now. Start in 8 seconds.');
 await sleep(8000);
 await call('Tracing.start',{categories:'devtools.timeline,blink.user_timing',transferMode:'ReportEvents'});
 const interval=32768;
 await call('HeapProfiler.startSampling',{samplingInterval:interval,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
 await mark('zeroStart'); console.error('GO');
 await sleep(60000);await mark('zeroEnd');
 const {profile}=await call('HeapProfiler.stopSampling');
 await call('Tracing.end');await Promise.race([complete,new Promise((_,reject)=>setTimeout(()=>reject(Error('Trace timeout')),30000).unref())]);
 const a=trace.find(e=>e.name==='zeroStart'),b=trace.find(e=>e.name==='zeroEnd'&&e.ts>a?.ts);
 if(lost||!a||!b||a.pid!==b.pid)throw Error('Invalid trace');
 const gc=trace.filter(e=>e.pid===a.pid&&e.tid===a.tid&&/^(Minor|Major)GC$/.test(e.name)&&e.ph==='X'&&Number.isFinite(e.dur)&&e.ts>=a.ts&&e.ts<b.ts)
 .map(e=>({kind:e.name,startMs:(e.ts-a.ts)/1000,durationMs:e.dur/1000}));
 const sum=n=>n.selfSize+n.children.reduce((s,c)=>s+sum(c),0);
 console.log(JSON.stringify({seconds:(b.ts-a.ts)/1e6,interval,sampledObjects:profile.samples.length,estimatedJSBytes:sum(profile.head),gcCount:gc.length||null,gc,warning:'Sampling includes boundary overhead. Empty GC list needs trace verification. No exact object count.'},null,2));
} finally {ws.close();}
