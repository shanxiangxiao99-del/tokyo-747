const assert=require('node:assert/strict');
const C=6<<20;
// Exact generic read/publication state machine from 2789f2a; consumer is a fixture.
async function recover(o,wear){
 const k=o.K.pk;
 if(k.on||k.busy)return;
 k.busy=1;k.cancelled=false;const blob=k.b;
 try{
  if(!k.a){
   const n=k.V*16;
   if(blob.size!==undefined&&blob.size!==n)throw new RangeError('landmark size');
   const bytes=n>C?new Uint8Array(n):null;let buffer=bytes?.buffer;
   for(let i=0;i<n||i===0;i+=C){
    const end=Math.min(n,i+C),part=await (bytes?blob.slice(i,end):blob).arrayBuffer();
    if(k.cancelled||o.K?.pk!==k||k.b!==blob)return;
    if(part.byteLength!==end-i)throw new RangeError('landmark chunk');
    if(bytes)bytes.set(new Uint8Array(part),i);else buffer=part;
   }
   const a=new Uint16Array(buffer,0,k.V*4),nk=new Int8Array(buffer,k.V*8,k.V*4),cl=new Uint8Array(buffer,k.V*12,k.V*4);
   k.a=a;k.nk=nk;k.cl=cl;
  }
  wear(o);
 }catch(e){if(k.cancelled||o.K?.pk!==k||k.b!==blob)return;k.bad=(k.bad||0)+1}
 finally{k.busy=0}
}
const blob=(n,val=7)=>new Blob([new Uint8Array(n).fill(val)]);
const actual=(k)=>({on:k.on||0,busy:k.busy||0,bad:k.bad||0,viewBytes:[k.a?.byteLength||0,k.nk?.byteLength||0,k.cl?.byteLength||0],firstValue:k.a?.[0]??null});
const render=o=>{o.K.pk.on=1};
(async()=>{
 let rows=[];
 for(const n of [0,31,32,47,48,63,65]){
  const k={V:4,b:blob(n)},o={K:{pk:k}};await recover(o,render);
  const first=actual(k); k.b=blob(64);await recover(o,render); const retry=actual(k);
  assert.deepEqual(first.viewBytes,[0,0,0]);assert.equal(retry.on,1);assert.equal(retry.firstValue,1799);
  rows.push({n,first,retry});
 }
 let resolve;const old={V:4,b:{size:64,arrayBuffer:()=>new Promise(r=>resolve=r)}},fresh={V:4,b:blob(64,9)},o={K:{pk:old}};
 const pending=recover(o,render);o.K.pk=fresh;await recover(o,render);resolve(new ArrayBuffer(64));await pending;
 const replacement={old:actual(old),fresh:actual(fresh)};assert.equal(old.on||0,0);assert.equal(fresh.a[0],2313);
 // Consumer throws after acquiring a resource. No rollback supplied by consumer fixture.
 const k={V:4,b:blob(64)},obj={K:{pk:k}},owned=new Set();let throws=true,count=0;
 const consumer=(o)=>{owned.add(++count);if(throws){throws=false;throw Error('fixture after acquire')}o.K.pk.on=1};
 await recover(obj,consumer);const failed={...actual(k),owned:owned.size};await recover(obj,consumer);const retry={...actual(k),owned:owned.size};
 assert.equal(failed.owned,1);assert.equal(retry.owned,2);
 // Same-length altered content passes the length check; this is an integrity boundary, not a real corruption claim.
 const altered={V:4,b:blob(64,3)};await recover({K:{pk:altered}},render);assert.equal(altered.a[0],771);
 console.log(JSON.stringify({lengthRecovery:rows,replacement,consumerFailure:{failed,retry,note:'mock resource acquisition, not actual WebGL'},sameLengthAltered:actual(altered)},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
