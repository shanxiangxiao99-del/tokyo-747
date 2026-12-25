const fs=require('node:fs'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base', DOT=process.env.NIGHT_DOT||process.cwd();
const HX=-25076,CH=1024,CN=48;
function load(dir,bins){
  const s=fs.readFileSync(dir+'/game/green.js','utf8'),a=s.indexOf('    const SN ='),b=s.indexOf('    /* the core of a town',a);
  return new Function('bins','HX','CH','CN','G',s.slice(a,b)+'\nreturn boxed;')(bins,HX,CH,CN,{level:2});
}
let seed=747;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const bins=[];
function add(x,z,w,d,ang){
 const i=(x-HX)/CH|0,j=(z-HX)/CH|0;if(i<0||i>=CN||j<0||j>=CN)return;
 (bins[j*CN+i]??=[]).push(x,z,w,d,10,ang,0,1,4);
}
for(let i=0;i<100000;i++)add(-18000+rng()*10000,-17000+rng()*9500,6+rng()*55,6+rng()*55,rng()*Math.PI);
const old=load(BASE,bins), neo=load(DOT,bins);
const q=[];
for(let i=0;i<60000;i++)q.push([-18000+rng()*10000,-17000+rng()*9500,rng()*4]);
let matches=0,appends=0,checks=0;
for(let i=0;i<q.length;i++){
 if(i%53===0){add(q[i][0],q[i][1],20,30,rng()*3);appends++;}
 const a=old(...q[i]),b=neo(...q[i]);assert.equal(a,b,'query '+i);matches+=a;checks++;
}
for(const [x,z] of [[HX,-1000],[-90,-90],[0,0],[90,90],[-17500,-16000]])for(const dx of [-90,-90+1e-8,0,90-1e-8,90])for(const dz of [-90,0,90]){add(x+dx,z+dz,7,20,0);assert.equal(old(x,z,2),neo(x,z,2));checks++;}
function timed(f){const t=performance.now();let sum=0;for(const a of q)sum+=f(...a);return [performance.now()-t,sum];}
const oldMs=[],newMs=[];for(let k=0;k<6;k++){const a=k%2?timed(neo):timed(old),b=k%2?timed(old):timed(neo);assert.equal(a[1],b[1]);oldMs.push(k%2?b[0]:a[0]);newMs.push(k%2?a[0]:b[0]);}
console.log(JSON.stringify({queries:checks,appends,matched:matches,oldMs,newMs,pass:true}));
