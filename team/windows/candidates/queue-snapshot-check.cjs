'use strict';
// Read-only integrity gate for a derived queue snapshot. No task text is executed.
const {createHash}=require('node:crypto');
const {TextDecoder}=require('node:util');
const {readFileSync}=require('node:fs');
const {strict:assert}=require('node:assert');
const fields=['ownerLabel','title','boardStatus','receiptLabel'];
const hash=bytes=>createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
function rowsOf(bytes){
  const rows=new Map(), lines=decode(bytes).split(/\r?\n/).map(s=>s.trim());
  const headings=['|卡号|负责人|任务|看板状态|接收|','|ID|Owner|Task|Status|Receipt|'];
  const normalize=s=>s.split('|').map(x=>x.trim()).join('|');
  const idx=lines.findIndex(s=>headings.includes(normalize(s)));
  if(idx<0||!/^\|(?:\s*:?-{3,}:?\s*\|){5}$/.test(lines[idx+1]||''))throw Error('missing-table');
  for(let i=idx+2;i<lines.length;i++){
    const line=lines[i];
    if(!line)continue;
    if(!line.startsWith('|'))break;
    const m=/^\|\s*([A-Za-z][A-Za-z0-9_-]{0,31})\s*\|([^|]+)\|([^|]+)\|([^|]+)\|([^|]+)\|$/.exec(line);
    if(!m||m.slice(2).some(x=>!x.trim()))throw Error('malformed-row');
    if(rows.has(m[1]))throw Error('duplicate-canonical-id');
    rows.set(m[1],m.slice(2).map(x=>x.trim()));
  }
  if(!rows.size)throw Error('empty-table');
  return rows;
}
function inspect(queueBytes,snapshotBytes){
  const canonicalBlob=hash(queueBytes);
  try {
    const q=rowsOf(queueBytes), s=JSON.parse(decode(snapshotBytes));
    if(s?.schema!==1||s.kind!=='derived_queue_snapshot'||s.source?.branch!=='team-hub'||s.source?.path!=='team/QUEUE.md'||!sha(s.source.commit)||!sha(s.source.blob)||!Array.isArray(s.tasks))throw Error('invalid-snapshot-schema');
    const tasks=new Map();
    for(const t of s.tasks){
      if(typeof t?.id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(t.id)||fields.some(f=>typeof t[f]!=='string'||!t[f].trim()))throw Error('invalid-snapshot-row');
      if(tasks.has(t.id))throw Error('duplicate-snapshot-id');
      tasks.set(t.id,t);
    }
    const mismatches=[];
    for(const [id,expected] of q){
      const t=tasks.get(id);
      if(!t)mismatches.push({id,field:'missing'});
      else fields.forEach((f,i)=>{if(t[f]!==expected[i])mismatches.push({id,field:f})});
    }
    for(const id of tasks.keys())if(!q.has(id))mismatches.push({id,field:'extra'});
    const sameBlob=s.source.blob===canonicalBlob;
    return {state:!sameBlob?'stale':mismatches.length?'row-mismatch':'consistent',canonicalBlob,declaredBlob:s.source.blob,canonicalRows:q.size,snapshotRows:tasks.size,mismatches,autoExecute:false};
  }catch(e){return {state:'invalid',canonicalBlob,reason:/^(missing-table|malformed-row|duplicate-canonical-id|empty-table|invalid-snapshot-schema|invalid-snapshot-row|duplicate-snapshot-id)$/.test(e.message)?e.message:'decode-or-parse-error',autoExecute:false}}
}
function selfTest(){
  const q=Buffer.from('|ID|Owner|Task|Status|Receipt|\n|---|---|---|---|---|\n|A1|Example|Review docs|Ready|None|\n|B2|Example2|Verify file|Done|Received|\n');
  const original={schema:1,kind:'derived_queue_snapshot',source:{branch:'team-hub',path:'team/QUEUE.md',commit:'a'.repeat(40),blob:hash(q)},tasks:[{id:'A1',ownerLabel:'Example',title:'Review docs',boardStatus:'Ready',receiptLabel:'None'},{id:'B2',ownerLabel:'Example2',title:'Verify file',boardStatus:'Done',receiptLabel:'Received'}]};
  const result=[];
  function check(name,want,edit,bytes=q){const s=structuredClone(original);edit?.(s);const a=inspect(bytes,Buffer.from(JSON.stringify(s)));assert.equal(a.state,want);result.push({name,state:a.state,pass:true});}
  check('matching','consistent');
  check('different-commit-same-content','consistent',s=>s.source.commit='b'.repeat(40));
  check('stale-source','stale',s=>s.source.blob='c'.repeat(40));
  check('tampered-receipt-current-sha','row-mismatch',s=>s.tasks[0].receiptLabel='Fake');
  check('missing-row','row-mismatch',s=>s.tasks.pop());
  check('extra-row','row-mismatch',s=>s.tasks.push({...s.tasks[0],id:'C3'}));
  check('duplicate-row','invalid',s=>s.tasks.push(s.tasks[0]));
  check('wrong-schema','invalid',s=>s.schema=2);
  check('wrong-path','invalid',s=>s.source.path='OTHER.md');
  check('malformed-queue','invalid',null,Buffer.from(q.toString().replace('|A1|Example|','|A1|')));
  check('duplicate-canonical','invalid',null,Buffer.concat([q,Buffer.from('|A1|Example|Review docs|Ready|None|\n')]));
  const invalid=inspect(q,Buffer.from([0xff]));assert.equal(invalid.state,'invalid');result.push({name:'invalid-utf8',state:invalid.state,pass:true});
  return {passed:result.length,results:result};
}
module.exports={inspect,selfTest};
if(require.main===module&&process.argv[1]!=='-'){
  if(process.argv[2]==='--self-test')console.log(JSON.stringify(selfTest(),null,2));
  else {if(process.argv.length!==4)throw Error('Usage: node queue-snapshot-check.cjs QUEUE.md tasks.json');const result=inspect(readFileSync(process.argv[2]),readFileSync(process.argv[3]));console.log(JSON.stringify(result,null,2));if(result.state!=='consistent')process.exitCode=2;}
}
