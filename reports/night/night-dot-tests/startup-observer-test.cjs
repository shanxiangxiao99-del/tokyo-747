const assert=require('node:assert/strict');
const {createObserver}=require('./startup-observer.js');
(async()=>{
 let t=0,clock=()=>t,progress=[],listeners={},done,failed;
 const h={timeOrigin:1000,memory:{usedJSHeapSize:100},now:clock,getEntriesByType:()=>[
  {name:'https://test.local/a.jpg?secret=discard',initiatorType:'img',startTime:1,responseEnd:3,duration:2,transferSize:10,encodedBodySize:8,decodedBodySize:8},
  {name:'https://foreign.test/private',startTime:1}
 ]};
 const doc={visibilityState:'visible',addEventListener(k,v){listeners[k]=v},removeEventListener(k,v){assert.equal(listeners[k],v);delete listeners[k]}};
 let records=[{startTime:2,duration:51}],observed=false,disconnected=false;
 class PO{static supportedEntryTypes=['longtask'];constructor(cb){this.cb=cb}observe(x){observed=true;assert.deepEqual(x,{type:'longtask',buffered:true})}takeRecords(){const r=records;records=[];return r}disconnect(){disconnected=true}}
 const p=new Promise(r=>done=r),q=new Promise((_,r)=>failed=r);
 const obj={value:13,outer(cb){assert.equal(this,obj);t+=3;cb.call(this,.12);const r=this.inner();t+=1;return r},inner(){t+=5;return p},reject(){return q},thrower(){t+=2;throw Error('fixture')},sync(){t+=4;return this.value}};
 const saved={...obj},env={performance:h,document:doc,location:{href:'https://test.local/index.html',origin:'https://test.local'},PerformanceObserver:PO,readAppProgress:()=>['3:0.1','12:0.2']};
 const test=createObserver(env,[['outer',obj,'outer',0],['inner',obj,'inner'],['reject',obj,'reject'],['thrower',obj,'thrower'],['sync',obj,'sync'],['absent',null,'x']]);
 assert.equal(obj.outer(function(x){assert.equal(this,obj);progress.push(x)}),p);
 assert.equal(obj.reject(),q);assert.throws(()=>obj.thrower(),/fixture/);assert.equal(obj.sync(),13);
 assert.deepEqual(progress,[.12]);assert.equal(observed,true);
 t=20;doc.visibilityState='hidden';listeners.visibilitychange();done('ok');failed(Error('async reject'));
 assert.equal(await p,'ok');await assert.rejects(q,/async reject/);
 const r=test.snapshot();assert.equal(r.timeOrigin,1000);assert.equal(r.nativeLongTaskDropped,null);
 assert.equal(r.calls.length,5); assert.deepEqual(r.calls.map(x=>[x.name,x.start,x.entryMs,x.end,x.status]),[['outer',0,9,20,'resolved'],['inner',3,5,20,'resolved'],['reject',9,0,20,'rejected'],['thrower',9,2,11,'thrown'],['sync',11,4,15,'returned']]);
 assert.equal(r.milestones[0].value,.12);assert.equal(r.visibility.length,2);assert.deepEqual(r.longTasks,[{start:2,duration:51}]);assert.equal(r.resources.length,1);assert.equal(r.resources[0].path,'/a.jpg');assert.deepEqual(r.missingProbes,['absent']);assert.deepEqual(r.appProgress,['3:0.1','12:0.2']);
 const s=test.stop();assert.equal(s.stopped,true);assert.equal(disconnected,true);assert.deepEqual(listeners,{});for(const k of ['outer','inner','reject','thrower','sync'])assert.equal(obj[k],saved[k]);obj.sync();assert.equal(test.snapshot().calls.length,5);assert.equal(test.snapshot().capturedAt,s.capturedAt);
 const again=createObserver(env,[['sync',obj,'sync']]);assert.equal(obj.sync(),13);assert.equal(again.stop().calls.length,1);assert.equal(obj.sync,saved.sync);
 const vm=require('node:vm'),fs=require('node:fs'),runtime=fs.readFileSync(require.resolve('./startup-observer.js'),'utf8');
 const browser=vm.createContext({performance:{now:clock,getEntriesByType:()=>[]},G:{loadLog:['3:0.1'],setSky:()=>42},City:{load:()=>Promise.resolve('ok')}});
 vm.runInContext(runtime,browser);const trace=browser.DOT_STARTUP_TRACE;assert.equal(browser.G.setSky(),42);assert.equal(await browser.City.load(),'ok');
 vm.runInContext(runtime,browser);assert.equal(browser.DOT_STARTUP_TRACE,trace);const browserResult=trace.stop();assert.equal(browserResult.calls.length,2);assert.equal(browserResult.appProgress[0],'3:0.1');
 const fallback=createObserver({performance:{now:clock,getEntriesByType:()=>[]}},[]).stop();assert.equal(fallback.longTaskSupported,false);assert.equal(fallback.jsHeapBytes,null);
 console.log(JSON.stringify({timeOrigin:r.timeOrigin,capturedAt:r.capturedAt,stoppedAt:s.capturedAt,nativeLongTaskDropped:r.nativeLongTaskDropped,calls:r.calls,milestones:r.milestones,visibility:r.visibility,longTasks:r.longTasks,resources:r.resources,appProgress:r.appProgress,missing:r.missingProbes,originalPromiseIdentity:true,restore:true,reinstall:true,classicScriptAutoInstall:true,duplicateInstallIgnored:true,unsupportedApisSafe:true,pass:true}));
})().catch(e=>{console.error(e);process.exitCode=1});
