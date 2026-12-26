const assert = require('node:assert/strict');
const C=6<<20;
// Isolated equivalent of the typed-array recovery sequence in the two revisions.
async function recover(k,candidate){
  if(k.on||k.busy)return;
  k.busy=1;
  try{
    if(!k.a){
      const n=k.V*16;
      let buffer;
      if(candidate&&n<=C) buffer=await k.b.arrayBuffer();
      else{
        const B=new Uint8Array(n);
        for(let i=0;i<n;i+=C) B.set(new Uint8Array(await k.b.slice(i,Math.min(n,i+C)).arrayBuffer()),i);
        buffer=B.buffer;
      }
      k.a=new Uint16Array(buffer,0,k.V*4);
      k.nk=new Int8Array(buffer,k.V*8,k.V*4);
      k.cl=new Uint8Array(buffer,k.V*12,k.V*4);
    }
    // Minimal consumer that requires all three views.
    if(!k.a||!k.nk||!k.cl)throw Error('missing view');
    k.on=1;
  }catch(e){k.bad=(k.bad||0)+1;k.error=e.name+': '+e.message;}
  k.busy=0;
}
const fixture=(n)=>new Blob([Uint8Array.from({length:n},(_,i)=>i)]);
function state(k){return {on:k.on||0,busy:k.busy,bad:k.bad||0,views:[k.a?.byteLength??null,k.nk?.byteLength??null,k.cl?.byteLength??null],buffer:k.a?.buffer.byteLength??null,error:k.error??null}}
(async()=>{
  const cases=[];
  const expected=64;
  for(const size of [0,31,32,47,48,63,64,65,128]){
    const a=[];
    for(const candidate of [false,true]){
      const k={V:4,b:fixture(size)};
      await recover(k,candidate);const first=state(k);
      k.b=fixture(expected);
      await recover(k,candidate);a.push({first,afterValidRetry:state(k)});
    }
    cases.push({size,baseline:a[0],candidate:a[1]});
  }
  const r=cases.find(x=>x.size===32);assert.equal(r.candidate.first.views[0],32);assert.equal(r.candidate.afterValidRetry.on,0);assert.equal(r.candidate.afterValidRetry.bad,2);
  const valid=cases.find(x=>x.size===64);assert.deepEqual(valid.baseline,valid.candidate);
  console.log(JSON.stringify({expected,scope:'synthetic typed-array recovery, not application execution',cases},null,2))
})().catch(e=>{console.error(e);process.exitCode=1});
