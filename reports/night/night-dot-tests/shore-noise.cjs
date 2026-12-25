const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),mix=(a,b,t)=>a+(b-a)*t;
const base=fs.readFileSync(path.join(BASE,'game/base.js'),'utf8'),hashI=new Function(base.slice(base.indexOf('const hashI ='),base.indexOf('const RNG ='))+'return hashI;')();
function load(dir){const s=fs.readFileSync(path.join(dir,'game/shore.js'),'utf8');return new Function('hashI','mix',s.slice(s.indexOf('  const LT ='),s.indexOf('  So.w ='))+'return {n2,LT};')(hashI,mix);}
const old=load(BASE),neo=load(DOT),seeds=[71,72,73,74,75,76,91,92,93,94],scales=[610,205,62,610,205,62,1500,760,1500,760],points=[];
for(let j=0;j<72000;j++){const x=Math.sin(j*.00041)*18000+Math.cos(j*.006)*300,z=Math.cos(j*.00063)*14000+Math.sin(j*.008)*200;for(let i=0;i<seeds.length;i++)points.push([x/scales[i],z/scales[i],seeds[i]]);}
points.push([-421,-421,71],[-420,-420,71],[438.9,438.9,71],[439,439,71],[1,1,500],[1,1,500]);
for(const [x,z,s] of points)assert.ok(Object.is(old.n2(x,z,s),neo.n2(x,z,s)));
function bytes(x){let n=0;for(const v of x.LT.values())if(v===undefined)continue;else if(ArrayBuffer.isView(v))n+=v.byteLength;else for(const r of v)if(r)n+=r.byteLength;return n;}
const oldBytes=bytes(old),newBytes=bytes(neo);
function run(x){if(Array.isArray(x.LT))x.LT.length=0;else x.LT.clear();let sum=0;const start=performance.now();for(const [a,b,s] of points)sum+=x.n2(a,b,s);return [performance.now()-start,sum];}
const oldMs=[],newMs=[];for(let i=0;i<6;i++){const a=i%2?run(neo):run(old),b=i%2?run(old):run(neo);assert.ok(Object.is(a[1],b[1]));oldMs.push((i%2?b:a)[0]);newMs.push((i%2?a:b)[0]);}
const denseOld=load(BASE),denseNew=load(DOT);let denseCalls=0;for(let j=-420;j<439;j++)for(let i=-420;i<439;i++){assert.ok(Object.is(denseOld.n2(i+.3,j+.7,42),denseNew.n2(i+.3,j+.7,42)));denseCalls++;}console.log(JSON.stringify({calls:points.length,oldBytes,newBytes,oldMs,newMs,denseCalls,denseOldBytes:bytes(denseOld),denseNewBytes:bytes(denseNew),identical:true,pass:true}));
