// Standalone localhost-only test; run node browser-idb-eval.cjs, open printed URL, wait for DOT CACHE DONE, then stop server.
const http=require('http');const html=`<!doctype html><meta charset="utf-8"><title>Dot cache measurement</title><h1>Browser cache measurement</h1><pre id="out">Starting</pre><script>
(async()=>{
const out=document.getElementById('out'),name='dot-cache-eval-'+Date.now()+'-'+Math.random().toString(36).slice(2),result={kind:'real browser IndexedDB, synthetic bytes, localhost only',sizes:[],cleaned:false};
let db;
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const done=t=>new Promise((resolve,reject)=>{t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)});
try{
 const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('cache');let now=performance.now();db=await req(r);result.openMs=performance.now()-now;
 for(const bytes of [16777216,67108864]){
  let data=new Uint8Array(bytes);let x=123456;for(let i=0;i<bytes;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;data[i]=x>>>24}
  const row={bytes,rounds:[],equal:true};let t0=performance.now();let tx=db.transaction('cache','readwrite'),doneWrite=done(tx);tx.objectStore('cache').put(data.buffer,'value');await doneWrite;row.coldWriteMs=performance.now()-t0;
  for(let i=0;i<5;i++){
   t0=performance.now();tx=db.transaction('cache','readonly');let doneRead=done(tx);const val=await req(tx.objectStore('cache').get('value'));await doneRead;const readMs=performance.now()-t0;const v=new Uint8Array(val);let same=v.length===data.length;for(let j=0;same&&j<data.length;j++)if(v[j]!==data[j])same=false;row.equal&&=same;row.rounds.push(readMs)
  }
  result.sizes.push(row);out.textContent=JSON.stringify(result,null,2);
 }
}catch(e){result.error=e.name+': '+e.message}finally{
 if(db)db.close();
 try{await req(indexedDB.deleteDatabase(name));result.cleaned=true}catch(e){result.cleanupError=e.name}
 result.finished=true;out.textContent=JSON.stringify(result,null,2);document.title='DOT CACHE DONE';
}
})();
</script>`;http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)}).listen(18573,'127.0.0.1',()=>console.log('DOT_READY http://127.0.0.1:18573/'));
