/* Evaluate persistent-cache candidates without changing production.
   Actual local 16 material JPEGs through actual mats() and native Canvas.
   Node filesystem and zlib only, NOT browser IndexedDB. Temporary files removed. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks'),{createHash}=require('node:crypto'),{deflateSync,inflateSync}=require('node:zlib');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const source=fs.readFileSync(path.join(DOT,'game/surfaces.js'),'utf8'),a=source.indexOf('  const mats = async () => {'),b=source.indexOf('  Surfaces.mat =',a),code=source.slice(a,b);
assert.ok(a>=0&&b>a);
const paths=Array.from({length:16},(_,i)=>'textures/mat'+(i>>1)+(i&1?'n':'')+'.jpg');
const fileBytes=paths.map(p=>fs.readFileSync(path.join(DOT,'game',p)));
const hash=(v)=>createHash('sha256').update(v).digest('hex');
function key(size,code,files){const h=createHash('sha256');h.update(JSON.stringify({format:'dot-evaluation-v1',size,layers:16,three:THREE.REVISION,source:hash(code),assets:files.map(hash)}));return h.digest('hex')}
async function run(ms){
 const G={level:ms===1024?2:1,u:{tMat:{value:{dispose(){}}}}};
 class Image{async decode(){this.image=await loadImage(path.join(DOT,'game',this.src))}}
 let canvases=0;
 const document={createElement(){canvases++;let width=0,height=0,native=null;return {set width(v){width=v;if(!width)native=null},set height(v){height=v;if(!height)native=null},getContext(){native=createCanvas(width,height);const ctx=native.getContext('2d');return {set globalCompositeOperation(v){ctx.globalCompositeOperation=v},drawImage(im,...args){ctx.drawImage(im.image,...args)},getImageData(...args){return ctx.getImageData(...args)}}}}}};
 const mats=new Function('ms','MATS','Image','document','THREE','G',code+'\nreturn mats;')(ms,8,Image,document,THREE,G);
 const start=performance.now();await mats();const elapsed=performance.now()-start,t=G.u.tMat.value;
 return {bytes:Buffer.from(t.image.data.buffer,t.image.data.byteOffset,t.image.data.byteLength),elapsed,canvases,meta:{width:t.image.width,height:t.image.height,depth:t.image.depth,wrapS:t.wrapS,wrapT:t.wrapT,minFilter:t.minFilter,magFilter:t.magFilter,generateMipmaps:t.generateMipmaps,anisotropy:t.anisotropy}};
}
const timed=fn=>{const start=performance.now(),value=fn();return {value,ms:performance.now()-start}};
(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'dot-material-cache-')),out=[];
 try{
  for(const size of [512,1024]){
   const first=await run(size),raw=first.bytes,k=key(size,code,fileBytes);
   const variant=fileBytes.slice();variant[0]=Buffer.concat([variant[0],Buffer.from([0])]);
   assert.notEqual(k,key(size,code,variant));assert.notEqual(k,key(size===512?1024:512,code,fileBytes));assert.notEqual(k,key(size,code+' ',fileBytes));
   const z=timed(()=>deflateSync(raw,{level:1})),rawPath=path.join(tmp,'raw'),zipPath=path.join(tmp,'deflate');
   const writeRaw=timed(()=>fs.writeFileSync(rawPath,raw)),writeZip=timed(()=>fs.writeFileSync(zipPath,z.value));
   const rounds=[];
   for(let i=0;i<5;i++){
    // All cache reads are warm filesystem reads, not comparable to a real
    // browser IndexedDB transaction; include inflate but exclude verification.
    let build,rr,cr;
    if(i%2===0){build=await run(size);rr=timed(()=>fs.readFileSync(rawPath));cr=timed(()=>inflateSync(fs.readFileSync(zipPath)))}
    else{cr=timed(()=>inflateSync(fs.readFileSync(zipPath)));rr=timed(()=>fs.readFileSync(rawPath));build=await run(size)}
    assert.ok(build.bytes.equals(raw));assert.deepEqual(build.meta,first.meta);
    assert.ok(rr.value.equals(raw));assert.ok(cr.value.equals(raw));
    rounds.push({generateMs:build.elapsed,rawReadMs:rr.ms,compressedReadInflateMs:cr.ms});
   }
   // Truncated cache must not become a texture.
   assert.throws(()=>inflateSync(z.value.subarray(0,z.value.length-12)));
   assert.notEqual(raw.length,raw.subarray(0,-4).length);
   out.push({size,inputJPEGBytes:fileBytes.reduce((n,x)=>n+x.length,0),rawBytes:raw.length,compressedBytes:z.value.length,compressMs:z.ms,rawWriteMs:writeRaw.ms,compressedWriteMs:writeZip.ms,firstGenerateMs:first.elapsed,canvases:first.canvases,sha256:hash(raw),cacheKey:k,cacheKeyChangesForAssetSizeSource:true,truncationRejected:true,meta:first.meta,rounds});
  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
 console.log(JSON.stringify({pass:true,kind:'local Node filesystem/cache candidate experiment; not IndexedDB, browser, GPU or production cache',results:out}));
})().catch(e=>{console.error(e);process.exitCode=1});
