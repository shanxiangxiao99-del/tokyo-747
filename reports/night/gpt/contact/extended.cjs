const fs=require('node:fs'), assert=require('node:assert/strict'), vm=require('node:vm');
let allocations=0;
class V{
 constructor(x=0,y=0,z=0){allocations++;this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 copy(v){return this.set(v.x,v.y,v.z)}
 clone(){return new V(this.x,this.y,this.z)}
 addScaledVector(v,k){return this.set(this.x+k*v.x,this.y+k*v.y,this.z+k*v.z)}
 add(v){return this.addScaledVector(v,1)}
 sub(v){return this.addScaledVector(v,-1)}
 multiplyScalar(k){return this.set(this.x*k,this.y*k,this.z*k)}
 dot(v){return this.x*v.x+this.y*v.y+this.z*v.z}
 lengthSq(){return this.dot(this)}
 length(){return Math.sqrt(this.lengthSq())}
 cross(v){return this.set(this.y*v.z-this.z*v.y,this.z*v.x-this.x*v.z,this.x*v.y-this.y*v.x)}
 applyQuaternion(){return this} // identity
}
function build(file){
 const s=fs.readFileSync(file,'utf8'), code=s.slice(s.indexOf('  const contact ='),s.indexOf('  /* a barrel that'));
 let events,ref;
 const t1=new V(), record=(name,p)=>{if(ref)assert.equal(p,ref);ref=p;events.push([name,p.x,p.y,p.z]);p.x++;t1.set(99,99,99)};
 const hook=name=>(b,p)=>record(name,p);
 const hitR={n:new V()}, Wr={ev:record,shatter:hook('shatter'),t:1};
 const env={Math:Object.create(Math,{random:{value:()=>0.99}}),THREE:{Vector3:V},Wr,hitR,t1,Ct:{on:false},probe:()=>true,Lo:{gear:hook('gear')},Dm:{rub:()=>t1.set(77,77,77)},pulp:hook('pulp'),spill:hook('spill'),scar:hook('scar'),lateral:()=>true,push:(b,r,v,k)=>b.v.addScaledVector(v,k*b.im)};
 for(const k of ['t0','t2','t3','dv','rb','im'])env[k]=new V();
 const push=s.slice(s.indexOf('  const push ='),s.indexOf('  const crackAt ='));
 const run=vm.runInNewContext(push+code+'\ncontact',env);
 return i=>{
 events=[];ref=null;Wr.t0=undefined;
 const mode=i%8, speed=[0,2,6,7,19,40,120,300][(i>>3)%8];
 hitR.n.set(0,0,1); Object.assign(hitR,{wet:mode===0,wall:false,pen:i%3,sd:0});
 const b={cr:mode===1?.94:0,L:10,z0:0,fl:0,hull:mode===1,relic:mode===2,gear:mode===3?1:undefined,wing:mode===4,u:{uC2:{value:{w:0}}},k:mode===5?'e':'x',fuel0:1,leak:0,m:10000,im:.0001,ii:0.0001,tear:0,pts:[1],c:new V(),p:new V(i,3,4),w:new V(i%5,i%3,i%7),v:new V((i>>6)%20,0,mode===6?speed:-speed)};
 const l=new V(1,2,3); allocations=0;run(b,l,1/900);
 if(events.length)assert.equal(events[0][1],i+1);
 return {state:JSON.stringify([b,events,Wr.t0]),events,allocations};
 }
}
const a=build(process.argv[2]),b=build(process.argv[3]), seen=new Set();
let saved=0,multi=0;
for(let i=0;i<12800;i++){
 const x=a(i),y=b(i);assert.equal(x.state,y.state);assert.equal(x.allocations-y.allocations,x.events.length?0:1);
 saved+=x.allocations-y.allocations;multi+=x.events.length>1;for(const [k] of x.events)seen.add(k)
}
console.log({cases:12800,diffs:0,savedPointConstructions:saved,multi,seen:[...seen]})
