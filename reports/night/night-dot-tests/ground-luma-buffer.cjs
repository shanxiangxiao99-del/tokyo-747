const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks'),cp=require('node:child_process');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
const before=cp.execFileSync('git',['-C',DOT,'show','cbd79a8565f17817d00447ef1f88fc0339a6fb44:game/surfaces.js'],{encoding:'utf8'});
const after=fs.readFileSync(path.join(DOT,'game/surfaces.js'),'utf8'),base=fs.readFileSync(path.join(BASE,'game/surfaces.js'),'utf8');
function source(s){const a=s.indexOf('  const linear = '),b=s.indexOf('  const packed = ',a),c=s.indexOf('    // Modulate',b),d=s.indexOf('    return texture(rgb);',c);return s.slice(a,b)+'\nreturn function(rgb,n,arm,size){'+s.slice(c,d)+'return rgb;};';}
function load(s,stats){const F=stats?new Proxy(Float32Array,{construct(target,args){const a=Reflect.construct(target,args);if(args[0] instanceof ArrayBuffer)stats.reused+=a.byteLength;else stats.allocated+=a.byteLength;return a;},get(t,k){const x=t[k];return typeof x==='function'?x.bind(t):x;}}):Float32Array;return new Function('Float32Array',source(s))(F);}
function fixture(n,mode,seed){let state=seed;const bytes=()=>{const a=new Uint8Array(n*n*4);for(let i=0;i<a.length;i++){state=Math.imul(state,1664525)+1013904223>>>0;a[i]=mode===0?0:mode===1?255:state>>>24;}return a;};return [bytes(),mode===3?undefined:bytes(),mode===3?undefined:bytes(),n];}
async function real(n,id,grass){const rgba=async channel=>{const image=await loadImage(path.join(DOT,'game','textures',id+'_'+channel+'_1k.jpg')),c=createCanvas(n,n),g=c.getContext('2d');g.drawImage(image,0,0,n,n);return new Uint8Array(g.getImageData(0,0,n,n).data.buffer);};return [await rgba('diff'),grass?undefined:await rgba('nor_gl'),grass?undefined:await rgba('arm'),n];}
function verify(f,g,h,fixture){const copy=()=>[fixture[0].slice(),...fixture.slice(1)],a=f(...copy()),b=g(...copy()),c=h(...copy());assert.ok(Buffer.from(a).equals(Buffer.from(b)));assert.ok(Buffer.from(a).equals(Buffer.from(c)));return a.byteLength;}
function time(f,fixtures){const input=fixtures.map(x=>[x[0].slice(),...x.slice(1)]);const t=performance.now();for(const x of input)f(...x);return performance.now()-t}
(async()=>{const aStats={allocated:0,reused:0},bStats={allocated:0,reused:0},a=load(before,aStats),b=load(after,bStats),z=load(base),p=load(before),q=load(after);let bytes=0,synthetic=0,actual=0,groups=[];
for(const size of [32,512,1024])for(const mode of [0,1,2,3]){bytes+=verify(a,b,z,fixture(size,mode,size+mode));synthetic++}
for(const size of [512,1024]){const fixtures=[];for(const [id,grass] of [['asphalt_02',false],['concrete_floor_02',false],['grass_ground',true]]){const f=await real(size,id,grass);bytes+=verify(a,b,z,f);actual++;fixtures.push(f)}
time(p,fixtures);time(q,fixtures);const oldMs=[],newMs=[];for(let i=0;i<8;i++){const x=i%2?time(q,fixtures):time(p,fixtures),y=i%2?time(p,fixtures):time(q,fixtures);oldMs.push(i%2?y:x);newMs.push(i%2?x:y)}groups.push({size,oldMs,newMs})}
console.log(JSON.stringify({synthetic,actual,bytes,old:aStats,new:bStats,groups,bytewiseEqual:true,pass:true}));
})().catch(e=>{console.error(e);process.exitCode=1});
