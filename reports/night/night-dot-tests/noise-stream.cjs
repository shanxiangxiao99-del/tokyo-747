const assert=require('node:assert/strict'),fs=require('node:fs'),{performance}=require('node:perf_hooks'),path=require('node:path');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439', DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
function load(dir,raw,stats){
 const s=raw||fs.readFileSync(dir+'/game/base.js','utf8'),hash=s.slice(s.indexOf('const hashI ='),s.indexOf('const RNG =')),noise=s.slice(s.indexOf('G.noise2 ='),s.indexOf('/* uniforms every world shader'));
 const track=ctor=>stats?new Proxy(ctor,{construct(target,args){const a=Reflect.construct(target,args);stats.bytes+=a.byteLength;stats.count++;return a;}}):ctor;return new Function('G','THREE','Float32Array','Float64Array','Uint16Array',hash+noise+'\nreturn G.noise2;')({},THREE,track(Float32Array),track(Float64Array),track(Uint16Array));
}
const before=require("node:child_process").execFileSync("git",["-C",DOT,"show","a36cbdde953d45b5aa659b86f85a12598c1186c5:game/base.js"],{encoding:"utf8"});const baseline=load(BASE),old=load(DOT,before),neo=load(DOT);
function run(f){let t=performance.now();const tex=f(),ms=performance.now()-t;return {tex,ms};}
const a=run(old),b=run(neo);
function eq(a,b){
 assert.ok(Buffer.from(a.image.data.buffer).equals(Buffer.from(b.image.data.buffer)));
 for(const k of ['width','height'])assert.equal(a.image[k],b.image[k]);for(const k of ['format','type','wrapS','wrapT','minFilter','magFilter','generateMipmaps'])assert.equal(a[k],b[k]);
}
eq(a.tex,b.tex);const original=run(baseline);eq(original.tex,b.tex);original.tex.dispose();const oldMs=[],newMs=[];
for(let i=0;i<8;i++){const x=i%2?run(neo):run(old),y=i%2?run(old):run(neo);eq(x.tex,y.tex);oldMs.push(i%2?y.ms:x.ms);newMs.push(i%2?x.ms:y.ms);x.tex.dispose();y.tex.dispose();}
const oldAllocated={count:0,bytes:0},newAllocated={count:0,bytes:0};const oa=load(DOT,before,oldAllocated)(),na=load(DOT,null,newAllocated)();eq(oa,na);oa.dispose();na.dispose();console.log(JSON.stringify({oldAllocated,newAllocated,words:a.tex.image.data.length,bytewiseEqual:true,oldMs,newMs,pairs:8,pass:true}));
