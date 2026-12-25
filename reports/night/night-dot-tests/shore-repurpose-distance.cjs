const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),{performance}=require('node:perf_hooks');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
const before=cp.execFileSync('git',['-C',DOT,'show','cf8c4eb1f70649e5abbe0761e53c08d92ac77933:game/shore.js'],{encoding:'utf8'});
const after=fs.readFileSync(path.join(DOT,'game/shore.js'),'utf8'),base=fs.readFileSync(path.join(BASE,'game/shore.js'),'utf8');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),HX=-4096,st=8,Bc={W:112,k:(x,z)=>((Math.round(x/128)+Math.round(z/128))%7===0?.8:0)},So={w:(x,z)=>((x+z)%321+321)%321/321};
function build(src){
 const sweep=src.slice(src.indexOf('    const sweep ='),src.indexOf('    sweep(F, N)'));
 const stage=src.slice(src.indexOf('    const M = MN >> 1,'),src.indexOf('    const t = new THREE.DataTexture(T, M, M'));
 return new Function('MN','mask','HX','st','clamp','Bc','So','Float32Array','let old=mask.slice();'+sweep+stage+'\nreturn T;');
}
const p=build(before),q=build(after),z=build(base);
function run(f,input,n){
 let bytes=0,reused=0;const mask=input.slice(),track=new Proxy(Float32Array,{construct(target,args){const a=Reflect.construct(target,args);if(args[0] instanceof ArrayBuffer)reused+=a.byteLength;else bytes+=a.byteLength;return a;}});
 const t=performance.now(),tex=f(n,mask,HX,st,clamp,Bc,So,track),ms=performance.now()-t;
 return {tex,mask,ms,bytes,reused};
}
function equal(a,b){assert.ok(Buffer.from(a.tex.buffer).equals(Buffer.from(b.tex.buffer)));assert.ok(Buffer.from(a.mask.buffer).equals(Buffer.from(b.mask.buffer)))}
function fixture(n,k){const mask=new Uint8Array(n*n);for(let y=0,o=0;y<n;y++)for(let x=0;x<n;x++,o++){const land=k===0?0:k===1?1:k===2?(x+y)%2:k===3?(x>n*.5+Math.sin(y/20)*n*.15):((x>>5)^(y>>6))&1;if(land)mask[o]=(x+y)%19===0?2:1;}return mask;}
let bytes=0,cases=[];
for(const [n,k] of [[32,0],[32,1],[128,2],[256,3],[512,4],[6144,3]]){
 const f=fixture(n,k),a=run(p,f,n),b=run(q,f,n);equal(a,b);equal(a,run(z,f,n));bytes+=a.tex.byteLength+a.mask.byteLength;let oldMs=[],newMs=[];
 if(n===6144)for(let i=0;i<5;i++){const x=i%2?run(q,f,n):run(p,f,n),y=i%2?run(p,f,n):run(q,f,n);equal(a,x);equal(a,y);oldMs.push(i%2?y.ms:x.ms);newMs.push(i%2?x.ms:y.ms)}
 cases.push({size:n,pattern:k,oldBytes:a.bytes,newBytes:b.bytes,reusedBytes:b.reused,oldMs,newMs});
}
console.log(JSON.stringify({cases,verifiedBytes:bytes,bytewiseEqual:true,pass:true}));
