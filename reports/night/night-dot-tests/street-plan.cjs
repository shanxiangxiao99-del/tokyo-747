const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),SN=58,SC=900,SX=-25600;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
let seed=312;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const seeds=new Float32Array(SN*SN*4);for(let j=0;j<SN;j++)for(let i=0;i<SN;i++){const o=(j*SN+i)*4;seeds[o]=SX+(i+.14+rnd()*.72)*SC;seeds[o+1]=SX+(j+.14+rnd()*.72)*SC;seeds[o+2]=(rnd()-.5)*1.5;seeds[o+3]=rnd();}
function load(dir){const c=fs.readFileSync(path.join(dir,'game/city.js'),'utf8'),a=c.indexOf('  City.plan = (si, sj) => {'),b=c.indexOf('  let mask, MN;',a);
const City={cls:(x,z)=>Math.sin(x/350)+Math.cos(z/520)>.9?0:1,bare:(x,z)=>Math.sin(x/71)*Math.cos(z/98)>.94};
new Function('City','seeds','SN','ss',c.slice(a,b))(City,seeds,SN,ss);
const s=fs.readFileSync(path.join(dir,'game/street.js'),'utf8');return new Function('City','G',s.slice(s.indexOf('  const q0 ='),s.indexOf('  /* ================= geometry of the small things'))+'return plan;')(City,{level:2});}
const cases=[];for(let j=21;j<35;j+=2)for(let i=19;i<33;i+=2)cases.push([i,j]);
const old=load(BASE),neo=load(DOT);let paths=0,props=0,points=0,wires=0;
for(const [i,j] of cases){const a=old(i,j),b=neo(i,j);assert.deepStrictEqual(a,b);if(a){paths+=a.paths.length;props+=a.props.length;wires+=a.wires.length;for(const p of a.paths)points+=p.p.length;}}
function run(dir){const f=load(dir),start=performance.now();for(const [i,j] of cases)f(i,j);return performance.now()-start;}
const oldMs=[],newMs=[];for(let i=0;i<6;i++){const a=i%2?run(DOT):run(BASE),b=i%2?run(BASE):run(DOT);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({districts:cases.length,paths,points,props,wires,identical:true,oldMs,newMs,pass:true}));
