// node tools/zero-compare.mjs verified.json
import fs from 'node:fs';
import assert from 'node:assert/strict';
const rows=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(rows.length,6);
const runs=new Set(),ids=new Set(),mid=v=>v.sort((a,b)=>a-b)[1];
let group;
for(const row of rows){
 const {file,verified,route,gpu,revision}=row;
 assert(verified===true&&route&&gpu&&revision&&file,'verify effect, route and hardware first');
 const r=row.r=JSON.parse(fs.readFileSync(file,'utf8'));
 assert(r.runId && !runs.has(r.runId),'duplicate capture or older schema');runs.add(r.runId);
 assert(typeof r.detail==='boolean' && typeof r.live==='boolean' && r.seed===7);
 assert(r.start.length===3 && r.start.every(Number.isFinite) && r.startAim.length===2 && r.startAim.every(Number.isFinite));
 assert(r.checkpoints.length===r.n/60 && r.checkpoints.every(a=>a.length===4&&a.every(Number.isFinite)));
 const n={shift:1800,red:480,f:360,v:720,asura:600,cut:600}[r.scene];
 assert(n && r.n===n && r.ms.length===n && r.ms.every(x=>Number.isFinite(x)&&x>=0));
 assert(r.signal===true || (r.scene==='asura'&&r.signal===null),'missing trigger');
 const key=JSON.stringify([route,gpu,r.scene,r.detail,r.live,r.picture,r.seed,r.start,r.startAim,r.initialHouses]);
 group??=key;assert.equal(key,group,'different test conditions');
 const id=fs.realpathSync(file);assert(!ids.has(id),'repeated file');ids.add(id);
 const a=r.ms.slice().sort((x,y)=>x-y);
 assert.equal(r.worst,a.at(-1));assert.equal(r.index,r.ms.indexOf(r.worst));
 assert.equal(r.median,(a[n/2-1]+a[n/2])/2);assert.equal(r.p99,a[Math.ceil(.99*n)-1]);
 assert.equal(r.tailMean,a.slice(-Math.ceil(n/100)).reduce((s,x)=>s+x,0)/Math.ceil(n/100));
 for(const t of [16,50])assert.equal(r['over'+t],a.filter(x=>x>t).length);
 if(r.detail)assert(r.top5.length,'missing function timings');
}
function summary(side){
 const set=rows.filter(x=>x.side===side);
 assert.equal(set.length,3);assert.equal(new Set(set.map(x=>x.revision)).size,1);
 assert.equal(new Set(set.map(x=>x.r.build)).size,1);
 const w=set.reduce((a,b)=>a.r.worst>=b.r.worst?a:b);
 return {runs:set.map(({file,r})=>({file,changes:r.changes,end:r.end,over50:r.over50,worst:r.worst})),revision:w.revision,stats:Object.fromEntries(['median','p99','tailMean','worst','over16','over50'].map(k=>[k,mid(set.map(x=>x.r[k]))])),
 worst:{file:w.file,index:w.r.index,ms:w.r.worst,top5:w.r.top5}};
}
const before=summary('before'),after=summary('after');
console.log(JSON.stringify({group,before,after,delta:Object.fromEntries(Object.keys(before.stats).map(k=>[k,after.stats[k]-before.stats[k]]))},null,2));
