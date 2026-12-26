const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd();
const old=cp.execFileSync('git',['-C',DOT,'show','fe4009aeda1518e696c6612dffe81f7905e8bd73:game/city.js'],{encoding:'utf8'}),neo=fs.readFileSync(path.join(DOT,'game/city.js'),'utf8');
function source(s){const a=s.indexOf('  const readMask ='),b=s.indexOf('    /* hairlines of water',a);assert.ok(a>=0&&b>a);return s.slice(a,b)+'return mask; }; return City.load;';}
const N=32;
async function run(s,kind){
 const counts={decoded:0,closed:0,canvasCreated:0,canvasCleared:0,draws:0,reads:0},pending={};
 const City={},value={land:[[[0,0,8,0,8,8,0,8]]]};
 const wait=k=>new Promise((resolve,reject)=>pending[k]={resolve,reject});
 const fetch=p=>p==='tokyo.json'?wait('json').then(v=>({ok:true,json:()=>v})):Promise.resolve({ok:true,blob:()=>Promise.resolve({})});
 const createImageBitmap=()=>wait('bitmap').then(()=>{counts.decoded++;return {close(){counts.closed++}}});
 const document={createElement(){counts.canvasCreated++;if(kind==='canvas')throw Error('canvas');let w=0,h=0,seen=false;const ctx={
 fillRect(){},beginPath(){},lineTo(){},moveTo(){},closePath(){},fill(){},
 drawImage(){counts.draws++;if(kind==='draw')throw Error('draw')},
 getImageData(x,y,w,h){counts.reads++;if(kind==='read')throw Error('read');const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)data[i*4]=(i*31+y*11)&255;return {data}}};
 return {set width(v){if(w&&!v&&!seen){seen=true;counts.canvasCleared++}w=v},set height(v){h=v},getContext(){return ctx}}}};
 const fn=new Function('City','fetch','createImageBitmap','document','HS','HX','let MN,mask;'+source(s))(City,fetch,createImageBitmap,document,N*8,0);
 const p=fn(()=>{}).then(v=>({value:v}),e=>({error:e.message}));
 while(!pending.bitmap)await Promise.resolve();
 if(kind==='json-before'){pending.json.reject(Error('json'));const result=await p;pending.bitmap.resolve();for(let i=0;i<8;i++)await Promise.resolve();return {result,counts};}
 if(kind==='json-after'){pending.bitmap.resolve();for(let i=0;i<8;i++)await Promise.resolve();pending.json.reject(Error('json'));return {result:await p,counts};}
 if(kind==='bitmap'){pending.bitmap.reject(Error('bitmap'));pending.json.resolve(value);return {result:await p,counts};}
 pending.json.resolve(value);pending.bitmap.resolve();
 return {result:await p,counts};
}
(async()=>{const results=[];for(const kind of ['normal','json-before','json-after','bitmap','canvas','draw','read']){
 const a=await run(old,kind),b=await run(neo,kind);
 if(kind==='normal'){assert.deepEqual(a.result.value,b.result.value);assert.deepEqual(a.counts,b.counts);}
 else {assert.equal(a.result.error,b.result.error);assert.equal(b.counts.closed,b.counts.decoded);}
 if(kind==='draw'||kind==='read')assert.equal(b.counts.canvasCleared,1);
 results.push({kind,error:a.result.error??null,bytes:a.result.value?.length??0,old:a.counts,new:b.counts});
}
console.log(JSON.stringify({results,normalBytesIdentical:true,errorsPreserved:true,pass:true}));})().catch(e=>{console.error(e);process.exitCode=1});
