const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',MS=512;
const old=cp.execFileSync('git',['-C',DOT,'show','68ac8fdcf8883ed4122521d6106ca7fd3a1b3201:game/surfaces.js'],{encoding:'utf8'});
const neo=fs.readFileSync(path.join(DOT,'game/surfaces.js'),'utf8'),base=fs.readFileSync(path.join(BASE,'game/surfaces.js'),'utf8');
const source=s=>s.slice(s.indexOf('  const mats = async'),s.indexOf('  Surfaces.mat ='));
async function run(s,fail,kind){
 const pending=[],stats={created:0,draws:0,reads:0,disposed:0,uploads:0};
 const placeholder={dispose(){stats.disposed++}},G={level:1,u:{tMat:{value:placeholder}}};
 class Image{set src(v){this.id=2*Number(v.match(/mat(\d)/)[1])+Number(v.includes('n.jpg'));}decode(){return new Promise((resolve,reject)=>pending.push({resolve,reject}));}}
 const document={createElement(){stats.created++;let im;return {width:0,height:0,getContext(){return {drawImage(x){im=x;stats.draws++},getImageData(){stats.reads++;if(kind==='read'&&im.id===fail)throw Error('read failure');return {data:new Uint8ClampedArray(MS*MS*4).fill(im.id)}}}}}}};
 const THREE={DataArrayTexture:class{constructor(data,w,h,d){stats.uploads++;this.image={data,width:w,height:h,depth:d}}},RepeatWrapping:1,LinearMipmapLinearFilter:2,LinearFilter:3};
 const fn=new Function('ms','MATS','G','THREE','Image','document',source(s)+'\nreturn mats;')(MS,8,G,THREE,Image,document);
 const result=fn().then(()=>null,e=>e.message);assert.equal(pending.length,16);
 for(let i=0;i<16;i++){
  if(i===fail&&kind==='decode')pending[i].reject(Error('decode failure'));else pending[i].resolve();
  await Promise.resolve();
  if(i===fail){const error=await result;assert.equal(error,kind+' failure');assert.equal(G.u.tMat.value,placeholder);assert.equal(stats.uploads,0);assert.equal(stats.disposed,0);const atFailure={...stats};
   for(let j=i+1;j<16;j++){pending[j].resolve();await Promise.resolve()}await Promise.resolve();
   return {atFailure,after:{...stats},error};
  }
 }
 assert.equal(await result,null);assert.equal(stats.uploads,1);assert.equal(stats.disposed,1);return G.u.tMat.value.image.data;
}
(async()=>{const rows=[];for(const kind of ['decode','read'])for(const fail of [0,7,15]){
 const a=await run(old,fail,kind),b=await run(neo,fail,kind),c=await run(base,fail,kind);
 assert.equal(a.error,b.error);assert.equal(c.error,b.error);assert.deepEqual(b.atFailure,b.after);assert.equal(b.after.created,fail+(kind==='read'?1:0));assert.equal(a.after.created,kind==='read'?16:15);
 rows.push({kind,fail,old:a,new:b});
}
const a=await run(old,-1,'decode'),b=await run(neo,-1,'decode'),c=await run(base,-1,'decode');
assert.ok(Buffer.from(a).equals(Buffer.from(b)));assert.ok(Buffer.from(c).equals(Buffer.from(b)));
console.log(JSON.stringify({size:MS,successBytes:b.byteLength,successBytewiseEqual:true,fallbackPreserved:true,rows,pass:true}));})().catch(e=>{console.error(e);process.exitCode=1});
