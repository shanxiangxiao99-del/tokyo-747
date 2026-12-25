/* Generic storage and startup-marker bookkeeping only; not a rendering test.
   Use real source fragments from prior/current source, opaque example labels. */
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const DOT=process.env.NIGHT_DOT||process.cwd(),base='0e611bc7d6cda44b3d29442cb44f08746ede4d4b';
const old=cp.execFileSync('git',['-C',DOT,'show',base+':game/base.js'],{encoding:'utf8'}),neo=fs.readFileSync(path.join(DOT,'game/base.js'),'utf8');
const fx=fs.readFileSync(path.join(DOT,'game/fx.js'),'utf8');
const start=fx.indexOf('  {\n    /* the whole page died while it was busy with this one */'),end=fx.indexOf('  const bytes =',start);
assert.ok(start>=0&&end>start);
function extract(src){const a=src.indexOf('  G.SMK = [');const b=src.indexOf('\n}\nconst clamp',a);assert.ok(a>=0&&b>a);return src.slice(a,b)}
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),m}}
function tab(src,local,session){
 const api=vm.createContext({G:{smkI:0},localStorage:local,sessionStorage:session});
 vm.runInContext(extract(src)+'\nthis.api=G',api);
 const G=api.api;
 const reload=()=>{const ctx=vm.createContext({G,BAD:new Set((G.load('tk-bad2','')||'').split(',').filter(Boolean))});
  vm.runInContext(fx.slice(start,end)+'\nthis.result=[...BAD]',ctx);return Array.from(ctx.result)};
 return {G,reload};
}
const results=[];
for(const [name,src] of [['old',old],['new',neo]]){
 const shared=storage(), A=tab(src,shared,storage()),B=tab(src,shared,storage()),C=tab(src,shared,storage());
 shared.setItem('tk-b33','1');
 A.G.save('tk-try2','generic-marker');
 const first=B.reload();
 A.G.save('tk-try2','generic-marker');
 const second=C.reload();
 assert.equal(second.includes('generic-marker'),name==='old');
 results.push({name:'new-independent-tab-twice-'+name,first,second,confirmed:shared.getItem('tk-bad2')});
 const l=storage(),a=storage(),b=storage();l.setItem('tk-b33','1');
 const i=tab(src,l,a),j=tab(src,l,b);i.G.save('tk-try2','generic-marker');j.G.save('tk-try2','');
 assert.equal(i.G.load('tk-try2','')==='generic-marker',name==='new');
 results.push({name:'other-tab-clear-'+name,markerPreserved:i.G.load('tk-try2','')==='generic-marker'});
}
{
 const shared=storage(),session=storage();shared.setItem('tk-b33','1');
 const a=tab(neo,shared,session);a.G.save('tk-try2','generic-marker');
 const first=tab(neo,shared,session).reload();a.G.save('tk-try2','generic-marker');
 const second=tab(neo,shared,session).reload();assert.deepEqual(first,[]);assert.deepEqual(second,['generic-marker']);
 const independent=tab(neo,shared,storage()).reload();assert.deepEqual(independent,['generic-marker']);
 results.push({name:'same-tab-repeat-preserves-confirmed-history',first,second,independent});
}
{
 const shared=storage(),session=storage();shared.setItem('tk-b33','1');shared.setItem('tk-try1','legacy-marker');shared.setItem('tk-try2','legacy-marker');
 const a=tab(neo,shared,session);assert.deepEqual(a.reload(),[]);assert.equal(shared.getItem('tk-try2'),'legacy-marker');
 a.G.save('tk-gx','test-preference');assert.equal(tab(neo,shared,storage()).G.load('tk-gx',''),'test-preference');
 results.push({name:'legacy-unconfirmed-evidence-not-imported-and-other-setting-shared',legacyUntouched:true,preferencePreserved:true});
}
{
 const shared=storage(),deny={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 shared.setItem('tk-b33','1');shared.setItem('tk-try2','legacy-marker');
 const a=tab(neo,shared,deny);a.G.save('tk-try2','generic-marker');assert.deepEqual(a.reload(),[]);
 assert.equal(shared.getItem('tk-try2'),'legacy-marker');
 results.push({name:'storage-denied-no-fallback-to-shared-marker',sharedUntouched:true});
}
console.log(JSON.stringify({pass:true,kind:'synthetic storage/opaque marker bookkeeping; no GPU tests',results}));
