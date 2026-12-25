const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),s=fs.readFileSync(path.join(BASE,'game/street.js'),'utf8'),a=s.indexOf('        let hit = 0;\n        for (let i = 0; i < p.p.length'),b=s.indexOf('        if (hit) PT.push(p);',a),old=new Function('p','x','z','RP',s.slice(a,b)+'return !!hit;');
const t=fs.readFileSync(path.join(DOT,'game/street.js'),'utf8'),neo=new Function(t.slice(t.indexOf('  const pathBounds ='),t.indexOf('  const gather = (x, z) => {'))+'return pathNear;')();
let seed=701;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const paths=Array.from({length:320},(_,i)=>{const x=rnd()*2700-1350,z=rnd()*2700-1350,ang=rnd()*Math.PI*2,n=1+i%61;return {p:Array.from({length:n},(_,j)=>[x+Math.cos(ang)*j*13+Math.sin(j/8)*4,z+Math.sin(ang)*j*13+Math.cos(j/8)*4])};});
paths.push({p:[]},{p:[[0,0]]},{p:[[1,2],[3,4],[7,8]]},{p:[[NaN,0],[0,0],[0,0],[11,12]]});
const queries=Array.from({length:1400},(_,i)=>[Math.sin(i*.039)*850,Math.cos(i*.043)*850,i%2?150:240]);queries.push([300,0,240],[300-Number.EPSILON*256,0,240],[210,0,150],[210+Number.EPSILON*256,0,150]);
let checked=0,hits=0;for(const [x,z,r] of queries)for(const p of paths){const a=old(p,x,z,r),b=neo(p,x,z,r+60);assert.equal(a,b);checked++;hits+=+a;}
function run(f,extra){const start=performance.now();let n=0;for(const [x,z,r] of queries)for(const p of paths)n+=+f(p,x,z,r+extra);return [performance.now()-start,n];}
const oldMs=[],newMs=[];for(let i=0;i<6;i++){const a=i%2?run(neo,60):run(old,0),b=i%2?run(old,0):run(neo,60);assert.equal(a[1],b[1]);oldMs.push((i%2?b:a)[0]);newMs.push((i%2?a:b)[0]);}
console.log(JSON.stringify({checked,hits,identical:true,oldMs,newMs,pass:true}));
