const assert=require('node:assert/strict'),{observe,install}=require('./gpu-wait-observer.js');
let t=0,signaled=false,events=new Map(),counts={compiles:0,renders:0,fences:0,polls:0,deletes:0};
const env={performance:{now:()=>t}},gl={SYNC_STATUS:1,SIGNALED:2,fenceSync(){assert.equal(this,gl);counts.fences++;return {}},
 getSyncParameter(f,k){counts.polls++;return k===1&&signaled?2:3},deleteSync(f){counts.deletes++;return undefined}};
const renderer={getContext:()=>gl,compile(x){assert.equal(this,renderer);counts.compiles++;t+=10;return x},render(x){assert.equal(this,renderer);counts.renders++;t+=5;if(x==='error')throw Error('render');return x},
 domElement:{addEventListener(k,f){events.set(k,f)},removeEventListener(k,f){assert.equal(events.get(k),f);events.delete(k)}}};
const originals={compile:renderer.compile,render:renderer.render,fence:gl.fenceSync,poll:gl.getSyncParameter,del:gl.deleteSync};
const a=observe(renderer,env,{capacity:16});
assert.equal(renderer.compile('ok'),'ok');assert.equal(renderer.render('ok'),'ok');
let f=gl.fenceSync();t+=20;assert.equal(gl.getSyncParameter(f,gl.SYNC_STATUS),3);
t+=250;signaled=true;assert.equal(gl.getSyncParameter(f,gl.SYNC_STATUS),2);gl.deleteSync(f);
signaled=false;let h=gl.fenceSync();t+=40;gl.deleteSync(h);
let z=gl.fenceSync();t+=1;events.get('webglcontextlost')();
assert.throws(()=>renderer.render('error'),/render/);
const snap=a.snapshot();
assert.deepEqual(snap.rows.map(r=>r.kind),['compile','render','fence','fence','fence','render']);
assert.deepEqual(snap.rows.filter(r=>r.kind==='fence').map(r=>[r.status,r.elapsedMs,r.polls]),[['signaled-observed',270,2],['deleted-before-observed-signal',40,0],['contextlost',1,0]]);
assert.equal(snap.rows[5].status,'thrown');
assert.deepEqual(counts,{compiles:1,renders:2,fences:3,polls:2,deletes:2});
let pre=gl.fenceSync();for(let i=0;i<20;i++){t++;gl.fenceSync()}
const bounded=a.stop();assert.equal(bounded.dropped,6);assert.equal(bounded.pendingDropped,5);assert.equal(bounded.pending.length,0);assert.equal(events.size,0);
assert.equal(renderer.compile,originals.compile);assert.equal(renderer.render,originals.render);assert.equal(gl.fenceSync,originals.fence);assert.equal(gl.getSyncParameter,originals.poll);assert.equal(gl.deleteSync,originals.del);
assert.deepEqual(a.stop(),bounded);
const no={getContext:()=>({}),compile:renderer.compile};Object.defineProperty(no,'compile',{writable:false});
const b=observe(no,env);assert.deepEqual(b.stop().missing,['compile','render','fenceSync','getSyncParameter','deleteSync']);
const initOwner={init(r){assert.equal(this,initOwner);return 'ready'}},originalInit=initOwner.init;
const i=install(initOwner,'init',env);assert.equal(initOwner.init(renderer),'ready');
renderer.compile('new');assert.equal(i.snapshot().trace.rows.length,1);
assert.equal(initOwner.init(renderer),'ready');assert.equal(i.snapshot().trace.rows.length,0);
assert.equal(i.stop().trace.stopped,true);assert.equal(initOwner.init,originalInit);
console.log(JSON.stringify({pass:true,kind:'synthetic timeline and native-call mock; no actual GPU time',observations:snap.rows,countsAtFirstSnapshot:{compiles:1,renders:2,fences:3,polls:2,deletes:2},bounded:{dropped:bounded.dropped,pendingDropped:bounded.pendingDropped,pending:bounded.pending.length},readOnlyAndMissing:b.snapshot().missing,restoration:true,initializerWrapper:true}));
