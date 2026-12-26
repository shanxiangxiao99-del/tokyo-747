// Offline summary of a same-navigation pair of startup observer snapshots.
// No app execution. Resource timing spans include queueing/scheduling, not
// necessarily network activity. Synchronous wrapper spans include nested
// work; interval unions avoid counting that work twice.
const fs = require('node:fs');
const finite = Number.isFinite;
function intervals(rows, from, to, getRange) {
 const clipped=[];
 for(const row of rows||[]){
   const [a,b]=getRange(row);
   if(!finite(a)||!finite(b)||b<a)continue;
   const l=Math.max(from,a),r=Math.min(to,b);
   if(l<r)clipped.push([l,r]);
 }
 clipped.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const merged=[];
 for(const p of clipped){
  const last=merged.at(-1);
  if(last && p[0]<=last[1])last[1]=Math.max(last[1],p[1]);
  else merged.push(p.slice());
 }
 return merged;
}
const length=spans=>spans.reduce((n,[a,b])=>n+b-a,0);
function overlap(a,b){
 let i=0,j=0,total=0;
 while(i<a.length&&j<b.length){
  total+=Math.max(0,Math.min(a[i][1],b[j][1])-Math.max(a[i][0],b[j][0]));
  if(a[i][1]<b[j][1])i++;else j++;
 }
 return total;
}
function summarize(startup,network,windows){
 if(!startup||!network||!Array.isArray(windows))throw Error('Two same-document snapshots and windows required');
 if(!finite(startup.timeOrigin)||!finite(network.timeOrigin)||startup.timeOrigin!==network.timeOrigin)
  throw Error('Missing or different navigation timeOrigin; do not combine these traces');
 const coverage=windows.map(({name,from,to})=>{
  if(!finite(from)||!finite(to)||from>=to)throw Error('Invalid window '+name);
  if(!finite(startup.capturedAt)||!finite(network.capturedAt)||to>Math.min(startup.capturedAt,network.capturedAt))
   throw Error('Window extends beyond one or both snapshots: '+name);
  const cpu=intervals(startup.calls,from,to,c=>[c.start,finite(c.entryMs)?c.start+c.entryMs:null]);
  const resource=intervals(network.resources,from,to,r=>[r.start,r.end]);
  const tasks=intervals(startup.longTasks,from,to,t=>[t.start,t.start+t.duration]);
  const both=overlap(cpu,resource), cpuMs=length(cpu),resourceMs=length(resource);
  return {name,from,to,wallMs:to-from,observedEntryUnionMs:cpuMs,resourceSpanUnionMs:resourceMs,
   entryResourceOverlapMs:both,neitherObservedMs:Math.max(0,to-from-cpuMs-resourceMs+both),
   longTaskUnionMs:startup.longTaskSupported?length(tasks):null,
   resourceRows:(network.resources||[]).filter(r=>finite(r.start)&&finite(r.end)&&r.start<to&&r.end>from).length};
 });
 return {timeOrigin:startup.timeOrigin,coverage,missingProbes:startup.missingProbes||[],droppedStartup:startup.dropped??null,droppedResources:network.dropped??null,nativeLongTaskDropped:startup.nativeLongTaskDropped??null,nativeResourceDropped:network.nativeDropped??null,
   note:'Snapshots must share one navigation/time origin. Entry spans are only observed synchronous calls; resources and long tasks may overlap them. Neither observed is not idle or GPU time. No critical-path causal attribution.'};
}
function historicalStages(log){
 const rows=[];
 for(const line of log.split('\n')){
  if(line.startsWith('DOT_BOOT_DETAIL ')){
   // The archived console output is truncated at a complete phase PAIR.
   // Parse only recorded complete pairs, without manufacturing a final phase.
   const m=line.match(/"phases":\[(.*)$/);
   if(!m)throw Error('Missing archived phases');
   const phases=[...m[1].matchAll(/\[(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\]/g)].map(x=>[Number(x[1]),Number(x[2])]),by=new Map(phases);
   const ranges=[[.03,.12],[.66,.7],[.86,.93]];
   rows.push({stages:ranges.map(([a,b])=>({from:a,to:b,start:by.get(a),end:by.get(b),ms:by.get(b)-by.get(a)})),ready:null});
  }else if(line.startsWith('DOT_BOOT_READY ')&&rows.length&&rows.at(-1).ready===null){
   rows.at(-1).ready=Number(line.slice('DOT_BOOT_READY '.length));
  }
 }
 if(rows.length!==2||rows.some(x=>!finite(x.ready)||x.stages.some(s=>!finite(s.ms))))throw Error('Unexpected archived log format');
 return {order:['previous','latest'],rows,deltaMs:rows[1].stages.map((s,i)=>s.ms-rows[0].stages[i].ms),readyDeltaMs:rows[1].ready-rows[0].ready,
 note:'Derived subtraction of archived measured timestamps, not new runs or a controlled causal attribution.'};
}
if(require.main===module){
 if(process.argv[2]==='--historical')console.log(JSON.stringify(historicalStages(fs.readFileSync(process.argv[3],'utf8')),null,2));
 else if(process.argv.length===5)console.log(JSON.stringify(summarize(...process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')))),null,2));
 else throw Error('Usage: node startup-timeline-summary.cjs startup.json network.json windows.json OR --historical archived-log.txt');
}
module.exports={summarize,historicalStages};
