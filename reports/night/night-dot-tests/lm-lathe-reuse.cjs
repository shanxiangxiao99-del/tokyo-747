const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{performance}=require('perf_hooks');
const {execFileSync}=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
function source(s){const a=s.indexOf('  const hex ='),b=s.indexOf('  Lm.Mesh = Mesh;',a);assert.ok(a>=0&&b>a);return s.slice(a,b)}
const old=source(execFileSync('git',['-C',DOT,'show','9444a933c45485cc9c77dc4a4e7f1dceb1edaac3:game/land.js'],{encoding:'utf8'})),neo=source(fs.readFileSync(path.join(DOT,'game/land.js'),'utf8')),base=source(fs.readFileSync(path.join(BASE,'game/land.js'),'utf8'));assert.notEqual(old,neo);
const build=s=>new Function('TAU','Math',s+'return Mesh;')(Math.PI*2,Math),p=build(old),q=build(neo),r=build(base);
let state=953;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
const fixtures=Array.from({length:640},(_,i)=>{const n=2+i%18,L=Array.from({length:n},(_,j)=>[j%7?rnd()*50:j===0?0:2,(j-2)*rnd()*3]),m=i%11===0?3.5:i%17===0?0:4+i%35,col=i%3? [rnd(),rnd(),rnd()]:(i,j)=>[i*.01,j*.02,.7];return {L,m,col,a0:(rnd()-.5)*10,x:(rnd()-.5)*300,z:(rnd()-.5)*300};});
const mesh=(F,x)=>{const m=new F('stone',x.m>15);if(x.m>15)m.as(2);m.lathe(x.x,x.z,x.L,x.m,x.col,x.a0);return m.end()};
let bytes=0,verts=0;for(const x of fixtures){let a=mesh(p,x),b=mesh(q,x),c=mesh(r,x);for(const k of ['p','n','c','k']){if(!a[k]){assert.equal(a[k],b[k]);continue;}assert.ok(Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)),k);assert.ok(Buffer.from(a[k].buffer).equals(Buffer.from(c[k].buffer)),k);bytes+=a[k].byteLength;}assert.equal(a.kind,b.kind);assert.equal(a.fix,b.fix);verts+=a.p.length/3;}
function run(F){let t=performance.now();for(const x of fixtures)mesh(F,x);return performance.now()-t;}run(p);run(q);let oldMs=[],newMs=[];for(let i=0;i<8;i++){let a=i%2?run(q):run(p),b=i%2?run(p):run(q);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({meshes:fixtures.length,vertices:verts,bytes,identical:true,oldMs,newMs,pass:true}));;
