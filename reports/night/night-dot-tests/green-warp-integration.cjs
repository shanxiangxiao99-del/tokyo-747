const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('perf_hooks'),{execFileSync}=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),SN=58,SC=900,SX=-25600,CH=1024,CN=48,HX=-25076,GY=4;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
let seed=313;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const seeds=new Float32Array(SN*SN*4);for(let j=0;j<SN;j++)for(let i=0;i<SN;i++){const o=(j*SN+i)*4;seeds[o]=SX+(i+.14+rnd()*.72)*SC;seeds[o+1]=SX+(j+.14+rnd()*.72)*SC;seeds[o+2]=(rnd()-.5)*1.5+Math.PI*4*((i+j)%8);seeds[o+3]=rnd();}
const old=execFileSync('git',['-C',DOT,'show','84a4d400d9e9533bd676a7a2d95c62734863ef8d:game/city.js'],{encoding:'utf8'}),neo=fs.readFileSync(path.join(DOT,'game/city.js'),'utf8'),green=fs.readFileSync(path.join(DOT,'game/green.js'),'utf8');
function cityPlan(s){const a=s.indexOf('  City.plan = (si, sj) => {'),b=s.indexOf('  let mask, MN;',a);assert.ok(a>=0&&b>a);return s.slice(a,b)}
function setup(s) {
  const bins=[],trees=[],City={cls:(x,z)=>Math.abs(x)<4200&&Math.abs(z)<4200&&Math.sin(x/350)+Math.cos(z/520)<1.65?1:0,bare:(x,z)=>Math.sin(x/71)*Math.cos(z/98)>.96,keep:[]},Vs={clear:()=>false},G={level:2};
  City.add=(x,z,w,d,h,a,sd,st,y=GY)=>{let i=((x-HX)/CH)|0,j=((z-HX)/CH)|0;if(i<0||j<0||i>=CN||j>=CN)return;(bins[j*CN+i]??=[]).push(x,z,w,d,h,a,sd,st,y);};
  for(let x=-3800;x<3800;x+=190)for(let z=-3800;z<3800;z+=185)City.add(x,z,25,20,18,.2,.3,2);
  new Function('City','seeds','SN','ss',cityPlan(s))(City,seeds,SN,ss);
  const Gn=new Function('City','Vs','G','CH','CN','HX','GY','clamp',green+'\nreturn Gn;')(City,Vs,G,CH,CN,HX,GY,clamp);
  return {bins,trees,Gn};
}
async function run(s){const {bins,trees,Gn}=setup(s),start=performance.now();await Gn.make(bins,(...a)=>trees.push(...a),async()=>{});return {bins,trees,n:Gn.n,nb:Gn.nb,ms:performance.now()-start};}
(async()=>{let a=await run(old),b=await run(neo);assert.deepEqual(a.bins,b.bins);assert.deepEqual(a.trees,b.trees);assert.equal(a.n,b.n);assert.equal(a.nb,b.nb);let oldMs=[],newMs=[];for(let i=0;i<5;i++){let x=i%2?await run(neo):await run(old),y=i%2?await run(old):await run(neo);assert.deepEqual(x.bins,y.bins);assert.deepEqual(x.trees,y.trees);assert.equal(x.n,y.n);assert.equal(x.nb,y.nb);oldMs.push((i%2?y:x).ms);newMs.push((i%2?x:y).ms);}console.log(JSON.stringify({trees:a.n,newLots:a.nb,treeValues:a.trees.length,bins:a.bins.filter(Boolean).length,identical:true,oldMs,newMs,pass:true}));})()
