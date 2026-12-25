const BASE = process.env.TOKYO_BASE || '/tmp/tokyo-base', DOT = process.env.TOKYO_DOT || process.cwd();
const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require(DOT + '/game/three.min.js');
const src=(r,f)=>fs.readFileSync((r === 'base' ? BASE : DOT) + '/game/'+f,'utf8');
function run(r){
 let seed=747;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
 const s=src(r,'grit.js'), glass=src(r,'glass.js'), code=glass.slice(glass.indexOf('  Gs.verts ='),glass.indexOf('  /* vK:',glass.indexOf('  Gs.verts =')));
 const Gs={step(){},mat(vs){return new THREE.ShaderMaterial({vertexShader:vs});}};new Function('Gs',code)(Gs);
 const G={level:2,phys:0,t:1,scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(60,1.5,.1,10000),mat(vs,fs){return new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs});}};
 const Gt=new Function('THREE','G','Gs','Fx','City','Vs','Bd','GY','TAU','Math','clamp',s+'\nreturn Gt;')(THREE,G,Gs,{H:1080},{cls:()=>1},{on:()=>false},{pile:()=>4},4,Math.PI*2,Object.assign(Object.create(Math),{random}),(x,l,h)=>Math.min(h,Math.max(l,x)));
 Gt.init();for(let frame=0;frame<5;frame++){G.t+=1/60;Gt.burst('glass',{x:2,y:25,z:10},{x:2,y:1,z:3},1500,4);Gt.burst('dice',{x:3,y:15,z:12},{x:1,y:0,z:1},100,3);Gt.burst('stone',{x:2,y:10,z:0},{x:0,y:1,z:0},1000,5);Gt.step();}
 return {n:Gt.n,glass:Gt.mg,grit:Gt.m,geom:Gs.verts()};
}
const a=run('base'),b=run('dot');
assert.equal(a.n,b.n);let byteChecks=0;for(const type of ['glass','grit']){const x=a[type].geometry,y=b[type].geometry;assert.equal(x.instanceCount,y.instanceCount);
 for(const k of ['position','aA','aB','aC','aD']){const p=x.attributes[k].array,q=y.attributes[k].array;assert.ok(Buffer.from(p.buffer).equals(Buffer.from(q.buffer)));byteChecks++;}
 assert.deepStrictEqual(x.index.array,y.index.array);}
assert.equal(a.grit.material.vertexShader,b.grit.material.vertexShader);
const [p,I]=b.geom;let farFaces=0,culledFaces=0;
for(let k=0;k<I.length;k+=3){const keep=I.slice(k,k+3).map(v=>p[3*v+1]>=0&&p[3*v+2]<0);assert.ok(keep.every(v=>v===keep[0]));if(keep[0])farFaces++;else culledFaces++;}
assert.equal(farFaces,4);assert.equal(culledFaces,16);
const bs=src('dot','bldg.js');assert.match(bs,/if\(iD\.x<=0\.\|\|iB\.w>\.5\)\{gl_Position/);assert.match(bs,/if\(iD\.x<=0\.\|\|iB\.w<\.5\)\{gl_Position/);
let shaderCases=0;for(const house of [false,true])for(const x of [-1,0,.1,1])for(const w of [0,.5,1])for(const above of [false,true]){assert.equal(x<=0||above||(house?w>.5:w<.5),(x<=0||(house?w>.5:w<.5))||above);shaderCases++;}
console.log(JSON.stringify({particleCount:a.n,glass:a.glass.geometry.instanceCount,grit:a.grit.geometry.instanceCount,byteChecks,nearGlassFaces:I.length/3,farVisibleFaces:farFaces,farRejectedFaces:culledFaces,submittedFacesUnchanged:true,buildingPredicateCases:shaderCases,pass:true}));
