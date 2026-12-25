const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),HS=49152,HX=-25076;
const read=(dir,name)=>fs.readFileSync(path.join(dir,'game',name),'utf8');
const base=read(BASE,'base.js'),hashI=new Function(base.slice(base.indexOf('const hashI ='),base.indexOf('const RNG ='))+'return hashI;')();
function angle(dir){const s=read(dir,'knot.js'),a=s.indexOf('an = Math.asin('),b=s.indexOf(';',a);return new Function('ux','uz','vx','vz','const D=ux*vz-uz*vx;return '+s.slice(a+5,b));}
const old=angle(BASE),neo=angle(DOT);let seed=511;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
let checks=0,invalidOld=0,invalidNew=0;for(let i=0;i<100000;i++){const u=Math.round(rnd()*20000-10000),v=Math.round(rnd()*20000-10000);if(!u&&!v)continue;const x=-v,y=u,a=old(u,v,x,y),b=neo(u,v,x,y);checks++;if(!Number.isFinite(a)){invalidOld++;assert.equal(b,Math.PI/2);}else assert.ok(Object.is(a,b));if(!Number.isFinite(b))invalidNew++;}
for(let i=0;i<100000;i++){const u=rnd()*1000-500,v=rnd()*1000-500,x=rnd()*1000-500,y=rnd()*1000-500,a=old(u,v,x,y),b=neo(u,v,x,y);checks++;assert.ok(Object.is(a,b));}
function actual(dir){const s=read(dir,'knot.js'),City={keep:[],cls:()=>1},Kn=new Function('HS','HX','City','hashI',s.slice(0,s.indexOf('  Kn.lift ='))+'}\nreturn Kn;')(HS,HX,City,hashI),d=JSON.parse(read(dir,'tokyo.json')),mask=new Uint8Array((HS/8)**2).fill(1);Kn.ring(d);Kn.plan(d,mask,HS/8);return {crossings:Kn.K,keep:City.keep,mask};}
const a=actual(BASE),b=actual(DOT);assert.deepStrictEqual(a.crossings,b.crossings);assert.deepStrictEqual(a.keep,b.keep);assert.ok(Buffer.from(a.mask).equals(Buffer.from(b.mask)));assert.ok(invalidOld>0);assert.equal(invalidNew,0);
console.log(JSON.stringify({checks,invalidOld,invalidNew,validAnglesIdentical:true,realMapCrossings:a.crossings.length,mapMaskBytes:a.mask.length,realRoadDataEqualWithLandStub:true,pass:true}));
