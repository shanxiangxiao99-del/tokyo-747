const assert=require('node:assert/strict'),{install}=require('./renderer-resource-observer.js');
let t=0;const env={performance:{now:()=>++t,memory:{usedJSHeapSize:1234}}};
function mock(g,t,p){
 const events=new Map(),domElement={width:100,height:200,addEventListener(k,f){events.set(k,f)},removeEventListener(k,f){assert.equal(events.get(k),f);events.delete(k)}};
 return {info:{memory:{geometries:g,textures:t},programs:Array(p).fill({})},domElement,events};
}
const A=mock(20,30,5),B=mock(25,40,6),ret={},owner={init(r,value){assert.equal(this,owner);if(value===false)throw Error('init');return ret}};
const original=owner.init,p=install(owner,'init',env,{capacity:16});
assert.equal(p.mark('before renderer').textures,null);
assert.equal(owner.init(A,true),ret);
assert.equal(A.events.size,2);
p.mark('stable menu');A.info.memory.textures=35;p.mark('after resize');
A.events.get('webglcontextlost')();A.events.get('webglcontextrestored')();
assert.equal(owner.init(B,true),ret);assert.equal(A.events.size,0);assert.equal(B.events.size,2);
assert.throws(()=>owner.init(A,false),/init/);assert.equal(B.events.size,2);
const initial=p.snapshot();
assert.deepEqual(initial.rows.map(r=>r.textures),[null,30,30,35,35,35,40,40]);
assert.deepEqual(initial.rows.map(r=>r.label),['before renderer','initializer returned','stable menu','after resize','webglcontextlost','webglcontextrestored','initializer returned','initializer threw']);
for(let i=0;i<24;i++)p.mark('manual '+i);
const bounded=p.stop();assert.equal(bounded.rows.length,16);assert.equal(bounded.dropped,16);assert.equal(B.events.size,0);
assert.equal(owner.init,original);assert.equal(p.mark('after stop'),null);assert.deepEqual(p.stop(),bounded);
const absent=install(owner,'init',{performance:{now:()=>100}});
owner.init({info:{memory:{geometries:0,textures:0}}},true);
const q=absent.stop();assert.deepEqual([q.rows[0].geometries,q.rows[0].textures,q.rows[0].programs,q.rows[0].jsHeapBytes],[0,0,null,null]);
const other=install(owner,'init',env);const next=()=>3;owner.init=next;other.stop();assert.equal(owner.init,next);
console.log(JSON.stringify({pass:true,kind:'synthetic renderer info/lifecycle only; no actual GPU measurements',initial,bounded:{length:bounded.rows.length,dropped:bounded.dropped,initializations:bounded.initializations},listenerRemoval:true,returnIdentity:true,replacementPreserved:true,missingAPI:q.rows[0]}));
