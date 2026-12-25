const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const base=fs.readFileSync(path.join(BASE,'game/base.js'),'utf8'),RNG=new Function(base.slice(base.indexOf('const RNG ='),base.indexOf('/* ---------- sky:'))+'return RNG;')(),TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v;
function load(dir){const s=fs.readFileSync(path.join(dir,'game/fx.js'),'utf8'),a=s.indexOf('  Fx.waves = () => {'),b=s.indexOf('  const top =',a),Fx={};new Function('Fx','THREE','RNG','TAU','clamp',s.slice(a,b).replace('    Fx.tW = t;','    Fx.tW = t; Fx.scratch = a;'))(Fx,THREE,RNG,TAU,clamp);return Fx;}
const old=load(BASE),neo=load(DOT);
old.waves();neo.waves();const a=old.tW,b=neo.tW;
assert.ok(Buffer.from(a.image.data.buffer).equals(Buffer.from(b.image.data.buffer)),'texture bytes changed');
for(const k of ['wrapS','wrapT','minFilter','magFilter','generateMipmaps','anisotropy','format','type'])assert.equal(a[k],b[k]);
let changed=0,max=0;for(let i=0;i<old.scratch.length;i++)if(!Object.is(old.scratch[i],neo.scratch[i])){changed++;max=Math.max(max,Math.abs(old.scratch[i]-neo.scratch[i]));}
const run=x=>{const t=performance.now();x.waves();return performance.now()-t;};
const oldMs=[],newMs=[];for(let i=0;i<5;i++){const a=i%2?run(neo):run(old),b=i%2?run(old):run(neo);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({textureBytes:a.image.data.length,textureBytewiseEqual:true,scratchWords:old.scratch.length,scratchChanged:changed,scratchMaxDifference:max,oldMs,newMs,pass:true}));
