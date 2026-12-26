#!/usr/bin/env node
'use strict';
// Read-only verification of a report manifest against independently retrieved
// commit/path/blob observations. Does not fetch, run evidence, or validate claims.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const H = /^[0-9a-f]{40}$/;
const safePath = s => typeof s === 'string' && s.length > 0 &&
  !s.includes('\\') && !/[\x00-\x1f\x7f]/.test(s) &&
  s.split('/').every(p => p !== '' && p !== '.' && p !== '..');
const key = r => r.commit + ':' + r.path;
const validSize = n => Number.isSafeInteger(n) && n >= 0;
const gitBlob = b => crypto.createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');
function validate(manifest, observed) {
  const errors = [], refs = new Map(), got = new Map();
  const bad = (code, id) => errors.push({code, id});
  const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const goodRef = r => obj(r) && typeof r.commit === 'string' && H.test(r.commit) && safePath(r.path);
  function add(r, label) {
    if (!goodRef(r)) return bad('invalid-reference',label);
    const k=key(r);
    if (typeof r.blob !== 'string' || !H.test(r.blob)) bad('unsealed-reference',label);
    if (r.bytes !== undefined && !validSize(r.bytes)) bad('invalid-expected-size',label);
    if (refs.has(k)) {
      const p=refs.get(k);
      if(p.blob !== r.blob || (p.bytes !== undefined && r.bytes !== undefined && p.bytes!==r.bytes))
        bad('conflicting-reference',label);
      if(p.bytes===undefined && r.bytes!==undefined)p.bytes=r.bytes;
      return;
    }
    refs.set(k,{...r,label});
  }
  if (!obj(manifest) || manifest.schema !== 1 || manifest.kind !== 'evidence_index' ||
      !Array.isArray(manifest.evidence) || !manifest.evidence.length) {
    bad('invalid-manifest','root'); return {pass:false,errors};
  }
  add(manifest.currentCandidateReport,'report');
  const ids=new Set();
  for (const e of manifest.evidence) {
    if(!obj(e) || typeof e.id !== 'string' || !e.id.trim() || typeof e.level !== 'string' || !e.level.trim()){
      bad('invalid-evidence','entry');continue;
    }
    if(ids.has(e.id)) bad('duplicate-evidence-id',e.id);
    ids.add(e.id);
    const raw=Array.isArray(e.raw)?e.raw:[e.raw];
    if(!raw.length) bad('missing-raw',e.id);
    raw.forEach((r,i)=>add(r,e.id+'['+i+']'));
  }
  add(manifest.reportReceipt,'receipt');
  if(!Array.isArray(observed)) {bad('invalid-observations','root');observed=[];}
  let payloads=0, metadataOnly=0;
  for(const r of observed){
    if(!goodRef(r)){bad('invalid-observation','entry');continue;}
    const k=key(r);
    if(got.has(k)){bad('duplicate-observation',k);continue;}
    got.set(k,r);
    if(!refs.has(k))bad('unexpected-observation',k);
    if(r.ok!==true || typeof r.blob!=='string'||!H.test(r.blob)||!validSize(r.bytes)){
      bad('failed-observation',k);continue;
    }
    if(r.payloadBase64!==undefined){
      const b = typeof r.payloadBase64==='string' ? Buffer.from(r.payloadBase64,'base64') : null;
      if(!b || b.toString('base64')!==r.payloadBase64) bad('invalid-base64',k);
      else if(b.length!==r.bytes||gitBlob(b)!==r.blob)bad('payload-mismatch',k);
      else payloads++;
    } else metadataOnly++;
  }
  for(const [k,r] of refs){
    const actual=got.get(k);
    if(!actual){bad('missing-observation',r.label);continue;}
    if(r.blob!==actual.blob)bad('blob-mismatch',r.label);
    if(r.bytes!==undefined && r.bytes!==actual.bytes)bad('size-mismatch',r.label);
  }
  return {pass:errors.length===0,uniqueReferences:refs.size,uniqueObservations:got.size,
    verifiedPayloads:payloads,metadataOnly,errors,scope:'Integrity only; not test validity, correctness, or performance.'};
}
function selfTest(){
  const b=Buffer.from('sample\n'), data=b.toString('base64'), commit='a'.repeat(40), blob=gitBlob(b);
  const ref=path=>({commit,path,blob,bytes:b.length});
  const m={schema:1,kind:'evidence_index',currentCandidateReport:ref('report.md'),
    evidence:[{id:'a',level:'synthetic',raw:[ref('raw.json'),ref('raw.json')]}],
    reportReceipt:ref('receipt.md')};
  const o=['report.md','raw.json','receipt.md'].map(path=>({...ref(path),ok:true,payloadBase64:data}));
  const cases=[
    ['valid identical repeated reference',()=>{},true],
    ['missing observation',(m,o)=>o.pop(),false],
    ['wrong blob',(m,o)=>o[1].blob='b'.repeat(40),false],
    ['wrong bytes',(m,o)=>o[1].bytes++,false],
    ['changed payload',(m,o)=>o[1].payloadBase64=Buffer.from('tamper').toString('base64'),false],
    ['noncanonical base64',(m,o)=>o[1].payloadBase64+='\n',false],
    ['missing receipt blob',m=>delete m.reportReceipt.blob,false],
    ['moving branch reference',m=>m.reportReceipt.commit='main',false],
    ['path traversal',m=>m.reportReceipt.path='../receipt.md',false],
    ['duplicate observation',(m,o)=>o.push({...o[0]}),false],
    ['extra observation',(m,o)=>o.push({...o[0],path:'other.md'}),false],
    ['conflicting expected blob',m=>m.evidence[0].raw[1].blob='c'.repeat(40),false],
    ['duplicate evidence id',m=>m.evidence.push({...m.evidence[0]}),false],
    ['failed fetch',(m,o)=>o[0].ok=false,false],
    ['metadata-only distinct from payload',(m,o)=>delete o[0].payloadBase64,true],
    ['duplicate reference fills expected size',m=>{delete m.evidence[0].raw[0].bytes;m.evidence[0].raw[1].bytes++;},false],
    ['invalid expected size',m=>m.reportReceipt.bytes=-1,false],
    ['invalid observation payload type',(m,o)=>o[1].payloadBase64=42,false],
  ];
  const results=cases.map(([name,change,expected])=>{
    const a=structuredClone(m),b=structuredClone(o);change(a,b);const result=validate(a,b);
    assert.equal(result.pass,expected,name);
    if(name==='metadata-only distinct from payload')assert.equal(result.metadataOnly,1);
    return {name,expected,actual:result.pass,passed:true};
  });
  return {pass:true,tests:results.length,results};
}
if(require.main===module){
  try{
    const args=process.argv.slice(2);
    let r;
    if(args.length===1&&args[0]==='--self-test')r=selfTest();
    else if(args.length===2)r=validate(...args.map(p=>JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(fs.readFileSync(p)))));
    else throw Error('usage: evidence-index-check.cjs MANIFEST OBSERVATIONS | --self-test');
    console.log(JSON.stringify(r,null,2));process.exitCode=r.pass?0:2;
  }catch(e){console.error(JSON.stringify({pass:false,error:e.message}));process.exitCode=2;}
}
module.exports={validate,gitBlob};
