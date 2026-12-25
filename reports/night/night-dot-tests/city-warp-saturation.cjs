const fs=require('node:fs'),assert=require('node:assert/strict'),{performance}=require('perf_hooks');
const path=require('node:path');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
function source(root){const s=fs.readFileSync(path.join(root,'game/city.js'),'utf8'),a=s.indexOf('    const f1 = r * 20,'),b=s.indexOf('    return {\n      X,',a);assert.ok(a>=0&&b>a);return s.slice(a,b)}
const old=source(BASE),neo=source(DOT);assert.notEqual(old,neo);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const build=s=>new Function('r','c','s','ss',s+'return warp;');
let state=953;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
const fixtures=[];for(let k=0;k<130;k++){const r=rnd(),an=rnd()*Math.PI*2,c=Math.cos(an),s=Math.sin(an),points=[];for(let q=-10;q<10;q++)for(let p=-10;p<10;p++){const bw=84+58*((r*7.13)%1),bd=60+32*((r*13.7)%1);points.push([(p+.5)*bw,(q+.5)*bd]);}for(let i=0;i<1000;i++)points.push([(rnd()-.5)*1400,(rnd()-.5)*1400]);for(const a of [0,-0,70,210,223.99999999999997,224,224.00000000000003,-224,Number.MAX_VALUE,NaN,Infinity,-Infinity])for(const b of [0,-0,69,224,225,-225,NaN,Infinity])points.push([a,b]);fixtures.push({r,c,s,points});}
const p=build(old),q=build(neo);let cases=0,farCases=0;
for(const f of fixtures){const a=p(f.r,f.c,f.s,ss),b=q(f.r,f.c,f.s,ss);for(const [u,v] of f.points){const x=a(u,v),y=b(u,v);assert.ok(x.every((n,i)=>Object.is(n,y[i])));cases++;if(Number.isFinite(u)&&Number.isFinite(v)&&(Math.abs(u)>224||Math.abs(v)>224))farCases++;}}
function run(f){let sum=0,t=performance.now();for(const x of fixtures){let warp=f(x.r,x.c,x.s,ss);for(const [u,v] of x.points){const a=warp(u,v);if(Number.isFinite(a[0]))sum+=a[0]}}return [performance.now()-t,sum]}
run(p);run(q);let oldMs=[],newMs=[];for(let i=0;i<6;i++){let a=i%2?run(q):run(p),b=i%2?run(p):run(q);assert.ok(Object.is(a[1],b[1]));oldMs.push((i%2?b:a)[0]);newMs.push((i%2?a:b)[0]);}
console.log(JSON.stringify({cases,farCases,identical:true,oldMs,newMs,pass:true}));;
