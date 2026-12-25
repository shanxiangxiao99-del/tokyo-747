const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const old=cp.execFileSync('git',['-C',DOT,'show','a3695183c967dd632497f759d0c7b630f8e4218a:game/fx.js'],{encoding:'utf8'}),neo=fs.readFileSync(path.join(DOT,'game/fx.js'),'utf8');
function source(s){const a=s.indexOf('  Fx.warm = async'),b=s.indexOf('  /* A program that is built',a);assert.ok(a>=0&&b>a);return s.slice(a,b)}
async function run(s,kind,repeats=1){
 const stats={geometryCreated:0,geometryDisposed:0,sharedDisposed:0,portsCreated:0,portsClosed:0,targetsCreated:0,targetsDisposed:0,fencesCreated:0,fencesDeleted:0,compiles:0,draws:0,posts:0},trace=[];
 class Geo extends THREE.BufferGeometry{constructor(){super();stats.geometryCreated++;this.addEventListener('dispose',()=>stats.geometryDisposed++)}}
 const T3={...THREE,BufferGeometry:Geo};
 const shared=new THREE.BufferGeometry();shared.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));shared.addEventListener('dispose',()=>stats.sharedDisposed++);
 const one=new THREE.MeshBasicMaterial();one.name='generic-point';one.isPt=true;
 const two=new THREE.MeshBasicMaterial();two.name='generic-screen';
 const three=new THREE.MeshBasicMaterial();three.name='generic-other';
 const four=new THREE.MeshBasicMaterial();four.name='generic-other2';four.isPt=true;
 class Channel{constructor(){const port=()=>({onmessage:null,close(){stats.portsClosed++}});this.port1=port();this.port2=port();stats.portsCreated+=2;this.port2.postMessage=()=>{stats.posts++;queueMicrotask(()=>this.port1.onmessage?.({data:0}));}}}
 let t=0;const gl={SYNC_GPU_COMMANDS_COMPLETE:1,SYNC_STATUS:2,SIGNALED:3,fenceSync(){stats.fencesCreated++;return {}},flush(){if(kind==='flush')throw Error('flush')},isContextLost:()=>false,getSyncParameter(){if(kind==='fence')throw Error('fence');return 3},deleteSync(){stats.fencesDeleted++}};
 const R={info:{programs:[{isReady:()=>true}]},compile(){stats.compiles++;if(kind==='compile')throw Error('compile')},getContext(){if(kind==='context')throw Error('context');return gl},setRenderTarget(x){trace.push(x?'T':'null')},properties:{get(){return {}}}};
 const rt=(w,h,o)=>{assert.deepEqual([w,h,o.depthBuffer],[8,8,true]);stats.targetsCreated++;return {dispose(){stats.targetsDisposed++;if(kind==='dispose')throw Error('dispose')}}};
 const Fx={box:{},extra:[],flM:four},G={save(){}},run=m=>{stats.draws++;trace.push(m.name);if(kind==='draw')throw Error('draw')},say=(...args)=>{trace.push(['say',args[0]]);if(kind==='say')throw Error('say')};
 const names=['THREE','Fx','passes','pm','qm','cam0','R','rt','MessageChannel','performance','setTimeout','idOf','run','BAD','SKIP','Dg','G','know','bytes','learn'];
 const fn=new Function(...names,source(s)+'return Fx.warm;')(T3,Fx,[one,two],three,{geometry:shared},{},R,rt,Channel,{now:()=>++t},f=>queueMicrotask(f),m=>m.name,run,new Set(),new Set(),{},G,()=>{},()=>0,1);
 let error=null;for(let i=0;i<repeats;i++)try{await fn([],say)}catch(e){error=e.message}
 return {stats,trace,error};
}
(async()=>{const results=[];for(const [kind,n] of [['normal',10],['compile',1],['say',1],['context',1],['draw',1],['flush',1],['fence',1],['dispose',1]]){
 const a=await run(old,kind,n),b=await run(neo,kind,n);
 assert.equal(a.error,b.error);assert.equal(b.error,kind==='normal'?null:kind);assert.equal(b.stats.sharedDisposed,0);
 for(const [x,y] of [['geometryCreated','geometryDisposed'],['portsCreated','portsClosed'],['targetsCreated','targetsDisposed'],['fencesCreated','fencesDeleted']]) assert.equal(b.stats[x],b.stats[y],kind+' '+x);
 for(const k of ['geometryCreated','portsCreated','targetsCreated','fencesCreated','compiles','draws','posts'])assert.equal(a.stats[k],b.stats[k],kind+' '+k);
 if(kind==='normal'){assert.deepEqual(a.trace,b.trace);assert.equal(b.stats.draws,4*n);assert.equal(b.stats.portsClosed,2*n);assert.equal(b.stats.geometryDisposed,2*n);}
 results.push({kind,repeats:n,error:b.error,old:a.stats,new:b.stats,normalDrawOrderIdentical:kind==='normal'?true:null});
}
console.log(JSON.stringify({results,pass:true}));})().catch(e=>{console.error(e);process.exitCode=1});
