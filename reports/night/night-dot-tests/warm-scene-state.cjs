/* Actual Three.js generic mesh/group state; mocked renderer and fences.
   No game model, flight, inputs or real GPU execution. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const old=cp.execFileSync('git',['-C',DOT,'show','1d56455b4180eb1cca9349f03e5ea886e5983ab6:game/fx.js'],{encoding:'utf8'}),neo=fs.readFileSync(path.join(DOT,'game/fx.js'),'utf8');
function source(s){const a=s.indexOf('  Fx.warm = async'),b=s.indexOf('  /* A program that is built',a);assert.ok(a>=0&&b>a);return s.slice(a,b)}
async function run(src,kind){
 const trace=[],scene=new THREE.Scene(),hidden=new THREE.Group();hidden.visible=false;scene.add(hidden);
 const mat=n=>{const m=new THREE.MeshBasicMaterial();m.name=n;return m};
 const geo=()=>new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,1,1,0,0,1,0,0,0,0],3));
 const m1=mat('one'),m2=mat('two'),m3=mat('three'),md=mat('depth'),m4=mat('four');
 const a=new THREE.InstancedMesh(geo(),m1,1);a.name='a';a.count=0;a.geometry.setDrawRange(3,3);a.customDepthMaterial=md;hidden.add(a);
 const b=new THREE.Mesh(geo(),[m2,m3]);b.name='b';b.geometry.addGroup(0,3,0);b.geometry.addGroup(3,3,1);scene.add(b);
 const c=new THREE.Mesh(geo(),m4);c.name='c';c.visible=false;c.geometry.setDrawRange(1,4);c.geometry.instanceCount=0;scene.add(c);
 const mats=o=>[].concat(o.material).map(m=>m.name);
 const snap=()=>({parent:hidden.visible,objects:[a,b,c].map(o=>({name:o.name,visible:o.visible,frustum:o.frustumCulled,count:o.count??null,instanceCount:o.geometry.instanceCount??null,range:{...o.geometry.drawRange},materials:mats(o)}))});
 const initial=snap(),baseGeom=geo(),pass=mat('screen'),stats={render:0,fences:0,dispose:0,portsClosed:0};
 let time=0,propertyCalls=0,setCalls=0,sceneDraw=false;
 const gl={SYNC_GPU_COMMANDS_COMPLETE:1,SYNC_STATUS:2,SIGNALED:3,fenceSync(){stats.fences++;return {}},flush(){},isContextLost:()=>false,getSyncParameter(){if(kind==='fence'&&sceneDraw)throw Error('fence');return 3},deleteSync(){}};
 const R={info:{programs:[{isReady:()=>true}]},compile(){},getContext(){return gl},setRenderTarget(x){if(x){setCalls++;if(kind==='target'&&setCalls===2)throw Error('target')}},properties:{get(){if(kind==='traverse'&&++propertyCalls===3)throw Error('traverse');return {}}},
  render(){sceneDraw=true;stats.render++;trace.push(snap());if(kind==='log'||kind==='draw-caught')throw Error('draw')}};
 class Channel{constructor(){this.port1={onmessage:null,close(){stats.portsClosed++}};this.port2={postMessage:()=>queueMicrotask(()=>this.port1.onmessage?.({data:0})),close(){stats.portsClosed++}}}}
 const rt=()=>({dispose(){stats.dispose++}}),Fx={box:{},extra:[],flM:mat('pass2'),pen(){if(kind==='pen')throw Error('pen')}};
 const G={save(){}},Dg={ev(){if(kind==='log')throw Error('log')}},say=p=>{if(kind==='progress'&&p>1)throw Error('progress')},know=()=>{if(kind==='know')throw Error('know')};
 const names=['THREE','Fx','passes','pm','qm','cam0','R','rt','MessageChannel','performance','setTimeout','idOf','run','BAD','SKIP','Dg','G','know','bytes','learn'];
 const func=new Function(...names,source(src)+'return Fx.warm;')(THREE,Fx,[pass],mat('pass3'),{geometry:baseGeom},{},R,rt,Channel,{now:()=>++time},f=>queueMicrotask(f),m=>m.name,()=>{},new Set(),new Set(),Dg,G,know,()=>0,1);
 let error=null;try{await func([[scene,{}]],say)}catch(e){error=e.message}
 const after=snap();
 return {error,restored:JSON.stringify(initial)===JSON.stringify(after),initial,after,trace,stats};
}
(async()=>{const results=[];for(const kind of ['normal','draw-caught','traverse','target','pen','log','fence','progress','know']){
 const a=await run(old,kind),b=await run(neo,kind);assert.equal(a.error,b.error);
 assert.equal(b.error,['normal','draw-caught'].includes(kind)?null:kind);
 assert.equal(b.restored,true,kind);assert.equal(b.stats.dispose,1);assert.equal(b.stats.portsClosed,2);
 if(['normal','draw-caught'].includes(kind)){assert.deepEqual(a.trace,b.trace);assert.equal(a.restored,true);assert.deepEqual(a.stats,b.stats)}
 else assert.equal(a.restored,false,kind+' fixture must reproduce old state loss');
 results.push({kind,error:b.error,oldRestored:a.restored,newRestored:b.restored,oldAfter:a.after,newAfter:b.after,drawTraceIdentical:['normal','draw-caught'].includes(kind)?true:null,stats:b.stats});
}console.log(JSON.stringify({pass:true,kind:'generic scene with mocked renderer; no GPU, game or model check',results}));})().catch(e=>{console.error(e);process.exitCode=1});
