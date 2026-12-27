#!/usr/bin/env node
'use strict';
// Offline queue transition preview. Never dispatches, writes a cursor, or fetches.
// JS mirror of the relevant V6 parsing for ordinary Markdown task rows;
// not a PowerShell compatibility claim. A confirmation object is a manual-review
// input, not proof of authority or authentication.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
function gitBlob(s){const b=Buffer.from(s,'utf8');return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
function parse(text){
  text=text.replace(/^\uFEFF/,''); const all=new Map(),dot=new Map();
  if(!/\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|/.test(text))throw Error('not a five-column table');
  for(const raw of text.split(/\r?\n/)){
    if(raw.includes('\uFEFF'))throw Error('mid-document BOM');
    const line=raw.trim();
    if(/^\|\s*(?:卡号\s*\|\s*负责人\s*\|\s*任务\s*\|\s*看板状态\s*\|\s*接收|ID\s*\|\s*Owner\s*\|\s*Task\s*\|\s*Status\s*\|\s*Receipt)\s*\|$/i.test(line)||/^\|\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*){4}\|$/.test(line))continue;
    const m=line.match(/^\|\s*([A-Za-z][A-Za-z0-9_-]{0,31})\s*\|([^|]+)\|([^|]+)\|([^|]+)\|([^|]+)\|$/);
    if(!m){if(/^(?:\uFEFF)*\|/.test(line)||/^[A-Za-z0-9_-]+\s*\|/.test(line))throw Error('malformed row');continue;}
    const [id,owner,task,board,receipt]=m.slice(1).map(s=>s.trim());
    if(!owner||!task||!board||!receipt)throw Error('empty field');
    const k=id.toUpperCase();if(all.has(k))throw Error('duplicate id');
    const row={id,owner,task,board,receipt};all.set(k,row);
    if(/^(?:\[)?Dot(?:\b|[\s·\]])/i.test(owner)||/^(?:All|Everyone|全员|全体)(?:$|[\s·])/i.test(owner))dot.set(k,row);
  }
  if(all.size===0)throw Error('empty queue');return {all,dot};
}
function differences(old,now){
  const out=[];
  for(const id of [...now.keys()].sort()){
    if(!old.has(id))out.push({id,kind:'new'});
    else if(JSON.stringify(old.get(id))!==JSON.stringify(now.get(id)))out.push({id,kind:'changed'});
  }
  for(const id of [...old.keys()].sort())if(!now.has(id))out.push({id,kind:'removed-or-reassigned'});
  return out;
}
const sorted=s=>[...s].sort();
function preview(priorText,nextText,confirmation){
  const priorBlob=gitBlob(priorText),nextBlob=gitBlob(nextText);
  const prior=parse(priorText);let next;
  try{next=parse(nextText);}catch(e){return {state:'hold-invalid',priorBlob,nextBlob,effectiveBlob:priorBlob,changes:[],error:e.message,autoExecute:false};}
  const absent=sorted([...prior.all.keys()].filter(k=>!next.all.has(k)));
  const reassigned=sorted([...prior.dot.keys()].filter(k=>next.all.has(k)&&!next.dot.has(k)));
  const requires=sorted(new Set([...absent,...reassigned]));
  const legacyChanges=differences(prior.dot,next.dot);
  const gate=confirmation && confirmation.priorBlob===priorBlob && confirmation.nextBlob===nextBlob &&
    Array.isArray(confirmation.confirmedIds) && confirmation.confirmedIds.every(s=>typeof s==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(s)) &&
    JSON.stringify(sorted(confirmation.confirmedIds.map(x=>x.toUpperCase())))===JSON.stringify(requires);
  const hold=requires.length>0&&!gate;
  return {state:hold?'hold-pending-confirmation':'preview-accepted',priorBlob,nextBlob,
    priorRows:prior.all.size,nextRows:next.all.size,
    priorTracked:sorted(prior.dot.keys()),nextTracked:sorted(next.dot.keys()),
    absent,reassigned,requires,legacyChanges,
    effectiveBlob:hold?priorBlob:nextBlob,
    effectiveTracked:sorted((hold?prior:next).dot.keys()),
    changes:hold?[]:legacyChanges,autoExecute:false,
    scope:'Read-only preview; confirmation is input, not authentication.'};
}
function selfTest(full){
  const lines=full.split(/\r?\n/), i=lines.findIndex(x=>/^\|M4\|/.test(x));
  assert.ok(i>=0,'M4 fixture missing');const prefix=lines.slice(0,i+1).join('\n')+'\n';
  const legacy=preview(full,prefix);assert.equal(legacy.priorRows,19);assert.equal(legacy.nextRows,4);
  assert.deepEqual(legacy.priorTracked,['M13','M9']);assert.deepEqual(legacy.nextTracked,[]);
  assert.deepEqual(legacy.legacyChanges,[{id:'M13',kind:'removed-or-reassigned'},{id:'M9',kind:'removed-or-reassigned'}]);
  const unsafeRecovery=preview(prefix,full);
  assert.deepEqual(unsafeRecovery.changes,[{id:'M13',kind:'new'},{id:'M9',kind:'new'}]);
  const effectiveBeforeRestore=legacy.effectiveBlob===gitBlob(full)?full:prefix;
  const safeRecovery=preview(effectiveBeforeRestore,full);
  assert.deepEqual(safeRecovery.changes,[]);
  const expected=legacy.requires;const confirmed={priorBlob:legacy.priorBlob,nextBlob:legacy.nextBlob,confirmedIds:expected};
  const removed=full.replace(/^\|M9\|[^\n]*\n/m,'');
  const reassign=full.replace(/^\|M9\|[^|]+\|/m,'|M9|Another|');
  const explicitCancel=full.replace(/^(\|M9\|[^|]+\|[^|]+\|)[^|]+\|/m,'$1cancelled|');
  const added=full+'\n|Z25|Dot|ordinary fixture|queued|none|\n';
  const cases=[
    ['clean complete-row truncation held',full,prefix,undefined,'hold-pending-confirmation',0],
    ['hypothetical old cursor would repeat two new events',prefix,full,undefined,'preview-accepted',2],
    ['restore previous effective table no duplicate event',effectiveBeforeRestore,full,undefined,'preview-accepted',0],
    ['truncation plus new input is still held',full,prefix+'|Z25|Dot|ordinary fixture|queued|none|\n',undefined,'hold-pending-confirmation',0],
    ['confirmed explicit removal accepted',full,removed,{priorBlob:gitBlob(full),nextBlob:gitBlob(removed),confirmedIds:['M9']},'preview-accepted',1],
    ['unconfirmed removal held',full,removed,undefined,'hold-pending-confirmation',0],
    ['stale confirmation held',full,removed,{priorBlob:gitBlob(full),nextBlob:'0'.repeat(40),confirmedIds:['M9']},'hold-pending-confirmation',0],
    ['wrong confirmation set held',full,prefix,{...confirmed,confirmedIds:['M9']},'hold-pending-confirmation',0],
    ['same confirmation cannot authorize different content',full,prefix+'\n',confirmed,'hold-pending-confirmation',0],
    ['duplicate confirmation IDs rejected',full,removed,{priorBlob:gitBlob(full),nextBlob:gitBlob(removed),confirmedIds:['M9','M9']},'hold-pending-confirmation',0],
    ['reassignment held until separately confirmed',full,reassign,undefined,'hold-pending-confirmation',0],
    ['confirmed reassignment preview',full,reassign,{priorBlob:gitBlob(full),nextBlob:gitBlob(reassign),confirmedIds:['M9']},'preview-accepted',1],
    ['explicit cancellation row preserved as changed',full,explicitCancel,undefined,'preview-accepted',1],
    ['normal new assignment preview',full,added,undefined,'preview-accepted',1],
    ['malformed row held',full,full+'\n|bad|Dot|broken|\n',undefined,'hold-invalid',0],
    ['repeated identical new snapshot no re-dispatch',added,added,undefined,'preview-accepted',0],
    ['case-insensitive duplicate ID rejected',full,full+'\n|m9|Dot|duplicate|queued|none|\n',undefined,'hold-invalid',0],
    ['mid-document BOM rejected',full,full+'\n\uFEFF|Z25|Dot|ordinary|queued|none|\n',undefined,'hold-invalid',0],
  ];
  const results=cases.map(([name,a,b,c,state,count])=>{const r=preview(a,b,c);
    assert.equal(r.state,state,name);assert.equal(r.changes.length,count,name);assert.equal(r.autoExecute,false,name);
    if(state.startsWith('hold'))assert.equal(r.effectiveBlob,r.priorBlob,name);
    return {name,state,events:r.changes.length,pass:true};
  });
  return {pass:true,tests:results.length,fullBlob:gitBlob(full),prefixBlob:gitBlob(prefix),
    originalMirror:{priorRows:legacy.priorRows,nextRows:legacy.nextRows,oldTracked:legacy.priorTracked,newTracked:legacy.nextTracked,changes:legacy.legacyChanges},
    candidate:{state:legacy.state,requires:legacy.requires,effectiveTracked:legacy.effectiveTracked,changes:legacy.changes,autoExecute:legacy.autoExecute},
    recovery:{legacyIfBadCursorPersisted:unsafeRecovery.changes,guardWithRetainedCursor:safeRecovery.changes},
    results};
}
if(require.main===module){
  try{
    const a=process.argv.slice(2),read=p=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(fs.readFileSync(p));
    const r=a[0]==='--self-test'&&a.length===2?selfTest(read(a[1])):a.length===2||a.length===3?preview(read(a[0]),read(a[1]),a[2]?JSON.parse(read(a[2])):undefined):(()=>{throw Error('usage: --self-test FULL_QUEUE | PRIOR NEXT [CONFIRMATION]')})();
    console.log(JSON.stringify(r,null,2));process.exitCode=r.pass===true||r.state==='preview-accepted'?0:2;
  }catch(e){console.error(JSON.stringify({pass:false,error:e.message}));process.exitCode=2;}
}
module.exports={parse,preview,gitBlob};
