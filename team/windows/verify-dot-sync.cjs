// Read-only verification of Dot's public report handoff. No credentials or execution of report text.
'use strict';
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = 'https://api.github.com/repos/shanxiangxiao99-del/tokyo-747';
const web = 'https://github.com/shanxiangxiao99-del/tokyo-747';
const sha = s => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s);
const blob = b => crypto.createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');
function decodeFile(f, path) {
  if (f?.type !== 'file' || f.path !== path || f.encoding !== 'base64' || !sha(f.sha) ||
      !Number.isSafeInteger(f.size) || f.size < 0 || typeof f.content !== 'string')
    throw new Error('Unexpected file response: ' + path);
  const bytes = Buffer.from(f.content, 'base64');
  if (bytes.length !== f.size || blob(bytes) !== f.sha)
    throw new Error('File length/blob mismatch: ' + path);
  return {blob: f.sha, text: new TextDecoder('utf-8', {fatal: true}).decode(bytes)};
}
function validateCursor(c) {
  if (c?.schema !== 1 || c.sourceBranch !== 'night-dot' ||
      c.reportPath !== 'reports/night/Dot.md' || !sha(c.reportCommit) ||
      !sha(c.reportBlob) || !sha(c.inboxCommit) ||
      c.inboxPath !== 'team/inbox/RES-01-Dot-' + c.reportCommit + '.md')
    throw new Error('Unrecognized cursor; do not follow unexpected paths');
  return c;
}
async function read(path) {
  const r = await fetch(root + path, {
    headers: {'Accept':'application/vnd.github+json','User-Agent':'Tokyo747-Dot-read-only-check'},
    signal: AbortSignal.timeout(20000)
  });
  if (!r.ok) throw new Error('GitHub HTTP ' + r.status + '; no verification claimed');
  return r.json();
}
async function inspect(get) {
  const ref = async branch => {
    const r = await get('/git/ref/heads/' + branch);
    if (r?.ref !== 'refs/heads/' + branch || r.object?.type !== 'commit' || !sha(r.object.sha))
      throw new Error('Unexpected ref: ' + branch);
    return r.object.sha;
  };
  const file = async (path, commit) => decodeFile(await get('/contents/' + path + '?ref=' + commit), path);
  const hub = await ref('team-hub');
  const cursor = validateCursor(JSON.parse((await file('team/windows/dot-sync-state.json', hub)).text));
  const [report, original, current] = await Promise.all([
    file(cursor.reportPath, cursor.reportCommit),
    file(cursor.inboxPath, cursor.inboxCommit),
    file(cursor.inboxPath, hub)
  ]);
  if (report.blob !== cursor.reportBlob) throw new Error('Pinned source report differs from cursor');
  if (original.blob !== current.blob) throw new Error('Current inbox differs from original delivered receipt');
  const expected = web + '/blob/' + cursor.reportCommit + '/' + cursor.reportPath;
  if (!current.text.includes(expected)) throw new Error('Receipt does not reference the pinned report');
  const latest = await ref('night-dot');
  const latestReport = latest === cursor.reportCommit ? report : await file(cursor.reportPath, latest);
  return {verified:true,hub,reportCommit:cursor.reportCommit,reportBlob:report.blob,
    inboxCommit:cursor.inboxCommit,inboxBlob:current.blob,latestReportCommit:latest,
    latestReportSynced:latestReport.blob===report.blob,readOnly:true};
}
async function selfTest() {
  const H='a'.repeat(40), R='b'.repeat(40), I='c'.repeat(40), N='d'.repeat(40);
  const path='reports/night/Dot.md', p='team/inbox/RES-01-Dot-'+R+'.md';
  function encoded(path, text) {
    const b=Buffer.from(text);return {type:'file',path,encoding:'base64',sha:blob(b),size:b.length,content:b.toString('base64')};
  }
  const report=encoded(path,'Generic report fixture 中文');
  const entry=encoded(p,'Receipt: '+web+'/blob/'+R+'/'+path);
  const cursor={schema:1,sourceBranch:'night-dot',reportPath:path,reportCommit:R,reportBlob:report.sha,inboxPath:p,inboxCommit:I};
  const m=new Map([
    ['/git/ref/heads/team-hub',{ref:'refs/heads/team-hub',object:{type:'commit',sha:H}}],
    ['/git/ref/heads/night-dot',{ref:'refs/heads/night-dot',object:{type:'commit',sha:N}}],
    ['/contents/team/windows/dot-sync-state.json?ref='+H,encoded('team/windows/dot-sync-state.json',JSON.stringify(cursor))],
    ['/contents/'+path+'?ref='+R,report],['/contents/'+path+'?ref='+N,report],
    ['/contents/'+p+'?ref='+I,entry],['/contents/'+p+'?ref='+H,entry]
  ]);
  const run = map => inspect(async k=>{if(!map.has(k))throw new Error('Unexpected request: '+k);return map.get(k)});
  const x=await run(m);assert.equal(x.latestReportSynced,true);
  const newer=new Map(m);newer.set('/contents/'+path+'?ref='+N,encoded(path,'new report'));assert.equal((await run(newer)).latestReportSynced,false);
  const altered=new Map(m);altered.set('/contents/'+p+'?ref='+H,encoded(p,'changed'));await assert.rejects(run(altered),/Current inbox differs/);
  const badHash=new Map(m);badHash.set('/contents/'+path+'?ref='+R,{...report,sha:'e'.repeat(40)});await assert.rejects(run(badHash),/blob mismatch/);
  const badPath=new Map(m);badPath.set('/contents/team/windows/dot-sync-state.json?ref='+H,encoded('team/windows/dot-sync-state.json',JSON.stringify({...cursor,reportPath:'other'})));await assert.rejects(run(badPath),/unexpected paths/);
  const wrongReceipt=new Map(m);const wrong=encoded(p,'not linked');wrongReceipt.set('/contents/'+p+'?ref='+H,wrong);wrongReceipt.set('/contents/'+p+'?ref='+I,wrong);await assert.rejects(run(wrongReceipt),/does not reference/);
  const unavailable=new Map(m);unavailable.delete('/contents/'+p+'?ref='+I);await assert.rejects(run(unavailable),/Unexpected request/);
  console.log(JSON.stringify({pass:true,checks:['pinned-source-and-receipt','new-report-pending','mutated-inbox-rejected','blob-mismatch-rejected','unexpected-path-rejected','missing-link-rejected','failed-read-rejected'],network:false,readOnly:true}));
}
(async()=>{
  if(process.argv.length>2&&process.argv[2]!=='--self-test')throw new Error('Use --self-test or no arguments');
  if(process.argv[2]==='--self-test')return selfTest();
  console.log(JSON.stringify(await inspect(read)));
})().catch(e=>{console.error(JSON.stringify({verified:false,message:e.message,readOnly:true}));process.exitCode=1});
