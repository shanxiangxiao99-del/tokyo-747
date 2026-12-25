const BASE = process.env.TOKYO_BASE || '/tmp/tokyo-base', DOT = process.env.TOKYO_DOT || process.cwd();
const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require(DOT + '/game/three.min.js');
const V3=(...x)=>new THREE.Vector3(...x),HX=-25076,HS=49152,CH=1024,CN=48,GY=4;
function load(path){
 const s=fs.readFileSync(path,'utf8'),part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 const Bd={L:[],hid:[],fine:1},City={grid:[],px:{},forget(...a){events.push(['forget',...a])},hit(){return null;}},events=[];
 let seed=747,rolls=0;const rand=()=>{rolls++;return ((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);};
 const code=part('  const FH =','  /*') // FH body may be followed by another const, inspect below
 +part('  const sv0 =','  const layer =');
 const helpers=`
 const Math=Object.assign(Object.create(globalThis.Math),{random:rand}), t0=V3(), clamp=(x,l,h)=>Math.min(h,Math.max(l,x)); 
 const mid=(B,c,o)=>{const N=B.nx*B.nz,j=c/N|0,i=c%B.nx,l=(c/B.nx|0)%B.nz;const u=-B.w/2+(i+.5)*B.su,v=-B.d/2+(l+.5)*B.sv;return o.set(B.x+B.c*u-B.s*v,B.y0+(B.ys[j]+B.ys[j+1])/2,B.z+B.s*u+B.c*v)};
 let next=0;const piece=(B,...args)=>{events.push(['piece',B.r.id,B.k,...args]);return next++};
 const hide=(r,k)=>{Bd.hid.push([r.id,k,r.A[k*4+2],r.A[k*4+3]]);r.A[k*4+2]=r.A[k*4+3]=0;};
 const enter=B=>events.push(['enter',B.r.id,B.k]); Bd.lamps=B=>events.push(['lamps',B.r.id,B.k]);
 Bd.where=(x,y,z)=>Bd.L.some(B=>y>=B.y0&&y<B.y0+B.h&&Math.abs(x-B.x)<B.w/2&&Math.abs(z-B.z)<B.d/2);
 `;
 new Function('Bd','City','V3','HX','HS','CH','CN','GY','events','rand',helpers+code)(Bd,City,V3,HX,HS,CH,CN,GY,events,rand);
 return {Bd,City,events,rolls:()=>rolls};
}
function cityData(o,c){
 const x=HX+1024*(5+c%5)+(c%3===0?0.0001:c%3===1?512:1023.999),z=HX+1024*(5+c%4)+(c%2===0?0.002:1022);
 const data=[[x,z,14,16,30,0,11,2,4],[x,z,12,12,19,0,11,2,34],[x+12,z,16,16,30,0,11,2,4],[x+18,z+4,16,16,15,0,11,2,34],[x+30,z+10,15,16,30,0,99,2,4]];
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++) data.push([x+i*1024+200,z+j*1024+200,16,16,24,0,77,2,4]);
 const groups=new Map();for(const a of data){let i=(a[0]-HX)/CH|0,j=(a[1]-HX)/CH|0,key=j*CN+i;let v=groups.get(key)||[];v.push(a);groups.set(key,v);}
 let id=0;for(const [key,v] of groups){
  const r={id:id++,n:v.length,A:Float32Array.from(v.flatMap(a=>a.slice(0,4))),B:Float32Array.from(v.flatMap(a=>a.slice(4,8))),Y:Float32Array.from(v.map(a=>a[8]))}; o.City.grid[key]=[r];if(v.includes(data[0]))o.root=[r,v.indexOf(data[0])];if(v.includes(data[1]))o.upper=[r,v.indexOf(data[1])];
 }
}
const snap=o=>({rolls:o.rolls(),hp:o.Bd.hp,events:o.events,hidden:o.Bd.hid,buildings:o.Bd.L.map(b=>({id:[b.r.id,b.k],p:[b.x,b.z,b.y0],size:[b.w,b.d,b.h],tp:b.tp,ids:[...b.id],cs:[...b.cs],left:b.left,on:b.on&&[b.on.r.id,b.on.k],s0:b.s0,grp:b.grp.map(t=>[t.r.id,t.k])}))});
let cases=0,buildings=0;
for(let i=0;i<36;i++){
 const a=load(BASE + '/game/bldg.js'),b=load(DOT + '/game/bldg.js');
 for (const o of [a,b]){cityData(o,i);if(i%2===0)o.Bd.smash([0,0,0,0,0,0,0,...o.upper],V3(0,35,0));o.Bd.smash([0,0,0,0,0,0,0,...o.root],V3(0,8,0));o.Bd.smash([0,0,0,0,0,0,0,...o.root],V3(0,18,0));}
 assert.deepStrictEqual(snap(a),snap(b));cases++;buildings+=a.Bd.L.length;
}
function forget(path){
 const s=fs.readFileSync(path,'utf8'),code=s.slice(s.indexOf('  City.forget ='),s.indexOf('  City.near ='));
 return (cache,x,z,r)=>{const City={};new Function('City','cache','CS','HX',code)(City,cache,64,HX);City.forget(x,z,r);};
}
const f=forget(BASE + '/game/city.js'),g=forget(DOT + '/game/city.js');let cacheCases=0;
for(let i=0;i<300;i++){
 const a=new Map();const ci=i%3===0?-2:(i*39)%500,cj=i%5===0?-2:(i*17)%500;
 for(let j=cj-20;j<cj+20;j++)for(let k=ci-20;k<ci+20;k++)a.set(j*4096+k,k+j);
 const b=new Map(a),x=HX+(ci+.5)*64,z=HX+(cj+.5)*64,r=i%4*64;f(a,x,z,r);g(b,x,z,r);assert.deepStrictEqual([...a],[...b]);cacheCases++;
}
console.log(JSON.stringify({cases,buildings,cacheCases,pass:true}));
