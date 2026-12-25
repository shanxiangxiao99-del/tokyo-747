const fs=require('node:fs'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks')
const path=require('node:path');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd();
function source(root){const s=fs.readFileSync(path.join(root,'game/shore.js'),'utf8'),a=s.indexOf('    const m2 = st * 2;'),b=s.indexOf('    const t = new THREE.DataTexture(T, M, M',a);assert.ok(a>=0&&b>a);return s.slice(a,b);}
const old=source(BASE),neo=source(DOT);
assert.notEqual(old,neo);
const build=src=>new Function('M','MN','st','HX','A','B','T','mask','Bc','So','clamp',src);
const p=build(old),q=build(neo);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),Bc={W:112,k:(x,z)=>((Math.sin(x/64)+Math.cos(z/81)+2)/4)},So={w:(x,z)=>((Math.sin(x/128)+Math.cos(z/85)+2)/4)};
function fixture(M,type){const MN=M*2,st=8,HX=-24576,A=new Float32Array(M*M),B=new Float32Array(M*M),mask=new Uint8Array(MN*MN).fill(1); for(let j=0,o=0;j<M;j++)for(let i=0;i<M;i++,o++){let d=type===0 ? Math.abs(i-M*.5+Math.sin(j/40)*30) : type===1 ? ((Math.imul(i,769)^Math.imul(j,821))>>>0)%100/4 : Math.abs((i%16)-8);if(type===2&&i===0)d=NaN;if((i+j)%2)A[o]=d;else B[o]=d;}return {M,MN,st,HX,A,B,mask};}
function run(fn,c){const {M,MN,st,HX,A,B,mask}=c,T=new Uint8Array(M*M*2),m=mask.slice();const t=performance.now();fn(M,MN,st,HX,A,B,T,m,Bc,So,clamp);return {T,m,ms:performance.now()-t};}
let bytes=0,res=[];
for(const M of [1,17,256,3072])for(const type of [0,1,2]){if(M===3072&&type===2)continue;let c=fixture(M,type),x=run(p,c),y=run(q,c);assert.ok(Buffer.from(x.T).equals(Buffer.from(y.T)));assert.ok(Buffer.from(x.m).equals(Buffer.from(y.m)));bytes+=x.T.length+x.m.length;if(M===3072){let oldMs=[],newMs=[];for(let i=0;i<6;i++){let a,b;if(i%2){b=run(q,c);a=run(p,c)}else{a=run(p,c);b=run(q,c)}oldMs.push(a.ms);newMs.push(b.ms);}res.push({type,oldMs,newMs})}}
console.log(JSON.stringify({bytes,bytewiseEqual:true,results:res,pass:true}))
