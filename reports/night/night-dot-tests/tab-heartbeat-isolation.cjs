/* Only exercises the generic page heartbeat and black-box notification.
   No game loop, rendering, input or physics. Two independent tab stores. */
const assert=require('node:assert/strict'), fs=require('node:fs'), cp=require('node:child_process'), vm=require('node:vm');
const base='c70938dc383201defe2a005b5a590bb0a6ffecf3';
const old=cp.execFileSync('git',['show',base+':game/main.js'],{encoding:'utf8'});
const cur=fs.readFileSync('game/main.js','utf8');
const getBlock=s=>s.slice(s.indexOf('  /* written down all the time,'),s.indexOf('  const boot = async'));
function store(m=new Map()) {return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}}
function start(source,shared,session,{blocked=false,t=30000}={}) {
 const listeners={},seen=[],box={hidden:true,textContent:''};
 const G={level:2,save:(k,v)=>shared.setItem(k,v),load:(k,d)=>shared.getItem(k)??d};
 const env={G,Fx:{},performance:{now:()=>t,memory:{usedJSHeapSize:100000000,jsHeapSizeLimit:200000000}},
   sessionStorage:blocked?{getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}:session,
   Bk:{dead:(s,n)=>seen.push([s,n])},lang:'zh',$:()=>box,addEventListener:(e,f)=>listeners[e]=f};
 const ctx=vm.createContext(env);
 const bye=source.slice(source.indexOf('  const bye = () => {'),source.indexOf('  hot?.snapshot?.('));
 vm.runInContext(getBlock(source)+bye+'\nthis.api={pen,black,bye}',ctx);
 return {api:ctx.api,seen,box,hide:listeners.pagehide};
}
const cases=[];
function record(name,v){cases.push({name,...v})}
for(const [version,src] of [['old',old],['new',cur]]) {
 const shared=store(), a=store(), b=store();
 let A=start(src,shared,a), B=start(src,shared,b);
 A.api.pen('加载 66%',2);
 B.api.black();
 record('independent-new-tab-'+version,{falseDead:B.seen.length,lost:shared.getItem('tk-lost')});
 assert.equal(B.seen.length,version==='old'?1:0);
 A.api.pen('加载 66%',2); B.hide();
 const liveNote=version==='old'?shared.getItem('tk-cur'):a.getItem('tk-cur');
 record('other-tab-pagehide-'+version,{notePreserved:!!liveNote});
 assert.equal(!!liveNote,version==='new');
}
// Same-tab reload still sees prior abnormal heartbeat, ignores clean pagehide and short loading.
for(const [name,action,t,expect] of [
 ['abnormal-same-tab-reload',()=>{},30000,1],
 ['normal-pagehide',a=>a.hide(),30000,0],
 ['normal-hot-replace',a=>a.api.bye(),30000,0],
 ['short-load-filter',()=>{},8000,0]
]) {
 const shared=store(), session=store();
 let A=start(cur,shared,session,{t});A.api.pen('加载 66%',2);action(A);
 let reload=start(cur,shared,session);reload.api.black();
 assert.equal(reload.seen.length,expect);
 record(name,{dead:reload.seen.length});
}
{
 const shared=store(), session=store();session.setItem('tk-cur','24.39 stale');
 const A=start(cur,shared,session);A.api.black();assert.equal(A.seen.length,0);
 record('old-version-filter',{dead:A.seen.length});
}
{
 const shared=store(), session=store();shared.setItem('tk-cur','24.42 prior live note');
 const A=start(cur,shared,session,{blocked:true});A.api.pen('加载 66%',2);A.api.black();A.hide();
 assert.equal(A.seen.length,0);assert.equal(shared.getItem('tk-cur'),'24.42 prior live note');
 record('blocked-sessionstorage',{dead:A.seen.length,sharedNoteUntouched:true});
}
console.log(JSON.stringify({pass:true,scope:'synthetic independent tab storage; actual browser clone/opener and crash recovery not checked',cases}));
