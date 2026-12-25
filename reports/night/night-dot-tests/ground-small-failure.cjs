const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',N=512;
const before=cp.execFileSync('git',['-C',DOT,'show','24efca82803b5984fc3ab476865b7596fd46dca1:game/surfaces.js'],{encoding:'utf8'});
const after=fs.readFileSync(path.join(DOT,'game/surfaces.js'),'utf8'),base=fs.readFileSync(path.join(BASE,'game/surfaces.js'),'utf8');
const source=s=>s.slice(s.indexOf('  const texture ='),s.indexOf('  const metal ='));
async function run(s,kind,fail){
 const pending=[],counts={created:0,draws:0,reads:0,textures:0};
 class Image{constructor(){this.naturalWidth=this.naturalHeight=1024}set src(v){this.id=v.includes('_diff_')?0:v.includes('_nor_')?1:2}decode(){return new Promise((resolve,reject)=>pending.push({resolve,reject,image:this}))}}
 const document={createElement(){counts.created++;let im;return {width:0,height:0,getContext(){return {drawImage(x){im=x;counts.draws++},getImageData(){counts.reads++;if(kind==='read'&&im.id===fail)throw Error('read failure');const a=new Uint8ClampedArray(N*N*4);for(let i=0;i<a.length;i++)a[i]=(i*31+im.id*43)&255;return {data:a}}}}}}};
 const THREE={DataTexture:class{constructor(data,w,h){counts.textures++;this.image={data,width:w,height:h}}}},G={level:1};
 const fn=new Function('size','G','THREE','Image','document',source(s)+'\nreturn packed;')(N,G,THREE,Image,document);
 const promise=fn('asphalt_02',false).then(v=>({value:v}),e=>({error:e.message}));assert.equal(pending.length,3);
 for(let i=0;i<3;i++){
  if(i===fail&&kind==='decode')pending[i].reject(Error('decode failure'));
  else {if(i===fail&&kind==='size')pending[i].image.naturalWidth=0;pending[i].resolve();}
  await Promise.resolve();
  if(i===fail){const result=await promise;assert.ok(result.error);const atFailure={...counts};
   for(let j=i+1;j<3;j++){pending[j].resolve();await Promise.resolve()}
   return {result,atFailure,after:{...counts}};
  }
 }
 return {result:await promise,after:{...counts}};
}
(async()=>{const results=[];for(const kind of ['decode','size','read'])for(const fail of [0,1,2]){
 const a=await run(before,kind,fail),b=await run(after,kind,fail);
 assert.equal(a.result.error,b.result.error);assert.deepEqual(b.after,b.atFailure);assert.equal(b.after.textures,0);
 results.push({kind,fail,error:b.result.error,old:a.after,new:b.after});
}
const a=await run(before,'normal',-1),b=await run(after,'normal',-1),c=await run(base,'normal',-1);
assert.deepEqual(a.after,b.after);assert.ok(Buffer.from(a.result.value.image.data).equals(Buffer.from(b.result.value.image.data)));assert.ok(Buffer.from(c.result.value.image.data).equals(Buffer.from(b.result.value.image.data)));
console.log(JSON.stringify({size:N,results,successBytes:b.result.value.image.data.byteLength,successBytewiseEqual:true,errorsPreserved:true,pass:true}));})().catch(e=>{console.error(e);process.exitCode=1});
