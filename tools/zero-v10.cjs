const fs=require('node:fs'), assert=require('node:assert/strict');
const s=fs.readFileSync('game/lab.js','utf8');
const profiler=s.slice(s.indexOf('  const prof = {'),s.indexOf('\n',s.indexOf('  const top = ')));
const runner=s.slice(s.indexOf('  let measuring25'),s.indexOf('  window.LAB = {'));
let busy='',hold=false,stepping=0,fairT=0,x=0,i=0;
const G={level:2},Fx={W:100,H:100},document=new EventTarget(),Hr={cd:{},cast(){x+=75;this.pu={}}},Bd={L:[]},
S={pos:{set(){},x:1,y:2,z:3,toArray(){return [1,2,3]}}},Bo={giant:{},bar(){bars.push(i);if(bars.length===2)this.giant.on=1}},T={begin(){i=0;bars=[];Bo.live=Bo.giant.on=Hr.dead=Nk.vio=0;Hr.vb=Hr.vc=Bo.a=null}},D={tests:[]},still=async()=>{},wait=async()=>parts.A.late(),
KeyboardEvent=class{constructor(type){this.type=type}},dispatchEvent=e=>{if(e.type==='keydown') Hr.cast()};
const now=()=>x,parts={Sh:{step(){x+=1}},A:{
 parent(){x+=2;this.child();x+=1},child(){x+=4},late(){x+=120},rec(n){x++;if(n)this.rec(n-1)},other(){x+=2}
}},reg=(k,f)=>f() && (parts[k]=f()),LAB={tick(){i++;mock();parts.A.parent();parts.A.rec(2);parts.A.other();parts.Sh.step()}};
const V3=(...a)=>a,Nk={};
let bars=[],mode='';
function mock(){
 if(i===3 && mode!=='timeout') Bo.live=1;
 if(Bo.a && i===9 && mode!=='cut'){Bo.a.s=1;Bo.a=null;Hr.dead=1}
 if(mode==='cut') Bo.a={k:'cut',s:1};
 Hr.vb=i===70;Hr.vc=i===90;
 if(i===101 && mode!=='miss')Nk.vio=1;
}
const run=eval(profiler+'\n'+runner+'\nduet25');
(async()=>{
 const tmp=fs.mkdtempSync(require('path').join(require('os').tmpdir(),'duet-'));
 try{
 const rows=[];
 for(let j=0;j<6;j++){
  const r=await run('f');
  assert.equal(r.worst,88);assert.equal(r.shards.atWorst,1);assert.equal(r.shards.peak,1);assert.equal(r.index,5);assert.equal(r.signal,true);
  assert.deepEqual(r.top5.map(v=>v.self),[75,4,3,3,2]);
  const a=await run('asura');assert.deepEqual(bars,[3,83]);assert.equal(a.seen.asura,0);
  const w=await run('world');assert.equal(w.n,6);assert.equal(w.seen.world,5);assert(w.signal);
  const f=await run('fuse');assert.equal(f.n,701);assert.equal(f.seen.burst,100);assert(f.signal);
  const file=tmp+'/'+j,side=j<3?'before':'after';
  fs.writeFileSync(file,JSON.stringify(f));
  rows.push({file,side,revision:side,verified:true,gpu:'mock',route:'fixture'});
 }
 const list=tmp+'/list';fs.writeFileSync(list,JSON.stringify(rows));
 const compare=()=>require('child_process').spawnSync(process.execPath,['tools/zero-compare.mjs',list],{encoding:'utf8'});
 let z=compare();assert.equal(z.status,0,z.stderr);
 const bad=JSON.parse(fs.readFileSync(rows[0].file));bad.seen.burst++;
 fs.writeFileSync(rows[0].file,JSON.stringify(bad));assert.notEqual(compare().status,0);
 mode='miss';assert.equal((await run('fuse')).signal,false);
 mode='cut';assert.equal((await run('world')).signal,false);
 mode='timeout';await assert.rejects(run('asura'),/setup/);
 assert(!busy&&!stepping);
 console.log('Mock only: six passes for pulse, top5, Asura, lethal world, fuse and comparison. Rejected short tail, missing violet, cut and timeout.');
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
})()
