const assert = require('node:assert/strict');
const {createRuntimeGapObserver} = require('./runtime-gap-observer.js');
function mock(types = ['longtask','long-animation-frame']) {
  let time=0, id=0, focused=true, heap=1000;
  const events=new Map(), callbacks=new Map(), active=new Map(), drained=[];
  const on=(name,fn)=>{if(!events.has(name))events.set(name,new Set()); events.get(name).add(fn)};
  const off=(name,fn)=>events.get(name)?.delete(fn);
  const emit=name=>{for(const fn of events.get(name)||[])fn()};
  class PO {
    static supportedEntryTypes=types;
    constructor(cb){this.cb=cb;this.queue=[]}
    observe({type}){this.type=type;active.set(type,this)}
    takeRecords(){const r=this.queue;this.queue=[];return r}
    disconnect(){active.delete(this.type);drained.push(this.type)}
  }
  const env={
    performance:{now:()=>time,memory:{get usedJSHeapSize(){return heap}}},
    document:{visibilityState:'visible',hasFocus:()=>focused,addEventListener:on,removeEventListener:off},
    addEventListener:on,removeEventListener:off,PerformanceObserver:PO,
    requestAnimationFrame(fn){callbacks.set(++id,fn);return id},
    cancelAnimationFrame(k){callbacks.delete(k)}
  };
  return {env,active,callbacks,events,drained,
    frame(t,stamp=t){time=t;const list=[...callbacks.values()];callbacks.clear();for(const fn of list)fn(stamp)},
    state(t,visibility,f){time=t;env.document.visibilityState=visibility;focused=f;emit('visibilitychange');emit(f?'focus':'blur')},
    entry(type,startTime,duration,more={}){active.get(type).queue.push({startTime,duration,...more})},
    heap(n){heap=n}};
}
const m=mock(), o=createRuntimeGapObserver(m.env);
m.frame(16);m.frame(33);m.frame(303,300);
m.entry('longtask',80,65);
m.entry('long-animation-frame',150,90,{blockingDuration:30,renderStart:170,styleAndLayoutStart:175});
m.entry('longtask',1,8);
m.frame(319);m.state(350,'hidden',false);m.state(1200,'visible',true);m.frame(1320);
m.frame(1590);m.heap(500);m.frame(6000);
let a=o.snapshot();
assert.deepEqual(a.gaps.map(g=>g.ms),[267,1001,270,4410]);
assert.deepEqual(a.gaps.map(g=>g.stateClassification),['visible-and-focused-observed','hidden-or-unfocused','visible-and-focused-observed','visible-and-focused-observed']);
assert.equal(a.gaps[0].callbackGapMs,270);
assert.deepEqual(a.gaps[0].overlappingEntries.map(e=>e.duration),[65,90]);
assert.equal(a.gaps[1].stateEvents.length,4);
assert.equal(a.gaps[2].overlappingEntries.length,0);
assert.deepEqual(a.heapSamples.map(s=>s.jsHeapBytes),[1000,500]);
assert.deepEqual(a.supported,['longtask','long-animation-frame']);
assert.equal(a.performanceEntries.length,3);
m.entry('longtask',5990,80);
let end=o.stop();
assert.equal(end.performanceEntries.length,4);
assert.equal(m.callbacks.size,0);assert.equal(m.active.size,0);
assert.equal([...m.events.values()].reduce((n,s)=>n+s.size,0),0);
assert.equal(m.drained.length,2);
assert.equal(o.stop().gaps.length,end.gaps.length);
m.frame(9000);assert.equal(o.snapshot().gaps.length,end.gaps.length);
const re=createRuntimeGapObserver(m.env);m.frame(9100);m.frame(9350);assert.equal(re.stop().gaps.length,1);
const n=mock([]);delete n.env.performance.memory;
const b=createRuntimeGapObserver(n.env,{capacity:16});
n.frame(1);
for(let i=1;i<=30;i++){n.state(i*300-20,'visible',true);n.frame(i*300+1)}
const capped=b.stop();
assert.equal(capped.gaps.length,16);assert.equal(capped.dropped.gaps,14);
assert.equal(capped.stateEvents.length,16);assert.equal(capped.dropped.states,45);
assert.equal(capped.gaps[0].historyIncomplete,true);
assert.equal(capped.gaps[0].stateClassification,'unknown');
assert.equal(capped.heapSamples[0].jsHeapBytes,null);
assert.deepEqual(capped.supported,[]);
const f=mock(['longtask']);f.env.PerformanceObserver.prototype.observe=function(){throw Error('unsupported')};
const unavailable=createRuntimeGapObserver(f.env);
f.frame(1);f.frame(260);
assert.deepEqual(unavailable.stop().supported,[]);
console.log(JSON.stringify({pass:true,kind:'synthetic clock/DOM/observer fixture only; no real browser, GPU, FPS or GC attribution',observedGaps:a.gaps,heapSamples:a.heapSamples,drainedEntries:end.performanceEntries.length,lifecycle:{rafAfterStop:m.callbacks.size,activeAfterStop:m.active.size,removedListeners:true,restart:true},bounded:{gaps:capped.gaps.length,dropped:capped.dropped,classification:capped.gaps[0].stateClassification},unavailableAPI:true,failedObserve:true}));
