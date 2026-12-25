const assert=require('node:assert/strict'),fs=require('node:fs'),{performance}=require('node:perf_hooks'),path=require('node:path');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base', DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
function load(dir){
 const s=fs.readFileSync(dir+'/game/base.js','utf8'),hash=s.slice(s.indexOf('const hashI ='),s.indexOf('const RNG =')),noise=s.slice(s.indexOf('G.noise2 ='),s.indexOf('/* uniforms every world shader'));
 return new Function('G','THREE',hash+noise+'\nreturn G.noise2;')({},THREE);
}
const old=load(BASE), neo=load(DOT);
function run(f){let t=performance.now();const tex=f(),ms=performance.now()-t;return {tex,ms};}
const a=run(old),b=run(neo);
function eq(a,b){
 assert.ok(Buffer.from(a.image.data.buffer).equals(Buffer.from(b.image.data.buffer)));
 for(const k of ['width','height'])assert.equal(a.image[k],b.image[k]);for(const k of ['format','type','wrapS','wrapT','minFilter','magFilter','generateMipmaps'])assert.equal(a[k],b[k]);
}
eq(a.tex,b.tex);const oldMs=[],newMs=[];
for(let i=0;i<5;i++){const x=i%2?run(neo):run(old),y=i%2?run(old):run(neo);eq(x.tex,y.tex);oldMs.push(i%2?y.ms:x.ms);newMs.push(i%2?x.ms:y.ms);x.tex.dispose();y.tex.dispose();}
console.log(JSON.stringify({words:a.tex.image.data.length,bytewiseEqual:true,oldMs,newMs,pairs:5,pass:true}));
