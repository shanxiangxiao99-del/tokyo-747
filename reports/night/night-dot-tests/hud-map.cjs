const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd();
function load(dir){const s=fs.readFileSync(path.join(dir,'game/hud.js'),'utf8'),a=s.indexOf('  const mk = () => {'),b=s.indexOf('  const LM =',a);return new Function('document','City','let base=null;'+s.slice(a,b)+'mk();return base;');}
const old=load(BASE),neo=load(DOT),document={createElement:()=>({getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>this.data=im.data};}})};
let seed=747;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);const fixture=n=>({MN:n,mask:Uint8Array.from({length:n*n},()=>Math.floor(rnd()*10))});
let bytes=0;const full=fixture(6144);
for(const City of [fixture(17),fixture(2047),fixture(2048),full]){const a=old(document,City).data,b=neo(document,City).data;assert.ok(Buffer.from(a).equals(Buffer.from(b)));bytes+=a.length;}
function run(f){const start=performance.now();f(document,full);return performance.now()-start;}
const oldMs=[],newMs=[];for(let i=0;i<5;i++){const a=i%2?run(neo):run(old),b=i%2?run(old):run(neo);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({cases:4,rgbaBytes:bytes,actualMaskSize:full.MN,bytewiseEqual:true,oldMs,newMs,pass:true}));
