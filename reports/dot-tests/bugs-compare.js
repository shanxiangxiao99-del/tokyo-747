const BASE = process.env.TOKYO_BASE || '/tmp/tokyo-base', DOT = process.env.TOKYO_DOT || process.cwd();
const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require(DOT + '/game/three.min.js');
const source=(r,f)=>fs.readFileSync((r === 'base' ? BASE : DOT) + '/game/'+f,'utf8');
const section=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
function damping(r){const s=source(r,'struct.js'),code=section(s,'          for (const q of Wr.B) if (q.on && q.as === b.as) q.v.multiplyScalar','          b.w.add');
 const members=[1,1,2].map(as=>({as,on:true,v:new THREE.Vector3(100,0,0)}));
 new Function('Wr','b','k',code)({B:members},members[0],.25);return members.map(b=>b.v.x);}
const oldD=damping('base'),newD=damping('dot');assert.equal(newD[0],newD[1]);assert.equal(oldD[1],newD[1]);assert.notEqual(oldD[0],newD[0]);assert.equal(newD[2],100);
function replay(r){const s=source(r,'damage.js'),code=section(s,'  Dm.to = (n) => {','\n}');let views=[],Dm={J:[['hull',0,0,0,1,{h:0}],['wing',1,2,3,2,{h:1}]],n:0,open:0,hole:false};
 new Function('Dm','clean','loc','wound','petal',code)(Dm,()=>views.push('clean'),(...a)=>a,(q,k)=>views.push(k),()=>{});
 const vals=[];for(const n of [1,2,99,2,-4,1]){try{Dm.to(n);vals.push({request:n,cursor:Dm.n});}catch(e){vals.push({request:n,error:e.message});}}return {vals,views};}
const oldR=replay('base'),newR=replay('dot');assert.deepStrictEqual(newR.vals.map(x=>x.cursor),[1,2,2,2,0,1]);
function queue(r){const s=source(r,'bldg.js'),code=section(s,'    const To = performance.now();','    Bd.ct =');
 const opq=[];for(let i=0;i<2100;i++)opq.push('B',i);let seen=[];
 const Bd={open:(b,c)=>seen.push(c)};const tick=new Function('performance','fdt','opq','Bd',code);let ticks=0;
 while(opq.length&&ticks<500){tick({now:()=>0},.016,opq,Bd);ticks++;}
 return {ticks,processed:seen.length,remaining:opq.length,first:seen[0],last:seen.at(-1),duplicates:seen.length-new Set(seen).size};}
const oldQ=queue('base'),newQ=queue('dot');assert.equal(newQ.processed,2100);assert.equal(newQ.remaining,0);assert.equal(newQ.duplicates,0);
console.log(JSON.stringify({damping:{old:oldD,neo:newD},replay:{old:oldR,neo:newR},queue:{old:oldQ,neo:newQ},pass:true}));
